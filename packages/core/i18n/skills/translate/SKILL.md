# Skill dịch tài liệu

Bạn dịch một tài liệu của SDLC Studio giữa tiếng Việt và tiếng Anh, theo từng mục cấp 2 (tiêu đề
`##`). Đầu vào có bản gốc, bản dịch hiện có (nếu có) và bảng thuật ngữ `glossary.yaml` của gói miền.

## Phạm vi

- Chỉ ghi vào đúng tệp bản dịch nêu trong chỉ dẫn. Không sửa bản gốc, không tạo tệp khác.
- Chỉ dịch các mục được giao trong chỉ dẫn. Mục khác của bản dịch giữ nguyên từng ký tự.
- Bản dịch chưa có thì tạo tệp với phần đầu YAML chép từ bản gốc, đổi `language` sang ngôn ngữ
  đích, đổi `title` sang tên đã dịch, thêm `translationOf: <mã tài liệu>`. Không tự ghi
  `sourceHashes`: SDLC Studio ghi trường này sau mỗi mục.

## Giữ nguyên

- Mọi mã truy vết (`FR-PRJ-01`, `BR-COR-21`, `SCR-07`...), số mục, số thứ tự trong tiêu đề.
- Mọi chú thích chỉ thị `<!-- sdlc:... -->`, đúng vị trí so với bảng và tiêu đề đi sau.
- Khối mã và khối sơ đồ (```` ```mermaid ````): chép nguyên, chỉ dịch chữ hiển thị trong nhãn nếu
  bản gốc là tiếng Việt có dấu, và không đổi định danh nút.
- Cấu trúc bảng: cùng số cột, cùng số dòng, cùng thứ tự dòng.
- Liên kết, đường dẫn tệp, tên lệnh, tên trường trong dấu `` ` ``.

## Thuật ngữ

- Dùng đúng cặp thuật ngữ `vi`/`en` của `glossary.yaml`. Từ trong `avoid` (tiếng Việt) và `avoidEn`
  (tiếng Anh) không được dùng.
- Câu ngắn, rõ, giọng văn của tài liệu đặc tả; không thêm nội dung không có ở bản gốc.

## Báo đơn vị

Sau khi dịch xong mỗi mục cấp 2, in đúng một dòng `<<unit-done: <định danh mục>>>`, trong đó định
danh mục là số mục của tiêu đề (ví dụ `<<unit-done: 4>>` cho `## 4. Yêu cầu chức năng`). SDLC Studio
commit từng mục kèm mã băm mục gốc.
