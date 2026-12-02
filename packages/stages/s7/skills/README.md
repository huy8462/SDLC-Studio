# Skill của giai đoạn 7

Skill của các tác tử giai đoạn 7 theo bố cục `packages/stages/s7/skills/<thư mục>/SKILL.md` ở mục 4.1
của DDD tổng quan và bảng tác tử ở mục 2.2 của DDD-07.

| Thư mục | Tác tử | Việc |
|---|---|---|
| `infra-release/` | `compose` | Mô tả hạ tầng, quy trình CI/CD, kịch bản tải, kế hoạch rollback (FR-S7-01 đến FR-S7-03) |
| `review-s7/` | `review` | Rà soát hồ sơ go-live khi nộp cổng 7 (CHK-S7-09 đến CHK-S7-11) |

Phạm vi ghi, điều kiện trước và bộ quét bí mật trước mỗi đơn vị nằm ở `src/agents.ts`, `src/infra.ts`;
phần mềm kiểm lại sau mỗi đơn vị, skill chỉ nhắc để tác tử khỏi bị loại đơn vị.

## Quy tắc nội dung

- Không có tên mô hình, cách kết nối hay tên nhà cung cấp mô hình (FR-AIC-11).
- Không có tên tổ chức, template hay tài liệu nội bộ của tổ chức (NFR-08).
- `skills.test.ts` quét thư mục này cho hai quy tắc trên; danh sách từ cấm nằm trong test.
