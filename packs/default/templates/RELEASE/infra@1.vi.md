---
sdlc: 1
id: REL-HT-MAU
type: RELEASE
stage: 7
title: Mô tả hạ tầng
language: vi
version: "0.1"
template: infra@1
---
# Mô tả hạ tầng

Mô tả hạ tầng của dự án theo từng môi trường. Template `infra@1` của gói miền mặc định; tác tử
`compose` soạn theo skill `infra-release`. Tệp mô tả dạng mã đặt trong `docs/RELEASE/infra/<môi trường>/`.

> Hướng dẫn chung: thay mọi dòng "Hướng dẫn" bằng nội dung thật; mục không áp dụng thì ghi "Không có"
> kèm lý do, không xóa tiêu đề. Không ghi mật khẩu, khóa hay mã truy cập: chỉ ghi tên tham chiếu tới kho
> bí mật (`secretRef`).

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|

## 1. Môi trường

> Hướng dẫn: mỗi môi trường của `environments.yaml` một dòng: tên, loại, địa chỉ, cấu hình (máy, CPU,
> bộ nhớ), dữ liệu mẫu hay dữ liệu thật, tham chiếu bí mật.

| Môi trường | Loại | Địa chỉ | Cấu hình | Dữ liệu | Tham chiếu bí mật |
|---|---|---|---|---|---|

## 2. Bảng triển khai

> Hướng dẫn: mỗi CMP của TSD đúng một dòng; cột "Triển khai tại" ghi môi trường, máy hoặc khối triển
> khai và tệp mô tả dạng mã. `checkInfra` báo CMP thiếu dòng hoặc CMP không có trong TSD.

| Mã | Tên | Triển khai tại | Tệp mô tả |
|---|---|---|---|

## 3. Công nghệ lúc chạy

> Hướng dẫn: mỗi công nghệ có vai trò lúc chạy trong bảng công nghệ của TSD một dòng, phiên bản chính
> trùng TSD. Không thêm công nghệ ngoài TSD; cần thêm thì đề xuất thay đổi TSD trước.

| Công nghệ | Phiên bản | Vai trò lúc chạy | Môi trường |
|---|---|---|---|

## 4. Mạng, cổng và lưu trữ

> Hướng dẫn: cổng mở, giao thức, nơi lưu dữ liệu và sao lưu của từng môi trường.

## 5. Điểm mở

> Hướng dẫn: chỗ TSD thiếu, mơ hồ hay mâu thuẫn với môi trường đã khai báo.
