---
sdlc: 1
id: BRD-MAU
type: BRD
stage: 1
title: Tên dự án
language: vi
version: "0.1"
template: brd@1
---
# BRD-MAU. Tên dự án

Tài liệu yêu cầu nghiệp vụ (BRD). Template `brd@1` của gói miền mặc định.

> Hướng dẫn chung: thay mọi dòng "Hướng dẫn" và dòng mẫu bằng nội dung thật; mục không áp dụng thì
> ghi "Không có" kèm lý do, không xóa tiêu đề. Mã trong các dòng mẫu (BO-01, BRQ-01) chỉ để minh họa
> định dạng; khi soạn, dùng mã do phần mềm cấp. Ba trạng thái thông tin: không ghi chú là đã xác
> nhận; "(đề xuất)" là người soạn đề xuất; "(chờ xác nhận, Open item n)" là còn chờ quyết định ở
> mục 13.

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-MAU |
| Phiên bản | 0.1 |
| Trạng thái | Bản nháp |
| Chủ sản phẩm | Tên người |
| Tài liệu đầu vào | Phiếu ý tưởng, báo cáo nghiên cứu thị trường |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/01/2027 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo dự án | 0.1 |

## 1. Tóm tắt điều hành

> Hướng dẫn: một trang đọc được độc lập. Vấn đề cần giải quyết, giải pháp đề xuất ở mức nghiệp vụ,
> mục tiêu chính (mã BO), phạm vi pha đầu, chi phí và lợi ích ước tính, quyết định cần phê duyệt.

## 2. Bối cảnh và vấn đề

> Hướng dẫn: hiện trạng (quy trình, công cụ, số liệu đo được kèm nguồn); vấn đề, nguyên nhân, hệ
> quả; vì sao phải giải quyết bây giờ. Số liệu thị trường dẫn tới báo cáo nghiên cứu thị trường.

## 3. Tầm nhìn và mục tiêu kinh doanh

### 3.1. Tầm nhìn

> Hướng dẫn: một đến ba câu mô tả trạng thái mong muốn khi sản phẩm thành công.

### 3.2. Mục tiêu kinh doanh

> Hướng dẫn: mỗi mục tiêu đo được, có chỉ số và ngưỡng; không dùng từ mơ hồ.

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Giảm thời gian xử lý một yêu cầu của khách hàng | Thời gian trung bình từ lúc nhận tới lúc đóng yêu cầu | Từ 3 ngày xuống tối đa 1 ngày sau 6 tháng vận hành |

## 4. Các bên liên quan

> Hướng dẫn: bảng các bên liên quan và người dùng mục tiêu.

| Bên liên quan | Vai trò | Mối quan tâm chính | Mức ảnh hưởng |
|---|---|---|---|
| Người dùng cuối | Dùng sản phẩm hằng ngày | Thao tác ít bước, kết quả đúng | Cao |

## 5. Phạm vi

### 5.1. Trong phạm vi

> Hướng dẫn: đơn vị, nhóm người dùng, quy trình, hệ thống liên quan thuộc phạm vi.

### 5.2. Ngoài phạm vi

> Hướng dẫn: những gì giải pháp không làm, kèm lý do.

### 5.3. Phạm vi theo pha

> Hướng dẫn: bảng này là gốc của cột Pha ở mọi bảng sau.

| Pha | Nội dung | Điều kiện kết thúc |
|---|---|---|
| 1 | Nội dung pha đầu | Điều kiện đo được |

## 6. Quy trình nghiệp vụ tổng quan

> Hướng dẫn: luồng hiện tại và luồng mong muốn ở mức nghiệp vụ, theo tác nhân; mỗi quyết định có đủ
> nhánh. Vẽ bằng khối `mermaid` đặt sau chỉ thị `sdlc:diagram`.

<!-- sdlc:diagram type=flow ref=BRD-MAU -->
```mermaid
flowchart LR
    A[Khách hàng gửi yêu cầu] --> B{Đủ thông tin?}
    B -- Có --> C[Nhân viên xử lý]
    B -- Không --> D[Hệ thống yêu cầu bổ sung]
    D --> A
    C --> E[Đóng yêu cầu]
```

## 7. Yêu cầu nghiệp vụ

> Hướng dẫn: mỗi BRQ một ý, nêu điều nghiệp vụ cần đạt, không nêu giải pháp kỹ thuật; dẫn ít nhất
> một BO; ưu tiên thuộc Bắt buộc, Nên có, Tùy chọn; pha lấy từ mục 5.3.

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-01 | Khách hàng theo dõi được trạng thái yêu cầu của mình mà không cần gọi điện | BO-01 | Bắt buộc | 1 |

## 8. Ràng buộc

> Hướng dẫn: ràng buộc về quy định, ngân sách, thời hạn, công nghệ bắt buộc, dữ liệu; mỗi dòng một
> ý, nêu nguồn của ràng buộc.

| Mã | Ràng buộc | Nguồn |
|---|---|---|
| RB-01 | Dữ liệu cá nhân của khách hàng lưu trong nước | Quy định về bảo vệ dữ liệu cá nhân |

## 9. Giả định

> Hướng dẫn: điều được coi là đúng khi lập tài liệu; ghi người xác nhận hoặc điểm mở.

| Mã | Giả định | Trạng thái |
|---|---|---|
| GD-01 | Người dùng cuối có kết nối mạng ổn định khi thao tác | (đề xuất) |

## 10. Rủi ro

| Mã | Rủi ro | Khả năng | Ảnh hưởng | Cách giảm thiểu |
|---|---|---|---|---|
| RR-01 | Dữ liệu cũ không đủ chất lượng để chuyển sang hệ thống mới | Trung bình | Cao | Khảo sát và làm sạch dữ liệu trước pha 1 |

## 11. Tiêu chí thành công

> Hướng dẫn: tiêu chí nghiệm thu đo được, dẫn tới BO.

| STT | Tiêu chí | Cách đo | BO |
|---|---|---|---|
| 1 | Thời gian xử lý trung bình tối đa 1 ngày | Báo cáo vận hành tháng thứ 6 | BO-01 |

## 12. Thuật ngữ

| Thuật ngữ | Giải thích |
|---|---|
| BRD | Tài liệu yêu cầu nghiệp vụ |

## 13. Điểm mở

| Số | Nội dung cần quyết định | Phương án đề xuất | Người quyết định | Hạn |
|---|---|---|---|---|
| 1 | Câu hỏi còn mở | Phương án và lý do | Tên người | 01/01/2027 |

## 14. Phê duyệt

| Vai trò | Họ tên | Ngày | Ý kiến |
|---|---|---|---|
| Chủ sản phẩm | Tên người | | |
