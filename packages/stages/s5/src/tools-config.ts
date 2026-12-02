/**
 * Cấu hình công cụ kiểm tra của dự án (SCR-56; FR-S5-10, BR-S5-23, BR-S5-24; ADR-016; TSK-120).
 * Hàm thuần: chuẩn hóa và kiểm cấu hình nhận từ giao diện, cấu hình mặc định cho dự án Node.js, loại
 * kiểm tra Chặn chưa cấu hình.
 *
 * Tệp: `.sdlc/project/tools.yaml` (`{tools: ToolConfig[]}`), mỗi loại kiểm tra một dòng.
 */
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  TASK_CHECK_TYPES,
  TOOLS_FILE,
  toolConfigProblem,
  validateToolsFile,
  type TaskCheckType,
  type ToolConfig,
} from '@sdlc-studio/core/tools';

/**
 * Loại kiểm tra Chặn của TSK chạy bằng công cụ (BR-S5-23): build, unit test, quy chuẩn mã, hợp đồng
 * API, migration, quét mã tĩnh, quét bí mật, quét thư viện phụ thuộc (CHK-S5-07). Quy ước commit và
 * test ghi mã DEF do lõi kiểm, không qua công cụ.
 */
export const BLOCKING_TOOL_CHECKS: readonly TaskCheckType[] = TASK_CHECK_TYPES;

/** Loại quét: trường "Mức được coi là cao" bắt buộc (mục 7.2 của SRS-05). */
export const SCAN_CHECKS: readonly TaskCheckType[] = ['sast', 'secrets', 'dependencies'];

/** Độ dài tối đa của lệnh (các tham số nối bằng dấu cách; mục 7.2 của SRS-05). */
export const COMMAND_MAX = 500;

/** Tham số trông như mang bí mật (NFR-13): khóa API của Anthropic, `--token=...`, `PASSWORD=...`. */
const SECRET_ARG = /sk-ant-|^-{0,2}[\w.-]*(key|token|secret|password|passwd)[\w.-]*=.+/i;

/**
 * Cấu hình mặc định cho dự án Node.js theo ADR-016: build bằng `tsc`, unit test bằng Vitest (báo cáo
 * JUnit), quy chuẩn mã bằng ESLint, quét mã tĩnh bằng Semgrep, quét bí mật bằng Gitleaks (mọi phát
 * hiện đều chặn), quét thư viện phụ thuộc bằng OSV-Scanner. Hợp đồng API và migration tùy dự án nên
 * không có mặc định. Báo cáo ghi vào thư mục tạm (`{report}`), không làm bẩn cây làm việc.
 */
export function defaultNodeTools(): ToolConfig[] {
  return [
    {
      checkType: 'build',
      command: ['tsc', '-b'],
      cwd: '.',
      timeoutSeconds: 1800,
      resultMode: 'exit_code',
    },
    {
      checkType: 'unit_test',
      command: ['vitest', 'run', '--reporter=junit', '--outputFile={report}'],
      cwd: '.',
      timeoutSeconds: 1800,
      resultMode: 'junit',
    },
    {
      checkType: 'lint',
      command: ['eslint', '.'],
      cwd: '.',
      timeoutSeconds: 900,
      resultMode: 'exit_code',
    },
    {
      checkType: 'sast',
      command: ['semgrep', 'scan', '--config', 'p/default', '--sarif', '--output', '{report}'],
      cwd: '.',
      timeoutSeconds: 1800,
      resultMode: 'sarif',
      highLevel: 'error',
    },
    {
      checkType: 'secrets',
      command: [
        'gitleaks',
        'detect',
        '--no-banner',
        '--report-format',
        'sarif',
        '--report-path',
        '{report}',
      ],
      cwd: '.',
      timeoutSeconds: 900,
      resultMode: 'sarif',
      highLevel: 'note',
    },
    {
      checkType: 'dependencies',
      command: [
        'osv-scanner',
        'scan',
        'source',
        '--recursive',
        '--format',
        'sarif',
        '--output',
        '{report}',
        '.',
      ],
      cwd: '.',
      timeoutSeconds: 900,
      resultMode: 'sarif',
      highLevel: 'error',
    },
  ];
}

/** Loại kiểm tra Chặn chưa có cấu hình, theo thứ tự của `BLOCKING_TOOL_CHECKS`. */
export function missingBlocking(tools: readonly ToolConfig[]): TaskCheckType[] {
  const have = new Set<string>(tools.map((t) => t.checkType));
  return BLOCKING_TOOL_CHECKS.filter((c) => !have.has(c));
}

const trimmed = (v: unknown) => (typeof v === 'string' ? v.trim() : v);

/** Một dòng từ giao diện: bỏ khoảng trắng hai đầu, bỏ trường tùy chọn rỗng. */
function normalize(input: unknown): unknown {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return input;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (k === 'command') {
      out[k] = Array.isArray(v) ? v.map(trimmed) : v;
      continue;
    }
    const t = trimmed(v);
    if (t !== '' && t !== undefined && t !== null) out[k] = t;
  }
  return out;
}

const bad = (index: number, field: string, reason: string) =>
  err('SYS-02', { field: `tools/${index}/${field}`, reason });

/** Lỗi nghiệp vụ của một dòng ngoài lược đồ và `toolConfigProblem`. */
function rowProblem(t: ToolConfig, index: number): Result<void> {
  const p = toolConfigProblem(t);
  if (p) return bad(index, p.field, p.reason);
  if (t.command.join(' ').length > COMMAND_MAX)
    return bad(index, 'command', `lệnh dài quá ${COMMAND_MAX} ký tự`);
  if (t.command.some((a) => a === '')) return bad(index, 'command', 'tham số rỗng');
  if (t.command.some((a) => SECRET_ARG.test(a)))
    return bad(index, 'command', 'lệnh không được chứa thông tin bí mật (NFR-13)');
  if ((SCAN_CHECKS as readonly string[]).includes(t.checkType) && t.highLevel === undefined)
    return bad(index, 'highLevel', 'loại quét cần mức được coi là "cao"');
  return ok();
}

/**
 * Chuẩn hóa và kiểm danh sách cấu hình (`saveToolConfig`): sai lược đồ, lệnh rỗng, `cwd` hoặc tệp
 * báo cáo thoát khỏi repo, lệnh chứa bí mật, hai dòng cùng loại kiểm tra là SYS-02 kèm vị trí.
 */
export function checkToolConfigs(input: unknown): Result<ToolConfig[]> {
  const raw = Array.isArray(input) ? input.map(normalize) : input;
  const checked = validateToolsFile({ tools: raw }, { file: TOOLS_FILE, code: 'SYS-02' });
  if (!checked.ok)
    return err('SYS-02', {
      field: String(checked.error.params['path'] ?? '/tools').slice(1) || 'tools',
      reason: String(checked.error.params['reason'] ?? ''),
    });
  const tools = checked.value.tools;
  const seen = new Set<string>();
  for (const [i, t] of tools.entries()) {
    const p = rowProblem(t, i);
    if (!p.ok) return p;
    if (seen.has(t.checkType)) return bad(i, 'checkType', `loại ${t.checkType} có hai dòng`);
    seen.add(t.checkType);
  }
  return ok([...tools]);
}

/** Một dòng (chạy thử): như `checkToolConfigs` với danh sách một dòng. */
export function checkToolConfig(input: unknown): Result<ToolConfig> {
  const r = checkToolConfigs([input]);
  if (!r.ok) return r;
  const [one] = r.value;
  return one ? ok(one) : err('SYS-02', { field: 'tool' });
}
