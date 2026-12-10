/**
 * Hàm thuần của SCR-74 đến SCR-80 (TSK-175): nhóm mục OPS theo 8 phần, cảnh báo chưa có bước xử lý, dòng
 * hiệu lực chạy thử, nhóm ảnh hướng dẫn theo SCR, loại mã của release notes và mục cần cập nhật, kiểm
 * trường của biểu mẫu cảnh báo, chạy thử, lý do "không cần".
 */
import type {
  Alert,
  AlertLevel,
  CaptureStepFailure,
  GuideShot,
  OpsItem,
  TrialRun,
  TrialState,
  UiLanguage,
  UpdateStatus,
} from '../../api/s8.js';
import type { Tone } from '../../components/StatusBadge.js';

const enc = encodeURIComponent;

/** Địa chỉ một màn hình của giai đoạn 8. */
export const s8Link = (projectId: string, path: string) => `/p/${enc(projectId)}/stage/8/${path}`;

/** Vai trò ký Vận hành (như `roles.ts` của gói giai đoạn 8). */
export const OPERATIONS_SIGN = /vận hành|operation/i;

/** Vai trò ký Vận hành của cổng 8; cổng 8 không có vai trò tên Vận hành thì mọi vai trò của cổng 8. */
export function gate8OpsRoles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
): string[] {
  const roles = gates.find((g) => g.gate === 8)?.signRoles ?? [];
  const named = roles.filter((r) => OPERATIONS_SIGN.test(r));
  return named.length > 0 ? named : [...roles];
}

// ---------------------------------------------------------------- SCR-74, SCR-76

export const TRIAL_TONE: Readonly<Record<TrialState, Tone>> = {
  passed: 'green',
  failed: 'red',
  rerun_needed: 'yellow',
  not_run: 'gray',
};

export const ALERT_LEVELS: readonly AlertLevel[] = ['info', 'warning', 'critical'];
export const LEVEL_TONE: Readonly<Record<AlertLevel, Tone>> = {
  info: 'blue',
  warning: 'yellow',
  critical: 'red',
};

/** Một phần của tài liệu vận hành (một trong 8 mục cố định) và các mục OPS trong đó. */
export interface OpsPart {
  readonly index: number | undefined;
  readonly title: string;
  readonly items: OpsItem[];
}

/** Nhóm mục OPS theo phần của template, theo số phần rồi thứ tự trong tài liệu; mục không có phần ở cuối. */
export function opsParts(items: readonly OpsItem[]): OpsPart[] {
  const parts = new Map<string, OpsPart>();
  for (const i of items) {
    const key = i.part?.title ?? '';
    const cur = parts.get(key) ?? { index: i.part?.index, title: key, items: [] };
    cur.items.push(i);
    parts.set(key, cur);
  }
  const order = (p: OpsPart) => (p.title === '' ? Number.MAX_SAFE_INTEGER : (p.index ?? 1e9));
  return [...parts.values()].sort((a, b) => order(a) - order(b));
}

/** Mục loại thao tác chưa có kết quả chạy thử còn hiệu lực (BR-S8-21). */
export const notValidTrials = (items: readonly OpsItem[]) =>
  items.filter((i) => i.kind === 'operation' && i.trialState !== 'passed');

/** Lần chạy thử mới nhất của một mục: ngày lớn nhất, cùng ngày thì số thứ tự lớn nhất. */
export function latestTrial(runs: readonly TrialRun[], ops: string): TrialRun | undefined {
  return runs
    .filter((r) => r.ops === ops)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.seq ?? 0) - (b.seq ?? 0))
    .at(-1);
}

/** Lịch sử chạy thử, mới nhất trước. */
export const trialHistory = (runs: readonly TrialRun[]) =>
  [...runs].sort((a, b) => b.date.localeCompare(a.date) || (b.seq ?? 0) - (a.seq ?? 0));

/** Cảnh báo chưa có bước xử lý: không trỏ tới mục OPS, mục không còn, hoặc mục không có bước. */
export function alertsWithoutSteps(alerts: readonly Alert[], items: readonly OpsItem[]): Alert[] {
  const byCode = new Map(items.map((i) => [i.code, i]));
  return alerts.filter((a) => {
    const item = a.ops === undefined ? undefined : byCode.get(a.ops);
    return item === undefined || item.steps.length === 0;
  });
}

/** Chuẩn hóa tên cảnh báo để so trùng: hoa thường và khoảng trắng (như máy chủ, ERR-S8-01). */
export const alertKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

export interface AlertForm {
  readonly name: string;
  readonly meaning: string;
  readonly emitter: string;
  readonly cmp: string;
}

export type AlertField = 'name' | 'meaning' | 'emitter' | 'cmp';

/** Lỗi của từng trường theo bảng trường SCR-75 (mục 7.2 của SRS-08); khóa của chuỗi lỗi. */
export function alertErrors(f: AlertForm): Partial<Record<AlertField, string>> {
  const out: Partial<Record<AlertField, string>> = {};
  const name = f.name.trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 150) out.name = 'nameLength';
  const meaning = f.meaning.trim();
  if (meaning.length < 10 || meaning.length > 2000) out.meaning = 'meaningLength';
  if (f.emitter.trim().length > 150) out.emitter = 'emitterLength';
  if (f.cmp.trim() !== '' && !/^CMP-\d+$/.test(f.cmp.trim())) out.cmp = 'cmpFormat';
  return out;
}

export const NOTE_MAX = 5000;

// ---------------------------------------------------------------- SCR-78

export const UI_LANGUAGES: readonly UiLanguage[] = ['vi', 'en'];

/** Bộ lọc ngôn ngữ của thư viện ảnh: một ngôn ngữ hoặc tất cả (`''`). */
export type LanguageFilter = UiLanguage | '';

/** Ảnh của một SCR, theo mục UG, bước, ngôn ngữ. */
export interface ShotGroup {
  readonly scr: string;
  readonly shots: GuideShot[];
}

/** Lọc ảnh theo ngôn ngữ giao diện rồi nhóm theo SCR (theo số SCR). */
export function shotGroups(shots: readonly GuideShot[], language: LanguageFilter): ShotGroup[] {
  const groups = new Map<string, GuideShot[]>();
  for (const s of shots) {
    if (language !== '' && s.uiLanguage !== language) continue;
    groups.set(s.scr, [...(groups.get(s.scr) ?? []), s]);
  }
  const num = (code: string) => Number(/(\d+)$/.exec(code)?.[1] ?? Number.NaN);
  const cmp = (a: GuideShot, b: GuideShot) =>
    (a.ug ?? '').localeCompare(b.ug ?? '') ||
    (a.step ?? 0) - (b.step ?? 0) ||
    (a.uiLanguage ?? '').localeCompare(b.uiLanguage ?? '');
  return [...groups.entries()]
    .sort(([a], [b]) => num(a) - num(b) || a.localeCompare(b))
    .map(([scr, list]) => ({ scr, shots: list.sort(cmp) }));
}

/** Bước không chụp được ở ngôn ngữ đang lọc. */
export const failuresOf = (failures: readonly CaptureStepFailure[], language: LanguageFilter) =>
  failures.filter((f) => language === '' || f.uiLanguage === language);

/** Danh sách mã từ ô nhập (cách nhau bởi dấu phẩy, khoảng trắng hoặc xuống dòng), bỏ trùng, viết hoa. */
export function codeList(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}

export const UG_CODE = /^UG-\d+$/;

// ---------------------------------------------------------------- SCR-79, SCR-80

/** Loại của một mã theo tiền tố (FR, DEF, SCR, CMP, OPS, UG...). */
export const codeKind = (code: string) => /^([A-Z]+)-/.exec(code)?.[1] ?? code;

export const UPDATE_TONE: Readonly<Record<UpdateStatus, Tone>> = {
  pending: 'yellow',
  updated: 'green',
  no_change: 'gray',
};

/** Độ dài lý do "Không cần" (như máy chủ). */
export const REASON_MIN = 5;
export const REASON_MAX = 500;

export const reasonOk = (reason: string) =>
  reason.trim().length >= REASON_MIN && reason.trim().length <= REASON_MAX;

/** Mã SCR, FR, CMP, cảnh báo đã đổi trong REL: hợp các lý do của mọi mục, theo thứ tự xuất hiện. */
export function changedCodes(items: readonly { readonly cause: readonly string[] }[]): string[] {
  return [...new Set(items.flatMap((i) => i.cause))];
}

/** Số mục theo trạng thái. */
export function updateStats(items: readonly { readonly status: UpdateStatus }[]): {
  readonly pending: number;
  readonly updated: number;
  readonly noChange: number;
} {
  return {
    pending: items.filter((i) => i.status === 'pending').length,
    updated: items.filter((i) => i.status === 'updated').length,
    noChange: items.filter((i) => i.status === 'no_change').length,
  };
}

/** Màn hình mở để sửa một mục cần cập nhật: OPS về SCR-74, UG về SCR-77. */
export const updateTargetPath = (target: string) =>
  target.startsWith('OPS-') ? 'ops' : 'user-guide';
