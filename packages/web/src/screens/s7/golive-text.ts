/**
 * Hàm thuần của SCR-68 đến SCR-73 (TSK-168): hiệu lực của văn bản cho phép (BR-S7-21), kiểm tra địa
 * chỉ trong phạm vi, mã hiển thị và địa chỉ tạo DEF của phát hiện bảo mật, thứ tự mục checklist, thành
 * phần gói bằng chứng, chọn REL, bản build đang chạy trên production, thời gian dự kiến của kế hoạch
 * rollback, vai trò ký của cổng 7 (mục 5.8 của DDD-07).
 */
import type {
  ChecklistItem,
  EvidenceComponent,
  FindingLevel,
  FindingStatus,
  PentestPermit,
  Release,
  ReleaseStatus,
  SecurityFinding,
} from '../../api/s7.js';
import type { Tone } from '../../components/StatusBadge.js';
import { newDefectQuery } from '../s6/exec-text.js';

const enc = encodeURIComponent;

/** Đường dẫn một màn hình của giai đoạn 7. */
export const s7Link = (projectId: string, path: string) => `/p/${enc(projectId)}/stage/7/${path}`;

/** Ngày giờ ngắn theo ngôn ngữ giao diện (như SCR-67). */
export function dateTimeText(iso: string, language: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(d);
}

/** Ngày (YYYY-MM-DD) dạng dd/mm/yyyy, không đổi múi giờ. */
export function dateText(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : day;
}

/** Giá trị ô `datetime-local` (giờ máy người dùng) thành chuỗi ISO; không hợp lệ: `undefined`. */
export function localToIso(value: string): string | undefined {
  if (value.trim() === '') return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Thời điểm thành giá trị ô `datetime-local` theo giờ máy người dùng. */
export function isoToLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Ngày hôm nay (YYYY-MM-DD) theo giờ máy người dùng. */
export const todayLocal = (d = new Date()) => isoToLocal(d).slice(0, 10);

// ------------------------------------------------------------- văn bản cho phép (SCR-68, BR-S7-21)

export type PermitValidity = 'pending' | 'valid' | 'expired';

/** Hiệu lực tại `now` theo BR-S7-21: còn hiệu lực khi startsAt ≤ now ≤ endsAt (gồm cả hai mốc). */
export function permitValidity(
  p: Pick<PentestPermit, 'startsAt' | 'endsAt'>,
  now: Date,
): PermitValidity {
  const t = now.getTime();
  if (t < new Date(p.startsAt).getTime()) return 'pending';
  if (t > new Date(p.endsAt).getTime()) return 'expired';
  return 'valid';
}

export const VALIDITY_TONE: Readonly<Record<PermitValidity, Tone>> = {
  pending: 'blue',
  valid: 'green',
  expired: 'gray',
};

const HOST =
  /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.?$/i;
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/;
const IPV6 = /^[0-9a-f:]*:[0-9a-f:.]*(?:\/(\d{1,3}))?$/i;

/** Một dòng phạm vi: tên miền, địa chỉ IP hoặc dải CIDR (máy chủ kiểm lại, ERR-S7-05). */
export function addressOk(a: string): boolean {
  const v = a.trim();
  const m = IPV4.exec(v);
  if (m) {
    const octets = m.slice(1, 5).map(Number);
    return octets.every((o) => o <= 255) && (m[5] === undefined || Number(m[5]) <= 32);
  }
  if (v.includes(':')) {
    const six = IPV6.exec(v);
    return six !== null && (six[1] === undefined || Number(six[1]) <= 128);
  }
  // Tên miền không được toàn số (ví dụ 10.0.0 thiếu một phần là IP sai, không phải tên miền).
  return HOST.test(v) && !/^[\d.]+$/.test(v);
}

/** Danh sách nhập mỗi dòng một mục (chấp nhận cả dấu phẩy); bỏ dòng trống và mục trùng. */
export function splitList(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[\n,]/)) {
    const v = part.trim();
    if (v !== '' && !out.includes(v)) out.push(v);
  }
  return out;
}

// ----------------------------------------------------------- phát hiện bảo mật (SCR-69, mục 5.4)

export const FINDING_LEVELS: readonly FindingLevel[] = ['critical', 'high', 'medium', 'low'];
export const FINDING_STATUSES: readonly FindingStatus[] = [
  'new',
  'in_progress',
  'resolved',
  'risk_accepted',
];

export const LEVEL_TONE: Readonly<Record<FindingLevel, Tone>> = {
  critical: 'red',
  high: 'red',
  medium: 'yellow',
  low: 'gray',
};

export const FINDING_STATUS_TONE: Readonly<Record<FindingStatus, Tone>> = {
  new: 'blue',
  in_progress: 'yellow',
  resolved: 'green',
  risk_accepted: 'violet',
};

export type FindingTarget = 'in_progress' | 'resolved' | 'risk_accepted';

/** Trạng thái chuyển được từ một trạng thái (sơ đồ "Phát hiện bảo mật" ở mục 4 của DDD-07). */
export function nextStatuses(s: FindingStatus): FindingTarget[] {
  switch (s) {
    case 'new':
      return ['in_progress', 'risk_accepted'];
    case 'in_progress':
      return ['resolved', 'risk_accepted'];
    case 'risk_accepted':
      return ['in_progress'];
    case 'resolved':
      return [];
  }
}

/** Mã hiển thị của phát hiện: "SEC-" và số thứ tự đủ 3 chữ số (như prototype). */
export const findingCode = (id: number) => `SEC-${String(id).padStart(3, '0')}`;

/** Phát hiện mức Nghiêm trọng, Cao chưa xử lý xong (chưa Đã xử lý, chưa chấp nhận rủi ro). */
export const isOpenSevere = (f: Pick<SecurityFinding, 'level' | 'status'>) =>
  (f.level === 'critical' || f.level === 'high') &&
  (f.status === 'new' || f.status === 'in_progress');

/** Địa chỉ mở biểu mẫu Ghi DEF (SCR-62) với nguồn bảo mật và bản build điền sẵn (FR-S7-17). */
export function securityDefectHref(projectId: string, f: SecurityFinding): string {
  const repro = [
    `${findingCode(f.id)}: ${f.description}`,
    `${f.location}`,
    ...(f.repro ? [f.repro] : []),
  ].join('\n');
  return `/p/${enc(projectId)}/stage/6/defects${newDefectQuery({
    source: 'security',
    build: f.build,
    reproSteps: repro,
  })}`;
}

// ---------------------------------------------------------------------- checklist (SCR-70)

/** 8 mục cố định theo thứ tự của FR-S7-10. */
export const CHECKLIST_KEYS = [
  'build',
  'config',
  'data',
  'backup',
  'monitoring',
  'communication',
  'rollback',
  'ops_docs',
] as const;

/** Mục tính từ trạng thái cổng 8 (BR-S7-25), không sửa tay được. */
export const OPS_DOCS = 'ops_docs';

/** Khóa của mục dự án thêm (cùng mẫu với máy chủ). */
export const CHECKLIST_KEY = /^[a-z][a-z0-9_]{0,39}$/;

/** Mục cố định trước theo thứ tự của FR-S7-10, mục dự án thêm sau theo thứ tự máy chủ trả. */
export function checklistRows(items: readonly ChecklistItem[]): ChecklistItem[] {
  const fixed = CHECKLIST_KEYS as readonly string[];
  const rank = (k: string) => {
    const i = fixed.indexOf(k === 'rollback_plan' ? 'rollback' : k);
    return i === -1 ? fixed.length : i;
  };
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => rank(a.item.key) - rank(b.item.key) || a.i - b.i)
    .map((x) => x.item);
}

/** Mục cố định có tên dịch sẵn (`s7.checklist.keys.<khóa>`); mục dự án thêm hiện đúng khóa. */
export const isFixedChecklistKey = (k: string) =>
  (CHECKLIST_KEYS as readonly string[]).includes(k) || k === 'rollback_plan';

// -------------------------------------------------------------------- gói bằng chứng (SCR-72)

/** 9 thành phần theo bảng ở mục 5.5 của DDD-07. */
export const EVIDENCE_KEYS: readonly EvidenceComponent['key'][] = [
  'scope',
  'signoffs',
  'acceptance',
  'performance',
  'security',
  'open_defects',
  'checklist',
  'rollback_plan',
  'rollback_drill',
];

/** Đủ 9 dòng theo thứ tự của bảng; thành phần máy chủ không trả coi như thiếu. */
export function evidenceRows(components: readonly EvidenceComponent[]): EvidenceComponent[] {
  return EVIDENCE_KEYS.map(
    (key) => components.find((c) => c.key === key) ?? { key, present: false },
  );
}

// -------------------------------------------------------------------------------- REL (SCR-73)

/** Phiên bản x.y.z của REL (mã REL-x.y.z). */
export const VERSION = /^\d+\.\d+\.\d+$/;
/** Mã bản build (cùng mẫu với máy chủ). */
export const BUILD = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export const RELEASE_STATUS_TONE: Readonly<Record<ReleaseStatus, Tone>> = {
  planned: 'blue',
  deployed: 'green',
  failed: 'red',
  rolled_back: 'yellow',
};

const parts = (code: string) => (/(\d+)\.(\d+)\.(\d+)/.exec(code) ?? []).slice(1).map(Number);

/** So hai mã REL theo số phiên bản (mới trước). */
export function compareReleases(a: Pick<Release, 'code'>, b: Pick<Release, 'code'>): number {
  const x = parts(a.code);
  const y = parts(b.code);
  for (let i = 0; i < 3; i++) {
    const d = (y[i] ?? 0) - (x[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** REL mặc định của ô chọn: REL Dự kiến mới nhất, không có thì REL mới nhất. */
export function defaultRelease(releases: readonly Release[]): Release | undefined {
  const sorted = [...releases].sort(compareReleases);
  return sorted.find((r) => r.status === 'planned') ?? sorted[0];
}

/** Bản build đang chạy trên production: bản build của REL Đã triển khai mới nhất. */
export function runningBuild(releases: readonly Release[]): string | undefined {
  const deployed = releases.filter((r) => r.status === 'deployed');
  const newest = deployed.reduce<Release | undefined>((a, r) => {
    if (a === undefined) return r;
    const at = (x: Release) => (x.deployedAt ? new Date(x.deployedAt).getTime() : 0);
    return at(r) > at(a) || (at(r) === at(a) && compareReleases(r, a) < 0) ? r : a;
  }, undefined);
  return newest?.build;
}

/** Kết quả chọn trên biểu mẫu ghi kết quả triển khai, đổi sang `success`, `rolledBack` (BR-S7-24). */
export type DeployOutcome = 'deployed' | 'failed' | 'rolled_back';

export function deploymentFlags(o: DeployOutcome): { success: boolean; rolledBack: boolean } {
  return { success: o === 'deployed', rolledBack: o === 'rolled_back' };
}

/** Ma trận truy vết từ FR tới REL, lọc theo mã REL. */
export function releaseMatrixHref(projectId: string, rel: string): string {
  const q = new URLSearchParams({ start: 'FR+NFR', end: 'REL', q: rel });
  return `/p/${enc(projectId)}/trace/matrix?${q.toString()}`;
}

// --------------------------------------------------------------------- kế hoạch rollback (SCR-71)

/**
 * Thời gian dự kiến (phút) ở mục "Thời gian dự kiến" của kế hoạch rollback (template `rollback@1`):
 * số đầu tiên đi kèm "phút" hoặc "minutes" ngoài dòng hướng dẫn; không có thì `undefined`.
 */
export function plannedMinutes(source: string): number | undefined {
  let inSection = false;
  for (const line of source.split('\n')) {
    if (/^#{1,6}\s/.test(line)) {
      inSection = /(thời gian dự kiến|expected (duration|time)|planned (duration|time))/i.test(
        line,
      );
      continue;
    }
    if (!inSection || line.trim().startsWith('>')) continue;
    const m = /(\d+)\s*(phút|minutes?|min)\b/i.exec(line);
    if (m?.[1]) return Number(m[1]);
  }
  return undefined;
}

// --------------------------------------------------------------- vai trò ký của cổng 7 (mục 5.8)

export const SECURITY_ROLE = /an toàn thông tin|security/i;
export const OPERATIONS_ROLE = /vận hành|operations/i;

/**
 * Vai trò ký của cổng 7 khớp `pattern`; cổng 7 không có vai trò đó (mức rủi ro Trung bình chỉ có
 * "Vận hành") thì mọi vai trò ký của cổng 7 đều được tính.
 */
export function gate7Roles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
  pattern: RegExp,
): string[] {
  const roles = gates.find((g) => g.gate === 7)?.signRoles ?? [];
  const match = roles.filter((r) => pattern.test(r));
  return match.length > 0 ? match : [...roles];
}
