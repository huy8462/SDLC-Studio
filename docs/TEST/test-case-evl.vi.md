---
sdlc: 1
id: TEST-TC-EVL
type: TEST
stage: 6
title: "Test case nhóm EVL: bộ đề đánh giá"
language: vi
version: "0.1"
template: test-cases@1
---
# Test case nhóm EVL: bộ đề đánh giá

Phạm vi: FR-EVL-01 đến FR-EVL-04 (SRS-00 mục 4.8), BR-COR-24 và ví dụ số của nó, API-05, SCR-23. Dữ liệu: bộ `vi-du-so`, bộ `ket-noi-claude`; bộ đề mẫu nằm ở thư mục bộ đề của bản cài đặt.

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-EVL-001 | FR-EVL-01 | Bộ đề đánh giá của bản cài đặt | Thư mục bộ đề = thư mục mặc định | 1. Liệt kê các dự án mẫu trong bộ đề. 2. Mở từng dự án mẫu. | Mỗi dự án mẫu có đầu vào, đáp án và danh sách lỗi cài sẵn; danh sách lỗi có đủ 4 loại: mã mồ côi, mã trùng, tham chiếu tới mã không tồn tại, yêu cầu thiếu test case | Thuận | Thủ công | Bắt buộc |
| TC-EVL-002 | FR-EVL-02, API-05, SCR-23 | Kết nối Claude đã cấu hình; bộ đề có 2 dự án mẫu | Lệnh = sdlc eval, Đường dẫn bộ đề = thư mục mặc định | 1. Chạy lệnh không truyền giai đoạn. 2. Đọc kết quả và mã thoát. | Có kết quả cho mọi giai đoạn của mọi dự án mẫu: tỷ lệ lỗi cài sẵn được phát hiện, tỷ lệ theo BR-COR-24, số dòng thừa; mã thoát 0 | API | Tự động | Bắt buộc |
| TC-EVL-003 | BR-COR-24, FR-EVL-02, API-05 | Đề có CR với đáp án 12 dòng tác động; hệ thống liệt kê 13 dòng, 11 dòng trùng đáp án (bộ dữ liệu vi-du-so) | E = 11, F = 12 | 1. Chạy sdlc eval cho đề đó. 2. Đọc tỷ lệ tác động của CR và số dòng thừa. | Tỷ lệ hiển thị 91,6 %; số dòng thừa là 2 | Ví dụ số | Tự động | Bắt buộc |
| TC-EVL-004 | BR-COR-24, FR-EVL-02 | Đề có CR với đáp án 12 dòng; hệ thống liệt kê đúng 12 dòng của đáp án | E = 12, F = 12 | 1. Chạy sdlc eval. | Tỷ lệ 100,0 %; số dòng thừa 0 | Thuận | Tự động | Bắt buộc |
| TC-EVL-005 | BR-COR-24, FR-EVL-02, FR-CHG-03 | Đề có CR với đáp án 12 dòng; hệ thống lập 10 dòng trùng đáp án; sau đó người dùng thêm tay 2 dòng còn thiếu | E = 10, F = 12 | 1. Chạy sdlc eval. | Tỷ lệ 83,3 % (tính trên danh sách trước khi sửa tay, cắt bỏ 83,33); 2 dòng thêm tay không được tính | Ngoại lệ | Tự động | Bắt buộc |
| TC-EVL-006 | FR-EVL-02, API-05 | Kết nối Claude đã cấu hình | Lệnh = sdlc eval, Giai đoạn = 1 | 1. Chạy lệnh chỉ cho giai đoạn 1. | Chỉ có kết quả của giai đoạn 1; mã thoát 0 | API | Tự động | Nên có |
| TC-EVL-007 | FR-EVL-02, API-05 | Bản cài đặt chưa cấu hình kết nối Claude | Lệnh = sdlc eval | 1. Chạy lệnh. | Báo "Chưa cấu hình kết nối Claude" (ERR-AIC-01) cho phần cần tác tử; mã thoát 2 | API | Tự động | Bắt buộc |
| TC-EVL-008 | FR-EVL-02, API-05 | Kết nối Claude chưa cấu hình; bộ đề chỉ chọn phần lỗi truy vết | Lệnh = sdlc eval, Phần chạy = lỗi truy vết | 1. Chạy lệnh cho phần lỗi truy vết. | Phần lỗi truy vết chạy xong không cần kết nối Claude; có tỷ lệ lỗi cài sẵn được phát hiện; mã thoát 0 | API | Tự động | Nên có |
| TC-EVL-009 | FR-EVL-03, SCR-23 | Đã chạy bộ đề 2 lần: lần 1 với skill bản 1.0 và claude-sonnet-5-5, lần 2 với skill bản 1.1 và claude-haiku-5-5 | Số lần chạy = 2 | 1. Mở SCR-23. 2. Chọn so sánh hai lần chạy. | Mỗi lần chạy hiện phiên bản skill và mô hình; bảng so sánh hiện tỷ lệ của từng giai đoạn ở hai lần chạy cạnh nhau | Thuận | Tự động | Bắt buộc |
| TC-EVL-010 | FR-EVL-03, SCR-23 | Chưa có lần chạy bộ đề nào; sau đó máy chủ bị dừng | Số lần chạy = 0 | 1. Mở SCR-23, quan sát lúc tải. 2. Dừng máy chủ, tải lại. | Bước 1: trạng thái đang tải rồi trạng thái rỗng. Bước 2: "Không tải được dữ liệu" (ERR-PRJ-06) | Giao diện | Tự động | Có thể có |
| TC-EVL-011 | FR-EVL-04 | Bộ đề đánh giá của bản cài đặt | Thư mục bộ đề = thư mục mặc định | 1. Chạy công cụ quét bí mật và quét dữ liệu cá nhân trên thư mục bộ đề. | 0 phát hiện; mọi thư điện tử thuộc tên miền dành cho ví dụ; không có số định danh cá nhân, số điện thoại, số thẻ hợp lệ | Thuận | Tự động | Bắt buộc |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |
