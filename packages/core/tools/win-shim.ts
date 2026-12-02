/**
 * Tìm tệp chạy của lệnh công cụ và cách gọi nó không qua chuỗi lệnh ghép (TSK-118; cờ bảo mật 4 của
 * review cổng 3).
 *
 * Trên Windows công cụ cài bằng npm (`npm`, `npx`, `tsc`, `vitest`, `eslint`) là tệp `.cmd`, mà
 * `CreateProcess` không chạy trực tiếp được; Node chỉ chạy được qua `cmd.exe`, nơi tham số bị phân
 * tích lại (`&`, `|` thành lệnh mới). Cách làm, theo thứ tự:
 *
 * 1. Tệp `.exe`, `.com` (và mọi tệp trên macOS, Linux): chạy thẳng với danh sách tham số.
 * 2. Tệp `.cmd`, `.bat` do npm sinh (`cmd-shim`, hoặc `npm.cmd`, `npx.cmd` của Node): đọc lớp vỏ, lấy
 *    tệp JavaScript mà dòng có `%*` gọi, chạy `node <tệp js> <tham số>`. Không có shell.
 * 3. Không phân giải được: `cmd.exe /d /s /c "<lệnh>"` với từng phần được thoát theo quy tắc của
 *    `cmd.exe` và của `CreateProcess` (cách của `cross-spawn`), nên ký tự đặc biệt đi nguyên vẹn.
 *
 * Thư mục tìm: `node_modules/.bin` của thư mục chạy và của gốc repo, rồi `PATH` (với phần mở rộng theo
 * `PATHEXT` trên Windows). Hàm thuần với `exists`, `readText` do nơi gọi cấp.
 */
import path from 'node:path';

export interface ResolveDeps {
  readonly platform: NodeJS.Platform;
  /** Thư mục tìm theo thứ tự. */
  readonly dirs: readonly string[];
  /** `PATHEXT` của Windows; mặc định `.COM;.EXE;.BAT;.CMD`. */
  readonly pathExt?: string;
  /** Thư mục chạy, cho tên lệnh có dấu phân cách đường dẫn. */
  readonly cwd: string;
  readonly exists: (file: string) => boolean;
  readonly readText: (file: string) => string | undefined;
  /** Node.js chạy tệp JavaScript của lớp vỏ; mặc định `process.execPath`. */
  readonly nodePath?: string;
  /** `COMSPEC`; mặc định `cmd.exe`. */
  readonly comspec?: string;
}

export interface ResolvedCommand {
  readonly file: string;
  readonly args: readonly string[];
  /** `direct`: chạy thẳng; `node`: lớp vỏ npm chạy bằng node; `cmd`: qua `cmd.exe` đã thoát. */
  readonly via: 'direct' | 'node' | 'cmd';
  /** Tham số đã thoát sẵn cho `cmd.exe` (`windowsVerbatimArguments`). */
  readonly verbatim?: boolean;
}

const DEFAULT_PATHEXT = '.COM;.EXE;.BAT;.CMD';

/** Đường dẫn tệp chạy của `name`; không thấy thì `undefined`. */
export function findExecutable(name: string, deps: ResolveDeps): string | undefined {
  const win = deps.platform === 'win32';
  const p = win ? path.win32 : path.posix;
  const exts = win
    ? (deps.pathExt ?? DEFAULT_PATHEXT)
        .split(';')
        .map((e) => e.trim())
        .filter((e) => e !== '')
    : [];
  const hasExt = win && exts.some((e) => name.toLowerCase().endsWith(e.toLowerCase()));
  const candidates = (base: string) =>
    win ? [...(hasExt ? [base] : []), ...exts.map((e) => base + e.toLowerCase())] : [base];
  const hasSep = /[\\/]/.test(name);
  const bases = hasSep ? [p.resolve(deps.cwd, name)] : deps.dirs.map((d) => p.join(d, name));
  for (const b of bases) for (const c of candidates(b)) if (deps.exists(c)) return c;
  return undefined;
}

/** Thay `%~dp0`, `%dp0%` và `%TÊN%` đã `SET` trong lớp vỏ. */
function expand(text: string, dir: string, vars: ReadonlyMap<string, string>, depth = 0): string {
  const withDir = text.replace(/%~dp0%?|%dp0%/gi, `${dir}\\`);
  if (depth > 3) return withDir;
  return withDir.replace(/%([A-Za-z_][A-Za-z0-9_]*)%/g, (m, name: string) => {
    const v = vars.get(name.toUpperCase());
    return v === undefined ? m : expand(v, dir, vars, depth + 1);
  });
}

/**
 * Tệp JavaScript mà lớp vỏ `.cmd` của npm gọi (dòng có `%*`), đường dẫn tuyệt đối kiểu Windows;
 * không phải lớp vỏ của npm thì `undefined`.
 */
export function shimScript(cmdText: string, cmdPath: string): string | undefined {
  const dir = path.win32.dirname(cmdPath);
  const vars = new Map<string, string>();
  for (const m of cmdText.matchAll(/^\s*SET\s+"?([A-Za-z_][A-Za-z0-9_]*)=([^"\r\n]*)"?\s*$/gim)) {
    const name = (m[1] ?? '').toUpperCase();
    // Lần gán đầu là giá trị mặc định; lần gán sau nằm trong nhánh điều kiện.
    if (!vars.has(name)) vars.set(name, m[2] ?? '');
  }
  const line = cmdText
    .split(/\r?\n/)
    .filter((l) => l.includes('%*'))
    .at(-1);
  if (line === undefined) return undefined;
  for (const m of line.matchAll(/"([^"]*)"/g)) {
    const value = expand(m[1] ?? '', dir, vars).replace(/\\\\+/g, '\\');
    if (/\.(c|m)?js$/i.test(value)) return path.win32.resolve(value);
  }
  return undefined;
}

const META = /([()\][%!^"`<>&|;, *?])/g;

/** Thoát tên lệnh cho `cmd.exe`. */
export function escapeCmdCommand(arg: string): string {
  return arg.replace(META, '^$1');
}

/**
 * Thoát một tham số: trước theo quy tắc của `CommandLineToArgvW` (dấu nháy, dấu gạch ngược), rồi
 * theo `cmd.exe` (`^` trước ký tự đặc biệt). Lớp vỏ trong `node_modules/.bin` đọc lại `%*` nên thoát
 * `cmd.exe` hai lần (`double`).
 */
export function escapeCmdArgument(arg: string, double = false): string {
  let a = arg.replace(/(?=(\\+?)?)\1"/g, '$1$1\\"');
  a = a.replace(/(?=(\\+?)?)\1$/, '$1$1');
  a = `"${a}"`;
  a = a.replace(META, '^$1');
  if (double) a = a.replace(META, '^$1');
  return a;
}

/** Cách gọi `file` (đã tìm thấy) với `args`. */
export function commandFor(
  file: string,
  args: readonly string[],
  deps: Pick<ResolveDeps, 'platform' | 'readText' | 'nodePath' | 'comspec'>,
): ResolvedCommand {
  if (deps.platform !== 'win32' || !/\.(cmd|bat)$/i.test(file))
    return { file, args: [...args], via: 'direct' };
  const text = deps.readText(file);
  const script = text === undefined ? undefined : shimScript(text, file);
  if (script !== undefined)
    return { file: deps.nodePath ?? process.execPath, args: [script, ...args], via: 'node' };
  const double = /node_modules[\\/]\.bin[\\/][^\\/]+\.cmd$/i.test(file);
  const line = [
    escapeCmdCommand(path.win32.normalize(file)),
    ...args.map((a) => escapeCmdArgument(a, double)),
  ].join(' ');
  return {
    file: deps.comspec ?? 'cmd.exe',
    args: ['/d', '/s', '/c', `"${line}"`],
    via: 'cmd',
    verbatim: true,
  };
}

/** Tìm và chọn cách gọi lệnh `command`; không thấy tệp chạy thì `undefined`. */
export function resolveCommand(
  command: readonly string[],
  deps: ResolveDeps,
): ResolvedCommand | undefined {
  const [name = '', ...args] = command;
  const file = findExecutable(name, deps);
  return file === undefined ? undefined : commandFor(file, args, deps);
}
