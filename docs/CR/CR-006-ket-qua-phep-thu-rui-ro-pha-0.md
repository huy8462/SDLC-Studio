# Yêu cầu thay đổi số 6. Bổ sung thiết kế từ kết quả phép thử rủi ro kỹ thuật Pha 0

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 6 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, sau khi chạy phép thử TSK-003 và TSK-004 trên máy chủ sản phẩm |
| Trạng thái | Đã duyệt và đã áp dụng. Chủ sản phẩm duyệt "một CR chung" cho 7 điểm ngày 29/11/2026 |
| Người soạn | Claude |
| Căn cứ | [Báo cáo phép thử 1](../../tools/spikes/claude/REPORT.md) (TSK-003, mục 4 và 6); [báo cáo phép thử 2 và 3](../../tools/spikes/windows/REPORT.md) (TSK-004, mục 5) |

## 1. Nội dung

Cả ba phép thử đều đạt nên không đổi phương án kiến trúc nào. Bảy điểm dưới đây bổ sung chi tiết mà thiết kế chưa ghi.

| STT | Thay đổi | Trước | Sau | Căn cứ đo được |
|---|---|---|---|---|
| 1 | Đường dẫn truyền cho `claude` (DDD-00 mục 5.7) | Không quy định dạng đường dẫn | Chuẩn hóa `cwd`, `--add-dir`, tệp skill về dạng dài bằng `fs.realpathSync.native` trước khi tạo tiến trình | Claude Code từ chối ghi vào đường dẫn có tên ngắn 8.3 (`ADMINI~1` trong `%TEMP%`), kể cả với `acceptEdits` |
| 2 | Lời gọi công cụ bị Claude Code từ chối quyền (DDD-00 mục 5.7, bảng ánh xạ lỗi) | Không có dòng tương ứng | Dòng `system/permission_denied` hoặc `permission_denials` không rỗng làm lần chạy thất bại với ERR-PRJ-04, kèm tên công cụ và đường dẫn | Phiên bị chặn ghi vẫn kết thúc với `is_error: false` |
| 3 | Dừng tác tử trên Windows (DDD-00 mục 5.6) | Gửi tín hiệu kết thúc, chờ 5 giây rồi buộc dừng | Trên Windows dừng cả cây tiến trình bằng `taskkill /PID <pid> /T /F` | Tín hiệu tới lớp vỏ `claude.cmd`, `claude.exe` chạy tiếp 36,8 giây; dừng cả cây thì thoát sau 1,5 giây |
| 4 | Dòng `rate_limit_event` (DDD-00 mục 5.7, chuẩn hóa luồng) | Chưa nhắc tới | Chuyển thành sự kiện `usage` của luồng kèm mức đã dùng để cảnh báo sớm; không lưu vào hồ sơ | Dòng có `utilization`, `resetsAt`, `status` của cửa sổ hạn mức |
| 5 | `testConnection` (DDD-00 mục 5.7) | Chạy một phiên thật | Giữ nguyên; ghi rõ không thay bằng `claude auth status` và ghi dấu hiệu lỗi đã đo | `claude auth status` báo đã đăng nhập trong khi phiên thật bị 401 |
| 6 | Cấu hình git (ADR-005, ADR-018, DDD-00 mục 5.2) | Cấu hình cố định không có `core.longpaths`; quy ước "đường dẫn cây làm việc phụ ngắn" | Thêm `core.longpaths=true` vào cấu hình cố định của mọi lệnh git và vào cấu hình cục bộ của repo khi tạo dự án và tạo cây làm việc phụ | `git add` mặc định lỗi từ 240 ký tự; bật `core.longpaths` thì đúng tới 400 ký tự |
| 7 | Ghi nguyên tử (DDD tổng quan mục 4.5, bước 3) | Ghi tệp tạm rồi đổi tên đè | Thêm: gặp `EPERM`, `EBUSY`, `EACCES` thì thử lại mỗi 50 ms, tối đa 5 giây; hết thời gian thì xóa tệp tạm và báo lỗi ghi | Windows từ chối đổi tên đè lên tệp đang được bất kỳ tiến trình nào mở; thử lại thì được sau 1,6 đến 3,0 giây |

Điểm 2 dùng mã lỗi có sẵn ERR-PRJ-04 ("không ghi được vào repo") thay cho một mã lỗi riêng như báo cáo TSK-003 đề xuất, vì thêm mã lỗi mới phải sửa bảng mã lỗi của SRS-00 đã ký. Nếu sau này cần phân biệt trên giao diện thì mở CR trên SRS-00.

## 2. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, giao diện, cổng | Không đổi |
| SRS | Không đổi; không thêm FR, BR hay mã lỗi |
| Kiến trúc | Không đổi thành phần, không đổi ADR nào sang trạng thái khác; ADR-005 và ADR-018 được bổ sung chi tiết |
| Dữ liệu, API, tích hợp | Không đổi thực thể, điểm cuối hay hợp đồng tích hợp. `tools/tsd-ddd/verify.py` đạt tất cả |
| Kế hoạch triển khai | Không đổi TSK. Các TSK của CMP-02 và CMP-07 trong đợt P0 làm theo thiết kế mới; dữ liệu phát lại ở `packages/core/claude/__fixtures__/` dùng cho kiểm thử của CMP-07 |
| Mã nguồn | Chưa có mã của CMP-02, CMP-07 nên không phải sửa mã |

## 3. Tài liệu đã cập nhật

| Tài liệu | Bản cũ | Bản mới | Thay đổi |
|---|---|---|---|
| Sổ ADR | 0.3 | 0.4 | ADR-005 (điểm 6), ADR-018 (điểm 6); bảng ghi nhận thay đổi |
| DDD tổng quan | 0.3 | 0.4 | Mục 4.5 bước 3 (điểm 7); bảng ghi nhận thay đổi |
| DDD-00 | 0.2 | 0.3 | Mục 5.2 (điểm 6), mục 5.6 phần kết thúc (điểm 3), mục 5.7 (điểm 1, 2, 4, 5); bảng ghi nhận thay đổi |

TSD chính không đổi nên giữ bản 0.5.
