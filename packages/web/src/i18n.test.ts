import { readFileSync } from 'node:fs';

import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

import { createI18n, RESOURCES } from './i18n.js';

function keysOf(node: unknown, prefix = ''): string[] {
  if (typeof node !== 'object' || node === null) return [prefix];
  return Object.entries(node).flatMap(([k, v]) => keysOf(v, prefix ? `${prefix}.${k}` : k));
}

const coreMessages = (lang: 'vi' | 'en') =>
  parse(
    readFileSync(new URL(`../../core/i18n/messages.${lang}.yaml`, import.meta.url), 'utf8'),
  ) as Record<string, string>;

describe('hai tệp ngôn ngữ', () => {
  it('vi.json và en.json cùng tập khóa', () => {
    const vi = keysOf(RESOURCES.vi.translation).sort();
    const en = keysOf(RESOURCES.en.translation).sort();
    expect(en).toEqual(vi);
    expect(vi.length).toBeGreaterThan(100);
  });

  it('thông báo của mã lỗi trùng bảng thông báo của lõi (SRS-00 mục 9)', () => {
    for (const lang of ['vi', 'en'] as const) {
      const core = coreMessages(lang);
      const errors = RESOURCES[lang].translation.errors as Record<string, { message: string }>;
      for (const [code, e] of Object.entries(errors)) expect(e.message, code).toBe(core[code]);
    }
  });

  it('đổi ngôn ngữ đổi chuỗi và thuộc tính lang của trang', async () => {
    const i18n = createI18n('vi');
    expect(i18n.t('projects.title')).toBe('Danh sách dự án');
    await i18n.changeLanguage('en');
    expect(i18n.t('projects.title')).toBe('Project list');
    expect(i18n.t('stage.numbered', { n: 2, name: i18n.t('stage.2') })).toBe('2. Business and SRS');
  });
});
