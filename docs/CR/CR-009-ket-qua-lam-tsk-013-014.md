# Yêu cầu thay đổi số 9. Điều chỉnh thiết kế từ TSK-013 và TSK-014 (cấu hình bản cài đặt, lưu vết)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 9 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, khi làm TSK-013 (CMP-13) và TSK-014 (CMP-14) của mốc M0.3 |
| Trạng thái | Đã duyệt và đã áp dụng. Chủ sản phẩm duyệt "theo đề xuất" ngày 29/11/2026, gồm cả cách hiểu ở mục 2. Mã nguồn trên nhánh `tsk/TSK-013`, `tsk/TSK-014`; tài liệu sửa trên nhánh `cr/CR-009` |
| Người soạn | Claude |
| Căn cứ | Mục 2.3, 4.5, 9 của DDD tổng quan; mục 3.2, 5.13, 5.14, 5.17 của DDD-00; ADR-013; TSK-013, TSK-014 của kế hoạch đợt P0 |

## 1. Nội dung

| STT | Chỗ sửa | Trước | Sau | Lý do |
|---|---|---|---|---|
| 1 | Thực thể `AuditRecord` (DDD-00 mục 3.2; lược đồ `AuditRecord` của `openapi.yaml`) | 6 thuộc tính: `at`, `userId`, `action`, `target`, `oldValue`, `newValue` | Thêm `result` (enum[ok, denied], bắt buộc: thao tác xong hay bị từ chối quyền) và `baseCommit` (string, không bắt buộc: commit đầu nhánh trước thao tác) | Mục 9 của DDD tổng quan ghi bản ghi có "kết quả, mã commit trước"; mục 5.14 của DDD-00 yêu cầu ghi cả thao tác bị từ chối quyền, nhưng thực thể không có trường nào để phân biệt hai trường hợp. Hai tài liệu đã ký nói khác nhau; mã theo DDD tổng quan |
| 2 | Hàm `commit` của CMP-02 (DDD tổng quan mục 4.5) | `commit(repo, {files, deletes, message, trailers, author})` | Thêm `appends`: văn bản ghi thêm vào cuối tệp, đọc và ghi trong lúc giữ khóa ghi của repo. Khi `files` và `deletes` không đổi gì so với đầu nhánh thì phần ghi thêm cũng bị bỏ và không có commit | Để dòng lưu vết vào "chính commit của thao tác" (mục 5.14) mà không mất dòng khi hai thao tác chạy sát nhau: nếu nơi gọi tự đọc tệp tháng rồi ghi đè, thao tác sau có thể xóa dòng của thao tác trước. Thao tác không đổi gì thì không sinh commit rỗng chỉ có lưu vết |
| 3 | ADR-013, dòng "Quyết định" | "Khi hệ điều hành không có kho bí mật (máy Linux không giao diện), CMP-13 dùng tệp trong thư mục dữ liệu ... và ghi cảnh báo" | "Khi hệ điều hành không có kho bí mật dùng được, thao tác ghi bí mật trả SYS-07 kèm hướng dẫn; hệ thống không rơi về lưu tệp thường" | Mục 5.13 của DDD-00 và bước 2 của TSK-013 đã ký theo cách sau; ADR-013 còn câu cũ. Mã theo DDD-00. Chỉ sửa câu chữ của ADR |
| 4 | Bảng kiểm của `sdlc doctor` (DDD-00 mục 5.13 và 5.17) | Liệt kê 6 mục kiểm, không nói mục nào bắt buộc, phiên bản cần của Claude Code, mã thoát | Mục bắt buộc: Node.js 24 trở lên, git 2.40 trở lên, Claude Code 2.1 trở lên, quyền ghi thư mục dữ liệu. Mục không bắt buộc: Chromium của Playwright (cần từ giai đoạn 4), kho bí mật (chỉ cần khi kết nối bằng khóa API), lịch sử lưu vết của từng dự án đã đăng ký. Mã thoát 0 khi mọi mục bắt buộc đạt, 1 khi có mục bắt buộc không đạt, 2 khi không chạy được. Lỗi đọc hoặc ghi `config.yaml` dùng SYS-01 kèm tên tệp | Điều kiện hoàn thành của TSK-013 cần biết "dòng bắt buộc". Claude Code 2.1 là nhánh phiên bản đã thử ở TSK-003 (2.1.319, 2.1.332). Máy Linux không giao diện (CI) không có kho bí mật nhưng vẫn chạy được `sdlc check` |

## 2. Một điểm cần chủ sản phẩm xác nhận cách hiểu

Điều kiện hoàn thành của TSK-014 ghi "Mỗi thao tác ghi của Pha 0 thêm một dòng vào `.sdlc/audit/<năm>-<tháng>.jsonl`", còn thuộc tính `action` của `AuditRecord` chỉ nhận 7 thao tác của NFR-15 (ký, trả lại, duyệt và từ chối CR, đổi cấu hình dự án, phân vai, đổi kết nối Claude).

Cách hiểu đề xuất: lưu vết áp dụng cho các thao tác của NFR-15 có ở Pha 0 (đổi cấu hình dự án, phân vai, đổi kết nối Claude; do TSK-016, TSK-018, TSK-026 gọi). Thao tác trên tài liệu (lưu mục, cấp mã, bỏ mục, `sdlc migrate`) không có dòng lưu vết riêng vì commit của chúng đã ghi tác giả và dòng `Sdlc-Action`; thêm dòng lưu vết sẽ làm mọi lần lưu mục đổi thêm một tệp. Giữ nguyên danh sách 7 thao tác, không sửa NFR-15.

## 3. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, giao diện, cổng | Không đổi |
| BRD, SRS | Không đổi; không thêm FR, BR, NFR hay mã lỗi |
| Kiến trúc | Không đổi thành phần. ADR-013 chỉ sửa câu chữ cho khớp DDD-00 |
| Dữ liệu, API | `AuditRecord` thêm 2 thuộc tính (điểm 1); điểm cuối `listAudit` trả thêm 2 trường. Không đổi điểm cuối nào khác |
| Kế hoạch triển khai | Không đổi TSK |
| Mã nguồn | Đã làm theo đề xuất: `packages/core/install` (TSK-013), `packages/core/audit` (TSK-014), `appends` ở `packages/core/git/commit.ts`, lệnh `sdlc doctor`. Hàm ghi nguyên tử và khóa tệp chuyển từ `packages/core/git` về `packages/core/kernel/fs.ts` để CMP-13 dùng chung, hành vi không đổi. 395 test đạt |

## 4. Tài liệu đã cập nhật

| Tài liệu | Chỗ sửa | Phiên bản |
|---|---|---|
| DDD-00 | Mục 3.2 (`AuditRecord`, sinh từ `tools/tsd-ddd/spec/entities.txt`), mục 5.13, mục 5.17 | 0.4 lên 0.5 |
| DDD tổng quan | Mục 4.5 (`appends`) | 0.5 lên 0.6 |
| `docs/DDD/api/openapi.yaml` | Lược đồ `AuditRecord` | Theo DDD-00 |
| Sổ ADR | ADR-013 | 0.4 lên 0.5 |

Sau khi sửa: chạy `python3 tools/tsd-ddd/verify.py`, `python3 tools/plan/gen.py --check` và `sdlc check`.
