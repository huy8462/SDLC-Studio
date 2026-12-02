/** Kiểm thân yêu cầu `saveEnvironments` (TSK-144). */
import { describe, expect, it } from 'vitest';

import { environmentsOf } from './environments.js';

const field = (body: unknown) => {
  const r = environmentsOf(body);
  return r.ok ? 'ok' : `${r.error.code} ${String(r.error.params?.['field'])}`;
};

describe('environmentsOf', () => {
  it('nhận danh sách hợp lệ, báo SYS-02 kèm trường', () => {
    const e = { name: 'A', kind: 'sit', isProduction: false, usesSampleData: false };
    expect(field({ environments: [] })).toBe('ok');
    expect(field({ environments: [e] })).toBe('ok');
    expect(field({})).toBe('SYS-02 environments');
    expect(field({ environments: [{ ...e, kind: 'qa' }] })).toBe('SYS-02 environments/0/kind');
    expect(field({ environments: [{ ...e, token: 'x' }] })).toBe('SYS-02 environments/0');
    expect(field({ environments: [e, { ...e }] })).toBe('SYS-02 environments/1/name');
  });
});
