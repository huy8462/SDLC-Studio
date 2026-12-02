/**
 * Hai loại kiểm tra riêng của dự án mẫu (TSK-128 bước 2; mục 5.4 của DDD-05): kiểm thử hợp đồng API
 * (BR-S5-03) và đối chiếu mô hình dữ liệu (BR-S5-04), chạy trên chính repo SDLC-Studio.
 */
import { readFileSync } from 'node:fs';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { ROUTES } from '@sdlc-studio/server';
import { describe, expect, it } from 'vitest';

// @ts-expect-error tệp .mjs không có khai báo kiểu
import { contractDifferences } from './api-contract.mjs';
// @ts-expect-error tệp .mjs không có khai báo kiểu
import { codeEntities, MODULES, modelDifferences } from './data-model.mjs';

interface Difference {
  readonly location: string;
  readonly description: string;
}

const yaml = (rel: string): Record<string, unknown> => {
  const url = new URL(`../../${rel}`, import.meta.url);
  const r = parseYamlValue(readFileSync(url, 'utf8'), rel);
  if (!r.ok) throw new Error(r.error.code);
  return r.value as Record<string, unknown>;
};

describe('kiểm thử hợp đồng API (BR-S5-03)', () => {
  const spec = yaml('docs/DDD/api/openapi.yaml');

  it('trên SDLC-Studio: 0 khác biệt; thêm một điểm cuối không có trong openapi.yaml thì ra 1', () => {
    const run = (ids: string[]) =>
      (contractDifferences as (r: string[], s: unknown) => { differences: Difference[] })(
        ids,
        spec,
      );
    expect(run(Object.keys(ROUTES)).differences).toEqual([]);
    const extra = run([...Object.keys(ROUTES), 'diemCuoiLa']).differences;
    expect(extra).toHaveLength(1);
    expect(extra[0]?.location).toBe('diemCuoiLa');
  });

  it('operationId trùng trong đặc tả là khác biệt', () => {
    const dup = {
      paths: {
        '/a': { get: { operationId: 'x' } },
        '/b': { post: { operationId: 'x' } },
      },
    };
    const r = (contractDifferences as (r: string[], s: unknown) => { differences: Difference[] })(
      ['x'],
      dup,
    );
    expect(r.differences.map((d) => d.location)).toEqual(['x']);
  });
});

describe('đối chiếu mô hình dữ liệu (BR-S5-04)', () => {
  const entities = yaml('docs/DDD/_data/entities.yaml')['entities'] as unknown[];

  it('trên SDLC-Studio: bảng thuộc tính của mã khớp entities.yaml; thêm một thuộc tính thì ra 1', async () => {
    const modules: Record<string, unknown> = {};
    for (const m of MODULES as string[]) modules[m] = await import(m);
    const code = (codeEntities as (m: unknown) => Map<string, { fields: string[]; from: string }>)(
      modules,
    );
    expect(code.has('Task')).toBe(true);
    const diff = modelDifferences as (c: unknown, e: unknown) => Difference[];
    expect(diff(code, entities)).toEqual([]);
    const task = code.get('Task');
    if (task === undefined) throw new Error('Task');
    code.set('Task', { ...task, fields: [...task.fields, 'thuocTinhLa'] });
    expect(diff(code, entities).map((d) => d.location)).toEqual(['Task']);
  });

  it('CR-016: COMPUTED_FIELDS không thay bảng lưu tệp; thuộc tính tính không tính là thiếu', () => {
    const code = (codeEntities as (m: unknown) => Map<string, { fields: string[] }>)({
      m: { COMPUTED_FIELDS: { E: ['c'] }, E_FIELDS: { E: ['a'] } },
    });
    const diff = modelDifferences as (c: unknown, e: unknown) => Difference[];
    expect(diff(code, [{ name: 'E', fields: [{ name: 'a' }, { name: 'c' }] }])).toEqual([]);
    expect(diff(code, [{ name: 'E', fields: [{ name: 'a' }, { name: 'b' }] }])).toHaveLength(1);
  });
});
