/**
 * Định dạng số dùng chung cho mọi màn hình (DEF-P4-003): tỷ lệ phần trăm theo BR-COR-21, BR-S5-26,
 * BR-S6-24 và số thập phân theo ngôn ngữ giao diện.
 *
 * - Luôn đúng 1 chữ số thập phân: "75,0 %", "100,0 %" (tiếng Việt, dấu phẩy, có khoảng trắng trước
 *   %), "75.0%" (tiếng Anh).
 * - Giá trị đã cắt hoặc làm tròn ở máy chủ, hoặc bằng `truncPercent`; hàm này không làm tròn lên:
 *   phần sau chữ số thập phân thứ nhất bị cắt bỏ.
 * - Không có giá trị (mẫu số bằng 0) thì "Không áp dụng" / "Not applicable".
 */

/** Mã vùng của Intl theo ngôn ngữ giao diện. */
export function localeOf(lang: string): string {
  return lang.startsWith('en') ? 'en-US' : 'vi-VN';
}

/** Chữ "Không áp dụng" của tỷ lệ khi mẫu số bằng 0 (BR-COR-21). */
export function notApplicable(lang: string): string {
  return lang.startsWith('en') ? 'Not applicable' : 'Không áp dụng';
}

/** Cắt (không làm tròn) tới `digits` chữ số thập phân, chống sai số dấu phẩy động. */
function trunc(value: number, digits: number): number {
  const f = 10 ** digits;
  return Math.trunc(Number((value * f).toFixed(6))) / f;
}

/** Số thập phân theo ngôn ngữ, cố định `digits` chữ số sau dấu thập phân (cắt, không làm tròn). */
export function formatDecimal(value: number, lang: string, digits = 1): string {
  return new Intl.NumberFormat(localeOf(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(trunc(value, digits));
}

/**
 * Tỷ lệ phần trăm (giá trị 0..100) theo ngôn ngữ, 1 chữ số thập phân. `undefined`, `null`, NaN
 * thì "Không áp dụng".
 */
export function formatPercent(value: number | null | undefined, lang: string): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return notApplicable(lang);
  const n = formatDecimal(value, lang, 1);
  return lang.startsWith('en') ? `${n}%` : `${n} %`;
}

/**
 * Số dạng chuỗi do máy chủ trả (ví dụ kết quả tính lại "95.1") theo ngôn ngữ, giữ nguyên số chữ
 * số thập phân của chuỗi. Chuỗi không phải số thì trả nguyên văn.
 */
export function formatNumberString(value: string, lang: string): string {
  const s = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(s)) return value;
  const digits = Math.min(20, s.includes('.') ? s.length - s.indexOf('.') - 1 : 0);
  return new Intl.NumberFormat(localeOf(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: true,
  }).format(Number(s));
}
