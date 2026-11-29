/**
 * Cấu hình bản cài đặt `<thư mục dữ liệu>/config.yaml` (thực thể `InstallConfig`, `ProjectRef` ở
 * mục 3.2 của DDD-00; mục 5.13 của DDD-00).
 *
 * - Tệp được đọc và ghi qua một hàm duy nhất có khóa tệp (`updateInstallConfig`): lấy khóa
 *   `config.yaml.lock`, đọc lại bản mới nhất, áp thay đổi, kiểm lược đồ, ghi nguyên tử, nhả khóa.
 *   Hai tiến trình ghi đồng thời không làm mất thay đổi của nhau và không để lại tệp dở.
 * - Quyền tệp đặt 600 trên macOS và Linux.
 * - Tệp không chứa bí mật: khóa API nằm ở kho bí mật (ADR-013), `connection` chỉ giữ tên tham
 *   chiếu và 4 ký tự cuối.
 */
import { chmod, mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import {
  acquireFileLock,
  compileSchema,
  err,
  ok,
  parseYamlValue,
  stringifyYaml,
  timestamp,
  writeFileAtomic,
  type Clock,
  type FileLockOptions,
  type Result,
} from '../kernel/index.js';
import type { InstallPaths } from './paths.js';

/** Phiên bản lược đồ của `config.yaml` ở bản 0.1. */
export const INSTALL_SCHEMA_VERSION = 1;
export const DEFAULT_SERVER_HOST = '127.0.0.1';
export const DEFAULT_SERVER_PORT = 4680;

export type UiLanguage = 'vi' | 'en';

/**
 * Người dùng cục bộ (cùng thuộc tính với thực thể `User` của DDD-00, tạo ở SCR-01). `email` là đề
 * xuất của yêu cầu thay đổi số 10.
 */
export interface LocalUser {
  readonly id: string;
  readonly displayName: string;
  readonly email?: string;
  readonly uiLanguage: UiLanguage;
}

/** Đăng ký dự án (`ProjectRef`). */
export interface ProjectRef {
  readonly code: string;
  /** Đường dẫn tuyệt đối, chuẩn hóa. */
  readonly repoPath: string;
  readonly addedAt: string;
}

/**
 * Kết nối Claude (`ClaudeConnection`) do CMP-07 quản lý (TSK-025). CMP-13 chỉ giữ nguyên giá trị
 * khi đọc và ghi lại.
 */
export type ClaudeConnectionData = Readonly<Record<string, unknown>>;

/** Cấu hình bản cài đặt (`InstallConfig`). */
export interface InstallConfig {
  readonly schemaVersion: number;
  readonly localUser?: LocalUser;
  readonly projects: readonly ProjectRef[];
  readonly serverHost: string;
  readonly serverPort: number;
  readonly connection?: ClaudeConnectionData;
  readonly claudePath?: string;
}

export const INSTALL_CONFIG_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'projects', 'serverHost', 'serverPort'],
  properties: {
    schemaVersion: { type: 'integer', const: INSTALL_SCHEMA_VERSION },
    localUser: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'displayName', 'uiLanguage'],
      properties: {
        id: { type: 'string', pattern: '^[a-z0-9-]{3,40}$' },
        displayName: { type: 'string', minLength: 1, maxLength: 100 },
        email: { type: 'string', minLength: 3, maxLength: 254, pattern: '^[^\\s<>@]+@[^\\s<>@]+$' },
        uiLanguage: { enum: ['vi', 'en'] },
      },
    },
    projects: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['code', 'repoPath', 'addedAt'],
        properties: {
          code: { type: 'string', pattern: '^[A-Z0-9-]{3,20}$' },
          repoPath: { type: 'string', minLength: 1 },
          addedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
    serverHost: { type: 'string', minLength: 1 },
    serverPort: { type: 'integer', minimum: 1024, maximum: 65535 },
    connection: { type: 'object' },
    claudePath: { type: 'string', minLength: 1 },
  },
} as const;

const validateConfig = compileSchema<InstallConfig>(INSTALL_CONFIG_SCHEMA);

/** Cấu hình của bản cài đặt mới, chưa qua SCR-01. */
export function defaultInstallConfig(): InstallConfig {
  return {
    schemaVersion: INSTALL_SCHEMA_VERSION,
    projects: [],
    serverHost: DEFAULT_SERVER_HOST,
    serverPort: DEFAULT_SERVER_PORT,
  };
}

/** Khóa so sánh đường dẫn repo: không phân biệt hoa thường trên Windows. */
export function repoPathKey(path: string, platform: NodeJS.Platform = process.platform): string {
  const p = resolve(path);
  return platform === 'win32' ? p.toLowerCase() : p;
}

/** Kiểm ràng buộc không diễn đạt được bằng lược đồ: mã dự án và đường dẫn repo đều duy nhất. */
function checkUnique(config: InstallConfig, file: string): Result<InstallConfig> {
  const codes = new Set<string>();
  const paths = new Set<string>();
  for (const p of config.projects) {
    if (codes.has(p.code)) return err('ERR-PRJ-01', { code: p.code, file });
    const key = repoPathKey(p.repoPath);
    if (paths.has(key)) return err('ERR-PRJ-03', { path: p.repoPath, file });
    codes.add(p.code);
    paths.add(key);
  }
  return ok(config);
}

/** Kiểm một giá trị cấu hình: phiên bản lược đồ, lược đồ, tính duy nhất. */
export function validateInstallConfig(value: unknown, file = ''): Result<InstallConfig> {
  const version = (value as { schemaVersion?: unknown } | null)?.schemaVersion;
  if (typeof version === 'number' && version > INSTALL_SCHEMA_VERSION) {
    return err('SYS-08', { file, found: version, supported: INSTALL_SCHEMA_VERSION });
  }
  const checked = validateConfig(value, { code: 'SYS-01', file });
  if (!checked.ok) return checked;
  return checkUnique(checked.value, file);
}

/** Văn bản YAML của cấu hình, kèm dòng chú thích đầu tệp. */
export function formatInstallConfig(config: InstallConfig): string {
  return (
    '# Cấu hình bản cài đặt SDLC Studio. Không chứa khóa API: khóa nằm ở kho bí mật của hệ điều hành.\n' +
    stringifyYaml(config)
  );
}

/**
 * Đọc `config.yaml`. Chưa có tệp thì trả cấu hình mặc định (bản cài đặt mới). Tệp hỏng hoặc sai
 * lược đồ: SYS-01 kèm tên tệp và lý do; lược đồ mới hơn bản cài đặt: SYS-08.
 */
export async function readInstallConfig(paths: InstallPaths): Promise<Result<InstallConfig>> {
  let text: string;
  try {
    text = await readFile(paths.config, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return ok(defaultInstallConfig());
    return err('SYS-01', { file: paths.config, reason: 'read' }, e);
  }
  const parsed = parseYamlValue(text, paths.config);
  if (!parsed.ok) return err('SYS-01', parsed.error.params, parsed.error.cause);
  return validateInstallConfig(parsed.value ?? {}, paths.config);
}

export interface UpdateConfigOptions {
  /** Khóa tệp; kiểm thử rút ngắn thời gian chờ. */
  readonly lock?: Omit<FileLockOptions, 'timeoutCode'>;
  readonly platform?: NodeJS.Platform;
}

/**
 * Hàm duy nhất ghi `config.yaml`. `change` nhận bản đọc ngay sau khi lấy khóa và trả bản mới (hoặc
 * lỗi nghiệp vụ, khi đó tệp không đổi). Trả cấu hình đã ghi.
 */
export async function updateInstallConfig(
  paths: InstallPaths,
  change: (current: InstallConfig) => Result<InstallConfig>,
  options: UpdateConfigOptions = {},
): Promise<Result<InstallConfig>> {
  try {
    await mkdir(paths.root, { recursive: true });
  } catch (e) {
    return err('SYS-01', { path: paths.root, reason: 'mkdir' }, e);
  }
  const lock = await acquireFileLock(paths.configLock, { ...options.lock, timeoutCode: 'SYS-01' });
  if (!lock.ok) return lock;
  try {
    const current = await readInstallConfig(paths);
    if (!current.ok) return current;
    const next = change(current.value);
    if (!next.ok) return next;
    const valid = validateInstallConfig(next.value, paths.config);
    if (!valid.ok) return valid;
    const posix = (options.platform ?? process.platform) !== 'win32';
    try {
      await writeFileAtomic(paths.config, formatInstallConfig(valid.value), {
        ...(posix ? { mode: 0o600 } : {}),
      });
      if (posix) await chmod(paths.config, 0o600);
    } catch (e) {
      return err('SYS-01', { file: paths.config, reason: 'write' }, e);
    }
    return ok(valid.value);
  } finally {
    await lock.value.release();
  }
}

/**
 * Gắn một repo vào bản cài đặt. Mã dự án đã có: ERR-PRJ-01; repo đã gắn với dự án khác (so sánh
 * không phân biệt hoa thường trên Windows): ERR-PRJ-03.
 */
export function addProjectRef(
  paths: InstallPaths,
  ref: { readonly code: string; readonly repoPath: string },
  clock: Clock,
  options: UpdateConfigOptions = {},
): Promise<Result<InstallConfig>> {
  const platform = options.platform ?? process.platform;
  return updateInstallConfig(
    paths,
    (current) => {
      if (current.projects.some((p) => p.code === ref.code)) {
        return err('ERR-PRJ-01', { code: ref.code });
      }
      const key = repoPathKey(ref.repoPath, platform);
      if (current.projects.some((p) => repoPathKey(p.repoPath, platform) === key)) {
        return err('ERR-PRJ-03', { path: ref.repoPath });
      }
      const added: ProjectRef = {
        code: ref.code,
        repoPath: resolve(ref.repoPath),
        addedAt: timestamp(clock),
      };
      return ok({ ...current, projects: [...current.projects, added] });
    },
    options,
  );
}
