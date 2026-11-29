# Biên bản đóng Pha 0

TSK-033. Điều kiện kết thúc Pha 0 ở mục 5.3 của BRD tổng quan: tạo được dự án mẫu trên web; lệnh
kiểm tra truy vết báo đúng các mã mồ côi cài sẵn. Tiêu chí chấp nhận 1, 2, 7 của SRS-00 mục 11.

## 1. Bản cài đặt

| Mục | Giá trị |
|---|---|
| Gói | `sdlc-studio-0.1.0.tgz`, tạo bằng `npm run build && npm run package` |
| Tên gói npm | `sdlc-studio` (Open item 55; tên còn trống trên kho npm ngày 29/11/2026, chưa đăng lên kho) |
| Cách cài | `npm install -g sdlc-studio-0.1.0.tgz` theo mục Cài đặt của README (7 lệnh, giới hạn 10) |
| Nội dung | Lõi, máy chủ, dòng lệnh, giao diện web đã build, 8 gói giai đoạn (skill giai đoạn 2), gói miền mặc định, bộ đề, đặc tả API |

## 2. Kết quả trên máy đám mây của phiên phát triển (29/11/2026)

Máy Linux, Node.js 22.23 (máy này không có Node.js 24 nên `sdlc doctor` báo mục Node.js không đạt;
các lệnh khác chạy bình thường). Cài gói `.tgz` vào một thư mục `--prefix` trống.

| Kiểm tra | Lệnh, cách làm | Kết quả |
|---|---|---|
| Cài gói | `npm install -g --prefix <thư mục trống> sdlc-studio-0.1.0.tgz` | Đạt: 176 gói, 5 giây; `sdlc --version` in 0.1.0 |
| `sdlc doctor` | | git, Claude Code, thư mục dữ liệu đạt; Node.js 22 không đạt (đúng) |
| `sdlc serve` | `sdlc serve --no-open`, mở địa chỉ | Đạt: trang giao diện web trả 200, API không có phiên trả 401 |
| `sdlc check` trên repo SDLC-Studio | `sdlc check <repo>` | Đạt: 0 vi phạm, mã thoát 0 |
| `sdlc eval` | `sdlc eval` (bộ đề đi kèm) | Đạt: 3 trên 3 lỗi cài sẵn, 100,0 %; `skillVersions` có `s2` |

| Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|
| 1. Tạo dự án mẫu trên web, gắn repo, tối đa 5 bước nhập liệu | `packages/web/e2e/project.spec.ts` UC-1.1: thiết lập lần đầu (1 ô), tạo dự án (mã, tên, đường dẫn repo: 3 ô) | Đạt trên Chromium |
| 2. Dự án mẫu có 1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không tồn tại; báo đúng 3 vi phạm kèm vị trí; web và dòng lệnh cùng kết quả; mã thoát 1 | Repo mẫu của bộ đề (`evals/library/repo`) đưa vào git; `sdlc check` báo FR-LIB-02 dòng 24, BRQ-LIB-09 dòng 41, FR-LIB-05 dòng 25, mã thoát 1. Tạo dự án trên web, gọi `checkTrace`; phản hồi và `sdlc check --format json` tại cùng commit giống từng byte | Đạt |
| 7. Kết nối Claude bằng thuê bao và bằng khóa API; quét bí mật cho 0 phát hiện | Thuê bao: lưu kết nối với Claude Code 2.1.332 thật trong cloud, kiểm tra đạt (2,2 giây). Khóa API: chưa có khóa để thử. Quét bí mật: chạy ở bước Gitleaks của CI khi đẩy lên GitHub | Một phần: thuê bao đạt; khóa API và quét bí mật chờ |

## 3. Kết quả trên máy chủ sản phẩm (Windows)

Ghi ở bước kiểm thử cuối pha trên máy của chủ sản phẩm.

| Kiểm tra | Lệnh, cách làm | Kết quả |
|---|---|---|
| Cài gói, `sdlc --version` | | |
| `sdlc doctor` | | |
| `sdlc serve`, tạo dự án SDLC-Studio trên web | | |
| `sdlc check` trên repo SDLC-Studio | | |
| `sdlc eval` | | |
| Hiệu năng (`node tools/dev/bench-trace.mjs 10`) | | |
| Kiểm thử giao diện (`npm run e2e`, Chromium và Edge) | | |
| Tiêu chí 1, 2, 7 | | |

## 4. Việc còn lại sau Pha 0

- Thử kết nối bằng khóa API khi chủ sản phẩm có khóa (tiêu chí 7, phần khóa API).
- Kết quả quét bí mật của CI sau lần đẩy cuối pha (tiêu chí 7, phần quét).
