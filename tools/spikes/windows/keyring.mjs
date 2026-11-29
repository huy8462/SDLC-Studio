#!/usr/bin/env node
// TSK-004, phép thử 3: kho bí mật của hệ điều hành qua `@napi-rs/keyring` (ADR-013).
//
// Cách dùng (từ thư mục tools/spikes, sau khi `npm install`): node windows/keyring.mjs
//
// Ghi, đọc, ghi đè, xóa một mục thử trong kho bí mật (Windows Credential Manager, macOS Keychain,
// Secret Service trên Linux). Giá trị thử là chuỗi ngẫu nhiên, không phải khóa thật, và bị xóa ở cuối.

import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { saveResult } from './common.mjs';

const require = createRequire(import.meta.url);
const steps = [];
const SERVICE = 'sdlc-studio-spike';
const ACCOUNT = `thu-nghiem-${process.pid}`;
// Dài và có dạng giống khóa API của Claude (108 ký tự), cộng một giá trị có dấu tiếng Việt.
const SECRET = `sk-spike-${crypto.randomBytes(74).toString('base64url')}`.slice(0, 108);
const SECRET_UNICODE = `mật khẩu thử ${crypto.randomBytes(6).toString('hex')} ✓`;

function step(name, fn) {
  const t = Date.now();
  try {
    const detail = fn();
    steps.push({ name, pass: true, ms: Date.now() - t, ...(detail ?? {}) });
    console.log(`  ĐẠT        ${name} (${Date.now() - t} ms)`);
    return true;
  } catch (e) {
    steps.push({
      name,
      pass: false,
      ms: Date.now() - t,
      error: String(e.message || e).slice(0, 400),
    });
    console.log(`  KHÔNG ĐẠT  ${name}: ${String(e.message || e).slice(0, 300)}`);
    return false;
  }
}

let keyring = null;
let version = null;
const loaded = step('Nạp thư viện @napi-rs/keyring (tệp nhị phân dựng sẵn cho máy này)', () => {
  keyring = require('@napi-rs/keyring');
  version = require('@napi-rs/keyring/package.json').version;
  return { version, exports: Object.keys(keyring).sort() };
});

if (loaded) {
  const { Entry } = keyring;
  let entry = null;
  step('Tạo mục', () => {
    entry = new Entry(SERVICE, ACCOUNT);
  });
  if (entry) {
    step('Đọc khi chưa có: trả null', () => {
      const v = entry.getPassword();
      if (v !== null) throw new Error(`mong đợi null, nhận kiểu ${typeof v}`);
    });
    step('Ghi', () => {
      entry.setPassword(SECRET);
    });
    step('Đọc lại đúng giá trị (108 ký tự)', () => {
      const v = new Entry(SERVICE, ACCOUNT).getPassword();
      if (v !== SECRET) throw new Error('giá trị đọc lại khác giá trị đã ghi');
      return { length: v.length };
    });
    step('Ghi đè bằng giá trị có dấu tiếng Việt và đọc lại', () => {
      entry.setPassword(SECRET_UNICODE);
      const v = entry.getPassword();
      if (v !== SECRET_UNICODE) throw new Error('giá trị Unicode đọc lại khác giá trị đã ghi');
    });
    step('Xóa', () => {
      const r = entry.deletePassword();
      return { returned: r };
    });
    step('Đọc sau khi xóa: trả null', () => {
      const v = entry.getPassword();
      if (v !== null) throw new Error('mục vẫn còn sau khi xóa');
    });
    step('Xóa lần hai không làm hỏng', () => {
      try {
        return { returned: entry.deletePassword() };
      } catch (e) {
        return { threw: String(e.message).slice(0, 120) };
      }
    });
  }
}

const pass = steps.length > 3 && steps.every((s) => s.pass);
saveResult('keyring', { pass, version, service: SERVICE, steps });
console.log(pass ? '\nKẾT QUẢ: ĐẠT' : '\nKẾT QUẢ: KHÔNG ĐẠT');
process.exit(pass ? 0 : 1);
