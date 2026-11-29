# Kế hoạch triển khai chi tiết đợt P1: Pha 1. Yêu cầu

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P1 |
| Phiên bản | 0.1 |
| Trạng thái | Chưa duyệt. Bản này có danh sách TSK và bảng phủ thiết kế; bước thực hiện soạn khi mở đợt, sau đó mới trình chủ sản phẩm duyệt để giao TSK (BR-S5-08) |
| Ngày lập | 29/11/2026 |
| Đợt | P1, số bản 1 |
| Mã commit cơ sở của thiết kế | `3133ff8` (nhánh `claude/project-thread-oeuomv`: SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, prototype 0.2) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P1.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P1.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

81 FR có cột Pha bằng 1 trong bảng gán yêu cầu của TSD: FR-AIC-04 đến 07, FR-AIC-11, FR-CHG-01 đến 09, FR-DOC-04, FR-DOC-07 đến 09, FR-EVL-02, FR-EVL-03, FR-GAT-01 đến 17, FR-PUB-01 đến 10, FR-S1-01 đến 16, FR-S2-01 đến 13, FR-S2-15, FR-S2-16, FR-TRC-06 đến 08.

Đợt có 56 TSK, tổng 121 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 12 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 131 mục; tỷ lệ phủ 100,0 %.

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
| [TSK-034](#tsk-034) | Trạng thái thông tin, phiên bản M.n, bảng ghi nhận thay đổi, điểm mở | Backend | M1.1 | CMP-01 | FR-DOC-07, FR-DOC-09 | Không | 2 | chưa có bước |
| [TSK-035](#tsk-035) | So sánh hai phiên bản theo mục | Backend | M1.1 | CMP-01 | FR-DOC-08 | TSK-034 | 1,5 | chưa có bước |
| [TSK-036](#tsk-036) | Điểm cuối phiên bản, so sánh, điểm mở | API | M1.1 | CMP-01 | FR-DOC-07 đến 09 | TSK-035 | 1 | chưa có bước |
| [TSK-037](#tsk-037) | SCR-08 So sánh phiên bản | Frontend | M1.1 | CMP-16 | FR-DOC-08 | TSK-036 | 1,5 | chưa có bước |
| [TSK-038](#tsk-038) | Ma trận truy vết theo tầng, mã lân cận, tìm mã | Backend | M1.1 | CMP-03 | FR-TRC-06, FR-TRC-07 | Không | 2 | chưa có bước |
| [TSK-039](#tsk-039) | Điểm cuối ma trận, mã lân cận, tìm mã | API | M1.1 | CMP-03 | FR-TRC-06, FR-TRC-07 | TSK-038 | 1 | chưa có bước |
| [TSK-040](#tsk-040) | SCR-13 Ma trận truy vết, SCR-14 Tra cứu theo mã | Frontend | M1.1 | CMP-16 | FR-TRC-06, FR-TRC-07 | TSK-039 | 2,5 | chưa có bước |
| [TSK-041](#tsk-041) | Hồ sơ cổng: lần nộp, kết quả CHK, review, hồ sơ ký, bản ghi trả lại | Cơ sở dữ liệu | M1.2 | CMP-04 | FR-GAT-10, FR-GAT-11 | Không | 2 | chưa có bước |
| [TSK-042](#tsk-042) | Khung CHK tất định: sổ đăng ký, bước thu thập, chạy CHK | Backend | M1.2 | CMP-04 | FR-GAT-03 | TSK-041 | 2 | chưa có bước |
| [TSK-043](#tsk-043) | Hàm tính trạng thái tài liệu và cổng, mở giai đoạn, hiệu lực chữ ký | Backend | M1.2 | CMP-04 | FR-DOC-04, FR-GAT-01, FR-GAT-02, FR-GAT-13, FR-GAT-16 | TSK-041, TSK-034 | 3 | chưa có bước |
| [TSK-044](#tsk-044) | 11 kiểm tra CHK-COR dùng chung | Backend | M1.2 | CMP-04 | FR-GAT-04 | TSK-042, TSK-038 | 2,5 | chưa có bước |
| [TSK-045](#tsk-045) | Nộp vào cổng: chạy CHK, tăng phiên bản, chặn trình ký | Backend | M1.2 | CMP-04 | FR-DOC-07, FR-GAT-04, FR-GAT-05 | TSK-044, TSK-043 | 2 | chưa có bước |
| [TSK-046](#tsk-046) | Ký duyệt, trả lại, xử lý điểm gắn cờ, hồ sơ ký, lịch sử | Backend | M1.2 | CMP-04 | FR-GAT-08 đến 14 | TSK-045 | 2,5 | chưa có bước |
| [TSK-047](#tsk-047) | Tỷ lệ qua cổng lần đầu và tổng quan dự án có trạng thái cổng thật | Backend | M1.2 | CMP-11 | FR-GAT-17 | TSK-046 | 1 | chưa có bước |
| [TSK-048](#tsk-048) | Điểm cuối nhóm cổng và không gian làm việc của giai đoạn | API | M1.2 | CMP-04 | FR-CHG-06, FR-DOC-04, FR-DOC-07, FR-GAT-01 đến 06, FR-GAT-08 đến 14, FR-GAT-16, FR-GAT-17 | TSK-046, TSK-047 | 2 | chưa có bước |
| [TSK-049](#tsk-049) | Lệnh `sdlc gate` và `sdlc collect` (API-04) | Tích hợp | M1.2 | CMP-17 | FR-GAT-15 | TSK-045 | 1 | chưa có bước |
| [TSK-050](#tsk-050) | SCR-06 Không gian làm việc của giai đoạn | Frontend | M1.2 | CMP-16 | FR-GAT-02, FR-GAT-04 | TSK-048 | 2 | chưa có bước |
| [TSK-051](#tsk-051) | SCR-10 Kết quả CHK, SCR-11 Ký duyệt, SCR-12 Lịch sử hồ sơ ký, SCR-18 Báo cáo cổng | Frontend | M1.2 | CMP-16 | FR-GAT-05, FR-GAT-08, FR-GAT-09, FR-GAT-14, FR-GAT-17 | TSK-048 | 4 | chưa có bước |
| [TSK-052](#tsk-052) | Bản ghi lần chạy tác tử, đơn vị, sự kiện, lượng sử dụng | Cơ sở dữ liệu | M1.3 | CMP-06 | FR-AIC-07 | Không | 1,5 | chưa có bước |
| [TSK-053](#tsk-053) | Cổng git: cây làm việc phụ của lần chạy | Tích hợp | M1.3 | CMP-02 | FR-AIC-05 | Không | 1,5 | chưa có bước |
| [TSK-054](#tsk-054) | Bộ điều phối tác tử: lập phiên, kiểm phạm vi ghi, commit từng đơn vị, dừng | Backend | M1.3 | CMP-06 | FR-AIC-04 đến 07, FR-AIC-11 | TSK-052, TSK-053, TSK-043 | 4 | chưa có bước |
| [TSK-055](#tsk-055) | Điểm cuối tác tử, kênh đẩy sự kiện SSE, chọn mô hình theo tác tử | API | M1.3 | CMP-06 | FR-AIC-04 đến 07, FR-AIC-10, FR-AIC-11 | TSK-054 | 2 | chưa có bước |
| [TSK-056](#tsk-056) | SCR-22 Tiến độ tác tử; chọn mô hình trên SCR-05, SCR-20 | Frontend | M1.3 | CMP-16 | FR-AIC-04, FR-AIC-06 | TSK-055 | 2 | chưa có bước |
| [TSK-057](#tsk-057) | Tác tử review của cổng: phiên riêng, điểm gắn cờ | Backend | M1.3 | CMP-04 | FR-GAT-06, FR-GAT-07 | TSK-054, TSK-045 | 2 | chưa có bước |
| [TSK-058](#tsk-058) | Tự động hóa trình duyệt: vẽ sơ đồ thành hình, `sdlc setup browsers` | Tích hợp | M1.4 | CMP-19 | FR-S2-11 | Không | 1,5 | chưa có bước |
| [TSK-059](#tsk-059) | Trình xuất bản: mô hình trung gian, HTML, trang đầu, nhãn Bản nháp | Backend | M1.4 | CMP-08 | FR-PUB-01, FR-PUB-03 đến 05 | TSK-043 | 2 | chưa có bước |
| [TSK-060](#tsk-060) | Xuất DOCX theo template của gói miền | Backend | M1.4 | CMP-08 | FR-PUB-01, FR-PUB-04 | TSK-059, TSK-058 | 3 | chưa có bước |
| [TSK-061](#tsk-061) | Xuất bảng đặc tả và ma trận truy vết ra XLSX, HTML | Backend | M1.4 | CMP-08 | FR-PUB-02, FR-TRC-08 | TSK-059, TSK-038 | 1,5 | chưa có bước |
| [TSK-062](#tsk-062) | Điểm cuối xuất bản | API | M1.4 | CMP-08 | FR-PUB-01 đến 04, FR-TRC-08 | TSK-060, TSK-061 | 1 | chưa có bước |
| [TSK-063](#tsk-063) | SCR-09 Xuất bản | Frontend | M1.4 | CMP-16 | FR-PUB-01, FR-PUB-02 | TSK-062 | 1,5 | chưa có bước |
| [TSK-064](#tsk-064) | Song ngữ và gói miền: cặp bản gốc, bản dịch, dấu chưa cập nhật, nạp gói miền | Backend | M1.4 | CMP-09 | FR-PUB-06 đến 08 | Không | 2,5 | chưa có bước |
| [TSK-065](#tsk-065) | Tác tử dịch nhận bảng thuật ngữ | Backend | M1.4 | CMP-09 | FR-PUB-10 | TSK-064, TSK-054 | 1,5 | chưa có bước |
| [TSK-066](#tsk-066) | Điểm cuối ngôn ngữ giao diện, gói miền, trạng thái dịch | API | M1.4 | CMP-09 | FR-PUB-06 đến 10 | TSK-065 | 1 | chưa có bước |
| [TSK-067](#tsk-067) | SCR-21 Gói miền; chuyển ngôn ngữ và dấu chưa cập nhật trên SCR-07; ngôn ngữ giao diện | Frontend | M1.4 | CMP-16 | FR-PUB-06, FR-PUB-07, FR-PUB-09 | TSK-066 | 2 | chưa có bước |
| [TSK-068](#tsk-068) | Yêu cầu thay đổi: tệp CR, danh sách tác động, quyết định | Cơ sở dữ liệu | M1.5 | CMP-10 | FR-CHG-01 | Không | 1 | chưa có bước |
| [TSK-069](#tsk-069) | Lập danh sách tác động từ chuỗi truy vết hai chiều | Backend | M1.5 | CMP-10 | FR-CHG-01 đến 03 | TSK-068, TSK-038 | 2 | chưa có bước |
| [TSK-070](#tsk-070) | Duyệt, từ chối CR; mở lại cổng; ký lại; đóng CR | Backend | M1.5 | CMP-10 | FR-CHG-04 đến 09 | TSK-069, TSK-046 | 3 | chưa có bước |
| [TSK-071](#tsk-071) | Điểm cuối nhóm thay đổi | API | M1.5 | CMP-10 | FR-CHG-01 đến 05, FR-CHG-08, FR-CHG-09 | TSK-070 | 1,5 | chưa có bước |
| [TSK-072](#tsk-072) | SCR-15 Danh sách CR, SCR-16 Chi tiết CR | Frontend | M1.5 | CMP-16 | FR-CHG-03, FR-CHG-04, FR-CHG-09 | TSK-071 | 3 | chưa có bước |
| [TSK-073](#tsk-073) | Bộ đề đầy đủ: chấm theo cổng và CR mẫu, lưu và so sánh kết quả | Backend | M1.5 | CMP-12 | FR-EVL-02, FR-EVL-03 | TSK-049, TSK-069 | 2,5 | chưa có bước |
| [TSK-074](#tsk-074) | SCR-23 Bộ đề đánh giá | Frontend | M1.5 | CMP-16 | FR-EVL-02, FR-EVL-03 | TSK-073 | 1,5 | chưa có bước |
| [TSK-075](#tsk-075) | Bộ gọi HTTP ra ngoài có danh sách đích cho phép (API-06) | Tích hợp | M1.6 | CMP-20 | FR-S1-06 | Không | 1,5 | chưa có bước |
| [TSK-076](#tsk-076) | Giai đoạn 1: phiếu ý tưởng, câu hỏi, nguồn, số liệu, nhận định, điểm mở | Cơ sở dữ liệu | M1.6 | CMP-21 | FR-S1-01, FR-S1-04 | Không | 2 | chưa có bước |
| [TSK-077](#tsk-077) | Giai đoạn 1: quy tắc nguồn và số liệu, BO, BRQ, điểm mở, tách BRD, 10 kiểm tra CHK-S1 | Backend | M1.6 | CMP-21 | FR-S1-01, FR-S1-04 đến 07, FR-S1-09 đến 12, FR-S1-14, FR-S1-16 | TSK-076, TSK-042, TSK-075 | 3,5 | chưa có bước |
| [TSK-078](#tsk-078) | Giai đoạn 1: skill hỏi làm rõ, nghiên cứu thị trường, soạn BRD, business case | Khác | M1.6 | CMP-21 | FR-S1-02, FR-S1-03, FR-S1-08, FR-S1-13, FR-S1-15 | TSK-054, TSK-077 | 3 | chưa có bước |
| [TSK-079](#tsk-079) | Điểm cuối giai đoạn 1 | API | M1.6 | CMP-21 | FR-S1-01 đến 07, FR-S1-11, FR-S1-12, FR-S1-14, FR-S1-16 | TSK-077 | 2 | chưa có bước |
| [TSK-080](#tsk-080) | SCR-25 Phiếu ý tưởng, SCR-26 Hỏi đáp làm rõ | Frontend | M1.6 | CMP-16 | FR-S1-01, FR-S1-02 | TSK-079, TSK-050 | 2 | chưa có bước |
| [TSK-081](#tsk-081) | SCR-27 Báo cáo thị trường và nguồn, SCR-28 Bảng BO và BRQ, SCR-29 Điểm mở và quyết định | Frontend | M1.6 | CMP-16 | FR-S1-03, FR-S1-07, FR-S1-10, FR-S1-12 | TSK-079, TSK-050 | 3,5 | chưa có bước |
| [TSK-082](#tsk-082) | Giai đoạn 2: đánh giá BRD, danh sách chức năng, ví dụ số, từ mơ hồ | Cơ sở dữ liệu | M1.7 | CMP-22 | FR-S2-01, FR-S2-03 | Không | 1,5 | chưa có bước |
| [TSK-083](#tsk-083) | Giai đoạn 2: quy tắc FR, BR, NFR, SCR, API, ERR; tính lại ví dụ số; quét từ mơ hồ; 11 kiểm tra CHK-S2 | Backend | M1.7 | CMP-22 | FR-S2-03 đến 10, FR-S2-13, FR-S2-16 | TSK-082, TSK-042 | 4 | chưa có bước |
| [TSK-084](#tsk-084) | Giai đoạn 2: skill đánh giá BRD, soạn SRS theo mục, viết lại một mục | Khác | M1.7 | CMP-22 | FR-S2-01, FR-S2-02, FR-S2-12, FR-S2-15 | TSK-054, TSK-083 | 3 | chưa có bước |
| [TSK-085](#tsk-085) | Điểm cuối giai đoạn 2 | API | M1.7 | CMP-22 | FR-S2-01 đến 03, FR-S2-06, FR-S2-11 đến 13, FR-S2-16 | TSK-083, TSK-071, TSK-058 | 2 | chưa có bước |
| [TSK-086](#tsk-086) | SCR-31 Đánh giá BRD và hỏi đáp, SCR-32 Phạm vi và danh sách chức năng | Frontend | M1.7 | CMP-16 | FR-S2-01 đến 03, FR-S2-16 | TSK-085, TSK-050 | 2,5 | chưa có bước |
| [TSK-087](#tsk-087) | SCR-33 Bảng FR, BR, NFR; SCR-34 Màn hình và wireframe; SCR-35 Bảng API và mã lỗi; SCR-36 Sơ đồ; SCR-37 Từ mơ hồ và ví dụ số | Frontend | M1.7 | CMP-16 | FR-S2-06, FR-S2-08, FR-S2-09, FR-S2-11 đến 13 | TSK-085, TSK-050 | 4,5 | chưa có bước |
| [TSK-088](#tsk-088) | Kiểm thử giao diện của Pha 1 và kiểm tra khả năng truy cập | Khác | M1.7 | CMP-16 | FR-AIC-06, FR-CHG-05, FR-GAT-05, FR-PUB-01 | TSK-051, TSK-072, TSK-063, TSK-056, TSK-081, TSK-087 | 3 | chưa có bước |
| [TSK-089](#tsk-089) | Đóng Pha 1: dự án mẫu qua cổng 1 và 2, số liệu nền, tiêu chí chấp nhận 3 đến 6 và 8 đến 10 của SRS-00 | Khác | M1.7 | CMP-17 | FR-EVL-02, FR-GAT-13 | TSK-088, TSK-073, TSK-078, TSK-084 | 2,5 | chưa có bước |

## 5. Chi tiết từng TSK

### TSK-034

**Trạng thái thông tin, phiên bản M.n, bảng ghi nhận thay đổi, điểm mở**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-01 Kho tài liệu |
| FR | FR-DOC-07, FR-DOC-09 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-034` |

Bước thực hiện: soạn khi mở đợt.

### TSK-035

**So sánh hai phiên bản theo mục**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-01 Kho tài liệu |
| FR | FR-DOC-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-034 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-035` |

Bước thực hiện: soạn khi mở đợt.

### TSK-036

**Điểm cuối phiên bản, so sánh, điểm mở**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-01 Kho tài liệu |
| FR | FR-DOC-07 đến 09 |
| Mục thiết kế phải hiện thực | Thực thể: `OpenItem`; Điểm cuối: `listVersions`, `compareVersions`, `listOpenItems` |
| Phụ thuộc | TSK-035 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-036` |

Bước thực hiện: soạn khi mở đợt.

### TSK-037

**SCR-08 So sánh phiên bản**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-16 Giao diện web |
| FR | FR-DOC-08 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-08 |
| Phụ thuộc | TSK-036 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-037` |

Bước thực hiện: soạn khi mở đợt.

### TSK-038

**Ma trận truy vết theo tầng, mã lân cận, tìm mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-06, FR-TRC-07 |
| Mục thiết kế phải hiện thực | Thực thể: `CodeNeighbors` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-038` |

Bước thực hiện: soạn khi mở đợt.

### TSK-039

**Điểm cuối ma trận, mã lân cận, tìm mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-06, FR-TRC-07 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getTraceMatrix`, `getCodeNeighbors`, `searchCodes` |
| Phụ thuộc | TSK-038 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-039` |

Bước thực hiện: soạn khi mở đợt.

### TSK-040

**SCR-13 Ma trận truy vết, SCR-14 Tra cứu theo mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.1. Trạng thái tài liệu, phiên bản, ma trận truy vết; CMP-16 Giao diện web |
| FR | FR-TRC-06, FR-TRC-07 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-13, SCR-14 |
| Phụ thuộc | TSK-039 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-040` |

Bước thực hiện: soạn khi mở đợt.

### TSK-041

**Hồ sơ cổng: lần nộp, kết quả CHK, review, hồ sơ ký, bản ghi trả lại**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-10, FR-GAT-11 |
| Mục thiết kế phải hiện thực | Thực thể: `Submission`, `SubmittedDoc`, `CheckResult`, `Review`, `Flag`, `Signoff`, `ReturnRecord`, `GateState`, `StageWorkspace` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-041` |

Bước thực hiện: soạn khi mở đợt.

### TSK-042

**Khung CHK tất định: sổ đăng ký, bước thu thập, chạy CHK**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-041 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-042` |

Bước thực hiện: soạn khi mở đợt.

### TSK-043

**Hàm tính trạng thái tài liệu và cổng, mở giai đoạn, hiệu lực chữ ký**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-DOC-04, FR-GAT-01, FR-GAT-02, FR-GAT-13, FR-GAT-16 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-041, TSK-034 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-043` |

Bước thực hiện: soạn khi mở đợt.

### TSK-044

**11 kiểm tra CHK-COR dùng chung**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-042, TSK-038 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-044` |

Bước thực hiện: soạn khi mở đợt.

### TSK-045

**Nộp vào cổng: chạy CHK, tăng phiên bản, chặn trình ký**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-DOC-07, FR-GAT-04, FR-GAT-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-044, TSK-043 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-045` |

Bước thực hiện: soạn khi mở đợt.

### TSK-046

**Ký duyệt, trả lại, xử lý điểm gắn cờ, hồ sơ ký, lịch sử**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-GAT-08 đến 14 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-045 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-046` |

Bước thực hiện: soạn khi mở đợt.

### TSK-047

**Tỷ lệ qua cổng lần đầu và tổng quan dự án có trạng thái cổng thật**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.2. Cổng và ký duyệt; CMP-11 Báo cáo |
| FR | FR-GAT-17 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-046 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-047` |

Bước thực hiện: soạn khi mở đợt.

### TSK-048

**Điểm cuối nhóm cổng và không gian làm việc của giai đoạn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.2. Cổng và ký duyệt; CMP-04 Bộ máy cổng |
| FR | FR-CHG-06, FR-DOC-04, FR-DOC-07, FR-GAT-01 đến 06, FR-GAT-08 đến 14, FR-GAT-16, FR-GAT-17 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getStageWorkspace`, `listGates`, `submitToGate`, `listSubmissions`, `getSubmission`, `approveSubmission`, `returnSubmission`, `resolveFlag`, `listSignoffs`, `getGateReport` |
| Phụ thuộc | TSK-046, TSK-047 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-048` |

Bước thực hiện: soạn khi mở đợt.

### TSK-049

**Lệnh `sdlc gate` và `sdlc collect` (API-04)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.2. Cổng và ký duyệt; CMP-17 Giao diện dòng lệnh |
| FR | FR-GAT-15 |
| Mục thiết kế phải hiện thực | Tích hợp: API-04 |
| Phụ thuộc | TSK-045 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-049` |

Bước thực hiện: soạn khi mở đợt.

### TSK-050

**SCR-06 Không gian làm việc của giai đoạn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.2. Cổng và ký duyệt; CMP-16 Giao diện web |
| FR | FR-GAT-02, FR-GAT-04 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-06 |
| Phụ thuộc | TSK-048 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-050` |

Bước thực hiện: soạn khi mở đợt.

### TSK-051

**SCR-10 Kết quả CHK, SCR-11 Ký duyệt, SCR-12 Lịch sử hồ sơ ký, SCR-18 Báo cáo cổng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.2. Cổng và ký duyệt; CMP-16 Giao diện web |
| FR | FR-GAT-05, FR-GAT-08, FR-GAT-09, FR-GAT-14, FR-GAT-17 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-10, SCR-11, SCR-12, SCR-18 |
| Phụ thuộc | TSK-048 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-051` |

Bước thực hiện: soạn khi mở đợt.

### TSK-052

**Bản ghi lần chạy tác tử, đơn vị, sự kiện, lượng sử dụng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.3. Tác tử soạn và review; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-07 |
| Mục thiết kế phải hiện thực | Thực thể: `AgentRun`, `RunUnit`, `RunEvent`, `AgentModelConfig` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-052` |

Bước thực hiện: soạn khi mở đợt.

### TSK-053

**Cổng git: cây làm việc phụ của lần chạy**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.3. Tác tử soạn và review; CMP-02 Cổng git |
| FR | FR-AIC-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-053` |

Bước thực hiện: soạn khi mở đợt.

### TSK-054

**Bộ điều phối tác tử: lập phiên, kiểm phạm vi ghi, commit từng đơn vị, dừng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.3. Tác tử soạn và review; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-04 đến 07, FR-AIC-11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-052, TSK-053, TSK-043 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-054` |

Bước thực hiện: soạn khi mở đợt.

### TSK-055

**Điểm cuối tác tử, kênh đẩy sự kiện SSE, chọn mô hình theo tác tử**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.3. Tác tử soạn và review; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-04 đến 07, FR-AIC-10, FR-AIC-11 |
| Mục thiết kế phải hiện thực | Điểm cuối: `startRun`, `listRuns`, `getRun`, `streamRunEvents`, `stopRun`, `saveAgentModels` |
| Phụ thuộc | TSK-054 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-055` |

Bước thực hiện: soạn khi mở đợt.

### TSK-056

**SCR-22 Tiến độ tác tử; chọn mô hình trên SCR-05, SCR-20**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.3. Tác tử soạn và review; CMP-16 Giao diện web |
| FR | FR-AIC-04, FR-AIC-06 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-22 |
| Phụ thuộc | TSK-055 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-056` |

Bước thực hiện: soạn khi mở đợt.

### TSK-057

**Tác tử review của cổng: phiên riêng, điểm gắn cờ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.3. Tác tử soạn và review; CMP-04 Bộ máy cổng |
| FR | FR-GAT-06, FR-GAT-07 |
| Mục thiết kế phải hiện thực | Điểm cuối: `runReview`, `getReview` |
| Phụ thuộc | TSK-054, TSK-045 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-057` |

Bước thực hiện: soạn khi mở đợt.

### TSK-058

**Tự động hóa trình duyệt: vẽ sơ đồ thành hình, `sdlc setup browsers`**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.4. Xuất bản, song ngữ, gói miền; CMP-19 Tự động hóa trình duyệt |
| FR | FR-S2-11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-058` |

Bước thực hiện: soạn khi mở đợt.

### TSK-059

**Trình xuất bản: mô hình trung gian, HTML, trang đầu, nhãn Bản nháp**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-01, FR-PUB-03 đến 05 |
| Mục thiết kế phải hiện thực | Thực thể: `ExportFile` |
| Phụ thuộc | TSK-043 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-059` |

Bước thực hiện: soạn khi mở đợt.

### TSK-060

**Xuất DOCX theo template của gói miền**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-01, FR-PUB-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-059, TSK-058 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-060` |

Bước thực hiện: soạn khi mở đợt.

### TSK-061

**Xuất bảng đặc tả và ma trận truy vết ra XLSX, HTML**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-02, FR-TRC-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-059, TSK-038 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-061` |

Bước thực hiện: soạn khi mở đợt.

### TSK-062

**Điểm cuối xuất bản**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.4. Xuất bản, song ngữ, gói miền; CMP-08 Trình xuất bản |
| FR | FR-PUB-01 đến 04, FR-TRC-08 |
| Mục thiết kế phải hiện thực | Điểm cuối: `createExport`, `listExports`, `downloadExport` |
| Phụ thuộc | TSK-060, TSK-061 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-062` |

Bước thực hiện: soạn khi mở đợt.

### TSK-063

**SCR-09 Xuất bản**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.4. Xuất bản, song ngữ, gói miền; CMP-16 Giao diện web |
| FR | FR-PUB-01, FR-PUB-02 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-09 |
| Phụ thuộc | TSK-062 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-063` |

Bước thực hiện: soạn khi mở đợt.

### TSK-064

**Song ngữ và gói miền: cặp bản gốc, bản dịch, dấu chưa cập nhật, nạp gói miền**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-09 Song ngữ và gói miền |
| FR | FR-PUB-06 đến 08 |
| Mục thiết kế phải hiện thực | Thực thể: `DomainPackInfo`, `GlossaryTerm` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-064` |

Bước thực hiện: soạn khi mở đợt.

### TSK-065

**Tác tử dịch nhận bảng thuật ngữ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.4. Xuất bản, song ngữ, gói miền; CMP-09 Song ngữ và gói miền |
| FR | FR-PUB-10 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-064, TSK-054 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-065` |

Bước thực hiện: soạn khi mở đợt.

### TSK-066

**Điểm cuối ngôn ngữ giao diện, gói miền, trạng thái dịch**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.4. Xuất bản, song ngữ, gói miền; CMP-09 Song ngữ và gói miền |
| FR | FR-PUB-06 đến 10 |
| Mục thiết kế phải hiện thực | Điểm cuối: `setUiLanguage`, `listDomainPacks`, `getGlossary`, `getTranslationStatus`, `translateDocument` |
| Phụ thuộc | TSK-065 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-066` |

Bước thực hiện: soạn khi mở đợt.

### TSK-067

**SCR-21 Gói miền; chuyển ngôn ngữ và dấu chưa cập nhật trên SCR-07; ngôn ngữ giao diện**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.4. Xuất bản, song ngữ, gói miền; CMP-16 Giao diện web |
| FR | FR-PUB-06, FR-PUB-07, FR-PUB-09 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-21 |
| Phụ thuộc | TSK-066 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-067` |

Bước thực hiện: soạn khi mở đợt.

### TSK-068

**Yêu cầu thay đổi: tệp CR, danh sách tác động, quyết định**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-01 |
| Mục thiết kế phải hiện thực | Thực thể: `Cr`, `ImpactLine`, `CrDecision` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-068` |

Bước thực hiện: soạn khi mở đợt.

### TSK-069

**Lập danh sách tác động từ chuỗi truy vết hai chiều**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-01 đến 03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-068, TSK-038 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-069` |

Bước thực hiện: soạn khi mở đợt.

### TSK-070

**Duyệt, từ chối CR; mở lại cổng; ký lại; đóng CR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-04 đến 09 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-069, TSK-046 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-070` |

Bước thực hiện: soạn khi mở đợt.

### TSK-071

**Điểm cuối nhóm thay đổi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-10 Quản lý thay đổi |
| FR | FR-CHG-01 đến 05, FR-CHG-08, FR-CHG-09 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listCrs`, `previewImpact`, `createCr`, `getCr`, `editImpact`, `approveCr`, `rejectCr` |
| Phụ thuộc | TSK-070 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-071` |

Bước thực hiện: soạn khi mở đợt.

### TSK-072

**SCR-15 Danh sách CR, SCR-16 Chi tiết CR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-16 Giao diện web |
| FR | FR-CHG-03, FR-CHG-04, FR-CHG-09 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-15, SCR-16 |
| Phụ thuộc | TSK-071 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-072` |

Bước thực hiện: soạn khi mở đợt.

### TSK-073

**Bộ đề đầy đủ: chấm theo cổng và CR mẫu, lưu và so sánh kết quả**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-12 Bộ đề đánh giá |
| FR | FR-EVL-02, FR-EVL-03 |
| Mục thiết kế phải hiện thực | Điểm cuối: `startEvalRun`, `getEvalRun`; Tích hợp: API-05 |
| Phụ thuộc | TSK-049, TSK-069 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-073` |

Bước thực hiện: soạn khi mở đợt.

### TSK-074

**SCR-23 Bộ đề đánh giá**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.5. Yêu cầu thay đổi và bộ đề đầy đủ; CMP-16 Giao diện web |
| FR | FR-EVL-02, FR-EVL-03 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-23 |
| Phụ thuộc | TSK-073 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-074` |

Bước thực hiện: soạn khi mở đợt.

### TSK-075

**Bộ gọi HTTP ra ngoài có danh sách đích cho phép (API-06)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M1.6. Giai đoạn 1 trên web; CMP-20 Bộ gọi HTTP ra ngoài |
| FR | FR-S1-06 |
| Mục thiết kế phải hiện thực | Tích hợp: API-06 |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-075` |

Bước thực hiện: soạn khi mở đợt.

### TSK-076

**Giai đoạn 1: phiếu ý tưởng, câu hỏi, nguồn, số liệu, nhận định, điểm mở**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-01, FR-S1-04 |
| Mục thiết kế phải hiện thực | Thực thể: `IdeaBrief`, `ClarifyQuestion`, `Source`, `LinkCheck`, `DataPoint`, `Claim` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-076` |

Bước thực hiện: soạn khi mở đợt.

### TSK-077

**Giai đoạn 1: quy tắc nguồn và số liệu, BO, BRQ, điểm mở, tách BRD, 10 kiểm tra CHK-S1**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-01, FR-S1-04 đến 07, FR-S1-09 đến 12, FR-S1-14, FR-S1-16 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-076, TSK-042, TSK-075 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-077` |

Bước thực hiện: soạn khi mở đợt.

### TSK-078

**Giai đoạn 1: skill hỏi làm rõ, nghiên cứu thị trường, soạn BRD, business case**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-02, FR-S1-03, FR-S1-08, FR-S1-13, FR-S1-15 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-054, TSK-077 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-078` |

Bước thực hiện: soạn khi mở đợt.

### TSK-079

**Điểm cuối giai đoạn 1**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.6. Giai đoạn 1 trên web; CMP-21 Gói giai đoạn 1 |
| FR | FR-S1-01 đến 07, FR-S1-11, FR-S1-12, FR-S1-14, FR-S1-16 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getIdeaBrief`, `saveIdeaBrief`, `uploadIdeaAttachment`, `listClarifyQuestions`, `answerClarifyQuestion`, `listSources`, `markSource`, `checkSourceLinks`, `completeMarketReview`, `decideOpenItem`, `splitBrd` |
| Phụ thuộc | TSK-077 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-079` |

Bước thực hiện: soạn khi mở đợt.

### TSK-080

**SCR-25 Phiếu ý tưởng, SCR-26 Hỏi đáp làm rõ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.6. Giai đoạn 1 trên web; CMP-16 Giao diện web |
| FR | FR-S1-01, FR-S1-02 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-25, SCR-26 |
| Phụ thuộc | TSK-079, TSK-050 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-080` |

Bước thực hiện: soạn khi mở đợt.

### TSK-081

**SCR-27 Báo cáo thị trường và nguồn, SCR-28 Bảng BO và BRQ, SCR-29 Điểm mở và quyết định**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.6. Giai đoạn 1 trên web; CMP-16 Giao diện web |
| FR | FR-S1-03, FR-S1-07, FR-S1-10, FR-S1-12 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-27, SCR-28, SCR-29 |
| Phụ thuộc | TSK-079, TSK-050 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-081` |

Bước thực hiện: soạn khi mở đợt.

### TSK-082

**Giai đoạn 2: đánh giá BRD, danh sách chức năng, ví dụ số, từ mơ hồ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-01, FR-S2-03 |
| Mục thiết kế phải hiện thực | Thực thể: `BrdReviewLine`, `FunctionItem`, `FunctionListApproval`, `NumericExample`, `VagueWordHit` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-082` |

Bước thực hiện: soạn khi mở đợt.

### TSK-083

**Giai đoạn 2: quy tắc FR, BR, NFR, SCR, API, ERR; tính lại ví dụ số; quét từ mơ hồ; 11 kiểm tra CHK-S2**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-03 đến 10, FR-S2-13, FR-S2-16 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-082, TSK-042 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-083` |

Bước thực hiện: soạn khi mở đợt.

### TSK-084

**Giai đoạn 2: skill đánh giá BRD, soạn SRS theo mục, viết lại một mục**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-01, FR-S2-02, FR-S2-12, FR-S2-15 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-054, TSK-083 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-084` |

Bước thực hiện: soạn khi mở đợt.

### TSK-085

**Điểm cuối giai đoạn 2**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-01 đến 03, FR-S2-06, FR-S2-11 đến 13, FR-S2-16 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getBrdReview`, `answerBrdReviewLine`, `createCrFromReviewLine`, `listFunctions`, `saveFunctions`, `approveFunctions`, `rewriteSection`, `scanVagueWords`, `recomputeExamples`, `renderDiagram` |
| Phụ thuộc | TSK-083, TSK-071, TSK-058 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-085` |

Bước thực hiện: soạn khi mở đợt.

### TSK-086

**SCR-31 Đánh giá BRD và hỏi đáp, SCR-32 Phạm vi và danh sách chức năng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-16 Giao diện web |
| FR | FR-S2-01 đến 03, FR-S2-16 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-31, SCR-32 |
| Phụ thuộc | TSK-085, TSK-050 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-086` |

Bước thực hiện: soạn khi mở đợt.

### TSK-087

**SCR-33 Bảng FR, BR, NFR; SCR-34 Màn hình và wireframe; SCR-35 Bảng API và mã lỗi; SCR-36 Sơ đồ; SCR-37 Từ mơ hồ và ví dụ số**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-16 Giao diện web |
| FR | FR-S2-06, FR-S2-08, FR-S2-09, FR-S2-11 đến 13 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-33, SCR-34, SCR-35, SCR-36, SCR-37 |
| Phụ thuộc | TSK-085, TSK-050 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-087` |

Bước thực hiện: soạn khi mở đợt.

### TSK-088

**Kiểm thử giao diện của Pha 1 và kiểm tra khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-16 Giao diện web |
| FR | FR-AIC-06, FR-CHG-05, FR-GAT-05, FR-PUB-01 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-051, TSK-072, TSK-063, TSK-056, TSK-081, TSK-087 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-088` |

Bước thực hiện: soạn khi mở đợt.

### TSK-089

**Đóng Pha 1: dự án mẫu qua cổng 1 và 2, số liệu nền, tiêu chí chấp nhận 3 đến 6 và 8 đến 10 của SRS-00**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M1.7. Giai đoạn 2 trên web, đóng Pha 1; CMP-17 Giao diện dòng lệnh |
| FR | FR-EVL-02, FR-GAT-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-088, TSK-073, TSK-078, TSK-084 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-089` |

Bước thực hiện: soạn khi mở đợt.

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 131 mục, được phủ 131 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại |
|---|---|---|---|---|
| Thực thể | 41 | 32 | 9 | 0 |
| Điểm cuối | 62 | 62 | 0 | 0 |
| Màn hình | 26 | 26 | 0 | 0 |
| Tích hợp | 2 | 2 | 0 | 0 |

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
| 1 | 29/11/2026 | Lập lần đầu | (chờ chủ sản phẩm ký) | TSK-034 đến TSK-089 |
