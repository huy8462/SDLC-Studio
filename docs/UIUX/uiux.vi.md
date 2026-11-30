---
sdlc: 1
id: UIUX
type: UIUX
stage: 4
title: Thuyết minh UI/UX và prototype của SDLC Studio (giai đoạn 4)
language: vi
version: "0.2"
---
# Thuyết minh UI/UX và prototype của SDLC Studio (giai đoạn 4)

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | UIUX |
| Phiên bản | 0.2 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| SRS nguồn | [SRS tổng quan](../SRS/SRS-SDLC-Studio-tong-quan.vi.md) bản 0.3, [SRS-00](../SRS/SRS-00-loi-va-nen-tang-web.vi.md) bản 0.3, SRS-01 đến SRS-08 bản 0.2 |
| Thiết kế nguồn | [TSD tổng quan](../TSD/TSD-SDLC-Studio-tong-quan.md) bản 0.1, [DDD-04](../DDD/DDD-04-thiet-ke-ui-ux-va-prototype.vi.md) bản 0.1 |
| Sản phẩm của giai đoạn | `tokens.json`, `screens.yaml`, `flows.yaml`, `prototype/`, `strings.json`, tài liệu này |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ | Lập bản đầu tiên cùng bộ quy chuẩn giao diện, prototype 77 màn hình và 67 luồng | Chủ sản phẩm ký TSD, DDD, xác nhận Mantine và yêu cầu làm giai đoạn 4 | 0.1 |
| 0.1 | 29/11/2026 | Thuộc tính, mục 7, 8, 11 | Ghi nhận chủ sản phẩm ký chốt giai đoạn 4 và duyệt các đề xuất ở mục 8; ảnh chụp là bằng chứng sinh lại được | Chủ sản phẩm ký ngày 29/11/2026 | 0.1 (đã ký) |
| 0.1 | 29/11/2026 | Mục 1, 6, 7, 8 và prototype | Dựng lại prototype theo SRS sau hai yêu cầu thay đổi đã duyệt: 48 trường đề xuất thành trường của SRS; trạng thái lỗi tải dữ liệu dùng ERR-PRJ-06; SCR-53, SCR-54 thiết kế lại theo kế hoạch triển khai chi tiết; thêm luồng UC-15.5 | Yêu cầu thay đổi số 3 và số 4, chủ sản phẩm duyệt ngày 29/11/2026 | 0.2 |

## 1. Phạm vi và kết quả

Giai đoạn 4 thiết kế giao diện cho toàn bộ 77 màn hình (SCR) trong danh mục của SRS tổng quan và dựng prototype bấm được. Kết quả:

| Hạng mục | Số lượng | Nơi lưu |
|---|---|---|
| Bộ quy chuẩn giao diện | 1 bộ, 7 nhóm giá trị, 23 thành phần dùng lại | `docs/UIUX/tokens.json` |
| Màn hình đã thiết kế | 77 trên 77 SCR | `docs/UIUX/prototype/<SCR>/` |
| Thiết kế theo trạng thái | 384 | `docs/UIUX/screens.yaml` |
| Luồng màn hình | 68, mỗi UC một luồng, 108 thao tác chuyển màn hình | `docs/UIUX/flows.yaml` |
| Chuỗi giao diện | 1859, đủ tiếng Việt và tiếng Anh | `docs/UIUX/strings.json` |
| Ảnh chụp | 154 (trạng thái mặc định của 77 SCR ở 2 kích thước) | `.sdlc/stages/S4/screenshots/` |

Prototype là HTML và CSS tĩnh, mở trực tiếp `docs/UIUX/prototype/index.html` bằng trình duyệt, không cần mạng và không cần cài gì. Toàn bộ dữ liệu trên màn hình là dữ liệu mẫu (NFR-02): dự án mẫu là chính SDLC Studio, ba người dùng mẫu là Minh An, Thu Hà, Quốc Bảo.

## 2. Nguyên tắc thiết kế

1. **Mã là đường đi.** Mọi mã FR, BR, SCR, CHK, CR, TC, DEF trên màn hình đều là một nhãn mono bấm được, dẫn tới màn hình tra cứu theo mã (SCR-18). Người dùng không phải nhớ mã nằm ở tài liệu nào.
2. **Cổng luôn nhìn thấy.** Thanh điều hướng trái có 8 giai đoạn kèm chấm trạng thái cổng; tổng quan dự án (SCR-04) có 8 ô giai đoạn. Trạng thái cổng dùng một bộ nhãn duy nhất ở mọi nơi: Đang soạn, Chờ ký, Đã ký, Mở lại, Máy kiểm không đạt.
3. **Việc của tác tử có màu riêng.** Mọi thứ do tác tử làm (đang chạy, bản nháp, review) dùng màu tím, tách khỏi màu xanh dương của thao tác người dùng, để người ký biết phần nào do máy soạn.
4. **Lỗi nói rõ mã và cách xử lý.** Thông báo lỗi lấy nguyên câu từ bảng ERR của SRS, kèm mã ERR và nút dẫn tới chỗ sửa.
5. **Không có quyền thì vẫn thấy, nhưng không bấm được.** Nút mà người dùng không có quyền được giữ lại ở dạng mờ kèm lý do, thay vì ẩn đi, để người dùng biết thao tác có tồn tại và ai làm được.
6. **Mật độ vừa phải cho người làm tài liệu.** Bảng là thành phần chính; bảng rộng cuộn ngang trong khung riêng, trang không cuộn ngang ở cả hai kích thước.
7. **Song ngữ từ đầu.** Không chuỗi nào viết cứng; mọi chuỗi nằm trong `strings.json` (NFR-05).

## 3. Bộ quy chuẩn giao diện

Nguồn gốc duy nhất là `tokens.json` theo định dạng W3C Design Tokens. `prototype/assets/tokens.css` được sinh từ tệp này; giai đoạn 5 dùng lại đúng tệp đó để dựng theme Mantine (đóng Open item 54: thư viện thành phần là Mantine).

| Nhóm | Nội dung | Ghi chú |
|---|---|---|
| `color` | 6 thang 10 bậc: gray, primary (xanh dương, bậc 6 là `#13699b`), green, red, yellow, violet; cùng các màu ngữ nghĩa body, surface, text, dimmed, border, focus | Cấu trúc 10 bậc trùng cách Mantine định nghĩa màu |
| `typography` | Phông hệ thống cho chữ, phông mono cho mã; 6 cỡ chữ từ 0,75 rem đến 1,375 rem; 3 độ đậm; 2 chiều cao dòng | Không tải phông từ mạng, hiển thị đủ dấu tiếng Việt (NFR-03) |
| `spacing` | 7 bậc từ xxs đến xxl | |
| `radius`, `shadow` | 3 bậc bo góc, 2 bậc đổ bóng | |
| `size` | Chiều cao thanh trên, bề rộng thanh điều hướng, bề rộng nội dung, biểu mẫu, ô điều khiển | |
| `components` | 23 thành phần dùng lại kèm tên thành phần Mantine tương ứng | Bảng dưới |

Bản 0.1 có một giao diện sáng. Giao diện tối chưa làm vì SRS không yêu cầu.

**Thành phần dùng lại và thành phần Mantine tương ứng**

| Thành phần | Mantine | Dùng cho |
|---|---|---|
| AppShell | AppShell | Khung ứng dụng: thanh trên, điều hướng trái, vùng nội dung |
| NavLink | NavLink | Mục điều hướng, nhóm theo giai đoạn |
| PageHeader | Group + Title | Tiêu đề màn hình, mô tả, nhóm nút |
| Button | Button | Nút chính, phụ, nguy hiểm, mờ; trạng thái không có quyền |
| Badge | Badge | Nhãn trạng thái tài liệu, cổng, CR, CHK, mức |
| CodeChip | Code + Anchor | Mã định danh bấm được |
| Card, StageTile | Card | Thẻ nội dung; ô giai đoạn kèm trạng thái cổng |
| Stat | Paper + Text | Chỉ số |
| DataTable, Toolbar | Table + ScrollArea, Group | Bảng dữ liệu và hàng bộ lọc |
| Tabs | Tabs | Chuyển nội dung trong một màn hình |
| Field | TextInput, Textarea, Select, Checkbox, Radio, FileInput | Trường biểu mẫu |
| Alert, RoleNotice | Alert | Thông báo; dải báo thiếu quyền |
| EmptyState, Skeleton | Stack + Text, Skeleton | Trạng thái rỗng, đang tải |
| KeyValue | SimpleGrid | Nhãn và giá trị |
| Timeline, Progress | Timeline, Progress | Lịch sử, tiến độ |
| Diagram | Paper | Khung sơ đồ |
| DocView | Grid + TypographyStylesProvider | Vùng đọc tài liệu |
| Dialog | Modal | Hộp thoại xác nhận |

## 4. Kiến trúc thông tin

Khung ứng dụng có ba vùng: thanh trên (tên dự án, ô tra cứu theo mã, tác tử đang chạy, người dùng, đổi ngôn ngữ), thanh điều hướng trái và vùng nội dung. Trên điện thoại, thanh điều hướng thu vào nút mở.

Thanh điều hướng có 6 nhóm:

| Nhóm | Màn hình |
|---|---|
| Dự án | Tổng quan dự án (SCR-04) |
| Giai đoạn | 8 giai đoạn; mỗi giai đoạn mở ra không gian làm việc (SCR-06) và các màn hình riêng của giai đoạn đó |
| Tài liệu | Xem và sửa tài liệu, so sánh phiên bản, xuất bản (SCR-07 đến SCR-09) |
| Cổng và truy vết | Kết quả CHK, ký duyệt, lịch sử hồ sơ ký, ma trận truy vết, tra cứu theo mã, danh sách CR (SCR-10 đến SCR-18) |
| Tác tử và báo cáo | Tiến độ tác tử, báo cáo thời gian và chi phí, báo cáo cổng, bộ đề đánh giá |
| Cấu hình | Cấu hình dự án, người dùng và vai trò, kết nối Claude, gói miền |

Ba màn hình nằm ngoài khung dự án: thiết lập lần đầu (SCR-01), danh sách dự án (SCR-02), tạo dự án (SCR-03).

Số màn hình theo nhóm: lõi và nền tảng 23, giai đoạn 1 có 6, giai đoạn 2 có 7, giai đoạn 3 có 8, giai đoạn 4 có 6, giai đoạn 5 có 5, giai đoạn 6 có 7, giai đoạn 7 có 9, giai đoạn 8 có 6.

## 5. Trạng thái thiết kế

Theo BR-S4-21, mỗi SCR có: mặc định, đang tải, rỗng, lỗi và một trạng thái cho mỗi mức phân quyền ở cột "Quyền" của SRS. Màn hình không tải dữ liệu (ví dụ biểu mẫu tạo mới) được đánh dấu `noDataLoad` kèm lý do trong `screens.yaml` và không có trạng thái đang tải, rỗng. Tổng cộng 384 thiết kế.

Mỗi tệp HTML theo quy ước của DDD-04 mục 2.2: `<main data-scr data-state>`, trường nhập liệu mang `data-field` đúng tên trong bảng trường của SRS, thao tác chuyển màn hình là `<a data-action>`, trạng thái lỗi mang `data-err`, màu, cỡ chữ và khoảng cách chỉ dùng `var(--…)`.

Thanh đen trên cùng của mỗi trang là thanh prototype, không thuộc sản phẩm: nó hiện mã SCR, cho chuyển giữa các trạng thái, mở đặc tả (FR, UC liên quan) và đổi ngôn ngữ.

## 6. Luồng màn hình

`flows.yaml` có 68 luồng, đúng một luồng cho mỗi UC của bộ SRS. Mỗi nút là một SCR, mỗi cạnh là một thao tác có thật trên prototype. Trang mục lục của prototype liệt kê các luồng để bấm thử.

## 7. Kết quả kiểm tra của cổng 4

Kiểm tra bằng `tools/uiux/verify.py` (đọc tệp) và `tools/uiux/capture.js` (mở từng trang bằng Chromium, chạy axe-core 4.14, bấm từng luồng).

| Kiểm tra | Loại | Nội dung | Kết quả |
|---|---|---|---|
| CHK-S4-01 | Chặn | Mỗi SCR có màn hình trong prototype với đủ trạng thái của BR-S4-21 | Đạt: 77 trên 77 SCR, 384 thiết kế |
| CHK-S4-02 | Chặn | Mỗi màn hình mang một mã SCR có trong SRS và SCR đó ghi ít nhất một FR | Đạt |
| CHK-S4-03 | Chặn | Tập trường của thiết kế bằng bảng trường của SCR | Đạt: mọi trường khớp bảng trường của SRS sau yêu cầu thay đổi số 4, không còn trường đề xuất |
| CHK-S4-04 | Chặn | Trình duyệt bấm được từng luồng từ nút đầu tới nút cuối | Đạt: 68 trên 68 |
| CHK-S4-05 | Chặn | Màu, cỡ chữ, khoảng cách chỉ dùng giá trị của bộ quy chuẩn | Đạt |
| CHK-S4-06 | Chặn | Không có vi phạm khả năng truy cập mức nghiêm trọng (WCAG 2.2 AA) | Đạt: 0 critical, 0 serious, 0 moderate, 0 minor trên 384 thiết kế |
| CHK-S4-07 | Chặn | Không có nhận xét ở trạng thái Mới | Đạt: chưa có nhận xét nào; nhận xét của chủ sản phẩm khi dùng thử sẽ được ghi và xử lý trước khi ký |
| CHK-S4-08 | Chặn | Đủ ảnh chụp: số trạng thái × số kích thước | Đạt theo SRS-04 bản 0.2: repo lưu `index.yaml` và 154 ảnh trạng thái mặc định ở 1440 × 900 và 390 × 844; ảnh các trạng thái khác sinh lại bằng `capture.js --shots all` |
| CHK-S4-09 | Gắn cờ | Ảnh không có chữ tràn, phần tử chồng nhau, nội dung bị cắt | Đã xem tay một số ảnh, chưa xem hết; máy xác nhận 0 trang tràn ngang |
| CHK-S4-10 | Gắn cờ | Thông báo lỗi khớp bảng ERR của SRS | Đạt (xem điểm 4 ở mục 8) |
| CHK-S4-11 | Thống kê | Số liệu thiết kế | 77 SCR, 384 thiết kế, 68 luồng, 108 cạnh |

Ngoài ra: 0 trang tràn ngang ở cả hai kích thước; 1859 trên 1859 chuỗi có tiếng Anh. Kiểm tra khả năng truy cập là kiểm tra tự động; nó không thay cho việc dùng thử bằng bàn phím và trình đọc màn hình.

Bằng chứng của commit `9246230` nằm ở `.sdlc/stages/S4/`: `screenshots/index.yaml` cùng 154 ảnh, `a11y/9246230.yaml`, `flows/9246230.yaml`.

Kết luận: 8 trên 8 kiểm tra loại Chặn đạt theo bộ SRS hiện hành (SRS-04 bản 0.2).

## 8. Điểm lệch và đề xuất thay đổi

Khi dựng thiết kế phát sinh các điểm dưới đây. **Quyết định ngày 29/11/2026:** chủ sản phẩm duyệt các đề xuất 1 đến 5. Với điểm 5, chọn phương án (a): ảnh chụp là bằng chứng sinh lại được, repo chỉ lưu `index.yaml` và ảnh trạng thái mặc định. Các thay đổi tương ứng trên SRS-00, SRS-04, DDD-04 và bảng trường của 16 SCR được cập nhật vào bản kế tiếp của các tài liệu đó. Điểm 6 giữ nguyên hiện trạng.

**Đã áp dụng (bản 0.2):** yêu cầu thay đổi số 4 đã đưa các điểm 1 đến 5 vào SRS-00 bản 0.4, SRS-04 bản 0.2, DDD-04 bản 0.2 và bảng trường của 16 SCR. Prototype đã dựng lại theo đó: không còn trường `data-field-proposed`, trạng thái lỗi tải dữ liệu dùng ERR-PRJ-06. Cột "Hiện trạng trong prototype" dưới đây là hiện trạng của bản 0.1, giữ lại để truy vết.

| # | Điểm | Hiện trạng trong prototype | Đề xuất |
|---|---|---|---|
| 1 | DDD-04 mục 2.2 chỉ cho prototype tải `tokens.css` và `proto.css` | Prototype tải thêm hai tệp cục bộ `proto.js` và `strings.en.js` để đổi ngôn ngữ ngay trên trang | CR trên DDD-04: cho phép hai tệp này |
| 2 | 16 SCR có ô nhập liệu nhưng SRS chưa có bảng trường (Open item 48) | 48 trường được đánh dấu `data-field-proposed`, liệt kê ở `proposed-fields.json`; CHK-S4-03 chỉ so các trường SRS đã có | CR trên SRS: bổ sung bảng trường cho 16 SCR này, đóng Open item 48 |
| 3 | SRS không có mã lỗi chung cho "không tải được dữ liệu" | Màn hình không có ERR riêng dùng ERR-PRJ-05 ở trạng thái lỗi | CR trên SRS-00: thêm một ERR chung cho lỗi tải dữ liệu |
| 4 | Một số câu ERR trong SRS có đuôi ", kèm …" mô tả dữ liệu đi kèm | Giao diện hiện câu thông báo không có đuôi, dữ liệu đi kèm hiện thành dòng riêng | Làm rõ ở CHK-S4-10: so khớp sau khi bỏ đuôi |
| 5 | BR-S4-22 và CHK-S4-08 (Chặn) yêu cầu ảnh chụp mọi trạng thái ở mọi kích thước: 384 × 2 = 768 ảnh | Repo lưu 154 ảnh của trạng thái mặc định (28 MB). Đủ 768 ảnh nặng khoảng 150 MB nên chưa đưa vào repo; `capture.js --shots all` chụp đủ khi cần | Chủ sản phẩm chọn một trong hai: (a) CR trên SRS-04 và DDD-04 để ảnh chụp là bằng chứng sinh lại được, repo chỉ lưu `index.yaml` và ảnh trạng thái mặc định; (b) giữ nguyên quy tắc và đưa đủ 768 ảnh vào repo |
| 6 | Tài liệu giai đoạn cần hai ngôn ngữ | Giao diện đã đủ hai ngôn ngữ; tài liệu này mới có bản tiếng Việt, như các bộ BRD, SRS, TSD, DDD | Lập bản tiếng Anh cùng lúc với các bộ tài liệu khác |

Giới hạn đã biết của bản tiếng Anh trên prototype: tên mức phân quyền trên thanh prototype và một số câu dữ liệu mẫu ghép từ nhiều phần (dòng hoạt động gần đây) vẫn hiện tiếng Việt.

## 9. Open item liên quan

| Open item | Nội dung | Trạng thái sau giai đoạn 4 |
|---|---|---|
| 33 | Mức khả năng truy cập: WCAG 2.2 AA | Prototype đạt mức này bằng kiểm tra tự động; đề xuất chốt |
| 34 | Kích thước màn hình để chụp | Dùng 1440 × 900 và 390 × 844; đề xuất chốt |
| 35 | Hình thức prototype | HTML tĩnh theo DDD-04; đề xuất chốt |
| 48 | Bảng trường của màn hình còn thiếu trong SRS | Xem đề xuất 2 ở mục 8 |
| 54 | Thư viện thành phần giao diện | Đã đóng: chủ sản phẩm xác nhận Mantine ngày 29/11/2026 |

## 10. Cách sinh lại và kiểm tra

```
python3 tools/uiux/gen.py        # sinh prototype, screens.yaml, flows.yaml, strings.json từ SRS
python3 tools/uiux/verify.py     # kiểm tra tĩnh của cổng 4
node tools/uiux/capture.js --axe <đường dẫn axe.min.js> --out .sdlc/stages/S4 --shots default --commit <mã commit>
```

Chi tiết ở [tools/uiux/README.md](../../tools/uiux/README.md). Bộ sinh này là công cụ tạm của giai đoạn thiết kế; từ giai đoạn 5, CMP-24 thay thế nó.

## 11. Phê duyệt

| Vai trò | Người ký | Ngày | Quyết định |
|---|---|---|---|
| Chủ sản phẩm | Chủ sản phẩm | 29/11/2026 | Đã ký; duyệt đề xuất 1 đến 5 ở mục 8, điểm 5 theo phương án (a) |
