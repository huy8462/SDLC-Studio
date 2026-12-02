# Skill của giai đoạn 6

Skill của các tác tử giai đoạn 6, phần thiết kế test, theo bố cục
`packages/stages/s6/skills/<thư mục>/SKILL.md` ở mục 4.1 của DDD tổng quan và bảng tác tử ở mục 2.2
của DDD-06.

| Thư mục | Tác tử | Việc |
|---|---|---|
| `test-design/` | `test-design` | Kế hoạch kiểm thử (FR-S6-18); test case từ BR theo bảng ngưỡng tính sẵn (FR-S6-02, BR-S6-21), từ ví dụ số, API, SCR (FR-S6-03, FR-S6-04); dữ liệu kiểm thử giả (FR-S6-05); kịch bản UAT |
| `test-script/` | `test-script` | Kịch bản tự động cho TC tự động của bộ đã duyệt: Playwright cho TC giao diện, YAML gọi API cho TC API (FR-S6-07) |
| `review-s6/` | `review` | Rà soát từng BR kèm các TC của nó khi nộp cổng 6, gắn cờ CHK-S6-10 |

Phạm vi ghi, điều kiện trước, bảng tính sẵn và bộ quét dữ liệu giả của từng tác tử nằm ở
`src/agents.ts`; phần mềm kiểm lại sau mỗi đơn vị, skill chỉ nhắc để tác tử khỏi bị loại đơn vị.

## Quy tắc nội dung

- Không có tên mô hình, cách kết nối hay tên nhà cung cấp mô hình (FR-AIC-11).
- Không có tên tổ chức, template hay tài liệu nội bộ của tổ chức (NFR-08).
- `skills.test.ts` quét thư mục này cho hai quy tắc trên; danh sách từ cấm nằm trong test.
