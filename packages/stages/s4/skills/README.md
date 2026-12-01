# Skill của giai đoạn 4

Skill của các tác tử giai đoạn 4 (bộ quy chuẩn giao diện, thiết kế màn hình và prototype, sửa một màn
hình, review), theo bố cục `packages/stages/s4/skills/<thư mục>/SKILL.md` ở mục 4.1 của DDD tổng quan
và bảng tác tử ở mục 2.3 của DDD-04.

| Thư mục | Tác tử | Việc |
|---|---|---|
| `design-tokens/` | `tokens` | Soạn `tokens.json` (nhóm color, typography, spacing, thành phần dùng lại); `tokens.css` do phần mềm sinh (FR-S4-01) |
| `screen-design/` | `compose` | Luồng màn hình theo UC, prototype HTML tĩnh đủ trạng thái của từng SCR, mỗi SCR một đơn vị (FR-S4-02 đến FR-S4-06) |
| `screen-revise/` | `revise` | Sửa một màn hình bằng lời, chỉ trong thư mục của SCR và dòng của nó trong `screens.yaml` (FR-S4-10) |
| `review-s4/` | `review` | Rà soát ảnh chụp và thông báo lỗi khi nộp cổng 4, gắn cờ CHK-S4-09, CHK-S4-10 |

Phạm vi ghi và điều kiện trước của từng tác tử nằm ở `src/agents.ts` và `src/revise.ts`; quy ước tệp
màn hình kiểm ở `src/import.ts`. Phần mềm kiểm lại sau mỗi đơn vị, skill chỉ nhắc để tác tử khỏi bị
loại đơn vị.

## Quy tắc nội dung

- Không có tên mô hình, cách kết nối hay tên nhà cung cấp mô hình (FR-AIC-11).
- Không có tên tổ chức, template hay tài liệu nội bộ của tổ chức (NFR-08).
- `skills.test.ts` quét thư mục này cho hai quy tắc trên; danh sách từ cấm nằm trong test.
