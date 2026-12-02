---
sdlc: 1
id: TEST-TC-CHG
type: TEST
stage: 6
title: "Test case nhóm CHG: yêu cầu thay đổi"
language: vi
version: "0.1"
template: test-cases@1
---
# Test case nhóm CHG: yêu cầu thay đổi

Phạm vi: FR-CHG-01 đến FR-CHG-09 (SRS-00 mục 4.6), BR-COR-06, BR-COR-07, SCR-15, SCR-16. Dữ liệu: bộ `du-an-mau`. Điều kiện chung: BRD (cổng 1) và SRS (cổng 2) của DA-MAU ở Đã ký; chuỗi truy vết BO-01, `BRQ-01`, FR-S1-01, SCR-25 đã có.

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-CHG-001 | FR-CHG-01, SCR-16 | Người dùng B (Người soạn); chưa có CR nào trong dự án | Tiêu đề = Đổi chỉ số của BO-01, Mô tả thay đổi = Đổi chỉ số đo của BO-01 sang tỷ lệ phần trăm, Mã bị thay đổi = BO-01 | 1. Mở SCR-15, bấm "Tạo CR". 2. Nhập dữ liệu. 3. Bấm "Gửi duyệt". | CR được cấp mã `CR-01`, trạng thái Mới; tệp CR và danh sách tác động có trong .sdlc/cr | Thuận | Tự động | Bắt buộc |
| TC-CHG-002 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = CR không có mã, Mô tả thay đổi = Mô tả đủ dài để lưu, Mã bị thay đổi = (không chọn) | 1. Nhập dữ liệu. 2. Bấm "Gửi duyệt". | Báo "Cần chọn ít nhất một mã hợp lệ" (ERR-CHG-01); không tạo CR | Ngoại lệ | Tự động | Bắt buộc |
| TC-CHG-003 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = CR mã lạ, Mô tả thay đổi = Mô tả đủ dài để lưu, Mã bị thay đổi = `BRQ-99` | 1. Nhập mã `BRQ-99` không tồn tại. 2. Bấm "Gửi duyệt". | Báo ERR-CHG-01; không tạo CR | Ngoại lệ | Tự động | Bắt buộc |
| TC-CHG-004 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = (trống), Mô tả thay đổi = Mô tả đủ dài để lưu, Mã bị thay đổi = BO-01 | 1. Để trống tiêu đề. 2. Bấm "Gửi duyệt". | Không tạo CR; trường Tiêu đề báo bắt buộc | Giao diện | Tự động | Bắt buộc |
| TC-CHG-005 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = chuỗi 150 ký tự, Mô tả thay đổi = Mô tả đủ dài để lưu, Mã bị thay đổi = BO-01 | 1. Nhập dữ liệu. 2. Bấm "Gửi duyệt". | CR được tạo; tiêu đề lưu đủ 150 ký tự | Giao diện | Tự động | Nên có |
| TC-CHG-006 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = chuỗi 151 ký tự, Mô tả thay đổi = Mô tả đủ dài để lưu, Mã bị thay đổi = BO-01 | 1. Nhập dữ liệu. 2. Bấm "Gửi duyệt". | Không tạo CR; trường Tiêu đề báo lỗi 1 đến 150 ký tự hoặc ô nhập không nhận ký tự thứ 151 | Giao diện | Tự động | Nên có |
| TC-CHG-007 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = Mô tả ngắn, Mô tả thay đổi = Đổi BO-01, Mã bị thay đổi = BO-01 | 1. Nhập mô tả 9 ký tự. 2. Bấm "Gửi duyệt". | Không tạo CR; trường Mô tả thay đổi báo lỗi 10 đến 5.000 ký tự | Giao diện | Tự động | Nên có |
| TC-CHG-008 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = Mô tả 10 ký tự, Mô tả thay đổi = Đổi BO-01., Mã bị thay đổi = BO-01 | 1. Nhập mô tả 10 ký tự. 2. Bấm "Gửi duyệt". | CR được tạo | Giao diện | Tự động | Nên có |
| TC-CHG-009 | FR-CHG-01, SCR-16 | Người dùng B ở SCR-16 | Tiêu đề = Mô tả dài, Mô tả thay đổi = chuỗi 5.001 ký tự, Mã bị thay đổi = BO-01 | 1. Nhập dữ liệu. 2. Bấm "Gửi duyệt". | Không tạo CR; trường Mô tả thay đổi báo lỗi 10 đến 5.000 ký tự hoặc ô nhập không nhận ký tự thứ 5.001 | Giao diện | Tự động | Có thể có |
| TC-CHG-010 | FR-CHG-02, FR-CHG-03, SCR-16 | Chuỗi BO-01, `BRQ-01`, FR-S1-01, SCR-25 đã có; `BRQ-01` ở BRD (cổng 1), FR-S1-01 và SCR-25 ở SRS (cổng 2) | Mã bị thay đổi = `BRQ-01` | 1. Tạo CR với mã `BRQ-01`. 2. Xem danh sách tác động. | Danh sách có BO-01 (tầng trên), FR-S1-01 và SCR-25 (tầng dưới) kèm tài liệu, mục, cổng 1 và cổng 2; nhóm theo giai đoạn 1 và giai đoạn 2; mọi dòng có nguồn "hệ thống" | Thuận | Tự động | Bắt buộc |
| TC-CHG-011 | FR-CHG-02 | `BRQ-08` có trong BRD nhưng không có liên kết nào | Mã bị thay đổi = `BRQ-08` | 1. Tạo CR với mã `BRQ-08`. 2. Xem danh sách tác động. | Danh sách chỉ có BRD (tài liệu chứa `BRQ-08`) và cổng 1 | Ngoại lệ | Tự động | Nên có |
| TC-CHG-012 | FR-CHG-03, SCR-16 | `CR-01` ở Mới với danh sách tác động như TC-CHG-010 | Dòng thêm = SCR-26, Lý do thêm = SCR-26 dùng cùng chỉ số, Dòng bớt = SCR-25, Lý do bớt = Không đổi giao diện | 1. Thêm dòng SCR-26 kèm lý do. 2. Bớt dòng SCR-25 kèm lý do. 3. Lưu. | Dòng SCR-26 có nguồn "sửa tay" và lý do; dòng SCR-25 được ghi là bớt tay kèm lý do; danh sách do hệ thống lập ban đầu vẫn được lưu | Thuận | Tự động | Bắt buộc |
| TC-CHG-013 | FR-CHG-03, SCR-16 | `CR-01` ở Mới | Dòng thêm = SCR-26, Lý do thêm = (trống) | 1. Thêm dòng không nhập lý do. 2. Lưu. | Báo "Cần nhập lý do" (ERR-CHG-02); không lưu dòng | Ngoại lệ | Tự động | Bắt buộc |
| TC-CHG-014 | FR-CHG-03, SCR-16 | `CR-01` ở Mới | Dòng thêm = SCR-26, Lý do thêm = Thiế | 1. Thêm dòng với lý do 4 ký tự. 2. Lưu. | Không lưu dòng; báo ERR-CHG-02 hoặc lỗi độ dài 5 đến 500 ký tự | Giao diện | Tự động | Nên có |
| TC-CHG-015 | FR-CHG-03, SCR-16 | `CR-01` ở Mới | Dòng thêm = SCR-26, Lý do thêm = Thiếu | 1. Thêm dòng với lý do 5 ký tự. 2. Lưu. | Dòng được lưu với lý do "Thiếu" | Giao diện | Tự động | Nên có |
| TC-CHG-016 | FR-CHG-03, SCR-16 | `CR-01` ở Mới | Dòng thêm = SCR-26, Lý do thêm = chuỗi 500 ký tự | 1. Thêm dòng. 2. Lưu. | Dòng được lưu, lý do đủ 500 ký tự | Giao diện | Tự động | Có thể có |
| TC-CHG-017 | FR-CHG-03, SCR-16 | `CR-01` ở Mới | Dòng thêm = SCR-26, Lý do thêm = chuỗi 501 ký tự | 1. Thêm dòng. 2. Lưu. | Không lưu dòng; báo lỗi 5 đến 500 ký tự hoặc ô nhập không nhận ký tự thứ 501 | Giao diện | Tự động | Có thể có |
| TC-CHG-018 | FR-CHG-04, FR-CHG-05, BR-COR-06, BR-COR-07, SCR-16 | `CR-01` ở Mới trên `BRQ-01`; người dùng C giữ vai trò ký Chủ sản phẩm của cổng 1 | Người duyệt = nd-c | 1. Người dùng C mở SCR-16 của `CR-01`, bấm "Duyệt". 2. Mở SCR-04. 3. Người dùng B sửa `BRQ-01` trên SCR-07, lưu. | `CR-01` sang Đã duyệt; BRD và SRS sang Cần cập nhật (không về Nháp); cổng 1 và cổng 2 sang Mở lại; bước 3 lưu được, không báo ERR-DOC-03; `CR-01` sang Đang thực hiện | Thuận | Tự động | Bắt buộc |
| TC-CHG-019 | FR-CHG-04, SCR-16 | `CR-02` ở Mới | Lý do từ chối = (trống) | 1. Người dùng C bấm "Từ chối" không nhập lý do. | Báo "Cần nhập lý do từ chối" (ERR-CHG-03); `CR-02` giữ Mới | Ngoại lệ | Tự động | Bắt buộc |
| TC-CHG-020 | FR-CHG-04, SCR-16 | `CR-02` ở Mới | Lý do từ chối = Không cần | 1. Nhập lý do 9 ký tự. 2. Bấm "Từ chối". | Không lưu; trường Lý do từ chối báo lỗi 10 đến 2.000 ký tự | Giao diện | Tự động | Nên có |
| TC-CHG-021 | FR-CHG-04, SCR-16 | `CR-02` ở Mới | Lý do từ chối = Không cần. | 1. Nhập lý do 10 ký tự. 2. Bấm "Từ chối". | `CR-02` sang Từ chối, lưu lý do; tài liệu và cổng không đổi trạng thái | Thuận | Tự động | Bắt buộc |
| TC-CHG-022 | FR-CHG-04, SCR-16 | `CR-03` ở Mới trên `BRQ-01`; người dùng B (Người soạn, không phải Người ký) | Người dùng = nd-b | 1. Mở SCR-16 của `CR-03`. 2. Bấm "Duyệt". | Không có nút "Duyệt", "Từ chối"; gọi trực tiếp bị từ chối với ERR-PRJ-05; `CR-03` giữ Mới | Ngoại lệ | Tự động | Bắt buộc |
| TC-CHG-023 | FR-CHG-06, BR-COR-07, SCR-06 | Cổng 1 ở Mở lại do `CR-01`; SRS giai đoạn 2 có nội dung đang soạn | Cổng = 2, Mã CR = `CR-01` | 1. Bấm "Nộp vào cổng" của cổng 2. 2. Mở SRS trên SCR-07. | Báo "Có cổng phía trước đang mở lại" kèm số cổng 1 và mã `CR-01` (ERR-GAT-06); không tạo lần nộp; nội dung SRS đang soạn giữ nguyên | Thuận | Tự động | Bắt buộc |
| TC-CHG-024 | BR-COR-07, FR-CHG-06 | Cổng 1 ở Mở lại do `CR-01`, sau đó BRD được nộp và ký lại, cổng 1 về Đã ký | Cổng = 2 | 1. Bấm "Nộp vào cổng" của cổng 2. | Lần nộp được tạo; không báo ERR-GAT-06 | Ngoại lệ | Tự động | Bắt buộc |
| TC-CHG-025 | FR-CHG-07, FR-DOC-07 | BRD ở Cần cập nhật do `CR-01`; đã nộp và đủ chữ ký | Mã CR = `CR-01` | 1. Ký lại BRD. 2. Mở bảng ghi nhận thay đổi. | Dòng mới của bảng ghi mã `CR-01` | Thuận | Tự động | Bắt buộc |
| TC-CHG-026 | FR-CHG-08 | `CR-01` mở lại cổng 1 và cổng 2; cổng 1 đã về Đã ký, cổng 2 còn Mở lại | Mã CR = `CR-01` | 1. Xem trạng thái `CR-01`. 2. Ký lại SRS để cổng 2 về Đã ký. 3. Xem trạng thái `CR-01`. | Bước 1: `CR-01` ở Đang thực hiện. Bước 3: `CR-01` ở Đã đóng | Thuận | Tự động | Bắt buộc |
| TC-CHG-027 | FR-CHG-09, SCR-15 | Dự án có CR ở 5 trạng thái theo bộ dữ liệu: Mới 2, Đã duyệt 1, Đang thực hiện 1, Đã đóng 3, Từ chối 1 | Bộ lọc = Đã đóng | 1. Mở SCR-15. 2. Lọc theo Đã đóng. | Không lọc: 8 dòng. Lọc Đã đóng: đúng 3 dòng, mọi dòng ở Đã đóng | Thuận | Tự động | Bắt buộc |
| TC-CHG-028 | FR-CHG-09, SCR-15 | Dự án DA-MOI chưa có CR; người dùng D (Người xem) | Người dùng = nd-d | 1. Mở SCR-15, quan sát lúc tải. 2. Tìm nút "Tạo CR". 3. Dừng máy chủ, tải lại. | Bước 1: trạng thái đang tải rồi trạng thái rỗng. Bước 2: không có nút "Tạo CR". Bước 3: "Không tải được dữ liệu" (ERR-PRJ-06) | Giao diện | Tự động | Có thể có |
| TC-CHG-029 | FR-CHG-03, SCR-16 | `CR-01` ở Mới; người dùng C (Người ký) | Người dùng = nd-c, Dòng thêm = SCR-27, Lý do thêm = Liên quan nguồn | 1. Người dùng C thêm dòng tác động kèm lý do. 2. Lưu. | Dòng được lưu (Người ký có quyền sửa danh sách tác động) | Giao diện | Tự động | Nên có |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |
