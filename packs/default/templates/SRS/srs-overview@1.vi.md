---
sdlc: 1
id: SRS-MAU
type: SRS
stage: 2
title: Tên dự án
language: vi
version: "0.1"
parent: BRD-MAU
template: srs-overview@1
---
# SRS-MAU. Tên dự án

Đặc tả yêu cầu phần mềm tổng quan. Template `srs-overview@1` của gói miền mặc định.

> Hướng dẫn chung: tài liệu tổng quan khai báo NFR và liệt kê use case, màn hình, API của cả dự án;
> các mã này được khai báo ở SRS chi tiết, nên bảng danh sách ở đây không có chỉ thị khai báo. Thay
> mọi dòng "Hướng dẫn" và dòng mẫu bằng nội dung thật.

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-MAU |
| Phiên bản | 0.1 |
| BRD nguồn | BRD-MAU |
| Trạng thái | Bản nháp |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/01/2027 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo SRS | 0.1 |

## 1. Giới thiệu

> Hướng dẫn: mục đích tài liệu, người đọc, quy ước trạng thái thông tin, tài liệu tham chiếu kèm
> phiên bản.

## 2. Phạm vi theo pha

> Hướng dẫn: bảng này là gốc của cột Pha ở mọi SRS chi tiết; khớp mục phạm vi theo pha của BRD.

| Pha | Nội dung | Điều kiện kết thúc |
|---|---|---|
| 1 | Nội dung pha đầu | Điều kiện đo được |

## 3. Danh sách chức năng

| STT | Nhóm chức năng | Tài liệu chi tiết | Use case | Pha |
|---|---|---|---|---|
| 1 | Tra cứu yêu cầu | SRS-MAU-01 | UC-1.1 | 1 |

## 4. Yêu cầu phi chức năng

> Hướng dẫn: mỗi NFR có chỉ tiêu gồm số và đơn vị, cách kiểm chứng, nguồn BRQ hoặc BO; con số chưa
> chốt ghi "(đề xuất)" và trỏ tới một điểm mở.

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu | Cách kiểm chứng | Pha | Nguồn |
|---|---|---|---|---|---|
| NFR-01 | Thời gian phản hồi của trang tra cứu | Tối đa 2 giây tại P95 với 50 yêu cầu mỗi giây | Kiểm thử tải | 1 | BRQ-01 |

## 5. Danh sách màn hình

| Mã | Tên | Tài liệu chi tiết | Pha |
|---|---|---|---|
| SCR-01 | Tra cứu trạng thái yêu cầu | SRS-MAU-01 | 1 |

## 6. Danh sách API

| Mã | Tên | Hệ thống gọi | Hệ thống cung cấp | Tài liệu chi tiết | Pha |
|---|---|---|---|---|---|
| API-01 | Nhận trạng thái yêu cầu | Hệ thống xử lý | Sản phẩm | SRS-MAU-01 | 1 |
