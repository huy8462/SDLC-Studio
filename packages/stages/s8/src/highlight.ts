/**
 * Đánh dấu vùng trên ảnh hướng dẫn (bước 5 của mục 5.4 của DDD-08; FR-S8-09; TSK-172): vẽ khung quanh
 * hộp của phần tử được thao tác và ô số bước ở góc trên bên trái của khung, lên một bản sao của ảnh.
 * Ảnh gốc không đổi.
 *
 * Thiết kế ghi thư viện `sharp`; bản dựng dùng `pngjs` (MIT, thuần JavaScript) vì `sharp` kéo theo
 * thư viện nhị phân libvips giấy phép LGPL-3.0, ngoài danh sách giấy phép cho phép của dự án (CR-016).
 */
import { PNG } from 'pngjs';

import type { Box } from './model.js';

/** Màu khung và ô số (đỏ cam đậm, đủ tương phản trên nền sáng và tối). */
export const HIGHLIGHT_RGB = [0xd9, 0x48, 0x1c] as const;
export const BORDER_PX = 3;
const SCALE = 2;

/** Phông số 3 x 5 điểm. */
const DIGITS: Readonly<Record<string, readonly string[]>> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '001', '001'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
};

function setPx(img: PNG, x: number, y: number, rgb: readonly number[]): void {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const i = (img.width * y + x) << 2;
  img.data[i] = rgb[0] ?? 0;
  img.data[i + 1] = rgb[1] ?? 0;
  img.data[i + 2] = rgb[2] ?? 0;
  img.data[i + 3] = 255;
}

function fillRect(img: PNG, x0: number, y0: number, w: number, h: number, rgb: readonly number[]) {
  for (let y = y0; y < y0 + h; y += 1) for (let x = x0; x < x0 + w; x += 1) setPx(img, x, y, rgb);
}

/** Vẽ khung và số bước lên bản sao của `png`; trả PNG mới. */
export function drawHighlight(png: Uint8Array, box: Box, step: number): Uint8Array {
  const img = PNG.sync.read(Buffer.from(png));
  const x = Math.round(box.x);
  const y = Math.round(box.y);
  const w = Math.max(1, Math.round(box.width));
  const h = Math.max(1, Math.round(box.height));
  const c = HIGHLIGHT_RGB;
  // Khung nằm ngoài hộp để không che phần tử.
  const o = BORDER_PX;
  fillRect(img, x - o, y - o, w + 2 * o, o, c);
  fillRect(img, x - o, y + h, w + 2 * o, o, c);
  fillRect(img, x - o, y, o, h, c);
  fillRect(img, x + w, y, o, h, c);
  // Ô số bước.
  const label = String(step);
  const pad = 3;
  const bw = label.length * 4 * SCALE - SCALE + 2 * pad;
  const bh = 5 * SCALE + 2 * pad;
  const bx = Math.max(0, x - o);
  const by = Math.max(0, y - o - bh);
  fillRect(img, bx, by, bw, bh, c);
  [...label].forEach((d, k) => {
    const glyph = DIGITS[d] ?? [];
    glyph.forEach((row, gy) =>
      [...row].forEach((bit, gx) => {
        if (bit === '1')
          fillRect(
            img,
            bx + pad + (k * 4 + gx) * SCALE,
            by + pad + gy * SCALE,
            SCALE,
            SCALE,
            [255, 255, 255],
          );
      }),
    );
  });
  return new Uint8Array(PNG.sync.write(img));
}

/** Màu điểm ảnh tại (x, y) (test). */
export function pixelAt(png: Uint8Array, x: number, y: number): [number, number, number, number] {
  const img = PNG.sync.read(Buffer.from(png));
  const i = (img.width * y + x) << 2;
  return [img.data[i] ?? 0, img.data[i + 1] ?? 0, img.data[i + 2] ?? 0, img.data[i + 3] ?? 0];
}

/** Ảnh PNG một màu kích thước `w` x `h` (test, ảnh giả của trình duyệt giả). */
export function blankPng(
  w: number,
  h: number,
  rgb: readonly number[] = [255, 255, 255],
): Uint8Array {
  const img = new PNG({ width: w, height: h });
  fillRect(img, 0, 0, w, h, rgb);
  return new Uint8Array(PNG.sync.write(img));
}
