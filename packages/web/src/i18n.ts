/**
 * Hai ngôn ngữ giao diện (FR-PUB-09; ADR-010): i18next với `locales/vi.json` viết tay và
 * `locales/en.json` sinh từ bảng chuỗi của giai đoạn 4 (`tools/dev/web-locales.mjs`).
 *
 * Ngôn ngữ đang dùng: lựa chọn người dùng đổi ở thanh trên (lưu trong trình duyệt), nếu không có thì
 * ngôn ngữ giao diện của người dùng cục bộ mà máy chủ trả trong phiên, cuối cùng là tiếng Việt.
 */
import i18next, { type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json' with { type: 'json' };
import vi from './locales/vi.json' with { type: 'json' };

export type Language = 'vi' | 'en';
export const LANGUAGES: readonly Language[] = ['vi', 'en'];
export const RESOURCES = { vi: { translation: vi }, en: { translation: en } } as const;

const STORAGE_KEY = 'sdlc.uiLanguage';

export function isLanguage(v: unknown): v is Language {
  return v === 'vi' || v === 'en';
}

/** Lựa chọn ngôn ngữ người dùng đã lưu trong trình duyệt, nếu có. */
export function storedLanguage(): Language | undefined {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isLanguage(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

/** Tạo một thể hiện i18next riêng (mỗi test một thể hiện, ứng dụng một thể hiện). */
export function createI18n(lng: Language = storedLanguage() ?? 'vi'): I18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    resources: RESOURCES,
    lng,
    fallbackLng: 'vi',
    interpolation: { escapeValue: false },
    initAsync: false,
    returnNull: false,
  });
  instance.on('languageChanged', (l) => {
    if (typeof document !== 'undefined') document.documentElement.lang = l;
  });
  if (typeof document !== 'undefined') document.documentElement.lang = lng;
  return instance;
}

/** Đổi ngôn ngữ và nhớ lựa chọn trong trình duyệt. */
export async function changeLanguage(i18n: I18n, lng: Language): Promise<void> {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, lng);
  } catch {
    /* trình duyệt chặn lưu: vẫn đổi cho phiên hiện tại */
  }
  await i18n.changeLanguage(lng);
}

/** Ngôn ngữ ban đầu: lựa chọn đã lưu, rồi ngôn ngữ của người dùng cục bộ. */
export function initialLanguage(sessionLanguage: string | undefined): Language {
  return storedLanguage() ?? (isLanguage(sessionLanguage) ? sessionLanguage : 'vi');
}
