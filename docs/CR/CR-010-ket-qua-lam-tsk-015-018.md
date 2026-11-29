# Yêu cầu thay đổi số 10. Điều chỉnh thiết kế từ TSK-015 đến TSK-018 (dự án, phân quyền, máy chủ web)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 10 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, khi làm TSK-015, TSK-016 (CMP-05), TSK-017 (CMP-15) và TSK-018 của mốc M0.3 |
| Trạng thái | Chủ sản phẩm duyệt theo đề xuất ngày 29/11/2026. Đã áp dụng: DDD-00 bản 0.6, DDD tổng quan bản 0.7, `openapi.yaml` sinh lại. Mã nguồn làm theo đề xuất trên nhánh `tsk/TSK-015` đến `tsk/TSK-018` |
| Người soạn | Claude |
| Căn cứ | Mục 4.1, 4.3, 4.8, 7 của DDD tổng quan; mục 3.2, 5.5, 5.14, 5.15, 5.17, 6, 7.1 của DDD-00; bảng trường SCR-01 ở mục 7.2 của SRS-00; TSK-015 đến TSK-018 của kế hoạch đợt P0 |

## 1. Ba điểm sửa thiết kế

| STT | Chỗ sửa | Trước | Sau | Lý do |
|---|---|---|---|---|
| 1 | Thực thể `User` (DDD-00 mục 3.2; lược đồ `User` của `openapi.yaml`) và điểm cuối `completeSetup` | `User` có `id`, `displayName`, `uiLanguage`. `completeSetup` bắt buộc `email` | `User` thêm `email` (string, không bắt buộc). `completeSetup` nhận `email` không bắt buộc. Thiếu thư thì tác giả commit dùng `<id>@localhost` | `completeSetup` và `addUser` nhận `email`, `Actor` ở mục 4.3 của DDD tổng quan có `email`, tác giả commit cần địa chỉ thư; nhưng `User` không có chỗ lưu. Bảng trường SCR-01 của SRS-00 đã ký chỉ có tên hiển thị và ngôn ngữ, nên bắt buộc `email` sẽ làm SCR-01 không gửi được |
| 2 | Điểm cuối `exchangeToken` (`openapi.yaml`) | Theo khai báo chung, mọi điểm cuối cần cookie phiên | `exchangeToken` khai báo `security: []`: không cần phiên | Đây chính là bước đổi mã khởi động lấy phiên; cần phiên trước thì không bao giờ có phiên |
| 3 | Luật phụ thuộc giữa các gói (DDD tổng quan mục 4.1; luật ESLint; `tools/dev/boundaries.test.ts`) | `cli` chỉ nhập `core` và `stages`; test giữ luật có ca "cli nhập server" là sai | `cli` nhập thêm `server`, chỉ để lệnh `sdlc serve` khởi động CMP-15 | Mục 5.17 của DDD-00 ghi `sdlc serve` khởi động CMP-15, và TSK-017 đặt lệnh ở `packages/cli/src/commands/serve.ts`; luật cũ không cho làm việc này. `server` vẫn không nhập `cli`, `core` vẫn không nhập gói nào khác |

## 2. Bảy điểm cần chủ sản phẩm xác nhận cách hiểu

| STT | Chỗ tài liệu chưa rõ hoặc nói khác nhau | Cách mã đang làm |
|---|---|---|
| 4 | Sơ đồ UC-1.1 (DDD-00 mục 7.1) có bước "audit project.create"; mục 5.5 ghi mọi lần từ chối quyền "ghi một dòng lưu vết"; còn CR số 9 đã chốt lưu vết chỉ cho 7 thao tác của NFR-15 | Tạo dự án không có dòng lưu vết (commit có tác giả và dòng `Sdlc-Action: project.create`). Lần bị từ chối quyền chỉ có dòng `denied` khi thao tác thuộc NFR-15: sửa cấu hình dự án và cấu hình cổng (`project_config`), phân vai (`roles`), đổi kết nối Claude, ký, trả lại, duyệt và từ chối CR. Sửa sơ đồ UC-1.1 và câu ở mục 5.5 cho khớp |
| 5 | Mục 5.5 ghi kiểm mã dự án theo mẫu "(ERR-PRJ-01)", nhưng thông báo của ERR-PRJ-01 là "Mã dự án đã được dùng" | Mã sai mẫu, tên hay mô tả sai độ dài, gói miền không có, trường không sửa được (mã, đường dẫn repo, gói miền) trả 400 SYS-02 kèm tên trường. ERR-PRJ-01 chỉ dùng khi mã đã có |
| 6 | Tệp `project.yaml`, `users.yaml` sai lược đồ: TSK-015 ghi "bị từ chối kèm tên trường" nhưng không ghi mã lỗi. Mục 4.8 của DDD tổng quan ghi `schemaVersion` mới hơn thì "mọi thao tác ghi" trả SYS-08 | Sai lược đồ trả SYS-01 kèm tên tệp và đường dẫn tới trường sai, như `config.yaml` (CR số 9). `schemaVersion` mới hơn trả SYS-08 ở cả lần đọc, vì bản cài đặt cũ không hiểu được tệp mới; vì vậy mọi thao tác ghi đều bị chặn |
| 7 | Bố cục của `users.yaml` chưa được ghi | `users.yaml` có hai danh sách `users` (User) và `roles` (RoleAssignment), cùng dạng với đầu ra của `listUsers`. Người dùng mới thêm chưa có phân vai thì không có quyền nào |
| 8 | Repo có HEAD không trỏ vào nhánh nào: `Project.mainBranch` là "nhánh đang chọn lúc tạo dự án" nhưng không có nhánh | Từ chối với ERR-PRJ-04 ("Không ghi được vào thư mục repo") kèm lý do `detached HEAD` |
| 9 | Hai thao tác sửa cấu hình sát nhau | Mỗi lần ghi kèm mã băm blob lúc đọc; lần ghi sau trên tệp đã đổi nhận 409 ERR-DOC-02 (như chống ghi đè tài liệu ở mục 7 của DDD tổng quan). Đề xuất thêm ERR-DOC-02 vào danh sách mã lỗi của `updateProject`, `saveGateConfig`, `addUser`, `assignRoles` trong `openapi.yaml` |
| 10 | `openapi.yaml` xếp mọi mã trong `x-errors` vào phản hồi 422, kể cả ERR-PRJ-05 và ERR-DOC-02; còn bảng mã phản hồi ở mục 7 của DDD tổng quan ghi 403 cho ERR-PRJ-05, SYS-05 và 409 cho ERR-DOC-02, ERR-GAT-07, ERR-AIC-06 | Máy chủ theo bảng của DDD tổng quan: mã đổi phiên sai, đã dùng hay hết hạn trả 403 ERR-PRJ-05; ghi đè cấu hình trả 409 ERR-DOC-02. Sửa `tools/tsd-ddd/gen.py` để xếp mỗi mã vào đúng phản hồi của nó (403, 409 hoặc 422), rồi sinh lại `openapi.yaml` |

## 3. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, giao diện, cổng | Không đổi |
| BRD, SRS | Không đổi; không thêm FR, BR, NFR hay mã lỗi. Điểm 1 làm khớp `completeSetup` với SCR-01 đã ký |
| Kiến trúc | Điểm 3 đổi một luật phụ thuộc; không thêm thành phần |
| Dữ liệu, API | `User` thêm 1 thuộc tính không bắt buộc; `completeSetup` bỏ bắt buộc `email`; `exchangeToken` không cần phiên; 4 điểm cuối thêm ERR-DOC-02 vào danh sách mã lỗi |
| Kế hoạch triển khai | Không đổi TSK. TSK-020 (SCR-01) gửi được biểu mẫu hai trường |
| Mã nguồn | Đã làm theo đề xuất trên các nhánh `tsk/TSK-015` đến `tsk/TSK-018`. 564 test đạt trên Linux và trên máy Windows của chủ sản phẩm, lint đạt, `sdlc check` không có vi phạm |

## 4. Tài liệu sẽ cập nhật khi được duyệt

| Tài liệu | Chỗ sửa | Phiên bản |
|---|---|---|
| DDD-00 | Mục 3.2 (`User`, sinh từ `tools/tsd-ddd/spec/entities.txt`), mục 5.5 (điểm 4, 5, 7, 8), mục 6 (bảng điểm cuối, sinh từ `tools/tsd-ddd/spec/endpoints.txt`), sơ đồ UC-1.1 ở mục 7.1 | 0.5 lên 0.6 |
| DDD tổng quan | Mục 4.1 (điểm 3), mục 4.8 (điểm 6) | 0.6 lên 0.7 |
| `docs/DDD/api/openapi.yaml` | `User`, `completeSetup`, `exchangeToken` (`security: []`, cần thêm hỗ trợ ở `tools/tsd-ddd/gen.py`), mã lỗi của 4 điểm cuối, mã lỗi xếp theo đúng phản hồi HTTP (điểm 10) | Theo DDD-00 |

Sau khi sửa: chạy `python3 tools/tsd-ddd/verify.py`, `python3 tools/plan/gen.py --check` và `sdlc check`; bỏ danh sách "thuộc tính đề xuất" trong `packages/core/project/schema.test.ts`.
