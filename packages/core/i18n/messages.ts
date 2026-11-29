/**
 * Bảng thông báo của mã lỗi ở hai ngôn ngữ (DDD tổng quan mục 8), dùng chung cho dòng lệnh và
 * máy chủ web. Lõi chỉ trả `AppError`; lớp vỏ gọi `formatMessage` để có câu cho người dùng.
 */
import { readFileSync } from 'node:fs';

import type { AppError, ErrorParams } from '../kernel/result.js';
import { parseYamlValue } from '../kernel/yaml.js';

export const LANGUAGES = ['vi', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export type MessageTable = Readonly<Record<string, string>>;

const cache = new Map<Language, MessageTable>();

/** Bảng thông báo của một ngôn ngữ, đọc từ `messages.<lang>.yaml` cạnh mô-đun này. */
export function loadMessages(lang: Language): MessageTable {
  const hit = cache.get(lang);
  if (hit) return hit;
  const file = new URL(`./messages.${lang}.yaml`, import.meta.url);
  const parsed = parseYamlValue(readFileSync(file, 'utf8'), `messages.${lang}.yaml`);
  if (!parsed.ok || typeof parsed.value !== 'object' || parsed.value === null) {
    // Tệp đi cùng mã nguồn; hỏng là lỗi đóng gói, không phải lỗi của người dùng.
    throw new Error(`Bảng thông báo messages.${lang}.yaml hỏng`, {
      cause: parsed.ok ? undefined : parsed.error,
    });
  }
  const table = Object.freeze({ ...(parsed.value as Record<string, string>) });
  cache.set(lang, table);
  return table;
}

/** Điền `{tên}` bằng tham số cùng tên; ô không có tham số thì giữ nguyên. */
export function fillParams(template: string, params: ErrorParams = {}): string {
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (whole, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : whole,
  );
}

/**
 * Câu thông báo cho mã lỗi. Mã không có trong bảng thì dùng thông báo của SYS-01 kèm mã, để
 * người dùng vẫn có câu đọc được và mã để báo lỗi.
 */
export function formatMessage(
  code: string,
  params: ErrorParams = {},
  lang: Language = 'vi',
): string {
  const table = loadMessages(lang);
  const template = table[code];
  if (template === undefined) return `${table['SYS-01'] ?? 'SYS-01'} (${code})`;
  return fillParams(template, params);
}

/** Câu thông báo của một AppError. */
export function formatError(error: AppError, lang: Language = 'vi'): string {
  return formatMessage(error.code, error.params, lang);
}
