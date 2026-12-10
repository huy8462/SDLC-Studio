/**
 * Phát hiện bảo mật (FR-S7-08; mục 4, 5.4 của DDD-07; TSK-164).
 *
 * - `sarifFindings`: đọc SARIF 2.1.0 (đầu ra của công cụ quét chủ động hoặc báo cáo ngoài) thành phát
 *   hiện. Mức theo `properties.severity` (của kết quả hoặc quy tắc), điểm `security-severity`, rồi mức
 *   SARIF (error là cao, warning là trung bình, note là thấp). Không phải SARIF 2.1.0: ERR-S7-07.
 * - `mergeScanFindings`: phát hiện của một lần quét. Trùng (quy tắc, vị trí) với phát hiện chưa Đã xử
 *   lý thì cập nhật `scan`, `build`; không thì tạo mới (`source = tool`, Mới). Lần quét chạy trọn
 *   (`completed`) trên bản build khác mà không còn thấy một phát hiện Đang xử lý của cùng địa chỉ đích
 *   thì phát hiện chuyển Đã xử lý.
 * - `changeFindingStatus`: chuyển theo sơ đồ ở mục 4. Sang Chấp nhận rủi ro đòi lý do và người ký giữ
 *   vai trò An toàn thông tin của cổng 7; chuyển khác cần Người soạn hoặc vai trò đó. Sang Đang xử lý có
 *   thể kèm mã DEF (DEF tạo từ phát hiện qua `createDefect` của giai đoạn 6, nguồn `security`).
 * - `listFindings`: lọc theo trạng thái, mức.
 */
import { commit, headCommit } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  isAllowed,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import {
  CODE,
  FINDING_LEVELS,
  FINDING_STATUSES,
  type FindingLevel,
  type FindingStatus,
  type ScanRun,
  type SecurityFinding,
} from './model.js';
import { hostOf } from './permits.js';
import { authorizeSecurity, securitySignRoles } from './roles.js';
import { canMoveFinding } from './states.js';
import { formatS7, readS7Data, s7Path, s7Writes } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

/** Một phát hiện đọc từ báo cáo, chưa có số và trạng thái. */
export interface ParsedFinding {
  readonly rule?: string;
  readonly description: string;
  readonly level: FindingLevel;
  readonly location: string;
  readonly repro?: string;
  readonly recommendation?: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;

const LEVEL_NAMES: Readonly<Record<string, FindingLevel>> = {
  critical: 'critical',
  blocker: 'critical',
  'rất cao': 'critical',
  'nghiêm trọng': 'critical',
  high: 'high',
  major: 'high',
  error: 'high',
  cao: 'high',
  medium: 'medium',
  moderate: 'medium',
  warning: 'medium',
  'trung bình': 'medium',
  low: 'low',
  minor: 'low',
  note: 'low',
  info: 'low',
  informational: 'low',
  none: 'low',
  thấp: 'low',
};

/** Tên mức (của công cụ hay báo cáo) thành 4 mức của hệ thống; không đổi được thì `undefined`. */
export function levelOf(
  name: string,
  table: Readonly<Record<string, FindingLevel>> = LEVEL_NAMES,
): FindingLevel | undefined {
  const k = name.trim().toLowerCase();
  if ((FINDING_LEVELS as readonly string[]).includes(k)) return k as FindingLevel;
  return table[k] ?? LEVEL_NAMES[k];
}

function scoreLevel(score: number): FindingLevel {
  if (score >= 9) return 'critical';
  if (score >= 7) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

function sarifLevelOf(
  result: Record<string, unknown>,
  rule: Record<string, unknown> | undefined,
): FindingLevel {
  for (const props of [result['properties'], rule?.['properties']]) {
    if (!isRecord(props)) continue;
    const named = str(props['severity']) ?? str(props['Severity']) ?? str(props['risk']);
    const fromName = named === undefined ? undefined : levelOf(named);
    if (fromName !== undefined) return fromName;
    const score = Number(props['security-severity']);
    if (props['security-severity'] !== undefined && Number.isFinite(score))
      return scoreLevel(score);
  }
  const level =
    str(result['level']) ??
    (isRecord(rule?.['defaultConfiguration'])
      ? str(rule['defaultConfiguration']['level'])
      : undefined);
  return level === 'error' ? 'high' : level === 'note' || level === 'none' ? 'low' : 'medium';
}

function sarifLocationOf(result: Record<string, unknown>): string | undefined {
  const loc = Array.isArray(result['locations']) ? result['locations'][0] : undefined;
  if (!isRecord(loc)) return undefined;
  const phys = loc['physicalLocation'];
  if (isRecord(phys) && isRecord(phys['artifactLocation'])) {
    const uri = str(phys['artifactLocation']['uri']);
    if (uri !== undefined) {
      const region = phys['region'];
      const line =
        isRecord(region) && typeof region['startLine'] === 'number'
          ? region['startLine']
          : undefined;
      const file = uri.replace(/^file:\/\/\/?/, '');
      return line === undefined ? file : `${file}:${line}`;
    }
  }
  const logical = Array.isArray(loc['logicalLocations']) ? loc['logicalLocations'][0] : undefined;
  return isRecord(logical)
    ? (str(logical['fullyQualifiedName']) ?? str(logical['name']))
    : undefined;
}

const textOf = (v: unknown): string | undefined =>
  isRecord(v) ? (str(v['text']) ?? str(v['markdown'])) : str(v);

/** SARIF 2.1.0 thành phát hiện. Không phải JSON hoặc không phải SARIF 2.1.0: ERR-S7-07. Hàm thuần. */
export function sarifFindings(text: string): Result<ParsedFinding[]> {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return err('ERR-S7-07', { reason: 'không phải JSON' });
  }
  if (!isRecord(doc) || doc['version'] !== '2.1.0' || !Array.isArray(doc['runs']))
    return err('ERR-S7-07', { reason: 'không phải SARIF 2.1.0' });
  const out: ParsedFinding[] = [];
  for (const run of doc['runs']) {
    if (!isRecord(run) || !Array.isArray(run['results'])) continue;
    const driver = isRecord(run['tool']) ? run['tool']['driver'] : undefined;
    const rules = isRecord(driver) && Array.isArray(driver['rules']) ? driver['rules'] : [];
    const ruleById = new Map<string, Record<string, unknown>>();
    for (const r of rules) if (isRecord(r) && typeof r['id'] === 'string') ruleById.set(r['id'], r);
    for (const r of run['results']) {
      if (!isRecord(r)) continue;
      const ruleId = str(r['ruleId']);
      const rule = ruleId === undefined ? undefined : ruleById.get(ruleId);
      const description =
        textOf(r['message']) ??
        textOf(rule?.['shortDescription']) ??
        textOf(rule?.['fullDescription']) ??
        ruleId ??
        '(không có mô tả)';
      const recommendation = textOf(rule?.['help']);
      out.push({
        ...(ruleId === undefined ? {} : { rule: ruleId }),
        description,
        level: sarifLevelOf(r, rule),
        location: sarifLocationOf(r) ?? '(không rõ vị trí)',
        ...(recommendation === undefined ? {} : { recommendation }),
      });
    }
  }
  return ok(out);
}

const keyOf = (f: { rule?: string; description: string; location: string }) =>
  `${f.rule ?? f.description}\u0000${f.location}`;

export interface ScanContext {
  readonly scan: ScanRun;
  /** Lần quét đã ghi, để biết địa chỉ đích của phát hiện cũ. */
  readonly scans: readonly ScanRun[];
  readonly nextId: number;
}

/**
 * Phát hiện thay đổi sau một lần quét (mục 5.4): trả các phát hiện mới và phát hiện cũ có thay đổi.
 * Hàm thuần.
 */
export function mergeScanFindings(
  existing: readonly SecurityFinding[],
  parsed: readonly ParsedFinding[],
  ctx: ScanContext,
): SecurityFinding[] {
  const build = ctx.scan.build ?? '';
  const changed = new Map<number, SecurityFinding>();
  const open = new Map<string, SecurityFinding>();
  for (const f of existing) if (f.status !== 'resolved') open.set(keyOf(f), f);
  const seen = new Set<string>();
  let id = ctx.nextId;
  for (const p of parsed) {
    const key = keyOf(p);
    if (seen.has(key)) continue;
    seen.add(key);
    const old = open.get(key);
    if (old !== undefined) {
      changed.set(old.id, { ...old, scan: ctx.scan.id, build });
      continue;
    }
    const f: SecurityFinding = {
      id,
      description: p.description,
      level: p.level,
      location: p.location,
      ...(p.repro === undefined ? {} : { repro: p.repro }),
      ...(p.recommendation === undefined ? {} : { recommendation: p.recommendation }),
      status: 'new',
      build,
      source: 'tool',
      scan: ctx.scan.id,
      ...(p.rule === undefined ? {} : { rule: p.rule }),
    };
    changed.set(id, f);
    id += 1;
  }
  if (ctx.scan.outcome === 'completed') {
    const host = hostOf(ctx.scan.address);
    for (const f of existing) {
      if (f.status !== 'in_progress' || f.source !== 'tool' || seen.has(keyOf(f))) continue;
      if (f.build === build) continue;
      const before = ctx.scans.find((s) => s.id === f.scan);
      if (before === undefined || hostOf(before.address) !== host) continue;
      changed.set(f.id, { ...f, status: 'resolved', scan: ctx.scan.id, build });
    }
  }
  return [...changed.values()].sort((a, b) => a.id - b.id);
}

/** Tệp ghi cho các phát hiện thay đổi. */
export const findingWrites = (list: readonly SecurityFinding[]) =>
  list.map((f) => ({ path: s7Path.finding(f.id), content: formatS7.finding(f) }));

export interface FindingStatusInput {
  readonly to?: unknown;
  readonly acceptReason?: unknown;
  readonly def?: unknown;
}

const CODE_RE = new RegExp(CODE);

/** `changeFindingStatus` (FR-S7-08): một commit cho mỗi lần chuyển. */
export async function changeFindingStatus(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  findingId: string,
  input: FindingStatusInput,
): Promise<Result<SecurityFinding>> {
  const project = opened.project.value;
  const to = input.to;
  if (typeof to !== 'string' || !(FINDING_STATUSES as readonly string[]).includes(to))
    return err('SYS-02', { field: 'to' });
  const target = to as FindingStatus;
  if (target === 'risk_accepted') {
    const allowed = authorizeSecurity(actor, project);
    if (!allowed.ok) return allowed;
  } else if (
    !isAllowed(actor, 'document.edit') &&
    !isAllowed(actor, 'gate.approve', { signRoles: securitySignRoles(project) })
  ) {
    return err('ERR-PRJ-05', { action: 'document.edit' });
  }
  const id = Number(findingId);
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const f = read.value.data.findings.find((x) => x.id === id);
  if (f === undefined) return err('SYS-03', { findingId });
  if (!canMoveFinding(f.status, target))
    return err('ERR-DOC-01', { code: String(f.id), from: f.status, to: target });
  const reason = typeof input.acceptReason === 'string' ? input.acceptReason.trim() : '';
  const def = typeof input.def === 'string' ? input.def.trim() : '';
  if (target === 'risk_accepted' && reason === '') return err('SYS-02', { field: 'acceptReason' });
  if (def !== '' && !CODE_RE.test(def)) return err('SYS-02', { field: 'def', value: def });
  const { acceptReason, acceptedBy, ...rest } = f;
  void acceptReason;
  void acceptedBy;
  const next: SecurityFinding =
    target === 'risk_accepted'
      ? { ...f, status: target, acceptReason: reason, acceptedBy: actor.userId }
      : { ...rest, status: target, ...(def === '' ? {} : { def }) };
  const files = s7Writes(read.value, findingWrites([next]));
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `Phát hiện bảo mật số ${f.id}: ${f.status} → ${target}${def === '' ? '' : ` (${def})`}`,
      trailers: { 'Sdlc-Action': 's7.finding.status' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(next) : done;
}

/** `listFindings` (FR-S7-08, FR-S7-09): lọc theo trạng thái và mức (bỏ trống là mọi giá trị). */
export async function listFindings(
  opened: OpenedProject,
  actor: Actor,
  filter: { readonly status?: string; readonly severity?: string } = {},
): Promise<Result<readonly SecurityFinding[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  return ok(
    read.value.data.findings.filter(
      (f) =>
        (filter.status === undefined || filter.status === '' || f.status === filter.status) &&
        (filter.severity === undefined || filter.severity === '' || f.level === filter.severity),
    ),
  );
}
