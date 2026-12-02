/**
 * Sổ loại mã (mục 5.3 của DDD-00) và biểu thức mã chung (mục 3.5 của DDD tổng quan).
 *
 * Mỗi loại có định dạng chính xác, số tầng trong chuỗi truy vết và các loại mà mã của nó bắt buộc
 * phải liên kết lên. Sổ này dùng chung cho bộ đọc tệp nguồn, bộ cấp mã (FR-DOC-05) và bộ kiểm
 * tra truy vết (FR-TRC-02).
 */

export interface CodeKind {
  /** Tiền tố loại mã, ví dụ `FR`. */
  readonly prefix: string;
  /** Định dạng chính xác của một mã thuộc loại, khớp toàn chuỗi. */
  readonly pattern: RegExp;
  /** Định dạng ở dạng chữ, để ghi vào thông báo vi phạm. */
  readonly format: string;
  /** Số tầng trong chuỗi truy vết; `undefined` là ngoài chuỗi. */
  readonly layer?: number;
  /**
   * Liên kết lên bắt buộc: mỗi phần tử là một nhóm loại, mã phải liên kết tới ít nhất một mã của
   * MỖI nhóm. `[['BO', 'BRQ']]` là "BO hoặc BRQ"; `[['FR'], ['CMP']]` là "FR và CMP".
   */
  readonly requiredUp: readonly (readonly string[])[];
  /** Mã có phần nhóm (`FR-PRJ-01`) hay không. */
  readonly group: 'none' | 'required' | 'optional';
  /** Số chữ số tối thiểu của số thứ tự khi cấp mã mới. `0` là loại không cấp được bằng bộ đếm. */
  readonly digits: number;
  /** Mã được khai báo bằng tệp YAML trong `.sdlc`, không bằng Markdown. */
  readonly yamlDeclared?: boolean;
}

function kind(
  prefix: string,
  format: string,
  layer: number | undefined,
  requiredUp: readonly (readonly string[])[],
  group: CodeKind['group'],
  digits: number,
  yamlDeclared = false,
): CodeKind {
  return {
    prefix,
    format,
    pattern: new RegExp(`^${format}$`),
    ...(layer === undefined ? {} : { layer }),
    requiredUp,
    group,
    digits,
    ...(yamlDeclared ? { yamlDeclared } : {}),
  };
}

const G = '[A-Z0-9]{2,4}';

/** Sổ loại mã, đúng thứ tự của bảng ở mục 5.3 của DDD-00. */
export const CODE_KINDS: readonly CodeKind[] = [
  kind('BO', 'BO-\\d{2}', 1, [], 'none', 2),
  kind('BRQ', `BRQ(-${G})?-\\d{2}`, 2, [['BO', 'BRQ']], 'optional', 2),
  kind('FR', `FR-${G}-\\d{2}`, 3, [['BRQ']], 'required', 2),
  kind('NFR', 'NFR-\\d{2}', 3, [['BRQ', 'BO']], 'none', 2),
  kind('BR', `BR-${G}-\\d{2}`, 4, [['FR']], 'required', 2),
  kind('UC', 'UC-\\d{1,2}\\.\\d{1,2}', 4, [['FR']], 'none', 1),
  kind('SCR', 'SCR-\\d{2,3}', 4, [['FR']], 'none', 2),
  kind('API', 'API-\\d{2}', 4, [['FR']], 'none', 2),
  kind('ERR', `ERR-${G}-\\d{2}`, 4, [], 'required', 2),
  kind('ADR', 'ADR-\\d{3}', 5, [['NFR', 'FR']], 'none', 3),
  kind('CMP', 'CMP-\\d{2}', 5, [['FR', 'NFR']], 'none', 2),
  kind('TSK', 'TSK-\\d{3,}', 6, [['FR'], ['CMP']], 'none', 3, true),
  kind('TC', `TC-${G}-\\d{3}`, 7, [['FR', 'BR', 'SCR', 'API']], 'required', 3),
  kind('DEF', 'DEF-\\d{3,}', 8, [['TC', 'FR']], 'none', 3, true),
  kind('REL', 'REL-\\d+\\.\\d+\\.\\d+', 9, [['FR']], 'none', 0, true),
  kind('OPS', 'OPS-\\d{2,3}', 10, [['CMP', 'NFR']], 'none', 2),
  kind('UG', 'UG-\\d{2,3}', 10, [['UC', 'SCR']], 'none', 2),
  kind('CHK', `CHK-${G}-\\d{2}`, undefined, [], 'required', 2),
  kind('CR', 'CR-\\d{2,}', undefined, [], 'none', 2, true),
];

const BY_PREFIX: ReadonlyMap<string, CodeKind> = new Map(CODE_KINDS.map((k) => [k.prefix, k]));

/**
 * Loại không mã (CR số 14 điểm 17; TSK-115): bảng `sdlc:table declares=<LOẠI>` của loại này là bảng
 * có cấu trúc mà gói giai đoạn đọc theo tên cột (mối đe dọa, công nghệ của TSD). Cột đầu không phải
 * mã: không khai báo mã, không cấp mã, không vào chỉ mục truy vết; tham chiếu mã trong ô vẫn được đọc.
 * `UGERR` (mục xử lý lỗi của hướng dẫn sử dụng, mục 3.3 của DDD-08; TSK-169): khóa là mã ERR ở cột đầu.
 */
export const UNCODED_KINDS: readonly string[] = ['THREAT', 'TECH', 'UGERR'];

/** Loại `prefix` là loại không mã. */
export function isUncodedKind(prefix: string): boolean {
  return UNCODED_KINDS.includes(prefix);
}

/** Loại mã theo tiền tố; không có trong sổ thì `undefined`. */
export function codeKind(prefix: string): CodeKind | undefined {
  return BY_PREFIX.get(prefix);
}

/** Tiền tố loại (phần trước dấu `-` đầu tiên) của một mã. */
export function kindPrefixOf(code: string): string {
  const i = code.indexOf('-');
  return i === -1 ? code : code.slice(0, i);
}

/** Loại của một mã theo tiền tố của nó. */
export function kindOfCode(code: string): CodeKind | undefined {
  return codeKind(kindPrefixOf(code));
}

/** Mã có khớp định dạng của loại `prefix` không. Loại không có trong sổ thì không khớp. */
export function matchesKind(code: string, prefix: string): boolean {
  return codeKind(prefix)?.pattern.test(code) ?? false;
}

/**
 * Biểu thức mã chung của mục 3.5 trong DDD tổng quan, dùng để tìm tham chiếu trong văn bản.
 * Tạo biểu thức mới cho mỗi lần dùng vì cờ `g` giữ trạng thái.
 */
export const CODE_REF_SOURCE =
  '\\b(?:BO|BRQ|FR|BR|NFR|UC|SCR|API|ERR|CHK|ADR|CMP|TSK|TC|DEF|REL|OPS|UG|CR)(?:-[A-Z0-9]{2,4})?-\\d+(?:\\.\\d+)?\\b';

export function codeRefPattern(): RegExp {
  return new RegExp(CODE_REF_SOURCE, 'g');
}

export interface CodeParts {
  readonly kind: CodeKind;
  /** Tiền tố đầy đủ dùng làm khóa của bộ đếm: `FR-PRJ`, `BO`, `UC-4`. */
  readonly counterKey: string;
  /** Số thứ tự cuối của mã. */
  readonly number: number;
}

/** Tách một mã đúng định dạng thành tiền tố đầy đủ và số thứ tự. Sai định dạng thì `undefined`. */
export function parseCode(code: string): CodeParts | undefined {
  const k = kindOfCode(code);
  if (!k || k.digits === 0 || !k.pattern.test(code)) return undefined;
  const m = /^(.*?)[-.](\d+)$/.exec(code);
  if (!m?.[1] || !m[2]) return undefined;
  return { kind: k, counterKey: m[1], number: Number(m[2]) };
}

/**
 * Kiểm một tiền tố đầy đủ (`FR-PRJ`, `BO`, `UC-4`) có cấp mã được không: loại phải có trong sổ và
 * phần nhóm phải đúng yêu cầu của loại.
 */
export function isCounterKey(counterKey: string): boolean {
  return formatCode(counterKey, 1) !== undefined;
}

/** Dựng mã từ tiền tố đầy đủ và số thứ tự; tiền tố hoặc số không hợp lệ thì `undefined`. */
export function formatCode(counterKey: string, number: number): string | undefined {
  const k = codeKind(kindPrefixOf(counterKey));
  if (!k || k.digits === 0 || !Number.isInteger(number) || number < 0) return undefined;
  const sep = k.prefix === 'UC' ? '.' : '-';
  const code = `${counterKey}${sep}${String(number).padStart(k.digits, '0')}`;
  return k.pattern.test(code) ? code : undefined;
}
