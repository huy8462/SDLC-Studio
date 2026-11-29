# Yêu cầu thay đổi số 11. Điều chỉnh thiết kế từ TSK-019 đến TSK-021 (giao diện web của mốc M0.3)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 11 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, khi làm TSK-019 (khung giao diện web), TSK-020 (SCR-01, SCR-02), TSK-021 (SCR-03, SCR-04, SCR-05, SCR-19) của mốc M0.3 |
| Trạng thái | Đã duyệt: chủ sản phẩm duyệt toàn bộ ngày 29/11/2026. Đã áp dụng: sổ ADR 0.6, DDD-00 0.7, SRS-00 0.6, `openapi.yaml` có `DoctorCheck`, `tools/dev/licenses.mjs` có 0BSD |
| Người soạn | Claude |
| Căn cứ | ADR-010, ADR-022; mục 7 của TSD; mục 5.13, 5.16 của DDD-00; mục 7 của DDD tổng quan (tiêu đề `Content-Security-Policy`); bảng trường mục 7.2 của SRS-00; prototype SCR-01 đến SCR-05, SCR-19; TSK-019 đến TSK-021 của kế hoạch đợt P0 |

## 1. Hai điểm sửa thiết kế

| STT | Chỗ sửa | Trước | Sau | Lý do |
|---|---|---|---|---|
| 1 | Danh sách giấy phép được phép của ADR-022 (và `tools/dev/licenses.mjs`) | MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MPL-2.0, CC0-1.0, Unlicense, BlueOak-1.0.0 | Thêm 0BSD | Mantine 8 (đã chốt ở ADR-010) dùng `react-remove-scroll`, gói này cần `tslib` 2.9.1 mang giấy phép 0BSD. 0BSD cho phép mọi việc, không cả nghĩa vụ ghi tên tác giả, nên còn thoáng hơn MIT và ISC. Không thêm thì `npm run licenses -- --check` báo lỗi và CI dừng |
| 2 | Mục 5.16 của DDD-00 | Không nói cách Mantine nạp biến CSS | Thêm: biến CSS của chủ đề và lớp toàn cục của Mantine được sinh sẵn thành tệp CSS từ `docs/UIUX/tokens.json` bằng `tools/dev/tokens-to-theme.mjs`; MantineProvider chạy với `withCssVariables` và `withGlobalClasses` bằng false; không dùng thuộc tính kiểu theo khung nhìn (responsive style props) của Mantine | MantineProvider mặc định chèn thẻ `<style>` vào trang. Tiêu đề `Content-Security-Policy: default-src 'self'` ở mục 7 của DDD tổng quan chặn thẻ đó, nên giao diện mất màu và phông của bộ quy chuẩn. Cách này giữ nguyên CSP đã ký. Đã thử trên Chromium với máy chủ thật: 0 vi phạm CSP |

## 2. Chín điểm cần chủ sản phẩm xác nhận cách hiểu

| STT | Chỗ tài liệu chưa rõ hoặc nói khác nhau | Cách mã đang làm |
|---|---|---|
| 3 | SCR-01: TSK-020 ghi biểu mẫu có "tên hiển thị, thư điện tử, ngôn ngữ giao diện, bảng kết quả `runDoctor`", còn bảng trường SCR-01 của SRS-00 và prototype chỉ có tên hiển thị và ngôn ngữ | Làm theo TSK-020: thêm ô "Thư điện tử" không bắt buộc (dùng làm tác giả commit, theo CR số 10) và thẻ "Kiểm tra công cụ" dưới biểu mẫu. Bảng kiểm chỉ để xem, không chặn việc thiết lập. Đề xuất thêm dòng "Thư điện tử, Văn bản, O, (trống), 3 đến 254 ký tự, dạng tên@miền" vào bảng trường SCR-01 của SRS-00 và vào prototype |
| 4 | SCR-02: prototype có 7 cột (thêm tỷ lệ truy vết, CR đang mở, cập nhật gần nhất), còn `ProjectSummary` của `listProjects` và TSK-020 chỉ có mã, tên, giai đoạn đang làm, trạng thái cổng | Hiện 4 cột theo `ProjectSummary`. Ba cột còn lại thêm khi `ProjectSummary` có các trường đó (một CR sau, nếu chủ sản phẩm cần) |
| 5 | SCR-03: danh sách gói miền lấy từ `listDomainPacks` (FR-PUB-08, Pha 1), điểm cuối này chưa có ở máy chủ | Giao diện dùng danh sách cố định chỉ gồm gói `default`, tên hiện là "Phần mềm chung" như prototype. Thay bằng `listDomainPacks` khi làm FR-PUB-08 |
| 6 | SCR-04: prototype có đường dẫn repo và commit ở dòng phụ, ô "Điểm mở chưa quyết định", "Hoạt động gần đây", nút sang SCR-13 và SCR-15, ô giai đoạn là liên kết sang SCR-06; `ProjectOverview` không có đường dẫn repo, commit, điểm mở, hoạt động, và SCR-06, SCR-13, SCR-15 chưa có | Dòng phụ hiện mã dự án và nhánh chính; ba ô số liệu (tỷ lệ truy vết, CR đang mở, cổng đã ký); 8 ô giai đoạn chưa là liên kết (nối khi có SCR-06 ở TSK-023). Thêm thẻ "Tỷ lệ truy vết theo tầng" liệt kê đúng các dòng `coverage` của `sdlc check --format json`, để kiểm điều kiện của TSK-021. Ô tổng = tổng số mã có liên kết chia tổng số mã của mọi cặp tầng, cắt xuống 1 chữ số thập phân như BR-COR-21 |
| 7 | SCR-05: TSK-021 ghi "bảng lưu vết" và "đường dẫn ở dạng chỉ đọc"; prototype không có bảng lưu vết; `Project` không có đường dẫn repo | Thêm thẻ "Lưu vết thao tác" (`listAudit`) cuối màn hình. Mã dự án, gói miền, nhánh chính hiện ở dạng chỉ đọc; đường dẫn repo chưa hiện được. Phần kích thước chụp ảnh (SRS-04, Pha 1) chưa hiện; khi lưu tham số, màn hình gửi lại nguyên giá trị đang lưu. Đề xuất: khi cần hiện đường dẫn, `getProject` trả thêm `repoPath` từ sổ đăng ký dự án (một CR sau) |
| 8 | Nút đổi ngôn ngữ ở thanh trên: `setUiLanguage` (FR-PUB-09, SCR-21) chưa có ở máy chủ | Lựa chọn lưu trong trình duyệt (`localStorage`); chưa chọn thì theo ngôn ngữ của người dùng cục bộ. Thông báo lỗi hiện theo mã ERR bằng chuỗi của giao diện, nên đổi ngôn ngữ đổi cả thông báo lỗi |
| 9 | Chuỗi giao diện mới không có trong bảng chuỗi `docs/UIUX/strings.json` của giai đoạn 4 | 71 chuỗi (thư điện tử, bảng kiểm công cụ, bảng lưu vết, bảng tỷ lệ theo tầng, màn hình chưa có phiên, một số chuỗi có ô `{{...}}` và vài chỗ cùng câu tiếng Việt cần bản tiếng Anh khác theo ngữ cảnh) nằm ở `tools/dev/web-strings.en.json`. Đề xuất gộp vào `strings.json` ở lần cập nhật giai đoạn 4 kế tiếp |
| 10 | `runDoctor` trong `openapi.yaml` trả `checks: object[]`, không có lược đồ phần tử | Giao diện khai báo kiểu `DoctorCheck` theo mục 5.13 của DDD-00 (`name`, `found`, `required`, `mandatory`, `ok`, `detail`). Đề xuất thêm lược đồ `DoctorCheck` vào `openapi.yaml` |
| 11 | Màn hình khi chưa có phiên (mở địa chỉ không có mã khởi động, hoặc phiên hết hạn) không có SCR | Hiện thông báo "Chưa có phiên làm việc. Hãy mở địa chỉ có mã khởi động mà lệnh sdlc serve in ra", phần tử gốc mang `data-scr="SESSION"`; như trang tạm của máy chủ ở TSK-017 |

## 3. Phiên bản thư viện

Theo mục 7 của TSD: React 19.2.9, Vite 8.4.0 (TSD ghi "7 trở lên"; Vitest 5 đã dùng Vite 8), Mantine 8.3.18 (Mantine 9 đã ra nhưng TSD chốt 8), React Router 7.18.6, TanStack Query 5.108.4, i18next 27.2.7 và react-i18next 18.0.2 (TSD ghi "25 và 15 trở lên"), openapi-typescript 7.13.0. Không cần sửa TSD.

## 4. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, cổng | Không đổi |
| BRD | Không đổi |
| SRS | Điểm 3 thêm một trường không bắt buộc vào bảng trường SCR-01; không thêm FR, BR, NFR hay mã lỗi |
| Giao diện | Điểm 3, 6, 7 thêm phần so với prototype; điểm 4, 6, 7 bớt phần mà API chưa có dữ liệu |
| Kiến trúc | Điểm 2 làm rõ cách nạp chủ đề dưới CSP đã ký; không đổi CSP, không thêm thành phần |
| Dữ liệu, API | Điểm 10 thêm một lược đồ vào `openapi.yaml` (không đổi hành vi máy chủ) |
| Kế hoạch triển khai | Không đổi TSK. Nối ô giai đoạn của SCR-04 sang SCR-06 thuộc TSK-023 |
| Mã nguồn | Đã làm theo đề xuất trên nhánh `tsk/TSK-019` đến `tsk/TSK-021`. Điểm 1 đã đưa vào `tools/dev/licenses.mjs` sau khi được duyệt; `npm run licenses -- --check` đạt |

## 5. Tài liệu sẽ cập nhật khi được duyệt

| Tài liệu | Chỗ sửa | Phiên bản |
|---|---|---|
| Sổ ADR (`TSD-ADR.vi.md`) | ADR-022: thêm 0BSD vào danh sách giấy phép | 0.5 lên 0.6 |
| DDD-00 | Mục 5.16 (điểm 2); lược đồ `DoctorCheck` (điểm 10) | 0.6 lên 0.7 |
| `docs/DDD/api/openapi.yaml` | Lược đồ `DoctorCheck` cho `runDoctor` (sinh lại bằng `tools/tsd-ddd/gen.py`), rồi sinh lại kiểu của giao diện bằng `tools/dev/gen-web-api.mjs` | Theo DDD-00 |
| SRS-00 | Bảng trường SCR-01 ở mục 7.2 (điểm 3) | 0.5 lên 0.6 |
| `tools/dev/licenses.mjs`, `THIRD-PARTY.md` | Thêm 0BSD, sinh lại danh mục thành phần | |
| `docs/PLAN/PLAN-P0.md`, PLAN tổng quan | Sinh lại bằng `tools/plan/gen.py`: thực thể `DoctorCheck` thêm vào mục thiết kế của TSK-013 (nơi đã viết `runDoctor`), tập mục thiết kế của đợt P0 từ 62 lên 63, tỷ lệ phủ vẫn 100,0 %. Không thêm, bớt TSK | |

Prototype SCR-01 và `strings.json` (điểm 3, 9) sửa ở lần cập nhật giai đoạn 4 kế tiếp, không trong CR này. Sau khi sửa: chạy `python3 tools/tsd-ddd/verify.py`, `python3 tools/plan/gen.py --check`, `sdlc check` và `npm run licenses -- --check`.
