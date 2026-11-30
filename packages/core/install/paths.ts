/**
 * Thư mục dữ liệu của bản cài đặt (mục 2.3 của DDD tổng quan, CMP-13).
 *
 * Nằm ngoài mọi repo, theo từng người dùng của hệ điều hành: `%APPDATA%\sdlc-studio` trên Windows,
 * `~/Library/Application Support/sdlc-studio` trên macOS, `$XDG_DATA_HOME/sdlc-studio` hoặc
 * `~/.local/share/sdlc-studio` trên Linux. Biến môi trường `SDLC_HOME` ghi đè vị trí này.
 */
import { homedir } from 'node:os';
import { join, posix, win32 } from 'node:path';

export const DATA_DIR_NAME = 'sdlc-studio';
export const SDLC_HOME_ENV = 'SDLC_HOME';

export interface DataDirContext {
  readonly platform?: NodeJS.Platform;
  readonly env?: NodeJS.ProcessEnv;
  readonly homedir?: string;
}

/** Thư mục dữ liệu theo hệ điều hành; `SDLC_HOME` (nếu khác rỗng) ghi đè. */
export function resolveDataDir(context: DataDirContext = {}): string {
  const platform = context.platform ?? process.platform;
  const env = context.env ?? process.env;
  const home = context.homedir ?? homedir();
  const path = platform === 'win32' ? win32 : posix;
  const override = env[SDLC_HOME_ENV]?.trim();
  if (override) return path.resolve(override);
  if (platform === 'win32') {
    const appData = env['APPDATA']?.trim() || win32.join(home, 'AppData', 'Roaming');
    return win32.join(appData, DATA_DIR_NAME);
  }
  if (platform === 'darwin') {
    return posix.join(home, 'Library', 'Application Support', DATA_DIR_NAME);
  }
  const xdg = env['XDG_DATA_HOME']?.trim();
  // Theo đặc tả XDG, giá trị không phải đường dẫn tuyệt đối thì bỏ qua.
  const base = xdg && posix.isAbsolute(xdg) ? xdg : posix.join(home, '.local', 'share');
  return posix.join(base, DATA_DIR_NAME);
}

/** Các tệp và thư mục con của thư mục dữ liệu (cây ở mục 2.3 của DDD tổng quan). */
export interface InstallPaths {
  readonly root: string;
  /** `config.yaml`: InstallConfig. */
  readonly config: string;
  /** Khóa tệp của `config.yaml`. */
  readonly configLock: string;
  readonly cacheDir: string;
  readonly logsDir: string;
  /** Nhật ký vận hành, xoay vòng. */
  readonly appLog: string;
  /** Nhật ký gọi mô hình (NFR-01, FR-AIC-10). */
  readonly modelCallLog: string;
  /** Lưu vết các thao tác không thuộc dự án nào (đổi kết nối Claude). */
  readonly auditLog: string;
  readonly worktreesDir: string;
  readonly exportsDir: string;
  /** Cổng và mã tiến trình của máy chủ đang chạy. */
  readonly serveLock: string;
}

export function installPaths(root: string = resolveDataDir()): InstallPaths {
  const j = (...parts: string[]): string => join(root, ...parts);
  return {
    root,
    config: j('config.yaml'),
    configLock: j('config.yaml.lock'),
    cacheDir: j('cache'),
    logsDir: j('logs'),
    appLog: j('logs', 'app.log'),
    modelCallLog: j('logs', 'model-calls.jsonl'),
    auditLog: j('logs', 'audit.jsonl'),
    worktreesDir: j('worktrees'),
    exportsDir: j('exports'),
    serveLock: j('serve.lock'),
  };
}
