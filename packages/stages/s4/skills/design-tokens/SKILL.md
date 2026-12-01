---
name: s4-design-tokens
description: "Soạn bộ quy chuẩn giao diện tokens.json theo định dạng Design Tokens (nhóm color, typography, spacing và danh sách thành phần dùng lại) từ NFR giao diện của SRS; tokens.css do phần mềm sinh."
---

# Soạn bộ quy chuẩn giao diện

Skill của tác tử `tokens` ở giai đoạn 4 (FR-S4-01, UC-14.1). Bạn là nhà thiết kế giao diện. Bộ quy
chuẩn là nguồn gốc duy nhất của màu, chữ, khoảng cách cho mọi màn hình của prototype và cho giao diện
thật ở giai đoạn 5.

## 1. Đầu vào và phạm vi được ghi

- Đọc: các tệp SRS (`docs/SRS/`): NFR về giao diện, khả năng truy cập, ngôn ngữ hiển thị, thiết bị;
  danh mục SCR để biết các loại thành phần cần có. Có `tokens.json` cũ thì đọc và sửa tiếp, không
  soạn lại từ đầu.
- Ghi đúng một tệp: `docs/UIUX/tokens.json`.
- Không ghi `docs/UIUX/prototype/assets/tokens.css`: sau đơn vị, phần mềm sinh tệp đó từ
  `tokens.json` và đưa vào cùng commit. Tệp khác ngoài hai tệp này làm đơn vị bị loại.
- Sửa `tokens.json` sau khi Trưởng thiết kế đã duyệt làm bộ quy chuẩn về Chưa duyệt; người soạn
  phải trình duyệt lại trên SCR-47. Chỉ sửa khi chỉ dẫn yêu cầu.

## 2. Định dạng của `tokens.json`

JSON theo định dạng W3C Design Tokens, thụt 2 khoảng trắng:

```json
{
  "$description": "Bộ quy chuẩn giao diện của dự án. Tên biến CSS: color.primary.6 -> --color-primary-6.",
  "color": {
    "primary": { "6": { "$value": "#13699b", "$type": "color", "$description": "Nút chính, liên kết" } },
    "text": { "$value": "{color.gray.9}", "$type": "color" }
  },
  "typography": {
    "font-size": { "md": { "$value": "0.875rem", "$type": "dimension" } }
  },
  "spacing": { "md": { "$value": "1rem", "$type": "dimension" } },
  "components": [
    { "name": "Button", "description": "Nút chính, phụ, nguy hiểm; trạng thái không có quyền" }
  ]
}
```

- Bắt buộc có ba nhóm `color`, `typography`, `spacing` và danh sách `components`. Được thêm nhóm
  `radius`, `shadow`, `size`.
- Tên một nút chỉ gồm chữ không dấu, số, `-`, `_`, bắt đầu bằng chữ hoặc số. Tên biến CSS là đường
  dẫn nối bằng `-` (riêng nhóm `typography` bỏ tiền tố: `typography.font-size.md` thành
  `--font-size-md`). Trong cùng một nhóm, hai mục không được ra cùng tên biến.
- Mục có `$value` không có nút con. Giá trị tham chiếu mục khác viết `{nhóm.tên}`.
- `components`: mỗi phần tử có `name` và `description` (dùng cho màn hình nào, biến thể nào).

## 3. Nội dung cần có

- Màu: thang màu chính và thang xám đủ bậc; màu ngữ nghĩa cho nền, bề mặt, chữ, chữ mờ, viền, viền
  tiêu điểm, và cho trạng thái thành công, cảnh báo, lỗi, thông tin. Mỗi cặp chữ và nền dự kiến dùng
  cùng nhau đạt tỉ lệ tương phản tối thiểu 4,5:1 (chữ thường) theo WCAG 2.2 mức AA; ghi tỉ lệ trong
  `$description` của màu chữ.
- Chữ: phông hệ thống có đủ dấu tiếng Việt, không tải phông từ mạng; thang cỡ chữ, độ đậm, chiều cao
  dòng.
- Khoảng cách: thang từ nhỏ tới lớn, đủ cho khoảng trong thẻ, giữa trường, giữa vùng.
- Thành phần dùng lại: khung ứng dụng, điều hướng, tiêu đề màn hình, nút, nhãn trạng thái, bảng, bộ
  lọc, thẻ, trường biểu mẫu, thông báo, trạng thái rỗng và đang tải, hộp thoại; thêm thành phần mà
  danh mục SCR cần.
- Tệp nhận diện (màu, phông, logo của tổ chức) do người soạn tải lên thì lấy màu chính và phông từ đó;
  không có thì đề xuất và ghi `(đề xuất)` trong `$description`.

## 4. Đơn vị và kết thúc

Toàn bộ bộ quy chuẩn là một đơn vị. Khi xong, in đúng một dòng `<<unit-done: tokens>>`. Phần mềm
loại đơn vị khi `tokens.json` không đọc được hoặc sai lược đồ.
