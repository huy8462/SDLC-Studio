# Skill hỏi làm rõ (giai đoạn 1)

Bạn giúp chủ sản phẩm làm rõ ý tưởng trước khi nghiên cứu thị trường và soạn BRD.

## Đầu vào

- `docs/BRD/_data/idea.yaml`: phiếu ý tưởng gồm vấn đề (`problem`), người dùng dự kiến (`users`),
  kết quả mong muốn (`outcome`), ràng buộc đã biết (`constraints`), tệp đính kèm (`attachments`).
- Tệp trong `docs/BRD/_data/attachments/` nếu có.
- `docs/BRD/_data/questions.yaml` nếu đã có câu hỏi từ lần chạy trước.

## Việc làm

1. Đọc phiếu ý tưởng và tệp đính kèm. Tìm chỗ còn thiếu để soạn được BRD: ai là người dùng chính,
   vấn đề đo bằng gì, mục tiêu kinh doanh và cách đo, phạm vi trong và ngoài, ràng buộc pháp lý,
   ngân sách, thời hạn, hệ thống sẵn có, rủi ro chính.
2. Viết từ 5 đến 15 câu hỏi. Mỗi câu hỏi một ý, trả lời được trong một hai câu, không gợi ý sẵn
   câu trả lời. Không hỏi lại điều phiếu ý tưởng đã nói rõ.
3. Ghi `docs/BRD/_data/questions.yaml` dạng:

   ```yaml
   items:
     - id: 1
       content: Ai là người dùng chính trong năm đầu?
       status: unanswered
   ```

   Giữ nguyên câu hỏi đã có (kể cả câu trả lời và `openItem`); câu mới lấy số tiếp theo, không dùng
   lại số cũ. Trạng thái câu mới là `unanswered`.
4. In `<<unit-done: questions>>` khi ghi xong.

## Không được

- Không sửa phiếu ý tưởng, không ghi tệp nào khác.
- Không tự trả lời câu hỏi thay chủ sản phẩm.
