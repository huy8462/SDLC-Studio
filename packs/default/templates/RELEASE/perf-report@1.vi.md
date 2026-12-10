---
sdlc: 1
id: REL-HN-MAU
type: RELEASE
stage: 7
title: Báo cáo hiệu năng
language: vi
version: "0.1"
template: perf-report@1
---
# Báo cáo hiệu năng

Báo cáo kiểm thử hiệu năng theo NFR. Template `perf-report@1` của gói miền mặc định; bảng kết quả
được sinh từ kết quả đo (`PerfResult`) trên màn hình hiệu năng.

> Hướng dẫn chung: thay mọi dòng "Hướng dẫn" bằng nội dung thật; mục không áp dụng thì ghi "Không có"
> kèm lý do, không xóa tiêu đề. Không ghi mật khẩu, khóa hay mã truy cập: chỉ ghi tên tham chiếu tới kho
> bí mật (`secretRef`).

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|

## 1. Phạm vi

> Hướng dẫn: NFR hiệu năng được đo, bản build, môi trường và cấu hình môi trường lúc đo.

## 2. Kịch bản tải

> Hướng dẫn: mỗi kịch bản trong `docs/RELEASE/perf/` một dòng: NFR, tải mục tiêu, thời gian, chỉ số.

| NFR | Tệp kịch bản | Tải mục tiêu | Thời gian | Chỉ số |
|---|---|---|---|---|

## 3. Kết quả

> Hướng dẫn: bảng sinh từ kết quả đo, không sửa tay.

| NFR | Chỉ số | Phép so | Ngưỡng | Giá trị đo | Đạt | Bản build | Môi trường |
|---|---|---|---|---|---|---|---|

## 4. NFR không đạt

> Hướng dẫn: mỗi NFR không đạt ghi DEF hoặc CR đã tạo và hướng xử lý.
