/**
 * Mô hình dữ liệu của gói giai đoạn 4 (mục 3 của DDD-04; TSK-098): bộ quy chuẩn giao diện, duyệt bộ
 * quy chuẩn, luồng màn hình và cạnh của luồng, thiết kế màn hình theo trạng thái, ảnh chụp, vi phạm
 * khả năng truy cập, nhận xét.
 *
 * Nội dung được ký của cổng 4 nằm trong `docs/UIUX/` (`tokens.json`, `flows.yaml`, `screens.yaml`,
 * `prototype/`). Bản ghi của gói nằm trong `.sdlc/stages/S4/`: `tokens-approval.yaml`,
 * `comments.yaml` (`items`), `screenshots/index.yaml` (`viewports`, `screenshots`) cùng tệp ảnh,
 * `a11y/<mã commit ngắn>.yaml` (một lần kiểm tra khả năng truy cập), `flows/<mã commit ngắn>.yaml`
 * (một lần bấm thử luồng, dữ liệu ngoài của CHK-S4-04).
 *
 * Mỗi thực thể có hai lược đồ khi tệp lưu khác hình dạng trả qua API: `DesignTokens` của API là
 * khung nhìn của tệp `tokens.json` (định dạng Design Tokens của W3C, `DesignTokensFile`).
 */
import { compileSchema } from '@sdlc-studio/core/kernel';

/** Bốn trạng thái chung của một SCR (BR-S4-21). */
export const BASE_STATES = ['default', 'loading', 'empty', 'error'] as const;
/** Hai trạng thái được bỏ khi SCR đánh dấu "không tải dữ liệu" (BR-S4-21). */
export const DATA_LOAD_STATES = ['loading', 'empty'] as const;
/** Tiền tố của trạng thái theo mức phân quyền (mục 5.1 của DDD-04). */
export const ROLE_STATE_PREFIX = 'role-';
export const A11Y_IMPACTS = ['minor', 'moderate', 'serious', 'critical'] as const;
/** Mức "nghiêm trọng" theo BR-S4-24: hai mức cao nhất của axe-core. */
export const SEVERE_IMPACTS = ['serious', 'critical'] as const;
export const COMMENT_STATUSES = ['new', 'fixed', 'to_cr', 'wont_fix'] as const;
export const UI_LANGUAGES = ['vi', 'en'] as const;

/** Độ dài nội dung nhận xét (ERR-S4-02). */
export const COMMENT_CONTENT_MIN = 5;
export const COMMENT_CONTENT_MAX = 2000;
/** Độ dài lý do không sửa (ERR-S4-03, BR-S4-23). */
export const WONT_FIX_REASON_MIN = 5;
export const WONT_FIX_REASON_MAX = 1000;
/** Độ dài mã commit ngắn trong tên tệp `a11y/<mã>.yaml`, `flows/<mã>.yaml`. */
export const SHORT_COMMIT_LENGTH = 7;
/** Ba nhóm bắt buộc của `tokens.json` (mục 2.1 của DDD-04). */
export const REQUIRED_TOKEN_GROUPS = ['color', 'typography', 'spacing'] as const;

export type BaseState = (typeof BASE_STATES)[number];
export type A11yImpact = (typeof A11Y_IMPACTS)[number];
export type CommentStatus = (typeof COMMENT_STATUSES)[number];
export type UiLanguage = (typeof UI_LANGUAGES)[number];

/** Giá trị của một mục Design Tokens (`$value`): chuỗi, số, hoặc giá trị ghép. */
export type TokenValue = string | number | boolean | readonly unknown[] | Record<string, unknown>;

/**
 * Một nút của cây Design Tokens: mục có `$value`, hoặc nhóm có các nút con. Khóa bắt đầu bằng `$`
 * là thuộc tính của nút; khóa khác là tên nút con, cũng là một đoạn của tên biến CSS
 * (`color.primary.6` thành `--color-primary-6`).
 */
export interface TokenNode {
  readonly $value?: TokenValue;
  readonly $type?: string;
  readonly $description?: string;
  readonly [name: string]: TokenNode | TokenValue | undefined;
}

/** Một thành phần dùng lại trong `tokens.json`: tên, hoặc tên kèm mô tả. */
export type ComponentSpec =
  | string
  | {
      readonly name: string;
      readonly description?: string;
      readonly [key: string]: string | undefined;
    };

/** Nội dung tệp `tokens.json`: ba nhóm bắt buộc, các nhóm khác và danh sách thành phần. */
export interface DesignTokensFile {
  readonly $description?: string;
  readonly color: TokenNode;
  readonly typography: TokenNode;
  readonly spacing: TokenNode;
  readonly components: readonly ComponentSpec[];
  readonly [group: string]: TokenNode | readonly ComponentSpec[] | string | undefined;
}

/** Bộ quy chuẩn giao diện (`DesignTokens`) như trả qua API: khung nhìn của `tokens.json`. */
export interface DesignTokens {
  readonly colors: TokenNode;
  readonly typography: TokenNode;
  readonly spacing: TokenNode;
  readonly components: readonly string[];
}

/** Duyệt bộ quy chuẩn (`TokensApproval`); `tokensHash` là SHA-256 của `tokens.json`. */
export interface TokensApproval {
  readonly approvedBy: string;
  readonly approvedAt: string;
  readonly tokensHash: string;
}

/** Cạnh của luồng màn hình (`FlowEdge`). */
export interface FlowEdge {
  readonly from: string;
  readonly to: string;
  readonly action: string;
}

/** Luồng màn hình (`ScreenFlow`), một luồng cho mỗi UC; `name` là tên UC để hiển thị. */
export interface ScreenFlow {
  readonly uc: string;
  readonly name?: string;
  readonly nodes: readonly string[];
  readonly edges: readonly FlowEdge[];
}

/** Thiết kế màn hình (`ScreenDesign`): một cặp (SCR, trạng thái). */
export interface ScreenDesign {
  readonly scr: string;
  readonly state: string;
  /** Đường dẫn tệp HTML, tính từ `docs/UIUX`, luôn nằm trong `prototype/` (FR-S4-13). */
  readonly file: string;
  readonly fields: readonly string[];
  readonly noDataLoad: boolean;
  readonly noDataLoadReason?: string;
}

/** Vùng đánh dấu trên ảnh, tính bằng điểm ảnh. */
export interface Highlight {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Ảnh chụp (`Screenshot`), dùng chung cho giai đoạn 4 và giai đoạn 8. */
export interface Screenshot {
  readonly scr: string;
  readonly state?: string;
  readonly viewport: string;
  readonly commit?: string;
  readonly build?: string;
  readonly uiLanguage?: UiLanguage;
  readonly ug?: string;
  readonly step?: number;
  /** Đường dẫn tệp PNG, tính từ thư mục `screenshots/`. */
  readonly file: string;
  readonly highlight?: Highlight;
  readonly takenAt: string;
  readonly environment?: string;
  /** Giai đoạn 8: REL mà ảnh được chụp cho (CR-016). */
  readonly rel?: string;
  /** Giai đoạn 8: ảnh gốc chưa đánh dấu vùng (CR-016). */
  readonly original?: string;
}

/** Kích thước đã dùng khi chụp, ghi kèm trong `index.yaml`. */
export interface ScreenshotViewport {
  readonly name: string;
  readonly label?: string;
  readonly width: number;
  readonly height: number;
}

/** Nội dung `screenshots/index.yaml`. */
export interface ScreenshotIndex {
  readonly viewports: readonly ScreenshotViewport[];
  readonly screenshots: readonly Screenshot[];
}

/** Vi phạm khả năng truy cập (`A11yViolation`). */
export interface A11yViolation {
  readonly scr: string;
  readonly state: string;
  readonly rule: string;
  readonly impact: A11yImpact;
  readonly element: string;
  readonly commit: string;
}

export type A11ySummary = Readonly<Record<A11yImpact, number>>;

/** Nội dung một tệp `a11y/<mã commit ngắn>.yaml`: một lần kiểm tra. */
export interface A11yReport {
  readonly checkedAt: string;
  readonly commit: string;
  /** Số thiết kế đã kiểm. */
  readonly checked?: number;
  readonly summary?: A11ySummary;
  readonly violations: readonly A11yViolation[];
}

/** Kết quả bấm thử một luồng (CHK-S4-04). */
export interface FlowCheck {
  readonly uc: string;
  /** Số bước đã chạy. */
  readonly steps: number;
  readonly pass: boolean;
}

/** Nội dung một tệp `flows/<mã commit ngắn>.yaml`: một lần bấm thử mọi luồng. */
export interface FlowCheckReport {
  readonly checkedAt: string;
  readonly commit: string;
  readonly flows: readonly FlowCheck[];
}

/** Nhận xét (`DesignComment`). */
export interface DesignComment {
  readonly id: number;
  readonly scr: string;
  readonly content: string;
  readonly author: string;
  readonly at: string;
  readonly status: CommentStatus;
  readonly crCode?: string;
  readonly wontFixReason?: string;
}

/** Thứ tự thuộc tính của từng thực thể, như openapi.yaml. */
export const FIELDS = {
  DesignTokens: ['colors', 'typography', 'spacing', 'components'],
  TokensApproval: ['approvedBy', 'approvedAt', 'tokensHash'],
  ScreenFlow: ['uc', 'name', 'nodes', 'edges'],
  FlowEdge: ['from', 'to', 'action'],
  ScreenDesign: ['scr', 'state', 'file', 'fields', 'noDataLoad', 'noDataLoadReason'],
  Screenshot: [
    'scr',
    'state',
    'viewport',
    'commit',
    'build',
    'uiLanguage',
    'ug',
    'step',
    'file',
    'highlight',
    'takenAt',
    'environment',
    'rel',
    'original',
  ],
  A11yViolation: ['scr', 'state', 'rule', 'impact', 'element', 'commit'],
  DesignComment: ['id', 'scr', 'content', 'author', 'at', 'status', 'crCode', 'wontFixReason'],
} as const;

/** Thứ tự khóa khi ghi tệp, cho các bản ghi không phải thực thể của API. */
export const FILE_FIELDS = {
  ScreenFlow: ['uc', 'name', 'nodes', 'edges'],
  ScreenshotViewport: ['name', 'label', 'width', 'height'],
  Highlight: ['x', 'y', 'width', 'height'],
  A11yReport: ['checkedAt', 'commit', 'checked', 'summary', 'violations'],
  FlowCheckReport: ['checkedAt', 'commit', 'flows'],
  FlowCheck: ['uc', 'steps', 'pass'],
} as const;

const CODE = '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';
/** Mã commit đầy đủ hoặc ngắn (tệp của `tools/uiux` ghi mã ngắn). */
export const COMMIT_PATTERN = '^[0-9a-f]{7,40}$';
/** Trạng thái của một thiết kế: bốn trạng thái chung, `role-<tên quyền>` hoặc `role:<quyền>`. */
export const STATE_PATTERN =
  '^(default|loading|empty|error|role-[a-z0-9]+(-[a-z0-9]+)*|role:[^\\s/\\\\]+( [^\\s/\\\\]+)*)$';
/** Tệp thiết kế: HTML trong thư mục riêng `prototype/` (FR-S4-13), không có đoạn `..`. */
export const DESIGN_FILE_PATTERN = '^(?!.*(^|/)\\.\\.?(/|$))prototype/[^\\\\:*?"<>|]+\\.html$';
/** Tệp ảnh: PNG, đường dẫn tương đối trong thư mục `screenshots/`. */
export const IMAGE_FILE_PATTERN = '^(?!/)(?!.*(^|/)\\.\\.?(/|$))[^\\\\:*?"<>|]+\\.png$';
/** Tên một nút của cây Design Tokens (đoạn của tên biến CSS). */
export const TOKEN_NAME_PATTERN = '^[A-Za-z0-9][A-Za-z0-9_-]*$';
const CR_PATTERN = '^CR-[0-9]{2,}$';

const text = { type: 'string', minLength: 1 } as const;
const code = { type: 'string', pattern: CODE } as const;
const commit = { type: 'string', pattern: COMMIT_PATTERN } as const;
const dateTime = { type: 'string', format: 'date-time' } as const;
const count = { type: 'integer', minimum: 0 } as const;

/** Lược đồ đệ quy của một nút Design Tokens. */
const TOKEN_DEFS = {
  node: {
    type: 'object',
    minProperties: 1,
    properties: {
      $value: { not: { type: 'null' } },
      $type: text,
      $description: { type: 'string' },
      $extensions: { type: 'object' },
    },
    patternProperties: { [TOKEN_NAME_PATTERN]: { $ref: '#/$defs/node' } },
    additionalProperties: false,
    // Mục có `$value` thì không có nút con.
    if: { type: 'object', required: ['$value'], properties: { $value: true } },
    then: { type: 'object', propertyNames: { pattern: '^\\$' } },
  },
} as const;

const COMPONENT_SPEC_SCHEMA = {
  anyOf: [
    text,
    {
      type: 'object',
      required: ['name'],
      properties: { name: text, description: { type: 'string' } },
      additionalProperties: { type: 'string' },
    },
  ],
} as const;

/** Lược đồ của tệp `tokens.json`. */
export const TOKENS_FILE_SCHEMA = {
  $defs: TOKEN_DEFS,
  type: 'object',
  required: [...REQUIRED_TOKEN_GROUPS, 'components'],
  properties: {
    $schema: { type: 'string' },
    $description: { type: 'string' },
    color: { $ref: '#/$defs/node' },
    typography: { $ref: '#/$defs/node' },
    spacing: { $ref: '#/$defs/node' },
    components: { type: 'array', items: COMPONENT_SPEC_SCHEMA },
  },
  patternProperties: {
    '^(?!(components|color|typography|spacing)$)[A-Za-z0-9][A-Za-z0-9_-]*$': {
      $ref: '#/$defs/node',
    },
  },
  additionalProperties: false,
} as const;

export const DESIGN_TOKENS_SCHEMA = {
  $defs: TOKEN_DEFS,
  type: 'object',
  additionalProperties: false,
  required: ['colors', 'typography', 'spacing', 'components'],
  properties: {
    colors: { $ref: '#/$defs/node' },
    typography: { $ref: '#/$defs/node' },
    spacing: { $ref: '#/$defs/node' },
    components: { type: 'array', items: text },
  },
} as const;

export const APPROVAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['approvedBy', 'approvedAt', 'tokensHash'],
  properties: {
    approvedBy: text,
    approvedAt: dateTime,
    tokensHash: { type: 'string', pattern: '^[0-9a-f]{64}$' },
  },
} as const;

export const FLOW_EDGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['from', 'to', 'action'],
  properties: { from: code, to: code, action: text },
} as const;

export const SCREEN_FLOW_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['uc', 'nodes', 'edges'],
  properties: {
    uc: code,
    name: { type: 'string' },
    nodes: { type: 'array', minItems: 1, items: code },
    edges: { type: 'array', items: FLOW_EDGE_SCHEMA },
  },
} as const;

/** Một luồng trong `flows.yaml`: như `ScreenFlow` (tên UC có trong hợp đồng từ TSK-115). */
const FLOW_FILE_ITEM_SCHEMA = SCREEN_FLOW_SCHEMA;

export const SCREEN_DESIGN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['scr', 'state', 'file', 'fields', 'noDataLoad'],
  properties: {
    scr: code,
    state: { type: 'string', pattern: STATE_PATTERN },
    file: { type: 'string', pattern: DESIGN_FILE_PATTERN },
    fields: { type: 'array', items: text },
    noDataLoad: { type: 'boolean' },
    noDataLoadReason: text,
  },
  // Lý do bắt buộc khi đánh dấu "không tải dữ liệu".
  if: { type: 'object', required: ['noDataLoad'], properties: { noDataLoad: { const: true } } },
  then: { type: 'object', required: ['noDataLoadReason'], properties: { noDataLoadReason: text } },
} as const;

const HIGHLIGHT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['x', 'y', 'width', 'height'],
  properties: { x: count, y: count, width: count, height: count },
} as const;

export const SCREENSHOT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['scr', 'viewport', 'file', 'takenAt'],
  properties: {
    scr: code,
    state: { type: 'string', pattern: STATE_PATTERN },
    viewport: text,
    commit,
    build: text,
    uiLanguage: { enum: UI_LANGUAGES },
    ug: code,
    step: { type: 'integer', minimum: 1 },
    file: { type: 'string', pattern: IMAGE_FILE_PATTERN },
    highlight: HIGHLIGHT_SCHEMA,
    takenAt: dateTime,
    environment: text,
    rel: text,
    original: text,
  },
} as const;

const SCREENSHOT_VIEWPORT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'width', 'height'],
  properties: {
    name: text,
    label: { type: 'string' },
    width: { type: 'integer', minimum: 1 },
    height: { type: 'integer', minimum: 1 },
  },
} as const;

export const A11Y_VIOLATION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['scr', 'state', 'rule', 'impact', 'element', 'commit'],
  properties: {
    scr: code,
    state: { type: 'string', pattern: STATE_PATTERN },
    rule: text,
    impact: { enum: A11Y_IMPACTS },
    element: text,
    commit,
  },
} as const;

export const DESIGN_COMMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'scr', 'content', 'author', 'at', 'status'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    scr: code,
    content: { type: 'string', minLength: COMMENT_CONTENT_MIN, maxLength: COMMENT_CONTENT_MAX },
    author: text,
    at: dateTime,
    status: { enum: COMMENT_STATUSES },
    crCode: { type: 'string', pattern: CR_PATTERN },
    wontFixReason: {
      type: 'string',
      minLength: WONT_FIX_REASON_MIN,
      maxLength: WONT_FIX_REASON_MAX,
    },
  },
  allOf: [
    {
      if: { type: 'object', required: ['status'], properties: { status: { const: 'to_cr' } } },
      then: { type: 'object', required: ['crCode'], properties: { crCode: true } },
    },
    {
      if: { type: 'object', required: ['status'], properties: { status: { const: 'wont_fix' } } },
      then: { type: 'object', required: ['wontFixReason'], properties: { wontFixReason: true } },
    },
  ],
} as const;

export const validateTokensFile = compileSchema<DesignTokensFile>(TOKENS_FILE_SCHEMA);
export const validateDesignTokens = compileSchema<DesignTokens>(DESIGN_TOKENS_SCHEMA);
export const validateApproval = compileSchema<TokensApproval>(APPROVAL_SCHEMA);
export const validateFlows = compileSchema<{ flows: ScreenFlow[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['flows'],
  properties: { flows: { type: 'array', items: FLOW_FILE_ITEM_SCHEMA } },
});
export const validateScreens = compileSchema<{ screens: ScreenDesign[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['screens'],
  properties: { screens: { type: 'array', items: SCREEN_DESIGN_SCHEMA } },
});
export const validateScreenshotIndex = compileSchema<{
  viewports?: ScreenshotViewport[];
  screenshots: Screenshot[];
}>({
  type: 'object',
  additionalProperties: false,
  required: ['screenshots'],
  properties: {
    viewports: { type: 'array', items: SCREENSHOT_VIEWPORT_SCHEMA },
    screenshots: { type: 'array', items: SCREENSHOT_SCHEMA },
  },
});
export const validateA11yReport = compileSchema<A11yReport>({
  type: 'object',
  additionalProperties: false,
  required: ['checkedAt', 'commit', 'violations'],
  properties: {
    checkedAt: dateTime,
    commit,
    checked: count,
    summary: {
      type: 'object',
      additionalProperties: false,
      required: [...A11Y_IMPACTS],
      properties: Object.fromEntries(A11Y_IMPACTS.map((i) => [i, count])),
    },
    violations: { type: 'array', items: A11Y_VIOLATION_SCHEMA },
  },
});
export const validateFlowCheckReport = compileSchema<FlowCheckReport>({
  type: 'object',
  additionalProperties: false,
  required: ['checkedAt', 'commit', 'flows'],
  properties: {
    checkedAt: dateTime,
    commit,
    flows: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['uc', 'steps', 'pass'],
        properties: { uc: code, steps: count, pass: { type: 'boolean' } },
      },
    },
  },
});
export const validateComments = compileSchema<{ items: DesignComment[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: DESIGN_COMMENT_SCHEMA } },
});
export const validateComment = compileSchema<DesignComment>(DESIGN_COMMENT_SCHEMA);

/** Tên của một thành phần dùng lại. */
export function componentName(c: ComponentSpec): string {
  return typeof c === 'string' ? c : c.name;
}

/** Khung nhìn `DesignTokens` của API từ nội dung `tokens.json`. Hàm thuần. */
export function designTokensView(file: DesignTokensFile): DesignTokens {
  return {
    colors: file.color,
    typography: file.typography,
    spacing: file.spacing,
    components: file.components.map(componentName),
  };
}

/** Một mục Design Tokens với tên biến CSS (không có `--`) và giá trị đã khai báo. */
export interface TokenEntry {
  readonly path: readonly string[];
  readonly name: string;
  readonly type?: string;
  readonly value: TokenValue;
}

/**
 * Tên biến CSS (không có `--`) của một mục theo đường dẫn: các đoạn nối bằng `-`
 * (`color.primary.6` thành `color-primary-6`); nhóm `typography` bỏ tiền tố
 * (`typography.font-size.md` thành `font-size-md`), như `tools/uiux/gen.py`.
 */
export function tokenCssName(path: readonly string[]): string {
  return path.join('-').replace(/^typography-/, '');
}

/** Mọi mục của bộ quy chuẩn theo thứ tự trong tệp, không gồm `components`. Hàm thuần. */
export function tokenEntries(file: DesignTokensFile): TokenEntry[] {
  const out: TokenEntry[] = [];
  const walk = (node: TokenNode, path: string[], inheritedType?: string) => {
    const type = node.$type ?? inheritedType;
    if (node.$value !== undefined) {
      out.push({
        path,
        name: tokenCssName(path),
        ...(type === undefined ? {} : { type }),
        value: node.$value,
      });
      return;
    }
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$') || typeof v !== 'object' || v === null || Array.isArray(v)) continue;
      walk(v as TokenNode, [...path, k], type);
    }
  };
  for (const [group, node] of Object.entries(file)) {
    if (group === 'components' || group.startsWith('$')) continue;
    if (typeof node === 'object' && node !== null && !Array.isArray(node))
      walk(node as TokenNode, [group]);
  }
  return out;
}

/** Vi phạm ở mức "nghiêm trọng" (BR-S4-24). */
export function isSevere(impact: A11yImpact): boolean {
  return (SEVERE_IMPACTS as readonly string[]).includes(impact);
}

/** Số vi phạm theo mức. Hàm thuần. */
export function a11ySummary(violations: readonly Pick<A11yViolation, 'impact'>[]): A11ySummary {
  const s: Record<A11yImpact, number> = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  for (const v of violations) s[v.impact] += 1;
  return s;
}

/** Tệp thiết kế theo quy ước `prototype/<SCR>/<trạng thái>.html` (mục 2.1 của DDD-04). */
export function designFile(scr: string, state: string): string {
  return `prototype/${scr}/${state}.html`;
}

/** Tệp ảnh trong `screenshots/`: `<SCR>/<trạng thái>@<tên kích thước>.png` (mục 5.3 của DDD-04). */
export function screenshotFile(scr: string, state: string, viewport: string): string {
  return `${scr}/${state}@${viewport}.png`;
}

/** Số thứ tự cho nhận xét mới: lớn nhất cộng một. */
export function nextCommentId(items: readonly Pick<DesignComment, 'id'>[]): number {
  return items.reduce((m, c) => Math.max(m, c.id), 0) + 1;
}
