# Yêu cầu thay đổi số 3. Bổ sung kế hoạch triển khai chi tiết ở giai đoạn 5

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 3 (hai yêu cầu thay đổi số 1 và số 2 nằm ở mục 11 của TSD) |
| Ngày | 29/11/2026 |
| Người đề xuất | Chủ sản phẩm (Huy) |
| Nguyên văn | "Đánh giá bổ sung kế hoạch triển khai chi tiết ở giai đoạn 5 lập trình và cập nhật các tài liệu BRD, SRS, TSD, DDD liên quan" |
| Mức ưu tiên | Bắt buộc, Pha 3 |
| Trạng thái | Chờ duyệt. Các tài liệu đã được cập nhật trên nhánh `claude/project-thread-oeuomv`; bản đã ký ở thư mục dự án và trên máy của chủ sản phẩm chưa bị thay |
| Người soạn | Claude |

## 1. Cách hiểu yêu cầu

"Kế hoạch triển khai chi tiết" được hiểu là kế hoạch hiện thực thiết kế thành mã nguồn (implementation plan) của một đợt lập trình: làm gì, theo thứ tự nào, ở lớp nào (cơ sở dữ liệu, backend, API, frontend, tích hợp), và mỗi công việc được làm qua những bước nào, trước khi viết mã. Đây là thay đổi lên yêu cầu của sản phẩm SDLC Studio ở giai đoạn 5, không phải việc triển khai lên môi trường (giai đoạn 7).

Cách hiểu thứ hai, lập ngay một bản kế hoạch triển khai cụ thể để lập trình chính SDLC Studio, chưa làm trong yêu cầu thay đổi này vì giai đoạn 4 chưa được ký (quy tắc ký tài liệu giai đoạn hiện tại trước khi lập tài liệu giai đoạn kế tiếp). Yêu cầu thay đổi này đã chuẩn bị sẵn cho việc đó: cấu trúc của kế hoạch được định nghĩa ở BRQ-S5-25, BRQ-S5-26, và BRD-05 ghi rõ kế hoạch của Pha 0 đến Pha 2 sẽ lập ngoài sản phẩm theo đúng cấu trúc này sau khi cổng 4 được ký.

## 2. Đánh giá

### 2.1. Hiện trạng trước thay đổi

Giai đoạn 5 đã có "kế hoạch công việc", nhưng chỉ ở mức danh sách việc:

| Nội dung | Đã có ở bản đã ký | Mã |
|---|---|---|
| Tách DDD thành TSK; mỗi TSK có mô tả, CMP, FR, TSK phụ thuộc, điều kiện hoàn thành | Có | BRQ-S5-11, FR-S5-01 |
| Người dùng sửa, gộp, tách, sắp lại TSK rồi duyệt | Có | BRQ-S5-12, FR-S5-02, FR-S5-17 |
| Khi duyệt, mỗi FR của đợt có ít nhất một TSK; phụ thuộc không tạo vòng | Có | FR-S5-17, BR-S5-22 |
| Gói ngữ cảnh cho tác tử code | Có | FR-S5-03 |

### 2.2. Khoảng trống

| STT | Khoảng trống | Hệ quả nếu để nguyên |
|---|---|---|
| 1 | Kế hoạch không có phần tổng quan: cách tiếp cận, thứ tự xây theo lớp, mốc, rủi ro | Người duyệt chỉ thấy một bảng việc, không thấy đợt lập trình sẽ đi theo đường nào |
| 2 | TSK không có bước thực hiện. Cách làm (tệp nào, test nào, kiểm tra thế nào) do tác tử code tự quyết trong phiên | Con người chỉ thấy cách làm sau khi mã đã viết xong; sai hướng thì tốn một lần chạy tác tử và một lần trả lại |
| 3 | TSK không có lớp và không khai báo mục thiết kế phải hiện thực. Điều kiện duyệt chỉ là "mỗi FR có ít nhất một TSK" | Một FR có TSK backend nhưng thiếu TSK cho màn hình, điểm cuối hay bảng dữ liệu thì kế hoạch vẫn duyệt được; thiếu sót chỉ lộ ra ở giai đoạn 6 |
| 4 | Sau khi duyệt, không có cách sửa kế hoạch | Việc phát sinh giữa đợt (TSK mới, đổi cách làm) không có đường đi hợp lệ |
| 5 | Thiết kế đổi qua CR thì các TSK chưa làm không được báo | Tác tử code có thể làm theo kế hoạch đã lỗi thời |
| 6 | Không có tiến độ theo lớp, theo mốc | Chỉ có số liệu thống kê ở cổng 5 |

Đối chiếu với các dự án đã khảo sát ở tài liệu nghiên cứu: các khung dẫn đầu ở giai đoạn lập trình đều có một bước kế hoạch triển khai nằm giữa thiết kế và mã, và đều cho con người duyệt trước khi viết mã (spec-kit có `plan` rồi `tasks`; Kiro có danh sách việc sinh từ thiết kế; BMAD có tệp story kèm các việc con; superpowers có skill viết kế hoạch với từng bước nêu tệp và test). Phần đối chiếu này dựa trên hiểu biết sẵn có về các dự án đó, không khảo sát lại trong yêu cầu thay đổi này.

### 2.3. Kết luận

Nên bổ sung. Lý do:

1. Nó lấp đúng chỗ hổng trong chuỗi truy vết: hiện có FR tới TSK, nhưng chưa có mục thiết kế (thực thể, điểm cuối, màn hình, tích hợp) tới TSK. Thêm bảng phủ thiết kế thì máy kiểm bắt được việc thiếu ngay lúc duyệt kế hoạch.
2. Nó đặt một điểm duyệt của con người trước khi tốn lượng sử dụng Claude cho việc viết mã, đúng tinh thần "người nhận là con người" của BR-S5-05.
3. Dự án mẫu là chính SDLC Studio, nên cấu trúc kế hoạch này cũng là cấu trúc sẽ dùng để lập trình sản phẩm.

Điều cần cân nhắc: kế hoạch chi tiết lập trước có thể lỗi thời, và việc lập kế hoạch tốn thêm công. Cách xử lý đã đưa vào thiết kế: tác tử soạn, người chỉ rà và duyệt; bước thực hiện là hướng dẫn, thước đo nhận TSK vẫn là các kiểm tra; có bản sửa đổi và dấu cần rà lại.

Phạm vi được giữ gọn: không thêm màn hình mới (mở rộng SCR-53 và SCR-54), không thêm thành phần, không thêm tích hợp, không sửa nội dung của bất kỳ FR nào đã ký (chỉ thêm mã mới).

## 3. Nội dung thay đổi

| Nhóm | Thêm mới | Ý chính |
|---|---|---|
| Kế hoạch có phần tổng quan | BRQ-S5-25, FR-S5-18 | Phạm vi đợt, cách tiếp cận, thứ tự xây theo lớp, mốc, rủi ro, mã commit cơ sở của thiết kế; xuất được thành tệp Markdown để đọc |
| TSK có lớp và bước thực hiện | BRQ-S5-26, FR-S5-19, BR-S5-08, BR-S5-25 | Mỗi TSK thuộc một lớp (cơ sở dữ liệu, backend, API, frontend, tích hợp, khác), khai báo mục thiết kế phải hiện thực, và có các bước: việc làm, tệp dự kiến, mã BR của test, cách kiểm tra xong. TSK không có bước thì không giao được. Tác tử code nhận các bước qua API-08 |
| Bảng phủ thiết kế | BRQ-S5-27, FR-S5-20, BR-S5-09, BR-S5-26, CHK-S5-13 | Mỗi thực thể, điểm cuối, màn hình, tích hợp của đợt phải có TSK, hoặc được ghi để lại kèm lý do. Tỷ lệ phủ phải bằng 100,0 % thì mới duyệt được; cổng 5 kiểm lại với TSK đã nhận |
| Bản sửa đổi kế hoạch | BRQ-S5-28, FR-S5-21, UC-15.5 | Sau khi duyệt, đổi kế hoạch qua bản sửa đổi có lý do và duyệt lại; TSK đã nhận không đổi; số bản của kế hoạch tăng 1 |
| Dấu cần rà lại | BRQ-S5-28, FR-S5-22 | CR được duyệt hoặc thiết kế đổi so với commit cơ sở thì TSK chưa nhận bị ảnh hưởng được gắn dấu và không giao được cho tới khi rà xong |
| Tiến độ | BRQ-S5-29, FR-S5-23 | Số TSK theo trạng thái, theo lớp và theo mốc (Nên có) |
| Kiểm tra bổ trợ | CHK-S5-14, BR-S5-27 | Gắn cờ khi mã chạm tệp ngoài danh sách dự kiến; cảnh báo khi TSK quá lớn |
| Mã lỗi | ERR-S5-08, ERR-S5-09, ERR-S5-10 | Kế hoạch chưa đủ chi tiết; TSK cần rà lại trước khi giao; bản sửa đổi không hợp lệ |

## 4. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi | Không đổi bảng phạm vi theo pha. Mọi mã mới thuộc Pha 3 |
| Nghiệp vụ | Thêm BR-S5-08, BR-S5-09 (BRD), BR-S5-25 đến 27 (SRS, có ví dụ số). Không sửa BR đã có |
| Quy trình | Sửa bước 1 đến 3 của quy trình ở BRD-05; sửa lưu đồ và bảng bước ở SRS-05, thêm bước 2a |
| Chức năng | Thêm FR-S5-18 đến 23, UC-15.5; sửa tên UC-15.1 và điều kiện, luồng của UC-15.2. FR-S5-01 đến 17 giữ nguyên |
| Giao diện | SCR-53 và SCR-54 thêm nội dung và hai bảng trường; không thêm SCR. Ảnh hưởng tới thiết kế giao diện của giai đoạn 4 đang làm |
| Tích hợp | API-08 thêm đầu vào "các bước thực hiện của TSK". Không thêm API |
| Dữ liệu | Thêm 3 đối tượng (bước thực hiện, bản sửa đổi, mục để lại); thêm thuộc tính cho kế hoạch và TSK; kế hoạch có thêm trạng thái Đang sửa đổi |
| NFR | Không |
| Kiến trúc | Không thêm thành phần; CMP-25 nhận thêm trách nhiệm; thêm ADR-023 |
| Cổng | Cổng 5 thêm CHK-S5-13 (Chặn), CHK-S5-14 (Gắn cờ); CHK-S5-12 thêm hai số thống kê |
| Open item | Thêm Open item 58 (điểm mở 05-4 của BRD-05): ngưỡng cảnh báo cỡ TSK |
| Tiến độ, chi phí | (đề xuất) Khối lượng lập trình của giai đoạn 5 tăng: 5 điểm cuối, 3 thực thể, 2 kiểm tra, phần mở rộng của 2 màn hình và của skill lập kế hoạch |

## 5. Tài liệu đã cập nhật

| Tài liệu | Bản cũ | Bản mới | Thay đổi chính |
|---|---|---|---|
| BRD-05 | 1.0 | 1.1 | BRQ-S5-25 đến 29, BR-S5-08, 09, CHK-S5-13, 14, điểm mở 05-4, tiêu chí nghiệm thu 5 và 6 |
| BRD README | | | Số lượng: 153 BRQ chi tiết, 61 BR, 102 CHK, 25 điểm mở riêng |
| SRS-05 | 0.1 | 0.2 | FR-S5-18 đến 23, UC-15.5, BR-S5-25 đến 27, ERR-S5-08 đến 10, SCR-53, SCR-54, API-08, CHK-S5-13, 14, tiêu chí chấp nhận 8 đến 10, bảng truy vết 19 trên 19 |
| SRS tổng quan | 0.3 | 0.4 | Số lượng, danh sách chức năng, dòng truy vết của BRQ-S5-01, Open item 58 |
| SRS README | | | Số lượng: 219 FR, 68 UC, 81 mã lỗi |
| TSD | 0.1 | 0.2 | CMP-25, mục 11 (yêu cầu thay đổi số 3), Open item 58, mục 14 |
| Sổ ADR | 0.1 | 0.2 | ADR-023 |
| Bảng gán yêu cầu | 0.1 | 0.2 | Sinh lại: 219 trên 219 FR được gán |
| DDD-05 | 0.1 | 0.2 | Thực thể, trạng thái, mục 5.1 viết lại, mục 5.8 và 5.9 mới, 5 điểm cuối mới, sơ đồ tuần tự UC-15.5, CHK-S5-13, 14 |
| DDD tổng quan | 0.1 | 0.2 | Số sơ đồ tuần tự: 68 |
| openapi.yaml, integrations.yaml | 0.1.0 | 0.2.0 | 175 điểm cuối, 104 thực thể; API-08 nhận `steps` |

BRD tổng quan không đổi: BRQ-S5-01 ("chuyển tài liệu thiết kế đã duyệt thành kế hoạch công việc") đã bao trùm nội dung mới. Các tài liệu của giai đoạn khác không đổi.

Kết quả rà soát bằng `tools/tsd-ddd/verify.py` sau thay đổi: đạt cả 23 kiểm tra (68 UC có đủ 68 sơ đồ tuần tự; 219 FR được gán thành phần; 102 CHK và 81 ERR của SRS đều có trong DDD).

## 6. Ai cần làm gì

| Mã | Thay đổi | Ai cần làm gì |
|---|---|---|
| SCR-53, SCR-54 | Thêm phần tổng quan, bước thực hiện, bảng phủ thiết kế, tiến độ, bản sửa đổi, dấu cần rà lại | Giai đoạn 4 (UI/UX): thiết kế hai màn hình này theo SRS-05 bản 0.2 sau khi yêu cầu thay đổi được duyệt |
| FR-S5-18 đến 23 | Chức năng mới của CMP-25 | Giai đoạn 5: lập trình ở Pha 3 |
| CHK-S5-13, CHK-S5-14, ERR-S5-08 đến 10 | Kiểm tra và mã lỗi mới | Giai đoạn 6: thêm test case; tiêu chí chấp nhận 8 đến 10 của SRS-05 |
| Bộ BRD dạng trang web | BRD-05 đổi | Dựng lại trang đọc bộ BRD sau khi duyệt |

## 7. Điểm chờ chủ sản phẩm

1. Duyệt yêu cầu thay đổi này và ký phần thay đổi của BRD-05 bản 1.1, SRS-05 bản 0.2, SRS tổng quan bản 0.4, TSD bản 0.2, DDD-05 bản 0.2. Sau khi ký, các bản mới được chép sang thư mục dự án và máy của chủ sản phẩm, thay cho bản đã ký trước.
2. Open item 58: ngưỡng cảnh báo cỡ TSK (đề xuất: hơn 10 bước hoặc hơn 15 tệp dự kiến, chỉ cảnh báo, không chặn duyệt).
3. Các điểm do người soạn tự đề xuất, cần chủ sản phẩm biết: sáu lớp của TSK (BR-S5-25); tỷ lệ phủ thiết kế phải bằng 100,0 % mới duyệt được, với ngoại lệ "để lại kèm lý do" (BR-S5-26); CHK-S5-14 là loại Gắn cờ chứ không Chặn; FR-S5-23 (tiến độ) ở mức Nên có.
