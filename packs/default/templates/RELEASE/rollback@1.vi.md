---
sdlc: 1
id: REL-RB-MAU
type: RELEASE
stage: 7
title: Kế hoạch rollback
language: vi
version: "0.1"
template: rollback@1
---
# Kế hoạch rollback

Kế hoạch quay lui bản phát hành. Template `rollback@1` của gói miền mặc định; biên bản diễn tập
rollback ghi trên màn hình diễn tập.

> Hướng dẫn chung: thay mọi dòng "Hướng dẫn" bằng nội dung thật; mục không áp dụng thì ghi "Không có"
> kèm lý do, không xóa tiêu đề. Không ghi mật khẩu, khóa hay mã truy cập: chỉ ghi tên tham chiếu tới kho
> bí mật (`secretRef`).

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|

## 1. Điều kiện kích hoạt

> Hướng dẫn: mỗi điều kiện đo được (tỷ lệ lỗi, thời gian phản hồi, chức năng chính không dùng được)
> kèm ngưỡng và thời gian quan sát.

| Điều kiện | Ngưỡng | Thời gian quan sát | Nguồn số liệu |
|---|---|---|---|

## 2. Các bước

> Hướng dẫn: các bước quay lui theo thứ tự, lệnh cụ thể, người làm, cách kiểm tra sau mỗi bước.

| Thứ tự | Bước | Lệnh hoặc công việc | Người làm | Kiểm tra |
|---|---|---|---|---|

## 3. Thời gian dự kiến

> Hướng dẫn: tổng thời gian quay lui dự kiến, bằng phút.

## 4. Người quyết định

> Hướng dẫn: vai trò quyết định quay lui và người thay thế khi vắng.

## 5. Dữ liệu

> Hướng dẫn: cách giữ hoặc phục hồi dữ liệu ghi sau khi triển khai bản lỗi.
