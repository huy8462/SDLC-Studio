# Bộ đề đánh giá

Bộ đề đánh giá của chính SDLC Studio (mục 5.12 của DDD-00; FR-EVL-01, FR-EVL-04). Mọi nội dung là
dữ liệu mẫu (NFR-02): không có tài liệu, tên người hay số liệu thật của tổ chức nào.

| Tệp, thư mục | Nội dung |
|---|---|
| `suite.yaml` | Tên, phiên bản bộ đề, danh sách dự án mẫu |
| `library/repo/` | Dự án mẫu "thư viện sách của trường học": BRD và SRS rút gọn theo định dạng tệp nguồn |
| `library/expected.yaml` | Đáp án: 1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không tồn tại |
| `results/<runId>.yaml` | Kết quả từng lần chạy, kèm phiên bản SDLC Studio và mã băm thư mục skill |

Chạy: `sdlc eval evals` (thêm `--format json` để lấy kết quả dạng JSON). Pha 0 chấm phần lỗi truy
vết (giai đoạn 0); chấm theo cổng và CR mẫu thuộc Pha 1. Mã thoát 0 là chạy xong, 2 là không chạy
được.
