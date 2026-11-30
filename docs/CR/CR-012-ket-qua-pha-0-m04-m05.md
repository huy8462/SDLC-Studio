# Yêu cầu thay đổi số 12. Điều chỉnh thiết kế từ TSK-022 đến TSK-033 (mốc M0.4, M0.5, đóng Pha 0)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 12 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, khi làm trọn phần còn lại của Pha 0 theo quy tắc "làm trọn một lần, duyệt một lần cho mỗi pha" |
| Trạng thái | Đã duyệt: chủ sản phẩm duyệt toàn bộ ngày 30/11/2026, chọn đóng Pha 0 và chuyển điểm 29 (NFR-09 với DDD-00 trên Windows) sang Pha 1. Đã áp dụng: DDD-00 0.8, DDD tổng quan 0.8, DDD-02 0.2, TSD 0.8, `openapi.yaml` (`DocumentView.source`, `EvalRun.appVersion`, thân và mã lỗi của `saveConnection`, `testConnection`, mô tả `Section.id`) |
| Người soạn | Claude |
| Căn cứ | Kế hoạch đợt P0 (TSK-022 đến TSK-033); mục 5.1, 5.7, 5.9, 5.12, 5.16, 5.17 của DDD-00; mục 7 của DDD tổng quan; mục 2 của DDD-02; mục 7.1, 9.2 và Open item 55 của TSD |

Các điểm dưới đây là chỗ mã phải đi khác tài liệu đã ký. Theo quy tắc của pha, mã làm theo phương án khuyến nghị và tài liệu đã được sửa theo; chủ sản phẩm duyệt hoặc trả lại cả gói ở cuối pha.

## 1. Mười một điểm sửa thiết kế

| STT | TSK | Chỗ sửa | Trước | Sau | Lý do |
|---|---|---|---|---|---|
| 1 | 022 | `DocumentView`, mục 5.1 của DDD-00 | `getDocumentView` trả HTML đã dựng từng mục, nhưng lược đồ không có trường nội dung | Thêm `DocumentView.source` (nguyên văn tệp); giao diện dựng Markdown bằng `react-markdown` với `remark-gfm`, không hiện HTML thô | Kế hoạch TSK-023 dựng Markdown phía trình duyệt bằng cùng bộ remark; lược đồ cũ không có chỗ trả nội dung |
| 2 | 023 | Mục 5.16 của DDD-00; mục 7 của DDD tổng quan | Không nói cách vẽ sơ đồ dưới CSP | Sơ đồ vẽ trong khung ẩn `/mermaid-frame.html`; riêng trang này nhận `style-src 'self' 'unsafe-inline'`; khung tách thẻ `<style>` và thuộc tính `style` trước khi gửi SVG; SVG trả về được làm sạch; trang chính giữ nguyên CSP | `mermaid` chèn `<style>` khi đo chữ; trang chính bị chặn 1.871 lần mỗi lần mở DDD-00. Test trên Windows cho thấy Chromium 159 áp CSP cho cả tài liệu `DOMParser` (1.226 vi phạm) nên bước tách kiểu dáng chuyển vào khung |
| 3 | 025 | Sơ đồ UC-7.1, mục 5.7 | `SecretStore.set(khóa)` rồi mới `testConnection` | Kiểm tra kết nối với khóa mới truyền qua biến môi trường trước; không đạt thì không ghi gì (kho bí mật, `config.yaml`, lưu vết); đạt mới ghi | Khóa sai không bị ghi đè lên khóa đúng đang dùng |
| 4 | 025 | Danh sách biến môi trường, mục 5.7 | `PATH`, `HOME`, `USERPROFILE`, `APPDATA`, `LANG`, `TMP`, `TEMP`, biến proxy | Thêm `NODE_EXTRA_CA_CERTS`, `SSL_CERT_FILE` (chứng chỉ của proxy) và `CLAUDE_CONFIG_DIR` (thư mục Claude Code giữ phiên thuê bao); biến proxy nhận cả chữ thường | Sau proxy có chứng chỉ riêng, thiếu hai biến đầu thì Claude Code không kết nối được; thiếu biến cuối thì người dùng đặt thư mục cấu hình riêng mất phiên đăng nhập |
| 5 | 025, 026 | `saveConnection`, `testConnection` (mục 5.7, mục 6, `openapi.yaml`) | `saveConnection` trả ERR-AIC-02, 03, 05; `testConnection` trả ERR-AIC-01, 02, 03, 05 | `saveConnection` trả ERR-AIC-01 đến 05 (thêm 01 khi không tìm thấy `claude`, 04 khi không có mô hình đầu tiên) và SYS-02 kèm tên trường; `testConnection` trả 200 với `ConnectionTestResult` cho mọi kết quả, chỉ lỗi ERR-AIC-01 (chưa cấu hình) và ERR-AIC-04 | `ConnectionTestResult.outcome` đã chứa kết quả không đạt và SCR-20 hiện kết quả đó; mô hình sai không có giá trị `outcome` tương ứng |
| 6 | 026 | Thân `PUT /connection` | Không có `currency` | Thêm `currency` | Trường 7 của SCR-20 (đơn vị tiền) không gửi được |
| 7 | 027 | Mục 5.7 (cách thuê bao) | Nút "Đăng nhập thuê bao" mở cửa sổ dòng lệnh chạy `claude` | SCR-20 hướng dẫn tự mở cửa sổ dòng lệnh, chạy `claude` rồi `/login`; nút để sau Pha 0 | Kế hoạch P0 ghi "hướng dẫn tự đăng nhập thuê bao"; mở cửa sổ dòng lệnh khác nhau trên ba hệ điều hành |
| 8 | 028 | Thực thể `EvalRun` | Không có chỗ ghi phiên bản SDLC Studio | Thêm `appVersion` | Mục 5.12 và FR-EVL-03 yêu cầu ghi phiên bản bản cài đặt |
| 9 | 030 | Bố cục gói miền (mục 5.9); DDD-02 mục 2.1, 2.2 | Template `templates/<loại>/<tên>@<n>.md`; SRS tổng quan khai báo UC, SCR, API (danh sách); `compose` dùng 6 skill `srs-*`, `review` dùng `skills/srs-traceability-qa` | Template có hậu tố ngôn ngữ `<tên>@<n>.<ngôn ngữ>.md`; SRS tổng quan chỉ khai báo NFR; skill là `skills/compose/SKILL.md` và `skills/review/SKILL.md` gộp từ bộ skill SRS | Template là tệp nguồn song ngữ; khai báo một mã ở hai tài liệu là CHK-COR-02; mục 4.1 DDD tổng quan đặt skill theo loại tác tử |
| 10 | 033 | Mục 5.17 (`sdlc eval`) | `sdlc eval <bộ đề>` bắt buộc | `sdlc eval [bộ đề]`: bỏ trống dùng bộ đề đi kèm bản cài đặt (như `listEvalRuns`) | Sau khi cài gói, người dùng không biết đường dẫn bộ đề trong thư mục cài |
| 11 | 033 | Open item 55; mục 9.2 của TSD | Tên gói chờ xác nhận | Tên gói npm `sdlc-studio` (còn trống trên kho npm ngày 29/11/2026), lệnh `sdlc`; Pha 0 cài từ tệp `sdlc-studio-0.1.0.tgz`; chưa đăng lên kho npm | Cần tên để đóng gói; đề xuất đóng Open item 55 khi chủ sản phẩm duyệt |

## 2. Các điểm cần chủ sản phẩm xác nhận cách hiểu

| STT | Chỗ tài liệu chưa rõ | Cách mã đang làm |
|---|---|---|
| 12 | `violationCounts` của `DocumentView` | Chỉ đếm vi phạm có `docId` của chính tài liệu, đủ 5 loại, không có khóa tổng |
| 13 | `blob` trong `DocumentView` | Mã băm SHA-256 của nội dung tệp (64 ký tự hex), không phải mã blob của git |
| 14 | `saveSection` bước 3 (ERR-DOC-03, tài liệu đang chờ ký) | Chưa từ chối ở Pha 0 vì chưa có cổng (CMP-04, Pha 1) |
| 15 | `retireItem` không có tham số ngôn ngữ | Dùng ngôn ngữ gốc của dự án; mã phải khai báo trong tài liệu đã cho, không thì SYS-03 |
| 16 | Nơi kiểm quyền thao tác tài liệu | Ở lõi (`core/project/documents.ts`), máy chủ không tự kiểm |
| 17 | `Section.id` của mục có `sdlc:item` | Là đường dẫn tiêu đề (ví dụ `3/uc-1.1.-tao-du-an`), không phải mã; mô tả thuộc tính đã sửa theo hành vi của TSK-007 |
| 18 | Sửa mục cấp 1 trên web | Chỉ mục cấp 2 trở xuống có nút Sửa mục |
| 19 | Lần kiểm tra kết nối | Dùng mô hình đầu tiên, không gọi lại, câu lệnh cố định; dòng `ModelCallLog` có `projectCode` là `-`, `stage` 0. Khóa API không còn trong kho bí mật cho `auth_failed` |
| 20 | Khóa API khi đổi cách kết nối | Chuyển sang thuê bao thì xóa khóa khỏi kho bí mật; bỏ trống ô khóa khi đang dùng khóa API thì giữ khóa cũ; khóa 20 đến 512 ký tự |
| 21 | Người thực hiện thao tác kết nối | Người dùng cục bộ với tư cách chủ bản cài đặt, kiểm quyền `connection.update` ở lõi; `GET /connection` chưa cấu hình trả 404 SYS-03 |
| 22 | Kiểu `decimal` của đơn giá | Giữ dạng chuỗi số thập phân ở lõi, `config.yaml` và API, như lược đồ `ModelPrice` của `openapi.yaml` |
| 23 | Màn hình SCR-20 | Đường dẫn `/p/:projectId/settings/claude`, mục "Kết nối Claude" ở nhóm Cấu hình; kết nối thuộc bản cài đặt, mọi dự án dùng chung; danh sách mô hình nhập tự do kèm gợi ý; lời gọi lưu và kiểm tra chờ tới 60 giây |
| 24 | `file_written` | Phát khi công cụ ghi trả kết quả thành công, không phát lúc gọi công cụ |
| 25 | Bộ đề | `suite.yaml`, `expected.yaml` theo lược đồ ghi ở mục 5.12; Pha 0 chấm giai đoạn 0 (lõi), lỗi cài sẵn của giai đoạn 1 đến 8 chỉ đếm và ghi chú; `skillVersions` là 12 ký tự đầu SHA-256 của thư mục skill |
| 26 | Đường dẫn và tệp của TSK-030 khác kế hoạch | Kế hoạch ghi `templates/brd.vi.md`, `templates/srs.vi.md`; mã có `templates/BRD/brd@1.vi.md`, `templates/SRS/srs-overview@1.vi.md`, `templates/SRS/srs-detail@1.vi.md` theo DDD; thêm `glossary.yaml`, `vague-words.yaml` (đã có ở mục 5.9). Kiểm thử template đặt ở `tools/dev/default-pack.test.ts` |
| 27 | Bố cục gói npm | Các gói của workspace nằm trong `node_modules/@sdlc-studio/` của gói chính (bundleDependencies); mã đã build tìm `openapi.yaml`, bộ đề bằng `findUp`. Kết quả `sdlc eval` ghi vào `evals/results` của bản cài |
| 28 | Phiên bản | Bản đóng Pha 0 là 0.1.0 |

## 3. Điểm còn mở sau test trên máy chủ sản phẩm

| STT | Điểm | Số đo | Đề xuất |
|---|---|---|---|
| 29 | NFR-09 (P95 tối đa 2 giây cho màn hình xem; ngưỡng và máy tham chiếu còn chờ xác nhận ở Open item 25) trên máy Windows của chủ sản phẩm, repo SDLC-Studio, 20 lần mỗi trang | Tổng quan dự án 1,06 giây, đạt. SRS-00 1,87 giây, đạt sát ngưỡng. DDD-00 2,26 giây, vượt 0,26 giây. Trên máy đám mây cả ba dưới 0,7 giây | Chấp nhận đóng Pha 0 với số đo này; Pha 1 thêm việc giảm số lệnh git mỗi yêu cầu (gộp việc mở dự án, nhớ cấu hình theo commit) và đo lại; chốt ngưỡng, máy tham chiếu ở Open item 25 |

## 4. Thư viện mới

| Thư viện | Phiên bản | Giấy phép | Ghi chú |
|---|---|---|---|
| react-markdown | 10.1.0 | MIT | Thêm vào bảng 7.1 của TSD |
| mermaid | 11.17.2 | MIT | TSD đã có nhánh 11. Không dùng 12.x vì kéo theo elkjs (EPL-2.0, GPL-3.0), ngoài danh sách của ADR-022 |
| khroma (phụ thuộc của mermaid) | 2.1.0 | MIT | `package.json` không khai báo giấy phép, tệp giấy phép là MIT; khai báo trong bảng `DECLARED` của `tools/dev/licenses.mjs` |
| @playwright/test, @axe-core/playwright | 1.63.0, 4.11.0 | Apache-2.0, MPL-2.0 | Chỉ dùng khi phát triển; TSD đã có |

`npm run licenses -- --check`: 726 thư viện, 0 vi phạm.

## 5. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, BRD, SRS | Không đổi |
| Kiến trúc | Điểm 2 thêm một ngoại lệ CSP cho riêng trang khung vẽ sơ đồ; trang chính giữ nguyên |
| Dữ liệu, API | Điểm 1, 5, 6, 8 sửa `openapi.yaml` (đã sinh lại bằng `tools/tsd-ddd/gen.py`, `verify.py` đạt) |
| Bảo mật | Điểm 3 làm chặt hơn: khóa sai không vào kho bí mật. Khóa không có trong repo, nhật ký, phản hồi (có kiểm thử) |
| Kế hoạch triển khai | Không thêm, bớt TSK; `tools/plan/gen.py --check` đạt |
| Giao diện | Điểm 7 thay nút bằng hướng dẫn. Prototype SCR-20 và `strings.json` sửa ở lần cập nhật giai đoạn 4 kế tiếp |

## 6. Tài liệu đã cập nhật

| Tài liệu | Chỗ sửa | Phiên bản |
|---|---|---|
| DDD-00 | Mục 3.2 (sinh), 5.1, 5.7, 5.9, 5.12, 5.16 (gồm bước tách kiểu dáng trong khung vẽ), 5.17, mục 6 (sinh), sơ đồ UC-7.1 | 0.7 lên 0.8 |
| DDD tổng quan | Mục 7, dòng tệp tĩnh | 0.7 lên 0.8 |
| DDD-02 | Mục 2.1, 2.2 | 0.1 lên 0.2 |
| TSD | Mục 7.1, 9.2, Open item 55 | 0.7 lên 0.8 |
| `docs/DDD/api/openapi.yaml`, `tools/tsd-ddd/spec/*.txt` | Điểm 1, 5, 6, 8; mô tả `Section.id` | Theo DDD-00 |

Kiểm sau khi sửa: `python3 tools/tsd-ddd/verify.py` đạt; `python3 tools/plan/gen.py --check` đạt; `sdlc check` trên repo 0 vi phạm.
