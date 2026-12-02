# TC thủ công Bắt buộc của SIT Pha 4 (TSK-155)

25 TC thủ công Bắt buộc của bộ TC dự án mẫu SDLC-STUDIO. SIT là kiểm thử của nhóm dự án: Tiểu muội chạy theo
từng bước trên trình duyệt, chụp ảnh từng bước, nhập kết quả và tải ảnh lên qua SCR-61 (điểm cuối của
TSK-146) trong đợt SIT chính thức trên bản build cuối.

Chia theo nơi chạy:

- **Đám mây, môi trường SIT có bộ giả lập** (không cần Claude thật): chạy được ngay trên bộ khung SIT.
- **Windows, Claude thật** (thuê bao của chủ sản phẩm): TC đánh giá chất lượng nội dung do tác tử thật soạn
  hoặc trạng thái đăng nhập Claude Code thật; bộ giả lập không chứng minh được.

| TC | Nội dung kiểm | Nơi chạy | Chuẩn bị |
|---|---|---|---|
| TC-AIC-002 | Thuê bao: trường 3 "đã đăng nhập", không ô nhập thông tin đăng nhập, không tệp nào giữ thông tin đăng nhập | Windows, Claude thật | Claude Code đã đăng nhập |
| TC-AIC-003 | Thuê bao chưa đăng nhập: hướng dẫn đăng nhập | Windows, Claude thật | Đăng xuất Claude Code tạm thời |
| TC-EVL-001 | Bộ đề có đầu vào, đáp án, 4 loại lỗi cài sẵn | Đám mây | Thư mục `evals` của sản phẩm |
| TC-GAT-005 | Cổng 4 không bắt buộc theo mức rủi ro: giai đoạn 5 mở | Đám mây | Cấu hình cổng không bắt buộc (FR-PRJ-10, M4.3); chưa có cơ chế thì ghi Chưa chạy kèm lý do (điểm mở 7 của kế hoạch kiểm thử) |
| TC-GAT-007 | Không có chức năng bỏ qua CHK Chặn; SCR-11 không cho duyệt | Đám mây | S1 + `brd-mau`, `so-lieu-5` |
| TC-GAT-048 | Nộp cổng 7 khi cổng 8 chưa ký bị từ chối | Đám mây | Cần giai đoạn 7, 8 (M4.3 trở đi); chưa có thì Chưa chạy kèm lý do |
| TC-GAT-049 | Cổng 5 không bắt buộc: SIT của giai đoạn 6 mở | Đám mây | Như TC-GAT-005 |
| TC-PUB-008 | Không có chức năng nhập bản xuất; xuất lại sinh từ nguồn | Đám mây | S3 |
| TC-PUB-023 | Tác tử dịch dùng bảng thuật ngữ | Windows, Claude thật | S3, chạy tác tử dịch |
| TC-S1-014 | Báo cáo thị trường đủ 7 mục | Windows, Claude thật | S1 + `y-tuong-hop-le` |
| TC-S1-015 | 5 số liệu có trong trang nguồn tại đoạn trích | Windows, Claude thật | Sau TC-S1-014 |
| TC-S1-032 | BRD đủ 14 mục theo template gói ngân hàng | Windows, Claude thật | S1 + `brd-mau`, báo cáo thị trường đã rà |
| TC-S2-001 | Đánh giá BRD có 3 danh sách | Windows, Claude thật | S2 |
| TC-S2-009 | Bảng phạm vi và bảng chức năng | Windows, Claude thật | S2 |
| TC-S2-043 | Template SRS giữ cấu trúc bộ skill SRS, không còn chữ, logo của template nội bộ | Đám mây | Gói giai đoạn 2 |
| TC-S3-007 | 2 đến 3 phương án kiến trúc, bảng NFR × phương án | Windows, Claude thật | S3 |
| TC-S3-021 | SCR-42 có 3 sơ đồ và bảng CMP | Đám mây | S4 (TSD thật của lịch sử mẫu) |
| TC-S4-001 | Bộ quy chuẩn giao diện từ tệp nhận diện | Windows, Claude thật | S4 |
| TC-S5-001 | Kế hoạch triển khai đủ phần tổng quan | Windows, Claude thật | S5 |
| TC-S6-001 | Sinh TC đủ trường; BR-MAU-21 đủ TC | Windows, Claude thật | S6 + bộ dữ liệu giai đoạn 6 |
| TC-S6-003 | BR-MAU-22 có TC thuận và ngoại lệ | Windows, Claude thật | Sau TC-S6-001 |
| TC-S6-006 | API-MAU-01 và SCR-MAU-04 đủ TC | Windows, Claude thật | Sau TC-S6-001 |
| TC-S6-013 | Kịch bản tự động ghi mã TC | Windows, Claude thật | S6 |
| TC-S6-061 | Kịch bản UAT mỗi UC một kịch bản | Windows, Claude thật | S6 |
| TC-S6-085 | Kế hoạch kiểm thử đủ phạm vi, môi trường, tiêu chí | Windows, Claude thật | S6 |

Tổng: 8 TC chạy trên đám mây (2 trong số đó phụ thuộc chức năng của M4.3), 17 TC chạy trên Windows bằng Claude
thật. Cộng thêm TC-S6-019 (tự động, cần kho bí mật của hệ điều hành) chạy trên Windows.

Kết quả từng bước ghi ở mục dưới khi chạy trên bản build cuối.

## Kết quả

(chưa chạy: đợt SIT chính thức chạy sau khi cổng 5 được ký lại trên bản build cuối)
