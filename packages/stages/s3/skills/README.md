# Skill của giai đoạn 3

Skill của các tác tử giai đoạn 3 (đánh giá kỹ thuật, TSD, DDD), theo bố cục
`packages/stages/s3/skills/<thư mục>/SKILL.md` ở mục 4.1 của DDD tổng quan và bảng tác tử ở mục 2.2
của DDD-03.

| Thư mục | Tác tử | Việc |
|---|---|---|
| `arch-options/` | `options` | Kiến trúc hiện trạng khi có mã nguồn (FR-S3-12); 2 đến 3 phương án mỗi quyết định, mức đáp ứng từng NFR (FR-S3-02) |
| `tsd/` | `compose-tsd` | Soạn TSD từng mục: sơ đồ 3 mức, CMP, công nghệ, quy tắc gán, mối đe dọa, ADR Đề xuất (FR-S3-04, FR-S3-05) |
| `ddd/` | `compose-ddd` | Soạn DDD từng CMP theo thứ tự mã, soạn tiếp từ CMP chưa có (FR-S3-14) |
| `review-s3/` | `review` | Rà soát TSD, DDD khi nộp cổng 3, gắn cờ CHK-S3-10, CHK-S3-11 |

Phạm vi ghi và điều kiện trước của từng tác tử nằm ở `src/agents.ts`; phần mềm kiểm lại sau mỗi đơn
vị, skill chỉ nhắc để tác tử khỏi bị loại đơn vị.

## Quy tắc nội dung

- Không có tên mô hình, cách kết nối hay tên nhà cung cấp mô hình (FR-AIC-11).
- Không có tên tổ chức, template hay tài liệu nội bộ của tổ chức (NFR-08).
- `skills.test.ts` quét thư mục này cho hai quy tắc trên; danh sách từ cấm nằm trong test.
