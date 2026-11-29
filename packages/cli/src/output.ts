/**
 * Đầu ra của lệnh `sdlc`: bảng cho người đọc và JSON có khóa theo thứ tự cố định cho máy đọc
 * (mục 5.17 của DDD-00, NFR-11).
 */

/** Nơi lệnh ghi kết quả; kiểm thử thay bằng bộ thu chuỗi. */
export interface CliIo {
  out(text: string): void;
  err(text: string): void;
}

export const processIo: CliIo = {
  out: (text) => void process.stdout.write(text),
  err: (text) => void process.stderr.write(text),
};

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

const width = (text: string): number => [...text.normalize('NFC')].length;

/** Bảng văn bản: cột cách nhau 2 khoảng trắng, canh trái, không có khoảng trắng cuối dòng. */
export function renderTable(
  headers: readonly string[],
  rows: readonly (readonly string[])[],
): string {
  const cells = [headers, ...rows].map((row) => headers.map((_, i) => row[i] ?? ''));
  const widths = headers.map((_, i) => Math.max(...cells.map((row) => width(row[i] ?? ''))));
  return cells
    .map((row) =>
      row
        .map((cell, i) => cell + ' '.repeat((widths[i] ?? 0) - width(cell)))
        .join('  ')
        .trimEnd(),
    )
    .join('\n')
    .concat('\n');
}

/** Số thập phân dạng "95.1" viết theo cách đọc tiếng Việt: "95,1 %". */
export function formatPercent(percent: string | undefined): string {
  return percent === undefined ? 'Không áp dụng' : `${percent.replace('.', ',')} %`;
}
