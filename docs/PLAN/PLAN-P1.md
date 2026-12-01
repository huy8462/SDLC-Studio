# Kế hoạch triển khai chi tiết đợt P1: Pha 1. Yêu cầu

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P1 |
| Phiên bản | 0.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm ký ngày 30/11/2026; mọi TSK ở Sẵn sàng |
| Ngày lập | 29/11/2026 |
| Đợt | P1, số bản 1 |
| Mã commit cơ sở của thiết kế | `3133ff8` (nhánh `claude/project-thread-oeuomv`: SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, prototype 0.2) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P1.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P1.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

81 FR có cột Pha bằng 1 trong bảng gán yêu cầu của TSD: FR-AIC-04 đến 07, FR-AIC-11, FR-CHG-01 đến 09, FR-DOC-04, FR-DOC-07 đến 09, FR-EVL-02, FR-EVL-03, FR-GAT-01 đến 17, FR-PUB-01 đến 10, FR-S1-01 đến 16, FR-S2-01 đến 13, FR-S2-15, FR-S2-16, FR-TRC-06 đến 08.

Đợt có 56 TSK, tổng 121 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 12 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 133 mục; tỷ lệ phủ 100,0 %.

## 2. Cách tiếp cận

Dựng bộ máy cổng trước vì mọi giai đoạn đều nộp vào cổng: trạng thái tài liệu và phiên bản, ma trận truy vết, khung CHK, nộp, ký. Tiếp theo là bộ điều phối tác tử trên cây làm việc phụ, vì tác tử review của cổng và tác tử soạn của giai đoạn 1, 2 đều chạy qua nó. Sau đó là xuất bản, song ngữ, gói miền và yêu cầu thay đổi. Hai gói giai đoạn 1 và 2 làm sau cùng, dùng lại toàn bộ khung của lõi. Từ mốc M1.2, mỗi tài liệu của chính dự án SDLC-Studio được nộp vào cổng trên sản phẩm; từ M1.5, thay đổi tài liệu đã ký đi qua CR trên sản phẩm thay cho phiếu CR viết tay ở `docs/CR`. Bước thực hiện của từng TSK được soạn khi mở đợt, dựa trên mã nguồn thực tế của Pha 0, và chủ sản phẩm duyệt kế hoạch của đợt trước khi giao TSK đầu tiên.

## 3. Thứ tự xây theo lớp và các mốc

Thứ tự xây theo lớp: Cơ sở dữ liệu, Backend, Tích hợp, API, Frontend, Khác. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22).

| Mốc | Hết tuần | Bản chạy được trên máy chủ sản phẩm | Số TSK | Điểm |
|---|---|---|---|---|
| M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết | 8 | So sánh hai phiên bản của SRS-05 theo mục; ma trận BO tới FR của dự án SDLC-Studio; tra cứu một mã ra tầng trên, tầng dưới | 7 | 11,5 |
| M1.2. Cổng và ký duyệt | 10 | Nộp bộ SRS vào cổng 2: CHK chặn khi có vi phạm; hết vi phạm thì ký trên web, hồ sơ ký nằm trong repo; `sdlc gate 2` chạy trong CI | 11 | 24 |
| M1.3. Tác tử soạn và review | 11 | Chạy một tác tử trên cây làm việc phụ, xem tiến độ trực tiếp, dừng giữa chừng mà repo không còn tệp dở; tác tử review gắn cờ cho lần nộp | 6 | 13 |
| M1.4. Xuất bản, song ngữ, gói miền | 13 | Xuất SRS-00 ra DOCX, HTML và bảng FR ra XLSX; dịch một tài liệu sang tiếng Anh theo bảng thuật ngữ; đổi ngôn ngữ giao diện | 10 | 17,5 |
| M1.5. Yêu cầu thay đổi và bộ đề đầy đủ | 14 | Tạo CR trên một BO: danh sách tác động, duyệt, cổng mở lại, ký lại, CR đóng; `sdlc eval` chấm theo cổng và CR mẫu | 7 | 14,5 |
| M1.6. Giai đoạn 1 trên web | 16 | Từ phiếu ý tưởng của dự án mẫu tới BRD qua cổng 1: hỏi đáp, nguồn và số liệu, điểm mở | 7 | 17,5 |
| M1.7. Giai đoạn 2 trên web, đóng Pha 1 | 18 | Dự án mẫu có BRD và SRS qua cổng, truy vết BO tới FR đạt 100 %; có số liệu nền cho BO-02, BO-05, BO-06 | 8 | 23 |

Số TSK theo lớp: Cơ sở dữ liệu 5; Backend 21; API 9; Frontend 13; Tích hợp 4; Khác 4.

## 4. Bảng TSK theo thứ tự thực hiện

Thứ tự là một sắp xếp tô-pô của đồ thị phụ thuộc. Cột "Cỡ" ghi số bước và số tệp dự kiến; có chữ "nên tách" khi vượt ngưỡng của BR-S5-27.

| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Cỡ |
|---|---|---|---|---|---|---|---|---|
| [TSK-034](#tsk-034) | Trạng thái thông tin, phiên bản M.n, bảng ghi nhận thay đổi, điểm mở | Backend | M1.1 | CMP-01 | FR-DOC-07, FR-DOC-09 | Không | 2 | 2 bước, 7 tệp |
| [TSK-035](#tsk-035) | So sánh hai phiên bản theo mục | Backend | M1.1 | CMP-01 | FR-DOC-08 | TSK-034 | 1,5 | 2 bước, 5 tệp |
| [TSK-036](#tsk-036) | Điểm cuối phiên bản, so sánh, điểm mở | API | M1.1 | CMP-01 | FR-DOC-07 đến 09 | TSK-035 | 1 | 1 bước, 3 tệp |
| [TSK-037](#tsk-037) | SCR-08 So sánh phiên bản | Frontend | M1.1 | CMP-16 | FR-DOC-08 | TSK-036 | 1,5 | 1 bước, 6 tệp |
| [TSK-038](#tsk-038) | Ma trận truy vết theo tầng, mã lân cận, tìm mã | Backend | M1.1 | CMP-03 | FR-TRC-06, FR-TRC-07 | Không | 2 | 2 bước, 5 tệp |
| [TSK-039](#tsk-039) | Điểm cuối ma trận, mã lân cận, tìm mã | API | M1.1 | CMP-03 | FR-TRC-06, FR-TRC-07 | TSK-038 | 1 | 1 bước, 3 tệp |
| [TSK-040](#tsk-040) | SCR-13 Ma trận truy vết, SCR-14 Tra cứu theo mã | Frontend | M1.1 | CMP-16 | FR-TRC-06, FR-TRC-07 | TSK-039 | 2,5 | 2 bước, 7 tệp |
| [TSK-041](#tsk-041) | Hồ sơ cổng: lần nộp, kết quả CHK, review, hồ sơ ký, bản ghi trả lại | Cơ sở dữ liệu | M1.2 | CMP-04 | FR-GAT-10, FR-GAT-11 | Không | 2 | 2 bước, 7 tệp |
| [TSK-042](#tsk-042) | Khung CHK tất định: sổ đăng ký, bước thu thập, chạy CHK | Backend | M1.2 | CMP-04 | FR-GAT-03 | TSK-041 | 2 | 2 bước, 6 tệp |
| [TSK-043](#tsk-043) | Hàm tính trạng thái tài liệu và cổng, mở giai đoạn, hiệu lực chữ ký | Backend | M1.2 | CMP-04 | FR-DOC-04, FR-GAT-01, FR-GAT-02, FR-GAT-13, FR-GAT-16 | TSK-041, TSK-034 | 3 | 2 bước, 5 tệp |
| [TSK-044](#tsk-044) | 11 kiểm tra CHK-COR dùng chung | Backend | M1.2 | CMP-04 | FR-GAT-04 | TSK-042, TSK-038 | 2,5 | 2 bước, 6 tệp |
| [TSK-045](#tsk-045) | Nộp vào cổng: chạy CHK, tăng phiên bản, chặn trình ký | Backend | M1.2 | CMP-04 | FR-DOC-07, FR-GAT-04, FR-GAT-05 | TSK-044, TSK-043 | 2 | 1 bước, 2 tệp |
| [TSK-046](#tsk-046) | Ký duyệt, trả lại, xử lý điểm gắn cờ, hồ sơ ký, lịch sử | Backend | M1.2 | CMP-04 | FR-GAT-08 đến 14 | TSK-045 | 2,5 | 2 bước, 4 tệp |
| [TSK-047](#tsk-047) | Tỷ lệ qua cổng lần đầu và tổng quan dự án có trạng thái cổng thật | Backend | M1.2 | CMP-11 | FR-GAT-17 | TSK-046 | 1 | 1 bước, 3 tệp |
| [TSK-048](#tsk-048) | Điểm cuối nhóm cổng và không gian làm việc của giai đoạn | API | M1.2 | CMP-04 | FR-CHG-06, FR-DOC-04, FR-DOC-07, FR-GAT-01 đến 06, FR-GAT-08 đến 14, FR-GAT-16, FR-GAT-17 | TSK-046, TSK-047 | 2 | 1 bước, 3 tệp |
| [TSK-049](#tsk-049) | Lệnh `sdlc gate` và `sdlc collect` (API-04) | Tích hợp | M1.2 | CMP-17 | FR-GAT-15 | TSK-045 | 1 | 2 bước, 5 tệp |
| [TSK-050](#tsk-050) | SCR-06 Không gian làm việc của giai đoạn | Frontend | M1.2 | CMP-16 | FR-GAT-02, FR-GAT-04 | TSK-048 | 2 | 1 bước, 4 tệp |
| [TSK-051](#tsk-051) | SCR-10 Kết quả CHK, SCR-11 Ký duyệt, SCR-12 Lịch sử hồ sơ ký, SCR-18 Báo cáo cổng | Frontend | M1.2 | CMP-16 | FR-GAT-05, FR-GAT-08, FR-GAT-09, FR-GAT-14, FR-GAT-17 | TSK-048 | 4 | 2 bước, 9 tệp |
| [TSK-052](#tsk-052) | Bản ghi lần chạy tác tử, đơn vị, sự kiện, lượng sử dụng | Cơ sở dữ liệu | M1.3 | CMP-06 | FR-AIC-07 | Không | 1,5 | 1 bước, 5 tệp |
| [TSK-053](#tsk-053) | Cổng git: cây làm việc phụ của lần chạy | Tích hợp | M1.3 | CMP-02 | FR-AIC-05 | Không | 1,5 | 1 bước, 3 tệp |
| [TSK-054](#tsk-054) | Bộ điều phối tác tử: lập phiên, kiểm phạm vi ghi, commit từng đơn vị, dừng | Backend | M1.3 | CMP-06 | FR-AIC-04 đến 07, FR-AIC-11 | TSK-052, TSK-053, TSK-043 | 4 | 3 bước, 9 tệp |
| [TSK-055](#tsk-055) | Điểm cuối tác tử, kênh đẩy sự kiện SSE, chọn mô hình theo tác tử | API | M1.3 | CMP-06 | FR-AIC-04 đến 07, FR-AIC-10, FR-AIC-11 | TSK-054 | 2 | 1 bước, 4 tệp |
| [TSK-056](#tsk-056) | SCR-22 Tiến độ tác tử; chọn mô hình trên SCR-05, SCR-20 | Frontend | M1.3 | CMP-16 | FR-AIC-04, FR-AIC-06 | TSK-055 | 2 | 1 bước, 6 tệp |
| [TSK-057](#tsk-057) | Tác tử review của cổng: phiên riêng, điểm gắn cờ | Backend | M1.3 | CMP-04 | FR-GAT-06, FR-GAT-07 | TSK-054, TSK-045 | 2 | 1 bước, 3 tệp |
| [TSK-058](#tsk-058) | Tự động hóa trình duyệt: vẽ sơ đồ thành hình, `sdlc setup browsers` | Tích hợp | M1.4 | CMP-19 | FR-S2-11 | Không | 1,5 | 1 bước, 3 tệp |
| [TSK-059](#tsk-059) | Trình xuất bản: mô hình trung gian, HTML, trang đầu, nhãn Bản nháp | Backend | M1.4 | CMP-08 | FR-PUB-01, FR-PUB-03 đến 05 | TSK-043 | 2 | 1 bước, 5 tệp |
| [TSK-060](#tsk-060) | Xuất DOCX theo template của gói miền | Backend | M1.4 | CMP-08 | FR-PUB-01, FR-PUB-04 | TSK-059, TSK-058 | 3 | 1 bước, 3 tệp |
| [TSK-061](#tsk-061) | Xuất bảng đặc tả và ma trận truy vết ra XLSX, HTML | Backend | M1.4 | CMP-08 | FR-PUB-02, FR-TRC-08 | TSK-059, TSK-038 | 1,5 | 1 bước, 2 tệp |
| [TSK-062](#tsk-062) | Điểm cuối xuất bản | API | M1.4 | CMP-08 | FR-PUB-01 đến 04, FR-TRC-08 | TSK-060, TSK-061 | 1 | 1 bước, 3 tệp |
| [TSK-063](#tsk-063) | SCR-09 Xuất bản | Frontend | M1.4 | CMP-16 | FR-PUB-01, FR-PUB-02 | TSK-062 | 1,5 | 1 bước, 5 tệp |
| [TSK-064](#tsk-064) | Song ngữ và gói miền: cặp bản gốc, bản dịch, dấu chưa cập nhật, nạp gói miền | Backend | M1.4 | CMP-09 | FR-PUB-06 đến 08 | Không | 2,5 | 1 bước, 5 tệp |
| [TSK-065](#tsk-065) | Tác tử dịch nhận bảng thuật ngữ | Backend | M1.4 | CMP-09 | FR-PUB-10 | TSK-064, TSK-054 | 1,5 | 1 bước, 3 tệp |
| [TSK-066](#tsk-066) | Điểm cuối ngôn ngữ giao diện, gói miền, trạng thái dịch | API | M1.4 | CMP-09 | FR-PUB-06 đến 10 | TSK-065 | 1 | 1 bước, 3 tệp |
| [TSK-067](#tsk-067) | SCR-21 Gói miền; chuyển ngôn ngữ và dấu chưa cập nhật trên SCR-07; ngôn ngữ giao diện | Frontend | M1.4 | CMP-16 | FR-PUB-06, FR-PUB-07, FR-PUB-09 | TSK-066 | 2 | 1 bước, 5 tệp |
| [TSK-068](#tsk-068) | Yêu cầu thay đổi: tệp CR, danh sách tác động, quyết định | Cơ sở dữ liệu | M1.5 | CMP-10 | FR-CHG-01 | Không | 1 | 1 bước, 6 tệp |
| [TSK-069](#tsk-069) | Lập danh sách tác động từ chuỗi truy vết hai chiều | Backend | M1.5 | CMP-10 | FR-CHG-01 đến 03 | TSK-068, TSK-038 | 2 | 1 bước, 3 tệp |
| [TSK-070](#tsk-070) | Duyệt, từ chối CR; mở lại cổng; ký lại; đóng CR | Backend | M1.5 | CMP-10 | FR-CHG-04 đến 09 | TSK-069, TSK-046 | 3 | 2 bước, 5 tệp |
| [TSK-071](#tsk-071) | Điểm cuối nhóm thay đổi | API | M1.5 | CMP-10 | FR-CHG-01 đến 05, FR-CHG-08, FR-CHG-09 | TSK-070 | 1,5 | 1 bước, 3 tệp |
| [TSK-072](#tsk-072) | SCR-15 Danh sách CR, SCR-16 Chi tiết CR | Frontend | M1.5 | CMP-16 | FR-CHG-03, FR-CHG-04, FR-CHG-09 | TSK-071 | 3 | 1 bước, 6 tệp |
| [TSK-073](#tsk-073) | Bộ đề đầy đủ: chấm theo cổng và CR mẫu, lưu và so sánh kết quả | Backend | M1.5 | CMP-12 | FR-EVL-02, FR-EVL-03 | TSK-049, TSK-069 | 2,5 | 1 bước, 5 tệp |
| [TSK-074](#tsk-074) | SCR-23 Bộ đề đánh giá | Frontend | M1.5 | CMP-16 | FR-EVL-02, FR-EVL-03 | TSK-073 | 1,5 | 1 bước, 5 tệp |
| [TSK-075](#tsk-075) | Bộ gọi HTTP ra ngoài có danh sách đích cho phép (API-06) | Tích hợp | M1.6 | CMP-20 | FR-S1-06 | Không | 1,5 | 1 bước, 4 tệp |
| [TSK-076](#tsk-076) | Giai đoạn 1: phiếu ý tưởng, câu hỏi, nguồn, số liệu, nhận định, điểm mở | Cơ sở dữ liệu | M1.6 | CMP-21 | FR-S1-01, FR-S1-04 | Không | 2 | 1 bước, 4 tệp |
| [TSK-077](#tsk-077) | Giai đoạn 1: quy tắc nguồn và số liệu, BO, BRQ, điểm mở, tách BRD, 10 kiểm tra CHK-S1 | Backend | M1.6 | CMP-21 | FR-S1-01, FR-S1-04 đến 07, FR-S1-09 đến 12, FR-S1-14, FR-S1-16 | TSK-076, TSK-042, TSK-075 | 3,5 | 2 bước, 5 tệp |
| [TSK-078](#tsk-078) | Giai đoạn 1: skill hỏi làm rõ, nghiên cứu thị trường, soạn BRD, business case | Khác | M1.6 | CMP-21 | FR-S1-02, FR-S1-03, FR-S1-08, FR-S1-13, FR-S1-15 | TSK-054, TSK-077 | 3 | 1 bước, 6 tệp |
| [TSK-079](#tsk-079) | Điểm cuối giai đoạn 1 | API | M1.6 | CMP-21 | FR-S1-01 đến 07, FR-S1-11, FR-S1-12, FR-S1-14, FR-S1-16 | TSK-077 | 2 | 1 bước, 3 tệp |
| [TSK-080](#tsk-080) | SCR-25 Phiếu ý tưởng, SCR-26 Hỏi đáp làm rõ | Frontend | M1.6 | CMP-16 | FR-S1-01, FR-S1-02 | TSK-079, TSK-050 | 2 | 1 bước, 6 tệp |
| [TSK-081](#tsk-081) | SCR-27 Báo cáo thị trường và nguồn, SCR-28 Bảng BO và BRQ, SCR-29 Điểm mở và quyết định | Frontend | M1.6 | CMP-16 | FR-S1-03, FR-S1-07, FR-S1-10, FR-S1-12 | TSK-079, TSK-050 | 3,5 | 1 bước, 6 tệp |
| [TSK-082](#tsk-082) | Giai đoạn 2: đánh giá BRD, danh sách chức năng, ví dụ số, từ mơ hồ | Cơ sở dữ liệu | M1.7 | CMP-22 | FR-S2-01, FR-S2-03 | Không | 1,5 | 1 bước, 3 tệp |
| [TSK-083](#tsk-083) | Giai đoạn 2: quy tắc FR, BR, NFR, SCR, API, ERR; tính lại ví dụ số; quét từ mơ hồ; 11 kiểm tra CHK-S2 | Backend | M1.7 | CMP-22 | FR-S2-03 đến 10, FR-S2-13, FR-S2-16 | TSK-082, TSK-042 | 4 | 2 bước, 6 tệp |
| [TSK-084](#tsk-084) | Giai đoạn 2: skill đánh giá BRD, soạn SRS theo mục, viết lại một mục | Khác | M1.7 | CMP-22 | FR-S2-01, FR-S2-02, FR-S2-12, FR-S2-15 | TSK-054, TSK-083 | 3 | 1 bước, 6 tệp |
| [TSK-085](#tsk-085) | Điểm cuối giai đoạn 2 | API | M1.7 | CMP-22 | FR-S2-01 đến 03, FR-S2-06, FR-S2-11 đến 13, FR-S2-16 | TSK-083, TSK-071, TSK-058 | 2 | 1 bước, 2 tệp |
| [TSK-086](#tsk-086) | SCR-31 Đánh giá BRD và hỏi đáp, SCR-32 Phạm vi và danh sách chức năng | Frontend | M1.7 | CMP-16 | FR-S2-01 đến 03, FR-S2-16 | TSK-085, TSK-050 | 2,5 | 1 bước, 6 tệp |
| [TSK-087](#tsk-087) | SCR-33 Bảng FR, BR, NFR; SCR-34 Màn hình và wireframe; SCR-35 Bảng API và mã lỗi; SCR-36 Sơ đồ; SCR-37 Từ mơ hồ và ví dụ số | Frontend | M1.7 | CMP-16 | FR-S2-06, FR-S2-08, FR-S2-09, FR-S2-11 đến 13 | TSK-085, TSK-050 | 4,5 | 2 bước, 8 tệp |
| [TSK-088](#tsk-088) | Kiểm thử giao diện của Pha 1 và kiểm tra khả năng truy cập | Khác | M1.7 | CMP-16 | FR-AIC-06, FR-CHG-05, FR-GAT-05, FR-PUB-01 | TSK-051, TSK-072, TSK-063, TSK-056, TSK-081, TSK-087 | 3 | 2 bước, 6 tệp |
| [TSK-089](#tsk-089) | Đóng Pha 1: dự án mẫu qua cổng 1 và 2, số liệu nền, tiêu chí chấp nhận 3 đến 6 và 8 đến 10 của SRS-00 | Khác | M1.7 | CMP-17 | FR-EVL-02, FR-GAT-13 | TSK-088, TSK-073, TSK-078, TSK-084 | 2,5 | 2 bước, 3 tệp |

## 5. Chi tiết từng TSK

### TSK-034

**Trạng thái thông tin, phiên bản M.n, bảng ghi nhận thay đổi, điểm mở**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-01 Kho tài liệu |
| FR | FR-DOC-07, FR-DOC-09 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đọc được phiên bản, bảng ghi nhận thay đổi, điểm mở và chuỗi trạng thái thông tin của mọi tài liệu SDLC-Studio; test đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-034` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Hàm thuần đọc bảng sau `sdlc:changelog` thành danh sách dòng 6 cột và so `version` với dòng cuối; đọc `open-items.yaml` của loại tài liệu và của tài liệu tổng quan; thêm lược đồ `OpenItem` | `packages/core/docstore/changelog.ts`<br>`packages/core/docstore/open-items.ts`<br>`packages/core/docstore/changelog.test.ts`<br>`packages/core/docstore/open-items.test.ts` | Không | Đọc đúng bảng của SRS-00 (dòng cuối 0.8 bằng `version`); tài liệu không có bảng trả danh sách rỗng |
| 2 | `bumpVersion(actor, docIds, kind, summary)`: tăng phần n hoặc M.0, thêm một dòng bảng, sửa `version` của bản gốc và bản dịch trong một commit `gate.bump` | `packages/core/docstore/version.ts`<br>`packages/core/docstore/version.test.ts`<br>`packages/core/docstore/index.ts` | Không | 0.1 lên 0.2, 1.3 lên 2.0 khi chọn bản chính; một lời gọi là một commit; cả hai ngôn ngữ cùng số (BR-COR-08) |

### TSK-035

**So sánh hai phiên bản theo mục**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-01 Kho tài liệu |
| FR | FR-DOC-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-034 |
| Điều kiện hoàn thành | So hai phiên bản của một tài liệu theo mục trả đúng added, removed, changed, same; test với lịch sử thật của repo tạm. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-035` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tìm commit của từng phiên bản bằng lịch sử tệp và `version` ở phần đầu YAML; commit của phiên bản v là commit cuối cùng mang v | `packages/core/docstore/versions.ts`<br>`packages/core/docstore/versions.test.ts` | Không | Repo tạm có 3 phiên bản: danh sách phiên bản đúng thứ tự, có dòng bảng ghi nhận thay đổi |
| 2 | `diffVersions(docId, from, to)`: ghép mục theo `sectionId`, khác biệt theo dòng bằng thư viện `diff`; phiên bản không có thì SYS-03 | `packages/core/docstore/diff.ts`<br>`packages/core/docstore/diff.test.ts`<br>`package.json` | Không | Mục thêm, bớt, đổi, giữ nguyên được gắn đúng trạng thái; khác biệt dòng có dấu + và - |

### TSK-036

**Điểm cuối phiên bản, so sánh, điểm mở**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-01 Kho tài liệu |
| FR | FR-DOC-07 đến 09 |
| Mục thiết kế phải hiện thực | Thực thể: `OpenItem`; Điểm cuối: `listVersions`, `compareVersions`, `listOpenItems` |
| Phụ thuộc | TSK-035 |
| Điều kiện hoàn thành | Ba điểm cuối trả đúng lược đồ của `openapi.yaml`; test hợp đồng đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-036` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `listVersions`, `compareVersions`, `listOpenItems` vào nhóm tài liệu; mỗi điểm cuối gọi đúng một hàm của lõi qua `project/documents.ts` | `packages/server/src/routes/documents.ts`<br>`packages/core/project/documents.ts`<br>`packages/server/src/routes/documents.test.ts` | Không | Test hợp đồng đạt; lọc điểm mở theo trạng thái |

### TSK-037

**SCR-08 So sánh phiên bản**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-16 Giao diện web |
| FR | FR-DOC-08 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-08 |
| Phụ thuộc | TSK-036 |
| Điều kiện hoàn thành | SCR-08 khớp prototype ở hai cỡ màn hình, đủ bốn trạng thái dữ liệu, 0 vi phạm axe mức nghiêm trọng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-037` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Màn hình SCR-08 ở `/p/:projectId/doc/:docId/diff`: chọn hai phiên bản, danh sách mục kèm nhãn trạng thái, khác biệt theo dòng; nút từ SCR-07 | `packages/web/src/screens/VersionDiff.tsx`<br>`packages/web/src/screens/VersionDiff.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/api/endpoints.ts`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt; so ảnh chụp với prototype SCR-08 |

### TSK-038

**Ma trận truy vết theo tầng, mã lân cận, tìm mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-06, FR-TRC-07 |
| Mục thiết kế phải hiện thực | Thực thể: `CodeNeighbors` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Ma trận BO tới FR của dự án SDLC-Studio dựng đúng; mã lân cận và tìm mã trả kết quả tất định. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-038` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `traceMatrix(index, layers, {phase, onlyGaps})`: mỗi dòng từ một mã của tầng đầu, cột là tập mã đạt tới được qua liên kết xuống | `packages/core/trace/matrix.ts`<br>`packages/core/trace/matrix.test.ts` | BR-COR-21 | Bộ lọc pha và chỗ thiếu đúng trên bộ dữ liệu mẫu; tỷ lệ phủ đi kèm theo BR-COR-21 |
| 2 | `neighbors(code)` trả `CodeNeighbors`; `closure(codes)` duyệt hai chiều cho CMP-10; `searchCodes(q)` theo tiền tố mã hoặc từ trong vùng khai báo | `packages/core/trace/neighbors.ts`<br>`packages/core/trace/neighbors.test.ts`<br>`packages/core/trace/index.ts` | Không | Mã FR-PRJ-01 của repo cho đúng BRQ phía trên và BR, SCR phía dưới; closure không lan sang nhánh khác |

### TSK-039

**Điểm cuối ma trận, mã lân cận, tìm mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-06, FR-TRC-07 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getTraceMatrix`, `getCodeNeighbors`, `searchCodes` |
| Phụ thuộc | TSK-038 |
| Điều kiện hoàn thành | Ba điểm cuối truy vết trả đúng lược đồ; test hợp đồng đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-039` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `getTraceMatrix`, `getCodeNeighbors`, `searchCodes` vào nhóm truy vết, dùng chỉ mục nhớ theo commit | `packages/server/src/routes/trace.ts`<br>`packages/core/project/documents.ts`<br>`packages/server/src/routes/trace.test.ts` | Không | Test hợp đồng đạt; mã không có trả SYS-03 |

### TSK-040

**SCR-13 Ma trận truy vết, SCR-14 Tra cứu theo mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-16 Giao diện web |
| FR | FR-TRC-06, FR-TRC-07 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-13, SCR-14 |
| Phụ thuộc | TSK-039 |
| Điều kiện hoàn thành | SCR-13, SCR-14 khớp prototype, đủ bốn trạng thái, 0 vi phạm axe mức nghiêm trọng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-040` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-13 Ma trận truy vết: chọn tầng, lọc pha, chỉ chỗ thiếu, ô trống tô cảnh báo, tỷ lệ phủ từng cặp | `packages/web/src/screens/TraceMatrix.tsx`<br>`packages/web/src/screens/TraceMatrix.test.tsx` | Không | Test giao diện đạt; bảng cuộn ngang trên điện thoại |
| 2 | SCR-14 Tra cứu theo mã: ô tìm, mã đang tra, tầng trên, tầng dưới, mỗi mã dẫn về tài liệu khai báo | `packages/web/src/screens/CodeLookup.tsx`<br>`packages/web/src/screens/CodeLookup.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt; mở mã từ ma trận đi tới SCR-14 |

### TSK-041

**Hồ sơ cổng: lần nộp, kết quả CHK, review, hồ sơ ký, bản ghi trả lại**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-10, FR-GAT-11 |
| Mục thiết kế phải hiện thực | Thực thể: `Submission`, `SubmittedDoc`, `CheckResult`, `Review`, `Flag`, `Signoff`, `ReturnRecord`, `GateState`, `StageWorkspace` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Kiểu, lược đồ và hàm đọc ghi của hồ sơ cổng khớp `openapi.yaml`; test so lược đồ đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-041` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ `Submission`, `SubmittedDoc`, `CheckResult`, `Review`, `Flag`, `Signoff`, `ReturnRecord`, `GateState`, `StageWorkspace`; đường dẫn tệp trong `.sdlc/gates`, `.sdlc/signoffs` | `packages/core/gate/model.ts`<br>`packages/core/gate/schema.ts`<br>`packages/core/gate/schema.test.ts` | Không | Mọi thuộc tính trùng `components.schemas` của openapi.yaml |
| 2 | Hàm đọc hồ sơ cổng tại một commit (lần nộp, review, cách xử lý, trả lại, hồ sơ ký) và hàm ghi chỉ thêm tệp mới, không sửa, không xóa | `packages/core/gate/store.ts`<br>`packages/core/gate/store.test.ts`<br>`packages/core/gate/index.ts`<br>`packages/core/package.json` | Không | Ghi đè một hồ sơ đã có trả lỗi lập trình; đọc lại đúng từng byte |

### TSK-042

**Khung CHK tất định: sổ đăng ký, bước thu thập, chạy CHK**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-041 |
| Điều kiện hoàn thành | Sổ đăng ký CHK chạy theo thứ tự mã, bắt ngoại lệ thành vi phạm Chặn, đầu ra giống từng byte hai lần chạy. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-042` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `CheckDefinition`, `CheckContext`, sổ đăng ký CHK (lõi, gói giai đoạn, gói miền) và `runGate(snap, gate)`; dựng `Snapshot` của cổng gồm chỉ mục, tệp `_data`, hồ sơ `.sdlc` | `packages/core/gate/checks/registry.ts`<br>`packages/core/gate/run.ts`<br>`packages/core/gate/snapshot.ts`<br>`packages/core/gate/run.test.ts` | Không | CHK ném ngoại lệ thành vi phạm "CHK không chạy được"; vi phạm sắp theo check, docId, line, code |
| 2 | Bước thu thập dữ liệu ngoài: CHK có `needs` đọc tệp kết quả gắn commit nội dung trong `.sdlc/stages`; thiếu thì vi phạm "chưa có kết quả đo cho commit này" | `packages/core/gate/collect.ts`<br>`packages/core/gate/collect.test.ts` | Không | Kết quả đo của commit cũ không được dùng cho commit nội dung mới |

### TSK-043

**Hàm tính trạng thái tài liệu và cổng, mở giai đoạn, hiệu lực chữ ký**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-DOC-04, FR-GAT-01, FR-GAT-02, FR-GAT-13, FR-GAT-16 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-041, TSK-034 |
| Điều kiện hoàn thành | Ba hàm trạng thái là hàm thuần, đi đúng mọi nhánh của mục 4.2 đến 4.4 và 4.7 của DDD-00. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-043` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `contentCommit(g)` bỏ qua commit chỉ chạm `.sdlc`; `fullySigned`, `signoffValidity` theo mục 4.4 | `packages/core/gate/state.ts`<br>`packages/core/gate/state.test.ts` | BR-COR-04, BR-COR-26 | Commit chỉ thêm hồ sơ ký không làm chữ ký hết hiệu lực; sửa tệp nguồn thì hết hiệu lực |
| 2 | `documentStatus`, `gateStatus`, `stageOpen` theo thứ tự xét của mục 4.2, 4.3, 4.7; `listDocuments` và tổng quan dùng trạng thái tính thay cho Nháp cố định | `packages/core/gate/state.ts`<br>`packages/core/gate/stage-open.ts`<br>`packages/core/docstore/store.ts`<br>`packages/core/gate/stage-open.test.ts` | BR-COR-01, BR-COR-25 | Bảng test phủ 8 nhánh của trạng thái tài liệu, 5 nhánh của trạng thái cổng, 9 dòng điều kiện mở giai đoạn |

### TSK-044

**11 kiểm tra CHK-COR dùng chung**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-042, TSK-038 |
| Điều kiện hoàn thành | 11 CHK-COR chạy trên repo SDLC-Studio, mỗi CHK có test đạt và test không đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-044` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | CHK-COR-01 đến 04 bọc kiểm tra truy vết theo phạm vi `docs(g)` và `layers` của gói giai đoạn; CHK-COR-05 so với template của gói miền | `packages/core/gate/checks/cor-trace.ts`<br>`packages/core/gate/checks/cor-template.ts`<br>`packages/core/gate/checks/cor.test.ts` | Không | Mỗi CHK một trường hợp đạt, một trường hợp không đạt |
| 2 | CHK-COR-06 (cặp ngôn ngữ), 07 (Open item), 08 (bảng ghi nhận thay đổi), 09 (từ mơ hồ, Chặn ở cổng 2), 10 (từ không dùng), 11 (thống kê điểm mở) | `packages/core/gate/checks/cor-doc.ts`<br>`packages/core/gate/checks/cor-words.ts`<br>`packages/core/gate/checks/cor-doc.test.ts` | Không | CHK-COR-09 là Chặn ở cổng 2, Gắn cờ ở cổng khác |

### TSK-045

**Nộp vào cổng: chạy CHK, tăng phiên bản, chặn trình ký**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-DOC-07, FR-GAT-04, FR-GAT-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-044, TSK-043 |
| Điều kiện hoàn thành | Nộp bộ SRS vào cổng 2: CHK chặn khi có vi phạm, phiên bản tăng đúng, lần nộp ghi vào `.sdlc/gates/G2`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-045` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `submitToGate` bước 1 đến 5 của mục 5.4: kiểm quyền, mở giai đoạn, ERR-GAT-06, ERR-S7-10, ERR-DOC-01; tăng phiên bản; chạy CHK; ghi lần nộp `gate.submit` | `packages/core/gate/submit.ts`<br>`packages/core/gate/submit.test.ts` | BR-COR-25 | Lần nộp có CHK Chặn không đạt ghi `result: fail`; tài liệu Đã ký nộp lại không có CR trả ERR-DOC-01 |

### TSK-046

**Ký duyệt, trả lại, xử lý điểm gắn cờ, hồ sơ ký, lịch sử**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-08 đến 14 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-045 |
| Điều kiện hoàn thành | Ký, trả lại, xử lý điểm gắn cờ đúng 7 bước kiểm của mục 5.4; hồ sơ ký nằm trong repo; lịch sử ký có hiệu lực tính. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-046` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `recordReview`, `resolveFlag` (ERR-GAT-05), `approveSubmission` theo 7 bước, cờ `authorIsSigner`; ghi hồ sơ `gate.sign` kèm dòng lưu vết | `packages/core/gate/sign.ts`<br>`packages/core/gate/sign.test.ts` | BR-COR-26 | Thiếu vai trò ký thì cổng chưa Đã ký; đủ thì Đã ký; ký lại cùng vai trò trả hồ sơ cũ |
| 2 | `returnSubmission` (ERR-GAT-03), `listSignoffs` kèm hiệu lực; không có hàm sửa hay xóa hồ sơ ký | `packages/core/gate/sign.ts`<br>`packages/core/gate/history.ts`<br>`packages/core/gate/history.test.ts` | BR-COR-04 | Sửa tệp nguồn sau khi ký làm hồ sơ hết hiệu lực; lần nộp mới đủ chữ ký làm hồ sơ cũ bị thay thế |

### TSK-047

**Tỷ lệ qua cổng lần đầu và tổng quan dự án có trạng thái cổng thật**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-11 Báo cáo |
| FR | FR-GAT-17 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-046 |
| Điều kiện hoàn thành | Tổng quan dự án hiện trạng thái cổng thật; tỷ lệ qua cổng lần đầu đúng ví dụ 75,0 của SRS. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-047` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `firstPassRate`, `gateReport`; `projectOverview` và `listProjects` lấy `gateStatus` thật thay cho Chưa mở | `packages/core/report/gates.ts`<br>`packages/core/report/gates.test.ts`<br>`packages/core/report/overview.ts` | BR-COR-23 | truncate1(6, 8) = 75,0; dự án mới có cổng 1 Đang soạn, cổng 2 đến 8 Chưa mở |

### TSK-048

**Điểm cuối nhóm cổng và không gian làm việc của giai đoạn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-CHG-06, FR-DOC-04, FR-DOC-07, FR-GAT-01 đến 06, FR-GAT-08 đến 14, FR-GAT-16, FR-GAT-17 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getStageWorkspace`, `listGates`, `submitToGate`, `listSubmissions`, `getSubmission`, `approveSubmission`, `returnSubmission`, `resolveFlag`, `listSignoffs`, `getGateReport` |
| Phụ thuộc | TSK-046, TSK-047 |
| Điều kiện hoàn thành | 10 điểm cuối nhóm cổng đạt test hợp đồng; mã lỗi đúng bảng của openapi.yaml. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-048` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `getStageWorkspace`, `listGates`, `submitToGate`, `listSubmissions`, `getSubmission`, `approveSubmission`, `returnSubmission`, `resolveFlag`, `listSignoffs`, `getGateReport` | `packages/server/src/routes/gates.ts`<br>`packages/server/src/routes/gates.test.ts`<br>`packages/server/src/routes/index.ts` | Không | Test hợp đồng đạt cho cả 10 điểm cuối |

### TSK-049

**Lệnh `sdlc gate` và `sdlc collect` (API-04)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.2. Cổng và ký duyệt; CMP-17 Giao diện dòng lệnh |
| FR | FR-GAT-15 |
| Mục thiết kế phải hiện thực | Tích hợp: API-04 |
| Phụ thuộc | TSK-045 |
| Điều kiện hoàn thành | `sdlc gate 2` chạy trên repo SDLC-Studio, in kết quả CHK, mã thoát theo integrations.yaml, không ghi gì vào repo. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-049` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Lệnh `sdlc gate <n> [repo] [--format]` gọi `runGate` trên đầu nhánh; `sdlc collect <n>` chạy bước thu thập; mã thoát 0, 1, 2 | `packages/cli/src/commands/gate.ts`<br>`packages/cli/src/commands/collect.ts`<br>`packages/cli/src/commands/gate.test.ts`<br>`packages/cli/src/main.ts` | Không | Chạy trên repo không đăng ký, không cần config.yaml; git status sạch sau lệnh |
| 2 | Thêm bước `sdlc gate 2` vào CI của repo SDLC-Studio | `.github/workflows/ci.yml` | Không | CI chạy lệnh và báo kết quả |

### TSK-050

**SCR-06 Không gian làm việc của giai đoạn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.2. Cổng và ký duyệt; CMP-16 Giao diện web |
| FR | FR-GAT-02, FR-GAT-04 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-06 |
| Phụ thuộc | TSK-048 |
| Điều kiện hoàn thành | SCR-06 khớp prototype, đủ bốn trạng thái; nút nộp bật tắt theo trạng thái cổng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-050` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-06 ở `/p/:projectId/stage/:n`: trạng thái cổng, tài liệu đầu vào Đã ký, tài liệu của giai đoạn kèm trạng thái tính, nút nộp vào cổng, lần chạy đang chạy | `packages/web/src/screens/StageWorkspace.tsx`<br>`packages/web/src/screens/StageWorkspace.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/api/endpoints.ts` | Không | Test giao diện đạt; giai đoạn Chưa mở hiện lý do |

### TSK-051

**SCR-10 Kết quả CHK, SCR-11 Ký duyệt, SCR-12 Lịch sử hồ sơ ký, SCR-18 Báo cáo cổng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.2. Cổng và ký duyệt; CMP-16 Giao diện web |
| FR | FR-GAT-05, FR-GAT-08, FR-GAT-09, FR-GAT-14, FR-GAT-17 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-10, SCR-11, SCR-12, SCR-18 |
| Phụ thuộc | TSK-048 |
| Điều kiện hoàn thành | Bốn màn hình cổng khớp prototype, đủ bốn trạng thái, 0 vi phạm axe mức nghiêm trọng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-051` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-10 Kết quả CHK theo lần nộp (lọc theo loại, vi phạm dẫn về mục); SCR-12 Lịch sử hồ sơ ký kèm hiệu lực | `packages/web/src/screens/GateChecks.tsx`<br>`packages/web/src/screens/SignoffHistory.tsx`<br>`packages/web/src/screens/GateChecks.test.tsx` | Không | Test giao diện đạt |
| 2 | SCR-11 Ký duyệt: điểm gắn cờ và chọn cách xử lý, chọn vai trò ký, ghi chú, duyệt hoặc trả lại kèm lý do; SCR-18 Báo cáo cổng | `packages/web/src/screens/GateSign.tsx`<br>`packages/web/src/screens/GateReport.tsx`<br>`packages/web/src/screens/GateSign.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Nút duyệt tắt khi còn điểm gắn cờ chưa xử lý; trả lại đòi lý do 10 ký tự |

### TSK-052

**Bản ghi lần chạy tác tử, đơn vị, sự kiện, lượng sử dụng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.3. Tác tử soạn và review; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-07 |
| Mục thiết kế phải hiện thực | Thực thể: `AgentRun`, `RunUnit`, `RunEvent`, `AgentModelConfig` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Bản ghi lần chạy ghi hai lần (bắt đầu, kết thúc), đọc lại đúng; bản ghi `running` mồ côi được đóng lúc khởi động. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-052` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ `AgentRun`, `RunUnit`, `RunEvent`, `AgentModelConfig`; ghi `.sdlc/runs/<năm>/<runId>.yaml`; mã `runId` theo mẫu | `packages/core/agent/model.ts`<br>`packages/core/agent/store.ts`<br>`packages/core/agent/store.test.ts`<br>`packages/core/agent/index.ts`<br>`packages/core/package.json` | Không | Test so lược đồ đạt; khởi động lại đóng bản ghi mồ côi với SYS-01 |

### TSK-053

**Cổng git: cây làm việc phụ của lần chạy**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.3. Tác tử soạn và review; CMP-02 Cổng git |
| FR | FR-AIC-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Thêm, liệt kê thay đổi, gỡ cây làm việc phụ chạy được trên Windows với đường dẫn có dấu cách và tiếng Việt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-053` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `worktree.add` (nhánh `sdlc/run/<runId>`, ghi `core.longpaths`), `changedFiles` trong cây phụ, `worktree.remove` kèm xóa nhánh | `packages/core/git/worktree.ts`<br>`packages/core/git/worktree.test.ts`<br>`packages/core/git/index.ts` | Không | Test trên repo tạm có dấu cách; gỡ xong không còn nhánh, không còn thư mục |

### TSK-054

**Bộ điều phối tác tử: lập phiên, kiểm phạm vi ghi, commit từng đơn vị, dừng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.3. Tác tử soạn và review; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-04 đến 07, FR-AIC-11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-052, TSK-053, TSK-043 |
| Điều kiện hoàn thành | Một tác tử giả chạy trên cây phụ: đơn vị đạt được commit, đơn vị ghi ngoài phạm vi bị loại, dừng giữa chừng không để tệp dở. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-054` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `startRun` bước 1 đến 7 của mục 5.6: quyền, ERR-AIC-01, ERR-AIC-04, ERR-GAT-01, khóa tác tử soạn ERR-AIC-06, cây phụ, bản ghi `agent.start`, lập đầu vào phiên từ `AgentDefinition` | `packages/core/agent/start.ts`<br>`packages/core/agent/definition.ts`<br>`packages/core/agent/start.test.ts` | BR-COR-27 | Tác tử soạn thứ hai trên cùng giai đoạn trả ERR-AIC-06 |
| 2 | Xử lý luồng sự kiện: đánh `seq`, bộ đệm phát lại, dòng `<<unit-done: ...>>`, `stalled` sau 10 phút; `commitUnit` kiểm phạm vi ghi, cấu trúc, mã, chép sang cây chính và commit `agent.unit` | `packages/core/agent/run.ts`<br>`packages/core/agent/unit.ts`<br>`packages/core/agent/unit.test.ts` | Không | Đơn vị ghi vào `.sdlc/` bị loại với lý do; đơn vị đạt có commit với `Sdlc-Run` |
| 3 | Kết thúc và dừng: tính lượng sử dụng, chi phí, bản ghi `agent.end`, gỡ cây phụ, nhả khóa; `stopRun` dừng cả cây tiến trình trên Windows | `packages/core/agent/run.ts`<br>`packages/core/agent/cost.ts`<br>`packages/core/agent/cost.test.ts`<br>`packages/core/agent/run.test.ts` | BR-COR-22 | (120.000 × 3,00 + 30.000 × 15,00) ÷ 1.000.000 = 0,81; dừng giữa chừng repo không còn tệp dở |

### TSK-055

**Điểm cuối tác tử, kênh đẩy sự kiện SSE, chọn mô hình theo tác tử**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.3. Tác tử soạn và review; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-04 đến 07, FR-AIC-10, FR-AIC-11 |
| Mục thiết kế phải hiện thực | Điểm cuối: `startRun`, `listRuns`, `getRun`, `streamRunEvents`, `stopRun`, `saveAgentModels` |
| Phụ thuộc | TSK-054 |
| Điều kiện hoàn thành | Sáu điểm cuối tác tử đạt test hợp đồng; luồng SSE phát lại từ `Last-Event-ID`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-055` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `startRun`, `listRuns`, `getRun`, `stopRun`, `saveAgentModels`; `streamRunEvents` là luồng SSE có phát lại từ bộ đệm | `packages/server/src/routes/runs.ts`<br>`packages/server/src/routes/runs.test.ts`<br>`packages/server/src/app.ts`<br>`packages/server/src/routes/index.ts` | Không | Test hợp đồng đạt; ngắt kết nối rồi nối lại không mất sự kiện |

### TSK-056

**SCR-22 Tiến độ tác tử; chọn mô hình trên SCR-05, SCR-20**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.3. Tác tử soạn và review; CMP-16 Giao diện web |
| FR | FR-AIC-04, FR-AIC-06 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-22 |
| Phụ thuộc | TSK-055 |
| Điều kiện hoàn thành | SCR-22 hiện tiến độ trực tiếp và dừng được; SCR-05, SCR-20 chọn mô hình theo tác tử. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-056` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-22 Tiến độ tác tử: danh sách lần chạy, sự kiện trực tiếp qua EventSource, đơn vị đã commit hoặc bị loại, nút dừng; ô chọn mô hình theo loại tác tử trên SCR-05 và SCR-20 | `packages/web/src/screens/AgentRuns.tsx`<br>`packages/web/src/screens/AgentRuns.test.tsx`<br>`packages/web/src/screens/ProjectSettings.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt với luồng giả |

### TSK-057

**Tác tử review của cổng: phiên riêng, điểm gắn cờ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.3. Tác tử soạn và review; CMP-04 Bộ máy cổng |
| FR | FR-GAT-06, FR-GAT-07 |
| Mục thiết kế phải hiện thực | Điểm cuối: `runReview`, `getReview` |
| Phụ thuộc | TSK-054, TSK-045 |
| Điều kiện hoàn thành | Nộp đạt CHK thì tác tử review chạy phiên riêng, chỉ ghi `review.json`; điểm gắn cờ vào `<seq>.review.yaml`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-057` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Định nghĩa tác tử `review` dùng chung: đầu vào chỉ là tệp của `docs(g)` tại commit lần nộp, skill review, danh sách CHK Gắn cờ; đọc `review.json`, kiểm lược đồ `Flag[]`, gọi `recordReview`; `runReview`, `getReview` | `packages/core/gate/review.ts`<br>`packages/core/gate/review.test.ts`<br>`packages/core/agent/definition.ts` | Không | Tác tử review ghi tệp khác `review.json` thì đơn vị bị loại; lần chạy lỗi để cổng ở Đang soạn |

### TSK-058

**Tự động hóa trình duyệt: vẽ sơ đồ thành hình, `sdlc setup browsers`**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.4. Xuất bản, song ngữ, gói miền; CMP-19 Tự động hóa trình duyệt |
| FR | FR-S2-11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | `sdlc setup browsers` cài Chromium của Playwright; vẽ một sơ đồ Mermaid thành SVG và PNG từ dòng lệnh. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-058` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | CMP-19: mở Chromium của Playwright, nạp trang cục bộ có `mermaid`, vẽ SVG và PNG; lỗi cú pháp trả ERR-PUB-02 kèm vị trí; lệnh `sdlc setup browsers` | `packages/core/browser/render.ts`<br>`packages/core/browser/render.test.ts`<br>`packages/cli/src/commands/setup.ts` | Không | Sơ đồ của DDD-00 vẽ thành PNG; máy không có Chromium thì báo hướng dẫn |

### TSK-059

**Trình xuất bản: mô hình trung gian, HTML, trang đầu, nhãn Bản nháp**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-01, FR-PUB-03 đến 05 |
| Mục thiết kế phải hiện thực | Thực thể: `ExportFile` |
| Phụ thuộc | TSK-043 |
| Điều kiện hoàn thành | HTML của SRS-00 có trang đầu đủ 6 thông tin, nhãn Bản nháp khi chưa ký, tên tệp `-draft`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-059` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Mô hình trung gian `PubDoc` từ cây Markdown; bộ sinh HTML một tệp, CSS nhúng, sơ đồ SVG; trang đầu và chân trang theo FR-PUB-03; nhãn Bản nháp; ghi tệp tạm rồi đổi tên | `packages/core/publish/model.ts`<br>`packages/core/publish/html.ts`<br>`packages/core/publish/html.test.ts`<br>`packages/core/publish/index.ts`<br>`packages/core/package.json` | Không | Tài liệu Đã ký không có nhãn; chưa ký có nhãn ở mọi trang |

### TSK-060

**Xuất DOCX theo template của gói miền**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-01, FR-PUB-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-059, TSK-058 |
| Điều kiện hoàn thành | DOCX của SRS-00 mở được bằng Word, đúng kiểu đoạn và bảng của gói miền; so với bản của bộ skill SRS (rủi ro 3). Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-060` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Bộ sinh DOCX bằng thư viện `docx` với kiểu từ `template.docx.json` của gói miền; sơ đồ nhúng PNG; thiếu template thì ERR-PUB-01 | `packages/core/publish/docx.ts`<br>`packages/core/publish/docx.test.ts`<br>`packs/default/templates/SRS/template.docx.json` | Không | Tệp DOCX hợp lệ theo bộ đọc OOXML; tiêu đề cấp 1 đến 3 đúng kiểu |

### TSK-061

**Xuất bảng đặc tả và ma trận truy vết ra XLSX, HTML**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-02, FR-TRC-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-059, TSK-038 |
| Điều kiện hoàn thành | Bảng FR của SRS-00 và ma trận truy vết xuất ra XLSX, HTML; dòng đầu cố định. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-061` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Bộ sinh XLSX bằng `exceljs`: bảng đặc tả theo loại mã, ma trận truy vết; mỗi bảng một trang tính | `packages/core/publish/xlsx.ts`<br>`packages/core/publish/xlsx.test.ts` | Không | Đọc lại tệp XLSX ra đúng số dòng và cột |

### TSK-062

**Điểm cuối xuất bản**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-01 đến 04, FR-TRC-08 |
| Mục thiết kế phải hiện thực | Điểm cuối: `createExport`, `listExports`, `downloadExport` |
| Phụ thuộc | TSK-060, TSK-061 |
| Điều kiện hoàn thành | Ba điểm cuối xuất bản đạt test hợp đồng; tải được tệp. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-062` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `createExport`, `listExports`, `downloadExport`; bản xuất nằm ở `<thư mục dữ liệu>/exports/<projectId>/` | `packages/server/src/routes/exports.ts`<br>`packages/server/src/routes/exports.test.ts`<br>`packages/core/publish/exports.ts` | Không | Test hợp đồng đạt; tiêu đề tải tệp đúng kiểu |

### TSK-063

**SCR-09 Xuất bản**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.4. Xuất bản, song ngữ, gói miền; CMP-16 Giao diện web |
| FR | FR-PUB-01, FR-PUB-02 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-09 |
| Phụ thuộc | TSK-062 |
| Điều kiện hoàn thành | SCR-09 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-063` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-09 Xuất bản: chọn loại, định dạng, ngôn ngữ; danh sách bản xuất và nút tải | `packages/web/src/screens/Export.tsx`<br>`packages/web/src/screens/Export.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-064

**Song ngữ và gói miền: cặp bản gốc, bản dịch, dấu chưa cập nhật, nạp gói miền**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-09 Song ngữ và gói miền |
| FR | FR-PUB-06 đến 08 |
| Mục thiết kế phải hiện thực | Thực thể: `DomainPackInfo`, `GlossaryTerm` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Trạng thái dịch từng mục đúng in_sync, stale, missing; gói miền sai lược đồ không được nạp. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-064` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `translationStatus` theo `sourceHashes`; nạp `pack.yaml`, `glossary.yaml`, `vague-words.yaml` có kiểm lược đồ; `DomainPackInfo`, `GlossaryTerm` | `packages/core/i18n/translation.ts`<br>`packages/core/i18n/packs.ts`<br>`packages/core/i18n/translation.test.ts`<br>`packages/core/i18n/packs.test.ts`<br>`packs/default/pack.yaml` | Không | Sửa một mục gốc làm đúng mục đó của bản dịch thành stale |

### TSK-065

**Tác tử dịch nhận bảng thuật ngữ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-09 Song ngữ và gói miền |
| FR | FR-PUB-10 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-064, TSK-054 |
| Điều kiện hoàn thành | Tác tử dịch (giả lập trong test) dịch mục stale, cập nhật `sourceHashes` trong cùng commit của đơn vị. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-065` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Định nghĩa tác tử `translate`: bảng thuật ngữ là tệp đầu vào bắt buộc; đơn vị là mục; sau commit cập nhật `sourceHashes`; skill giữ nguyên mã, chỉ thị, khối sơ đồ | `packages/core/i18n/translate.ts`<br>`packages/core/i18n/translate.test.ts`<br>`packages/core/i18n/skills/translate/SKILL.md` | Không | Đầu vào phiên luôn có glossary.yaml |

### TSK-066

**Điểm cuối ngôn ngữ giao diện, gói miền, trạng thái dịch**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.4. Xuất bản, song ngữ, gói miền; CMP-09 Song ngữ và gói miền |
| FR | FR-PUB-06 đến 10 |
| Mục thiết kế phải hiện thực | Điểm cuối: `setUiLanguage`, `listDomainPacks`, `getGlossary`, `getTranslationStatus`, `translateDocument` |
| Phụ thuộc | TSK-065 |
| Điều kiện hoàn thành | Năm điểm cuối đạt test hợp đồng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-066` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `setUiLanguage`, `listDomainPacks`, `getGlossary`, `getTranslationStatus`, `translateDocument` | `packages/server/src/routes/locale.ts`<br>`packages/server/src/routes/locale.test.ts`<br>`packages/server/src/routes/index.ts` | Không | Test hợp đồng đạt |

### TSK-067

**SCR-21 Gói miền; chuyển ngôn ngữ và dấu chưa cập nhật trên SCR-07; ngôn ngữ giao diện**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.4. Xuất bản, song ngữ, gói miền; CMP-16 Giao diện web |
| FR | FR-PUB-06, FR-PUB-07, FR-PUB-09 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-21 |
| Phụ thuộc | TSK-066 |
| Điều kiện hoàn thành | SCR-21 khớp prototype; đổi ngôn ngữ giao diện có hiệu lực ngay; mục chưa cập nhật có dấu trên SCR-07. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-067` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-21 Gói miền và thuật ngữ; ô ngôn ngữ giao diện; trên SCR-07 dấu "chưa cập nhật" theo mục và nút dịch | `packages/web/src/screens/DomainPacks.tsx`<br>`packages/web/src/screens/DomainPacks.test.tsx`<br>`packages/web/src/screens/DocumentView.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt ở cả hai ngôn ngữ |

### TSK-068

**Yêu cầu thay đổi: tệp CR, danh sách tác động, quyết định**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-01 |
| Mục thiết kế phải hiện thực | Thực thể: `Cr`, `ImpactLine`, `CrDecision` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Kiểu, lược đồ, đọc ghi `.sdlc/cr/CR-<nn>.yaml` khớp openapi.yaml; mã CR có bộ chuyển nạp mã cho chỉ mục. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-068` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ `Cr`, `ImpactLine`, `CrDecision`; đọc ghi tệp CR; bộ chuyển nạp mã CR cho chỉ mục truy vết | `packages/core/change/model.ts`<br>`packages/core/change/store.ts`<br>`packages/core/change/store.test.ts`<br>`packages/core/change/codes.ts`<br>`packages/core/change/index.ts`<br>`packages/core/package.json` | Không | Test so lược đồ đạt; tham chiếu CR-01 trong tài liệu không còn bị CHK-COR-03 |

### TSK-069

**Lập danh sách tác động từ chuỗi truy vết hai chiều**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-01 đến 03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-068, TSK-038 |
| Điều kiện hoàn thành | Danh sách tác động của một BO trên repo SDLC-Studio đi xuống tới mọi mã phụ thuộc, sắp và gộp đúng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-069` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `previewImpact(changedCodes)` từ `closure` của CMP-03 (ERR-CHG-01); `createCr`, `editImpact` với dòng sửa tay kèm lý do (ERR-CHG-02), giữ `systemImpact` | `packages/core/change/impact.ts`<br>`packages/core/change/create.ts`<br>`packages/core/change/impact.test.ts` | BR-COR-24 | Mã không tồn tại trả ERR-CHG-01; dòng sửa tay thiếu lý do trả ERR-CHG-02 |

### TSK-070

**Duyệt, từ chối CR; mở lại cổng; ký lại; đóng CR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-04 đến 09 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-069, TSK-046 |
| Điều kiện hoàn thành | Luồng CR đầy đủ trên repo tạm: tạo, duyệt, cổng Mở lại, ký lại, CR Đã đóng; từ chối có lý do. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-070` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `crStatus` theo mục 4.5; `approveCr` (ERR-GAT-05) ghi `reopenedGates`; `rejectCr` (ERR-CHG-03); `openCrs(g)` nối vào trạng thái tài liệu, cổng | `packages/core/change/flow.ts`<br>`packages/core/change/flow.test.ts`<br>`packages/core/gate/state.ts` | Không | Cổng Đã ký chuyển Mở lại khi CR duyệt; tài liệu thành Cần cập nhật |
| 2 | `saveSection` thêm `Sdlc-Cr` và ERR-DOC-03 kèm xác nhận; lần nộp ghi `crCodes`, dòng bảng ghi nhận thay đổi có mã CR; ERR-GAT-06 khi cổng phía trước Mở lại | `packages/core/docstore/save.ts`<br>`packages/core/gate/submit.ts`<br>`packages/core/change/flow.test.ts` | Không | Ký lại đủ chữ ký làm CR Đã đóng |

### TSK-071

**Điểm cuối nhóm thay đổi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-01 đến 05, FR-CHG-08, FR-CHG-09 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listCrs`, `previewImpact`, `createCr`, `getCr`, `editImpact`, `approveCr`, `rejectCr` |
| Phụ thuộc | TSK-070 |
| Điều kiện hoàn thành | Bảy điểm cuối nhóm thay đổi đạt test hợp đồng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-071` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `listCrs`, `previewImpact`, `createCr`, `getCr`, `editImpact`, `approveCr`, `rejectCr` | `packages/server/src/routes/crs.ts`<br>`packages/server/src/routes/crs.test.ts`<br>`packages/server/src/routes/index.ts` | Không | Test hợp đồng đạt |

### TSK-072

**SCR-15 Danh sách CR, SCR-16 Chi tiết CR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-16 Giao diện web |
| FR | FR-CHG-03, FR-CHG-04, FR-CHG-09 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-15, SCR-16 |
| Phụ thuộc | TSK-071 |
| Điều kiện hoàn thành | SCR-15, SCR-16 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-072` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-15 Danh sách CR lọc theo trạng thái; SCR-16 Chi tiết CR: mã bị đổi, danh sách tác động sửa được kèm lý do, duyệt, từ chối, tiến độ ký lại | `packages/web/src/screens/CrList.tsx`<br>`packages/web/src/screens/CrDetail.tsx`<br>`packages/web/src/screens/CrDetail.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-073

**Bộ đề đầy đủ: chấm theo cổng và CR mẫu, lưu và so sánh kết quả**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-12 Bộ đề đánh giá |
| FR | FR-EVL-02, FR-EVL-03 |
| Mục thiết kế phải hiện thực | Điểm cuối: `startEvalRun`, `getEvalRun`; Tích hợp: API-05 |
| Phụ thuộc | TSK-049, TSK-069 |
| Điều kiện hoàn thành | `sdlc eval` chấm theo `runGate` và CR mẫu; ví dụ 91,6 và 2 dòng thừa của SRS đúng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-073` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `runEval` chạy `runGate` cho từng giai đoạn có CHK; CR mẫu chấm theo BR-COR-24; lưu `results/<runId>.yaml`, so với lần trước; `startEvalRun`, `getEvalRun` | `packages/core/eval/run.ts`<br>`packages/core/eval/impact.ts`<br>`packages/core/eval/run.test.ts`<br>`packages/server/src/routes/eval.ts`<br>`evals/sdlc-core/sample-project/expected.yaml` | BR-COR-24 | truncate1(11, 12) = 91,6; bộ đề đi kèm báo đúng lỗi cài sẵn |

### TSK-074

**SCR-23 Bộ đề đánh giá**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-16 Giao diện web |
| FR | FR-EVL-02, FR-EVL-03 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-23 |
| Phụ thuộc | TSK-073 |
| Điều kiện hoàn thành | SCR-23 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-074` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-23 Bộ đề đánh giá: chạy bộ đề, bảng theo giai đoạn, so với lần trước | `packages/web/src/screens/Evals.tsx`<br>`packages/web/src/screens/Evals.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-075

**Bộ gọi HTTP ra ngoài có danh sách đích cho phép (API-06)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.6. Giai đoạn 1 trên web; CMP-20 Bộ gọi HTTP ra ngoài |
| FR | FR-S1-06 |
| Mục thiết kế phải hiện thực | Tích hợp: API-06 |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Gọi HTTP ra ngoài từ chối đích nội bộ và đích ngoài danh sách; tự đếm tối đa 5 lần chuyển hướng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-075` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | CMP-20 thực hiện API-06: kiểm tra đường dẫn (HEAD rồi GET), danh sách cấm địa chỉ nội bộ, kiểm lại sau mỗi lần phân giải, thời gian chờ | `packages/core/http/fetch.ts`<br>`packages/core/http/fetch.test.ts`<br>`packages/core/http/index.ts`<br>`packages/core/package.json` | Không | Đích 127.0.0.1, 10.x, 169.254.x bị từ chối; máy chủ thử cục bộ cho 6 lần chuyển hướng thì dừng |

### TSK-076

**Giai đoạn 1: phiếu ý tưởng, câu hỏi, nguồn, số liệu, nhận định, điểm mở**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-01, FR-S1-04 |
| Mục thiết kế phải hiện thực | Thực thể: `IdeaBrief`, `ClarifyQuestion`, `Source`, `LinkCheck`, `DataPoint`, `Claim` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Hồ sơ giai đoạn 1 đọc ghi được trong `.sdlc/stages/S1` và `docs/BRD/_data`; lược đồ khớp openapi.yaml. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-076` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu, lược đồ, đọc ghi `IdeaBrief`, `ClarifyQuestion`, `Source`, `LinkCheck`, `DataPoint`, `Claim` theo DDD-01 | `packages/stages/s1/src/model.ts`<br>`packages/stages/s1/src/store.ts`<br>`packages/stages/s1/src/store.test.ts`<br>`packages/stages/s1/src/index.ts` | Không | Test so lược đồ đạt |

### TSK-077

**Giai đoạn 1: quy tắc nguồn và số liệu, BO, BRQ, điểm mở, tách BRD, 10 kiểm tra CHK-S1**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-01, FR-S1-04 đến 07, FR-S1-09 đến 12, FR-S1-14, FR-S1-16 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-076, TSK-042, TSK-075 |
| Điều kiện hoàn thành | 10 CHK-S1 chạy trên BRD của SDLC-Studio; quy tắc nguồn và tuổi số liệu đúng ví dụ của SRS-01. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-077` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Quy tắc nguồn và số liệu (tuổi số liệu, nguồn không phải đường dẫn, hiệu lực kết quả kiểm tra đường dẫn), BO, BRQ, điểm mở, tách BRD | `packages/stages/s1/src/rules.ts`<br>`packages/stages/s1/src/rules.test.ts` | BR-S1-21, BR-S1-22, BR-S1-23 | Mỗi ví dụ số của SRS-01 là một test |
| 2 | 10 CHK-S1 đăng ký vào sổ CHK của cổng 1; `StagePack` của giai đoạn 1 (loại tài liệu BRD, tầng BO, BRQ) | `packages/stages/s1/src/checks.ts`<br>`packages/stages/s1/src/checks.test.ts`<br>`packages/stages/s1/src/pack.ts` | Không | `sdlc gate 1` trên repo SDLC-Studio chạy đủ CHK-COR và CHK-S1 |

### TSK-078

**Giai đoạn 1: skill hỏi làm rõ, nghiên cứu thị trường, soạn BRD, business case**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-02, FR-S1-03, FR-S1-08, FR-S1-13, FR-S1-15 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-054, TSK-077 |
| Điều kiện hoàn thành | Ba skill giai đoạn 1 không chứa tên mô hình; chạy thử bằng thuê bao trên dự án mẫu cho ra BRD qua CHK. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-078` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill hỏi làm rõ, nghiên cứu thị trường (nguồn bắt buộc, gọi API-06), soạn BRD theo mục, business case; `AgentDefinition` kèm thư mục được ghi | `packages/stages/s1/skills/clarify/SKILL.md`<br>`packages/stages/s1/skills/research/SKILL.md`<br>`packages/stages/s1/skills/compose/SKILL.md`<br>`packages/stages/s1/skills/review/SKILL.md`<br>`packages/stages/s1/src/agents.ts`<br>`packages/stages/s1/skills/skills.test.ts` | Không | Test quét chuỗi `claude-` và `api key` đạt; ghi lượng sử dụng lần chạy đầu |

### TSK-079

**Điểm cuối giai đoạn 1**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-01 đến 07, FR-S1-11, FR-S1-12, FR-S1-14, FR-S1-16 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getIdeaBrief`, `saveIdeaBrief`, `uploadIdeaAttachment`, `listClarifyQuestions`, `answerClarifyQuestion`, `listSources`, `markSource`, `checkSourceLinks`, `completeMarketReview`, `decideOpenItem`, `splitBrd` |
| Phụ thuộc | TSK-077 |
| Điều kiện hoàn thành | 11 điểm cuối giai đoạn 1 đạt test hợp đồng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-079` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Điểm cuối của gói giai đoạn 1 với tiền tố `/projects/{projectId}/s1/`, đăng ký qua `routes` của `StagePack` | `packages/stages/s1/src/routes.ts`<br>`packages/server/src/routes/stages.ts`<br>`packages/server/src/routes/s1.test.ts` | Không | Test hợp đồng đạt |

### TSK-080

**SCR-25 Phiếu ý tưởng, SCR-26 Hỏi đáp làm rõ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.6. Giai đoạn 1 trên web; CMP-16 Giao diện web |
| FR | FR-S1-01, FR-S1-02 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-25, SCR-26 |
| Phụ thuộc | TSK-079, TSK-050 |
| Điều kiện hoàn thành | SCR-25, SCR-26 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-080` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-25 Phiếu ý tưởng (kèm tệp đính kèm), SCR-26 Hỏi đáp làm rõ | `packages/web/src/screens/s1/IdeaBrief.tsx`<br>`packages/web/src/screens/s1/Clarify.tsx`<br>`packages/web/src/screens/s1/s1a.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-081

**SCR-27 Báo cáo thị trường và nguồn, SCR-28 Bảng BO và BRQ, SCR-29 Điểm mở và quyết định**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.6. Giai đoạn 1 trên web; CMP-16 Giao diện web |
| FR | FR-S1-03, FR-S1-07, FR-S1-10, FR-S1-12 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-27, SCR-28, SCR-29 |
| Phụ thuộc | TSK-079, TSK-050 |
| Điều kiện hoàn thành | SCR-27, SCR-28, SCR-29 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-081` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-27 Báo cáo thị trường và nguồn, SCR-28 Bảng BO và BRQ, SCR-29 Điểm mở và quyết định | `packages/web/src/screens/s1/Market.tsx`<br>`packages/web/src/screens/s1/Objectives.tsx`<br>`packages/web/src/screens/s1/OpenItems.tsx`<br>`packages/web/src/screens/s1/s1b.test.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-082

**Giai đoạn 2: đánh giá BRD, danh sách chức năng, ví dụ số, từ mơ hồ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-01, FR-S2-03 |
| Mục thiết kế phải hiện thực | Thực thể: `BrdReviewLine`, `FunctionItem`, `FunctionListApproval`, `NumericExample`, `VagueWordHit` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Hồ sơ giai đoạn 2 đọc ghi được; lược đồ khớp openapi.yaml. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-082` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu, lược đồ, đọc ghi `BrdReviewLine`, `FunctionItem`, `FunctionListApproval`, `NumericExample`, `VagueWordHit` theo DDD-02 | `packages/stages/s2/src/model.ts`<br>`packages/stages/s2/src/store.ts`<br>`packages/stages/s2/src/store.test.ts` | Không | Test so lược đồ đạt |

### TSK-083

**Giai đoạn 2: quy tắc FR, BR, NFR, SCR, API, ERR; tính lại ví dụ số; quét từ mơ hồ; 11 kiểm tra CHK-S2**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-03 đến 10, FR-S2-13, FR-S2-16 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-082, TSK-042 |
| Điều kiện hoàn thành | 11 CHK-S2 chạy trên bộ SRS của SDLC-Studio; tính lại ví dụ số và quét từ mơ hồ đúng ví dụ của SRS-02. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-083` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Quy tắc FR, BR, NFR, SCR, API, ERR; khai báo và tính lại ví dụ số; vị trí quét từ mơ hồ | `packages/stages/s2/src/rules.ts`<br>`packages/stages/s2/src/examples.ts`<br>`packages/stages/s2/src/rules.test.ts` | BR-S2-21, BR-S2-23 | Mỗi ví dụ số của SRS-02 là một test |
| 2 | 11 CHK-S2 đăng ký vào cổng 2; `StagePack` của giai đoạn 2 (loại tài liệu SRS, tầng FR, NFR, BR, UC, SCR, API) | `packages/stages/s2/src/checks.ts`<br>`packages/stages/s2/src/checks.test.ts`<br>`packages/stages/s2/src/pack.ts` | Không | `sdlc gate 2` trên repo SDLC-Studio chạy đủ CHK-COR và CHK-S2 |

### TSK-084

**Giai đoạn 2: skill đánh giá BRD, soạn SRS theo mục, viết lại một mục**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-01, FR-S2-02, FR-S2-12, FR-S2-15 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-054, TSK-083 |
| Điều kiện hoàn thành | Skill đánh giá BRD, soạn SRS theo mục, viết lại một mục không chứa tên mô hình; viết lại một mục chỉ sửa đúng mục đó. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-084` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Cập nhật skill `compose`, `review` đã có; thêm `brd-review`, `rewrite`; `AgentDefinition` với phạm vi hẹp của viết lại một mục (ERR-S2-03) | `packages/stages/s2/skills/compose/SKILL.md`<br>`packages/stages/s2/skills/review/SKILL.md`<br>`packages/stages/s2/skills/brd-review/SKILL.md`<br>`packages/stages/s2/skills/rewrite/SKILL.md`<br>`packages/stages/s2/src/agents.ts`<br>`packages/stages/s2/skills/skills.test.ts` | BR-S2-22 | Tác tử viết lại sửa mục khác thì đơn vị bị loại |

### TSK-085

**Điểm cuối giai đoạn 2**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-01 đến 03, FR-S2-06, FR-S2-11 đến 13, FR-S2-16 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getBrdReview`, `answerBrdReviewLine`, `createCrFromReviewLine`, `listFunctions`, `saveFunctions`, `approveFunctions`, `rewriteSection`, `scanVagueWords`, `recomputeExamples`, `renderDiagram` |
| Phụ thuộc | TSK-083, TSK-071, TSK-058 |
| Điều kiện hoàn thành | 10 điểm cuối giai đoạn 2 đạt test hợp đồng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-085` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Điểm cuối của gói giai đoạn 2 với tiền tố `/projects/{projectId}/s2/`; `createCrFromReviewLine` gọi CMP-10; `renderDiagram` gọi CMP-19 | `packages/stages/s2/src/routes.ts`<br>`packages/server/src/routes/s2.test.ts` | Không | Test hợp đồng đạt |

### TSK-086

**SCR-31 Đánh giá BRD và hỏi đáp, SCR-32 Phạm vi và danh sách chức năng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-16 Giao diện web |
| FR | FR-S2-01 đến 03, FR-S2-16 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-31, SCR-32 |
| Phụ thuộc | TSK-085, TSK-050 |
| Điều kiện hoàn thành | SCR-31, SCR-32 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-086` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-31 Đánh giá BRD và hỏi đáp (tạo CR từ một dòng), SCR-32 Phạm vi và danh sách chức năng (duyệt danh sách) | `packages/web/src/screens/s2/BrdReview.tsx`<br>`packages/web/src/screens/s2/Functions.tsx`<br>`packages/web/src/screens/s2/s2a.test.tsx`<br>`packages/web/src/main.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-087

**SCR-33 Bảng FR, BR, NFR; SCR-34 Màn hình và wireframe; SCR-35 Bảng API và mã lỗi; SCR-36 Sơ đồ; SCR-37 Từ mơ hồ và ví dụ số**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-16 Giao diện web |
| FR | FR-S2-06, FR-S2-08, FR-S2-09, FR-S2-11 đến 13 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-33, SCR-34, SCR-35, SCR-36, SCR-37 |
| Phụ thuộc | TSK-085, TSK-050 |
| Điều kiện hoàn thành | Năm màn hình giai đoạn 2 khớp prototype, đủ bốn trạng thái. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-087` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-33 Bảng FR, BR, NFR; SCR-34 Màn hình và wireframe; SCR-35 Bảng API và mã lỗi | `packages/web/src/screens/s2/SpecTables.tsx`<br>`packages/web/src/screens/s2/Screens.tsx`<br>`packages/web/src/screens/s2/Apis.tsx`<br>`packages/web/src/screens/s2/s2b.test.tsx` | Không | Test giao diện đạt |
| 2 | SCR-36 Sơ đồ (vẽ lại qua CMP-19), SCR-37 Từ mơ hồ và ví dụ số (quét lại, tính lại) | `packages/web/src/screens/s2/Diagrams.tsx`<br>`packages/web/src/screens/s2/Quality.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-088

**Kiểm thử giao diện của Pha 1 và kiểm tra khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-16 Giao diện web |
| FR | FR-AIC-06, FR-CHG-05, FR-GAT-05, FR-PUB-01 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-051, TSK-072, TSK-063, TSK-056, TSK-081, TSK-087 |
| Điều kiện hoàn thành | Luồng nộp, ký, CR, xuất bản, tác tử chạy được trên Chromium, Firefox, Edge; 0 vi phạm WCAG 2.2 AA mức nghiêm trọng; 0 vi phạm CSP. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-088` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểm thử giao diện các luồng của Pha 1 với bộ nối Claude giả: nộp và ký cổng 2, CR mở lại và ký lại, xuất DOCX, chạy và dừng tác tử | `packages/web/e2e/gate.spec.ts`<br>`packages/web/e2e/cr.spec.ts`<br>`packages/web/e2e/export.spec.ts`<br>`packages/web/e2e/run.spec.ts`<br>`packages/web/e2e/fixtures.ts` | Không | Đạt trên Chromium trong cloud; Firefox, Edge ở CI và máy chủ sản phẩm |
| 2 | Kiểm axe-core cho mọi màn hình mới của Pha 1 | `packages/web/e2e/a11y.spec.ts` | Không | 0 vi phạm mức nghiêm trọng và cao |

### TSK-089

**Đóng Pha 1: dự án mẫu qua cổng 1 và 2, số liệu nền, tiêu chí chấp nhận 3 đến 6 và 8 đến 10 của SRS-00**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-17 Giao diện dòng lệnh |
| FR | FR-EVL-02, FR-GAT-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-088, TSK-073, TSK-078, TSK-084 |
| Điều kiện hoàn thành | Biên bản đóng Pha 1 ghi kết quả tiêu chí 3 đến 6, 8 đến 10 của SRS-00 trên máy chủ sản phẩm; số liệu nền BO-02, BO-05, BO-06. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-089` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Chạy dự án mẫu qua cổng 1 và 2 trên web (tài liệu BRD, SRS của SDLC-Studio), đo tỷ lệ qua cổng lần đầu, thời gian chờ ký, lượng sử dụng; ghi số liệu nền | `tools/dev/p1-acceptance.md`<br>`tools/dev/p1-baseline.md` | Không | Biên bản có cột kết quả cho từng tiêu chí |
| 2 | Test trên máy Windows của chủ sản phẩm: build, test, `sdlc gate`, `sdlc eval`, đo NFR-09 lại | `tools/dev/p1-acceptance.md`<br>`tools/dev/perf-report-p0.md` | Không | Mọi tiêu chí đạt hoặc có điểm mở ghi vào CR gộp của Pha 1 |

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 133 mục, được phủ 133 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại | Có TSK ở đợt sau |
|---|---|---|---|---|---|
| Thực thể | 43 | 32 | 9 | 0 | 2 |
| Điểm cuối | 62 | 62 | 0 | 0 | 0 |
| Màn hình | 26 | 26 | 0 | 0 | 0 |
| Tích hợp | 2 | 2 | 0 | 0 | 0 |

| Loại | Mục thiết kế | TSK hiện thực | Ghi chú |
|---|---|---|---|
| Thực thể | `AgentModelConfig` (Mô hình của tác tử) | TSK-052 |  |
| Thực thể | `AgentRun` (Lần chạy tác tử) | TSK-052 |  |
| Thực thể | `BrdReviewLine` (Dòng đánh giá BRD) | TSK-082 |  |
| Thực thể | `CheckResult` (Kết quả CHK) | TSK-041 |  |
| Thực thể | `Claim` (Nhận định) | TSK-076 |  |
| Thực thể | `ClarifyQuestion` (Câu hỏi làm rõ) | TSK-076 |  |
| Thực thể | `CodeEntry` (Mã định danh) | Không | Đã có TSK ở đợt trước: TSK-009 |
| Thực thể | `CodeNeighbors` (Mã và các mã nối với nó) | TSK-038 |  |
| Thực thể | `CoverageRow` (Tỷ lệ phủ của một cặp tầng) | Không | Đã có TSK ở đợt trước: TSK-009 |
| Thực thể | `Cr` (Yêu cầu thay đổi) | TSK-068 |  |
| Thực thể | `CrDecision` (Quyết định CR) | TSK-068 |  |
| Thực thể | `DataPoint` (Số liệu) | TSK-076 |  |
| Thực thể | `Document` (Tài liệu) | Không | Đã có TSK ở đợt trước: TSK-007 |
| Thực thể | `DomainPackInfo` (Gói miền) | TSK-064 |  |
| Thực thể | `EvalRun` (Lần chạy bộ đề) | Không | Đã có TSK ở đợt trước: TSK-028 |
| Thực thể | `EvalStageResult` (Kết quả bộ đề của một giai đoạn) | Không | Đã có TSK ở đợt trước: TSK-028 |
| Thực thể | `ExampleResult` (Kết quả tính lại ví dụ số) | Không | Có TSK ở đợt sau: TSK-115 |
| Thực thể | `ExportFile` (Bản xuất) | TSK-059 |  |
| Thực thể | `Flag` (Điểm gắn cờ) | TSK-041 |  |
| Thực thể | `FunctionItem` (Chức năng) | TSK-082 |  |
| Thực thể | `FunctionListApproval` (Duyệt danh sách chức năng) | TSK-082 |  |
| Thực thể | `GateConfig` (Cấu hình cổng) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Thực thể | `GateState` (Trạng thái cổng) | TSK-041 |  |
| Thực thể | `GlossaryTerm` (Thuật ngữ) | TSK-064 |  |
| Thực thể | `IdeaBrief` (Phiếu ý tưởng) | TSK-076 |  |
| Thực thể | `ImpactLine` (Dòng tác động) | TSK-068 |  |
| Thực thể | `LinkCheck` (Kết quả kiểm tra đường dẫn) | TSK-076 |  |
| Thực thể | `NumericExample` (Ví dụ số) | TSK-082 |  |
| Thực thể | `OpenItem` (Điểm mở) | TSK-036 |  |
| Thực thể | `Project` (Dự án) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Thực thể | `ProjectParams` (Tham số dự án) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Thực thể | `ReturnRecord` (Bản ghi trả lại) | TSK-041 |  |
| Thực thể | `Review` (Kết quả review của lần nộp) | TSK-041 |  |
| Thực thể | `RunEvent` (Sự kiện tiến độ) | TSK-052 |  |
| Thực thể | `RunUnit` (Đơn vị của lần chạy) | TSK-052 |  |
| Thực thể | `Signoff` (Hồ sơ ký) | TSK-041 |  |
| Thực thể | `SignoffView` (Hồ sơ ký kèm hiệu lực) | Không | Có TSK ở đợt sau: TSK-115 |
| Thực thể | `Source` (Nguồn) | TSK-076 |  |
| Thực thể | `StageWorkspace` (Không gian làm việc của giai đoạn) | TSK-041 |  |
| Thực thể | `Submission` (Lần nộp) | TSK-041 |  |
| Thực thể | `SubmittedDoc` (Tài liệu trong lần nộp) | TSK-041 |  |
| Thực thể | `User` (Người dùng) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Thực thể | `VagueWordHit` (Vị trí từ mơ hồ) | TSK-082 |  |
| Điểm cuối | `setUiLanguage` | TSK-066 |  |
| Điểm cuối | `listDomainPacks` | TSK-066 |  |
| Điểm cuối | `getGlossary` | TSK-066 |  |
| Điểm cuối | `saveAgentModels` | TSK-055 |  |
| Điểm cuối | `getStageWorkspace` | TSK-048 |  |
| Điểm cuối | `listVersions` | TSK-036 |  |
| Điểm cuối | `compareVersions` | TSK-036 |  |
| Điểm cuối | `listOpenItems` | TSK-036 |  |
| Điểm cuối | `getTraceMatrix` | TSK-039 |  |
| Điểm cuối | `getCodeNeighbors` | TSK-039 |  |
| Điểm cuối | `searchCodes` | TSK-039 |  |
| Điểm cuối | `listGates` | TSK-048 |  |
| Điểm cuối | `submitToGate` | TSK-048 |  |
| Điểm cuối | `listSubmissions` | TSK-048 |  |
| Điểm cuối | `getSubmission` | TSK-048 |  |
| Điểm cuối | `runReview` | TSK-057 |  |
| Điểm cuối | `getReview` | TSK-057 |  |
| Điểm cuối | `resolveFlag` | TSK-048 |  |
| Điểm cuối | `approveSubmission` | TSK-048 |  |
| Điểm cuối | `returnSubmission` | TSK-048 |  |
| Điểm cuối | `listSignoffs` | TSK-048 |  |
| Điểm cuối | `createExport` | TSK-062 |  |
| Điểm cuối | `listExports` | TSK-062 |  |
| Điểm cuối | `downloadExport` | TSK-062 |  |
| Điểm cuối | `getTranslationStatus` | TSK-066 |  |
| Điểm cuối | `translateDocument` | TSK-066 |  |
| Điểm cuối | `listCrs` | TSK-071 |  |
| Điểm cuối | `previewImpact` | TSK-071 |  |
| Điểm cuối | `createCr` | TSK-071 |  |
| Điểm cuối | `getCr` | TSK-071 |  |
| Điểm cuối | `editImpact` | TSK-071 |  |
| Điểm cuối | `approveCr` | TSK-071 |  |
| Điểm cuối | `rejectCr` | TSK-071 |  |
| Điểm cuối | `startRun` | TSK-055 |  |
| Điểm cuối | `listRuns` | TSK-055 |  |
| Điểm cuối | `getRun` | TSK-055 |  |
| Điểm cuối | `streamRunEvents` | TSK-055 |  |
| Điểm cuối | `stopRun` | TSK-055 |  |
| Điểm cuối | `getGateReport` | TSK-048 |  |
| Điểm cuối | `startEvalRun` | TSK-073 |  |
| Điểm cuối | `getEvalRun` | TSK-073 |  |
| Điểm cuối | `getIdeaBrief` | TSK-079 |  |
| Điểm cuối | `saveIdeaBrief` | TSK-079 |  |
| Điểm cuối | `uploadIdeaAttachment` | TSK-079 |  |
| Điểm cuối | `listClarifyQuestions` | TSK-079 |  |
| Điểm cuối | `answerClarifyQuestion` | TSK-079 |  |
| Điểm cuối | `listSources` | TSK-079 |  |
| Điểm cuối | `markSource` | TSK-079 |  |
| Điểm cuối | `checkSourceLinks` | TSK-079 |  |
| Điểm cuối | `completeMarketReview` | TSK-079 |  |
| Điểm cuối | `decideOpenItem` | TSK-079 |  |
| Điểm cuối | `splitBrd` | TSK-079 |  |
| Điểm cuối | `getBrdReview` | TSK-085 |  |
| Điểm cuối | `answerBrdReviewLine` | TSK-085 |  |
| Điểm cuối | `createCrFromReviewLine` | TSK-085 |  |
| Điểm cuối | `listFunctions` | TSK-085 |  |
| Điểm cuối | `saveFunctions` | TSK-085 |  |
| Điểm cuối | `approveFunctions` | TSK-085 |  |
| Điểm cuối | `rewriteSection` | TSK-085 |  |
| Điểm cuối | `scanVagueWords` | TSK-085 |  |
| Điểm cuối | `recomputeExamples` | TSK-085 |  |
| Điểm cuối | `renderDiagram` | TSK-085 |  |
| Màn hình | SCR-06 Không gian làm việc của giai đoạn | TSK-050 |  |
| Màn hình | SCR-08 So sánh phiên bản | TSK-037 |  |
| Màn hình | SCR-09 Xuất bản | TSK-063 |  |
| Màn hình | SCR-10 Kết quả CHK | TSK-051 |  |
| Màn hình | SCR-11 Ký duyệt | TSK-051 |  |
| Màn hình | SCR-12 Lịch sử hồ sơ ký | TSK-051 |  |
| Màn hình | SCR-13 Ma trận truy vết | TSK-040 |  |
| Màn hình | SCR-14 Tra cứu theo mã | TSK-040 |  |
| Màn hình | SCR-15 Danh sách CR | TSK-072 |  |
| Màn hình | SCR-16 Chi tiết CR | TSK-072 |  |
| Màn hình | SCR-18 Báo cáo cổng | TSK-051 |  |
| Màn hình | SCR-21 Gói miền | TSK-067 |  |
| Màn hình | SCR-22 Tiến độ tác tử | TSK-056 |  |
| Màn hình | SCR-23 Bộ đề đánh giá | TSK-074 |  |
| Màn hình | SCR-25 Phiếu ý tưởng | TSK-080 |  |
| Màn hình | SCR-26 Hỏi đáp làm rõ | TSK-080 |  |
| Màn hình | SCR-27 Báo cáo thị trường và nguồn | TSK-081 |  |
| Màn hình | SCR-28 Bảng BO và BRQ | TSK-081 |  |
| Màn hình | SCR-29 Điểm mở và quyết định | TSK-081 |  |
| Màn hình | SCR-31 Đánh giá BRD và hỏi đáp | TSK-086 |  |
| Màn hình | SCR-32 Phạm vi và danh sách chức năng | TSK-086 |  |
| Màn hình | SCR-33 Bảng FR, BR, NFR | TSK-087 |  |
| Màn hình | SCR-34 Màn hình và wireframe | TSK-087 |  |
| Màn hình | SCR-35 Bảng API và mã lỗi | TSK-087 |  |
| Màn hình | SCR-36 Sơ đồ | TSK-087 |  |
| Màn hình | SCR-37 Từ mơ hồ và ví dụ số | TSK-087 |  |
| Tích hợp | API-04 Lệnh chạy cổng | TSK-049 |  |
| Tích hợp | API-06 Trang web công khai | TSK-075 |  |

## 7. Mục thiết kế để lại

Không có.

## 8. Rủi ro và giả định

(1) Tác tử ghi ngoài phạm vi hoặc sai cấu trúc (rủi ro 6 của TSD): kiểm theo đơn vị nhỏ, loại đơn vị lỗi. (2) Chất lượng DOCX (rủi ro 3 của TSD): ở M1.4 so bản xuất SRS của dự án mẫu với bản do bộ skill SRS sinh; không đạt thì mở ADR thay ADR-012. (3) Lượng sử dụng gói thuê bao khi chạy tác tử soạn SRS theo từng mục: ghi lượng sử dụng từ lần chạy đầu (Open item 52) để ước lượng cho Pha 2. (4) Ước lượng theo điểm chưa có số đo; tính lại sau khi đóng Pha 0. Giả định: Pha 0 đã đóng; chủ sản phẩm chốt Open item 57 (mô hình mặc định) trước M1.3.

## 9. Lịch sử bản sửa đổi

| Số bản | Ngày | Lý do | Người duyệt | TSK thay đổi |
|---|---|---|---|---|
| 1 | 29/11/2026 | Lập lần đầu | Huy, 30/11/2026 | TSK-034 đến TSK-089 |
