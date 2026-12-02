/**
 * `tools.run` (API-09; CMP-18; mục 5.4 của DDD-05; TSK-118): chạy một công cụ của dự án theo
 * `ToolConfig` trong cây làm việc của repo và đọc kết quả.
 *
 * - Lệnh là danh sách tham số, không qua chuỗi lệnh ghép; `{ref}`, `{report}` được thay trong từng tham
 *   số. Tệp chạy tìm ở `node_modules/.bin` rồi `PATH`; `.cmd` của npm trên Windows chạy bằng node
 *   (`win-shim.ts`).
 * - `cwd` và tệp báo cáo phải nằm trong repo (kể cả sau khi đi theo liên kết tượng trưng).
 * - Biến môi trường theo danh sách cho phép (`TOOL_ENV_ALLOWLIST`), không có khóa hay bí mật của máy chủ.
 * - Quá thời gian chờ thì dừng cả cây tiến trình (Windows: `taskkill /T /F`; macOS, Linux: tín hiệu
 *   cho nhóm tiến trình) và kết quả là `not_run` (ERR-S5-05), như khi không khởi chạy được.
 */
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { execa } from 'execa';

import {
  insideRoot,
  toolConfigProblem,
  toolName,
  type ToolConfig,
  type ToolFinding,
} from './model.js';
import { readCoverageSummary, readResult } from './results.js';
import { resolveCommand, type ResolvedCommand } from './win-shim.js';

/** Biến môi trường được truyền cho công cụ (so không phân biệt hoa thường). */
export const TOOL_ENV_ALLOWLIST: readonly string[] = [
  'PATH',
  'HOME',
  'USERPROFILE',
  'APPDATA',
  'LOCALAPPDATA',
  'LANG',
  'LC_ALL',
  'TZ',
  'TMP',
  'TEMP',
  'TMPDIR',
  'USER',
  'USERNAME',
  'LOGNAME',
  'SHELL',
  'TERM',
  // Windows: Node, cmd.exe và nhiều công cụ cần các biến hệ thống này.
  'SYSTEMROOT',
  'SYSTEMDRIVE',
  'WINDIR',
  'COMSPEC',
  'PATHEXT',
  'PROGRAMFILES',
  'PROGRAMFILES(X86)',
  'PROGRAMDATA',
  'COMMONPROGRAMFILES',
  'NUMBER_OF_PROCESSORS',
  'PROCESSOR_ARCHITECTURE',
  'OS',
  // Nơi cài trình duyệt của Playwright khi khác mặc định (test vẽ sơ đồ, chụp màn hình).
  'PLAYWRIGHT_BROWSERS_PATH',
  // Proxy và chứng chỉ gốc của proxy.
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'NO_PROXY',
  'NODE_EXTRA_CA_CERTS',
  'SSL_CERT_FILE',
];

/** Độ dài tối đa giữ lại của đầu ra (đuôi) của công cụ. */
export const OUTPUT_TAIL = 8_192;

export interface ToolRun {
  readonly tool: string;
  readonly outcome: 'pass' | 'fail' | 'not_run';
  readonly exitCode?: number;
  /** Tệp báo cáo (tuyệt đối) khi cấu hình có báo cáo. */
  readonly reportPath?: string;
  readonly findings: readonly ToolFinding[];
  readonly durationMs: number;
  /** Lý do `not_run` (ERR-S5-05). */
  readonly reason?: string;
  /** Đuôi đầu ra chuẩn và đầu ra lỗi. */
  readonly output: string;
  readonly via?: ResolvedCommand['via'];
  /** Tỷ lệ phủ dòng đọc từ `coverageReport` (nếu cấu hình có và tệp đọc được). */
  readonly coveragePercent?: number;
  /** Nội dung tệp báo cáo khi gọi với `returnReport` (kể cả báo cáo ở thư mục tạm). */
  readonly reportText?: string;
}

export interface RunToolOptions {
  /** Gốc của repo hoặc cây làm việc phụ của TSK. */
  readonly root: string;
  /** Giá trị của `{ref}`; mặc định `HEAD`. */
  readonly ref?: string;
  /** Môi trường nguồn; mặc định `process.env`. */
  readonly env?: NodeJS.ProcessEnv;
  readonly platform?: NodeJS.Platform;
  /** Dừng từ bên ngoài (nút Dừng): như quá thời gian chờ. */
  readonly signal?: AbortSignal;
  /**
   * Biến môi trường thêm cho lần chạy này (ví dụ `BASE_URL` của kịch bản tải, API-11), đặt sau danh
   * sách cho phép. Không dùng cho bí mật.
   */
  readonly extraEnv?: Readonly<Record<string, string>>;
  /** Trả nội dung tệp báo cáo trong `reportText` (TSK-161: lưu kết quả thô của công cụ tải). */
  readonly returnReport?: boolean;
}

/** Môi trường của công cụ: biến trong danh sách cho phép, thêm `node_modules/.bin` vào đầu `PATH`. */
export function toolEnv(
  source: NodeJS.ProcessEnv,
  binDirs: readonly string[],
  platform: NodeJS.Platform = process.platform,
): Record<string, string> {
  const wanted = new Set(TOOL_ENV_ALLOWLIST);
  const out: Record<string, string> = {};
  let pathKey = 'PATH';
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined || !wanted.has(key.toUpperCase())) continue;
    if (platform !== 'win32' && key !== key.toUpperCase() && !/_proxy$/i.test(key)) continue;
    if (key.toUpperCase() === 'PATH') pathKey = key;
    out[key] = value;
  }
  const sep = platform === 'win32' ? ';' : ':';
  out[pathKey] = [...binDirs, ...(out[pathKey] ? [out[pathKey]] : [])].join(sep);
  out['CI'] = '1';
  out['NO_COLOR'] = '1';
  out['FORCE_COLOR'] = '0';
  // Công cụ viết bằng Python (Semgrep) ghi báo cáo theo bảng mã của hệ điều hành; trên Windows là
  // cp1252 nên báo cáo có ký tự ngoài bảng mã bị lỗi UnicodeEncodeError, không ghi được (L của test
  // Windows Pha 3). Ép Python dùng UTF-8.
  out['PYTHONUTF8'] = '1';
  return out;
}

const realInside = (root: string, abs: string): boolean => {
  try {
    const r = path.relative(realpathSync(root), realpathSync(abs));
    return !(r === '..' || r.startsWith(`..${path.sep}`) || path.isAbsolute(r));
  } catch {
    return false;
  }
};

const notRun = (tool: string, reason: string, started: number, output = ''): ToolRun => ({
  tool,
  outcome: 'not_run',
  findings: [{ level: 'error', description: reason }],
  durationMs: Date.now() - started,
  reason,
  output,
});

/** Dừng cả cây tiến trình. */
function killTree(pid: number | undefined, platform: NodeJS.Platform): void {
  if (pid === undefined) return;
  if (platform === 'win32') {
    void execa('taskkill', ['/PID', String(pid), '/T', '/F'], {
      reject: false,
      windowsHide: true,
      stdio: 'ignore',
    });
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* đã dừng */
    }
  }
}

/** Chạy một công cụ theo cấu hình và đọc kết quả. Không ném lỗi. */
export async function runTool(config: ToolConfig, options: RunToolOptions): Promise<ToolRun> {
  const started = Date.now();
  const tool = toolName(config);
  const platform = options.platform ?? process.platform;
  const problem = toolConfigProblem(config);
  if (problem) return notRun(tool, problem.reason, started);
  const cwd = insideRoot(options.root, config.cwd);
  if (
    cwd === undefined ||
    !existsSync(cwd) ||
    !statSync(cwd).isDirectory() ||
    !realInside(options.root, cwd)
  )
    return notRun(tool, `Thư mục chạy ${config.cwd} không có hoặc nằm ngoài repo`, started);

  // Tệp độ phủ của lần chạy trước không được tính cho lần này.
  if (config.coverageReport !== undefined) {
    const cov = insideRoot(options.root, config.coverageReport);
    if (cov !== undefined) await rm(cov, { force: true });
  }
  let reportPath: string | undefined;
  let tempDir: string | undefined;
  if (config.reportPath !== undefined) {
    reportPath = insideRoot(options.root, config.reportPath);
    if (reportPath === undefined) return notRun(tool, 'Tệp báo cáo nằm ngoài repo', started);
    await mkdir(path.dirname(reportPath), { recursive: true });
    if (!realInside(options.root, path.dirname(reportPath)))
      return notRun(tool, 'Thư mục của tệp báo cáo nằm ngoài repo', started);
    await rm(reportPath, { force: true });
  } else if (config.command.some((a) => a.includes('{report}'))) {
    tempDir = await mkdtemp(path.join(tmpdir(), 'sdlc-tool-'));
    reportPath = path.join(tempDir, 'report');
  }
  const ref = options.ref ?? 'HEAD';
  const command = config.command.map((a) =>
    a.replaceAll('{ref}', ref).replaceAll('{report}', reportPath ?? ''),
  );

  const binDirs = [
    ...new Set([
      path.join(cwd, 'node_modules', '.bin'),
      path.join(options.root, 'node_modules', '.bin'),
    ]),
  ];
  const env = { ...toolEnv(options.env ?? process.env, binDirs, platform), ...options.extraEnv };
  const pathValue = Object.entries(env).find(([k]) => k.toUpperCase() === 'PATH')?.[1] ?? '';
  const resolved = resolveCommand(command, {
    platform,
    cwd,
    dirs: pathValue.split(platform === 'win32' ? ';' : ':').filter((d) => d !== ''),
    ...(env['PATHEXT'] !== undefined ? { pathExt: env['PATHEXT'] } : {}),
    ...(env['COMSPEC'] !== undefined ? { comspec: env['COMSPEC'] } : {}),
    exists: (f) => {
      try {
        return statSync(f).isFile();
      } catch {
        return false;
      }
    },
    readText: (f) => {
      try {
        return readFileSync(f, 'utf8');
      } catch {
        return undefined;
      }
    },
  });
  if (resolved === undefined) {
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
    return notRun(tool, `Không tìm thấy lệnh ${command[0] ?? ''}`, started);
  }

  let output = '';
  const sub = execa(resolved.file, [...resolved.args], {
    cwd,
    env,
    extendEnv: false,
    reject: false,
    buffer: false,
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
    // Nhóm tiến trình riêng để dừng cả cây (macOS, Linux).
    detached: platform !== 'win32',
    ...(resolved.verbatim ? { windowsVerbatimArguments: true } : {}),
  });
  const keep = (d: Buffer | string) => {
    output = (output + String(d)).slice(-OUTPUT_TAIL);
  };
  sub.stdout?.on('data', keep);
  sub.stderr?.on('data', keep);
  let stopped: string | undefined;
  const stop = (reason: string) => {
    if (stopped !== undefined) return;
    stopped = reason;
    killTree(sub.pid, platform);
  };
  const timer = setTimeout(
    () => stop(`Quá thời gian chờ ${config.timeoutSeconds} giây`),
    config.timeoutSeconds * 1000,
  );
  const onAbort = () => stop('Bị dừng');
  options.signal?.addEventListener('abort', onAbort, { once: true });
  const result = await sub;
  clearTimeout(timer);
  options.signal?.removeEventListener('abort', onAbort);

  try {
    if (stopped !== undefined) return notRun(tool, stopped, started, output);
    if (result.exitCode === undefined) {
      const code = (result as { code?: unknown }).code;
      return notRun(
        tool,
        `Không khởi chạy được ${command[0] ?? ''}${typeof code === 'string' ? ` (${code})` : ''}`,
        started,
        output,
      );
    }
    const report =
      reportPath === undefined
        ? undefined
        : await readFile(reportPath, 'utf8').catch(() => undefined);
    const read = readResult(config, result.exitCode, report);
    const coverageFile =
      config.coverageReport === undefined
        ? undefined
        : insideRoot(options.root, config.coverageReport);
    const coveragePercent =
      coverageFile === undefined
        ? undefined
        : readCoverageSummary(await readFile(coverageFile, 'utf8').catch(() => undefined));
    return {
      tool,
      outcome: read.outcome,
      exitCode: result.exitCode,
      ...(reportPath !== undefined && tempDir === undefined ? { reportPath } : {}),
      findings: read.findings,
      durationMs: Date.now() - started,
      output,
      via: resolved.via,
      ...(coveragePercent !== undefined ? { coveragePercent } : {}),
      ...(options.returnReport && report !== undefined ? { reportText: report } : {}),
    };
  } finally {
    if (tempDir) await rm(tempDir, { recursive: true, force: true });
  }
}
