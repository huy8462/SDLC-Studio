---
sdlc: 1
id: SRS-MAU-01
type: SRS
stage: 2
title: Tên nhóm chức năng
language: vi
version: "0.1"
parent: BRD-MAU
template: srs-detail@1
---
# SRS-MAU-01. Tên nhóm chức năng

Đặc tả yêu cầu phần mềm chi tiết của một nhóm chức năng. Template `srs-detail@1` của gói miền mặc
định.

> Hướng dẫn chung: soạn lần lượt theo thứ tự các mục dưới đây; thay mọi dòng "Hướng dẫn" và dòng
> mẫu bằng nội dung thật; mục không áp dụng thì ghi "Không có" kèm lý do, không xóa tiêu đề. Mã
> trong dòng mẫu (FR-MAU-01, BR-MAU-01, UC-1.1, SCR-01, API-01, ERR-MAU-01, CHK-MAU-01) chỉ minh
> họa định dạng; khi soạn, dùng mã do phần mềm cấp. Điểm mở ghi vào `docs/SRS/_data/open-items.yaml`
> và nhắc trong văn bản bằng "(chờ xác nhận, Open item n)".

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-MAU-01 |
| Phiên bản | 0.1 |
| BRD nguồn | BRD-MAU |
| Trạng thái | Bản nháp |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/01/2027 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo SRS | 0.1 |

## 1. Mô tả chung

> Hướng dẫn: mục đích của nhóm chức năng trong 1 đến 2 câu; hiện trạng và trạng thái mong muốn;
> tác nhân và vai trò; tài liệu tham chiếu kèm phiên bản.

## 2. Quy trình

> Hướng dẫn: lưu đồ theo làn và bảng diễn giải 7 cột. Mỗi quyết định có đủ nhánh có nhãn; tên bước
> trong sơ đồ trùng tên trong bảng.

<!-- sdlc:diagram type=flow ref=SRS-MAU-01 -->
```mermaid
flowchart LR
    A[Khách hàng mở trang tra cứu] --> B[Hệ thống kiểm tra mã yêu cầu]
    B -- Hợp lệ --> C[Hệ thống hiện trạng thái]
    B -- Không hợp lệ --> D[Hệ thống báo ERR-MAU-01]
    D --> A
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp theo | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Khách hàng | Nhập mã yêu cầu | SCR-01 | Kiểm tra mã theo BR-MAU-01 | 2 nếu hợp lệ, 1 nếu không | |
| 2 | Hệ thống | Hiện trạng thái | SCR-01 | Đọc trạng thái hiện tại | Kết thúc | |

## 3. Use case

> Hướng dẫn: mỗi use case một mục có chỉ thị `sdlc:item` ngay trước tiêu đề.

<!-- sdlc:item code=UC-1.1 -->
### UC-1.1. Tra cứu trạng thái yêu cầu

Là khách hàng, tôi muốn xem trạng thái yêu cầu của mình để không phải gọi điện hỏi. Thực hiện
FR-MAU-01.

| Thuộc tính | Nội dung |
|---|---|
| Tác nhân | Khách hàng |
| Điều kiện trước | Khách hàng có mã yêu cầu |
| Luồng chính | 1. Khách hàng nhập mã yêu cầu. 2. Hệ thống kiểm tra mã. 3. Hệ thống hiện trạng thái và thời điểm cập nhật gần nhất |
| Luồng thay thế | Không có |
| Luồng ngoại lệ | 2a. Mã không tồn tại: hệ thống báo ERR-MAU-01, quay lại bước 1 |
| Quy tắc, phi chức năng | BR-MAU-01 |

## 4. Yêu cầu chức năng

> Hướng dẫn: mỗi FR đúng một ý, có chủ thể, động từ rõ, kiểm chứng được; dẫn BRQ nguồn; ưu tiên
> thuộc Bắt buộc, Nên có, Tùy chọn; pha lấy từ bảng phạm vi theo pha của SRS tổng quan. FR chỉ nhắc
> mã BR, không chép lại nội dung.

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-MAU-01 | Hệ thống cho khách hàng tra cứu trạng thái một yêu cầu theo mã yêu cầu, theo BR-MAU-01 | BRQ-01 | Bắt buộc | 1 |

## 5. Quy tắc nghiệp vụ

> Hướng dẫn: một BR một ý; cột Quy tắc có đủ nhãn Phạm vi, KHI, THÌ, NGOẠI LỆ. BR có công thức có
> ví dụ số dạng khối `sdlc-example` đủ 4 phần ngay sau bảng; phần mềm tính lại với chênh lệch cho
> phép là 0. Giá trị tự đề xuất ghi "(đề xuất)".

<!-- sdlc:table declares=BR -->
| Mã | Tên | Quy tắc | Kết quả, ghi chú |
|---|---|---|---|
| BR-MAU-01 | Định dạng mã yêu cầu | Phạm vi: mọi lần tra cứu của FR-MAU-01. KHI mã yêu cầu không gồm đúng 8 chữ số THÌ hệ thống từ chối và báo ERR-MAU-01. NGOẠI LỆ: Không có | Mã hợp lệ ví dụ 20270001 |
| BR-MAU-02 | Tỷ lệ yêu cầu đóng đúng hạn | Phạm vi: báo cáo tháng của FR-MAU-01. KHI lập báo cáo THÌ tỷ lệ = A / B × 100, cắt bỏ tới 1 chữ số thập phân; A là số yêu cầu đóng trong 1 ngày, B là tổng số yêu cầu đã đóng. NGOẠI LỆ: B = 0 thì báo "Không có dữ liệu" | (đề xuất) |

```sdlc-example
expression: A / B * 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95.1"
```

## 6. Dữ liệu

> Hướng dẫn: thực thể, trường, kiểu, độ dài, bắt buộc, nguồn, thời gian lưu.

| Thực thể | Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|---|
| Yêu cầu | Mã yêu cầu | Chuỗi 8 chữ số | Có | Duy nhất |

## 7. Màn hình

> Hướng dẫn: mỗi màn hình một mục có chỉ thị `sdlc:item`, nêu FR liên quan, bảng trường và bảng
> kiểm tra. Chức năng chạy nền ghi "Không có giao diện riêng" và nơi xem kết quả.

<!-- sdlc:item code=SCR-01 -->
### SCR-01. Tra cứu trạng thái yêu cầu

Chức năng FR-MAU-01; vai trò truy cập: khách hàng; pha 1.

| Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|
| Mã yêu cầu | Văn bản | Có | Trống | Đúng 8 chữ số theo BR-MAU-01; sai thì báo ERR-MAU-01 |
| Tra cứu | Nút | Có | Bật | Bấm thì gửi mã yêu cầu |

## 8. API

> Hướng dẫn: chỉ đặc tả giao tiếp giữa các hệ thống; mỗi API một mục có chỉ thị `sdlc:item`. Thêm
> bảng đầu vào, đầu ra và ví dụ JSON hợp lệ khi có API.

<!-- sdlc:item code=API-01 -->
### API-01. Nhận trạng thái yêu cầu từ hệ thống xử lý

| Mục | Nội dung |
|---|---|
| Mục đích | Hệ thống xử lý gửi trạng thái mới của một yêu cầu |
| FR liên quan | FR-MAU-01 |
| Đầu vào | Mã yêu cầu (bắt buộc), trạng thái (bắt buộc), thời điểm cập nhật (bắt buộc, ISO 8601) |
| Đầu ra | Thành công: ghi nhận trạng thái. Lỗi: ERR-MAU-01 khi mã không tồn tại |
| Mã lỗi | ERR-MAU-01 |
| Thời gian chờ | 10 giây (đề xuất) |
| Gọi lại | 3 lần, cách 5, 15, 45 giây (đề xuất); gửi trùng cùng mã và thời điểm cho cùng kết quả |

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình | Hiển thị cho người dùng cuối |
|---|---|---|---|---|---|---|
| ERR-MAU-01 | Mã yêu cầu sai định dạng hoặc không tồn tại | Không tìm thấy yêu cầu với mã này | Không đổi dữ liệu; ghi nhật ký | Kiểm tra lại mã trong thư xác nhận | SCR-01 | Có |

## 10. Kiểm tra

> Hướng dẫn: kiểm tra tự động mà cổng dùng; mức thuộc Chặn, Gắn cờ, Thống kê.

<!-- sdlc:table declares=CHK -->
| Mã | Mức | Đối tượng | Điều kiện đạt | Thông tin khi không đạt |
|---|---|---|---|---|
| CHK-MAU-01 | Chặn | Mọi mã yêu cầu mẫu trong dữ liệu kiểm thử | Đúng định dạng của BR-MAU-01 | Mã yêu cầu sai |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | FR |
|---|---|---|
| 1 | Nhập mã hợp lệ thì thấy trạng thái trong tối đa 2 giây | FR-MAU-01 |

## 12. Truy vết

| BRQ | FR | BR | Màn hình | API |
|---|---|---|---|---|
| BRQ-01 | FR-MAU-01 | BR-MAU-01, BR-MAU-02 | SCR-01 | API-01 |
