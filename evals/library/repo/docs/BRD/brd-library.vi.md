---
sdlc: 1
id: BRD-LIB
type: BRD
stage: 1
title: Thư viện sách của trường học (dự án mẫu)
language: vi
version: "0.1"
---
# BRD-LIB. Thư viện sách của trường học (dự án mẫu)

Dự án mẫu của bộ đề đánh giá. Mọi tên người, tổ chức và số liệu đều là dữ liệu mẫu.

## 1. Bối cảnh

Một trường học muốn thay sổ mượn sách giấy bằng một ứng dụng nhỏ: thủ thư ghi nhận sách, học sinh
mượn và trả sách, nhà trường xem báo cáo sách quá hạn và các vấn đề tồn đọng.

## 2. Mục tiêu kinh doanh

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu |
|---|---|
| BO-01 | Giảm thời gian ghi mượn trả của thủ thư |
| BO-02 | Giảm số sách quá hạn không được nhắc |

## 3. Yêu cầu nghiệp vụ

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO |
|---|---|---|
| BRQ-LIB-01 | Thủ thư quản lý danh mục sách | BO-01 |
| BRQ-LIB-02 | Học sinh mượn và trả sách | BO-01 |
| BRQ-LIB-03 | Nhà trường xem báo cáo sách quá hạn | BO-02 |
