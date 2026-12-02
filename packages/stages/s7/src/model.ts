/**
 * Mô hình dữ liệu của gói giai đoạn 7 (mục 3.2 của DDD-07; CMP-27; TSK-159): kết quả đo hiệu năng
 * (`PerfResult`), văn bản cho phép pentest (`PentestPermit`), lần quét hoặc lần từ chối (`ScanRun`),
 * phát hiện bảo mật (`SecurityFinding`), mục checklist go-live (`ChecklistItem`), biên bản diễn tập
 * rollback (`RollbackDrill`), gói bằng chứng (`EvidencePack`, `EvidenceComponent`) và REL (`Release`).
 *
 * Kiểu, lược đồ (khớp lược đồ cùng tên của openapi.yaml) và thứ tự khóa khi ghi tệp. Số thập phân của
 * `PerfResult` (`threshold`, `measured`) lưu dạng chuỗi để phép so BR-S7-23 không lệch do số thực.
 * Kịch bản tải là một dòng của `docs/RELEASE/perf/scenarios.yaml` (`PerfScenario`, cuối mục 3.2).
 */
import { compileSchema } from '@sdlc-studio/core/kernel';

/** Mẫu mã chung (FR, NFR, DEF...) như openapi.yaml. */
export const CODE = '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
/** Mã REL: `REL-<phiên bản>` (mục 3.2 của DDD-07). */
export const REL_CODE = '^REL-[0-9]+\\.[0-9]+\\.[0-9]+$';
/** Số thập phân viết bằng dấu chấm, như `decimal` của openapi.yaml. */
export const DECIMAL = '^-?[0-9]+(\\.[0-9]+)?$';
/** Bản build: chữ, số, dấu chấm, gạch ngang, gạch dưới (dùng làm tên tệp `perf/<bản build>.yaml`). */
export const BUILD = '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$';
const COMMIT = '^[0-9a-f]{40}$';
const SHA256 = '^[0-9a-f]{64}$';

export const COMPARATORS = ['lte', 'lt', 'gte', 'gt'] as const;
export type Comparator = (typeof COMPARATORS)[number];
export const SCAN_OUTCOMES = ['completed', 'stopped_at_deadline', 'failed', 'refused'] as const;
export type ScanOutcome = (typeof SCAN_OUTCOMES)[number];
export const FINDING_LEVELS = ['low', 'medium', 'high', 'critical'] as const;
export type FindingLevel = (typeof FINDING_LEVELS)[number];
export const FINDING_STATUSES = ['new', 'in_progress', 'resolved', 'risk_accepted'] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];
export const FINDING_SOURCES = ['tool', 'external_report'] as const;
export type FindingSource = (typeof FINDING_SOURCES)[number];
export const RELEASE_STATUSES = ['planned', 'deployed', 'failed', 'rolled_back'] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];
/** 8 mục cố định của checklist go-live (FR-S7-10; mục 5.5 của DDD-07). */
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
/** 9 thành phần của gói bằng chứng (FR-S7-12). */
export const EVIDENCE_KEYS = [
  'scope',
  'signoffs',
  'acceptance',
  'performance',
  'security',
  'open_defects',
  'checklist',
  'rollback_plan',
  'rollback_drill',
] as const;
export type EvidenceKey = (typeof EVIDENCE_KEYS)[number];
/** Lỗi có thể ghi vào `ScanRun.refusalCode` (mục 5.3 của DDD-07). */
export const REFUSAL_CODES = ['ERR-S7-01', 'ERR-S7-02', 'ERR-S7-03', 'ERR-S7-04'] as const;

export interface PerfResult {
  readonly nfr: string;
  readonly scenario: string;
  readonly build: string;
  readonly environment: string;
  readonly sizing: string;
  readonly metric: string;
  readonly comparator: Comparator;
  readonly threshold: string;
  readonly measured: string;
  readonly passed: boolean;
  readonly at: string;
}

export interface PentestPermit {
  readonly id: number;
  readonly targetSystem: string;
  readonly addresses: readonly string[];
  readonly includesProduction: boolean;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly grantedBy: string;
  readonly file: string;
}

export interface ScanRun {
  readonly id: number;
  readonly permit?: number;
  readonly address: string;
  readonly tool: string;
  readonly requestedBy: string;
  readonly requestedAt: string;
  readonly outcome: ScanOutcome;
  readonly refusalCode?: string;
  readonly startedAt?: string;
  readonly endedAt?: string;
  readonly build?: string;
}

export interface SecurityFinding {
  readonly id: number;
  readonly description: string;
  readonly level: FindingLevel;
  readonly location: string;
  readonly repro?: string;
  readonly recommendation?: string;
  readonly status: FindingStatus;
  readonly acceptReason?: string;
  readonly acceptedBy?: string;
  readonly def?: string;
  readonly build: string;
  readonly source: FindingSource;
  readonly scan?: number;
}

export interface ChecklistItem {
  readonly key: string;
  readonly owner: string;
  readonly done: boolean;
  readonly note?: string;
}

export interface RollbackDrill {
  readonly build: string;
  readonly environment: string;
  readonly performedBy: string;
  readonly date: string;
  readonly actualMinutes: number;
  readonly passed: boolean;
}

export interface EvidenceComponent {
  readonly key: EvidenceKey;
  readonly present: boolean;
  readonly source?: string;
}

export interface EvidencePack {
  readonly rel: string;
  readonly components: readonly EvidenceComponent[];
  readonly commit: string;
  readonly fileHash?: string;
}

export interface Release {
  readonly code: string;
  readonly build: string;
  readonly frCodes: readonly string[];
  readonly defCodes?: readonly string[];
  readonly status: ReleaseStatus;
  readonly deployedAt?: string;
  readonly deployedBy?: string;
  readonly result?: string;
}

/** Một kịch bản tải (một dòng của `scenarios.yaml`; cuối mục 3.2 của DDD-07). */
export interface PerfScenario {
  readonly nfr: string;
  /** Tệp kịch bản, tương đối với `docs/RELEASE/perf/`. */
  readonly script: string;
  readonly targetLoad: number;
  readonly durationSeconds: number;
  readonly metric: string;
  readonly comparator: Comparator;
  readonly threshold: string;
  readonly unit: string;
}

/** Thứ tự thuộc tính của từng thực thể khi ghi, như openapi.yaml. */
export const S7_FIELDS = {
  PerfResult: [
    'nfr',
    'scenario',
    'build',
    'environment',
    'sizing',
    'metric',
    'comparator',
    'threshold',
    'measured',
    'passed',
    'at',
  ],
  PentestPermit: [
    'id',
    'targetSystem',
    'addresses',
    'includesProduction',
    'startsAt',
    'endsAt',
    'grantedBy',
    'file',
  ],
  ScanRun: [
    'id',
    'permit',
    'address',
    'tool',
    'requestedBy',
    'requestedAt',
    'outcome',
    'refusalCode',
    'startedAt',
    'endedAt',
    'build',
  ],
  SecurityFinding: [
    'id',
    'description',
    'level',
    'location',
    'repro',
    'recommendation',
    'status',
    'acceptReason',
    'acceptedBy',
    'def',
    'build',
    'source',
    'scan',
  ],
  ChecklistItem: ['key', 'owner', 'done', 'note'],
  RollbackDrill: ['build', 'environment', 'performedBy', 'date', 'actualMinutes', 'passed'],
  EvidencePack: ['rel', 'components', 'commit', 'fileHash'],
  EvidenceComponent: ['key', 'present', 'source'],
  Release: ['code', 'build', 'frCodes', 'defCodes', 'status', 'deployedAt', 'deployedBy', 'result'],
  PerfScenario: [
    'nfr',
    'script',
    'targetLoad',
    'durationSeconds',
    'metric',
    'comparator',
    'threshold',
    'unit',
  ],
} as const;

const text = { type: 'string', minLength: 1 } as const;
const code = { type: 'string', pattern: CODE } as const;
const at = { type: 'string', format: 'date-time' } as const;
const id = { type: 'integer', minimum: 1 } as const;
const decimal = { type: 'string', pattern: DECIMAL } as const;
const build = { type: 'string', pattern: BUILD } as const;

export const PERF_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...S7_FIELDS.PerfResult],
  properties: {
    nfr: code,
    scenario: text,
    build,
    environment: text,
    sizing: { type: 'string' },
    metric: text,
    comparator: { enum: [...COMPARATORS] },
    threshold: decimal,
    measured: decimal,
    passed: { type: 'boolean' },
    at,
  },
} as const;

export const PENTEST_PERMIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...S7_FIELDS.PentestPermit],
  properties: {
    id,
    targetSystem: text,
    addresses: { type: 'array', minItems: 1, items: text },
    includesProduction: { type: 'boolean' },
    startsAt: at,
    endsAt: at,
    grantedBy: text,
    file: text,
  },
} as const;

export const SCAN_RUN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'address', 'tool', 'requestedBy', 'requestedAt', 'outcome'],
  properties: {
    id,
    permit: id,
    address: text,
    tool: text,
    requestedBy: text,
    requestedAt: at,
    outcome: { enum: [...SCAN_OUTCOMES] },
    refusalCode: { enum: [...REFUSAL_CODES] },
    startedAt: at,
    endedAt: at,
    build,
  },
} as const;

export const SECURITY_FINDING_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'description', 'level', 'location', 'status', 'build', 'source'],
  properties: {
    id,
    description: text,
    level: { enum: [...FINDING_LEVELS] },
    location: text,
    repro: text,
    recommendation: text,
    status: { enum: [...FINDING_STATUSES] },
    acceptReason: text,
    acceptedBy: text,
    def: code,
    build,
    source: { enum: [...FINDING_SOURCES] },
    scan: id,
  },
} as const;

export const CHECKLIST_ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['key', 'owner', 'done'],
  properties: {
    key: { type: 'string', pattern: '^[a-z][a-z0-9_]{0,39}$' },
    owner: { type: 'string', maxLength: 100 },
    done: { type: 'boolean' },
    note: { type: 'string', maxLength: 2000 },
  },
} as const;

export const ROLLBACK_DRILL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...S7_FIELDS.RollbackDrill],
  properties: {
    build,
    environment: text,
    performedBy: text,
    date: { type: 'string', format: 'date' },
    actualMinutes: { type: 'integer', minimum: 1 },
    passed: { type: 'boolean' },
  },
} as const;

export const EVIDENCE_COMPONENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['key', 'present'],
  properties: {
    key: { enum: [...EVIDENCE_KEYS] },
    present: { type: 'boolean' },
    source: text,
  },
} as const;

export const EVIDENCE_PACK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['rel', 'components', 'commit'],
  properties: {
    rel: { type: 'string', pattern: REL_CODE },
    components: { type: 'array', items: EVIDENCE_COMPONENT_SCHEMA },
    commit: { type: 'string', pattern: COMMIT },
    fileHash: { type: 'string', pattern: SHA256 },
  },
} as const;

export const RELEASE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['code', 'build', 'frCodes', 'status'],
  properties: {
    code: { type: 'string', pattern: REL_CODE },
    build,
    frCodes: { type: 'array', items: code },
    defCodes: { type: 'array', items: code },
    status: { enum: [...RELEASE_STATUSES] },
    deployedAt: at,
    deployedBy: text,
    result: { type: 'string', maxLength: 5000 },
  },
} as const;

export const PERF_SCENARIO_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [...S7_FIELDS.PerfScenario],
  properties: {
    nfr: code,
    script: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9._/-]*\\.js$' },
    targetLoad: { type: 'integer', minimum: 1, maximum: 100000 },
    durationSeconds: { type: 'integer', minimum: 1, maximum: 86400 },
    metric: text,
    comparator: { enum: [...COMPARATORS] },
    threshold: decimal,
    unit: text,
  },
} as const;

export const validatePerfResults = compileSchema<{ results: PerfResult[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['results'],
  properties: { results: { type: 'array', items: PERF_RESULT_SCHEMA } },
});
export const validatePermit = compileSchema<PentestPermit>(PENTEST_PERMIT_SCHEMA);
export const validateScanRun = compileSchema<ScanRun>(SCAN_RUN_SCHEMA);
export const validateFinding = compileSchema<SecurityFinding>(SECURITY_FINDING_SCHEMA);
export const validateChecklist = compileSchema<{ items: ChecklistItem[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: CHECKLIST_ITEM_SCHEMA } },
});
export const validateDrill = compileSchema<RollbackDrill>(ROLLBACK_DRILL_SCHEMA);
export const validateEvidencePack = compileSchema<EvidencePack>(EVIDENCE_PACK_SCHEMA);
export const validateRelease = compileSchema<Release>(RELEASE_SCHEMA);
export const validateScenarios = compileSchema<{ scenarios: PerfScenario[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['scenarios'],
  properties: { scenarios: { type: 'array', items: PERF_SCENARIO_SCHEMA } },
});

/**
 * So giá trị đo với ngưỡng theo BR-S7-23 bằng phép so trên số thập phân (không qua số thực): hai
 * chuỗi được đưa về cùng số chữ số sau dấu chấm rồi so như số nguyên lớn. Hàm thuần.
 */
export function compareDecimal(a: string, b: string): -1 | 0 | 1 {
  const parse = (s: string) => {
    const neg = s.startsWith('-');
    const [int = '0', frac = ''] = (neg ? s.slice(1) : s).split('.');
    return { neg, int, frac };
  };
  const x = parse(a);
  const y = parse(b);
  const scale = Math.max(x.frac.length, y.frac.length);
  const big = (p: { neg: boolean; int: string; frac: string }) =>
    (p.neg ? -1n : 1n) * BigInt(p.int + p.frac.padEnd(scale, '0'));
  const d = big(x) - big(y);
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}

/** `passed` của BR-S7-23: giá trị đo thỏa phép so sánh với ngưỡng. */
export function meetsThreshold(
  measured: string,
  comparator: Comparator,
  threshold: string,
): boolean {
  const c = compareDecimal(measured, threshold);
  switch (comparator) {
    case 'lte':
      return c <= 0;
    case 'lt':
      return c < 0;
    case 'gte':
      return c >= 0;
    case 'gt':
      return c > 0;
  }
}

/** Số đo dạng số thực thành chuỗi thập phân (tối đa 6 chữ số sau dấu chấm, bỏ số 0 thừa). */
export function decimalOf(n: number): string {
  if (!Number.isFinite(n)) throw new RangeError(`Giá trị đo không hữu hạn: ${n}`);
  const s = n.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  return s === '-0' ? '0' : s;
}
