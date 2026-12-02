# Kế hoạch triển khai chi tiết SDLC Studio (giai đoạn 5)

Trạng thái: bản 0.1, lập và được chủ sản phẩm ký ngày 29/11/2026. Kế hoạch đợt P0 ở Đã duyệt, 33 TSK ở Sẵn sàng. Kế hoạch đợt P1, P2 được duyệt riêng khi mở đợt (đã duyệt 30/11/2026 và 01/12/2026). Kế hoạch đợt P3 lập khi mở Pha 3 và được chủ sản phẩm duyệt ngày 02/12/2026. Kế hoạch đợt P4 lập khi mở Pha 4 và được chủ sản phẩm duyệt ngày 02/12/2026 (cổng 6 theo phương án B).

| Tài liệu | Nội dung |
|---|---|
| [PLAN-SDLC-Studio-tong-quan.md](PLAN-SDLC-Studio-tong-quan.md) | Nguyên tắc, lộ trình 5 pha, mốc theo tuần, cách làm một TSK, điều kiện hoàn thành, phép thử rủi ro, kết quả kiểm tra phủ thiết kế, điểm chờ chủ sản phẩm |
| [PLAN-P0.md](PLAN-P0.md) | Đợt P0 (Pha 0. Nền móng): 33 TSK có đủ bước thực hiện, 6 tuần |
| [PLAN-P1.md](PLAN-P1.md) | Đợt P1 (Pha 1. Yêu cầu): 56 TSK, 12 tuần; bước thực hiện soạn khi mở đợt |
| [PLAN-P2.md](PLAN-P2.md) | Đợt P2 (Pha 2. Thiết kế): 22 TSK, 7 tuần; bước thực hiện soạn khi mở đợt |
| [PLAN-P3.md](PLAN-P3.md) | Đợt P3 (Pha 3. Xây dựng và kiểm thử): 30 TSK (TSK-112 đến TSK-141), 60 bước, 77 điểm, 7 tuần; lập ngoài sản phẩm vì SCR-53 được xây trong chính đợt này. Kế hoạch tổng quan không tổng hợp đợt này |
| [PLAN-P4.md](PLAN-P4.md) | Đợt P4 (Pha 4. Phát hành và vận hành): 35 TSK (TSK-143 đến TSK-177; TSK-142 đã cấp trên sản phẩm cho P3), 66 bước, 92,5 điểm, 9 tuần, có mức effort đề xuất của từng TSK; ưu tiên ký cổng 6 của dự án mẫu |

Bản máy đọc theo lược đồ `WorkPlan`, `Task`, `TaskStep` của DDD-05: `.sdlc/stages/S5/plans/P0.yaml`, `P1.yaml`, `P2.yaml`, `P3.yaml`, `P4.yaml` và `.sdlc/stages/S5/tasks/TSK-001.yaml` đến `TSK-177.yaml` (`TSK-142.yaml` và các tệp của P3 sau khi nạp do sản phẩm ghi).

Các tệp Markdown (trừ tệp này) và các tệp YAML sinh từ `tools/plan/spec/` bằng `python3 tools/plan/gen.py`; không sửa tay. `python3 tools/plan/gen.py --check` chạy lại các kiểm tra của việc duyệt kế hoạch (mỗi FR có TSK, phụ thuộc không vòng, mỗi TSK có lớp và bước, tỷ lệ phủ thiết kế 100,0 %).
