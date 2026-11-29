// Tệp sinh của giao diện web khớp nguồn của chúng (TSK-019): chủ đề từ tokens.json, kiểu API từ
// openapi.yaml, bản tiếng Anh từ bảng chuỗi của giai đoạn 4. Lệch thì chạy `npm run gen -w
// @sdlc-studio/web`.
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// @ts-expect-error mô-đun .mjs không có tệp khai báo kiểu
import * as api from './gen-web-api.mjs';
// @ts-expect-error mô-đun .mjs không có tệp khai báo kiểu
import * as theme from './tokens-to-theme.mjs';
// @ts-expect-error mô-đun .mjs không có tệp khai báo kiểu
import * as locales from './web-locales.mjs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('tệp sinh của giao diện web', () => {
  it('chủ đề Mantine và biến CSS khớp docs/UIUX/tokens.json', async () => {
    const { theme: themeJson, css } = (await theme.generate()) as { theme: string; css: string };
    expect(read(theme.THEME_OUT)).toBe(themeJson);
    expect(read(theme.CSS_OUT)).toBe(css);
  });

  it('kiểu API khớp docs/DDD/api/openapi.yaml', async () => {
    expect(read(api.OUT)).toBe(await api.generate());
  });

  it('en.json khớp vi.json và bảng chuỗi, không thiếu bản dịch', () => {
    const { en, missing, unused } = locales.generate() as {
      en: unknown;
      missing: string[];
      unused: string[];
    };
    expect(missing).toEqual([]);
    expect(unused).toEqual([]);
    expect(read(locales.EN)).toBe(`${JSON.stringify(en, null, 2)}\n`);
  });
});

describe('dải màu 10 bậc', () => {
  it('nội suy bậc thiếu giữa hai bậc có sẵn', () => {
    const shades = theme.tenShades({ 0: '#000000', 9: '#090909' }) as string[];
    expect(shades).toHaveLength(10);
    expect(shades[0]).toBe('#000000');
    expect(shades[3]).toBe('#030303');
    expect(shades[9]).toBe('#090909');
  });

  it('báo lỗi tham chiếu token không tồn tại', () => {
    expect(() => theme.flattenTokens({ a: { $value: '{b.c}' } })).toThrow(/Tham chiếu token sai/);
  });
});
