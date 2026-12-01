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

Hai việc không làm được trên máy đám mây đã làm trong buổi test Windows (mục 3):

- CHK-COR-06: 14 bản tiếng Anh (13 TSD, DDD và 1 UI/UX) do tác tử dịch sinh trên máy Windows, đưa vào
  nhánh ở commit 51dd173. Bản tiếng Anh của DDD-00 sửa tay thêm dòng `rejectDetail` (sửa sau buổi dịch,
  mục 3). Trên repo sau đó: `sdlc gate 3` 0 vi phạm; chụp lại 77 SCR cho commit mới (768 ảnh, 0 vi phạm
  khả năng truy cập, 68/68 luồng, commit c0c8544).
- CHK-S4-05: chủ sản phẩm duyệt bộ quy chuẩn trên SCR-47 của bản sao Windows. Hồ sơ duyệt nằm ở bản sao,
  chưa ở nhánh này, nên `sdlc gate 4` trên repo còn đúng CHK-S4-05. Chủ sản phẩm duyệt lại trên SCR-47
  khi chạy sản phẩm trên repo thật.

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

Ngày 01/12/2026, 17:57 đến 22:15 giờ Việt Nam, Windows Server 2022, Node.js 24.21.0, Git 2.55.0, Claude Code
2.1.332 đăng nhập thuê bao. Chạy trên bản sao trong `%TEMP%` tại commit 87dd8f1. Báo cáo đầy đủ:
[`p2-windows-ketqua.md`](p2-windows-ketqua.md).

| Kiểm tra | Lệnh, cách làm | Kết quả |
|---|---|---|
| Build và unit test | `npm ci`, `npm run build`, `npx vitest run` | Build đạt. 1.668 test đạt, 6 lỗi do môi trường Windows (L1): 4 do `core.autocrlf=true`, 1 do `%TEMP%` dạng 8.3, 1 test viết theo dấu gạch Linux. Đã sửa ở commit 09273c3 |
| Lint, giấy phép | `npm run lint`, `npm run licenses` | Đạt; 732 thư viện, 0 vi phạm |
| Test giao diện | `npx playwright test` (Chromium, Edge) | Chromium 22/22. Edge 18/22: lần mở SRS-00 đầu tiên quá 15 giây (L2), nới thời gian chờ thì đạt |
| Chụp ảnh và axe trên 77 SCR | `POST /s4/capture` trên bản sao | 768 ảnh, 0 vi phạm khả năng truy cập, khoảng 9 phút |
| Bản tiếng Anh | Tác tử dịch cho 14 tài liệu TSD, DDD, UI/UX | 14/14 hoàn tất một lượt, 0 lỗi, 58 phút; token vào 7.793.246, ra 294.201 |
| Duyệt bộ quy chuẩn | SCR-47, chủ sản phẩm giữ vai trò Trưởng thiết kế | Đạt trên bản sao |
| `sdlc gate 3`, `sdlc gate 4` | CLI trên bản sao có bản tiếng Anh | Cả hai 0 vi phạm |
| Cổng 3, 4 trên web | Nộp, review, xử lý cờ, ký | Cổng 1 đến 4 Đã ký trên bản sao; số cờ review lần lượt 6, 81, 23, 10. Review cổng 4 lần đầu lỗi ERR-AIC-05 do dòng lệnh quá dài (L3), đã sửa ở commit 2936d14 |
| Tác tử giai đoạn 3, 4, 6 với Claude thật | Một lần chạy mỗi loại trên dự án thử | `options`, `tokens`, `test-design` hoàn tất. `compose-tsd`, `compose`, `compose-ddd` hoàn tất nhưng có đơn vị bị loại ERR-TRC-01 không kèm lý do (L5, đã thêm `rejectDetail`); `chooseOption` cần sổ ADR có sẵn (L6, đã sửa) |
| Phép thử khóa API (tiêu chí 7 SRS-00, chuyển từ Pha 1) | Đặt `ANTHROPIC_API_KEY`, kiểm tra kết nối bằng khóa API | Chưa đặt khóa, chuyển tiếp sang Pha 3 |

Lỗi tìm được và cách xử lý:

| Mã | Lỗi | Xử lý |
|---|---|---|
| L1 | 6 test lỗi do môi trường Windows | Test tắt `core.autocrlf` khi `git checkout`; thư mục tạm của `test-design` lấy dạng dài bằng `realpath`; đường dẫn thư mục đệm ảnh ghép bằng `path.join` (commit 09273c3) |
| L2 | Edge mở SRS-00 lần đầu quá 15 giây | Còn mở: đo lại NFR-09 trên máy tham chiếu ở Pha 3 |
| L3 | Review cổng 4 truyền 77 `--add-dir`, `cmd.exe` báo dòng lệnh quá dài, sản phẩm báo ERR-AIC-05 | `compactDirs` gộp thư mục về thư mục cha, tối đa 8 `--add-dir` (commit 2936d14) |
| L4 | Chụp ảnh và nộp cổng 4 quá 300 giây, `fetch` mặc định của Node.js cắt kết nối | Còn mở: chỉ ảnh hưởng script gọi API; đề xuất chạy nền có `runId` ở Pha 3 |
| L5 | Đơn vị bị loại ERR-TRC-01 không kèm lý do | `RunUnit.rejectDetail` ghi tệp và lý do, hiện trên màn hình lần chạy (commit 2936d14) |
| L6 | Dự án mới chưa có sổ ADR thì không chọn được phương án | `insertAdr` tự thêm mục "Sổ ADR" vào TSD (commit 2936d14) |
| L8 | Bộ sinh DDD ghi đè khối GEN của bản tiếng Anh bằng văn bản tiếng Việt (thấy khi đưa bản tiếng Anh vào repo) | Bộ sinh bỏ qua bản dịch có `translationOf` (commit 09273c3) |

Điểm gắn cờ nặng nhất của review cổng 3 (bảo mật): khóa API truyền qua biến môi trường nên lệnh con của tác
tử đọc được; tác tử code có shell nên có thể commit hồ sơ ký qua `.git` dùng chung; trên Windows không chạy
được tệp `.cmd` mà không qua shell. Ba điểm này chuyển thành điểm mở cho Pha 3 (mục 7 của CR-014).
