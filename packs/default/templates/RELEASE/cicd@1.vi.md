---
sdlc: 1
id: REL-CICD-MAU
type: RELEASE
stage: 7
title: Quy trình CI/CD
language: vi
version: "0.1"
template: cicd@1
---
# Quy trình CI/CD

Quy trình tích hợp và triển khai liên tục. Template `cicd@1` của gói miền mặc định; tệp quy trình
(ví dụ `.github/workflows/*.yml` chép vào `docs/RELEASE/infra/ci/`) đi kèm tài liệu này.

> Hướng dẫn chung: thay mọi dòng "Hướng dẫn" bằng nội dung thật; mục không áp dụng thì ghi "Không có"
> kèm lý do, không xóa tiêu đề. Không ghi mật khẩu, khóa hay mã truy cập: chỉ ghi tên tham chiếu tới kho
> bí mật (`secretRef`).

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|

## 1. Các bước

> Hướng dẫn: đủ các bước theo thứ tự: lấy mã, cài phụ thuộc, kiểm tra định dạng và quy
> chuẩn, unit test, build, quét bảo mật, đóng gói, triển khai theo môi trường, kiểm tra sau triển khai.

| Thứ tự | Bước | Lệnh hoặc công việc | Điều kiện chạy | Kết quả khi lỗi |
|---|---|---|---|---|

## 2. Kích hoạt

> Hướng dẫn: sự kiện kích hoạt (đẩy nhánh, yêu cầu gộp, thẻ phiên bản, bấm tay) và nhánh áp dụng.

## 3. Triển khai theo môi trường

> Hướng dẫn: môi trường nào triển khai tự động, môi trường nào cần duyệt; production luôn cần duyệt.

## 4. Bí mật của quy trình

> Hướng dẫn: tên bí mật quy trình dùng (chỉ tên, không có giá trị) và nơi lưu.
