---
sdlc: 1
id: TEST-TC-DOC
type: TEST
stage: 6
title: "Test case nhóm DOC: tài liệu và hệ mã"
language: vi
version: "0.1"
template: test-cases@1
---
# Test case nhóm DOC: tài liệu và hệ mã

Phạm vi: FR-DOC-01 đến FR-DOC-09 (SRS-00 mục 4.2), BR-COR-05, API-02 (mã lỗi ERR-DOC-02), SCR-07, SCR-08. Dữ liệu chung: bộ `du-an-mau`; người dùng B là Người soạn, người dùng D là Người xem.

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-DOC-001 | FR-DOC-01, API-02 | DA-MAU có giai đoạn 1 mở; kết nối Claude đã cấu hình | Dự án = DA-MAU, Ngôn ngữ gốc = Tiếng Việt | 1. Chạy tác tử soạn BRD trên SCR-06. 2. Chờ lần chạy hoàn thành. 3. Liệt kê tệp mới trong repo. | Tệp nguồn của BRD nằm trong docs/BRD; bản tiếng Việt và bản tiếng Anh cùng thư mục, phân biệt bằng hậu tố .vi và .en; không có tệp tài liệu ngoài docs/BRD | Thuận | Tự động | Bắt buộc |
| TC-DOC-002 | FR-DOC-02, SCR-07 | BRD của DA-MAU phiên bản 0.1, trạng thái Nháp, có 1 sơ đồ quy trình | Tài liệu = BRD của DA-MAU | 1. Mở SCR-07 của BRD. | Hiển thị mục lục; nội dung theo mục, mỗi mục có mã định danh (BO-xx, BRQ-xx); sơ đồ vẽ thành hình; phiên bản 0.1; trạng thái Nháp; ngôn ngữ Tiếng Việt | Thuận | Tự động | Bắt buộc |
| TC-DOC-003 | FR-DOC-03, SCR-07, API-02 | Người dùng B mở SCR-07 của BRD ở Nháp | Mục = `BRQ-01`, Nội dung mục = Hệ thống ghi nhật ký cho mỗi lần nộp | 1. Bấm sửa mục `BRQ-01`. 2. Nhập nội dung. 3. Lưu. 4. Xem lịch sử git của repo. | Mục hiển thị nội dung mới; repo có đúng 1 commit mới, tác giả "Người dùng mẫu B", thời điểm commit trùng thời điểm lưu (sai số dưới 1 phút) | Thuận | Tự động | Bắt buộc |
| TC-DOC-004 | FR-DOC-03, API-02, SCR-07 | Người dùng B mở mục `BRQ-01` để sửa; sau đó tệp nguồn của BRD được đổi bằng một commit khác (tab thứ hai) | Nội dung mục = Nội dung sửa ở tab thứ nhất | 1. Ở tab thứ hai, sửa và lưu `BRQ-01`. 2. Ở tab thứ nhất, nhập nội dung và lưu. | Tab thứ nhất báo "Tài liệu đã thay đổi từ lúc bạn mở" (ERR-DOC-02); nội dung đang sửa vẫn còn trên màn hình; không có commit mới từ tab thứ nhất | API | Tự động | Bắt buộc |
| TC-DOC-005 | FR-DOC-04 | BRD ở Nháp; cổng 1 Đang soạn | Trạng thái đích = Đã ký | 1. Gửi yêu cầu chuyển BRD từ Nháp sang Đã ký (không qua nộp và ký). | Bị từ chối với "Không chuyển được trạng thái tài liệu" (ERR-DOC-01); BRD giữ Nháp | Ngoại lệ | Tự động | Bắt buộc |
| TC-DOC-006 | FR-DOC-04, FR-GAT-04, FR-GAT-06 | BRD ở Nháp; mọi CHK Chặn của cổng 1 đạt với dữ liệu mẫu | Tài liệu = BRD của DA-MAU | 1. Nộp BRD vào cổng 1. 2. Chờ tác tử review xong. | BRD chuyển Nháp sang Chờ ký; cổng 1 sang Chờ ký | Thuận | Tự động | Bắt buộc |
| TC-DOC-007 | FR-DOC-05, SCR-07 | SRS mẫu có `FR-MAU-01` đến `FR-MAU-05`; `FR-MAU-06` đã bỏ, ghi "Không áp dụng" | Mục mới = Yêu cầu chức năng mới của nhóm MAU | 1. Thêm một FR mới trong nhóm MAU trên SCR-07. 2. Lưu. | Mục mới nhận mã `FR-MAU-07` | Thuận | Tự động | Bắt buộc |
| TC-DOC-008 | FR-DOC-06, BR-COR-05, SCR-07 | SRS mẫu ở Nháp có `FR-MAU-05` | Mục = `FR-MAU-05`, Lý do không áp dụng = Gộp vào `FR-MAU-04` | 1. Chọn bỏ `FR-MAU-05`. 2. Nhập lý do. 3. Lưu. | `FR-MAU-05` vẫn có trong tài liệu với ghi chú "Không áp dụng" và lý do "Gộp vào `FR-MAU-04`"; mã `FR-MAU-05` vẫn có trong chỉ mục mã với trạng thái không áp dụng | Thuận | Tự động | Bắt buộc |
| TC-DOC-009 | BR-COR-05, FR-DOC-05 | Đã chạy TC-DOC-008; `FR-MAU-05` ở "Không áp dụng"; số lớn nhất từng cấp là 05 | Mục mới = Yêu cầu bổ sung | 1. Thêm một FR mới trong nhóm MAU. 2. Lưu. | Mục mới nhận mã `FR-MAU-06`; không mục nào nhận lại mã `FR-MAU-05` | Ngoại lệ | Tự động | Bắt buộc |
| TC-DOC-010 | FR-DOC-06, SCR-07 | SRS mẫu ở Nháp có `FR-MAU-04` | Mục = `FR-MAU-04`, Lý do không áp dụng = (trống) | 1. Chọn bỏ `FR-MAU-04`. 2. Để trống lý do. 3. Lưu. | Báo "Cần nhập lý do không áp dụng" (ERR-DOC-04); không lưu; `FR-MAU-04` giữ nguyên | Giao diện | Tự động | Bắt buộc |
| TC-DOC-011 | FR-DOC-06, SCR-07 | SRS mẫu ở Nháp có `FR-MAU-04` | Mục = `FR-MAU-04`, Lý do không áp dụng = Gộp. | 1. Chọn bỏ `FR-MAU-04`. 2. Nhập lý do 4 ký tự. 3. Lưu. | Không lưu; trường Lý do báo lỗi 5 đến 500 ký tự | Giao diện | Tự động | Nên có |
| TC-DOC-012 | FR-DOC-06, SCR-07 | SRS mẫu ở Nháp có `FR-MAU-04` | Mục = `FR-MAU-04`, Lý do không áp dụng = Gộp 4 | 1. Chọn bỏ `FR-MAU-04`. 2. Nhập lý do 5 ký tự. 3. Lưu. | Lưu được; `FR-MAU-04` ghi "Không áp dụng" với lý do "Gộp 4" | Giao diện | Tự động | Nên có |
| TC-DOC-013 | FR-DOC-06, SCR-07 | SRS mẫu ở Nháp có `FR-MAU-03` | Mục = `FR-MAU-03`, Lý do không áp dụng = chuỗi 500 ký tự | 1. Chọn bỏ `FR-MAU-03`. 2. Nhập lý do. 3. Lưu. | Lưu được; lý do lưu đủ 500 ký tự | Giao diện | Tự động | Nên có |
| TC-DOC-014 | FR-DOC-06, SCR-07 | SRS mẫu ở Nháp có `FR-MAU-03` | Mục = `FR-MAU-03`, Lý do không áp dụng = chuỗi 501 ký tự | 1. Chọn bỏ `FR-MAU-03`. 2. Nhập lý do. 3. Lưu. | Không lưu; trường Lý do báo lỗi 5 đến 500 ký tự hoặc ô nhập không nhận ký tự thứ 501 | Giao diện | Tự động | Nên có |
| TC-DOC-015 | FR-DOC-03, SCR-07, BR-COR-06 | BRD ở Đã ký; không có CR Đã duyệt trỏ tới BRD | Mục = `BRQ-01`, Nội dung mục = Sửa khi chưa có CR | 1. Sửa `BRQ-01` và lưu. 2. Khi hệ thống hỏi xác nhận, chọn vẫn lưu. | Bước 1: báo "Tài liệu đã ký; cần có yêu cầu thay đổi được duyệt" (ERR-DOC-03) và hỏi xác nhận. Bước 2: có 1 commit mới; BRD về Nháp; cổng 1 về Đang soạn; hồ sơ ký của cổng 1 được đánh dấu hết hiệu lực trên SCR-12 | Ngoại lệ | Tự động | Bắt buộc |
| TC-DOC-016 | FR-DOC-07, BR-S2-06 | BRD ở Nháp phiên bản 0.1, bảng ghi nhận thay đổi có 1 dòng | Tài liệu = BRD của DA-MAU | 1. Nộp BRD vào cổng 1. 2. Xem lịch sử git và bảng ghi nhận thay đổi. | Phiên bản thành 0.2; bảng có thêm đúng 1 dòng với cột "Phiên bản mới" là 0.2; dòng này nằm trong 1 commit tạo trước kết quả CHK của lần nộp | Thuận | Tự động | Bắt buộc |
| TC-DOC-017 | FR-DOC-07 | Đã chạy TC-DOC-016; người ký trả lại BRD kèm lý do | Tài liệu = BRD của DA-MAU | 1. Sửa một mục. 2. Nộp lại vào cổng 1. | Phiên bản vẫn 0.2; bảng ghi nhận thay đổi không có thêm dòng | Ngoại lệ | Tự động | Bắt buộc |
| TC-DOC-018 | FR-DOC-07, FR-CHG-07 | BRD ở Cần cập nhật do `CR-01` Đã duyệt | Mã CR = `CR-01` | 1. Sửa BRD theo `CR-01`. 2. Nộp vào cổng 1. | Dòng mới của bảng ghi nhận thay đổi ghi mã `CR-01` | Thuận | Tự động | Bắt buộc |
| TC-DOC-019 | FR-DOC-08, SCR-08 | BRD có phiên bản 0.1 và 0.2; bản 0.2 thêm mục `BRQ-05`, bỏ mục `BRQ-04` (Không áp dụng), sửa nội dung `BRQ-02` | Tài liệu = BRD, Phiên bản cũ = 0.1, Phiên bản mới = 0.2 | 1. Mở SCR-08. 2. Chọn dữ liệu. 3. Bấm so sánh. | `BRQ-05` ở nhóm mục thêm; `BRQ-04` ở nhóm mục bỏ; `BRQ-02` ở nhóm mục sửa kèm nội dung cũ và mới; các mục khác không xuất hiện | Thuận | Tự động | Nên có |
| TC-DOC-020 | FR-DOC-08, SCR-08 | BRD có phiên bản 0.1 và 0.2 | Tài liệu = BRD, Phiên bản cũ = 0.2, Phiên bản mới = 0.2 | 1. Mở SCR-08. 2. Chọn cùng phiên bản ở hai ô. 3. Bấm so sánh. | Không so sánh; trường Phiên bản cũ báo phải khác phiên bản mới | Giao diện | Tự động | Nên có |
| TC-DOC-021 | FR-DOC-08, SCR-08, SCR-07 | Đang xem BRD bản đang soạn trên SCR-07, phiên bản đã ghi nhận gần nhất là 0.2 | Tài liệu = BRD của DA-MAU | 1. Từ SCR-07 mở SCR-08. 2. Đọc giá trị mặc định. 3. Mở danh sách Tài liệu. | Tài liệu = BRD; Phiên bản mới = bản đang soạn; Phiên bản cũ = 0.2; danh sách Tài liệu chỉ có tài liệu của DA-MAU | Giao diện | Tự động | Nên có |
| TC-DOC-022 | FR-DOC-09, SCR-07 | BRD có 1 đoạn đã xác nhận, 1 đoạn ghi "(đề xuất)", 1 đoạn ghi "(chờ xác nhận, `Open item 1`)"; điểm mở 1 và 2 có trong BRD | Tài liệu = BRD của DA-MAU | 1. Mở SCR-07 của BRD. 2. Mở danh sách điểm mở của tài liệu. | Ba đoạn được hiển thị với ba trạng thái khác nhau; danh sách điểm mở có đúng điểm 1 và điểm 2 | Thuận | Tự động | Bắt buộc |
| TC-DOC-023 | FR-DOC-02, FR-DOC-03, SCR-07 | Người dùng D (Người xem) mở BRD; sau đó máy chủ SDLC Studio bị dừng | Người dùng = nd-d | 1. Mở SCR-07, quan sát lúc tải. 2. Tìm nút sửa mục. 3. Dừng máy chủ, tải lại. | Bước 1: trạng thái đang tải rồi nội dung. Bước 2: không có nút sửa. Bước 3: "Không tải được dữ liệu" (ERR-PRJ-06) kèm nút "Thử lại" | Giao diện | Tự động | Nên có |
| TC-DOC-024 | FR-DOC-08, SCR-08 | Máy chủ SDLC Studio bị dừng sau khi mở SCR-08 | Tài liệu = BRD, Phiên bản cũ = 0.1, Phiên bản mới = 0.2 | 1. Chọn dữ liệu. 2. Dừng máy chủ. 3. Bấm so sánh. | "Không tải được dữ liệu" (ERR-PRJ-06) kèm nút "Thử lại"; lựa chọn tài liệu và phiên bản vẫn giữ | Giao diện | Tự động | Có thể có |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |
