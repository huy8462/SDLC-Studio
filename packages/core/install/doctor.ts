/**
 * Kiểm tra bản cài đặt `runDoctor` (mục 5.13 của DDD-00, điểm cuối `runDoctor`, lệnh `sdlc doctor`).
 *
 * Kiểm: phiên bản Node.js, git, Claude Code, Chromium của Playwright, quyền ghi thư mục dữ liệu,
 * kho bí mật dùng được. Mỗi mục trả tên, phiên bản thấy, phiên bản cần, có bắt buộc không, đạt hay
 * không. Hàm không ném lỗi: mục không kiểm được là mục không đạt, kèm lý do.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { execa } from 'execa';

import { gitRaw, isSupportedGitVersion, parseGitVersion } from '../git/index.js';
import { resolveCommand, toolName, type ToolConfig } from '../tools/index.js';
import { secretKey, type SecretStore } from './secret-store.js';

export const DOCTOR_ITEMS = [
  'node',
  'git',
  'claude_code',
  'chromium',
  'data_dir',
  'secret_store',
] as const;
export type DoctorItem = (typeof DOCTOR_ITEMS)[number];

/** Phiên bản tối thiểu: Node.js 24 (TSD mục 7.1), git 2.40 (TSD mục 4), Claude Code 2.1. */
export const NODE_MIN_VERSION = '24.0';
export const GIT_REQUIRED_VERSION = '2.40';
/** Nhánh phiên bản Claude Code đã thử ở TSK-003 (2.1.319 và 2.1.332). */
export const CLAUDE_CODE_MIN_VERSION = '2.1';
export const CLAUDE_VERSION_TIMEOUT_MS = 15_000;

export interface DoctorCheck {
  readonly name: DoctorItem | string;
  /** Phiên bản hoặc giá trị thấy được; không thấy thì không có. */
  readonly found?: string;
  /** Phiên bản cần. */
  readonly required?: string;
  /** Mục bắt buộc: không đạt thì bản cài đặt không chạy được. */
  readonly mandatory: boolean;
  readonly ok: boolean;
  /** Lý do khi không đạt, hoặc ghi chú (đường dẫn thư mục dữ liệu). */
  readonly detail?: string;
}

export interface DoctorReport {
  readonly checks: readonly DoctorCheck[];
}

/** Kết quả chạy một lệnh: mã thoát và đầu ra chuẩn; không chạy được thì `undefined`. */
export type RunCommand = (
  file: string,
  args: readonly string[],
) => Promise<{ readonly code: number; readonly stdout: string } | undefined>;

export interface DoctorDeps {
  /** Thư mục dữ liệu của bản cài đặt. */
  readonly dataDir: string;
  readonly secretStore: SecretStore;
  /** Mặc định `process.versions.node`. */
  readonly nodeVersion?: string;
  /** Tệp chạy git; kiểm thử trỏ tới git giả. */
  readonly gitBinary?: string;
  /** Đường dẫn Claude Code (`InstallConfig.claudePath`); mặc định tìm `claude` trong PATH. */
  readonly claudePath?: string;
  readonly runCommand?: RunCommand;
  /** Đường dẫn Chromium của Playwright; mặc định tìm qua gói `playwright-core` nếu đã cài. */
  readonly chromiumPath?: () => Promise<string | undefined>;
  /** Kiểm thêm (ví dụ lịch sử lưu vết của từng dự án đã đăng ký), nối vào cuối bảng. */
  readonly extraChecks?: () => Promise<readonly DoctorCheck[]>;
}

/** Chạy lệnh qua execa: tìm được `claude.cmd` của npm trên Windows mà không cần shell. */
export const execaRun: RunCommand = async (file, args) => {
  try {
    const r = await execa(file, [...args], {
      reject: false,
      timeout: CLAUDE_VERSION_TIMEOUT_MS,
      windowsHide: true,
      stdin: 'ignore',
    });
    if (r.failed && r.exitCode === undefined) return undefined;
    return { code: r.exitCode ?? 1, stdout: String(r.stdout ?? '') };
  } catch {
    return undefined;
  }
};

/** Đọc ba số đầu của một chuỗi phiên bản ("v24.2.0", "2.1.332 (Claude Code)"). */
export function parseVersion(text: string): [number, number, number] | undefined {
  const m = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(text);
  if (!m) return undefined;
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
}

/** `found` lớn hơn hoặc bằng `required` (so major rồi minor). */
export function versionAtLeast(found: readonly number[], required: string): boolean {
  const [rMajor = 0, rMinor = 0] = required.split('.').map(Number);
  const [fMajor = 0, fMinor = 0] = found;
  return fMajor > rMajor || (fMajor === rMajor && fMinor >= rMinor);
}

function checkNode(version: string): DoctorCheck {
  const v = parseVersion(version);
  const okVersion = v !== undefined && versionAtLeast(v, NODE_MIN_VERSION);
  return {
    name: 'node',
    found: v?.join('.') ?? version,
    required: NODE_MIN_VERSION,
    mandatory: true,
    ok: okVersion,
    ...(okVersion ? {} : { detail: 'Cần Node.js 24 trở lên' }),
  };
}

async function checkGit(binary: string | undefined): Promise<DoctorCheck> {
  const base = { name: 'git', required: GIT_REQUIRED_VERSION, mandatory: true } as const;
  const run = await gitRaw(process.cwd(), ['--version'], binary ? { binary } : {});
  if (!run.ok) return { ...base, ok: false, detail: 'Không tìm thấy git trong PATH' };
  const version = parseGitVersion(run.value.stdout.toString('utf8'));
  if (run.value.code !== 0 || version === undefined) {
    return { ...base, ok: false, detail: 'Không đọc được phiên bản git' };
  }
  const okVersion = isSupportedGitVersion(version);
  return {
    ...base,
    found: version.join('.'),
    ok: okVersion,
    ...(okVersion ? {} : { detail: 'Cần git 2.40 trở lên' }),
  };
}

async function checkClaude(claudePath: string | undefined, run: RunCommand): Promise<DoctorCheck> {
  const base = { name: 'claude_code', required: CLAUDE_CODE_MIN_VERSION, mandatory: true } as const;
  const out = await run(claudePath ?? 'claude', ['--version']);
  if (out === undefined) {
    return {
      ...base,
      ok: false,
      detail: claudePath
        ? `Không chạy được Claude Code tại ${claudePath}`
        : 'Không tìm thấy claude trong PATH; cài Claude Code hoặc khai báo claudePath',
    };
  }
  const version = parseVersion(out.stdout);
  if (out.code !== 0 || version === undefined) {
    return { ...base, ok: false, detail: 'Không đọc được phiên bản Claude Code' };
  }
  const okVersion = versionAtLeast(version, CLAUDE_CODE_MIN_VERSION);
  return {
    ...base,
    found: version.join('.'),
    ok: okVersion,
    ...(okVersion ? {} : { detail: `Cần Claude Code ${CLAUDE_CODE_MIN_VERSION} trở lên` }),
  };
}

/** Tìm Chromium của Playwright qua gói `playwright-core` nếu máy đã cài; không có thì `undefined`. */
export async function findPlaywrightChromium(): Promise<string | undefined> {
  const name = 'playwright-core';
  try {
    const pw = (await import(name)) as { chromium?: { executablePath(): string } };
    const path = pw.chromium?.executablePath();
    return path && existsSync(path) ? path : undefined;
  } catch {
    return undefined;
  }
}

async function checkChromium(find: () => Promise<string | undefined>): Promise<DoctorCheck> {
  const path = await find().catch(() => undefined);
  // Pha 0 chưa dùng trình duyệt do máy điều khiển; bắt buộc từ khi có giai đoạn 4 (ADR-015).
  return path
    ? { name: 'chromium', mandatory: false, ok: true, detail: path }
    : {
        name: 'chromium',
        mandatory: false,
        ok: false,
        detail:
          'Chưa cài Chromium của Playwright; chạy sdlc setup browsers (cần để vẽ sơ đồ khi xuất bản)',
      };
}

async function checkDataDir(dataDir: string): Promise<DoctorCheck> {
  const probe = join(dataDir, `.doctor-${process.pid}-${randomBytes(4).toString('hex')}`);
  try {
    await mkdir(dataDir, { recursive: true });
    await writeFile(probe, 'sdlc doctor\n', { flag: 'wx' });
    await rm(probe, { force: true });
    return { name: 'data_dir', mandatory: true, ok: true, detail: dataDir };
  } catch (e) {
    await rm(probe, { force: true }).catch(() => undefined);
    const code = (e as NodeJS.ErrnoException).code ?? 'lỗi';
    return { name: 'data_dir', mandatory: true, ok: false, detail: `${dataDir}: ${code}` };
  }
}

async function checkSecretStore(store: SecretStore): Promise<DoctorCheck> {
  const base = { name: 'secret_store', mandatory: false } as const;
  const key = secretKey('doctor', `probe-${process.pid}-${randomBytes(4).toString('hex')}`);
  const value = randomBytes(16).toString('hex');
  const fail = (reason: string): DoctorCheck => ({
    ...base,
    ok: false,
    detail: `${reason.replace(/\.$/, '')}. Chỉ cần khi kết nối Claude bằng khóa API`,
  });
  const set = await store.set(key, value);
  if (!set.ok) return fail(String(set.error.params['hint'] ?? set.error.code));
  const got = await store.get(key);
  const removed = await store.delete(key);
  if (!got.ok || got.value !== value) return fail('Đọc lại bí mật vừa ghi không khớp');
  if (!removed.ok) return fail('Không xóa được mục thử');
  return { ...base, ok: true };
}

/** Chạy toàn bộ bảng kiểm theo thứ tự cố định của `DOCTOR_ITEMS`. */
export async function runDoctor(deps: DoctorDeps): Promise<DoctorReport> {
  const checks: DoctorCheck[] = [
    checkNode(deps.nodeVersion ?? process.versions.node),
    await checkGit(deps.gitBinary),
    await checkClaude(deps.claudePath, deps.runCommand ?? execaRun),
    await checkChromium(deps.chromiumPath ?? findPlaywrightChromium),
    await checkDataDir(deps.dataDir),
    await checkSecretStore(deps.secretStore),
  ];
  if (deps.extraChecks) checks.push(...(await deps.extraChecks()));
  return { checks };
}

/** Mọi mục bắt buộc đều đạt. */
export function doctorPassed(report: DoctorReport): boolean {
  return report.checks.every((c) => c.ok || !c.mandatory);
}

const isFile = (f: string): boolean => {
  try {
    return statSync(f).isFile();
  } catch {
    return false;
  }
};

const readText = (f: string): string | undefined => {
  try {
    return readFileSync(f, 'utf8');
  } catch {
    return undefined;
  }
};

/** Phụ thuộc của `checkProjectTools`. */
export interface ToolCheckDeps {
  readonly runCommand?: RunCommand;
  readonly platform?: NodeJS.Platform;
  readonly env?: NodeJS.ProcessEnv;
  readonly exists?: (file: string) => boolean;
  readonly readText?: (file: string) => string | undefined;
}

/**
 * Kiểm các công cụ khai báo trong `tools.yaml` của dự án (TSK-118; API-09): lệnh có trên máy không
 * (`node_modules/.bin` của repo rồi `PATH`), phiên bản (`--version`). Mỗi lệnh một dòng
 * `tool:<dự án>:<công cụ>`, kèm các loại kiểm tra dùng lệnh đó. Không bắt buộc: bản cài đặt vẫn chạy,
 * nhưng kiểm tra của TSK dùng công cụ thiếu sẽ "không chạy được".
 */
export async function checkProjectTools(
  projectCode: string,
  root: string,
  tools: readonly ToolConfig[],
  deps: ToolCheckDeps = {},
): Promise<DoctorCheck[]> {
  const platform = deps.platform ?? process.platform;
  const env = deps.env ?? process.env;
  const sep = platform === 'win32' ? ';' : ':';
  const pathValue = Object.entries(env).find(([k]) => k.toUpperCase() === 'PATH')?.[1] ?? '';
  const pathExt = Object.entries(env).find(([k]) => k.toUpperCase() === 'PATHEXT')?.[1];
  const byCommand = new Map<string, { name: string; types: string[] }>();
  for (const t of tools) {
    const cmd = t.command[0] ?? '';
    const entry = byCommand.get(cmd) ?? { name: toolName(t), types: [] };
    if (!entry.types.includes(t.checkType)) entry.types.push(t.checkType);
    byCommand.set(cmd, entry);
  }
  const out: DoctorCheck[] = [];
  for (const [cmd, { name, types }] of byCommand) {
    const label = `tool:${projectCode}:${name}`;
    const resolved = resolveCommand([cmd], {
      platform,
      cwd: root,
      dirs: [join(root, 'node_modules', '.bin'), ...pathValue.split(sep).filter((d) => d !== '')],
      ...(pathExt !== undefined ? { pathExt } : {}),
      exists: deps.exists ?? isFile,
      readText: deps.readText ?? readText,
    });
    if (resolved === undefined) {
      out.push({
        name: label,
        mandatory: false,
        ok: false,
        detail: `Không tìm thấy lệnh ${cmd}; loại kiểm tra không chạy được: ${types.join(', ')}`,
      });
      continue;
    }
    const version =
      resolved.verbatim === true
        ? undefined
        : await (deps.runCommand ?? execaRun)(resolved.file, [...resolved.args, '--version']);
    const found = version?.code === 0 ? parseVersion(version.stdout)?.join('.') : undefined;
    out.push({
      name: label,
      mandatory: false,
      ok: true,
      ...(found !== undefined ? { found } : {}),
      detail: `Dùng cho: ${types.join(', ')}`,
    });
  }
  return out;
}
