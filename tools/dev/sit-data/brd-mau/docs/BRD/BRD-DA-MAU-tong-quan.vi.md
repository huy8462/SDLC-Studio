---
sdlc: 1
id: BRD-DA-MAU
type: BRD
stage: 1
title: BRD tổng quan dự án mẫu ngân hàng
language: vi
version: "0.2"
---
# BRD tổng quan dự án mẫu ngân hàng

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo dự án | 0.1 |
| 0.1 | 29/11/2026 | Mục 2, 4 | Thêm BO-02 và BRQ-03 | Chủ sản phẩm bổ sung mục tiêu | 0.2 |

## 1. Tóm tắt điều hành

Ngân hàng mẫu cần một công cụ giúp đội dự án đối chiếu tài liệu giữa các giai đoạn. Theo khảo sát, đội dự án dành [[SL-1]] thời gian cho việc đối chiếu tài liệu.

## 2. Mục tiêu kinh doanh

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Số liệu nền | Ngưỡng |
|---|---|---|---|---|
| BO-01 | Giảm thời gian đối chiếu tài liệu | Tỷ lệ thời gian dành cho đối chiếu | 35 phần trăm | Giảm 30 phần trăm sau 6 tháng |
| BO-02 | Mỗi yêu cầu truy vết được tới test case | Tỷ lệ yêu cầu có test case | Chưa có | Đặt sau 3 tháng vận hành dựa trên số liệu tháng đầu |

## 3. Phạm vi

### 3.1. Trong phạm vi

- Quản lý tài liệu BRD, SRS của dự án.
- Ma trận truy vết từ yêu cầu tới test case.

### 3.2. Ngoài phạm vi

- Tích hợp với hệ thống lõi ngân hàng.

## 4. Yêu cầu nghiệp vụ mức cao

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha | Cha |
|---|---|---|---|---|---|
| BRQ-01 | Lưu tài liệu theo giai đoạn | BO-01 | Bắt buộc | 1 | |
| BRQ-02 | Tra cứu truy vết theo mã yêu cầu | BO-02 | Nên có | 1 | |
| BRQ-03 | Xuất ma trận truy vết | BO-02 | Tùy chọn | 2 | |

## 5. Điểm mở

Các điểm mở ghi ở danh mục điểm mở của giai đoạn 1.
