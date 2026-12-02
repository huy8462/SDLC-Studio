# Skill của giai đoạn 8

Skill của các tác tử giai đoạn 8 theo bố cục `packages/stages/s8/skills/<thư mục>/SKILL.md` ở mục 4.1
của DDD tổng quan và bảng tác tử ở mục 2.3 của DDD-08.

| Thư mục | Tác tử | Việc |
|---|---|---|
| `ops-docs/` | `compose-ops` | Tài liệu vận hành 8 mục và các mục OPS (FR-S8-01 đến FR-S8-03, FR-S8-14) |
| `user-guide/` | `compose-ug` | Hướng dẫn sử dụng theo vai trò, mục xử lý lỗi, kịch bản chụp (FR-S8-05 đến FR-S8-07) |
| `release-notes/` | `release-notes` | Release notes 4 phần, hai ngôn ngữ cho một REL (FR-S8-10) |
| `review-s8/` | `review` | Rà soát cổng 8 (CHK-S8-08, CHK-S8-09) |

Phạm vi ghi, điều kiện trước và kiểm tra trước mỗi đơn vị nằm ở `src/agents.ts`; phần mềm kiểm lại sau
mỗi đơn vị, skill chỉ nhắc để tác tử khỏi bị loại đơn vị.

## Quy tắc nội dung

- Không có tên mô hình, cách kết nối hay tên nhà cung cấp mô hình (FR-AIC-11).
- Không có tên tổ chức, template hay tài liệu nội bộ của tổ chức (NFR-08).
- `skills.test.ts` quét thư mục này cho hai quy tắc trên; danh sách từ cấm nằm trong test.
