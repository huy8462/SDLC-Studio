---
sdlc: 1
id: SRS-01
type: SRS
stage: 2
title: Đặc tả của dự án mẫu nhỏ
language: vi
version: "0.1"
parent: BRD-01
---
# SRS-01. Đặc tả của dự án mẫu nhỏ

## 1. Yêu cầu chức năng

Thực hiện BRQ-COR-01 đến 03 của BRD. Xem thêm FR-PRJ-99.

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Nguồn | Pha |
|---|---|---|---|
| FR-PRJ-01 | Tạo dự án | BRQ-COR-01 | 0 |
| FR-PRJ-02 | Sửa dự án | BRQ-COR-01 | 0 |
| FR-PRJ-03 | Kiểm tra truy vết | BRQ-COR-02 | 1 |
| FR-PRJ-01 | Khai báo trùng | BRQ-COR-02 | 0 |
| FR-PRJ-04 | Không có nguồn | (không có) | 0 |

## 2. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | FR |
|---|---|---|
| BR-PRJ-01 | Tên dự án là duy nhất | FR-PRJ-01, FR-PRJ-02 |

## 3. Use case

<!-- sdlc:item code=UC-1.1 -->
### UC-1.1. Tạo dự án

Thực hiện FR-PRJ-01 theo BR-PRJ-01.
