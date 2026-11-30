/**
 * Kho bí mật (mục 5.13 của DDD-00, ADR-013, FR-AIC-03, NFR-13).
 *
 * Bí mật đi qua giao diện `SecretStore` với ba hàm `get`, `set`, `delete`; khóa có dạng
 * `sdlc-studio/<loại>/<tên>`, ví dụ `sdlc-studio/claude/api-key`. Bản thực hiện dùng
 * `@napi-rs/keyring` (Windows Credential Manager, macOS Keychain, Secret Service trên Linux).
 * Máy không có kho bí mật dùng được (ví dụ Linux không có Secret Service): trả SYS-07 kèm hướng
 * dẫn; hệ thống không rơi về lưu tệp thường.
 *
 * Mọi giá trị đọc ra hoặc ghi vào được đăng ký với bộ che bí mật của CMP-14 (`registerSecret`), để
 * không dòng nhật ký nào sau đó chứa giá trị này (ADR-013).
 */
import { createRequire } from 'node:module';

import { registerSecret } from '../audit/redact.js';
import { err, ok, type Result } from '../kernel/index.js';

export const SECRET_SERVICE = 'sdlc-studio';
/** `sdlc-studio/<loại>/<tên>`: loại là chữ thường, số, gạch nối; tên thêm chữ hoa, chấm, gạch dưới. */
export const SECRET_KEY_PATTERN = /^sdlc-studio\/([a-z0-9-]{1,40})\/([A-Za-z0-9._-]{1,100})$/;

/** Hướng dẫn kèm SYS-07 khi kho bí mật không dùng được. */
export const SECRET_STORE_HINT =
  'Kho bí mật của hệ điều hành không dùng được. Trên Linux, cài và chạy một dịch vụ Secret ' +
  'Service (ví dụ gnome-keyring); trên Windows và macOS, kiểm tra quyền của tài khoản hiện tại.';

export interface SecretStore {
  /** Giá trị của khóa; chưa có thì `undefined`. */
  get(key: string): Promise<Result<string | undefined>>;
  set(key: string, value: string): Promise<Result<void>>;
  /** Xóa khóa; trả `true` khi có mục bị xóa. */
  delete(key: string): Promise<Result<boolean>>;
}

/** Tạo khóa `sdlc-studio/<loại>/<tên>`. Sai dạng là lỗi lập trình nên ném lỗi. */
export function secretKey(kind: string, name: string): string {
  const key = `${SECRET_SERVICE}/${kind}/${name}`;
  assertSecretKey(key);
  return key;
}

export function assertSecretKey(key: string): void {
  if (!SECRET_KEY_PATTERN.test(key)) throw new TypeError(`Khóa bí mật sai dạng: ${key}`);
}

/** Phần sau `sdlc-studio/` của khóa, dùng làm tên tài khoản của mục trong kho bí mật. */
function accountOf(key: string): string {
  assertSecretKey(key);
  return key.slice(SECRET_SERVICE.length + 1);
}

/** Bản trong bộ nhớ cho kiểm thử. `unavailable` giả lập máy không có kho bí mật. */
export class MemorySecretStore implements SecretStore {
  readonly #values = new Map<string, string>();
  readonly #unavailable: boolean;

  constructor(options: { readonly unavailable?: boolean } = {}) {
    this.#unavailable = options.unavailable ?? false;
  }

  #check(key: string): Result<void> {
    assertSecretKey(key);
    return this.#unavailable
      ? err('SYS-07', { tool: 'secret-store', hint: SECRET_STORE_HINT })
      : ok();
  }

  async get(key: string): Promise<Result<string | undefined>> {
    const c = this.#check(key);
    if (!c.ok) return c;
    const value = this.#values.get(key);
    if (value !== undefined) registerSecret(value);
    return ok(value);
  }

  async set(key: string, value: string): Promise<Result<void>> {
    const c = this.#check(key);
    if (!c.ok) return c;
    registerSecret(value);
    this.#values.set(key, value);
    return ok();
  }

  async delete(key: string): Promise<Result<boolean>> {
    const c = this.#check(key);
    return c.ok ? ok(this.#values.delete(key)) : c;
  }
}

/** Phần của `@napi-rs/keyring` mà bản thực hiện dùng; kiểm thử thay bằng bản giả. */
export interface KeyringEntry {
  getPassword(): string | null | undefined;
  setPassword(value: string): void;
  deletePassword(): boolean;
}

export interface KeyringModule {
  readonly Entry: new (service: string, account: string) => KeyringEntry;
}

/** Nạp `@napi-rs/keyring` lúc cần, để máy thiếu tệp nhị phân vẫn chạy được các lệnh khác. */
export function loadKeyring(): KeyringModule {
  const require = createRequire(import.meta.url);
  return require('@napi-rs/keyring') as KeyringModule;
}

function unavailable(cause: unknown): Result<never> {
  return err('SYS-07', { tool: 'secret-store', hint: SECRET_STORE_HINT }, cause);
}

/** Bản thực hiện bằng kho bí mật của hệ điều hành. */
export function createKeyringStore(load: () => KeyringModule = loadKeyring): SecretStore {
  let module: KeyringModule | undefined;
  const entry = (key: string): Result<KeyringEntry> => {
    const account = accountOf(key);
    try {
      module ??= load();
      return ok(new module.Entry(SECRET_SERVICE, account));
    } catch (e) {
      return unavailable(e);
    }
  };
  return {
    async get(key) {
      const e = entry(key);
      if (!e.ok) return e;
      try {
        const value = e.value.getPassword() ?? undefined;
        if (value !== undefined) registerSecret(value);
        return ok(value);
      } catch (cause) {
        return unavailable(cause);
      }
    },
    async set(key, value) {
      const e = entry(key);
      if (!e.ok) return e;
      try {
        registerSecret(value);
        e.value.setPassword(value);
        return ok();
      } catch (cause) {
        return unavailable(cause);
      }
    },
    async delete(key) {
      const e = entry(key);
      if (!e.ok) return e;
      try {
        return ok(e.value.deletePassword());
      } catch (cause) {
        return unavailable(cause);
      }
    },
  };
}
