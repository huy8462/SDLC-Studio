# Biên bản đóng Pha 2

TSK-111. Điều kiện kết thúc Pha 2 ở mục 5.3 của BRD tổng quan: mỗi FR, NFR gán vào thành phần; mỗi SCR
có prototype. Điều kiện hoàn thành của TSK-111: TSD, DDD, UI/UX của SDLC-Studio có 0 vi phạm Chặn ở
cổng 3 và cổng 4; biên bản ghi kết quả trên máy chủ sản phẩm. Chỗ lệch tài liệu đã ký ở
[CR-014](../../docs/CR/CR-014-ket-qua-pha-2.md).

## 1. Dự án mẫu qua cổng 3 và 4

Dự án mẫu là tài liệu của chính SDLC Studio (`docs/TSD`, `docs/DDD`, `docs/UIUX`). Chạy `sdlc gate 3`,
`sdlc gate 4` trên repo (máy đám mây của phiên phát triển, 01/12/2026).

| Lần chạy | Cổng 3 (TSD, DDD) | Cổng 4 (UI/UX) |
|---|---|---|
| Đầu TSK-111 (commit d6aaff8) | CHK-COR-06 13, CHK-COR-07 1, CHK-S3-03 37, CHK-S3-04 13, CHK-S3-08 1 | CHK-COR-06 1, CHK-S4-03 1, CHK-S4-04 1, CHK-S4-05 1, CHK-S4-06 1, CHK-S4-08 2 |
| Sau khi sửa (TSK-111, commit 502fe7a) | Chỉ còn CHK-COR-06: 13 tài liệu chưa có bản tiếng Anh | Còn CHK-COR-06 (UI/UX chưa có bản tiếng Anh) và CHK-S4-05 (bộ quy chuẩn chưa duyệt) |

Cách sửa (chi tiết ở mục 1 và mục 4 của CR-014):

- CHK-S3-03: bộ sinh nhận lược đồ viết sẵn; 28 chỗ `openapi.yaml` bị sửa tay ở Pha 1 chuyển về
  `docs/DDD/_data`; `openapi.yaml` và khối GEN của DDD-00, 01, 02 sinh lại. Quy tắc gán chuyển vào
  `docs/TSD/_data/assignment-rules.yaml`, bảng gán của TSD sinh lại.
- CHK-S3-04: nhãn trường của API-01, 04, 05, 07 trong `integrations.yaml`; SRS-00 mục 8.3 viết tên trường
  rõ và nêu mã lỗi của mã thoát 2 (SRS-00 0.8).
- CHK-S3-08, CHK-COR-07: thêm `stateful-objects.yaml` và `open-items.yaml` của TSD, DDD.
- CHK-S4-03: prototype SCR-01 thêm trường "Thư điện tử" (SRS-00 0.6 đã thêm từ CR số 11).
- CHK-S4-04, 06, 08: chụp lại 77 SCR, kiểm tra khả năng truy cập và bấm thử 68 luồng bằng gói giai đoạn 4
  (`captureScreens`) tại commit nội dung hiện tại. Lần chụp ngày 01/12/2026: 768 ảnh (154 ảnh trạng thái mặc định vào repo), 0 vi phạm khả năng truy cập, 68/68 luồng bấm được, 199 giây, commit ee44f61.

Còn lại hai việc không làm được trên máy đám mây, giống Pha 1:

- CHK-COR-06: 14 tài liệu (13 TSD, DDD và 1 UI/UX) chưa có bản tiếng Anh. Tác tử dịch sinh trong buổi test trên
  máy Windows.
- CHK-S4-05: bộ quy chuẩn giao diện cần Trưởng thiết kế duyệt trên SCR-47. Chủ sản phẩm duyệt trong buổi
  test (một người giữ vai trò này).

## 2. Tiêu chí chấp nhận trên máy đám mây (01/12/2026)

Máy Linux, Node.js 24. Bộ unit test 186 tệp, 1.678 test đạt (1 bỏ qua). Bộ test giao diện (Playwright, Chromium) 21 test đạt, 1 bỏ qua (test hiệu
năng chỉ chạy khi đặt `E2E_PERF=1`), kể cả kiểm tra khả năng truy cập bằng axe trên các màn hình của Pha 2.

| Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|
| SRS-03, 1. Từ SRS đã ký, hệ thống tạo TSD, DDD đủ thành phần | Tác tử `options`, `compose-tsd`, `compose-ddd` và bộ sinh có test với phiên giả (`packages/stages/s3/src/agents.test.ts`); bộ TSD, DDD thật qua cổng 3 ở mục 1. Chạy tác tử với Claude thật cần buổi test trên máy Windows | Đạt phần tất định; phần tác tử chờ |
| SRS-03, 2. Tỷ lệ FR, NFR của pha hiện tại gán vào CMP là 100,0 % | CHK-S3-01 đạt trên repo thật ở Pha 2 và Pha 4 (`checks.test.ts`) | Đạt |
| SRS-03, 3. 1 trường khác kiểu, 1 FR chưa gán, 1 công nghệ không ADR: đúng 3 vi phạm | `checks.test.ts` "tiêu chí 3 của SRS-03" | Đạt |
| SRS-03, 4. CR đổi một API mở lại cổng 3 với danh sách tác động đúng | Bộ máy CR của lõi (M1.5) tính tác động qua truy vết; chưa có đáp án bộ đề cho giai đoạn 3 | Chờ bộ đề Pha 3 |
| SRS-03, 5. Một phương án thì ERR-S3-01 | `options.test.ts` "tiêu chí 5 của SRS-03" | Đạt |
| SRS-03, 6. Trường kỹ thuật có ADR không là khác biệt; bỏ ADR thì là khác biệt | `apispec.test.ts` "tiêu chí 6 của SRS-03" | Đạt |
| SRS-04, 1. Mọi SCR của pha hiện tại có màn hình với đủ trạng thái | CHK-S4-01 đạt trên repo thật (77 SCR, 384 thiết kế) | Đạt |
| SRS-04, 2. Thiếu màn hình, thừa trường, màu ngoài quy chuẩn: đúng 3 vi phạm | `s4/checks.test.ts` "tiêu chí chấp nhận 2" | Đạt |
| SRS-04, 3. Người không tham gia thiết kế đi hết một luồng UC không cần hướng dẫn | Cần người thật | Chờ chủ sản phẩm |
| SRS-04, 4. Nhận xét chuyển thành CR trên SRS, CR duyệt thì cổng 2 Mở lại | `routes.test.ts` (bình luận `to_cr`); luồng CR mở lại cổng đã kiểm ở Pha 1 (`cr.spec.ts`) | Đạt từng phần; nối hai bước trên web kiểm trên Windows |
| SRS-04, 5. Ảnh mặc định trong repo, chụp lại đủ, xóa ảnh làm CHK-S4-08 không đạt | `capture.test.ts`; `s4/checks.test.ts` "CHK-S4-08 (BR-S4-22)" | Đạt |
| SRS-04, 6. Yêu cầu sửa một màn hình không đổi tệp bộ quy chuẩn và màn hình khác | `revise.test.ts` "tác tử sửa tokens.json hoặc SCR khác: cả đơn vị bị loại với ERR-S4-05" | Đạt |
| SRS-04, 7. Thiết kế khi bộ quy chuẩn chưa duyệt: ERR-S4-01 | `agents.test.ts` "compose khi bộ quy chuẩn chưa duyệt" | Đạt |
| SRS-06, 1. 100 % FR, BR có TC và mọi ví dụ số có TC | CHK-S6-01, CHK-S6-02 (`s6/checks.test.ts`); sinh bộ TC bằng tác tử `test-design` với Claude thật cần máy Windows | Đạt phần kiểm; phần tác tử chờ |
| SRS-06, 6. BR-S1-21 có đúng 3 TC tối thiểu | `rules.test.ts` "ví dụ đếm ngưỡng của SRS-06" | Đạt. Ví dụ 94,0 % của BR-S6-24 thuộc phần SIT (Pha 3) |
| SRS-06, 9. Thiết kế test chạy khi cổng 2 Đã ký, cổng 5 chưa mở | Gói giai đoạn 6 chỉ có phần thiết kế ở Pha 2; e2e `s6.spec.ts` chạy trên dự án có cổng 2 Đã ký | Đạt phần thiết kế; phần SIT là Pha 3 |

Tiêu chí 2 đến 5, 7, 8 của SRS-06 thuộc SIT, UAT (Pha 3).

## 3. Kết quả trên máy chủ sản phẩm (Windows)

Chờ buổi test. Việc cần làm, theo bước 2 của TSK-111:

| Kiểm tra | Lệnh, cách làm | Kết quả |
|---|---|---|
| Build và unit test | `npm ci`, `npm run build`, `npx vitest run` | |
| Lint, giấy phép | `npm run lint`, `npm run licenses` | |
| Test giao diện | `npx playwright test` (Chromium, Edge) | |
| Chụp ảnh và axe trên 77 SCR | SCR-51 "Chụp lại" hoặc `POST /s4/screenshots/capture` trên bản sao | |
| Bản tiếng Anh | Tác tử dịch cho 14 tài liệu TSD, DDD, UI/UX | |
| Duyệt bộ quy chuẩn | SCR-47, chủ sản phẩm giữ vai trò Trưởng thiết kế | |
| `sdlc gate 3`, `sdlc gate 4` | CLI trên bản sao có bản tiếng Anh | |
| Cổng 3, 4 trên web | Nộp, review, xử lý cờ, ký | |
| Tác tử giai đoạn 3, 4, 6 với Claude thật | Một lần chạy mỗi loại trên dự án thử | |
| Phép thử khóa API (tiêu chí 7 SRS-00, chuyển từ Pha 1) | Đặt `ANTHROPIC_API_KEY`, kiểm tra kết nối bằng khóa API | |
