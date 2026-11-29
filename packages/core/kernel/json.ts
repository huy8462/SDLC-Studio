/**
 * JSON có khóa theo thứ tự cố định (mục 5.17 của DDD-00, NFR-11): đầu ra `--format json` của dòng
 * lệnh và phản hồi của điểm cuối tương ứng dùng chung hàm này, để hai bên giống nhau từng byte
 * (tiêu chí chấp nhận 2 của SRS-00).
 */

/**
 * Thứ tự khóa cố định của các đối tượng trong đầu ra JSON, theo thứ tự thuộc tính của thực thể ở
 * mục 3.2 của DDD-00. Khóa không có trong danh sách xếp sau, theo bảng chữ cái.
 */
export const KEY_ORDER: readonly string[] = [
  'commit',
  'violations',
  'coverage',
  'kind',
  'check',
  'code',
  'docId',
  'sectionId',
  'line',
  'message',
  'upper',
  'lower',
  'total',
  'covered',
  'percent',
  'checks',
  'name',
  'found',
  'required',
  'mandatory',
  'ok',
  'detail',
];

function ordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(ordered);
  if (typeof value !== 'object' || value === null) return value;
  const rank = (key: string): number => {
    const i = KEY_ORDER.indexOf(key);
    return i === -1 ? KEY_ORDER.length : i;
  };
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => [k, ordered(v)]),
  );
}

/** JSON thụt 2 khoảng trắng, khóa theo thứ tự cố định, kết thúc bằng một dấu xuống dòng. */
export function stableJson(value: unknown): string {
  return JSON.stringify(ordered(value), null, 2) + '\n';
}
