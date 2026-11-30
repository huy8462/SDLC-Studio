# Yêu cầu thay đổi số 7. Điều chỉnh thiết kế từ kết quả chạy thử mốc M0.2 (kho tài liệu và truy vết)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 7 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, sau khi làm TSK-006 đến TSK-012 và chạy thử `sdlc migrate`, `sdlc check` trên một bản sao của repo SDLC Studio |
| Trạng thái | Đã duyệt và đã áp dụng. Chủ sản phẩm duyệt "theo đề xuất" cho 6 điểm của báo cáo chạy thử và 4 điểm lệch thiết kế ngày 29/11/2026 |
| Người soạn | Claude |
| Căn cứ | [Báo cáo chạy thử](../../tools/dev/self-migrate-report.md) (TSK-012, mục 4 và 5) |

## 1. Nội dung

### 1.1. Sáu điểm của báo cáo chạy thử

| STT | Thay đổi | Trước | Sau | Căn cứ đo được |
|---|---|---|---|---|
| 1 | Nơi khai báo của một mã có bảng "Mã" ở nhiều tài liệu (DDD tổng quan mục 3.9) | Mọi bảng có cột đầu "Mã" khớp một loại mã đều nhận `sdlc:table` | `sdlc migrate` xét tệp theo thứ tự giai đoạn; tài liệu sớm nhất là nơi khai báo. Bảng mà mọi mã đã có nơi khai báo là bảng tra, không nhận chỉ thị và vào danh sách cần người quyết định. Bảng chỉ lặp một phần vẫn nhận chỉ thị, kèm ghi chú | 194 vị trí trùng của mã CHK (bảng ở BRD, SRS, DDD) về 0 |
| 2 | `docs/PLAN`, `docs/CR` (DDD tổng quan mục 2.2) | Không nhắc tới | Ghi rõ hai thư mục nằm ngoài sổ loại tài liệu trong Pha 0, không được lập chỉ mục; quyết định lại khi làm gói giai đoạn 5 và CMP-10 | 9 tệp bị bỏ qua khi chạy thử |
| 3 | Liên kết tới tệp bị đổi tên (DDD tổng quan mục 3.9) | "Lệnh không sửa nội dung" | Lệnh sửa phần tên tệp trong địa chỉ của liên kết Markdown trỏ tới tệp bị đổi tên, ở mọi tệp Markdown của repo, trong cùng commit; ngoài ra không sửa nội dung | 135 liên kết ở 37 tệp trỏ sai tên sau khi đổi 33 tệp thành `.vi.md` |
| 4 | Tên tệp sau khi chuyển (DDD tổng quan mục 2.2) | `<mã tài liệu viết thường, không dấu>.<vi\|en>.md` cho mọi tệp | Tệp sẵn có giữ tên cũ và thêm hậu tố ngôn ngữ; quy tắc theo mã tài liệu chỉ áp dụng cho tài liệu tạo mới | Bước 1 của TSK-012 trong kế hoạch đã ký nói "giữ tên"; giữ tên thì lịch sử git của tệp không đứt |
| 5 | Khoảng mã (DDD tổng quan mục 3.5; DDD-00 mục 5.3) | Khoảng được mở thành mọi mã nằm giữa hai đầu | Hai đầu khoảng luôn là tham chiếu; mã nằm giữa chỉ thành tham chiếu khi có khai báo | 8 vi phạm CHK-COR-03 do khoảng trùm qua ba số SCR để dành về 0 |
| 6 | Bộ chuyển nạp mã TSK (DDD-00 mục 5.3) | Bộ chuyển của gói giai đoạn 5 làm ở Pha 3 | Bộ chuyển đọc `.sdlc/stages/S5/tasks/*.yaml` có từ Pha 0; `sdlc check` nạp 111 mã TSK kèm liên kết tới FR và CMP | 11 vi phạm CHK-COR-03 của mã TSK về 0; không có TSK mồ côi |

### 1.2. Bốn điểm lệch thiết kế của TSK-006 đến TSK-012

| STT | Thay đổi | Trước | Sau | Lý do |
|---|---|---|---|---|
| 7 | Cách chạy lệnh git (TSD mục 7.1, bảng thư viện) | Dòng execa ghi "git, Claude Code, công cụ" | Lệnh git chạy bằng `child_process.execFile` như mục 5.2 của DDD-00 đã quy định; execa dùng cho Claude Code và công cụ | TSD và DDD-00 nói khác nhau; mã của TSK-006 theo DDD-00, không thêm thư viện cho việc Node.js đã có sẵn |
| 8 | `allocateCode` (DDD-00 mục 5.1) | Ghi `counters.yaml` trong commit lưu mục kế tiếp | Ghi ngay bằng một commit riêng có `Sdlc-Action: code.allocate` | Số đã cấp phải bền để BR-COR-05 đúng cả khi người dùng không lưu mục; hai lời gọi liền nhau không nhận cùng một số |
| 9 | Mã mồ côi và tỷ lệ phủ (DDD-00 mục 5.3) | Chỉ tính liên kết khai báo ở dòng của mã tầng dưới | Tính liên kết khai báo ở cả hai đầu | Bộ tài liệu hiện có khai báo nhiều quan hệ ở dòng của mã tầng trên; số mã mồ côi khi chạy thử từ 164 về 114 |
| 10 | Tên tệp do `sdlc migrate` đặt | Xem điểm 4 | Xem điểm 4 | Cùng một quyết định với điểm 4 |

Bước "Viết lớp chạy lệnh git bằng execa" của TSK-006 trong kế hoạch đợt P0 không được phát hành lại: TSK-006 đã xong và bộ sinh kế hoạch chưa có bản sửa đổi; điểm 7 là căn cứ cho chỗ khác đó.

## 2. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, giao diện, cổng | Không đổi |
| BRD, SRS | Không đổi; không thêm FR, BR hay mã lỗi. Bốn điều kiện của CHK-COR-01 đến 04 ở SRS-00 giữ nguyên câu chữ |
| Kiến trúc | Không đổi thành phần, không đổi ADR |
| Dữ liệu, API, tích hợp | Không đổi thực thể, điểm cuối hay hợp đồng tích hợp. `tools/tsd-ddd/verify.py` đạt tất cả |
| Kế hoạch triển khai | Không đổi TSK. Bộ chuyển nạp mã TSK làm sớm trong phạm vi CR này, không thêm TSK; phần còn lại của gói giai đoạn 5 vẫn ở Pha 3. `tools/plan/gen.py --check` đạt |
| Mã nguồn | Đã sửa `packages/core/docstore` (bộ đọc, `migrate`), `packages/core/trace` (chỉ mục), `packages/stages/s5` (bộ chuyển), `packages/cli` (`check`, `migrate`); 326 test đạt |
| Repo thật | Chưa chạy `sdlc migrate` trên repo thật. Theo TSK-012, chủ sản phẩm chạy trong một commit riêng |

## 3. Việc còn lại sau CR này

Chạy thử lại sau CR còn 142 vi phạm (trước là 355). Chúng là việc của nội dung tài liệu, cần quyết định từng mã nên để cho một yêu cầu thay đổi riêng trên BRD, SRS, TSD:

| Nhóm | Số lượng | Cách xử lý đề xuất |
|---|---|---|
| Mã mồ côi | 114: BR 61, CMP 28, NFR 20, API 5 | Bổ sung mã nguồn vào dòng khai báo (cột FR của bảng BR, cột FR hoặc NFR của bảng CMP, cột BRQ hoặc BO của bảng NFR, cột FR của bảng API) |
| Mã trùng | 10: NFR-01 đến NFR-08 ở BRD tổng quan và SRS tổng quan; BR-COR-01, BR-COR-04 ở BRD-00 và SRS-00 | Chọn một nơi khai báo; nơi còn lại đổi thành bảng tra hoặc tách bảng |
| Mã ví dụ trong văn bản | 17 tham chiếu | Đặt mã ví dụ trong dấu huyền |
| Tham chiếu tới mã CR | 1 | Hết khi có bộ chuyển của mã CR (CMP-10) |

## 4. Tài liệu đã cập nhật

| Tài liệu | Bản cũ | Bản mới | Thay đổi |
|---|---|---|---|
| DDD tổng quan | 0.4 | 0.5 | Mục 2.2 (điểm 2, 4); mục 3.5 (điểm 5); mục 3.9 (điểm 1, 3); bảng ghi nhận thay đổi |
| DDD-00 | 0.3 | 0.4 | Mục 5.1 (điểm 8); mục 5.3 (điểm 5, 6, 9); bảng ghi nhận thay đổi |
| TSD | 0.5 | 0.6 | Mục 7.1, dòng execa của bảng thư viện (điểm 7); bảng ghi nhận thay đổi |
| Mục lục `docs/DDD/README.md`, `docs/TSD/README.md` | | | Số phiên bản mới |
| Báo cáo chạy thử `tools/dev/self-migrate-report.md` | | | Số liệu chạy lại sau CR |
