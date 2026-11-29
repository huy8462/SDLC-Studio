# Yêu cầu thay đổi số 4. Năm đề xuất của giai đoạn 4 trên SRS và DDD

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 4 |
| Ngày | 29/11/2026 |
| Người đề xuất | Giai đoạn 4 (thiết kế UI/UX), mục 8 của [tài liệu thuyết minh thiết kế](../UIUX/uiux.vi.md) |
| Người duyệt | Chủ sản phẩm (Huy), duyệt đề xuất 1 đến 5 khi ký giai đoạn 4 ngày 29/11/2026; điểm 5 theo phương án (a) |
| Mức ưu tiên | Bắt buộc: đề xuất 2 và 5 gắn với kiểm tra loại Chặn của cổng 4 (CHK-S4-03, CHK-S4-08) |
| Trạng thái | Đã duyệt và đã áp dụng vào SRS, DDD, TSD ngày 29/11/2026. Prototype còn phải dựng lại theo SRS mới (mục 6) |
| Người soạn | Claude |

## 1. Nguồn gốc

Khi dựng thiết kế 77 màn hình và prototype, giai đoạn 4 gặp 5 chỗ SRS và DDD chưa khớp với thiết kế. Theo BR-S4-05, mỗi chỗ là một đề xuất thay đổi lên tài liệu nguồn chứ không sửa trong thiết kế. Chủ sản phẩm đã duyệt cả 5 khi ký giai đoạn 4, nên yêu cầu thay đổi này chỉ đưa quyết định đó vào bản kế tiếp của các tài liệu, không mở quyết định mới.

## 2. Nội dung thay đổi

| # | Đề xuất đã duyệt | Thay đổi | Mã bị ảnh hưởng |
|---|---|---|---|
| 1 | Cho prototype nạp thêm `proto.js` và `strings.en.js` | DDD-04 mục 2.1, 2.2: một tệp màn hình được nạp bốn tệp cục bộ; hai tệp `.js` chỉ để đổi ngôn ngữ hiển thị, không gọi máy chủ; tắt JavaScript trang vẫn hiện đủ tiếng Việt. Khung phục vụ prototype dùng `sandbox` với `allow-scripts`, không có `allow-same-origin` (DDD tổng quan mục 7) | FR-S4-05, NFR-05 |
| 2 | Bổ sung bảng trường cho 16 màn hình | Thêm 40 dòng trường ở mục 7.2 của SRS-00, 01, 04, 05, 06, 07, 08, ứng với 48 ô nhập trên prototype (các màn hình lặp theo dòng chỉ khai báo trường một lần). Đóng Open item 48 | SCR-01, 05, 07, 08, 09, 19, 26, 27, 47, 53, 60, 69, 74, 77, 79, 80; CHK-S4-03 |
| 3 | Thêm mã lỗi chung cho "không tải được dữ liệu" | SRS-00 mục 9: thêm ERR-PRJ-06, áp dụng cho mọi màn hình. DDD tổng quan mục 7 và DDD-00: giao diện web hiện ERR-PRJ-06 khi lời gọi đọc dữ liệu quá 30 giây, mất kết nối hoặc nhận 500, 503 | ERR-PRJ-06 (mới) |
| 4 | So khớp thông báo lỗi sau khi bỏ phần đuôi ", kèm …" | SRS-04 CHK-S4-10 và DDD-04 mục 8: bỏ phần đuôi bắt đầu bằng ", kèm" trước khi so; dữ liệu đi kèm hiện thành dòng riêng. DDD tổng quan mục 8 áp dụng cùng cách so cho tệp thông báo của sản phẩm | CHK-S4-10 |
| 5 | Ảnh chụp là bằng chứng sinh lại được, phương án (a) | SRS-04: FR-S4-07, BR-S4-22, CHK-S4-08, CHK-S4-09, SCR-51, tiêu chí chấp nhận 5. DDD-04 mục 3, 5.3, 8: repo chỉ lưu `index.yaml` và ảnh trạng thái mặc định; ảnh của trạng thái khác nằm ở thư mục đệm ngoài repo và được chụp lại khi cần xem và khi nộp vào cổng | FR-S4-07, BR-S4-22, CHK-S4-08, CHK-S4-09 |

Kèm theo: đóng Open item 54 (chủ sản phẩm xác nhận thư viện giao diện Mantine ngày 29/11/2026) ở TSD mục 8, 12.2 và DDD-00.

## 3. Bảng trường đã thêm

| Tài liệu | Màn hình | Trường |
|---|---|---|
| SRS-00 | SCR-01 Thiết lập lần đầu | Tên hiển thị; Ngôn ngữ giao diện |
| SRS-00 | SCR-05 Cấu hình dự án | Tên dự án; Mô tả; Mức rủi ro; Vai trò ký của cổng 1 đến cổng 8; Số ngày tối đa của tuổi số liệu |
| SRS-00 | SCR-07 Xem và sửa tài liệu | Nội dung mục; Lý do không áp dụng |
| SRS-00 | SCR-08 So sánh phiên bản | Tài liệu; Phiên bản cũ; Phiên bản mới |
| SRS-00 | SCR-09 Xuất bản | Tài liệu; Ngôn ngữ; Định dạng |
| SRS-00 | SCR-19 Người dùng và vai trò | Quyền hệ thống; Vai trò ký |
| SRS-01 | SCR-26 Hỏi đáp làm rõ | Câu trả lời |
| SRS-01 | SCR-27 Báo cáo thị trường và nguồn | Nội dung cần tìm thêm |
| SRS-04 | SCR-47 Bộ quy chuẩn giao diện | Tệp nhận diện |
| SRS-05 | SCR-53 Kế hoạch triển khai chi tiết | FR của đợt |
| SRS-06 | SCR-60 Đợt chạy SIT | Bản build; Môi trường |
| SRS-07 | SCR-69 Phát hiện bảo mật | Địa chỉ đích; Công cụ; Tệp báo cáo pentest bên ngoài |
| SRS-08 | SCR-74 Tài liệu vận hành | Loại mục; CMP liên quan; Các bước; Bước quay lui |
| SRS-08 | SCR-77 Hướng dẫn sử dụng | Các bước |
| SRS-08 | SCR-79 Release notes | Nội dung |
| SRS-08 | SCR-80 Mục cần cập nhật | Trạng thái |

Tên trường, loại và giá trị mặc định lấy đúng theo thiết kế đã ký. Các giới hạn kiểm tra chưa có trong SRS trước đây (ví dụ độ dài 1 đến 100 ký tự của tên hiển thị, khoảng 1 đến 3.650 của số ngày tuổi số liệu, 10 đến 2.000 ký tự của nội dung cần tìm thêm) do người soạn đề xuất theo các trường cùng loại đã có trong SRS; chủ sản phẩm chỉnh được bằng một yêu cầu thay đổi nhỏ.

## 4. Phân tích tác động

| Đối tượng | Tác động |
|---|---|
| BRD | Không đổi. BRQ-S4-17 và CHK-S4-08 của BRD-04 yêu cầu mỗi SCR có ảnh ở từng kích thước đã cấu hình, lưu trong repo; bản mới vẫn đáp ứng bằng ảnh trạng thái mặc định |
| FR, UC, SCR, API | Không thêm, không bỏ mã. FR-S4-07 đổi cách lưu ảnh |
| ERR | Thêm 1 mã: ERR-PRJ-06. Tổng 82 mã lỗi |
| TSD | Kiến trúc, CMP, ADR, hợp đồng API không đổi. Đóng Open item 54 |
| DDD | DDD-04, DDD-00, DDD tổng quan đổi phần mô tả; không đổi thực thể và điểm cuối (104 thực thể, 175 điểm cuối); `openapi.yaml` giữ bản 0.2.0 |
| Thiết kế giai đoạn 4 | Prototype phải dựng lại theo SRS mới (mục 6) |
| Giai đoạn 5 đến 8 | Chưa lập tài liệu nên không có gì phải sửa |

## 5. Tài liệu đã cập nhật

| Tài liệu | Bản cũ | Bản mới | Vị trí |
|---|---|---|---|
| SRS-00 | 0.3 | 0.4 | Mục 7.2 (6 bảng trường), mục 9 (ERR-PRJ-06), mục 13 |
| SRS-01 | 0.1 | 0.2 | Mục 7.2 (SCR-26, SCR-27) |
| SRS-04 | 0.1 | 0.2 | FR-S4-07, BR-S4-22, mục 6, mục 7 (SCR-47, SCR-51), CHK-S4-08 đến CHK-S4-10, tiêu chí chấp nhận 5 |
| SRS-05 | 0.2 | 0.3 | Mục 7.2 (SCR-53, trường 7) |
| SRS-06 | 0.2 | 0.3 | Mục 7.2 (SCR-60) |
| SRS-07 | 0.2 | 0.3 | Mục 7.2 (SCR-69) |
| SRS-08 | 0.2 | 0.3 | Mục 7.2 (SCR-74, 77, 79, 80) |
| SRS tổng quan | 0.4 | 0.5 | Mục 8.1, mục 12 (Open item 48) |
| DDD-04 | 0.1 | 0.2 | Mục 2.1, 2.2, 3, 5.3, 8 |
| DDD-00 | 0.1 | 0.2 | Giao diện web: Mantine, ERR-PRJ-06 |
| DDD tổng quan | 0.2 | 0.3 | Mục 7, mục 8 |
| TSD | 0.2 | 0.3 | Mục 8, 11, 12.2 (Open item 54) |
| README của SRS, DDD | | | Số lượng mã lỗi, trạng thái |

SRS-02, SRS-03 và các DDD khác không đổi. Rà soát bằng `tools/tsd-ddd/verify.py` sau thay đổi: đạt tất cả 23 kiểm tra.

## 6. Việc còn lại sau yêu cầu thay đổi này

| Việc | Lý do | Ai làm |
|---|---|---|
| Dựng lại prototype: chuyển 48 ô nhập từ "trường đề xuất" sang trường của SRS; trạng thái lỗi tải dữ liệu dùng ERR-PRJ-06 thay ERR-PRJ-05; thiết kế lại SCR-53, SCR-54 và thêm luồng UC-15.5 theo yêu cầu thay đổi số 3; chụp lại ảnh trạng thái mặc định | `tools/uiux/verify.py` hiện báo CHK-S4-03 và CHK-S4-04 không đạt vì prototype còn theo SRS cũ | Giai đoạn 4 |
| Chốt Open item 33 (WCAG 2.2 mức AA), 34 (kích thước chụp 1440 × 900 và 390 × 844), 35 (không tích hợp công cụ thiết kế ngoài ở Pha 2) | Giai đoạn 4 đề xuất chốt theo giá trị đang dùng, nhưng ba điểm này không nằm trong 5 đề xuất đã duyệt | Chủ sản phẩm |
