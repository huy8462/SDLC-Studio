---
sdlc: 1
id: TEST-TC-TRC
type: TEST
stage: 6
title: "Test case nhóm TRC: truy vết"
language: vi
version: "0.1"
template: test-cases@1
---
# Test case nhóm TRC: truy vết

Phạm vi: FR-TRC-01 đến FR-TRC-08 (SRS-00 mục 4.3), BR-COR-21 và ví dụ số của nó, API-03, SCR-13, SCR-14. Dữ liệu: bộ `du-an-mau`, bộ `vi-du-so`. Dự án mẫu có lỗi cài sẵn được dựng bằng git trên repo-da-mau trước mỗi TC.

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-TRC-001 | FR-TRC-01, FR-TRC-07, SCR-14 | BRD của DA-MAU khai báo `BRQ-01` ở mục 7; SRS khai báo FR-S1-01 ghi BRQ nguồn `BRQ-01` | Mã tra cứu = `BRQ-01` | 1. Chạy kiểm tra truy vết. 2. Mở SCR-14, nhập `BRQ-01`. | `BRQ-01` hiện nơi khai báo là BRD mục 7; tầng dưới có FR-S1-01 kèm tài liệu SRS và mục chứa nó; tầng trên có BO mà `BRQ-01` ghi | Thuận | Tự động | Bắt buộc |
| TC-TRC-002 | FR-TRC-02, FR-TRC-03, API-03 | Repo-da-mau có cài sẵn: 1 mã sai định dạng (`FR-S1-1`), 1 mã khai báo hai lần (`BRQ-02`), 1 tham chiếu tới `BRQ-99` không tồn tại, 1 `BRQ-07` không có FR nào | Lệnh = sdlc check, Đường dẫn repo = <thư mục kiểm thử>/repo-da-mau | 1. Chạy lệnh. 2. Đọc bảng vi phạm và mã thoát. | Có đúng 4 vi phạm: mã sai định dạng `FR-S1-1`, mã trùng `BRQ-02`, tham chiếu tới mã không tồn tại `BRQ-99`, mã mồ côi `BRQ-07`; mỗi dòng ghi loại, mã, tài liệu, mục và số dòng trong tệp nguồn; mã thoát 1 | API | Tự động | Bắt buộc |
| TC-TRC-003 | FR-TRC-04, API-03, SCR-07 | Repo-da-mau như TC-TRC-002, cùng một commit | Lệnh = sdlc check | 1. Chạy kiểm tra trên web (SCR-07). 2. Chạy lệnh trên dòng lệnh. 3. So hai danh sách. | Hai danh sách có cùng 4 vi phạm, cùng loại, mã, tài liệu, vị trí | Thuận | Tự động | Bắt buộc |
| TC-TRC-004 | FR-TRC-04, API-03 | Repo-da-mau sạch, không có vi phạm | Lệnh = sdlc check | 1. Mở dòng lệnh tại thư mục repo-da-mau. 2. Chạy lệnh không truyền đường dẫn. | Kiểm tra chạy trên thư mục hiện tại; bảng vi phạm rỗng; có tỷ lệ phủ từng cặp tầng ở dạng bảng và dạng có cấu trúc cho máy đọc; mã thoát 0 | API | Tự động | Bắt buộc |
| TC-TRC-005 | FR-TRC-04, API-03 | Tệp docs/SRS/vi-du.vi.md có phần đầu sai cấu trúc, không đọc được | Lệnh = sdlc check, Đường dẫn repo = <thư mục kiểm thử>/repo-da-mau | 1. Chạy lệnh. | Báo "Không đọc được tệp nguồn" kèm tên tệp docs/SRS/vi-du.vi.md (ERR-TRC-01); kiểm tra dừng; mã thoát 2 | API | Tự động | Bắt buộc |
| TC-TRC-006 | FR-TRC-04, API-03 | Máy chủ web SDLC Studio đã dừng; máy kiểm thử ngắt mạng | Lệnh = sdlc check, Đường dẫn repo = <thư mục kiểm thử>/repo-da-mau | 1. Chạy lệnh. | Lệnh chạy xong, cho cùng danh sách vi phạm như TC-TRC-002; không có lần gọi mô hình AI nào trong nhật ký gọi mô hình | API | Tự động | Bắt buộc |
| TC-TRC-007 | FR-TRC-05, SCR-07 | Người dùng B mở SRS mẫu ở Nháp | Mục = `FR-MAU-02`, Nội dung mục = Tham chiếu tới `BRQ-99` | 1. Sửa `FR-MAU-02` thêm tham chiếu `BRQ-99`. 2. Lưu. | Sau khi lưu, SCR-07 hiển thị số vi phạm theo loại, trong đó "tham chiếu tới mã không tồn tại" tăng thêm 1 | Thuận | Tự động | Bắt buộc |
| TC-TRC-008 | FR-TRC-06, SCR-13 | DA-MAU có BO, BRQ, FR, BR, SCR, API, TC; `BRQ-07` không có FR | Bộ lọc = Thiếu liên kết, Giai đoạn = 1 | 1. Mở SCR-13. 2. Xem các cột tầng. 3. Áp bộ lọc. | Có các tầng BO, BRQ, FR và NFR, BR, SCR, API, TC, DEF, REL, UG; sau khi lọc chỉ còn các dòng thiếu liên kết của giai đoạn 1, có `BRQ-07` | Thuận | Tự động | Bắt buộc |
| TC-TRC-009 | FR-TRC-06, SCR-13 | Như TC-TRC-008 | Bộ lọc mã = `BRQ-01` | 1. Mở SCR-13. 2. Lọc theo mã `BRQ-01`. | Chỉ còn chuỗi truy vết chứa `BRQ-01` (BO, `BRQ-01`, FR-S1-01 và mã ở tầng dưới của FR-S1-01) | Thuận | Tự động | Nên có |
| TC-TRC-010 | FR-TRC-08, SCR-13 | SCR-13 đang lọc theo giai đoạn 1 | Định dạng = XLSX và HTML | 1. Bấm xuất XLSX. 2. Bấm xuất HTML. 3. Mở hai tệp. | Hai tệp có cùng các dòng và cột đang hiển thị trên SCR-13 sau khi lọc; không có dòng của giai đoạn khác | Thuận | Tự động | Bắt buộc |
| TC-TRC-011 | FR-TRC-06, SCR-13 | Dự án DA-RONG vừa tạo, chưa có mã nào; sau đó máy chủ bị dừng | Dự án = DA-RONG | 1. Mở SCR-13, quan sát lúc tải. 2. Dừng máy chủ, tải lại. | Bước 1: trạng thái đang tải rồi trạng thái rỗng (bảng không có dòng). Bước 2: "Không tải được dữ liệu" (ERR-PRJ-06) kèm nút "Thử lại" | Giao diện | Tự động | Nên có |
| TC-TRC-012 | FR-TRC-07, SCR-14 | Người dùng D (Người xem); người dùng B (Người soạn) | Mã tra cứu = FR-S1-01 | 1. Đăng nhập D, tra cứu FR-S1-01. 2. Đăng nhập B, tra cứu FR-S1-01. | Bước 1: hiện mã tầng trên và tầng dưới, không có nút "Tạo CR". Bước 2: có nút "Tạo CR" | Giao diện | Tự động | Nên có |
| TC-TRC-013 | BR-COR-21, FR-TRC-02, FR-PRJ-05 | Dự án mẫu có 4 BRQ còn hiệu lực, 3 BRQ có ít nhất một FR | A = 3, B = 4 | 1. Chạy sdlc check. 2. Đọc tỷ lệ phủ cặp BRQ tới FR. 3. Mở SCR-04. | Tỷ lệ phủ BRQ tới FR là 75,0 % ở dòng lệnh và trên SCR-04 | Thuận | Tự động | Bắt buộc |
| TC-TRC-014 | BR-COR-21, FR-TRC-02 | Dự án mẫu có 41 BRQ còn hiệu lực, 39 BRQ có FR (bộ dữ liệu vi-du-so) | A = 39, B = 41 | 1. Chạy sdlc check. 2. Đọc tỷ lệ phủ cặp BRQ tới FR. | Tỷ lệ phủ hiển thị 95,1 % | Ví dụ số | Tự động | Bắt buộc |
| TC-TRC-015 | BR-COR-21, FR-TRC-02 | Dự án mẫu không có BRQ còn hiệu lực ở phạm vi đang xét | A = 0, B = 0 | 1. Chạy sdlc check. 2. Mở SCR-04. | Tỷ lệ phủ cặp BRQ tới FR hiển thị "Không áp dụng", không hiển thị 0,0 % và không báo lỗi chia cho 0 | Biên | Tự động | Bắt buộc |
| TC-TRC-016 | BR-COR-21, FR-TRC-02 | Dự án mẫu có đúng 1 BRQ còn hiệu lực và BRQ đó có FR | A = 1, B = 1 | 1. Chạy sdlc check. 2. Mở SCR-04. | Tỷ lệ phủ cặp BRQ tới FR hiển thị 100,0 %, không hiển thị "Không áp dụng" | Biên | Tự động | Bắt buộc |
| TC-TRC-017 | BR-COR-21, FR-TRC-02 | Dự án mẫu có 2.000 BRQ còn hiệu lực, 1.999 BRQ có FR | A = 1999, B = 2000 | 1. Chạy sdlc check. | Tỷ lệ phủ hiển thị 99,9 %, không hiển thị 100,0 % (cắt bỏ, không làm tròn lên) | Biên | Tự động | Bắt buộc |
| TC-TRC-018 | BR-COR-21, FR-TRC-02 | Dự án mẫu có 5 BRQ, trong đó `BRQ-05` ghi "Không áp dụng"; 4 BRQ còn lại đều có FR | A = 4, B = 4 | 1. Chạy sdlc check. | Tỷ lệ phủ hiển thị 100,0 %; `BRQ-05` không bị báo mã mồ côi | Ngoại lệ | Tự động | Bắt buộc |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |
