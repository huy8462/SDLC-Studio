---
sdlc: 1
id: SRS-LIB
type: SRS
stage: 2
title: Đặc tả thư viện sách của trường học (dự án mẫu)
language: vi
version: "0.1"
parent: BRD-LIB
---
# SRS-LIB. Đặc tả thư viện sách của trường học (dự án mẫu)

Bản rút gọn của dự án mẫu; có lỗi truy vết cài sẵn để chấm bộ đề.

## 1. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Nguồn | Pha |
|---|---|---|---|
| FR-LIB-01 | Thủ thư thêm, sửa, ẩn một đầu sách | BRQ-LIB-01 | 0 |
| FR-LIB-02 | Học sinh mượn tối đa 3 cuốn cùng lúc | BRQ-LIB-02 | 0 |
| FR-LIB-03 | Thủ thư ghi nhận sách được trả | BRQ-LIB-02 | 0 |
| FR-LIB-04 | Hệ thống lập nhanh báo cáo sách quá hạn theo lớp | BRQ-LIB-03 | 0 |
| FR-LIB-02 | Học sinh gia hạn một lần, thêm 7 ngày | BRQ-LIB-02 | 0 |
| FR-LIB-05 | Hệ thống gửi thư nhắc trước hạn trả 2 ngày | (chưa có) | 0 |

## 2. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | FR |
|---|---|---|
| BR-LIB-01 | Một học sinh không mượn quá 3 cuốn chưa trả | FR-LIB-02 |
| BR-LIB-02 | Sách quá hạn là sách chưa trả sau 14 ngày kể từ ngày mượn | FR-LIB-04 |

## 3. Use case

<!-- sdlc:item code=UC-1.1 -->
### UC-1.1. Mượn sách

Thực hiện FR-LIB-02 theo BR-LIB-01. Khi học sinh đã mượn đủ số cuốn, hệ thống từ chối theo
BRQ-LIB-09.
