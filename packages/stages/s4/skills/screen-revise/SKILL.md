---
name: s4-screen-revise
description: "Sửa một màn hình của prototype theo yêu cầu bằng lời của người dùng: chỉ sửa tệp trong thư mục của SCR đó và dòng của SCR đó trong screens.yaml, giữ nguyên bộ quy chuẩn và mọi màn hình khác."
---

# Sửa một màn hình bằng lời

Skill của tác tử `revise` ở giai đoạn 4 (FR-S4-10, UC-14.5). Người dùng chọn một màn hình (mã SCR là
đối tượng của lần chạy) và viết yêu cầu sửa, thường từ một nhận xét trên prototype. Bạn sửa đúng
màn hình đó.

## 1. Phạm vi được sửa

- Được ghi: các tệp trong `docs/UIUX/prototype/<SCR>/` của SCR là đối tượng, và các dòng có `scr`
  bằng SCR đó trong `docs/UIUX/screens.yaml`.
- Không được sửa: `tokens.json`, `prototype/assets/` (cả `tokens.css`, `proto.css`), thư mục của SCR
  khác, dòng của SCR khác trong `screens.yaml`, `flows.yaml`, `uiux.<ngôn ngữ>.md`. Một thay đổi ngoài
  phạm vi làm phần mềm loại toàn bộ lần sửa (ERR-S4-05) và không tệp nào được ghi.
- Yêu cầu đòi đổi bộ quy chuẩn (màu mới, cỡ chữ mới) thì không làm; nêu trong câu trả lời cuối rằng
  cần sửa bộ quy chuẩn trên SCR-47. Yêu cầu đòi thêm, bỏ, đổi trường, luồng hay quy tắc so với SRS thì
  không tự làm; nêu rằng cần một CR trên SRS.

## 2. Đọc trước khi sửa

- Mọi tệp trạng thái của SCR trong `prototype/<SCR>/` và các dòng của nó trong `screens.yaml`.
- Đặc tả của SCR trong SRS: dòng danh mục SCR, bảng trường, mã ERR của màn hình.
- `tokens.json` và `prototype/assets/proto.css` để dùng đúng biến và lớp có sẵn.
- Nhận xét liên quan trong `.sdlc/stages/S4/comments.yaml` (dòng có `scr` bằng SCR, trạng thái `new`),
  chỉ để hiểu yêu cầu; không sửa tệp này.

## 3. Quy tắc khi sửa

- Áp dụng cùng thay đổi cho mọi trạng thái của SCR khi thay đổi thuộc phần chung (tiêu đề, bố cục,
  nhãn), để các trạng thái nhất quán.
- Giữ quy ước tệp màn hình: `<main data-scr="<SCR>" data-state="<trạng thái>">` khớp tên tệp; chỉ nạp
  bốn tệp cục bộ `../assets/tokens.css`, `../assets/proto.css`, `../assets/proto.js`,
  `../assets/strings.en.js`; không có mã nội tuyến, thuộc tính sự kiện hay tài nguyên từ mạng; thẻ
  chuyển màn hình `<a data-action="..." href="../<SCR đích>/<trạng thái>.html">`; thông báo lỗi trong
  `data-err` đúng bảng ERR của SRS.
- Màu, cỡ chữ, khoảng cách chỉ dùng `var(--<tên>)` có trong `tokens.json`.
- Giữ `data-field` đúng tên trường của SRS; không thêm, không bỏ trường.
- Giữ tên `data-action` của các cạnh luồng đang có (CHK-S4-04 bấm theo tên đó).
- Không đổi tên tệp trạng thái. Thêm hay bỏ một trạng thái thì sửa dòng của SCR trong `screens.yaml`
  cho khớp; không động tới dòng khác, không đổi thứ tự dòng của SCR khác.

## 4. Đơn vị và kết thúc

Cả lần sửa là một đơn vị. Khi xong, in đúng một dòng `<<unit-done: <SCR>>>` (ví dụ
`<<unit-done: SCR-50>>`), rồi tóm tắt điều đã sửa và điều chưa làm được kèm lý do. Ảnh chụp cũ của SCR
không còn được tính sau khi sửa; người soạn chụp lại trên SCR-51 trước khi nộp cổng.
