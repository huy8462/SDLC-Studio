/**
 * Commit do chính tiến trình lõi tạo (TSK-113; cờ bảo mật 2 của review cổng 3, Pha 2).
 *
 * Mọi commit của lõi đi qua `commit()` và được ghi vào tập này. Bộ canh ref của lần chạy tác tử
 * (`agent/ref-guard.ts`) dùng tập này để phân biệt commit của lõi (đơn vị của lần chạy, lần chạy
 * khác trong cùng máy chủ) với commit do tác tử tự tạo qua `.git` dùng chung.
 *
 * Không dùng dấu niêm phong mật mã: khóa riêng của từng bản cài đặt làm hồ sơ ký tạo trên máy khác
 * (bản sao trên Windows, máy đám mây) mất hiệu lực khi kéo về (ghi ở CR gộp của Pha 3).
 */

/** Giới hạn để không phình bộ nhớ khi máy chủ chạy lâu. */
const OWN_MAX = 100_000;
const OWN = new Set<string>();

export function rememberOwnCommit(sha: string): void {
  if (OWN.size >= OWN_MAX) OWN.clear();
  OWN.add(sha);
}

export function isOwnCommit(sha: string): boolean {
  return OWN.has(sha);
}
