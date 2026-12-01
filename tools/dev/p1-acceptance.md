# Biên bản đóng Pha 1

TSK-089. Điều kiện kết thúc Pha 1 ở mục 5.3 của BRD tổng quan: dự án mẫu có BRD và SRS qua cổng,
truy vết BO tới FR đạt 100 %; có số liệu nền để đặt ngưỡng. Tiêu chí chấp nhận 3 đến 6 và 8 đến 10
của SRS-00 mục 11. Số liệu nền ở [p1-baseline.md](p1-baseline.md).

## 1. Dự án mẫu qua cổng 1 và 2

Dự án mẫu là tài liệu của chính SDLC Studio (`docs/BRD`, `docs/SRS`). Chạy `sdlc collect 1`,
`sdlc gate 1`, `sdlc gate 2` trên một bản sao của repo (máy đám mây của phiên phát triển, 30/11/2026).

| Lần chạy | Cổng 1 (10 BRD) | Cổng 2 (10 SRS) |
|---|---|---|
| Trước khi sửa (commit 958f304) | 24 vi phạm: CHK-COR-06 10, CHK-COR-07 1, CHK-S1-05 4, CHK-S1-07 9 | 93 vi phạm: CHK-COR-06 10, CHK-COR-07 21, CHK-COR-09 2, CHK-S2-02 1, CHK-S2-03 13, CHK-S2-04 2, CHK-S2-05 4, CHK-S2-06 38, CHK-S2-08 2 |
| Sau khi sửa (TSK-089) | Chỉ còn CHK-COR-06: 10 tài liệu chưa có bản tiếng Anh | Chỉ còn CHK-COR-06: 10 tài liệu chưa có bản tiếng Anh |
| Sau khi đưa 20 bản tiếng Anh vào repo (bản dịch trên máy Windows, 01/12/2026) | 0 vi phạm, mã thoát 0 | 0 vi phạm, mã thoát 0 |

Cách sửa (chi tiết trong bảng ghi nhận thay đổi của từng tài liệu, yêu cầu thay đổi số 13):

- Thêm `docs/BRD/_data/open-items.yaml` (điểm mở 15, 16 của BRD tổng quan) và
  `docs/SRS/_data/open-items.yaml` (35 Open item của mục 12 SRS tổng quan, 25 còn mở).
- BRD-00 đến BRD-08 khai báo tài liệu cha BRD-SDLC-STUDIO để CHK-S1-07 đọc phạm vi.
- Cột Pha của BRQ-COR-09, 14, 15, 49 và FR-CHG-01 thành một số; ghi chú pha chuyển vào phát biểu.
- Bảng API của SRS tổng quan thêm cột FR; NFR-14 có chỉ tiêu đo được; 38 BR thêm nhãn Phạm vi, KHI,
  THÌ mà không đổi nội dung quy tắc; 4 BR có công thức thêm khối ví dụ số; 2 ô Kiểm tra được điền.
- Hai từ mơ hồ: "một số liệu" (BR-S1-22) và "thời gian thực tế" (FR-S7-11) là đọc nhầm của máy kiểm
  (khớp chuỗi con); câu được viết lại để không chứa chuỗi đó.

Bản tiếng Anh (khoảng 586 KB văn bản) không dịch trên máy đám mây. Tác tử dịch của sản phẩm sẽ sinh
bản tiếng Anh trong buổi test trên máy Windows của chủ sản phẩm, cùng lúc thử kết nối thuê bao thật.
Sau bước đó, cổng 1 và 2 được chạy lại trên web và ghi vào mục 3.

## 2. Tiêu chí chấp nhận trên máy đám mây (30/11/2026)

Máy Linux, Node.js 24.22. Bộ unit test 150 tệp, 1.158 test đạt (1 bỏ qua). Bộ test giao diện
(Playwright, Chromium) 17 test đạt. Kết nối Claude trong test giao diện là bản giả có cùng giao tiếp.

| Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|
| 3. Tài liệu có CHK Chặn không đạt không trình ký được bằng thao tác nào trên web | `approveSubmission` trả ERR-GAT-02 khi lần nộp không ở kết quả `pass` (`packages/core/gate/sign.ts`); `submit.test.ts` "lần nộp có CHK Chặn không đạt ghi result: fail" (ghi review cũng trả ERR-GAT-02); vì lần nộp không đạt không có review, SCR-11 tắt nút Duyệt (`GateSign.test.tsx` "chưa có review: không duyệt được"); gọi thẳng API cũng bị máy chủ chặn bằng ERR-GAT-02 | Đạt |
| 4. Sửa tệp nguồn của tài liệu Đã ký không qua CR: tài liệu về Nháp, cổng về Đang soạn, hồ sơ ký hết hiệu lực | `sign.test.ts` "sửa tệp nguồn sau khi ký làm hồ sơ hết hiệu lực"; `state.test.ts` "hồ sơ ký có hiệu lực, hết hiệu lực khi nội dung đổi" | Đạt |
| 5. CR trên một BO liệt kê tác động 100,0 % theo BR-COR-24, 0 dòng thừa, mở lại đúng cổng | `sdlc eval` (bộ đề 0.1.0): tác động CR 8/8 dòng, 100,0 %, 0 dòng thừa. e2e `cr.spec.ts`: CR trên FR-COR-01 mở lại cổng 1 và 2, ký lại cả hai, CR "Đã đóng" | Đạt |
| 6. Xuất DOCX và HTML ở hai ngôn ngữ; ghi phiên bản, trạng thái, mã commit; bản chưa ký có nhãn "Bản nháp" trên mọi trang | `docx.test.ts`, `html.test.ts`, `exports.test.ts`; e2e `export.spec.ts` (HTML và DOCX) | Đạt |
| 8. Dừng tác tử đang chạy: kết quả "bị dừng", không còn tệp dở | e2e `run.spec.ts` (chạy "Tác tử đánh giá BRD", Dừng, chạy lại tới "Hoàn tất"); `run.test.ts` "dừng giữa chừng không để tệp dở"; `commit.test.ts` "lỗi giữa chừng không để lại tệp dở" | Đạt |
| 9. Hai bản ngôn ngữ lệch một mã làm CHK-COR-06 không đạt, nêu đúng mã | `cor-doc.test.ts` "CHK-COR-06: thiếu bản ngôn ngữ, lệch phiên bản, mã chỉ có ở một bản"; trên repo thật CHK-COR-06 nêu đúng 10 tài liệu thiếu bản tiếng Anh | Đạt |
| 10. Ví dụ số của BR-COR-21 đến 24 cho 95,1 %; 99,9 %; 0,81; 75,0 %; 91,6 % | `coverage.test.ts` (95,1 % và 99,9 %); `run.test.ts` (0,81); CHK-S2-05 trên repo thật tính lại khối ví dụ của BR-COR-21, 23, 24 (95,1; 75,0; 91,6) và đạt; `Evals.test.tsx` (91,6 %) | Đạt |

Truy vết: `sdlc check` trên repo SDLC-Studio cho 0 vi phạm; phủ BO tới BRQ 8/8, 100,0 %.

## 3. Kết quả trên máy chủ sản phẩm (Windows)

Máy Windows Server 2022 của chủ sản phẩm, Node.js 24.22, git hệ thống `core.autocrlf=true`, kết nối Claude bằng thuê bao. Làm trên bản sao của repo, không push. Lần 1 lộ 6 lỗi (sửa ở commit 3a94754), lần 2 lộ 1 lỗi (sửa ở commit 5355427); danh sách ở mục 7 của CR-013. Nhật ký trên máy: `C:\SDLC Studio\git\p1-windows-ketqua.md` và thư mục `p1-windows\logs`.

| Kiểm tra | Lệnh, cách làm | Kết quả |
|---|---|---|
| Build và unit test | `npm ci`, `npm run build`, `npx vitest run` | Lần 2: 150 tệp, 1.198 test đạt, 3 bỏ qua |
| Lint, giấy phép | `npm run lint`, `npm run licenses` | Đạt; 732 gói, 0 vi phạm giấy phép |
| Test giao diện | `npx playwright test` | Chromium 17/17, Edge 17/17. Firefox của Playwright không chạy trên Windows Server 2022 (giới hạn môi trường; CI Linux chạy Firefox) |
| Bản tiếng Anh | Tác tử dịch cho 20 tài liệu BRD, SRS | Lần 1: 29 lượt, khoảng 303 nghìn token ra. Lần 2: dịch lại mục cũ, 20/20 hoàn tất, 834 giây; mọi mục đồng bộ |
| `sdlc gate 1`, `sdlc gate 2` | CLI trên bản sao có bản tiếng Anh | Mọi CHK Chặn đạt, 0 vi phạm |
| Cổng 1 trên web | Nộp, review, xử lý cờ, ký | Đạt: review 96 giây, 4 cờ, Đã ký |
| Cổng 2 trên web | Nộp, review, xử lý cờ, ký | Lần 2: nộp đạt CHK, review lỗi SYS-01 (lỗi 58 của CR-013). Lần 3 sau bản sửa: review 532 giây, 81 cờ (39 CHK-S2-09, 41 CHK-S2-10, 1 CHK-COR-10); ký đủ Đơn vị nghiệp vụ và Trưởng nhóm BA; cổng 2 Đã ký, cổng 3 Đang soạn |
| `sdlc eval` | Bộ đề đi kèm | Đạt như trên máy đám mây (tác động CR 8/8, 100,0 %) |
| NFR-09, NFR-10 | `E2E_PERF=1` `perf.spec.ts` (Chromium, 20 lần mỗi trang); `node tools/dev/bench-trace.mjs` (5.000 mã, 10 lần) | Mở trang, P95 (ngưỡng 2 giây): tổng quan 301 ms, SRS-00 861 ms, DDD-00 1.826 ms (sát ngưỡng). Truy vết, P95: dựng lại 1,66 giây (ngưỡng 10), sau một lần lưu 0,77 giây (ngưỡng 2), cả lệnh `sdlc check` 7,51 giây (ngưỡng 30). Đạt |
| Xuất DOCX | Mở bản xuất trong Word | Đúng bố cục, có nhãn "Bản nháp" |
