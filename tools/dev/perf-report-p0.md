# Báo cáo hiệu năng của Pha 0

Tệp này ghi số đo của các phép đo hiệu năng trong kế hoạch đợt P0: thời gian mở tài liệu trên SCR-07 (TSK-023 bước 3) và kiểm tra truy vết trên bộ dữ liệu 5.000 mã (TSK-031, NFR-10). Mỗi bảng ghi máy đo, cách đo và ngưỡng.

## 1. Mở tài liệu trên SCR-07 (TSK-023)

Cách đo: `E2E_PERF=1 npx playwright test -c packages/web/e2e/playwright.config.ts e2e/perf.spec.ts` (sau `npm run build`). Mỗi tài liệu mở 20 lần trên Chromium, tính từ lúc điều hướng tới khi màn hình ở trạng thái có dữ liệu (mục lục, nội dung theo mục, số vi phạm đã hiện); lần mở đầu làm nóng bộ đệm phân tích tệp nguồn và không tính. Ngưỡng: P95 tối đa 2 giây.

| Máy | Tài liệu | Số mục | P95 (ms) | Ngưỡng (ms) | Kết quả |
|---|---|---|---|---|---|
| Máy chủ đám mây dùng để phát triển (Linux, Node 22) | SRS-00 | 39 | 859 | 2.000 | Đạt |
| Máy chủ đám mây dùng để phát triển (Linux, Node 22) | DDD-00 | 93 | 655 | 2.000 | Đạt |
| Máy chủ sản phẩm (Windows Server 2022, Node 24) | SRS-00 | 39 | (đo ở bước test cuối pha) | 2.000 | |
| Máy chủ sản phẩm (Windows Server 2022, Node 24) | DDD-00 | 93 | (đo ở bước test cuối pha) | 2.000 | |

Ghi chú: kế hoạch ước SRS-00 khoảng 300 mục; tệp thật có 39 tiêu đề (mục theo tiêu đề Markdown) và khoảng 300 mã khai báo. Thời gian vẽ sơ đồ mermaid của DDD-00 không nằm trong số đo vì sơ đồ vẽ sau khi nội dung đã hiện.
