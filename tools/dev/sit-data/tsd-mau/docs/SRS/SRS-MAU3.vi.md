---
sdlc: 1
id: SRS-MAU3
type: SRS
stage: 2
title: SRS mẫu của bộ dữ liệu giai đoạn 3
language: vi
version: "0.1"
---
# SRS mẫu của bộ dữ liệu giai đoạn 3

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo bộ dữ liệu SIT giai đoạn 3 | 0.1 |

## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-MAU-01 | Hệ thống tính tỷ lệ hoàn thành hồ sơ | BRQ-01 | Bắt buộc | 2 |
| FR-MAU-02 | Người dùng tạo giao dịch chuyển tiền | BRQ-01 | Bắt buộc | 2 |
| FR-MAU-08 | Hệ thống xuất sao kê năm | BRQ-01 | Nên có | 3 |
| FR-MAU-09 | Hệ thống tra cứu số dư tài khoản | BRQ-01 | Bắt buộc | 2 |

## 2. Yêu cầu phi chức năng

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha |
|---|---|---|---|---|

## 3. Use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-91.1 | Tạo giao dịch chuyển tiền | Giao dịch viên | Must Have | FR-MAU-02 |

## 4. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-MAU-01 | Số tiền ngoài giới hạn | Số tiền không hợp lệ |
| ERR-MAU-02 | Khách hàng không tồn tại | Không tìm thấy khách hàng |

## 5. API

<!-- sdlc:table declares=API -->
| Mã | Tên | Bên gọi | Bên cung cấp | FR | Pha |
|---|---|---|---|---|---|
| API-91 | Tạo giao dịch | Ứng dụng ngân hàng | Hệ thống lõi | FR-MAU-02 | 2 |

### 5.1. Đặc tả API-91

| Mục | Nội dung |
|---|---|
| FR liên quan | FR-MAU-02 |
| Đầu vào | soTien; maKhachHang |
| Đầu ra | maGiaoDich |
| Mã lỗi | ERR-MAU-02 |

Đầu vào của API-91:

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| soTien | Số | M | Số tiền giao dịch |
| maKhachHang | Chuỗi | M | Mã khách hàng |

Đầu ra của API-91:

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| maGiaoDich | Chuỗi | M | Mã giao dịch được tạo |
