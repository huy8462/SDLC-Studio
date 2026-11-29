import { describe, expect, it } from 'vitest';

import { ok } from '../kernel/index.js';
import {
  createKeyringStore,
  MemorySecretStore,
  secretKey,
  type KeyringEntry,
  type KeyringModule,
} from './secret-store.js';

/** Kho bí mật giả có cùng giao diện `@napi-rs/keyring`, ghi lại tên dịch vụ và tài khoản. */
function fakeKeyring(options: { readonly broken?: boolean } = {}): {
  module: KeyringModule;
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  class Entry implements KeyringEntry {
    readonly #id: string;
    constructor(service: string, account: string) {
      this.#id = `${service}|${account}`;
    }
    getPassword(): string | null {
      if (options.broken) throw new Error("Couldn't access platform storage: AccessDenied");
      return store.get(this.#id) ?? null;
    }
    setPassword(value: string): void {
      if (options.broken) throw new Error("Couldn't access platform storage: AccessDenied");
      store.set(this.#id, value);
    }
    deletePassword(): boolean {
      if (options.broken) throw new Error("Couldn't access platform storage: AccessDenied");
      return store.delete(this.#id);
    }
  }
  return { module: { Entry }, store };
}

describe('SecretStore (mục 5.13 của DDD-00, ADR-013)', () => {
  it('khóa có dạng sdlc-studio/<loại>/<tên>; sai dạng thì ném lỗi', () => {
    expect(secretKey('claude', 'api-key')).toBe('sdlc-studio/claude/api-key');
    expect(() => secretKey('Claude', 'x')).toThrow(TypeError);
    expect(() => secretKey('claude', 'a/b')).toThrow(TypeError);
    expect(() => secretKey('claude', '')).toThrow(TypeError);
  });

  it('bản trong bộ nhớ: set, get, delete', async () => {
    const s = new MemorySecretStore();
    const key = secretKey('claude', 'api-key');
    expect(await s.get(key)).toEqual(ok(undefined));
    expect(await s.set(key, 'giá-trị-thử')).toEqual(ok());
    expect(await s.get(key)).toEqual(ok('giá-trị-thử'));
    expect(await s.delete(key)).toEqual(ok(true));
    expect(await s.delete(key)).toEqual(ok(false));
    expect(await s.get(key)).toEqual(ok(undefined));
  });

  it('kho bí mật không dùng được: SYS-07 kèm hướng dẫn, không rơi về lưu tệp', async () => {
    const s = new MemorySecretStore({ unavailable: true });
    const r = await s.set(secretKey('claude', 'api-key'), 'x');
    expect(r.ok || r.error.code).toBe('SYS-07');
    expect(r.ok || r.error.params['hint']).toMatch(/Secret Service/);
  });

  it('bản keyring ghi vào dịch vụ sdlc-studio, tài khoản <loại>/<tên>', async () => {
    const fake = fakeKeyring();
    const s = createKeyringStore(() => fake.module);
    const key = secretKey('claude', 'api-key');
    expect(await s.set(key, 'v1')).toEqual(ok());
    expect([...fake.store.keys()]).toEqual(['sdlc-studio|claude/api-key']);
    expect(await s.get(key)).toEqual(ok('v1'));
    expect(await s.delete(key)).toEqual(ok(true));
    expect(await s.get(key)).toEqual(ok(undefined));
  });

  it('bản keyring: hệ điều hành từ chối hoặc không nạp được thư viện thì SYS-07', async () => {
    const broken = createKeyringStore(() => fakeKeyring({ broken: true }).module);
    const key = secretKey('claude', 'api-key');
    for (const r of [await broken.get(key), await broken.set(key, 'x'), await broken.delete(key)]) {
      expect(r.ok || r.error.code).toBe('SYS-07');
    }
    const missing = createKeyringStore(() => {
      throw new Error('Cannot find module @napi-rs/keyring-linux-x64-gnu');
    });
    const r = await missing.set(key, 'x');
    expect(r.ok || r.error.code).toBe('SYS-07');
  });
});
