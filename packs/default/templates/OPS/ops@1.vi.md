---
sdlc: 1
id: OPS-VH-MAU
type: OPS
stage: 8
title: Tài liệu vận hành
language: vi
version: "0.1"
template: ops@1
---
# Tài liệu vận hành

Tài liệu vận hành của sản phẩm. Template `ops@1` của gói miền mặc định: 8 mục cố định (FR-S8-01).

> Hướng dẫn chung: mỗi việc vận hành là một mục OPS (chỉ thị `sdlc:item code=OPS-nn` trước tiêu đề),
> nằm dưới một trong 8 mục. Mục loại thao tác có bảng bước sau `sdlc:steps` và bảng bước quay lui sau
> `sdlc:rollback`; mỗi bước ghi lệnh trong mã nội dòng hoặc tên màn hình, nút trong dấu ngoặc kép
> (FR-S8-14). Không ghi mật khẩu, khóa hay mã truy cập: chỉ ghi tên tham chiếu tới kho bí mật.

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|

## 1. Tổng quan và sơ đồ triển khai

> Hướng dẫn: thành phần chạy ở đâu, cổng mạng, nơi lưu dữ liệu, sơ đồ triển khai lấy từ TSD.

## 2. Khởi động và dừng

> Hướng dẫn: mục OPS loại thao tác cho khởi động, dừng, khởi động lại.

<!-- sdlc:item code=OPS-01 -->
### Khởi động máy chủ

| Thuộc tính | Giá trị |
|---|---|
| Loại | Thao tác |
| Điều kiện áp dụng | Hướng dẫn: khi nào làm |
| CMP liên quan | Hướng dẫn: mã CMP |
| Cảnh báo liên quan | Không |

<!-- sdlc:steps -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Hướng dẫn: chạy `lệnh` | Hướng dẫn: kết quả |

<!-- sdlc:rollback -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Hướng dẫn: chạy `lệnh` | Hướng dẫn: kết quả |

## 3. Cấu hình

> Hướng dẫn: tham số cấu hình, nơi đặt, giá trị mặc định, cách đổi an toàn.

## 4. Sao lưu và phục hồi

> Hướng dẫn: lịch sao lưu, nơi lưu bản sao, mục OPS loại thao tác cho phục hồi.

## 5. Triển khai và rollback

> Hướng dẫn: cài đặt lần đầu, nâng cấp, quay lui; tham chiếu kế hoạch rollback của giai đoạn 7.

## 6. Công việc định kỳ

> Hướng dẫn: việc hằng ngày, hằng tuần, hằng tháng và người làm.

## 7. Giám sát và cảnh báo

> Hướng dẫn: chỉ số theo dõi; mỗi cảnh báo khai báo trên màn hình cảnh báo có một mục OPS xử lý.

## 8. Liên hệ và phân cấp xử lý

> Hướng dẫn: đầu mối, thời gian phản hồi, cấp xử lý khi sự cố kéo dài.
