---
sdlc: 1
id: BRD-04
type: BRD
stage: 1
title: "BRD-04. Giai đoạn 4: thiết kế UI/UX và prototype"
language: vi
version: "1.1"
parent: BRD-SDLC-STUDIO
---
# BRD-04. Giai đoạn 4: thiết kế UI/UX và prototype

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-04 |
| Phiên bản | 1.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S4-01, BRQ-S4-02 |
| Mục tiêu liên quan | BO-01, BO-02, BO-03, BO-04 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chi tiết hóa BRD tổng quan | 0.1 |
| 0.1 | 28/11/2026 | Phần đầu tài liệu, mục 10 | Chuyển hai giả định (dự án mẫu là chính SDLC Studio; nền tảng web tự cài trên máy của chủ sản phẩm) thành quyết định đã chốt | Chủ sản phẩm chốt quyết định 14 và 17 của BRD tổng quan | 0.2 |
| 0.2 | 29/11/2026 | Phần đầu tài liệu | Ghi nhận chủ sản phẩm duyệt tài liệu. Nội dung không đổi so với bản 0.2 | Chủ sản phẩm chốt bộ BRD | 1.0 |
| 1.0 | 30/11/2026 | Phần đầu tài liệu | Thêm tài liệu cha BRD-SDLC-STUDIO để CHK-S1-07 đọc phạm vi từ BRD tổng quan | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 1.1 |

Chủ sản phẩm đã duyệt tài liệu này ở bản 1.0. Các điểm mở riêng ở mục 10 chưa được quyết định từng điểm; khuyến nghị đi kèm là phương án mặc định cho tới khi có quyết định khác. Các năng lực dùng chung theo BRD-00. Mã yêu cầu chi tiết đánh từ số 11; cột "Cha" ghi mã ở BRD tổng quan.

---

## 1. Mục đích và phạm vi

Giai đoạn 4 chuyển các màn hình SCR của SRS thành thiết kế giao diện và prototype bấm được, để nghiệp vụ duyệt trước khi lập trình.

Trong phạm vi: bộ quy chuẩn giao diện, luồng màn hình, thiết kế từng màn hình, prototype, kiểm tra khả năng truy cập, cổng 4.

Ngoài phạm vi: mã nguồn giao diện của sản phẩm thật (giai đoạn 5); nghiên cứu người dùng bằng phỏng vấn; thiết kế nhận diện thương hiệu.

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Thiết kế UI/UX | Điều khiển tác tử, chỉnh thiết kế |
| Đơn vị nghiệp vụ | Dùng thử prototype, nhận xét, ký |
| Trưởng thiết kế | Ký bộ quy chuẩn và thiết kế |
| Tác tử thiết kế | Soạn bộ quy chuẩn, thiết kế màn hình, dựng prototype |
| Tác tử review | Rà soát trong phiên riêng, gồm xem ảnh chụp màn hình |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | SRS ở trạng thái Đã ký | Đặc tả SCR, UC, mã lỗi, phân quyền |
| Đầu vào | Nhận diện có sẵn của tổ chức | Màu, phông chữ, logo; không bắt buộc |
| Đầu ra | Bộ quy chuẩn giao diện | Màu, chữ, khoảng cách, thành phần dùng lại |
| Đầu ra | Sơ đồ luồng màn hình | Theo UC |
| Đầu ra | Thiết kế từng SCR | Gồm các trạng thái của màn hình |
| Đầu ra | Prototype bấm được | Chạy trên trình duyệt |
| Đầu ra | Biên bản nhận xét của nghiệp vụ | Theo từng SCR |

## 4. Quy trình nghiệp vụ

1. Tác tử soạn bộ quy chuẩn giao diện từ nhận diện có sẵn, hoặc đề xuất mới nếu chưa có. Trưởng thiết kế duyệt bộ quy chuẩn trước khi thiết kế màn hình.
2. Tác tử lập sơ đồ luồng màn hình cho từng UC.
3. Tác tử thiết kế từng SCR theo bảng trường, phân quyền và trạng thái trong SRS.
4. Tác tử dựng prototype nối các màn hình theo luồng, dùng dữ liệu mẫu.
5. Hệ thống chụp ảnh từng màn hình ở các kích thước cấu hình và chạy kiểm tra khả năng truy cập.
6. Nghiệp vụ dùng thử prototype trên web và ghi nhận xét theo từng SCR. Nhận xét làm đổi yêu cầu được chuyển thành CR trên SRS.
7. Nộp vào cổng 4 theo quy trình 4.1 của BRD-00.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S4-11 | Bộ quy chuẩn giao diện định nghĩa màu, kiểu chữ, khoảng cách và danh sách thành phần dùng lại, lưu ở định dạng mà giai đoạn 5 dùng lại được | BRQ-S4-01 | Bắt buộc | 2 |
| BRQ-S4-12 | Hệ thống lập sơ đồ luồng màn hình cho mỗi UC, mỗi nút là một SCR | BRQ-S4-01 | Bắt buộc | 2 |
| BRQ-S4-13 | Mỗi SCR có thiết kế cho các trạng thái: mặc định, đang tải, rỗng, lỗi, và các trạng thái theo phân quyền nêu trong SRS | BRQ-S4-01 | Bắt buộc | 2 |
| BRQ-S4-14 | Thiết kế của một SCR hiển thị đủ mọi trường trong bảng trường của SRS và không có trường nào ngoài bảng | BRQ-S4-02 | Bắt buộc | 2 |
| BRQ-S4-15 | Prototype chạy trên trình duyệt, mở được từ nền tảng web của SDLC Studio, bấm chuyển màn hình theo luồng, dùng dữ liệu mẫu | BRQ-S4-01 | Bắt buộc | 2 |
| BRQ-S4-16 | Mỗi màn hình trong prototype hiển thị mã SCR và liên kết về đặc tả SCR và các FR liên quan | BRQ-S4-02 | Bắt buộc | 2 |
| BRQ-S4-17 | Hệ thống chụp ảnh từng màn hình của prototype ở các kích thước do dự án cấu hình và lưu vào repo | BRQ-S4-02 | Bắt buộc | 2 |
| BRQ-S4-18 | Hệ thống chạy kiểm tra khả năng truy cập tự động trên từng màn hình và báo vi phạm theo mức | BRQ-S4-02 | Bắt buộc | 2 |
| BRQ-S4-19 | Người dùng ghi nhận xét trên từng màn hình của prototype. Mỗi nhận xét có trạng thái: Mới, Đã sửa, Chuyển thành CR, Không sửa | BRQ-S4-01 | Bắt buộc | 2 |
| BRQ-S4-20 | Người dùng yêu cầu tác tử sửa một màn hình bằng lời. Tác tử chỉ sửa màn hình đó và giữ bộ quy chuẩn | BRQ-S4-01 | Bắt buộc | 2 |
| BRQ-S4-21 | Hệ thống nhập thiết kế từ công cụ thiết kế bên ngoài hoặc xuất sang công cụ đó | BRQ-S4-01 | Tùy chọn | 2 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S4-01 | Phủ màn hình | KHI một SCR thuộc giai đoạn triển khai hiện tại không có màn hình trong prototype THÌ CHK-S4-01 không đạt | |
| BR-S4-02 | Không thêm màn hình ngoài SRS | KHI prototype có màn hình không mang mã SCR của SRS THÌ CHK-S4-02 không đạt | Muốn thêm màn hình phải thêm SCR vào SRS qua CR |
| BR-S4-03 | Khớp bảng trường | KHI tập trường trên thiết kế khác tập trường trong bảng trường của SCR THÌ CHK-S4-03 không đạt | So theo tên trường |
| BR-S4-04 | Dùng bộ quy chuẩn | KHI một màn hình dùng giá trị màu, cỡ chữ hoặc khoảng cách không có trong bộ quy chuẩn THÌ CHK-S4-05 không đạt | |
| BR-S4-05 | Nhận xét đổi yêu cầu | KHI một nhận xét của nghiệp vụ đòi thêm, bỏ hoặc đổi trường, luồng, quy tắc THÌ không sửa trực tiếp thiết kế; tạo CR trên SRS | Giữ SRS và thiết kế khớp nhau |
| BR-S4-06 | Đóng nhận xét | KHI còn nhận xét ở trạng thái Mới THÌ CHK-S4-07 không đạt | |

## 7. Cổng 4

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S4-01 | Mọi SCR của giai đoạn triển khai hiện tại có màn hình trong prototype | Chặn |
| CHK-S4-02 | Mọi màn hình của prototype mang mã SCR tồn tại và dẫn về ít nhất một FR | Chặn |
| CHK-S4-03 | Tập trường của từng màn hình khớp bảng trường của SCR | Chặn |
| CHK-S4-04 | Mọi luồng trong sơ đồ luồng màn hình bấm đi được từ đầu tới cuối trong prototype | Chặn |
| CHK-S4-05 | Mọi màn hình chỉ dùng giá trị của bộ quy chuẩn | Chặn |
| CHK-S4-06 | Không có vi phạm khả năng truy cập ở mức nghiêm trọng theo bộ tiêu chí đã chọn | Chặn |
| CHK-S4-07 | Không còn nhận xét ở trạng thái Mới | Chặn |
| CHK-S4-08 | Mỗi SCR có đủ ảnh chụp ở các kích thước đã cấu hình, chụp từ bản prototype hiện tại | Chặn |
| CHK-S4-09 | Lỗi bố cục trên ảnh chụp: chữ tràn, phần tử chồng nhau, nội dung bị cắt (do tác tử review xem ảnh) | Gắn cờ |
| CHK-S4-10 | Thông báo lỗi trên màn hình không khớp bảng ERR của SRS | Gắn cờ |
| CHK-S4-11 | Số màn hình, số trạng thái, số nhận xét theo trạng thái | Thống kê |

Người ký: đơn vị nghiệp vụ và trưởng thiết kế.

## 8. Màn hình cần có

Bộ quy chuẩn giao diện; sơ đồ luồng màn hình; danh sách SCR và trạng thái thiết kế; trình xem prototype kèm ghi nhận xét; thư viện ảnh chụp; kết quả kiểm tra khả năng truy cập; cổng 4.

## 9. Tiêu chí nghiệm thu

1. Mọi SCR của dự án mẫu có màn hình trong prototype, đủ các trạng thái ở BRQ-S4-13.
2. Prototype có cài sẵn 1 SCR thiếu màn hình, 1 màn hình thừa trường và 1 màu ngoài bộ quy chuẩn bị cổng 4 chặn với đúng 3 vi phạm.
3. Một người không tham gia thiết kế đi hết một luồng UC trên prototype mà không cần hướng dẫn ngoài màn hình.
4. Nhận xét đòi thêm một trường được chuyển thành CR trên SRS, và cổng 2 được mở lại.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Giả định | Prototype là trang web tĩnh do tác tử sinh, không cần công cụ thiết kế trả phí |
| Hệ quả của quyết định 14 | Vì dự án mẫu là SDLC Studio, prototype của chính nền tảng web SDLC Studio là sản phẩm của giai đoạn này |
| Rủi ro | Chất lượng thẩm mỹ của thiết kế do tác tử sinh không đồng đều. Xử lý: duyệt bộ quy chuẩn trước (bước 1); BR-S4-04 buộc dùng bộ quy chuẩn; tác tử review xem ảnh chụp |
| Rủi ro | Prototype bị dùng luôn làm mã nguồn sản phẩm, bỏ qua giai đoạn 5. Xử lý: prototype lưu ở thư mục riêng; giai đoạn 5 chỉ dùng lại bộ quy chuẩn |
| Điểm mở 04-1 | Bộ tiêu chí khả năng truy cập và mức nào là "nghiêm trọng". Khuyến nghị: lấy theo một chuẩn công khai, chọn ở SRS |
| Điểm mở 04-2 | Các kích thước màn hình mặc định. Khuyến nghị: một kích thước máy tính và một kích thước điện thoại, dự án cấu hình thêm |
| Điểm mở 04-3 | Có tích hợp công cụ thiết kế bên ngoài ở pha 2 hay không (BRQ-S4-21). Khuyến nghị: không, để giảm phạm vi cho đội một người |
