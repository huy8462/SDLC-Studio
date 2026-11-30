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

export { KEY_ORDER, stableJson } from '@sdlc-studio/core/kernel';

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
