# Bộ đề đánh giá

Bộ đề đánh giá của chính SDLC Studio (mục 5.12 của DDD-00; FR-EVL-01, FR-EVL-04). Mọi nội dung là
dữ liệu mẫu (NFR-02): không có tài liệu, tên người hay số liệu thật của tổ chức nào.

| Tệp, thư mục | Nội dung |
|---|---|
| `suite.yaml` | Tên, phiên bản bộ đề, danh sách dự án mẫu |
| `library/repo/` | Dự án mẫu "thư viện sách của trường học": BRD và SRS rút gọn theo định dạng tệp nguồn |
| `library/expected.yaml` | Đáp án: 3 lỗi truy vết (1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không tồn tại); 3 lỗi mà CHK của cổng 1, 2 phải báo; CR mẫu `bo-01` đổi BO-01 kèm đáp án 8 dòng tác động, cổng 1 và 2 |
| `results/<runId>.yaml` | Kết quả từng lần chạy, kèm phiên bản SDLC Studio và mã băm thư mục skill |

Chạy: `sdlc eval evals` (thêm `--format json` để lấy kết quả dạng JSON), hoặc nút "Chạy bộ đề" trên
SCR-23. Giai đoạn 0 chấm lỗi truy vết bằng `checkTrace`; giai đoạn 1 đến 8 chấm lỗi cài sẵn bằng CHK
của cổng (`runGate`); CR mẫu chấm theo BR-COR-24: tỷ lệ dòng đáp án có trong danh sách hệ thống lập,
số dòng thừa. Bảng kết quả có cột so với lần chạy trước. Mã thoát 0 là chạy xong, 2 là không chạy
được.
