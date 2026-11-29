import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { removeDir, tempDir } from '../git/temp-repo.js';
import { MemorySecretStore, secretKey } from '../install/secret-store.js';
import { createAppLogger, RotatingFileStream } from './logger.js';
import {
  forgetSecret,
  redact,
  redactString,
  registerSecret,
  REDACTED,
  secretTail,
} from './redact.js';

// Chuỗi có dạng khóa API của Anthropic, sinh ngẫu nhiên cho kiểm thử, không phải khóa thật.
const FAKE_KEY = `sk-ant-api03-${'Xy9_'.repeat(20)}AbCd`;

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) removeDir(d);
});
const dir = (): string => {
  const d = tempDir('sdlc nhật ký ');
  dirs.push(d);
  return d;
};

describe('che bí mật (mục 9 của DDD tổng quan, NFR-13)', () => {
  it('đối tượng có apiKey, authorization và chuỗi dạng khóa API đều thành ***', () => {
    const input = {
      apiKey: 'giá trị bất kỳ',
      headers: { Authorization: 'Bearer abc', cookie: 'sdlc_session=1' },
      note: `khóa là ${FAKE_KEY} nhé`,
      list: [FAKE_KEY, { password: 'x', model: 'claude-opus' }],
      count: 3,
      nested: { refreshToken: 'r', clientSecret: 's' },
    };
    expect(redact(input)).toEqual({
      apiKey: REDACTED,
      headers: { Authorization: REDACTED, cookie: REDACTED },
      note: `khóa là ${REDACTED} nhé`,
      list: [REDACTED, { password: REDACTED, model: 'claude-opus' }],
      count: 3,
      nested: { refreshToken: REDACTED, clientSecret: REDACTED },
    });
    expect(input.apiKey).toBe('giá trị bất kỳ');
  });

  it('che bí mật trong lỗi và chịu được vòng tham chiếu', () => {
    const e = new Error(`gọi thất bại với ${FAKE_KEY}`);
    const out = redact({ err: e }) as { err: { message: string; stack: string } };
    expect(out.err.message).toBe(`gọi thất bại với ${REDACTED}`);
    expect(out.err.stack).not.toContain('sk-ant-');
    const loop: Record<string, unknown> = { a: 1 };
    loop['self'] = loop;
    expect(redact(loop)).toEqual({ a: 1, self: '[Circular]' });
  });

  it('giá trị đã đăng ký là bí mật bị che ở mọi chỗ; giá trị quá ngắn không đăng ký', () => {
    registerSecret('mat-khau-tai-khoan-mau');
    registerSecret('abc');
    expect(redactString('đăng nhập bằng mat-khau-tai-khoan-mau xong, abc')).toBe(
      `đăng nhập bằng ${REDACTED} xong, abc`,
    );
    forgetSecret('mat-khau-tai-khoan-mau');
    expect(redactString('mat-khau-tai-khoan-mau')).toBe('mat-khau-tai-khoan-mau');
  });

  it('kho bí mật đăng ký giá trị khi ghi và đọc', async () => {
    const store = new MemorySecretStore();
    await store.set(secretKey('sit', 'mat-khau'), 'bi-mat-moi-truong-sit');
    expect(redactString('x bi-mat-moi-truong-sit y')).toBe(`x ${REDACTED} y`);
    forgetSecret('bi-mat-moi-truong-sit');
  });

  it('4 ký tự cuối của bí mật', () => {
    expect(secretTail(FAKE_KEY)).toBe('AbCd');
  });
});

describe('nhật ký vận hành logs/app.log', () => {
  it('pino ghi dòng JSON đã che bí mật ở cả đối tượng lẫn thông điệp', () => {
    const file = join(dir(), 'logs', 'app.log');
    const log = createAppLogger(file);
    log.info({ apiKey: FAKE_KEY, url: '/api/v1/doctor', ms: 12 }, `xử lý xong ${FAKE_KEY}`);
    log.error({ err: new Error(`lỗi ${FAKE_KEY}`) }, 'yêu cầu lỗi');
    const text = readFileSync(file, 'utf8');
    expect(text).not.toContain('sk-ant-');
    const [first, second] = text
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(first).toMatchObject({ level: 'info', apiKey: REDACTED, url: '/api/v1/doctor', ms: 12 });
    expect(first?.['msg']).toBe(`xử lý xong ${REDACTED}`);
    expect(second).toMatchObject({ level: 'error', msg: 'yêu cầu lỗi' });
  });

  it('xoay vòng theo kích thước, giữ đúng số tệp', () => {
    const d = dir();
    const stream = new RotatingFileStream(join(d, 'app.log'), { maxBytes: 100, files: 3 });
    for (let i = 0; i < 20; i += 1)
      stream.write(`${String(i).padStart(2, '0')}${'x'.repeat(38)}\n`);
    const files = readdirSync(d).sort();
    expect(files).toEqual(['app.log', 'app.log.1', 'app.log.2']);
    for (const f of files) {
      expect(readFileSync(join(d, f)).length).toBeLessThanOrEqual(100);
    }
    expect(readFileSync(join(d, 'app.log'), 'utf8')).toContain('19');
  });

  it('mặc định 10 tệp x 10 MB', async () => {
    const m = await import('./logger.js');
    expect(m.APP_LOG_FILES).toBe(10);
    expect(m.APP_LOG_MAX_BYTES).toBe(10 * 1024 * 1024);
  });
});
