---
sdlc: 1
id: TEST-TC-PUB
type: TEST
stage: 6
title: "Test case nhóm PUB: xuất bản, song ngữ và gói miền"
language: vi
version: "0.1"
template: test-cases@1
---
# Test case nhóm PUB: xuất bản, song ngữ và gói miền

Phạm vi: FR-PUB-01 đến FR-PUB-10 (SRS-00 mục 4.5), BR-COR-08, SCR-09, SCR-21 và phần bản dịch của SCR-07. Dữ liệu: bộ `du-an-mau`; BRD của DA-MAU có bản tiếng Việt là bản gốc và bản tiếng Anh là bản dịch.

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-PUB-001 | FR-PUB-01, SCR-09 | BRD của DA-MAU ở Đã ký, phiên bản 0.2; gói ngân hàng có template DOCX và HTML cho BRD | Tài liệu = BRD, Ngôn ngữ = Tiếng Việt và Tiếng Anh, Định dạng = DOCX | 1. Mở SCR-09. 2. Chọn dữ liệu, bấm xuất. 3. Lặp lại với Định dạng = HTML. | Tải được 2 tệp DOCX và 2 tệp HTML (mỗi ngôn ngữ một tệp); bố cục theo template của gói ngân hàng; nội dung khớp tệp nguồn | Thuận | Tự động | Bắt buộc |
| TC-PUB-002 | FR-PUB-01, FR-PUB-03 | BRD có commit X (phiên bản 0.1) và commit Y (phiên bản 0.2) | Tài liệu = BRD, Mã commit = X, Định dạng = HTML | 1. Xuất BRD tại commit X. | Tệp xuất có nội dung của phiên bản 0.1 và ghi mã commit X | Thuận | Tự động | Bắt buộc |
| TC-PUB-003 | FR-PUB-02, SCR-09 | SRS mẫu có bảng FR, BR, API; bộ test case mẫu có bảng TC | Tài liệu = SRS mẫu và bộ test case mẫu, Định dạng = XLSX | 1. Mở SCR-09. 2. Chọn dữ liệu, bấm xuất. 3. Xuất ma trận truy vết ra XLSX từ SCR-13. | Tệp XLSX có các trang tính bảng FR, BR, API, TC với cùng số dòng như tệp nguồn; tệp ma trận có các tầng như SCR-13 | Thuận | Tự động | Bắt buộc |
| TC-PUB-004 | FR-PUB-02, SCR-09 | BRD của DA-MAU | Tài liệu = BRD, Định dạng = XLSX | 1. Mở SCR-09. 2. Chọn BRD và định dạng XLSX. | Không xuất được BRD ra XLSX: lựa chọn XLSX bị vô hiệu với BRD hoặc báo XLSX chỉ dành cho bảng đặc tả và ma trận | Giao diện | Tự động | Nên có |
| TC-PUB-005 | FR-PUB-03 | BRD Đã ký phiên bản 0.2, mã commit Y | Tài liệu = BRD, Ngôn ngữ = Tiếng Việt, Định dạng = DOCX và XLSX | 1. Xuất DOCX của BRD. 2. Xuất XLSX bảng BRQ. 3. Mở trang đầu và trang tính đầu. | Trang đầu DOCX và trang tính đầu XLSX ghi phiên bản 0.2, trạng thái Đã ký, ngôn ngữ Tiếng Việt, mã commit Y | Thuận | Tự động | Bắt buộc |
| TC-PUB-006 | FR-PUB-04 | SRS mẫu ở Nháp | Tài liệu = SRS mẫu, Định dạng = DOCX, XLSX, HTML | 1. Xuất SRS mẫu ra ba định dạng. 2. Mở từng tệp. | Nhãn "Bản nháp" có trên mọi trang DOCX, mọi trang tính XLSX và ở đầu trang HTML | Thuận | Tự động | Bắt buộc |
| TC-PUB-007 | FR-PUB-04 | BRD ở Đã ký | Tài liệu = BRD, Định dạng = DOCX | 1. Xuất BRD. 2. Tìm chữ "Bản nháp" trong tệp. | Không có nhãn "Bản nháp" | Ngoại lệ | Tự động | Bắt buộc |
| TC-PUB-008 | FR-PUB-05, SCR-09 | Đã xuất BRD ra DOCX; tệp DOCX được sửa tay một câu | Tệp sửa tay = BRD đã xuất | 1. Tìm trên SCR-07, SCR-09 chức năng nhập tệp đã xuất. 2. Xuất lại BRD. | Không có chức năng nhập bản xuất vào nguồn; tệp xuất lại sinh từ nguồn, không có câu sửa tay | Thuận | Thủ công | Bắt buộc |
| TC-PUB-009 | FR-PUB-01, SCR-09 | Gói miền mẫu không có template HTML cho loại tài liệu BRD | Tài liệu = BRD, Định dạng = HTML | 1. Mở SCR-09. 2. Chọn dữ liệu, bấm xuất. | Báo "Chưa có template cho định dạng này" (ERR-PUB-01); không có tệp xuất | Ngoại lệ | Tự động | Bắt buộc |
| TC-PUB-010 | FR-PUB-01, SCR-09 | Thư mục tạm dùng để sinh tệp xuất được đặt chỉ đọc để gây lỗi khi sinh tệp | Tài liệu = BRD, Định dạng = DOCX | 1. Bấm xuất. 2. Kiểm tra thư mục xuất. | Báo "Xuất bản không thành công" (ERR-PUB-02); không có tệp DOCX dở | Ngoại lệ | Thủ công | Nên có |
| TC-PUB-011 | FR-PUB-01, SCR-09 | Mở SCR-09 từ SCR-02 (không từ một tài liệu) | Tài liệu = (không chọn), Ngôn ngữ = Tiếng Việt, Định dạng = DOCX | 1. Bấm xuất khi chưa chọn tài liệu. | Không xuất; trường Tài liệu báo cần ít nhất 1 tài liệu | Giao diện | Tự động | Nên có |
| TC-PUB-012 | FR-PUB-01, SCR-09 | Đang xem BRD trên SCR-07 | Tài liệu = BRD, Ngôn ngữ = (bỏ chọn hết), Định dạng = DOCX | 1. Bỏ chọn mọi ngôn ngữ. 2. Bấm xuất. | Không xuất; trường Ngôn ngữ báo cần ít nhất 1 ngôn ngữ | Giao diện | Tự động | Nên có |
| TC-PUB-013 | FR-PUB-01, SCR-09 | Đang xem BRD trên SCR-07; ngôn ngữ gốc của dự án là Tiếng Việt | Màn hình = SCR-09 | 1. Từ SCR-07 mở SCR-09. 2. Đọc giá trị mặc định. 3. Dừng máy chủ, bấm xuất. | Tài liệu = BRD; Ngôn ngữ = Tiếng Việt; Định dạng = DOCX. Bước 3: "Không tải được dữ liệu" (ERR-PRJ-06), các lựa chọn vẫn giữ | Giao diện | Tự động | Nên có |
| TC-PUB-014 | FR-PUB-06, API-01, SCR-07 | BRD chỉ có bản tiếng Việt; người soạn đã chọn tiếng Việt là bản gốc | Bản gốc = Tiếng Việt | 1. Bấm chạy tác tử dịch trên SCR-07. 2. Chờ xong. 3. Chuyển ngôn ngữ sang tiếng Anh. | Có tệp bản tiếng Anh cùng thư mục với hậu tố .en; bản tiếng Anh được đánh dấu là bản dịch; bản tiếng Việt là bản gốc | Thuận | Tự động | Bắt buộc |
| TC-PUB-015 | FR-PUB-07, BR-COR-08, SCR-07 | BRD có hai bản đồng bộ | Mục = `BRQ-02` của bản gốc, Nội dung mới = Câu mới cho `BRQ-02` | 1. Sửa `BRQ-02` bản gốc, lưu. 2. Mở bản tiếng Anh. 3. Dịch lại mục `BRQ-02`. | Bước 2: `BRQ-02` bản tiếng Anh có dấu "chưa cập nhật", các mục khác không có. Bước 3: dấu được gỡ | Thuận | Tự động | Bắt buộc |
| TC-PUB-016 | FR-PUB-07, SCR-07 | `BRQ-02` bản tiếng Anh đang có dấu "chưa cập nhật" | Mục = `BRQ-02` | 1. Người soạn bấm xác nhận mục không cần đổi. | Dấu "chưa cập nhật" được gỡ; nội dung bản tiếng Anh không đổi | Thuận | Tự động | Nên có |
| TC-PUB-017 | BR-COR-08, FR-PUB-07 | SRS mẫu bản tiếng Việt khai báo `FR-MAU-08`, bản tiếng Anh không có; hai bản cùng phiên bản 0.2 | Mã lệch = `FR-MAU-08` | 1. Chạy sdlc gate 2. | CHK-COR-06 không đạt; vi phạm nêu đúng mã `FR-MAU-08` chỉ có ở bản tiếng Việt | Thuận | Tự động | Bắt buộc |
| TC-PUB-018 | BR-COR-08 | Hai bản của SRS mẫu cùng tập mã; bản tiếng Việt phiên bản 0.3, bản tiếng Anh 0.2 | Phiên bản bản tiếng Việt = 0.3, Phiên bản bản tiếng Anh = 0.2 | 1. Chạy sdlc gate 2. | CHK-COR-06 không đạt; vi phạm nêu hai số phiên bản 0.3 và 0.2 | Thuận | Tự động | Bắt buộc |
| TC-PUB-019 | BR-COR-08 | Hai bản của SRS mẫu cùng tập mã và cùng phiên bản 0.2 | Phiên bản = 0.2 | 1. Chạy sdlc gate 2. | CHK-COR-06 đạt | Ngoại lệ | Tự động | Bắt buộc |
| TC-PUB-020 | FR-PUB-08, SCR-21 | DA-MAU dùng gói ngân hàng | Gói miền = gói ngân hàng | 1. Mở SCR-21. | Hiện gói đang dùng là gói ngân hàng; có danh sách template theo loại tài liệu, bảng thuật ngữ có cặp Việt, Anh, danh mục từ mơ hồ, danh sách CHK bổ sung | Thuận | Tự động | Bắt buộc |
| TC-PUB-021 | FR-PUB-08, SCR-21 | Người dùng D (Người xem); sau đó máy chủ bị dừng | Người dùng = nd-d | 1. Mở SCR-21. 2. Tìm nút sửa. 3. Dừng máy chủ, tải lại. | Bước 1: xem được nội dung gói. Bước 2: không có nút sửa. Bước 3: "Không tải được dữ liệu" (ERR-PRJ-06) | Giao diện | Tự động | Có thể có |
| TC-PUB-022 | FR-PUB-09 | Người dùng A chọn tiếng Anh, người dùng B chọn tiếng Việt | Người dùng 1 = nd-a, Ngôn ngữ 1 = Tiếng Anh, Người dùng 2 = nd-b, Ngôn ngữ 2 = Tiếng Việt | 1. A đổi ngôn ngữ giao diện sang tiếng Anh trên một màn hình bất kỳ. 2. A đăng xuất, đăng nhập lại. 3. B đăng nhập. | A thấy giao diện tiếng Anh ở lần dùng sau; B thấy giao diện tiếng Việt | Thuận | Tự động | Bắt buộc |
| TC-PUB-023 | FR-PUB-10, API-01 | Bảng thuật ngữ gói ngân hàng có cặp "cổng" và "gate"; BRD bản gốc có mã `BRQ-01`, số liệu 35 phần trăm, tên riêng "SDLC Studio" | Bản gốc = Tiếng Việt | 1. Chạy tác tử dịch. 2. Mở bản ghi lần chạy. 3. So bản dịch với bản gốc. | Danh sách tệp đầu vào của lần chạy có bảng thuật ngữ; bản dịch dùng "gate" cho "cổng"; `BRQ-01`, số 35 và "SDLC Studio" giữ nguyên | Thuận | Thủ công | Bắt buộc |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |
