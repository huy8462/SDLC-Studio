/**
 * Mô hình dữ liệu của gói giai đoạn 8 (mục 2.1, 3 của DDD-08; CMP-28; TSK-169): cảnh báo (`Alert`),
 * kết quả chạy thử runbook (`TrialRun`), mục xử lý lỗi (`ErrorHelp`), release notes (`ReleaseNotes`),
 * mục cần cập nhật (`UpdateItem`), bước không chụp được (`CaptureStepFailure`) và ảnh hướng dẫn (thực
 * thể `Screenshot` của DDD-04 với các thuộc tính của giai đoạn 8).
 *
 * Kiểu, lược đồ (khớp lược đồ cùng tên của openapi.yaml) và thứ tự khóa khi ghi tệp. Mục OPS, mục UG
 * nằm trong văn bản (mục 3.3): `OpsItem`, `UgItem` là kết quả đọc văn bản, không lưu riêng.
 */
import { compileSchema } from '@sdlc-studio/core/kernel';

/** Mẫu mã chung như openapi.yaml. */
export const CODE = '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
export const REL_CODE = '^REL-[0-9]+\\.[0-9]+\\.[0-9]+$';
export const BUILD = '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$';
export const SHA256 = '^[0-9a-f]{64}$';
export const OPS_CODE = /^OPS-\d{2,3}$/;
export const UG_CODE = /^UG-\d{2,3}$/;

export const LANGUAGES = ['vi', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const ALERT_LEVELS = ['info', 'warning', 'critical'] as const;
export type AlertLevel = (typeof ALERT_LEVELS)[number];
export const UPDATE_STATUSES = ['pending', 'updated', 'no_change'] as const;
export type UpdateStatus = (typeof UPDATE_STATUSES)[number];
export const OPS_KINDS = ['operation', 'reference'] as const;
export type OpsKind = (typeof OPS_KINDS)[number];
/** Trạng thái chạy thử của mục OPS loại thao tác (mục 4 của DDD-08), tính theo BR-S8-21. */
export const TRIAL_STATES = ['not_run', 'passed', 'failed', 'rerun_needed'] as const;
export type TrialState = (typeof TRIAL_STATES)[number];

/** 8 mục cố định của tài liệu vận hành (FR-S8-01), theo thứ tự của template `ops@1`. */
export const OPS_PARTS = [
  { key: 'overview', vi: 'Tổng quan và sơ đồ triển khai', en: 'Overview and deployment diagram' },
  { key: 'start_stop', vi: 'Khởi động và dừng', en: 'Start and stop' },
  { key: 'config', vi: 'Cấu hình', en: 'Configuration' },
  { key: 'backup', vi: 'Sao lưu và phục hồi', en: 'Backup and restore' },
  {
    key: 'deploy',
    vi: 'Triển khai và rollback',
    en: 'Deployment and rollback',
  },
  { key: 'routine', vi: 'Công việc định kỳ', en: 'Routine tasks' },
  { key: 'monitoring', vi: 'Giám sát và cảnh báo', en: 'Monitoring and alerts' },
  { key: 'contacts', vi: 'Liên hệ và phân cấp xử lý', en: 'Contacts and escalation' },
] as const;

/** 4 phần của release notes (FR-S8-10), theo thứ tự của template `release-notes@1`. */
export const RN_PARTS = [
  { key: 'features', vi: 'Tính năng mới', en: 'New features' },
  { key: 'fixes', vi: 'Lỗi đã sửa', en: 'Fixed defects' },
  { key: 'changes', vi: 'Thay đổi ảnh hưởng tới người dùng', en: 'Changes that affect users' },
  { key: 'known', vi: 'Vấn đề đã biết', en: 'Known issues' },
] as const;

export interface Alert {
  readonly name: string;
  readonly meaning: string;
  readonly level: AlertLevel;
  readonly emitter: string;
  readonly cmp?: string;
  readonly ops?: string;
}

export interface TrialRun {
  readonly ops: string;
  readonly contentHash: string;
  readonly runBy: string;
  readonly date: string;
  readonly environment: string;
  readonly build: string;
  readonly passed: boolean;
  readonly note?: string;
}

/** Kết quả chạy thử khi đọc ra: số thứ tự (tên tệp) và cờ "đã lệch mã băm" (mục 5.2). */
export interface ListedTrialRun extends TrialRun {
  readonly seq: number;
  readonly stale: boolean;
}

export interface ErrorHelp {
  readonly err: string;
  readonly message: string;
  readonly cause: string;
  readonly fix: string;
  readonly ug: string;
}

export interface ReleaseNotes {
  readonly rel: string;
  readonly language: Language;
  readonly frCodes: readonly string[];
  readonly defCodes: readonly string[];
  /** Văn bản Markdown của tệp (đầu ra của `getReleaseNotes`). */
  readonly content?: string;
  /** Mã FR, DEF của REL chưa được nêu (BR-S8-25). */
  readonly missing?: readonly string[];
}

export interface UpdateItem {
  readonly rel: string;
  readonly target: string;
  readonly cause: readonly string[];
  readonly status: UpdateStatus;
  readonly noChangeReason?: string;
  /** Mã băm nội dung của mục lúc lập danh sách (`updated` chỉ nhận khi mã băm đã đổi). */
  readonly baseHash: string;
}

export interface CaptureStepFailure {
  readonly ug: string;
  readonly step: number;
  readonly build: string;
  readonly uiLanguage: Language;
  readonly error: string;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Ảnh hướng dẫn: thực thể `Screenshot` của DDD-04 với thuộc tính giai đoạn 8. */
export interface GuideShot {
  readonly scr: string;
  readonly viewport: string;
  /** Ảnh đã đánh dấu vùng, ở `docs/UG/images/<REL>/<ngôn ngữ>/`. */
  readonly file: string;
  readonly takenAt: string;
  readonly build: string;
  readonly uiLanguage: Language;
  readonly ug: string;
  readonly step: number;
  readonly highlight?: Box;
  readonly environment: string;
  /** REL mà ảnh được chụp cho. */
  readonly rel: string;
  /** Ảnh gốc, ở `.sdlc/stages/S8/screenshots/`. */
  readonly original?: string;
}

/** Thứ tự thuộc tính của từng thực thể khi ghi. */
export const S8_FIELDS = {
  Alert: ['name', 'meaning', 'level', 'emitter', 'cmp', 'ops'],
  TrialRun: ['ops', 'contentHash', 'runBy', 'date', 'environment', 'build', 'passed', 'note'],
  UpdateItem: ['rel', 'target', 'cause', 'status', 'noChangeReason', 'baseHash'],
  CaptureStepFailure: ['ug', 'step', 'build', 'uiLanguage', 'error'],
  GuideShot: [
    'scr',
    'viewport',
    'file',
    'takenAt',
    'build',
    'uiLanguage',
    'ug',
    'step',
    'highlight',
    'environment',
    'rel',
    'original',
  ],
} as const;

/** Thuộc tính chỉ có trong phản hồi của API, không ghi tệp (đối chiếu mô hình dữ liệu; CR-016). */
export const COMPUTED_FIELDS = {
  TrialRun: ['seq', 'stale'],
} as const;

const text = { type: 'string', minLength: 1 } as const;
const code = { type: 'string', pattern: CODE } as const;
const rel = { type: 'string', pattern: REL_CODE } as const;
const build = { type: 'string', pattern: BUILD } as const;
const lang = { enum: [...LANGUAGES] } as const;

export const ALERT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'meaning', 'level', 'emitter'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    meaning: { type: 'string', minLength: 1, maxLength: 2000 },
    level: { enum: [...ALERT_LEVELS] },
    emitter: { type: 'string', minLength: 1, maxLength: 200 },
    cmp: code,
    ops: code,
  },
} as const;

export const TRIAL_RUN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['ops', 'contentHash', 'runBy', 'date', 'environment', 'build', 'passed'],
  properties: {
    ops: code,
    contentHash: { type: 'string', pattern: SHA256 },
    runBy: text,
    date: { type: 'string', format: 'date' },
    environment: text,
    build,
    passed: { type: 'boolean' },
    note: { type: 'string', maxLength: 2000 },
  },
} as const;

export const UPDATE_ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['rel', 'target', 'cause', 'status', 'baseHash'],
  properties: {
    rel,
    target: code,
    cause: { type: 'array', items: text },
    status: { enum: [...UPDATE_STATUSES] },
    noChangeReason: { type: 'string', minLength: 5, maxLength: 500 },
    baseHash: { type: 'string', pattern: SHA256 },
  },
} as const;

export const FAILURE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...S8_FIELDS.CaptureStepFailure],
  properties: {
    ug: code,
    step: { type: 'integer', minimum: 1 },
    build,
    uiLanguage: lang,
    error: text,
  },
} as const;

const box = {
  type: 'object',
  additionalProperties: false,
  required: ['x', 'y', 'width', 'height'],
  properties: {
    x: { type: 'number' },
    y: { type: 'number' },
    width: { type: 'number', minimum: 0 },
    height: { type: 'number', minimum: 0 },
  },
} as const;

export const GUIDE_SHOT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'scr',
    'viewport',
    'file',
    'takenAt',
    'build',
    'uiLanguage',
    'ug',
    'step',
    'environment',
    'rel',
  ],
  properties: {
    scr: code,
    viewport: text,
    file: text,
    takenAt: { type: 'string', format: 'date-time' },
    build,
    uiLanguage: lang,
    ug: code,
    step: { type: 'integer', minimum: 1 },
    highlight: box,
    environment: text,
    rel,
    original: text,
  },
} as const;

export const validateAlerts = compileSchema<{ alerts: Alert[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['alerts'],
  properties: { alerts: { type: 'array', items: ALERT_SCHEMA } },
});
export const validateAlert = compileSchema<Alert>(ALERT_SCHEMA);
export const validateTrialRun = compileSchema<TrialRun>(TRIAL_RUN_SCHEMA);
export const validateUpdates = compileSchema<{ items: UpdateItem[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: UPDATE_ITEM_SCHEMA } },
});
export const validateFailures = compileSchema<{ failures: CaptureStepFailure[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['failures'],
  properties: { failures: { type: 'array', items: FAILURE_SCHEMA } },
});
export const validateShots = compileSchema<{ screenshots: GuideShot[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['screenshots'],
  properties: { screenshots: { type: 'array', items: GUIDE_SHOT_SCHEMA } },
});

/** Tên cảnh báo sau chuẩn hóa hoa thường và khoảng trắng (ERR-S8-01). */
export const normalizeName = (name: string): string =>
  name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
