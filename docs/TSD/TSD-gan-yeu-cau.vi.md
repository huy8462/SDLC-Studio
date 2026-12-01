---
sdlc: 1
id: TSD-GAN-YEU-CAU
type: TSD
stage: 3
title: TSD. Bảng gán yêu cầu vào thành phần
language: vi
version: "0.4"
---
# TSD. Bảng gán yêu cầu vào thành phần

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | TSD-GAN-YEU-CAU |
| Phiên bản | 0.4 |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026. Bản 0.2 sinh lại theo yêu cầu thay đổi số 3, chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026. Bản 0.3 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [TSD SDLC Studio](TSD-SDLC-Studio.vi.md) bản 0.2 |
| SRS nguồn | SRS-00 đến SRS-08 (đã ký 28/11/2026) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Sinh bảng gán lần đầu | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 1, 3, 4 | Sinh lại sau khi SRS-05 bản 0.2 thêm FR-S5-18 đến FR-S5-23; các FR này được gán vào CMP-25, riêng FR-S5-20 và FR-S5-22 thêm CMP-03, FR-S5-22 thêm CMP-10 | Yêu cầu thay đổi số 3 | 0.2 |
| 0.2 | 29/11/2026 | Mục 3 | Sinh lại: câu phát biểu của một số FR có thêm mã BR, API dẫn tới | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.3 |
| 0.3 | 01/12/2026 | Mục 3 | Sinh lại bằng gói giai đoạn 3 từ `docs/TSD/_data/assignment-rules.yaml`: dòng FR-CHG-01 theo cột Pha mới của SRS-00 | Yêu cầu thay đổi số 14: kết quả TSK-111 | 0.4 |

## 1. Mục đích và cách sinh

Tài liệu thực hiện FR-S3-06: gán mỗi FR vào ít nhất một CMP, và là đầu vào của CHK-S3-01, CHK-S3-02. Bảng do tập lệnh `tools/tsd-ddd/gen.py` sinh từ cột mã của các bảng FR ở mục 4 của SRS-00 đến SRS-08 và bộ quy tắc gán ở mục 2. Sửa FR ở SRS hoặc sửa quy tắc gán thì chạy lại tập lệnh; không sửa tay mục 3 và mục 4.

Bảng gán NFR kèm cách đáp ứng nằm ở mục 8.2 của TSD.

Kết quả: 219 trên 219 FR được gán vào ít nhất một CMP. 20 trên 20 NFR được gán. Số CMP chưa có FR hoặc NFR: 0 trên 28. Phân bố theo pha đầu tiên của FR: Pha 0: 26 FR; Pha 1: 81 FR; Pha 2: 35 FR; Pha 3: 38 FR; Pha 4: 39 FR.

Theo BR-S3-24, cổng 3 chỉ tính FR và NFR có pha nhỏ hơn hoặc bằng pha hiện tại của dự án. Bảng này gán trước toàn bộ FR của Pha 0 đến Pha 4 để kiến trúc không đổi khi chuyển pha.

## 2. Quy tắc gán

1. Mỗi nhóm FR có một thành phần chính theo bảng ở mục 8.1 của TSD. "CMP chính" là thành phần chứa quy tắc nghiệp vụ của FR.
2. "CMP cùng tham gia" là thành phần hạ tầng hoặc thành phần lõi mà FR gọi tới để hoàn thành, ghi theo từng FR.
3. CMP-15 (máy chủ web) và CMP-16 (giao diện web) phục vụ mọi FR có màn hình; hai thành phần này chỉ được ghi ở FR mà phần chính nằm ở giao diện hoặc ở kênh đẩy sự kiện.
4. FR thuộc gói giai đoạn được gán vào gói giai đoạn đó; các chức năng dùng chung mà gói giai đoạn gọi (chạy tác tử, nộp vào cổng, tạo CR) đã được gán qua FR của lõi nên không lặp lại.

## 3. Gán FR vào CMP

### SRS-00

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-PRJ-01 | 0 | CMP-05 |  | Hệ thống cho Quản trị dự án tạo dự án với các trường: mã, tên, mô tả, mức rủi ro, gói miền, ngôn ngữ gốc, ... |
| FR-PRJ-02 | 0 | CMP-05 |  | Khi tạo dự án, hệ thống kiểm tra đường dẫn repo: tồn tại, là repo git, có quyền ghi, và không thuộc dự án ... |
| FR-PRJ-03 | 0 | CMP-05 | CMP-02 | Khi tạo dự án, hệ thống tạo cấu trúc thư mục cố định ở mục 6.2 trong repo và commit |
| FR-PRJ-04 | 0 | CMP-05 |  | Hệ thống hiển thị danh sách dự án mà người dùng có quyền, mỗi dòng gồm mã, tên, giai đoạn đang làm, trạng ... |
| FR-PRJ-05 | 0 | CMP-05 | CMP-11 | Màn hình tổng quan dự án hiển thị 8 giai đoạn, trạng thái cổng của từng giai đoạn, tỷ lệ truy vết của từng ... |
| FR-PRJ-06 | 0 | CMP-05 |  | Quản trị dự án gán cho từng người, theo từng dự án, một hoặc nhiều quyền hệ thống và một hoặc nhiều vai trò ký |
| FR-PRJ-07 | 0 | CMP-05 |  | Hệ thống chỉ cho phép một thao tác khi người dùng có quyền tương ứng trong ma trận quyền ở mục 4.9; thao ... |
| FR-PRJ-08 | 0 | CMP-05 | CMP-13 | Ở Pha 0, hệ thống chạy với một người dùng cục bộ được tạo ở lần chạy đầu trên SCR-01; người dùng này có đủ ... |
| FR-PRJ-09 | 0 | CMP-05 |  | Quản trị dự án sửa tên, mô tả và các tham số ở mục 11.2 của SRS tổng quan. Mã dự án, đường dẫn repo và gói ... |
| FR-PRJ-10 | 4 | CMP-05 |  | Quản trị dự án chọn mức rủi ro Thấp, Trung bình hoặc Cao. Mức rủi ro quyết định cổng nào bắt buộc và mỗi ... |
| FR-DOC-01 | 0 | CMP-01 |  | Hệ thống lưu mỗi tài liệu thành tệp nguồn có cấu trúc trong repo của dự án, đúng thư mục của giai đoạn ... |
| FR-DOC-02 | 0 | CMP-01 | CMP-16 | Hệ thống hiển thị tài liệu trên web theo mục, kèm mục lục, mã định danh của từng mục, sơ đồ, số phiên bản, ... |
| FR-DOC-03 | 0 | CMP-01 | CMP-02 | Người soạn sửa từng mục trên web. Mỗi lần lưu, hệ thống tạo đúng một commit ghi người sửa và thời điểm. ... |
| FR-DOC-04 | 1 | CMP-01 | CMP-04 | Hệ thống quản lý trạng thái tài liệu và chỉ cho phép các chuyển trạng thái ở mục 2.3 |
| FR-DOC-05 | 0 | CMP-01 |  | Khi người soạn hoặc tác tử thêm một mục cần mã, hệ thống cấp mã kế tiếp theo định dạng của loại mã và ... |
| FR-DOC-06 | 0 | CMP-01 |  | Khi người soạn bỏ một mục có mã, hệ thống giữ mục với ghi chú "Không áp dụng" và bắt buộc nhập lý do ... |
| FR-DOC-07 | 1 | CMP-01 | CMP-04 | Mỗi tài liệu có số phiên bản dạng M.n và bảng ghi nhận thay đổi 6 cột. Khi tài liệu được nộp vào cổng, hệ ... |
| FR-DOC-08 | 1 | CMP-01 | CMP-02 | Hệ thống hiển thị khác biệt giữa hai phiên bản của một tài liệu theo từng mục: mục thêm, mục bỏ, mục sửa ... |
| FR-DOC-09 | 1 | CMP-01 |  | Hệ thống nhận biết ba trạng thái thông tin trong nội dung: đã xác nhận, "(đề xuất)", "(chờ xác nhận, Open ... |
| FR-TRC-01 | 0 | CMP-03 |  | Bộ kiểm tra truy vết đọc mọi tệp nguồn trong repo và lập chỉ mục: mỗi mã được khai báo ở đâu, mỗi mã được ... |
| FR-TRC-02 | 0 | CMP-03 |  | Bộ kiểm tra báo 4 loại vi phạm: mã sai định dạng, mã trùng, tham chiếu tới mã không tồn tại, mã mồ côi; và ... |
| FR-TRC-03 | 0 | CMP-03 |  | Mỗi vi phạm gồm: loại vi phạm, mã, tài liệu, vị trí (mục và dòng trong tệp nguồn) |
| FR-TRC-04 | 0 | CMP-03 | CMP-17 | Bộ kiểm tra chạy được từ web và từ dòng lệnh (API-03) và cho cùng danh sách vi phạm trên cùng một commit |
| FR-TRC-05 | 0 | CMP-03 |  | Hệ thống chạy bộ kiểm tra sau mỗi lần lưu tài liệu trên web và hiển thị số vi phạm theo loại trên SCR-07 |
| FR-TRC-06 | 1 | CMP-03 | CMP-16 | Màn hình ma trận truy vết hiển thị các tầng BO, BRQ, FR và NFR, BR, SCR, API, TC, DEF, REL, UG; lọc theo ... |
| FR-TRC-07 | 1 | CMP-03 |  | Từ một mã bất kỳ, hệ thống hiển thị mọi mã nối với nó ở tầng trên và tầng dưới, kèm tài liệu và mục chứa ... |
| FR-TRC-08 | 1 | CMP-03 | CMP-08 | Hệ thống xuất ma trận truy vết đang hiển thị ra XLSX và HTML |
| FR-GAT-01 | 1 | CMP-04 |  | Hệ thống quản lý trạng thái của 8 cổng và chỉ cho phép các chuyển trạng thái ở mục 2.3 |
| FR-GAT-02 | 1 | CMP-04 |  | Hệ thống mở một giai đoạn khi điều kiện của BR-COR-01 và BR-COR-25 thỏa; giai đoạn chưa mở không chạy được ... |
| FR-GAT-03 | 1 | CMP-04 |  | Mỗi CHK có mã, mô tả, loại (Chặn, Gắn cờ, Thống kê) và kết quả. CHK loại Chặn chỉ dùng kiểm tra tất định, ... |
| FR-GAT-04 | 1 | CMP-04 |  | Khi người soạn nộp vào cổng, hệ thống chạy mọi CHK dùng chung, CHK của giai đoạn và CHK bổ sung của gói ... |
| FR-GAT-05 | 1 | CMP-04 |  | Khi có CHK Chặn không đạt, hệ thống hiển thị từng vi phạm kèm vị trí và không cho trình ký. Hệ thống không ... |
| FR-GAT-06 | 1 | CMP-04 | CMP-06 | Khi không có CHK Chặn không đạt, hệ thống chạy tác tử review trong một phiên riêng. Phiên này chỉ nhận tài ... |
| FR-GAT-07 | 1 | CMP-04 | CMP-06 | Kết quả review là danh sách điểm gắn cờ, mỗi điểm gồm vị trí, nội dung và mã CHK loại Gắn cờ liên quan. ... |
| FR-GAT-08 | 1 | CMP-04 |  | Người ký duyệt hoặc trả lại trên web. Trả lại bắt buộc có lý do |
| FR-GAT-09 | 1 | CMP-04 |  | Trước khi duyệt, người ký chọn một cách xử lý cho từng điểm gắn cờ: Đã sửa, Chấp nhận, Không áp dụng ... |
| FR-GAT-10 | 1 | CMP-04 |  | Mỗi lần duyệt, hệ thống ghi một hồ sơ ký gồm: người ký, vai trò ký, thời điểm, mã commit của tài liệu, ... |
| FR-GAT-11 | 1 | CMP-04 |  | Hệ thống lưu hồ sơ ký thành tệp trong repo. Hệ thống không có chức năng sửa hoặc xóa hồ sơ ký; ký lại tạo ... |
| FR-GAT-12 | 1 | CMP-04 |  | Khi người ký trùng với người đã tạo commit nội dung gần nhất của tài liệu, hệ thống ghi "người soạn và ... |
| FR-GAT-13 | 1 | CMP-04 |  | Khi mọi vai trò ký mà cổng yêu cầu đã có hồ sơ ký trên cùng một lần nộp, hệ thống chuyển tài liệu và cổng ... |
| FR-GAT-14 | 1 | CMP-04 |  | Hệ thống hiển thị lịch sử hồ sơ ký của từng cổng và truy xuất được theo mã dự án, mã cổng, phiên bản tài liệu |
| FR-GAT-15 | 1 | CMP-04 | CMP-17 | Lệnh chạy cổng (API-04) chạy mọi CHK loại Chặn và Thống kê của một cổng trên commit hiện tại, không chạy ... |
| FR-GAT-16 | 1 | CMP-04 | CMP-02 | Khi mã commit gần nhất chạm tới tệp nguồn của một tài liệu khác mã commit ghi trong lần nộp hoặc hồ sơ ký ... |
| FR-GAT-17 | 1 | CMP-04 | CMP-11 | Hệ thống tính tỷ lệ qua cổng ngay lần nộp đầu theo BR-COR-23 cho từng cổng và cho cả dự án, hiển thị trên ... |
| FR-PUB-01 | 1 | CMP-08 |  | Hệ thống xuất một tài liệu ra DOCX và HTML theo template của gói miền, từ tệp nguồn tại một commit xác định |
| FR-PUB-02 | 1 | CMP-08 |  | Hệ thống xuất bảng đặc tả (bảng FR, BR, API, test case) và ma trận ra XLSX |
| FR-PUB-03 | 1 | CMP-08 |  | Mỗi bản xuất ghi số phiên bản, trạng thái tài liệu, ngôn ngữ và mã commit nguồn ở trang đầu hoặc trang ... |
| FR-PUB-04 | 1 | CMP-08 |  | Bản xuất của tài liệu chưa ở Đã ký mang nhãn "Bản nháp" trên mọi trang (DOCX), mọi trang tính (XLSX) và ... |
| FR-PUB-05 | 1 | CMP-08 |  | Hệ thống không có chức năng nhập bản xuất đã sửa tay vào nguồn; mỗi lần xuất sinh lại toàn bộ tệp từ nguồn |
| FR-PUB-06 | 1 | CMP-09 | CMP-06 | Mỗi tài liệu có bản tiếng Việt và bản tiếng Anh. Người soạn chọn một bản làm bản gốc; hệ thống chạy tác tử ... |
| FR-PUB-07 | 1 | CMP-09 |  | Khi một mục của bản gốc thay đổi, hệ thống đánh dấu mục tương ứng của bản dịch là "chưa cập nhật" cho tới ... |
| FR-PUB-08 | 1 | CMP-09 |  | Gói miền cung cấp: template của từng loại tài liệu, bảng thuật ngữ có cặp Việt, Anh, danh mục từ mơ hồ, ... |
| FR-PUB-09 | 1 | CMP-16 | CMP-13 | Giao diện web hiển thị bằng tiếng Việt hoặc tiếng Anh theo lựa chọn của từng người dùng; lựa chọn được giữ ... |
| FR-PUB-10 | 1 | CMP-09 | CMP-06 | Tác tử dịch nhận bảng thuật ngữ của gói miền làm đầu vào bắt buộc; mã định danh, số liệu và tên riêng giữ ... |
| FR-CHG-01 | 1 | CMP-10 |  | Người soạn tạo CR với tiêu đề, mô tả và ít nhất một mã bị thay đổi. Hệ thống cấp mã CR-nn; pha 1 cho BRD, ... |
| FR-CHG-02 | 1 | CMP-10 | CMP-03 | Hệ thống duyệt chuỗi truy vết theo hai chiều từ từng mã bị thay đổi và lập danh sách tác động gồm tài ... |
| FR-CHG-03 | 1 | CMP-10 |  | Hệ thống hiển thị danh sách tác động theo giai đoạn. Người dùng thêm hoặc bớt dòng; mỗi dòng thêm, bớt bắt ... |
| FR-CHG-04 | 1 | CMP-10 |  | Người ký của tài liệu chứa mã bị thay đổi duyệt hoặc từ chối CR; từ chối bắt buộc có lý do |
| FR-CHG-05 | 1 | CMP-10 | CMP-04 | Khi CR được duyệt, hệ thống chuyển mọi tài liệu Đã ký trong danh sách tác động sang Cần cập nhật và mọi ... |
| FR-CHG-06 | 1 | CMP-10 | CMP-04 | Khi một cổng ở Mở lại, hệ thống từ chối lần nộp vào mọi cổng phía sau nó với ERR-GAT-06; nội dung đang ... |
| FR-CHG-07 | 1 | CMP-10 | CMP-01 | Khi một tài liệu trong danh sách tác động được ký lại, hệ thống ghi mã CR vào dòng mới của bảng ghi nhận ... |
| FR-CHG-08 | 1 | CMP-10 |  | Hệ thống chuyển CR sang Đã đóng khi mọi cổng bị mở lại bởi CR đó đã về Đã ký |
| FR-CHG-09 | 1 | CMP-10 |  | Hệ thống hiển thị danh sách CR, lọc theo trạng thái: Mới, Đã duyệt, Đang thực hiện, Đã đóng, Từ chối |
| FR-AIC-01 | 0 | CMP-07 | CMP-13 | Quản trị dự án cấu hình kết nối Claude theo một trong hai cách: tài khoản thuê bao hoặc khóa API. Với cả ... |
| FR-AIC-02 | 0 | CMP-07 |  | Hệ thống kiểm tra kết nối khi lưu cấu hình và khi người dùng bấm "Kiểm tra", và báo kết quả: thành công, ... |
| FR-AIC-03 | 0 | CMP-13 |  | Hệ thống lưu khóa API ở ngoài repo; sau khi nhập, màn hình chỉ hiển thị 4 ký tự cuối. Với cách thuê bao, ... |
| FR-AIC-04 | 1 | CMP-07 | CMP-05 | Quản trị dự án chọn mô hình Claude cho tác tử soạn và tác tử review của từng giai đoạn, từ danh sách mô ... |
| FR-AIC-05 | 1 | CMP-06 |  | Hệ thống chạy tác tử của một giai đoạn với đầu vào là skill của gói giai đoạn và các tài liệu Đã ký mà ... |
| FR-AIC-06 | 1 | CMP-06 | CMP-15 | Hệ thống hiển thị tiến độ của tác tử đang chạy: bước hiện tại, tệp đã ghi, thời gian đã chạy. Người soạn ... |
| FR-AIC-07 | 1 | CMP-06 |  | Hệ thống ghi cho mỗi lần chạy tác tử: giai đoạn, loại tác tử, mô hình, thời điểm bắt đầu và kết thúc, ... |
| FR-AIC-08 | 3 | CMP-11 |  | Với kết nối API, hệ thống quy lượng sử dụng ra chi phí theo bảng giá do người dùng cấu hình (BR-COR-22). ... |
| FR-AIC-09 | 3 | CMP-11 |  | Báo cáo dự án tổng hợp thời gian chạy tác tử, lượng sử dụng và chi phí theo giai đoạn và theo loại tác tử |
| FR-AIC-10 | 0 | CMP-07 | CMP-14 | Hệ thống chỉ gọi mô hình có trong danh sách mô hình đã cấu hình, và ghi một dòng nhật ký cho mỗi lần gọi ... |
| FR-AIC-11 | 1 | CMP-06 |  | Nội dung skill không chứa tên mô hình và cách kết nối; hai giá trị này được truyền vào khi chạy |
| FR-EVL-01 | 0 | CMP-12 |  | Bộ đề đánh giá gồm các dự án mẫu; mỗi dự án mẫu có đầu vào, đáp án và danh sách lỗi cài sẵn (mã mồ côi, mã ... |
| FR-EVL-02 | 1 (Pha 0: phần lỗi truy vết) | CMP-12 | CMP-17 | Lệnh chạy bộ đề (API-05) chạy mọi dự án mẫu và báo theo từng giai đoạn: tỷ lệ lỗi cài sẵn được phát hiện ... |
| FR-EVL-03 | 1 | CMP-12 |  | Hệ thống lưu kết quả mỗi lần chạy bộ đề kèm phiên bản skill và mô hình, và hiển thị so sánh giữa các lần ... |
| FR-EVL-04 | 0 | CMP-12 |  | Bộ đề chỉ chứa dữ liệu mẫu (NFR-02) |

### SRS-01

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S1-01 | 1 | CMP-21 |  | Hệ thống cho người dùng nhập phiếu ý tưởng với 4 trường bắt buộc: vấn đề, người dùng dự kiến, kết quả mong ... |
| FR-S1-02 | 1 | CMP-21 |  | Hệ thống chạy tác tử để nêu câu hỏi làm rõ từ phiếu ý tưởng. Người dùng trả lời từng câu hoặc đánh dấu ... |
| FR-S1-03 | 1 | CMP-21 |  | Báo cáo thị trường gồm 7 mục: phạm vi khảo sát, phương pháp, nhóm đối thủ, bảng so sánh, khoảng trống, ... |
| FR-S1-04 | 1 | CMP-21 |  | Mỗi số liệu trong báo cáo và trong BRD được ghi cùng: giá trị, nguồn (đường dẫn hoặc tên tài liệu), ngày ... |
| FR-S1-05 | 1 | CMP-21 |  | Báo cáo đánh dấu mỗi đoạn nội dung là một trong ba loại: số liệu từ nguồn, nhận định của tác tử suy từ ... |
| FR-S1-06 | 1 | CMP-21 | CMP-20 | Khi nộp vào cổng 1, hệ thống kiểm tra từng đường dẫn nguồn qua API-06 và lưu kết quả gồm thời điểm kiểm ... |
| FR-S1-07 | 1 | CMP-21 |  | Người dùng đánh dấu một nguồn là "không dùng". Hệ thống đánh dấu mọi số liệu và nhận định dựa trên nguồn ... |
| FR-S1-08 | 1 | CMP-21 |  | Hệ thống soạn BRD theo template của gói miền với 14 mục: tóm tắt điều hành, bối cảnh và vấn đề, tầm nhìn ... |
| FR-S1-09 | 1 | CMP-21 |  | Mỗi BO trong BRD có chỉ số đo, và có ngưỡng bằng số hoặc ghi cách và thời điểm đặt ngưỡng (BR-S1-02) |
| FR-S1-10 | 1 | CMP-21 |  | Mỗi BRQ trong BRD ghi ít nhất một mã BO, một mức ưu tiên (Bắt buộc, Nên có, Tùy chọn) và một pha |
| FR-S1-11 | 1 | CMP-21 |  | Mỗi nội dung trong BRD mang một trong ba trạng thái: đã xác nhận, "(đề xuất)", "(chờ xác nhận, Open item ... |
| FR-S1-12 | 1 | CMP-21 |  | Màn hình điểm mở liệt kê từng điểm với phương án, khuyến nghị và mức chặn. Khi người dùng chọn phương án, ... |
| FR-S1-13 | 1 | CMP-21 |  | Hệ thống soạn business case gồm chi phí dự kiến, lợi ích dự kiến, giả định tính toán. Mỗi con số ghi nguồn ... |
| FR-S1-14 | 1 | CMP-21 |  | Hệ thống cho tách BRD thành một BRD tổng quan và nhiều BRD chi tiết. Mỗi BRQ chi tiết ghi mã BRQ cha ở BRD ... |
| FR-S1-15 | 1 | CMP-21 | CMP-07 | Hệ thống chạy tác tử nghiên cứu có công cụ tìm kiếm và đọc trang web công khai qua kết nối Claude; tác tử ... |
| FR-S1-16 | 1 | CMP-21 |  | Hệ thống tính tuổi của từng số liệu theo BR-S1-21 và gắn cờ số liệu quá tuổi cho người ký (BR-S1-05) |

### SRS-02

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S2-01 | 1 | CMP-22 |  | Trước khi soạn SRS, hệ thống lập báo cáo đánh giá BRD gồm: danh sách BRQ thiếu thông tin để viết FR, danh ... |
| FR-S2-02 | 1 | CMP-22 |  | Từ một câu hỏi chỉ ra lỗi của BRD, người dùng bấm một nút để mở biểu mẫu CR đã điền sẵn mã BRQ liên quan ... |
| FR-S2-03 | 1 | CMP-22 |  | SRS có bảng phạm vi theo pha và bảng danh sách chức năng. Mỗi FR ghi một pha có trong bảng phạm vi; mỗi UC ... |
| FR-S2-04 | 1 | CMP-22 |  | Mỗi FR có: mã, phát biểu một ý với chủ thể và động từ, ít nhất một BRQ nguồn, pha, ưu tiên (BR-S2-01) |
| FR-S2-05 | 1 | CMP-22 |  | Mỗi BR có: phạm vi áp dụng, điều kiện KHI, hành vi THÌ, và NGOẠI LỆ nếu có. BR có công thức thì có ít nhất ... |
| FR-S2-06 | 1 | CMP-22 |  | Hệ thống tính lại từng ví dụ số bằng bộ tính tất định, không gọi mô hình AI, và so kết quả với kết quả ghi ... |
| FR-S2-07 | 1 | CMP-22 |  | Mỗi NFR có chỉ tiêu bằng số kèm đơn vị và cách kiểm chứng. Con số chưa chốt ghi "(đề xuất)" hoặc "(chờ xác ... |
| FR-S2-08 | 1 | CMP-22 |  | Mỗi SCR có: mục đích, FR liên quan, wireframe mức bố cục vùng, bảng trường (tên, kiểu, bắt buộc, quy tắc ... |
| FR-S2-09 | 1 | CMP-22 | CMP-08 | Mỗi API có: mục đích, FR liên quan, bảng đầu vào, bảng đầu ra, mã lỗi, quy định gọi lặp, thời gian chờ và ... |
| FR-S2-10 | 1 | CMP-22 |  | Mỗi mã lỗi ERR có: điều kiện phát sinh, thông báo cho người dùng, phản ứng của hệ thống, hành động khuyến nghị |
| FR-S2-11 | 1 | CMP-22 | CMP-08, CMP-19 | Hệ thống vẽ sơ đồ quy trình, tuần tự, trạng thái và use case từ mô tả dạng văn bản trong SRS, hiển thị ... |
| FR-S2-12 | 1 | CMP-22 | CMP-06 | Người dùng yêu cầu tác tử viết lại một mục bằng lời. Hệ thống chỉ nhận thay đổi ở mục đó và ở các mục tham ... |
| FR-S2-13 | 1 | CMP-22 |  | Hệ thống quét từ mơ hồ theo danh mục của gói miền trong phần phát biểu FR, BR, NFR, và chỉ ra từng vị trí ... |
| FR-S2-14 | 0 | CMP-22 |  | Gói giai đoạn 2 dùng lại bộ skill SRS sẵn có, sau khi thay template ngân hàng nội bộ bằng template tự xây ... |
| FR-S2-15 | 1 | CMP-22 | CMP-06 | Hệ thống soạn SRS lần lượt theo từng mục, commit sau mỗi mục, và soạn tiếp được từ mục chưa có sau khi bị dừng |
| FR-S2-16 | 1 | CMP-22 |  | Hệ thống chỉ chạy tác tử soạn mục chi tiết sau khi người dùng duyệt danh sách chức năng |

### SRS-03

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S3-01 | 2 | CMP-23 |  | Người dùng nhập ràng buộc kỹ thuật thành danh sách có cấu trúc, mỗi dòng thuộc một trong ba loại: bắt buộc ... |
| FR-S3-02 | 2 | CMP-23 |  | Hệ thống nêu tối thiểu 2 và tối đa 3 phương án kiến trúc, kèm bảng so sánh mức đáp ứng từng NFR của SRS ... |
| FR-S3-03 | 2 | CMP-23 |  | Mỗi quyết định kiến trúc được ghi thành một ADR có: mã, trạng thái (Đề xuất, Đã chọn, Bị thay thế), bối ... |
| FR-S3-04 | 2 | CMP-23 |  | TSD có sơ đồ kiến trúc ở 3 mức: ngữ cảnh hệ thống, khối triển khai, thành phần. Mỗi thành phần có mã CMP, ... |
| FR-S3-05 | 2 | CMP-23 |  | Mỗi công nghệ được chọn ghi: tên, phiên bản, giấy phép, lý do chọn, mã ADR liên quan (BR-S3-04) |
| FR-S3-06 | 2 | CMP-23 |  | Hệ thống lập bảng gán mỗi FR và mỗi NFR của pha hiện tại vào ít nhất một CMP, và hiển thị số FR, NFR chưa ... |
| FR-S3-07 | 2 | CMP-23 |  | DDD có mô hình dữ liệu gồm thực thể, thuộc tính, kiểu, ràng buộc, quan hệ, và sơ đồ quan hệ thực thể |
| FR-S3-08 | 2 | CMP-23 |  | DDD có đặc tả API chi tiết ở định dạng máy đọc được. Mỗi API của SRS ứng với ít nhất một điểm cuối trong ... |
| FR-S3-09 | 2 | CMP-23 |  | Hệ thống đối chiếu đặc tả API chi tiết với đặc tả API của SRS về tên trường, kiểu, tính bắt buộc và mã lỗi ... |
| FR-S3-10 | 2 | CMP-23 |  | DDD có một sơ đồ tuần tự cho mỗi UC và một sơ đồ trạng thái cho mỗi đối tượng có trạng thái nêu trong SRS; ... |
| FR-S3-11 | 2 | CMP-23 |  | Mô hình mối đe dọa liệt kê tài sản, ranh giới tin cậy, mối đe dọa và biện pháp. Mỗi biện pháp ghi mã của ... |
| FR-S3-12 | 2 | CMP-23 | CMP-06 | Với hệ thống đang chạy, tác tử đọc mã nguồn hiện có trong repo và ghi mục "kiến trúc hiện trạng" vào TSD ... |
| FR-S3-13 | 2 | CMP-23 |  | Từ màn hình của giai đoạn 3, người dùng mở biểu mẫu CR trên SRS đã điền sẵn mã FR, NFR hoặc API liên quan |
| FR-S3-14 | 2 | CMP-23 | CMP-06 | Hệ thống soạn DDD lần lượt theo từng CMP, commit sau mỗi CMP, và soạn tiếp được từ CMP chưa có sau khi bị dừng |

### SRS-04

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S4-01 | 2 | CMP-24 |  | Bộ quy chuẩn giao diện định nghĩa màu, kiểu chữ, khoảng cách và danh sách thành phần dùng lại; mỗi giá trị ... |
| FR-S4-02 | 2 | CMP-24 |  | Hệ thống lập một sơ đồ luồng màn hình cho mỗi UC; mỗi nút là một SCR, mỗi cạnh là một thao tác chuyển màn hình |
| FR-S4-03 | 2 | CMP-24 |  | Mỗi SCR có thiết kế cho các trạng thái: mặc định, đang tải, rỗng, lỗi, và một trạng thái cho mỗi mức phân ... |
| FR-S4-04 | 2 | CMP-24 |  | Hệ thống so tập trường trên thiết kế của từng SCR với bảng trường của SRS theo tên trường và báo trường ... |
| FR-S4-05 | 2 | CMP-24 | CMP-15 | Prototype chạy trên trình duyệt, mở được từ nền tảng web của SDLC Studio, bấm chuyển màn hình theo sơ đồ ... |
| FR-S4-06 | 2 | CMP-24 |  | Mỗi màn hình trong prototype mang mã SCR; trình xem prototype hiển thị mã đó cùng liên kết tới đặc tả SCR ... |
| FR-S4-07 | 2 | CMP-24 | CMP-19 | Hệ thống chụp ảnh từng màn hình của prototype ở từng trạng thái và từng kích thước do dự án cấu hình, và ... |
| FR-S4-08 | 2 | CMP-24 | CMP-19 | Hệ thống chạy kiểm tra khả năng truy cập tự động trên từng màn hình và báo từng vi phạm gồm quy tắc, mức, ... |
| FR-S4-09 | 2 | CMP-24 |  | Người dùng ghi nhận xét trên từng màn hình của prototype. Mỗi nhận xét có trạng thái: Mới, Đã sửa, Chuyển ... |
| FR-S4-10 | 2 | CMP-24 | CMP-06 | Người dùng yêu cầu tác tử sửa một màn hình bằng lời. Hệ thống chỉ nhận thay đổi ở màn hình đó và loại mọi ... |
| FR-S4-11 | 2 | CMP-24 |  | Hệ thống nhập thiết kế từ công cụ thiết kế bên ngoài hoặc xuất sang công cụ đó (không làm ở Pha 2, chủ sản ... |
| FR-S4-12 | 2 | CMP-24 |  | Hệ thống chỉ chạy tác tử thiết kế màn hình sau khi Trưởng thiết kế duyệt bộ quy chuẩn; sửa bộ quy chuẩn ... |
| FR-S4-13 | 2 | CMP-24 |  | Hệ thống lưu prototype ở thư mục riêng trong `docs/UIUX`, tách khỏi thư mục mã nguồn của sản phẩm |

### SRS-05

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S5-01 | 3 | CMP-25 |  | Hệ thống tách DDD thành danh sách TSK cho các FR của đợt. Mỗi TSK có: mã, mô tả, CMP, FR liên quan, TSK ... |
| FR-S5-02 | 3 | CMP-25 |  | Trước khi duyệt kế hoạch, người dùng sửa, gộp, tách và sắp lại TSK trên web; mã của TSK bị gộp hoặc bị bỏ ... |
| FR-S5-03 | 3 | CMP-25 |  | Với mỗi TSK, hệ thống lập gói ngữ cảnh gồm các mục của SRS, DDD và thiết kế giao diện mà TSK tham chiếu, ... |
| FR-S5-04 | 3 | CMP-25 | CMP-06, CMP-07 | Hệ thống giao TSK cho tác tử code chạy trên Claude qua API-08, hiển thị tiến độ, và cho người dùng dừng tác tử |
| FR-S5-05 | 3 | CMP-25 | CMP-02 | Mỗi TSK làm trên một nhánh riêng tạo từ nhánh chính. Thay đổi của TSK chỉ được gộp vào nhánh chính khi lập ... |
| FR-S5-06 | 3 | CMP-25 | CMP-02 | Mỗi commit của TSK và commit gộp nhánh ghi mã TSK và ít nhất một mã FR hoặc DEF trong thông điệp commit; ... |
| FR-S5-07 | 3 | CMP-25 |  | Tác tử code viết ít nhất một unit test cho mỗi BR mà TSK thực hiện; tên hoặc chú thích của test ghi mã BR ... |
| FR-S5-08 | 3 | CMP-25 | CMP-18 | Hệ thống chạy kiểm tra hợp đồng API: đối chiếu API thực tế của mã nguồn với đặc tả API trong DDD về điểm ... |
| FR-S5-09 | 3 | CMP-25 | CMP-18 | Hệ thống đối chiếu cấu trúc dữ liệu do migration tạo ra với mô hình dữ liệu trong DDD về thực thể, thuộc ... |
| FR-S5-10 | 3 | CMP-25 | CMP-18 | Hệ thống chạy quét mã tĩnh về bảo mật, quét thông tin bí mật và quét lỗ hổng của thư viện phụ thuộc bằng ... |
| FR-S5-11 | 3 | CMP-25 |  | Màn hình TSK hiển thị: trạng thái, gói ngữ cảnh, tiến độ tác tử, thay đổi mã theo tệp, kết quả từng kiểm ... |
| FR-S5-12 | 3 | CMP-25 |  | Màn hình truy vết hiển thị cho mỗi FR: các TSK, các tệp mã nguồn đã đổi, các unit test; mở được từ một FR ... |
| FR-S5-13 | 3 | CMP-25 |  | Từ màn hình TSK, người dùng mở biểu mẫu CR trên DDD hoặc SRS đã điền sẵn mã liên quan của TSK |
| FR-S5-14 | 3 | CMP-25 |  | Khi TSK có giao diện, gói ngữ cảnh có bộ quy chuẩn giao diện của giai đoạn 4, và giao diện của sản phẩm ... |
| FR-S5-15 | 3 | CMP-25 |  | Hệ thống quản lý trạng thái TSK theo mục 6.2. Lập trình viên nhận hoặc trả lại TSK ở Chờ nhận; trả lại bắt ... |
| FR-S5-16 | 3 | CMP-25 |  | Khi TSK sửa một DEF, hệ thống yêu cầu thay đổi có ít nhất một test ghi mã DEF đó (BR-S5-07) |
| FR-S5-17 | 3 | CMP-25 |  | Hệ thống chỉ cho giao TSK sau khi trưởng nhóm kỹ thuật duyệt kế hoạch; khi duyệt, hệ thống kiểm tra mỗi FR ... |
| FR-S5-18 | 3 | CMP-25 | CMP-06 | Kế hoạch công việc của đợt là kế hoạch triển khai chi tiết. Ngoài bảng TSK, kế hoạch lưu: FR và DEF của ... |
| FR-S5-19 | 3 | CMP-25 |  | Mỗi TSK có thêm: lớp theo BR-S5-25, mốc, danh sách mục thiết kế phải hiện thực, và các bước thực hiện. Mỗi ... |
| FR-S5-20 | 3 | CMP-25 | CMP-03 | Hệ thống lập bảng phủ thiết kế của kế hoạch theo BR-S5-26: với mỗi mục thiết kế của đợt, liệt kê các TSK ... |
| FR-S5-21 | 3 | CMP-25 |  | Sau khi kế hoạch được duyệt, trưởng nhóm kỹ thuật mở một bản sửa đổi kèm lý do để: thêm TSK; sửa, gộp, ... |
| FR-S5-22 | 3 | CMP-25 | CMP-03, CMP-10 | Khi một CR được duyệt có trong danh sách tác động một mã hoặc một mục thiết kế mà TSK chưa ở Đã nhận tham ... |
| FR-S5-23 | 3 | CMP-25 |  | SCR-53 hiển thị tiến độ của đợt theo lớp và theo mốc: số TSK ở từng trạng thái, số TSK Sẵn sàng đang chờ ... |

### SRS-06

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S6-01 | 2 | CMP-26 |  | Mỗi TC có: mã, mã yêu cầu nguồn (FR, BR, SCR hoặc API), điều kiện trước, dữ liệu, các bước, kết quả mong ... |
| FR-S6-02 | 2 | CMP-26 |  | Hệ thống sinh cho mỗi BR ít nhất số TC theo BR-S6-21: một TC thuận, hai TC cho mỗi ngưỡng của điều kiện, ... |
| FR-S6-03 | 2 | CMP-26 |  | Hệ thống tạo một TC cho mỗi ví dụ số của BR trong SRS, dùng đúng giá trị biến và kết quả của ví dụ |
| FR-S6-04 | 2 | CMP-26 |  | Hệ thống sinh cho mỗi API các TC theo bảng đầu vào và bảng mã lỗi; cho mỗi SCR các TC theo quy tắc kiểm ... |
| FR-S6-05 | 2 | CMP-26 |  | Hệ thống sinh dữ liệu kiểm thử là dữ liệu giả; dữ liệu được đánh dấu "dữ liệu mẫu" và không lấy từ nguồn ... |
| FR-S6-06 | 2 | CMP-26 |  | Hệ thống hiển thị ma trận độ phủ: mỗi FR, BR, SCR, API có bao nhiêu TC và kết quả lần chạy gần nhất trên ... |
| FR-S6-07 | 3 | CMP-26 | CMP-19, CMP-20 | Tác tử viết kịch bản tự động điều khiển trình duyệt cho TC giao diện (API-07) và kịch bản gọi API cho TC ... |
| FR-S6-08 | 3 | CMP-26 | CMP-19, CMP-20 | Hệ thống chạy một đợt SIT trên một bản build xác định và lưu kết quả từng TC kèm bằng chứng: ảnh chụp với ... |
| FR-S6-09 | 3 | CMP-26 |  | Người dùng nhập kết quả test thủ công trên web theo từng bước và đính kèm bằng chứng |
| FR-S6-10 | 3 | CMP-26 |  | Mỗi DEF có: mã, TC phát hiện, mã yêu cầu, bản build, mức nghiêm trọng, bước tái hiện, bằng chứng, trạng ... |
| FR-S6-11 | 3 | CMP-26 |  | Hệ thống quản lý trạng thái DEF theo mục 6.2: Mới, Đang sửa, Chờ kiểm thử lại, Đã đóng, Không phải lỗi, ... |
| FR-S6-12 | 3 | CMP-26 | CMP-19, CMP-20 | Khi một DEF chuyển sang Chờ kiểm thử lại, hệ thống chạy lại TC phát hiện lỗi và mọi TC cùng mã yêu cầu ... |
| FR-S6-13 | 3 | CMP-26 |  | Hệ thống lập một kịch bản UAT cho mỗi UC của đợt, viết bằng ngôn ngữ nghiệp vụ; mỗi bước ghi kết quả mong ... |
| FR-S6-14 | 3 | CMP-26 |  | Người dùng nghiệp vụ ghi kết quả từng bước UAT trên web: Đạt hoặc Không đạt, kèm nhận xét. Bước Không đạt ... |
| FR-S6-15 | 3 | CMP-26 | CMP-08 | Hệ thống lập biên bản nghiệm thu gồm 5 mục: phạm vi, bản build, kết quả theo UC, danh sách DEF còn mở và ... |
| FR-S6-16 | 3 | CMP-26 |  | Hệ thống báo số lỗi lọt từ SIT sang UAT theo BR-S6-22 |
| FR-S6-17 | 3 | CMP-26 |  | Hệ thống phát hiện TC cho kết quả khác nhau giữa các lần chạy trên cùng một bản build và đánh dấu "không ... |
| FR-S6-18 | 2 | CMP-26 |  | Hệ thống soạn kế hoạch kiểm thử gồm phạm vi, môi trường, tiêu chí vào và tiêu chí ra của SIT và UAT |
| FR-S6-19 | 2 | CMP-26 |  | Trưởng nhóm kiểm thử duyệt bộ test case. Sau khi duyệt, mọi lần sửa kết quả mong đợi của một TC được ghi ... |
| FR-S6-20 | 3 | CMP-26 |  | Hệ thống chỉ cho bắt đầu phiên UAT khi điều kiện của BR-S6-03 thỏa |
| FR-S6-21 | 3 | CMP-26 |  | Mỗi kết quả TC và mỗi kết quả bước UAT gắn với một mã bản build; khi tính cho cổng 6, hệ thống chỉ dùng ... |

### SRS-07

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S7-01 | 4 | CMP-27 |  | Hệ thống soạn mô tả hạ tầng dạng mã cho từng môi trường của dự án, theo kiến trúc triển khai trong TSD ... |
| FR-S7-02 | 4 | CMP-27 |  | Hệ thống soạn quy trình CI/CD gồm các bước: build, các kiểm tra của cổng 5, triển khai lên từng môi ... |
| FR-S7-03 | 4 | CMP-27 |  | Hệ thống đối chiếu mô tả hạ tầng với danh sách CMP và công nghệ trong TSD và báo từng khác biệt |
| FR-S7-04 | 4 | CMP-27 | CMP-18 | Mỗi NFR hiệu năng của SRS có ít nhất một kịch bản tải ghi mã NFR, tải mục tiêu và ngưỡng đạt (API-11) |
| FR-S7-05 | 4 | CMP-27 | CMP-18 | Báo cáo hiệu năng ghi cho từng NFR: ngưỡng, giá trị đo, đạt hoặc không đạt theo BR-S7-23, bản build, cấu ... |
| FR-S7-06 | 4 | CMP-27 |  | Hệ thống ghi nhận văn bản cho phép pentest gồm: hệ thống đích, phạm vi (danh sách địa chỉ), có gồm ... |
| FR-S7-07 | 4 | CMP-27 | CMP-18 | Hệ thống chỉ chạy công cụ quét bảo mật chủ động khi có văn bản cho phép còn hiệu lực, địa chỉ đích nằm ... |
| FR-S7-08 | 4 | CMP-27 |  | Báo cáo bảo mật ghi cho từng phát hiện: mô tả, mức, vị trí, cách tái hiện, khuyến nghị, trạng thái xử lý, ... |
| FR-S7-09 | 4 | CMP-27 |  | Hệ thống đối chiếu các biện pháp trong mô hình mối đe dọa của TSD với kết quả rà soát và báo biện pháp ... |
| FR-S7-10 | 4 | CMP-27 |  | Checklist go-live gồm 8 mục: bản build, cấu hình, dữ liệu, sao lưu, giám sát, liên lạc, rollback, tài liệu ... |
| FR-S7-11 | 4 | CMP-27 |  | Kế hoạch rollback ghi: điều kiện kích hoạt, các bước, thời gian dự kiến, người quyết định. Biên bản diễn ... |
| FR-S7-12 | 4 | CMP-27 | CMP-08 | Hệ thống lập gói bằng chứng thành một tệp gồm 9 thành phần: phạm vi thay đổi theo FR; hồ sơ ký của cổng 1 ... |
| FR-S7-13 | 4 | CMP-27 |  | Bản ghi REL gồm: số phiên bản, bản build, danh sách FR và DEF trong bản phát hành, trạng thái theo ... |
| FR-S7-14 | 4 | CMP-27 | CMP-18 | Mô tả hạ tầng không chứa thông tin bí mật của môi trường, chỉ chứa tham chiếu tới nơi lưu bí mật; hệ thống ... |
| FR-S7-15 | 4 | CMP-27 |  | Khi từ chối một yêu cầu quét, hệ thống ghi bản ghi lần từ chối gồm người yêu cầu, hệ thống đích, địa chỉ, ... |
| FR-S7-16 | 4 | CMP-27 | CMP-18 | Hệ thống không quét chủ động một địa chỉ thuộc môi trường được đánh dấu production khi văn bản cho phép ... |
| FR-S7-17 | 4 | CMP-27 |  | Từ một NFR không đạt hoặc một phát hiện bảo mật, người dùng tạo DEF đã điền sẵn mã NFR hoặc vị trí, bản ... |
| FR-S7-18 | 4 | CMP-27 |  | Mỗi kết quả đo hiệu năng và mỗi lần rà soát bảo mật gắn với một mã bản build; khi tính cho cổng 7, hệ ... |
| FR-S7-19 | 4 | CMP-27 |  | Sau khi cổng 7 Đã ký, người giữ vai trò Vận hành ghi kết quả triển khai production. Hệ thống không cung ... |
| FR-S7-20 | 4 | CMP-27 | CMP-18 | Hệ thống nhập báo cáo pentest của đơn vị bên ngoài từ tệp qua API-13 và tạo phát hiện bảo mật từ đó |
| FR-S7-21 | 4 | CMP-27 |  | Cổng 7 chặn khi có ít nhất một trong các điều kiện: một NFR hiệu năng không đạt ngưỡng (CHK-S7-02); còn ... |

### SRS-08

| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |
|---|---|---|---|---|
| FR-S8-01 | 4 | CMP-28 |  | Tài liệu vận hành gồm 8 mục cố định: tổng quan và sơ đồ triển khai; khởi động và dừng; cấu hình; sao lưu ... |
| FR-S8-02 | 4 | CMP-28 |  | Mỗi mục runbook có mã OPS, loại (thao tác hoặc tham khảo), điều kiện áp dụng, các bước đánh số, kết quả ... |
| FR-S8-03 | 4 | CMP-28 |  | Người giữ vai trò Vận hành khai báo danh sách cảnh báo trên web. Mỗi cảnh báo có một mục OPS ghi: ý nghĩa, ... |
| FR-S8-04 | 4 | CMP-28 |  | Người dùng ghi kết quả chạy thử từng mục runbook: người chạy, ngày, môi trường, bản build, đạt hoặc không ... |
| FR-S8-05 | 4 | CMP-28 |  | Mỗi mã ERR được đánh dấu "hiển thị cho người dùng cuối" trong SRS có một mục trong hướng dẫn sử dụng ghi ... |
| FR-S8-06 | 4 | CMP-28 |  | Hướng dẫn sử dụng tổ chức theo UC; mỗi mục có mã UG, mục đích, điều kiện, các bước đánh số, và dẫn về các ... |
| FR-S8-07 | 4 | CMP-28 |  | Hướng dẫn sử dụng tách thành từng phần theo vai trò người dùng nêu trong phần phân quyền của SRS; mỗi mục ... |
| FR-S8-08 | 4 | CMP-28 | CMP-19 | Hệ thống tự chụp ảnh màn hình từ bản build của bản phát hành bằng dữ liệu mẫu qua API-07; mỗi ảnh ghi mã ... |
| FR-S8-09 | 4 | CMP-28 | CMP-19 | Ảnh trong hướng dẫn sử dụng được đánh dấu vùng cần chú ý và đánh số theo bước của mục UG |
| FR-S8-10 | 4 | CMP-28 |  | Hệ thống soạn release notes cho mỗi REL gồm 4 phần: tính năng mới theo FR, lỗi đã sửa theo DEF, thay đổi ... |
| FR-S8-11 | 4 | CMP-28 | CMP-19 | Khi có REL mới, hệ thống liệt kê các mục OPS và UG phải cập nhật theo BR-S8-22, và chụp lại ảnh của các ... |
| FR-S8-12 | 4 | CMP-28 | CMP-08 | Hướng dẫn sử dụng xuất ra HTML và DOCX ở hai ngôn ngữ; ảnh chụp có ở cả hai ngôn ngữ giao diện khi sản ... |
| FR-S8-13 | 4 | CMP-28 | CMP-19 | Hệ thống chỉ chụp ảnh trên môi trường được đánh dấu dùng dữ liệu mẫu và không được đánh dấu production ... |
| FR-S8-14 | 4 | CMP-28 | CMP-18 | Mỗi mục OPS loại thao tác ghi lệnh hoặc thao tác cụ thể của từng bước; mục OPS không chứa thông tin bí mật ... |
| FR-S8-15 | 4 | CMP-28 |  | Hệ thống lưu mã băm nội dung của mục OPS cùng mỗi kết quả chạy thử và xác định kết quả còn hiệu lực theo ... |
| FR-S8-16 | 4 | CMP-28 |  | Hệ thống báo các SCR dành cho người dùng cuối chưa có mục UG nào dẫn tới, và các mục UG dẫn tới SCR hoặc ... |
| FR-S8-17 | 4 | CMP-28 |  | Cổng 8 có hai nhóm ký: người giữ vai trò Vận hành ký tài liệu vận hành và release notes; người giữ vai trò ... |

## 4. Yêu cầu của từng CMP

| CMP | Tên | Số FR | FR | NFR |
|---|---|---|---|---|
| CMP-01 | Kho tài liệu | 10 | FR-DOC-01 đến 09, FR-CHG-07 | NFR-09, NFR-10, NFR-12, NFR-20 |
| CMP-02 | Cổng git | 6 | FR-PRJ-03, FR-DOC-03, FR-DOC-08, FR-GAT-16, FR-S5-05, FR-S5-06 | NFR-12 |
| CMP-03 | Chỉ mục và kiểm tra truy vết | 11 | FR-TRC-01 đến 08, FR-CHG-02, FR-S5-20, FR-S5-22 | NFR-04, NFR-09, NFR-10, NFR-11, NFR-19 |
| CMP-04 | Bộ máy cổng | 21 | FR-DOC-04, FR-DOC-07, FR-GAT-01 đến 17, FR-CHG-05, FR-CHG-06 | NFR-04, NFR-06, NFR-11, NFR-15, NFR-19, NFR-20 |
| CMP-05 | Dự án và phân quyền | 11 | FR-PRJ-01 đến 10, FR-AIC-04 | NFR-15, NFR-20 |
| CMP-06 | Bộ điều phối tác tử | 15 | FR-GAT-06, FR-GAT-07, FR-PUB-06, FR-PUB-10, FR-AIC-05 đến 07, FR-AIC-11, FR-S2-12, FR-S2-15, FR-S3-12, FR-S3-14, FR-S4-10, FR-S5-04, FR-S5-18 | NFR-12 |
| CMP-07 | Bộ nối Claude | 6 | FR-AIC-01, FR-AIC-02, FR-AIC-04, FR-AIC-10, FR-S1-15, FR-S5-04 | NFR-01 |
| CMP-08 | Trình xuất bản | 11 | FR-TRC-08, FR-PUB-01 đến 05, FR-S2-09, FR-S2-11, FR-S6-15, FR-S7-12, FR-S8-12 | NFR-05 |
| CMP-09 | Song ngữ và gói miền | 4 | FR-PUB-06 đến 08, FR-PUB-10 | NFR-05 |
| CMP-10 | Quản lý thay đổi | 10 | FR-CHG-01 đến 09, FR-S5-22 | NFR-15, NFR-20 |
| CMP-11 | Báo cáo | 4 | FR-PRJ-05, FR-GAT-17, FR-AIC-08, FR-AIC-09 |  |
| CMP-12 | Bộ đề đánh giá | 4 | FR-EVL-01 đến 04 | NFR-02, NFR-19 |
| CMP-13 | Kho bí mật và cấu hình bản cài đặt | 4 | FR-PRJ-08, FR-PUB-09, FR-AIC-01, FR-AIC-03 | NFR-03, NFR-13, NFR-16 |
| CMP-14 | Lưu vết và nhật ký | 1 | FR-AIC-10 | NFR-01, NFR-06, NFR-13, NFR-15 |
| CMP-15 | Máy chủ web | 2 | FR-AIC-06, FR-S4-05 | NFR-03, NFR-09, NFR-14 |
| CMP-16 | Giao diện web | 3 | FR-DOC-02, FR-TRC-06, FR-PUB-09 | NFR-05, NFR-09, NFR-17, NFR-18 |
| CMP-17 | Giao diện dòng lệnh | 3 | FR-TRC-04, FR-GAT-15, FR-EVL-02 | NFR-04, NFR-07, NFR-08, NFR-11, NFR-16, NFR-19 |
| CMP-18 | Bộ chạy công cụ ngoài | 10 | FR-S5-08 đến 10, FR-S7-04, FR-S7-05, FR-S7-07, FR-S7-14, FR-S7-16, FR-S7-20, FR-S8-14 |  |
| CMP-19 | Tự động hóa trình duyệt | 10 | FR-S2-11, FR-S4-07, FR-S4-08, FR-S6-07, FR-S6-08, FR-S6-12, FR-S8-08, FR-S8-09, FR-S8-11, FR-S8-13 | NFR-02, NFR-18 |
| CMP-20 | Bộ gọi HTTP ra ngoài | 4 | FR-S1-06, FR-S6-07, FR-S6-08, FR-S6-12 |  |
| CMP-21 | Gói giai đoạn 1 | 16 | FR-S1-01 đến 16 |  |
| CMP-22 | Gói giai đoạn 2 | 16 | FR-S2-01 đến 16 |  |
| CMP-23 | Gói giai đoạn 3 | 14 | FR-S3-01 đến 14 |  |
| CMP-24 | Gói giai đoạn 4 | 13 | FR-S4-01 đến 13 |  |
| CMP-25 | Gói giai đoạn 5 | 23 | FR-S5-01 đến 23 |  |
| CMP-26 | Gói giai đoạn 6 | 21 | FR-S6-01 đến 21 |  |
| CMP-27 | Gói giai đoạn 7 | 21 | FR-S7-01 đến 21 |  |
| CMP-28 | Gói giai đoạn 8 | 17 | FR-S8-01 đến 17 |  |
