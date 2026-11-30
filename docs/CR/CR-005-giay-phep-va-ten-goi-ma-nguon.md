# Yêu cầu thay đổi số 5. Chốt giấy phép và thống nhất tên gói mã nguồn giữa TSD và DDD

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 5 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, khi lập kế hoạch triển khai chi tiết (mục 12 của kế hoạch tổng quan, dòng 2 và dòng 6) |
| Trạng thái | Đã duyệt và đã áp dụng. Chủ sản phẩm chọn "Ký, đồng ý đề xuất mục 12" ngày 29/11/2026 |
| Người soạn | Claude |

## 1. Nội dung

| STT | Thay đổi | Trước | Sau |
|---|---|---|---|
| 1 | Giấy phép mã nguồn mở (Open item 16) | Apache-2.0 (chờ xác nhận) | Apache-2.0, đã chốt |
| 2 | Gói mã nguồn của CMP-01 ở mục 6 của TSD | `packages/core/docs` | `packages/core/docstore` |
| 3 | Gói mã nguồn của CMP-09 ở mục 6 của TSD | `packages/core/locale` | `packages/core/i18n` |

Lý do của dòng 2 và 3: mục 4.1 của DDD tổng quan, mục 8 của DDD tổng quan và kế hoạch triển khai đều dùng `docstore` và `i18n`; TSD ghi tên khác cho cùng hai thư mục.

## 2. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, giao diện, tích hợp, dữ liệu, cổng | Không đổi |
| Kiến trúc | Không đổi thành phần; chỉ đổi tên thư mục của hai gói trong bảng CMP |
| Mã nguồn | Chưa có mã nguồn nên không phải đổi tên thư mục nào |

## 3. Tài liệu đã cập nhật

| Tài liệu | Bản cũ | Bản mới | Thay đổi |
|---|---|---|---|
| TSD | 0.4 | 0.5 | Mục 2 dòng 4; mục 6 dòng CMP-01 và CMP-09; bảng ghi nhận thay đổi |

Chưa cập nhật trong yêu cầu thay đổi này: câu "(chờ xác nhận, Open item 16)" ở NFR-08 của SRS tổng quan, ở ADR-022 của sổ ADR và danh sách Open item của SRS tổng quan. Các chỗ đó sẽ được sửa khi tệp LICENSE vào repo ở TSK-001. Đã sửa ở TSK-001 ngày 29/11/2026: SRS tổng quan bản 0.7, sổ ADR bản 0.3.
