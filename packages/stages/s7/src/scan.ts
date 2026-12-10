/**
 * Yêu cầu quét bảo mật chủ động (FR-S7-07, FR-S7-15, FR-S7-16; mục 5.3, 9 của DDD-07; BR-S7-21,
 * BR-S7-22; API-12; TSK-163).
 *
 * `requestScan(address, tool, build)`: người ký giữ vai trò An toàn thông tin của cổng 7. Lấy `t` là
 * thời điểm của máy chủ, chạy đúng thứ tự năm kiểm tra; mỗi lần gọi, dù được chạy hay bị từ chối, tạo
 * một `ScanRun` và một commit trước khi trả kết quả:
 *
 * 1. Có văn bản có `targetSystem` là dự án này (mã hoặc tên, không phân biệt hoa thường): không thì
 *    ERR-S7-01 (`ScanRun` không có `permit`).
 * 2. Địa chỉ nằm trong phạm vi của ít nhất một văn bản (BR-S7-22; tên miền con không thuộc phạm vi).
 *    Tên miền được phân giải, mọi IP nhận được ghi vào `resolvedAddresses`; lời gọi công cụ dùng tên
 *    miền gốc. Không: ERR-S7-02.
 * 3. Trong các văn bản qua bước 2, có văn bản còn hiệu lực tại `t` (BR-S7-21): không thì ERR-S7-03.
 * 4. Địa chỉ thuộc môi trường production, hoặc không khớp môi trường nào đã khai báo: văn bản được chọn
 *    phải có `includesProduction`, không thì ERR-S7-04 (FR-S7-16).
 * 5. Công cụ quét chủ động (`active_scan` của `tools.yaml`, tên khớp `tool`) đã cấu hình và chạy được:
 *    không thì ERR-S7-06 (`outcome = failed`).
 *
 * Qua đủ năm bước: gọi `tools.runActiveScan` với `permitId` và `mustStopAt = endsAt` của văn bản được
 * chọn (văn bản hết hạn muộn nhất). Bị dừng tại hạn thì `stopped_at_deadline`, các phát hiện đã có vẫn
 * được ghi. Phát hiện từ SARIF gộp theo mục 5.4 (`mergeScanFindings`), ghi cùng commit với `ScanRun`.
 *
 * Đây là đường mã duy nhất gọi `runActiveScan` (test quét cây phụ thuộc ở `scan.test.ts`). Quét tĩnh
 * (Semgrep, Gitleaks, OSV-Scanner) không phải quét chủ động và không cần văn bản cho phép.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

import { commit, headCommit } from '@sdlc-studio/core/git';
import { err, ok, toTimestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  readEnvironments,
  type Actor,
  type Environment,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import { runActiveScan, toolName, type ToolConfig } from '@sdlc-studio/core/tools';

import { mergeScanFindings, findingWrites, sarifFindings } from './findings.js';
import { readToolConfigs } from './infra.js';
import { BUILD, type PentestPermit, type ScanRun } from './model.js';
import { hostOf, inScope } from './permits.js';
import { authorizeSecurity } from './roles.js';
import { permitValidity } from './states.js';
import { formatS7, nextId, readS7Data, s7Path, s7Writes } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

export interface ScanDeps {
  /** Thay `tools.runActiveScan` trong test. */
  readonly runActiveScan?: typeof runActiveScan;
  /** Phân giải tên miền thành mọi địa chỉ IP (mặc định `dns.lookup` với `all`). */
  readonly resolveHost?: (host: string) => Promise<string[]>;
  readonly env?: NodeJS.ProcessEnv;
}

export interface ScanInput {
  readonly address?: unknown;
  readonly tool?: unknown;
  readonly build?: unknown;
}

const BUILD_RE = new RegExp(BUILD);
const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

async function defaultResolve(host: string): Promise<string[]> {
  try {
    const all = await lookup(host, { all: true });
    return [...new Set(all.map((a) => a.address))].sort();
  } catch {
    return [];
  }
}

/** Văn bản dành cho dự án (bước 1). Hàm thuần. */
export function permitsForProject(
  permits: readonly PentestPermit[],
  project: { readonly code: string; readonly name: string },
): PentestPermit[] {
  const names = new Set([project.code, project.name].map((s) => s.trim().toLowerCase()));
  return permits.filter((p) => names.has(p.targetSystem.trim().toLowerCase()));
}

/**
 * Địa chỉ được coi là production (bước 4): thuộc nguồn gốc của một môi trường production, hoặc không
 * khớp môi trường nào đã khai báo. Hàm thuần.
 */
export function looksProduction(host: string, envs: readonly Environment[]): boolean {
  const matched = envs.filter((e) => e.address !== undefined && hostOf(e.address) === host);
  return matched.length === 0 || matched.some((e) => e.isProduction || e.kind === 'production');
}

/** Địa chỉ gọi công cụ: URL nguyên văn; tên máy thì địa chỉ của môi trường khớp, không thì https. */
export function scanTarget(address: string, host: string, envs: readonly Environment[]): string {
  if (address.includes('://')) return address.trim();
  const env = envs.find((e) => e.address !== undefined && hostOf(e.address) === host);
  if (env?.address !== undefined) return env.address;
  return isIP(host) === 6 ? `https://[${host}]` : `https://${host}`;
}

export type ScanCheck =
  | { readonly ok: true; readonly permit: PentestPermit }
  | { readonly ok: false; readonly code: string; readonly permit?: PentestPermit };

/** Bốn kiểm tra đầu của mục 5.3 tại thời điểm `t`, đúng thứ tự. Hàm thuần. */
export function checkScanRequest(input: {
  readonly host: string;
  readonly permits: readonly PentestPermit[];
  readonly project: { readonly code: string; readonly name: string };
  readonly envs: readonly Environment[];
  readonly t: Date;
}): ScanCheck {
  const own = permitsForProject(input.permits, input.project);
  if (own.length === 0) return { ok: false, code: 'ERR-S7-01' };
  const scoped = own.filter((p) => inScope(input.host, p.addresses));
  if (scoped.length === 0) return { ok: false, code: 'ERR-S7-02' };
  const latest = (list: readonly PentestPermit[]) =>
    [...list].sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt) || b.id - a.id)[0];
  const valid = scoped.filter((p) => permitValidity(p, input.t) === 'valid');
  if (valid.length === 0) {
    const p = latest(scoped);
    return p === undefined
      ? { ok: false, code: 'ERR-S7-03' }
      : { ok: false, code: 'ERR-S7-03', permit: p };
  }
  if (looksProduction(input.host, input.envs)) {
    const allowed = latest(valid.filter((p) => p.includesProduction));
    if (allowed === undefined) {
      const p = latest(valid);
      return p === undefined
        ? { ok: false, code: 'ERR-S7-04' }
        : { ok: false, code: 'ERR-S7-04', permit: p };
    }
    return { ok: true, permit: allowed };
  }
  const p = latest(valid);
  return p === undefined ? { ok: false, code: 'ERR-S7-03' } : { ok: true, permit: p };
}

/** Cấu hình công cụ quét chủ động có tên `tool` (bước 5). */
export function activeScanTool(tools: readonly ToolConfig[], tool: string): ToolConfig | undefined {
  const t = tool.trim().toLowerCase();
  return tools.find((c) => c.checkType === 'active_scan' && toolName(c).toLowerCase() === t);
}

/** `requestScan` (FR-S7-07, FR-S7-15, FR-S7-16; API-12). Trả `ScanRun` đã ghi. */
export async function requestScan(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: ScanInput,
  deps: ScanDeps = {},
  signal?: AbortSignal,
): Promise<Result<ScanRun>> {
  const project = opened.project.value;
  const allowed = authorizeSecurity(actor, project);
  if (!allowed.ok) return allowed;
  const address = typeof input.address === 'string' ? input.address.trim() : '';
  const host = hostOf(address);
  if (host === undefined || host === '') return err('SYS-02', { field: 'address' });
  const tool = typeof input.tool === 'string' ? input.tool.trim() : '';
  if (tool === '') return err('SYS-02', { field: 'tool' });
  const build = typeof input.build === 'string' ? input.build.trim() : '';
  if (!BUILD_RE.test(build)) return err('SYS-02', { field: 'build' });

  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const envs = await readEnvironments(opened.repo, head.value);
  if (!envs.ok) return envs;
  const tools = await readToolConfigs(opened.repo, head.value);
  if (!tools.ok) return tools;
  const now = ctx.clock.now();
  const requestedAt = toTimestamp(now);
  const resolved = isIP(host) === 0 ? await (deps.resolveHost ?? defaultResolve)(host) : [];
  const base = {
    id: nextId(read.value.data.scans),
    address,
    tool,
    requestedBy: actor.userId,
    requestedAt,
    build,
    ...(resolved.length > 0 ? { resolvedAddresses: resolved } : {}),
  };

  const record = async (
    scan: ScanRun,
    message: string,
    findings: ReturnType<typeof mergeScanFindings> = [],
  ): Promise<Result<ScanRun>> => {
    const files = s7Writes(read.value, [
      { path: s7Path.scan(scan.id), content: formatS7.scan(scan) },
      ...findingWrites(findings),
    ]);
    if (!files.ok) return files;
    const done = await commit(
      opened.repo,
      {
        files: files.value,
        message,
        trailers: { 'Sdlc-Action': 's7.scan' },
        author: author(actor),
      },
      ctx.commitOptions,
    );
    return done.ok ? ok(scan) : done;
  };

  const check = checkScanRequest({
    host,
    permits: read.value.data.permits,
    project,
    envs: envs.value,
    t: now,
  });
  if (!check.ok) {
    const scan: ScanRun = {
      ...base,
      ...(check.permit === undefined ? {} : { permit: check.permit.id }),
      outcome: 'refused',
      refusalCode: check.code,
    };
    const saved = await record(scan, `Từ chối quét ${address}: ${check.code}`);
    if (!saved.ok) return saved;
    return err(check.code, { scan: scan.id, address });
  }
  const permit = check.permit;
  const config = activeScanTool(tools.value, tool);
  if (config === undefined) {
    const scan: ScanRun = { ...base, permit: permit.id, outcome: 'failed' };
    const saved = await record(scan, `Không quét được ${address}: chưa cấu hình công cụ ${tool}`);
    if (!saved.ok) return saved;
    return err('ERR-S7-06', { scan: scan.id, tool, reason: 'chưa cấu hình công cụ quét chủ động' });
  }

  const run = await (deps.runActiveScan ?? runActiveScan)(
    config,
    {
      target: scanTarget(address, host, envs.value),
      permitId: permit.id,
      mustStopAt: permit.endsAt,
    },
    {
      root: opened.repo.root,
      now: () => ctx.clock.now(),
      ...(deps.env === undefined ? {} : { env: deps.env }),
      ...(signal === undefined ? {} : { signal }),
    },
  );
  const outcome = run.outcome === 'refused' ? 'failed' : run.outcome;
  const scan: ScanRun = {
    ...base,
    permit: permit.id,
    outcome,
    startedAt: toTimestamp(new Date(run.startedAt)),
    endedAt: toTimestamp(new Date(run.endedAt)),
  };
  const parsed = run.sarif === undefined ? undefined : sarifFindings(run.sarif);
  const findings =
    parsed?.ok === true
      ? mergeScanFindings(read.value.data.findings, parsed.value, {
          scan,
          scans: read.value.data.scans,
          nextId: nextId(read.value.data.findings),
        })
      : [];
  const created = findings.filter((f) => f.scan === scan.id && f.status === 'new').length;
  const saved = await record(
    scan,
    `Quét ${address} theo văn bản số ${permit.id}: ${outcome}, ${findings.length} phát hiện thay đổi (${created} mới)`,
    findings,
  );
  if (!saved.ok) return saved;
  if (outcome === 'failed')
    return err('ERR-S7-06', { scan: scan.id, tool, reason: run.reason ?? '' });
  return ok(scan);
}

/** `listScans` (FR-S7-15): mọi lần quét và lần từ chối tại đầu nhánh. */
export async function listScans(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly ScanRun[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  return read.ok ? ok(read.value.data.scans) : read;
}
