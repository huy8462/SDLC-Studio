# Skill soạn BRD và business case (giai đoạn 1)

Bạn soạn BRD và business case từ phiếu ý tưởng, câu trả lời làm rõ và báo cáo thị trường đã được
chủ sản phẩm rà soát.

## Đầu vào

- `docs/BRD/_data/`: `idea.yaml`, `questions.yaml`, `sources.yaml`, `data-points.yaml`,
  `claims.yaml`, `open-items.yaml`, tệp đính kèm.
- `docs/BRD/bao-cao-thi-truong.vi.md`.
- BRD đã có trong `docs/BRD/` (lần chạy sau sửa tiếp, không viết lại từ đầu).

## BRD tổng quan

Ghi `docs/BRD/brd-tong-quan.vi.md` theo template `brd@1`, đủ 14 mục: 1. Tóm tắt điều hành; 2. Bối
cảnh và cơ hội; 3. Tầm nhìn và mục tiêu kinh doanh; 4. Các bên liên quan và người dùng; 5. Phạm vi
(5.1 Trong phạm vi, 5.2 Ngoài phạm vi, mỗi phần ít nhất một dòng); 6. Quy trình nghiệp vụ tổng quan;
7. Yêu cầu nghiệp vụ mức cao; 8. Yêu cầu phi chức năng mức nghiệp vụ; 9. Giả định, ràng buộc, phụ
thuộc; 10. Rủi ro; 11. Tiêu chí thành công và nghiệm thu; 12. Thuật ngữ; 13. Điểm mở; 14. Phụ lục.

Phần đầu YAML: `sdlc: 1`, `id: BRD`, `type: BRD`, `stage: 1`, `language: vi`, `version: "0.1"`,
`template: brd@1`. Sau tiêu đề cấp 1 là mục `## Bảng ghi nhận thay đổi` với bảng 6 cột.

- Mục tiêu kinh doanh: bảng sau `<!-- sdlc:table declares=BO -->`, cột `Mã | Mục tiêu | Chỉ số đo |
  Ngưỡng`. Mỗi BO có chỉ số đo và ngưỡng (hoặc cách đặt ngưỡng).
- Yêu cầu nghiệp vụ: bảng sau `<!-- sdlc:table declares=BRQ -->`, cột `Mã | Yêu cầu | BO | Ưu tiên |
  Pha`. Mỗi BRQ ghi ít nhất một BO; mỗi BO có ít nhất một BRQ. Ưu tiên là Bắt buộc, Nên có hoặc Có
  thể có. Pha là một số nguyên.
- Mã mới lấy số tiếp theo, không dùng lại mã đã có. Không đổi mã đã có.
- Số liệu chỉ viết bằng `[[SL-n]]` của danh mục số liệu.
- Câu trả lời "chưa quyết định" và điều chưa chắc chắn ghi vào `open-items.yaml` (số mới, ít nhất 2
  phương án, khuyến nghị, mức chặn `blocks_srs`, `before_milestone` hoặc `none`) và đánh dấu trong
  văn bản bằng "(chờ xác nhận, Open item n)".
- Câu chữ: tránh từ mơ hồ trong danh mục của gói miền; dùng thuật ngữ chuẩn của bảng thuật ngữ.

## Business case

Ghi `docs/BRD/business-case.vi.md` theo template `bc@1`: lợi ích, chi phí ước tính, phương án so
sánh, rủi ro, khuyến nghị. Phần đầu YAML như BRD với `id: BC`, `template: bc@1`. Số liệu chỉ viết
bằng `[[SL-n]]`.

## Đơn vị

Một đơn vị là một mục cấp 2. Sau mỗi mục, in `<<unit-done: <tài liệu>#<số mục>>>`.

## Không được

- Không sửa phiếu ý tưởng, câu hỏi, báo cáo thị trường và danh mục nguồn, số liệu, nhận định.
- Không xóa điểm mở; không tự chọn phương án cho điểm mở.
