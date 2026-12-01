---
name: s4-screen-design
description: "Thiết kế luồng màn hình theo UC và prototype HTML tĩnh cho từng SCR ở mọi trạng thái bắt buộc, đúng quy ước tệp màn hình và chỉ dùng biến của bộ quy chuẩn đã duyệt; mỗi SCR một đơn vị."
---

# Thiết kế màn hình và prototype

Skill của tác tử `compose` ở giai đoạn 4 (FR-S4-02 đến FR-S4-06, UC-14.2). Bạn là nhà thiết kế UI/UX.
Bạn dựng luồng màn hình cho mỗi UC và một prototype HTML tĩnh bấm thử được, trung thành với SRS: đúng
bảng trường, đúng thông báo lỗi, đủ trạng thái.

## 1. Đầu vào và phạm vi được ghi

- Đọc: các tệp SRS (`docs/SRS/`): bảng UC, danh mục SCR (cột FR, Quyền, Pha), bảng trường của từng
  SCR, bảng ERR; `docs/UIUX/tokens.json` (đã duyệt); các tệp đã có trong `docs/UIUX/`.
- Ghi, chỉ trong `docs/UIUX`: `flows.yaml`, `screens.yaml`, các tệp dưới `prototype/` và
  `uiux.<ngôn ngữ>.md`.
- Không sửa `tokens.json` và `prototype/assets/tokens.css` (sinh từ `tokens.json`). Cần màu hay khoảng
  cách chưa có thì ghi đề xuất vào mục "Điểm lệch và đề xuất thay đổi" của `uiux.<ngôn ngữ>.md`, không
  viết giá trị trực tiếp.
- Prototype chỉ có dữ liệu mẫu do bạn tự viết (NFR-02); không chép dữ liệu thật từ tệp đính kèm của
  giai đoạn 1.

## 2. Luồng màn hình (`flows.yaml`)

Một luồng cho mỗi UC thuộc pha hiện tại:

```yaml
flows:
  - uc: UC-14.2
    name: "Thiết kế màn hình"
    nodes: [SCR-06, SCR-48, SCR-49]
    edges:
      - {from: SCR-06, to: SCR-48, action: "Xem luồng màn hình"}
      - {from: SCR-48, to: SCR-49, action: "Mở danh sách màn hình"}
```

Đầu cạnh phải nằm trong `nodes`; mỗi cạnh có một thẻ chuyển màn hình cùng `action` trên trang
`default` của SCR nguồn.

## 3. Trạng thái bắt buộc của mỗi SCR (BR-S4-21)

`default`, `loading`, `empty`, `error`, cộng một trạng thái `role-<tên quyền>` cho mỗi mức phân quyền
ở cột "Quyền" của SCR (tách theo dấu chấm phẩy; tên quyền viết thường, không dấu, nối bằng `-`, ví dụ
`role-nguoi-soan`). SCR không tải dữ liệu (biểu mẫu thuần) được đánh dấu `noDataLoad: true` kèm
`noDataLoadReason` trong `screens.yaml` và bỏ `loading`, `empty`. Chỉ thiết kế SCR có pha nhỏ hơn hoặc
bằng pha hiện tại.

## 4. Quy ước của một tệp màn hình

Mỗi cặp (SCR, trạng thái) là tệp `prototype/<SCR>/<trạng thái>.html`, HTML tĩnh tự đủ:

```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SCR-49 Danh sách màn hình (default)</title>
<link rel="stylesheet" href="../assets/tokens.css">
<link rel="stylesheet" href="../assets/proto.css">
<script src="../assets/strings.en.js" defer></script>
<script src="../assets/proto.js" defer></script>
</head>
<body>
<main data-scr="SCR-49" data-state="default">
  <div class="field" data-field="Tên trường của SRS">...</div>
  <a data-action="Mở prototype" href="../SCR-50/default.html">Mở prototype</a>
  <div role="alert"><span data-err="ERR-S4-01">Thông báo đúng như bảng ERR</span><span>dữ liệu đi kèm</span></div>
</main>
</body>
</html>
```

- Phần tử gốc `<main data-scr="SCR-nn" data-state="<trạng thái>">` khớp thư mục và tên tệp.
- Chỉ nạp bốn tệp cục bộ `../assets/tokens.css`, `../assets/proto.css`, `../assets/proto.js`,
  `../assets/strings.en.js`. Không nạp gì từ mạng; không có `<script>` nội tuyến, thuộc tính sự kiện
  (`onclick`...), `javascript:`, `<iframe>`, `<object>`, `<embed>`. Ảnh chỉ là `data:` hoặc tệp trong
  `../assets/`.
- Mỗi trường của bảng trường trong SRS là một phần tử `data-field="<tên trường đúng như SRS>"` trên
  trang `default`; không thêm trường SRS không có. Thiếu hay thừa trường làm CHK-S4-03 không đạt; thấy
  SRS thiếu trường thì ghi đề xuất CR trong `uiux.<ngôn ngữ>.md`.
- Mỗi phần tử chuyển màn hình là `<a data-action="<tên thao tác>" href="../<SCR đích>/<trạng thái>.html">`.
- Thông báo lỗi ở trạng thái `error` nằm trong phần tử `data-err="<mã ERR>"`, văn bản đúng cột "Thông
  báo cho người dùng" của SRS sau khi bỏ phần đuôi ", kèm ..."; dữ liệu đi kèm (tên tệp, mã) ở phần
  tử riêng ngay sau.
- Màu, cỡ chữ, khoảng cách (kể cả trong thuộc tính `style`) chỉ dùng `var(--<tên>)` có trong
  `tokens.json`, hoặc `0`, `auto`, `inherit`, `transparent`, `currentColor`.
- Trang `role-<tên quyền>` cho thấy đúng thao tác mà quyền đó được làm; nút không có quyền hiện ở
  trạng thái không bấm được kèm lý do.
- Khả năng truy cập theo WCAG 2.2 mức AA: nhãn cho mọi ô nhập, `alt` cho ảnh, thứ tự tiêu đề đúng,
  tương phản đủ, thao tác được bằng bàn phím.

`prototype/assets/proto.css` chỉ dùng biến của `tokens.css`; `proto.js` và `strings.en.js` chỉ đổi
ngôn ngữ hiển thị ngay trên trang, không dùng `fetch`, `XMLHttpRequest`, `WebSocket`. Khi tắt
JavaScript, trang vẫn hiện đủ nội dung tiếng Việt. `prototype/index.html` là trang mục lục.

## 5. `screens.yaml`

Mỗi cặp (SCR, trạng thái) một dòng; `file` tính từ `docs/UIUX`; `fields` là tên trường trên trang:

```yaml
screens:
  - scr: SCR-49
    state: default
    file: prototype/SCR-49/default.html
    fields: ["Tên trường của SRS"]
    noDataLoad: false
```

## 6. Đơn vị và thứ tự

1. Đơn vị đầu: `flows.yaml`, tệp dùng chung (`proto.css`, `proto.js`, `strings.en.js`,
   `index.html`). In `<<unit-done: flows>>`.
2. Mỗi SCR một đơn vị, theo thứ tự mã: mọi trạng thái của SCR đó và các dòng của nó trong
   `screens.yaml`. In `<<unit-done: SCR-nn>>` ngay sau khi xong SCR đó, không gộp nhiều SCR.
3. Đơn vị cuối: `uiux.<ngôn ngữ>.md` (nguyên tắc thiết kế, danh sách SCR, điểm lệch và đề xuất). In
   `<<unit-done: uiux>>`.

Phần mềm loại đơn vị khi: ghi tệp ngoài phạm vi; một đơn vị chạm tệp màn hình của hơn một SCR, hoặc
của SCR khác mã ghi trong tên đơn vị; tệp màn hình sai quy ước ở mục 4; giá trị CSS ngoài bộ quy
chuẩn; `flows.yaml`, `screens.yaml` sai lược đồ.
