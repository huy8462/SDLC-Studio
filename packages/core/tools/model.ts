/**
 * Mô hình của bộ chạy công cụ ngoài (CMP-18; API-09 `tools.run`; mục 3, mục 9 của DDD-05; TSK-118):
 * cấu hình công cụ của dự án (`ToolConfig` trong `.sdlc/project/tools.yaml`) và phát hiện của công cụ
 * (`ToolFinding`).
 *
 * Lệnh là danh sách tham số, không qua trình thông dịch lệnh; `{ref}` và `{report}` trong tham số được
 * thay bằng commit cần kiểm và đường dẫn tệp báo cáo. `cwd`, `reportPath` tương đối so với gốc repo và
 * không được thoát ra ngoài repo.
 */
import { isAbsolute, relative, resolve } from 'node:path';

import { compileSchema, err, ok, parseYamlValue, type Result } from '../kernel/index.js';

/** Loại kiểm tra của TSK (`TaskCheckResult.checkType`). */
export const TASK_CHECK_TYPES = [
  'build',
  'unit_test',
  'lint',
  'api_contract',
  'migration',
  'sast',
  'secrets',
  'dependencies',
] as const;
export type TaskCheckType = (typeof TASK_CHECK_TYPES)[number];

/** Loại kiểm tra của `ToolConfig`: của TSK, cùng kiểm thử tải và quét chủ động (API-11, API-12). */
export const TOOL_CHECK_TYPES = [...TASK_CHECK_TYPES, 'load_test', 'active_scan'] as const;
export type ToolCheckType = (typeof TOOL_CHECK_TYPES)[number];

/**
 * Cách đọc kết quả. `junit` thêm so với DDD-05 bản 0.1 (kiểm thử đơn vị đọc tệp JUnit, mục 5.4 của
 * DDD-05; ghi vào CR gộp của Pha 3).
 */
export const RESULT_MODES = ['exit_code', 'sarif', 'junit', 'json_map'] as const;
export type ResultMode = (typeof RESULT_MODES)[number];

/** Mức của phát hiện, theo SARIF; `error` là mức "cao" mặc định (BR-S5-24). */
export const FINDING_LEVELS = ['note', 'warning', 'error'] as const;
export type FindingLevel = (typeof FINDING_LEVELS)[number];

export interface ToolFinding {
  readonly level: FindingLevel;
  readonly location?: string;
  readonly description: string;
}

export interface ToolConfig {
  readonly checkType: ToolCheckType;
  /** Tên công cụ ghi vào kết quả; mặc định tên tệp của tham số đầu của lệnh. */
  readonly tool?: string;
  readonly command: readonly string[];
  readonly cwd: string;
  readonly timeoutSeconds: number;
  readonly resultMode: ResultMode;
  /** Bắt buộc khi `resultMode` khác `exit_code`. */
  readonly reportPath?: string;
  /**
   * Mức được coi là "cao": tên mức trong thang của công cụ (ví dụ `high` của thang low, medium, high,
   * critical) hoặc mức SARIF (note, warning, error); mặc định `error` (SRS-05 SCR-56; DEF-P4-048).
   */
  readonly highLevel?: string;
  /** Với `json_map`: khóa (cách nhau bằng dấu chấm) của mảng khác biệt; trống thì gốc là mảng. */
  readonly jsonPath?: string;
  /**
   * Tệp tóm tắt độ phủ dạng `json-summary` của Istanbul (vitest, jest, nyc), tương đối so với gốc
   * repo; có thì kết quả mang tỷ lệ phủ dòng (CHK-S5-12; TSK-151).
   */
  readonly coverageReport?: string;
}

/**
 * Ánh xạ cột của báo cáo pentest dạng CSV (API-13; mục 5.4 của DDD-07; TSK-164): tên cột (tiêu đề) của
 * mô tả, mức, vị trí, cách tái hiện, khuyến nghị; bảng đổi tên mức của báo cáo sang 4 mức của hệ thống.
 * Không khai báo thì dùng tên cột thường gặp (tiếng Việt, tiếng Anh).
 */
export interface PentestReportMapping {
  readonly columns?: {
    readonly description?: string;
    readonly level?: string;
    readonly location?: string;
    readonly repro?: string;
    readonly recommendation?: string;
  };
  readonly levels?: Readonly<Record<string, 'low' | 'medium' | 'high' | 'critical'>>;
  readonly delimiter?: ',' | ';' | '\t';
}

export interface ToolsFile {
  readonly tools: readonly ToolConfig[];
  readonly pentestReport?: PentestReportMapping;
}

export const TOOLS_FILE = '.sdlc/project/tools.yaml';
export const TIMEOUT_MAX_SECONDS = 86_400;

const TOOL_CONFIG_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['checkType', 'command', 'cwd', 'timeoutSeconds', 'resultMode'],
  properties: {
    checkType: { enum: [...TOOL_CHECK_TYPES] },
    tool: { type: 'string', minLength: 1, maxLength: 100 },
    command: {
      type: 'array',
      minItems: 1,
      items: { type: 'string' },
    },
    cwd: { type: 'string', minLength: 1 },
    timeoutSeconds: { type: 'integer', minimum: 1, maximum: TIMEOUT_MAX_SECONDS },
    resultMode: { enum: [...RESULT_MODES] },
    reportPath: { type: 'string', minLength: 1 },
    highLevel: { type: 'string', minLength: 1, maxLength: 40, pattern: '^[A-Za-z0-9_-]+$' },
    jsonPath: { type: 'string', pattern: '^[A-Za-z0-9_$-]+(\\.[A-Za-z0-9_$-]+)*$' },
    coverageReport: { type: 'string', minLength: 1 },
  },
} as const;

/** Lược đồ của `tools.yaml` (`{tools: ToolConfig[]}`); chưa kiểm `toolConfigProblem`. */
export const validateToolsFile = compileSchema<ToolsFile>({
  type: 'object',
  additionalProperties: false,
  required: ['tools'],
  properties: {
    tools: { type: 'array', items: TOOL_CONFIG_SCHEMA },
    pentestReport: {
      type: 'object',
      additionalProperties: false,
      properties: {
        columns: {
          type: 'object',
          additionalProperties: false,
          properties: Object.fromEntries(
            ['description', 'level', 'location', 'repro', 'recommendation'].map((k) => [
              k,
              { type: 'string', minLength: 1, maxLength: 100 },
            ]),
          ),
        },
        levels: {
          type: 'object',
          additionalProperties: { enum: ['low', 'medium', 'high', 'critical'] },
        },
        delimiter: { enum: [',', ';', '\t'] },
      },
    },
  },
});

/** Tên công cụ của cấu hình. */
export function toolName(config: Pick<ToolConfig, 'tool' | 'command'>): string {
  if (config.tool) return config.tool;
  const first = config.command[0] ?? '';
  const base = first.split(/[\\/]/).pop() ?? first;
  return base.replace(/\.(cmd|bat|exe|com)$/i, '');
}

/**
 * Đường dẫn tuyệt đối của `rel` trong `root`; đường dẫn tuyệt đối hoặc thoát ra ngoài `root` (kể cả
 * qua `..`) là `undefined`. Liên kết tượng trưng được kiểm lúc chạy (`run.ts`).
 */
export function insideRoot(root: string, rel: string): string | undefined {
  if (rel.trim() === '' || isAbsolute(rel) || /^[A-Za-z]:/.test(rel) || rel.startsWith('\\'))
    return undefined;
  const abs = resolve(root, rel);
  const r = relative(resolve(root), abs);
  if (r === '..' || r.startsWith('../') || r.startsWith('..\\') || isAbsolute(r)) return undefined;
  return abs;
}

/**
 * Lỗi nghiệp vụ của một cấu hình ngoài lược đồ: `cwd`, `reportPath` thoát khỏi repo; thiếu
 * `reportPath` (và `{report}` trong lệnh) khi đọc báo cáo. Đạt thì `undefined`.
 */
export function toolConfigProblem(
  config: ToolConfig,
): { field: string; reason: string } | undefined {
  if ((config.command[0] ?? '').trim() === '')
    return { field: 'command', reason: 'tham số đầu của lệnh là tên hoặc đường dẫn tệp chạy' };
  // Claude Code chỉ chạy qua `launchClaude` (ghi nhật ký gọi mô hình, kiểm mô hình; guard.ts).
  if (toolName({ command: config.command }).toLowerCase() === 'claude')
    return { field: 'command', reason: 'không chạy Claude Code như một công cụ kiểm tra' };
  if (insideRoot('/repo', config.cwd) === undefined)
    return { field: 'cwd', reason: 'cwd phải là đường dẫn tương đối nằm trong repo' };
  // Lệnh có `{report}` mà không khai báo tệp báo cáo: báo cáo ghi vào thư mục tạm ngoài repo.
  if (
    config.resultMode !== 'exit_code' &&
    config.reportPath === undefined &&
    !config.command.some((a) => a.includes('{report}'))
  )
    return {
      field: 'reportPath',
      reason: `resultMode ${config.resultMode} cần reportPath hoặc {report} trong lệnh`,
    };
  if (config.reportPath !== undefined && insideRoot('/repo', config.reportPath) === undefined)
    return { field: 'reportPath', reason: 'reportPath phải là đường dẫn tương đối nằm trong repo' };
  if (
    config.coverageReport !== undefined &&
    insideRoot('/repo', config.coverageReport) === undefined
  )
    return {
      field: 'coverageReport',
      reason: 'coverageReport phải là đường dẫn tương đối nằm trong repo',
    };
  return undefined;
}

/**
 * Đọc `tools.yaml` (`undefined`: tệp chưa có, danh sách rỗng). Sai lược đồ hoặc cấu hình sai
 * (`toolConfigProblem`) là ERR-TRC-01 kèm tên tệp và vị trí.
 */
export function parseToolsFile(text: string | undefined): Result<ToolsFile> {
  if (text === undefined) return ok({ tools: [] });
  const value = parseYamlValue(text, TOOLS_FILE);
  if (!value.ok) return value;
  const file = validateToolsFile(value.value, { file: TOOLS_FILE });
  if (!file.ok) return file;
  for (const [i, t] of file.value.tools.entries()) {
    const p = toolConfigProblem(t);
    if (p)
      return err('ERR-TRC-01', {
        file: TOOLS_FILE,
        path: `/tools/${i}/${p.field}`,
        reason: p.reason,
      });
  }
  return file;
}
