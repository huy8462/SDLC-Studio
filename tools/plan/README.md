# tools/plan

Sinh và kiểm tra kế hoạch triển khai chi tiết của chính SDLC Studio cho Pha 0 đến Pha 4, lập ngoài sản phẩm theo BRD-05 và ADR-023.

| Tệp | Vai trò |
|---|---|
| `spec/P0.yaml` đến `spec/P4.yaml` | Nguồn viết tay của từng đợt: cách tiếp cận, mốc, rủi ro, mục để lại, danh sách TSK và bước thực hiện |
| `spec/overview.md` | Khuôn của kế hoạch tổng quan; các chỗ `{{TÊN}}` do `gen.py` điền |
| `design.py` | Đọc thiết kế đã ký: FR và pha (bảng gán của TSD), CMP, điểm cuối và thực thể (`tools/tsd-ddd/spec`), SCR và API-nn (SRS) |
| `gen.py` | Cấp mã TSK, tính bảng phủ thiết kế theo BR-S5-26, chạy kiểm tra của `approveWorkPlan`, ghi `docs/PLAN/*.md` và `.sdlc/stages/S5/` |

Chạy: `python3 tools/plan/gen.py` (cần PyYAML). Thêm `--check` để chỉ kiểm tra; mã thoát 1 khi có kiểm tra không đạt.

Kế hoạch tổng quan chỉ tổng hợp P0 đến P2 (`OVERVIEW_BATCHES`); P3, P4 chỉ sinh `PLAN-P3.md`, `PLAN-P4.md` và tệp máy đọc, với ngày lập và commit cơ sở riêng (`date`, `baseline` trong tệp đợt). Tệp `.sdlc` do sản phẩm đã ghi lại (dòng đầu có "Ghi bằng SDLC Studio") không bị ghi đè. Trường `firstCode` của tệp đợt cấp mã tường minh từ số đó (P4 bắt đầu ở TSK-143 vì TSK-142 cấp trên sản phẩm); trường `effort` của TSK (medium, high) hiện thành cột trong bảng TSK.

Mã TSK cấp theo thứ tự xuất hiện trong các tệp đợt. Sau khi kế hoạch được ký, chỉ thêm TSK mới vào cuối đợt cuối cùng đang có, hoặc chuyển sang cấp mã tường minh, để mã đã cấp không đổi (mã TSK không cấp lại). Trong văn bản của tệp đợt, viết `{tsk:<khóa>}` để dẫn tới mã của TSK khác.
