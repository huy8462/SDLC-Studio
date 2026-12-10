---
sdlc: 1
id: SRS-MAU
type: SRS
stage: 2
title: Sample SRS of the stage 2 data set
language: en
version: "0.3"
translationOf: SRS-MAU
---
# Sample SRS of the stage 2 data set

## Change log

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo bộ dữ liệu SIT | 0.1 |
| 0.1 | 29/11/2026 | Mục 2 | Thêm FR-MAU-04 | Bổ sung chức năng | 0.2 |
| 0.2 | 30/11/2026 | Mục 3 | Thêm BR-MAU-23 | Bổ sung quy tắc | 0.3 |

## 1. Phạm vi

| Pha | Chức năng |
|---|---|
| 1. Pha 1 | Hồ sơ, giao dịch, báo cáo |
| 2. Pha 2 | Tra cứu |

## 2. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-MAU-01 | Hệ thống tính tỷ lệ hoàn thành hồ sơ theo BR-MAU-21 | BRQ-MAU-01 | Bắt buộc | 1 |
| FR-MAU-02 | Người dùng nhập số tiền giao dịch trên SCR-MAU-04 | BRQ-MAU-02 | Bắt buộc | 1 |
| FR-MAU-03 | Hệ thống xuất báo cáo tháng dạng XLSX | BRQ-MAU-03 | Bắt buộc | 1 |
| FR-MAU-04 | Hệ thống xử lý yêu cầu tra cứu số dư trong tối đa 2 giây | BRQ-MAU-04 | Nên có | 2 |
| FR-MAU-05 | Hệ thống lưu tài liệu theo giai đoạn | BRQ-01, BRQ-01-01 | Bắt buộc | 1 |
| FR-MAU-07 | Hệ thống lưu nhật ký tra cứu số dư | BRQ-MAU-04 | Tùy chọn | 2 |

### 2.1. Nhóm số dư

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-BAL-03 | Số dư được hiển thị khi mở tài khoản | BRQ-MAU-04 | Nên có | 2 |

### 2.2. Nhóm lịch sử số dư

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-BAL-04 | Hệ thống lưu lịch sử số dư theo ngày | BRQ-MAU-04 | Tùy chọn | 2 |

## 3. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-MAU-21 | Tỷ lệ hoàn thành | Phạm vi: FR-MAU-01. KHI tính tỷ lệ hoàn thành THÌ R = A ÷ B × 100, cắt bỏ 1 chữ số | |
| BR-MAU-22 | Giới hạn số tiền | Phạm vi: FR-MAU-02. KHI nhập số tiền THÌ số tiền từ 1 đến 500.000.000 | |
| BR-BAL-02 | Hiển thị số dư | Phạm vi: FR-BAL-03. KHI người dùng mở tài khoản THÌ hệ thống hiển thị số dư cuối ngày | |
| BR-MAU-23 | Tỷ lệ hồ sơ lỗi | Phạm vi: FR-MAU-01. KHI tính tỷ lệ hồ sơ lỗi THÌ R = A ÷ B × 100, cắt bỏ 1 chữ số | |

```sdlc-example
br: BR-MAU-21
expression: A ÷ B × 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95,1"
```

```sdlc-example
br: BR-MAU-23
expression: A ÷ B × 100
variables: {A: 1, B: 3}
rounding: truncate
decimals: 1
result: "33,3"
```

## 4. Yêu cầu phi chức năng

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha |
|---|---|---|---|---|
| NFR-MAU-01 | Tính tỷ lệ | Tối đa 2 giây | Đo thời gian phản hồi | 1 |
| NFR-MAU-02 | Thời gian phản hồi của tra cứu | Tối đa 3 giây | Đo thời gian phản hồi | 2 |

## 5. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-MAU-01 | Số tiền ngoài giới hạn | Số tiền không hợp lệ |
| ERR-MAU-02 | Không có dữ liệu báo cáo | Chưa có dữ liệu |

## 6. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-MAU-04 | Nhập giao dịch | Nhập số tiền giao dịch; trạng thái Nháp, Đã gửi; thông báo lỗi ERR-MAU-01 | FR-MAU-02 | Người soạn: sửa; Người xem: xem |
| SCR-04 | Xem số dư | Hiển thị số dư của tài khoản | FR-BAL-03 | Người xem: xem |
| SCR-MAU-09 | Báo cáo tháng | Chọn tháng, xem báo cáo; thông báo lỗi ERR-MAU-02 | FR-MAU-03 | Người xem: xem |

```mermaid
flowchart TB
  W1[SCR-MAU-04 Nhập giao dịch] --> W2[Ô Số tiền]
  W2 --> W3[Nút Gửi]
```

### 6.1. Bảng trường

SCR-MAU-04 Nhập giao dịch:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Số tiền | Số | M | (trống) | Từ 1 đến 500.000.000 theo BR-MAU-22: ERR-MAU-01 |
| 2 | Ghi chú | Văn bản | O | (trống) | Tối đa 500 ký tự |

SCR-MAU-09 Báo cáo tháng:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tháng | Tháng | M | Tháng hiện tại | Không sau tháng hiện tại |

## 7. API

<!-- sdlc:table declares=API -->
| Mã | Tên | Bên gọi | Bên cung cấp | Đặc tả ở | FR | Pha |
|---|---|---|---|---|---|---|
| API-MAU-01 | Tạo giao dịch | Ứng dụng ngân hàng | Hệ thống lõi | Mục 7.1 | FR-MAU-02 | 1 |
| API-MAU-02 | Lấy báo cáo tháng | Ứng dụng ngân hàng | Hệ thống báo cáo | Mục 7.1 | FR-MAU-03 | 1 |

### 7.1. Đầu vào, đầu ra của API-MAU-01

Đầu vào của API-MAU-01:

| Tham số | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| soTien | Số | M | Số tiền giao dịch |

Đầu ra của API-MAU-01:

| Tham số | Kiểu | Mô tả |
|---|---|---|
| maGiaoDich | Chuỗi | Mã giao dịch được tạo |

## 8. Sơ đồ

### 8.1. Quy trình nhập giao dịch

```mermaid
flowchart TD
  A[Nhập số tiền] --> B{Hợp lệ?}
  B -->|Có| C[Gửi giao dịch]
  B -->|Không| D[Báo lỗi]
```

### 8.2. Tuần tự tạo giao dịch

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant S as Hệ thống
  U->>S: Gửi giao dịch
  S-->>U: Mã giao dịch
```

### 8.3. Trạng thái giao dịch

```mermaid
stateDiagram-v2
  [*] --> Nhap
  Nhap --> DaGui
  DaGui --> [*]
```

### 8.4. Use case giao dịch

```mermaid
flowchart LR
  NV((Giao dịch viên)) --> UC1([Nhập giao dịch])
  NV --> UC2([Xem báo cáo tháng])
```
