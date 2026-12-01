# Skill của giai đoạn 2

Skill của các tác tử giai đoạn 2 (phân tích nghiệp vụ, SRS), theo bố cục
`packages/stages/s2/skills/<loại tác tử>/SKILL.md` ở mục 4.1 của DDD tổng quan.

| Thư mục | Tác tử | Việc |
|---|---|---|
| `brd-review/` | `brd-review` | Đánh giá bộ BRD đã ký: thiếu thông tin, mâu thuẫn, câu hỏi (FR-S2-01) |
| `scope/` | `scope` | Phạm vi theo pha và danh sách chức năng để duyệt (FR-S2-03) |
| `compose/` | `compose` | Soạn từng mục SRS theo template của gói miền |
| `rewrite/` | `rewrite` | Viết lại một mục trong phạm vi của BR-S2-22 (FR-S2-12) |
| `review/` | `review` | Rà soát SRS khi nộp cổng 2, gắn cờ CHK-S2-09, CHK-S2-10 |

## Nguồn

Nội dung được viết lại từ bộ skill SRS mà chủ sản phẩm cung cấp (TR-03, FR-S2-14):

- `compose` gộp phần quy trình soạn, quy ước mã và câu chữ, cách viết từng mục, quy tắc nghiệp vụ,
  màn hình, API của bộ skill gốc.
- `review` lấy phần truy vết và rà soát chất lượng của bộ skill gốc, thu về hai CHK loại Gắn cờ của
  giai đoạn 2; phần kiểm tất định do lõi chạy.

Khi viết lại đã: bỏ template và thuật ngữ của tổ chức cụ thể (template, hệ thống lõi, quy định của
cơ quan quản lý, ví dụ của dự án nội bộ); bỏ bước xuất DOCX, HTML vì lõi xuất bản từ tệp nguồn; bỏ
phần định dạng tệp Word; thêm định dạng tệp nguồn với chỉ thị `sdlc:table`, `sdlc:item` và khối
`sdlc-example`.

Một số ý tưởng (bộ lọc từ mơ hồ, rà soát khoảng trống, so tài liệu với bản triển khai) của bộ skill
gốc tham khảo từ bộ quy tắc OpenBA-Kit, giấy phép MIT.

## Tập lệnh Python

Bộ skill gốc có tập lệnh Python quét tệp Word. Lõi không gọi tập lệnh nào (Open item 56): phần cần
cho lõi (tính lại ví dụ số, quét từ mơ hồ, xuất DOCX) được viết lại bằng TypeScript. Tập lệnh Python
không nằm trong repo này.

## Quy tắc nội dung

- Không có tên mô hình, cách kết nối hay tên nhà cung cấp mô hình (FR-AIC-11).
- Không có tên tổ chức, template hay tài liệu nội bộ của tổ chức (NFR-08).
- `skills.test.ts` quét thư mục này cho hai quy tắc trên; danh sách từ cấm nằm trong test.
