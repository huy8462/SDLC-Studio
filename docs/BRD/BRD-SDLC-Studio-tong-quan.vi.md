---
sdlc: 1
id: BRD-SDLC-STUDIO
type: BRD
stage: 1
title: BRD tổng quan dự án SDLC Studio
language: vi
version: "1.2"
---
# BRD tổng quan dự án SDLC Studio

Tài liệu yêu cầu nghiệp vụ (Business Requirement Document)

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-SDLC-STUDIO |
| Phiên bản | 1.2 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026. Bản 1.1 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Chủ sản phẩm | Huy |
| Người soạn | Claude, theo yêu cầu của chủ sản phẩm |
| Tài liệu đầu vào | Yêu cầu khởi tạo dự án của chủ sản phẩm ngày 28/11/2026; [Nghiên cứu và tư vấn xây dựng SDLC Studio](https://claude.ai/artifact/L1hGz7LAPoUc4Rm9uPnM2t) (khảo sát GitHub ngày 28/11/2026) |
| Tài liệu kế tiếp | SRS SDLC Studio (chưa lập) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Khởi tạo dự án | 0.1 |
| 0.1 | 28/11/2026 | Mục 1, 3, 4.2, 5, 7.1, 8, 9, 10, 11, 13 | Đưa 13 quyết định của chủ sản phẩm vào tài liệu. Thay đổi lớn: nền tảng web làm ngay từ đầu thay vì ở pha 4 (BRQ-COR-15, NFR-03, mục 5.3); pha đầu chỉ hỗ trợ mô hình Claude (BO-08, BRQ-COR-12); tài liệu sinh ra song ngữ Việt, Anh (thêm BRQ-COR-16, sửa NFR-05); mã nguồn mở toàn bộ (thêm NFR-08); tự xây bộ template; đội thực hiện một người. Thêm RR-09, RR-10, GD-06 và các Open item 14 đến 18 | Chủ sản phẩm trả lời 13 điểm mở của bản 0.1 | 0.2 |
| 0.2 | 28/11/2026 | Mục 1, 4.2, 8, 9, 10, 13 | Đổi người dùng mục tiêu đầu tiên từ đội dự án ngân hàng thành chính chủ sản phẩm (mục 4.2, quyết định 1, 13); ghi rõ chỉ dùng Claude theo dạng thuê bao hoặc API (BRQ-COR-12, NFR-01, quyết định 9); đổi nội dung GD-06 sang điều khoản gói thuê bao; đóng Open item 18; sửa khuyến nghị của Open item 17 | Chủ sản phẩm trả lời lại 4 điểm, câu trả lời sau thay câu trả lời trước ở điểm 1 | 0.3 |
| 0.3 | 28/11/2026 | Mục 1, 5.2, 5.3, 8, 9.2, 13 | Chuyển Open item 14 và 17 thành quyết định: dự án mẫu là chính SDLC Studio; nền tảng web do người dùng tự cài, chạy trước hết trên máy của chủ sản phẩm. Bỏ ghi chú chờ xác nhận ở NFR-03 và mục 5.2 | Chủ sản phẩm chốt hai giả định của bộ BRD chi tiết | 0.4 |
| 0.4 | 29/11/2026 | Trang đầu, phần cách đọc, mục 14 | Ghi nhận chủ sản phẩm duyệt tài liệu. Nội dung không đổi so với bản 0.4 | Chủ sản phẩm chốt bộ BRD | 1.0 |
| 1.0 | 29/11/2026 | Mục yêu cầu phi chức năng (bảng NFR-01 đến 08) | Thêm cột "Nguồn" dẫn NFR-01 đến 08 về BRQ hoặc BO | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 1.1 |
| 1.1 | 30/11/2026 | BRQ-COR-09, BRQ-COR-14, BRQ-COR-15 | Cột Pha thành một số (1, 0, 0), ghi chú pha chuyển vào phát biểu | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 1.2 |

## Cách đọc tài liệu

Tài liệu dùng ba trạng thái thông tin, theo quy ước của bộ skill SRS đang dùng:

- Không ghi chú: nội dung lấy trực tiếp từ yêu cầu của chủ sản phẩm, coi là đã xác nhận.
- "(đề xuất)": nội dung do người soạn đề xuất từ kết quả nghiên cứu, chủ sản phẩm chưa xác nhận.
- "(chờ xác nhận, Open item n)": nội dung phụ thuộc vào một quyết định còn mở, liệt kê ở mục 13.

Từ bản 1.0, chủ sản phẩm đã duyệt toàn bộ tài liệu, nên các nội dung ghi "(đề xuất)" là đã được chấp nhận làm đầu vào cho SRS. Ghi chú "(đề xuất)" được giữ lại để biết nội dung nào do người soạn đề xuất và nội dung nào là lời của chủ sản phẩm. Hai điểm mở còn lại ở mục 13.2 (Open item 15 và 16) không chặn SRS. Mọi thay đổi sau bản 1.0 phải ghi vào bảng ghi nhận thay đổi.

---

## 1. Tóm tắt điều hành

SDLC Studio là bộ công cụ dùng tác tử AI để thực hiện trọn vòng đời phát triển phần mềm qua 8 giai đoạn, từ nghiên cứu thị trường và BRD tới tài liệu vận hành và hướng dẫn sử dụng. Chủ sản phẩm đặt mục tiêu xây dựng hệ thống SDLC Studio hoàn chỉnh, đứng số 1 thế giới.

Khảo sát hơn 40 dự án trên GitHub ngày 28/11/2026 cho thấy chưa có dự án mã nguồn mở nào phủ trọn 8 giai đoạn với đầu ra là bộ tài liệu đạt chuẩn để doanh nghiệp ký duyệt. Thị trường tập trung vào đoạn từ yêu cầu tới code (giai đoạn 2 đến 5). Nghiên cứu thị trường và BRD, UI/UX, UAT, go-live và tài liệu vận hành gần như bỏ trống. Khoảng trống nằm ở tài liệu, truy vết và kiểm soát, không nằm ở khả năng viết code.

Định hướng sản phẩm sau khi chủ sản phẩm chốt 13 điểm mở của bản 0.1:

1. Người dùng mục tiêu đầu tiên là chính chủ sản phẩm. Đội dự án phần mềm trong ngân hàng và tổ chức kiểm soát chặt là nhóm người dùng kế tiếp và là hạng mục định vị.
2. Sản phẩm là nền tảng web ngay từ đầu, không đi theo hướng bộ skill và CLI trước.
3. Giữ tên SDLC Studio. Mã nguồn mở toàn bộ.
4. "Số 1 thế giới" được hiểu là số 1 ở hạng mục SDLC trọn vòng đời, tài liệu chuẩn doanh nghiệp, cho ngành kiểm soát chặt; đo bằng ma trận độ phủ và bộ đề đánh giá.
5. Chỉ dùng mô hình AI Claude, theo dạng thuê bao hoặc API. Tài liệu sinh ra song ngữ Việt, Anh ngay từ đầu. Bộ template do dự án tự xây.
6. Đội thực hiện gồm một người.

Định hướng còn ở trạng thái (đề xuất): không tự xây tác tử lập trình, mà tập trung vào bốn năng lực chưa ai làm trọn là đồ thị tài liệu có truy vết từ BRD tới bản phát hành, bộ skill cho đủ 8 giai đoạn, cổng chất lượng do máy kiểm kèm người ký duyệt, và bản xuất Word, Excel, HTML theo template.

Tài liệu nêu 8 mục tiêu kinh doanh (BO-01 đến BO-08), 41 yêu cầu nghiệp vụ mức cao, phạm vi theo 5 pha, 15 quyết định đã chốt và 2 điểm mở còn lại (Open item 15 và 16). Điểm cần chủ sản phẩm lưu ý nhất là rủi ro RR-09: phạm vi 8 giai đoạn cộng nền tảng web ngay từ đầu, với đội một người.

## 2. Bối cảnh và cơ hội

### 2.1. Yêu cầu khởi tạo của chủ sản phẩm

Chủ sản phẩm yêu cầu xây dựng một SDLC Studio hoàn chỉnh gồm 8 giai đoạn:

| GĐ | Nội dung | Tài liệu, sản phẩm chính |
|---|---|---|
| 1 | Nghiên cứu thị trường, sản phẩm | BRD |
| 2 | Phân tích nghiệp vụ | SRS |
| 3 | Đánh giá kỹ thuật | TSD (Techspec document), DDD (Detail design document) |
| 4 | Thiết kế giao diện UI/UX | Thiết kế giao diện, prototype |
| 5 | Lập trình | Backend, frontend, tích hợp, API, database |
| 6 | Kiểm thử | Test case, kết quả SIT, UAT |
| 7 | Chuẩn bị hạ tầng và đưa lên production | Hạ tầng, kết quả performance test, pentest, bản phát hành |
| 8 | Tài liệu sau triển khai | Tài liệu vận hành, hướng dẫn sử dụng |

### 2.2. Vấn đề nghiệp vụ cần giải quyết

Các vấn đề dưới đây rút từ khảo sát thị trường và từ đặc điểm của dự án phần mềm trong tổ chức kiểm soát chặt (đề xuất, cần chủ sản phẩm xác nhận có đúng với thực tế của đội mục tiêu hay không):

| Mã | Vấn đề | Hệ quả |
|---|---|---|
| VD-01 | Mỗi giai đoạn dùng một công cụ và một định dạng riêng, không có mô hình tài liệu chung | Đầu ra của giai đoạn trước không ràng buộc giai đoạn sau; phải nhập lại thông tin bằng tay |
| VD-02 | Không có chuỗi mã nối mục tiêu kinh doanh, yêu cầu, màn hình, API, test case, lỗi, bản phát hành, mục hướng dẫn sử dụng | Không trả lời được yêu cầu nào chưa được kiểm thử, lỗi nào thuộc yêu cầu nào |
| VD-03 | Khi BRD hoặc SRS thay đổi, không xác định được tài liệu, test case, mục hướng dẫn sử dụng nào phải sửa theo | Tài liệu lệch nhau và lệch khỏi code |
| VD-04 | Công cụ AI hiện có sinh tài liệu Markdown cho tác tử đọc, không sinh BRD, SRS, TSD, DDD theo template Word, Excel để nghiệp vụ ký | Tổ chức vẫn phải soạn lại tài liệu chính thức bằng tay |
| VD-05 | Công cụ AI hiện có thiếu cổng kiểm soát và hồ sơ ký duyệt ở các giai đoạn ngoài lập trình | Không đủ bằng chứng cho kiểm toán và hội đồng thay đổi |
| VD-06 | Đầu vòng đời (thị trường, business case) và cuối vòng đời (go-live, vận hành, hướng dẫn sử dụng) gần như không có công cụ hỗ trợ | Hai đầu vòng đời làm thủ công toàn bộ |

### 2.3. Kết quả nghiên cứu thị trường

Số liệu lấy từ GitHub ngày 28/11/2026, chi tiết và nguồn nằm trong tài liệu nghiên cứu đầu vào. Đánh giá độ phủ dựa trên README và tài liệu của từng dự án, chưa chạy thử từng công cụ.

| Nhóm | Đại diện (số sao) | Điểm mạnh | Giới hạn so với mục tiêu 8 giai đoạn |
|---|---|---|---|
| Spec-driven | spec-kit (152.562), OpenSpec (75.939), BMAD-METHOD (55.856), AI-DLC của AWS (6.289) | Nhẹ, cài vào repo, cộng đồng lớn, chạy trên nhiều công cụ | Spec viết cho tác tử đọc; không có mã định danh và truy vết xuyên tài liệu; dừng ở code và unit test |
| Thư viện skill và vai | superpowers (328.787), gstack (142.851), agency-agents (170.824) | Phủ rộng vai trò, dễ cài | Các skill không dùng chung mô hình tài liệu; gstack tự công bố phép thử 58/100 lỗi được sửa khi có gstack so với 61/99 khi không có |
| Tác tử tự hành | OpenHands (94.492), cline (71.966), MetaGPT (71.508), ChatDev (34.894) | Lớp thực thi code mạnh | Tài liệu là sản phẩm phụ, không có cổng duyệt; MetaGPT không có commit từ 01/2026, ChatDev đã đổi hướng |
| Quản trị và bằng chứng | chainloop (618), apexyard (553), ai-sdlc (457), DarrenBenson/sdlc-studio (28) | Có cổng kiểm soát, người duyệt, hồ sơ trong git | Tập trung vào vòng code và phát hành; BRD, SRS, UI/UX, UAT, vận hành mỏng; cộng đồng nhỏ |
| Chuyên từng giai đoạn | penpot (62.860), playwright-mcp (40.239), agentic-qe (537) | Sâu trong phạm vi riêng, sẵn sàng tích hợp | Không biết yêu cầu nguồn; kết quả không nối ngược về yêu cầu |

Kết luận dùng cho BRD:

- Trong 11 dự án được chấm độ phủ, chỉ giai đoạn 5 được phủ đầy đủ ở mọi dự án. Bảy giai đoạn còn lại chỉ được chạm tới một phần hoặc bỏ trống.
- Mô hình "một câu lệnh ra cả phần mềm" đã chững. Hướng đang phát triển là con người duyệt tại các cổng, tác tử làm phần giữa.
- Thêm vai diễn cho tác tử không làm tăng tỷ lệ sửa lỗi code. Giá trị nằm ở quy trình và bằng chứng.
- Đã có một dự án trùng tên là DarrenBenson/sdlc-studio (bản 6.5.0, có trang sdlc-studio.com).

### 2.4. Hiện trạng và tài sản sẵn có

- Repo huy8462/SDLC-Studio chưa có mã nguồn. Tài liệu này là nội dung đầu tiên của repo. Không có ràng buộc kỹ thuật từ code cũ.
- Tài sản sẵn có là bộ skill viết SRS theo template ngân hàng của chủ sản phẩm: quy ước mã FR, BR, NFR, UC, SCR, API, ERR; đặc tả màn hình; đặc tả API; truy vết; sinh test case; quản lý thay đổi; xuất DOCX và HTML. Bộ này phủ gần trọn giai đoạn 2 và một phần giai đoạn 6.

## 3. Tầm nhìn và mục tiêu kinh doanh

### 3.1. Tầm nhìn

Lời của chủ sản phẩm: xây dựng một hệ thống SDLC Studio hoàn chỉnh, số 1 thế giới, phủ trọn 8 giai đoạn của vòng đời phát triển phần mềm.

Phát biểu định vị (chủ sản phẩm đã chọn phương án A của điểm 4): SDLC Studio là bộ công cụ dẫn đầu ở hạng mục SDLC trọn vòng đời do tác tử AI thực hiện, với tài liệu đạt chuẩn doanh nghiệp, có truy vết và có ký duyệt, phục vụ trước hết các tổ chức kiểm soát chặt như ngân hàng. Vượt các dự án trên 100.000 sao về độ phổ biến không phải mục tiêu của giai đoạn đầu.

### 3.2. Mục tiêu kinh doanh

Tất cả mục tiêu và chỉ số dưới đây ở trạng thái (đề xuất). Ngưỡng chưa có cơ sở để đặt thì ghi rõ là chờ chốt, không tự đặt số.

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Phủ trọn 8 giai đoạn SDLC trong một bộ công cụ | Số giai đoạn có dự án mẫu đi qua cổng của giai đoạn đó | 8 trên 8 |
| BO-02 | Tài liệu của mỗi giai đoạn đạt chuẩn để con người ký duyệt, xuất theo template của tổ chức | Số loại tài liệu ở mục 2.1 xuất được ra DOCX, XLSX hoặc HTML theo template; tỷ lệ tài liệu qua cổng ngay lần nộp đầu | Đủ mọi loại tài liệu ở mục 2.1; tỷ lệ qua cổng lần đầu: đo ở dự án mẫu trong pha 1 rồi đặt ngưỡng |
| BO-03 | Truy vết xuyên vòng đời từ mục tiêu kinh doanh tới bản phát hành và hướng dẫn sử dụng | Tỷ lệ BO có FR, FR có test case, SCR có mục hướng dẫn sử dụng; số mã mồ côi | 100 % tại mỗi cổng; 0 mã mồ côi |
| BO-04 | Mỗi lần chuyển giai đoạn có kiểm soát và có bằng chứng kiểm toán được | Tỷ lệ cổng có kết quả máy kiểm và hồ sơ ký duyệt lưu trong repo; số lần qua cổng khi máy kiểm chưa đạt | 100 %; 0 lần |
| BO-05 | Thay đổi yêu cầu được phân tích tác động trên toàn bộ tài liệu | Tỷ lệ tài liệu, test case, mục hướng dẫn sử dụng bị ảnh hưởng được liệt kê đúng, đo trên bộ đề đánh giá | Đo ở dự án mẫu trong pha 1 rồi đặt ngưỡng |
| BO-06 | Rút ngắn thời gian và giảm lỗi lọt so với cách làm hiện tại của đội mục tiêu | Thời gian và chi phí từ BRD được duyệt tới SRS được duyệt, rồi tới bản phát hành; số lỗi lọt từ SIT sang UAT và từ UAT sang production | Đo ở dự án mẫu trong pha 1 rồi đặt ngưỡng |
| BO-07 | Dẫn đầu hạng mục đã định vị ở mục 3.1 | Ma trận độ phủ 8 giai đoạn so với các dự án ở mục 2.3; kết quả trên bộ đề đánh giá cố định, công bố kèm repo | Đầy đủ ở cả 8 giai đoạn; kết quả bộ đề đánh giá được công bố kèm repo |
| BO-08 | Chạy trên mô hình AI Claude theo dạng thuê bao hoặc API; mô hình là tham số cấu hình để không phải viết lại skill nếu sau này mở rộng | Số giai đoạn chạy được trên Claude; mô hình và công cụ tác tử là tham số cấu hình, không nằm trong nội dung skill | 8 trên 8 giai đoạn chạy trên Claude; chưa có kế hoạch hỗ trợ nhà cung cấp thứ hai |

## 4. Các bên liên quan và người dùng

### 4.1. Các bên liên quan

| Bên liên quan | Vai trò với SDLC Studio | Mối quan tâm chính |
|---|---|---|
| Chủ sản phẩm | Quyết định phạm vi, ưu tiên, ký BRD | Tầm nhìn, lộ trình, khác biệt so với đối thủ |
| Đơn vị nghiệp vụ | Ký BRD, SRS, UAT của các dự án dùng SDLC Studio | Tài liệu đọc được, đúng template, đúng thuật ngữ |
| Chuyên viên phân tích nghiệp vụ (BA) | Dùng giai đoạn 1, 2 | Chất lượng SRS, truy vết, quản lý thay đổi |
| Kiến trúc sư | Dùng giai đoạn 3, ký TSD, DDD | Yêu cầu gán được vào thành phần; đặc tả API nhất quán |
| Thiết kế UI/UX | Dùng giai đoạn 4 | Màn hình nối về yêu cầu; prototype bấm được |
| Trưởng nhóm kỹ thuật, lập trình viên | Dùng giai đoạn 5 | Giữ nguyên tác tử code đang dùng; PR nối về yêu cầu |
| Trưởng nhóm kiểm thử | Dùng giai đoạn 6 | Độ phủ test theo yêu cầu; sổ lỗi gắn yêu cầu |
| Vận hành, DevOps | Dùng giai đoạn 7, 8 | Checklist go-live, rollback, runbook |
| An toàn thông tin | Ký tại giai đoạn 3, 7 | Dữ liệu đưa vào mô hình; kết quả rà soát bảo mật; văn bản cho phép pentest |
| Hội đồng thay đổi, kiểm toán nội bộ | Nhận gói bằng chứng | Ai duyệt, duyệt gì, bằng chứng ở đâu |
| Cộng đồng mã nguồn mở | Người dùng và người đóng góp; dự án mở mã nguồn toàn bộ | Dễ cài, tài liệu rõ, giấy phép |

### 4.2. Người dùng mục tiêu đầu tiên

Chủ sản phẩm đã chọn: người dùng mục tiêu đầu tiên là chính chủ sản phẩm. Quyết định này thay cho lựa chọn "đội dự án trong ngân hàng" ở bản 0.2.

Hệ quả với tài liệu:

- Ở các pha đầu, một người giữ mọi vai trò dùng và ký ở mục 4.1. Hệ thống vẫn ghi hồ sơ ký theo từng vai trò để không phải làm lại khi có nhiều người dùng.
- Sản phẩm trước hết phải chạy được cho một người trên máy của người đó, không đòi hỏi quy trình phê duyệt của một tổ chức.
- Đội dự án trong ngân hàng, tổ chức kiểm soát chặt là nhóm người dùng kế tiếp (đề xuất), khớp với hạng mục định vị ở mục 3.1. Cộng đồng mã nguồn mở tiếp cận qua việc mở mã nguồn toàn bộ.

## 5. Phạm vi

### 5.1. Trong phạm vi

1. Tám gói giai đoạn theo mục 2.1. Mỗi gói gồm skill cho tác tử, template tài liệu, cổng kiểm tra và ví dụ.
2. Lõi dùng chung: hệ mã định danh thống nhất, mô hình tài liệu lưu trong git, lệnh kiểm tra truy vết, trình xuất DOCX, XLSX, HTML.
3. Cổng chuyển giai đoạn: kiểm tra tự động bằng máy, review bởi tác tử độc lập, hồ sơ ký duyệt của con người.
4. Quản lý yêu cầu thay đổi có phân tích tác động.
5. Gói miền nghiệp vụ cài thêm, đầu tiên là gói ngân hàng, song ngữ Việt và Anh, dùng bộ template do dự án tự xây.
6. Bộ đề đánh giá gồm các dự án mẫu để đo chất lượng giữa các phiên bản.
7. Nền tảng web là giao diện chính của sản phẩm ngay từ pha đầu: quản lý dự án, soạn và xem tài liệu, trạng thái cổng, ký duyệt, ma trận truy vết, yêu cầu thay đổi.

### 5.2. Ngoài phạm vi

| Hạng mục | Lý do |
|---|---|
| Tự xây tác tử lập trình hoặc mô hình AI riêng | Thị trường đã có các tác tử mạnh; phép thử của gstack cho thấy bọc thêm vai diễn không cải thiện kết quả code (đề xuất) |
| Thay thế công cụ quản lý dự án, quản lý mã nguồn, CI/CD, thiết kế, kiểm thử tải, quét bảo mật | SDLC Studio tích hợp và điều phối các công cụ này, không viết lại |
| Pentest trên hệ thống không thuộc tổ chức của người dùng hoặc không có văn bản cho phép | Yêu cầu pháp lý và đạo đức; văn bản cho phép là điều kiện đầu vào của giai đoạn 7 |
| Dịch vụ lưu trữ tập trung (SaaS) do dự án vận hành cho nhiều tổ chức | Dự án mở mã nguồn toàn bộ và đội một người; người dùng tự cài nền tảng theo quyết định 17 |
| Tự động ký duyệt thay con người | Trái với mục tiêu BO-04 |

### 5.3. Phạm vi theo pha

Thứ tự pha ở trạng thái (đề xuất), đã sắp lại theo quyết định làm nền tảng web ngay từ đầu: mỗi pha giao cả phần xử lý và màn hình web của các giai đoạn thuộc pha đó. Đội thực hiện gồm một người; chưa có mốc thời gian và ngân sách (chờ xác nhận, Open item 15). Mỗi pha kết thúc khi dự án mẫu chạy trọn tới cổng của pha đó trên nền tảng web.

| Pha | Nội dung | Điều kiện kết thúc pha |
|---|---|---|
| Pha 0. Nền móng | Chốt Open item 16; lõi hệ mã, mô hình tài liệu, lệnh kiểm tra truy vết; khung nền tảng web (đăng nhập, quản lý dự án, xem tài liệu); bộ template tự xây cho BRD và SRS; đưa bộ skill SRS sẵn có vào repo | Tạo được dự án mẫu trên web; lệnh kiểm tra truy vết báo đúng các mã mồ côi cài sẵn |
| Pha 1. Yêu cầu | Giai đoạn 1 (thị trường, BRD) và giai đoạn 2 (SRS) trên web; sinh tài liệu song ngữ; trình xuất DOCX, XLSX, HTML; cổng và ký duyệt trên web; đo số liệu nền cho BO-02, BO-05, BO-06 | Dự án mẫu có BRD và SRS qua cổng, truy vết BO tới FR đạt 100 %; có số liệu nền để đặt ngưỡng |
| Pha 2. Thiết kế | Giai đoạn 3 (TSD, DDD) và giai đoạn 4 (UI/UX, prototype); sinh test case từ SRS | Mỗi FR, NFR gán vào thành phần; mỗi SCR có prototype |
| Pha 3. Xây dựng và kiểm thử | Giai đoạn 5 (tích hợp tác tử code sẵn có) và giai đoạn 6 (SIT, UAT, sổ lỗi, biên bản nghiệm thu) | Dự án mẫu qua UAT, mỗi lỗi gắn mã yêu cầu |
| Pha 4. Phát hành và vận hành | Giai đoạn 7 và 8; quản lý thay đổi đầy đủ; kiểm soát theo mức rủi ro | Dự án mẫu có gói bằng chứng go-live, runbook, hướng dẫn sử dụng; một yêu cầu thay đổi chạy trọn chuỗi |

## 6. Quy trình nghiệp vụ tổng quan

### 6.1. Luồng 8 giai đoạn và cổng

Mỗi giai đoạn gồm ba bước cố định (đề xuất): tác tử soạn, máy kiểm, người ký. Tác tử review là một phiên khác với tác tử soạn. Chỉ kiểm tra tất định mới có quyền chặn; nhận xét của mô hình AI chỉ gắn cờ cho người duyệt.

```mermaid
flowchart LR
    G1[GĐ1 Thị trường, BRD] --> C1{Cổng 1}
    C1 --> G2[GĐ2 SRS] --> C2{Cổng 2}
    C2 --> G3[GĐ3 TSD, DDD] --> C3{Cổng 3}
    C2 --> G4[GĐ4 UI/UX, prototype] --> C4{Cổng 4}
    C3 --> G5[GĐ5 Lập trình]
    C4 --> G5
    G5 --> C5{Cổng 5}
    C5 --> G6[GĐ6 Test case, SIT, UAT] --> C6{Cổng 6}
    C6 --> G7[GĐ7 Hạ tầng, performance, pentest, go-live] --> C7{Cổng 7}
    C7 --> G8[GĐ8 Vận hành, hướng dẫn sử dụng] --> C8{Cổng 8}
```

Bên trong mỗi cổng:

```mermaid
flowchart LR
    A[Tác tử soạn tài liệu] --> B[Máy kiểm: truy vết, định dạng, quy tắc]
    B -- Không đạt --> A
    B -- Đạt --> C[Tác tử review độc lập gắn cờ]
    C --> D[Người có thẩm quyền ký duyệt]
    D -- Trả lại --> A
    D -- Duyệt --> E[Lưu hồ sơ ký, mở giai đoạn sau]
```

### 6.2. Chuỗi truy vết

```mermaid
flowchart LR
    BO[BO mục tiêu kinh doanh] --> BRQ[BRQ yêu cầu nghiệp vụ] --> FR[FR, NFR]
    FR --> BR[BR quy tắc nghiệp vụ]
    FR --> SCR[SCR màn hình]
    FR --> API[API]
    BR --> TC[TC test case]
    SCR --> TC
    API --> TC
    TC --> DEF[DEF lỗi]
    TC --> REL[REL bản phát hành]
    SCR --> HD[Mục hướng dẫn sử dụng]
    REL --> OPS[Runbook, release notes]
```

### 6.3. Luồng yêu cầu thay đổi

1. Người dùng ghi nhận một yêu cầu thay đổi (CR) trỏ tới mã bị thay đổi, ví dụ một BO hoặc một FR.
2. SDLC Studio duyệt chuỗi truy vết và liệt kê mọi tài liệu, test case, mục hướng dẫn sử dụng nối với mã đó.
3. Người có thẩm quyền duyệt phạm vi tác động.
4. Tác tử cập nhật các tài liệu trong danh sách. Các cổng liên quan được mở lại và ký lại.
5. Bảng ghi nhận thay đổi của từng tài liệu được cập nhật kèm mã CR.

## 7. Yêu cầu nghiệp vụ mức cao

Mã yêu cầu nghiệp vụ dùng dạng BRQ-<NHÓM>-nn (chủ sản phẩm đã đồng ý). Nhóm COR là năng lực xuyên suốt; S1 đến S8 là 8 giai đoạn. Ưu tiên dùng ba giá trị: Bắt buộc, Nên có, Tùy chọn. Toàn bộ bảng ở trạng thái (đề xuất).

### 7.1. Năng lực xuyên suốt

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-01 | Hệ thống dùng một hệ mã định danh thống nhất cho mọi tài liệu của 8 giai đoạn: BO, BRQ, FR, BR, NFR, UC, SCR, API, ERR, TC, DEF, REL, CR. Mã là duy nhất, không tái sử dụng, không đổi khi sửa nội dung | BO-03 | Bắt buộc | 0 |
| BRQ-COR-02 | Hệ thống lưu nội dung tài liệu thành tệp văn bản có cấu trúc trong repo git của dự án. Lịch sử commit là lịch sử thay đổi của tài liệu | BO-03, BO-04 | Bắt buộc | 0 |
| BRQ-COR-03 | Hệ thống có một lệnh kiểm tra truy vết đọc toàn bộ repo và báo: mã trùng, mã mồ côi, mã được tham chiếu nhưng không tồn tại, tỷ lệ phủ giữa các tầng ở mục 6.2. Lệnh trả mã thoát khác 0 khi có vi phạm | BO-03 | Bắt buộc | 0 |
| BRQ-COR-04 | Hệ thống sinh ma trận truy vết từ BO tới REL và mục hướng dẫn sử dụng, xuất ra XLSX và HTML | BO-03 | Bắt buộc | 1 |
| BRQ-COR-05 | Mỗi giai đoạn có một cổng gồm danh sách kiểm tra do máy chạy. Giai đoạn sau chỉ được mở khi mọi kiểm tra của cổng trước đạt và có hồ sơ ký duyệt | BO-04 | Bắt buộc | 1 |
| BRQ-COR-06 | Hệ thống ghi hồ sơ ký duyệt cho mỗi cổng gồm: người ký, vai trò, thời điểm, phiên bản tài liệu được ký, kết quả máy kiểm tại thời điểm ký. Hồ sơ lưu trong repo | BO-04 | Bắt buộc | 1 |
| BRQ-COR-07 | Tài liệu do tác tử soạn được một phiên tác tử khác review trước khi trình người ký. Kết quả review chỉ gắn cờ, không tự chặn và không tự duyệt | BO-04 | Bắt buộc | 1 |
| BRQ-COR-08 | Hệ thống xuất tài liệu ra DOCX, XLSX, HTML theo template của tổ chức từ cùng một nguồn nội dung. Bản xuất không được sửa tay; muốn sửa phải sửa nguồn và xuất lại | BO-02 | Bắt buộc | 1 |
| BRQ-COR-09 | Hệ thống quản lý yêu cầu thay đổi theo luồng ở mục 6.3, gồm phân tích tác động trên chuỗi truy vết và mở lại các cổng liên quan; pha 1 có bản tối thiểu cho SRS, pha 4 đủ 8 giai đoạn | BO-05 | Bắt buộc | 1 |
| BRQ-COR-10 | Hệ thống cho phép cấu hình mức kiểm soát theo mức rủi ro của dự án: số cổng bắt buộc và số người ký thay đổi theo mức rủi ro | BO-04 | Nên có | 4 |
| BRQ-COR-11 | Template, thuật ngữ và checklist tuân thủ của từng ngành được đóng thành gói miền cài thêm, tách khỏi lõi. Gói đầu tiên là gói ngân hàng, dùng bộ template do dự án tự xây, không dùng template nội bộ của một tổ chức cụ thể | BO-02, BO-07 | Bắt buộc | 1 |
| BRQ-COR-12 | Hệ thống chạy cả 8 giai đoạn trên mô hình AI Claude và chỉ dùng Claude. Người dùng chọn một trong hai cách kết nối: tài khoản thuê bao Claude hoặc khóa API của Claude. Mô hình và cách kết nối là tham số cấu hình, tách khỏi nội dung skill | BO-08 | Bắt buộc | 1 |
| BRQ-COR-13 | Hệ thống ghi thời gian và chi phí sử dụng mô hình AI theo từng giai đoạn của từng dự án, và đưa vào báo cáo | BO-06 | Nên có | 3 |
| BRQ-COR-14 | Hệ thống có bộ đề đánh giá cố định gồm các dự án mẫu có đáp án, dùng để so sánh các phiên bản skill và các mô hình AI; bắt đầu ở pha 0, mở rộng ở mọi pha | BO-07 | Bắt buộc | 0 |
| BRQ-COR-15 | Hệ thống là một nền tảng web. Người dùng thực hiện trên web: tạo và quản lý dự án, chạy tác tử của từng giai đoạn, soạn và xem tài liệu, xem kết quả cổng, ký duyệt, xem ma trận truy vết, ghi nhận và theo dõi yêu cầu thay đổi; khung ở pha 0, mở rộng ở mọi pha | BO-01, BO-04 | Bắt buộc | 0 |
| BRQ-COR-16 | Hệ thống sinh mỗi tài liệu ở hai ngôn ngữ tiếng Việt và tiếng Anh. Hai bản dùng chung mã định danh và cùng số phiên bản; cổng chặn khi hai bản lệch mã hoặc lệch phiên bản | BO-02, BO-07 | Bắt buộc | 1 |

### 7.2. Giai đoạn 1: nghiên cứu thị trường, BRD

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S1-01 | Hệ thống hỗ trợ lập báo cáo nghiên cứu thị trường và phân tích đối thủ, trong đó mỗi số liệu có nguồn truy cập được và ngày lấy số liệu | BO-01, BO-02 | Bắt buộc | 1 |
| BRQ-S1-02 | Hệ thống hỗ trợ soạn BRD theo template, gồm mục tiêu kinh doanh đánh mã BO, mỗi mục tiêu có chỉ số đo | BO-01, BO-02, BO-03 | Bắt buộc | 1 |
| BRQ-S1-03 | Cổng 1 chặn khi: có số liệu không nguồn, có BO không có chỉ số đo, còn mục để trống. Nội dung chưa xác nhận phải ghi trạng thái và nằm trong danh sách điểm mở | BO-04 | Bắt buộc | 1 |

### 7.3. Giai đoạn 2: phân tích nghiệp vụ, SRS

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S2-01 | Hệ thống hỗ trợ soạn SRS theo template từ BRD đã duyệt, gồm quy trình, use case, yêu cầu chức năng, quy tắc nghiệp vụ, yêu cầu phi chức năng, đặc tả màn hình, đặc tả API. Tái sử dụng bộ skill SRS sẵn có | BO-01, BO-02 | Bắt buộc | 1 |
| BRQ-S2-02 | Cổng 2 chặn khi: có BO chưa có FR, có mã trùng hoặc thiếu, có từ thuộc danh mục từ mơ hồ, có NFR không có chỉ tiêu đo, có ví dụ số tính lại không khớp | BO-03, BO-04 | Bắt buộc | 1 |

### 7.4. Giai đoạn 3: đánh giá kỹ thuật, TSD, DDD

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S3-01 | Hệ thống hỗ trợ soạn TSD (kiến trúc, quyết định kiến trúc, lựa chọn công nghệ) và DDD (mô hình dữ liệu, đặc tả API chi tiết, sơ đồ tuần tự, sơ đồ trạng thái) từ SRS đã duyệt | BO-01, BO-02 | Bắt buộc | 2 |
| BRQ-S3-02 | Hệ thống hỗ trợ lập mô hình mối đe dọa cho kiến trúc đề xuất | BO-04 | Nên có | 2 |
| BRQ-S3-03 | Cổng 3 chặn khi: có FR hoặc NFR chưa gán vào thành phần, đặc tả API chi tiết không khớp đặc tả API của SRS | BO-03, BO-04 | Bắt buộc | 2 |

### 7.5. Giai đoạn 4: thiết kế UI/UX, prototype

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S4-01 | Hệ thống hỗ trợ tạo bộ quy chuẩn giao diện, wireframe và prototype bấm được cho từng màn hình SCR của SRS | BO-01, BO-02 | Bắt buộc | 2 |
| BRQ-S4-02 | Cổng 4 chặn khi: có SCR chưa có prototype, có prototype không nối về FR, có lỗi kiểm tra khả năng truy cập theo bộ tiêu chí đã chọn | BO-03, BO-04 | Bắt buộc | 2 |

### 7.6. Giai đoạn 5: lập trình

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S5-01 | Hệ thống chuyển tài liệu thiết kế đã duyệt thành kế hoạch công việc cho tác tử code sẵn có, mỗi công việc mang mã FR liên quan | BO-01, BO-03 | Bắt buộc | 3 |
| BRQ-S5-02 | Mỗi thay đổi mã nguồn (backend, frontend, tích hợp, API, database) dẫn về ít nhất một mã FR hoặc DEF | BO-03 | Bắt buộc | 3 |
| BRQ-S5-03 | Cổng 5 chặn khi: build, unit test hoặc kiểm tra quy chuẩn mã không đạt; quét mã phát hiện lỗ hổng mức cao hoặc thông tin bí mật; kiểm tra hợp đồng API không khớp đặc tả ở DDD | BO-04 | Bắt buộc | 3 |

### 7.7. Giai đoạn 6: test case, SIT, UAT

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S6-01 | Hệ thống sinh bộ test case từ quy tắc nghiệp vụ, màn hình và API của SRS, mỗi test case mang mã yêu cầu nguồn | BO-01, BO-03 | Bắt buộc | 2 |
| BRQ-S6-02 | Hệ thống hỗ trợ tự động hóa và chạy SIT cho giao diện và API, ghi kết quả theo test case | BO-01 | Bắt buộc | 3 |
| BRQ-S6-03 | Hệ thống hỗ trợ UAT: kịch bản UAT, sổ lỗi trong đó mỗi lỗi mang mã DEF và mã yêu cầu, biên bản nghiệm thu để nghiệp vụ ký | BO-01, BO-02, BO-04 | Bắt buộc | 3 |
| BRQ-S6-04 | Cổng 6 chặn khi: có FR hoặc BR chưa có test case, SIT còn lỗi mức nghiêm trọng chưa đóng, có lỗi không gắn mã yêu cầu | BO-03, BO-04 | Bắt buộc | 3 |

### 7.8. Giai đoạn 7: hạ tầng, performance test, pentest, go-live

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S7-01 | Hệ thống hỗ trợ soạn hạ tầng dạng mã và quy trình CI/CD cho các môi trường của dự án | BO-01 | Bắt buộc | 4 |
| BRQ-S7-02 | Hệ thống hỗ trợ performance test và đối chiếu kết quả với từng NFR hiệu năng của SRS | BO-01, BO-03 | Bắt buộc | 4 |
| BRQ-S7-03 | Hệ thống hỗ trợ rà soát bảo mật và pentest, chỉ thực hiện khi đã ghi nhận văn bản cho phép của tổ chức sở hữu hệ thống | BO-01, BO-04 | Bắt buộc | 4 |
| BRQ-S7-04 | Hệ thống lập checklist go-live, kế hoạch rollback và gói bằng chứng trình hội đồng thay đổi | BO-02, BO-04 | Bắt buộc | 4 |
| BRQ-S7-05 | Cổng 7 chặn khi: có NFR hiệu năng không đạt ngưỡng, còn lỗ hổng mức cao chưa xử lý, chưa có biên bản diễn tập rollback, gói bằng chứng thiếu mục | BO-04 | Bắt buộc | 4 |

### 7.9. Giai đoạn 8: tài liệu vận hành, hướng dẫn sử dụng

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S8-01 | Hệ thống hỗ trợ soạn tài liệu vận hành: runbook, quy trình xử lý sự cố, release notes | BO-01, BO-02 | Bắt buộc | 4 |
| BRQ-S8-02 | Hệ thống hỗ trợ soạn hướng dẫn sử dụng theo từng màn hình SCR, với ảnh chụp lấy từ bản build được phát hành | BO-01, BO-02, BO-03 | Bắt buộc | 4 |
| BRQ-S8-03 | Cổng 8 chặn khi: có SCR chưa có mục hướng dẫn sử dụng, có cảnh báo vận hành chưa có bước xử lý, ảnh chụp không thuộc bản build được phát hành | BO-03, BO-04 | Bắt buộc | 4 |

## 8. Yêu cầu phi chức năng và ràng buộc mức nghiệp vụ

Toàn bộ ở trạng thái (đề xuất). Con số cụ thể sẽ chốt ở SRS.

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Cách kiểm chứng | Nguồn |
|---|---|---|---|
| NFR-01 | Dữ liệu của dự án chỉ được gửi tới các mô hình AI mà tổ chức sử dụng đã phê duyệt. Danh sách mô hình là tham số cấu hình và chỉ gồm các mô hình Claude, kết nối bằng thuê bao hoặc API. Thông tin đăng nhập và khóa API không được lưu trong repo | Rà soát cấu hình; kiểm tra nhật ký gọi mô hình | BRQ-COR-12 |
| NFR-02 | Bộ đề đánh giá, ví dụ và tài liệu hướng dẫn chỉ dùng dữ liệu mẫu, không chứa dữ liệu khách hàng hay dữ liệu nội bộ thật | Rà soát repo trước mỗi bản phát hành | BRQ-COR-14 |
| NFR-03 | Nền tảng web cài đặt được trong hạ tầng của tổ chức sử dụng, không phụ thuộc dịch vụ do dự án SDLC Studio vận hành. Bản cài đặt đầu tiên chạy trên máy của chủ sản phẩm | Cài đặt trên một môi trường trống theo tài liệu hướng dẫn và chạy dự án mẫu | BRQ-COR-15 |
| NFR-04 | Mọi cổng chạy được trong CI và trả mã thoát 0 khi đạt, khác 0 khi không đạt | Chạy cổng trong CI trên dự án mẫu | BRQ-COR-05 |
| NFR-05 | Tài liệu sinh ra song ngữ tiếng Việt và tiếng Anh ngay từ pha 1. Mỗi ngôn ngữ dùng nhất quán bảng thuật ngữ của gói miền; bảng thuật ngữ có cặp Việt, Anh cho từng thuật ngữ. Giao diện web có hai ngôn ngữ | Rà soát bằng danh mục thuật ngữ; kiểm tra lệch mã và lệch phiên bản giữa hai bản | BRQ-COR-16 |
| NFR-06 | Mọi hồ sơ ký duyệt và kết quả cổng truy xuất lại được từ lịch sử repo theo mã dự án, mã cổng và phiên bản tài liệu | Truy xuất thử trên dự án mẫu | BRQ-COR-06 |
| NFR-07 | Mã nguồn và thành phần của bên thứ ba chỉ được tái sử dụng khi giấy phép cho phép; các dự án có giấy phép không thuộc danh mục chuẩn phải được đọc tệp LICENSE trước khi dùng | Danh mục thành phần kèm giấy phép trong repo | BO-07 |
| NFR-08 | Toàn bộ mã nguồn, skill, template và bộ đề đánh giá của SDLC Studio được phát hành theo một giấy phép mã nguồn mở (giấy phép cụ thể chờ xác nhận, Open item 16) | Tệp LICENSE trong repo; rà soát repo không chứa tài liệu nội bộ của tổ chức nào | BO-07 |

## 9. Giả định, ràng buộc và phụ thuộc

### 9.1. Giả định

| Mã | Giả định | Nếu sai thì |
|---|---|---|
| GD-02 | Đội mục tiêu đã dùng hoặc được phép dùng ít nhất một tác tử code và có repo git | Cần thêm hạng mục triển khai công cụ nền, hoặc đổi hình thức sản phẩm |
| GD-03 | Tổ chức mục tiêu chấp nhận hồ sơ ký duyệt lưu trong git là bằng chứng hợp lệ | Cần tích hợp hệ thống ký duyệt hoặc quản lý tài liệu của tổ chức |
| GD-04 | Bộ skill SRS sẵn có được phép phát hành mã nguồn mở trong repo này sau khi thay template ngân hàng bằng template tự xây | Giai đoạn 2 phải xây lại từ đầu |
| GD-05 | Kết quả khảo sát ngày 28/11/2026 còn đúng khi dự án bắt đầu; độ phủ của đối thủ được chấm từ README, chưa chạy thử | Cần khảo sát lại và chạy thử các dự án gần nhất trước khi công bố định vị |
| GD-06 | Điều khoản của gói thuê bao Claude cho phép cách dùng mà nền tảng web cần (chạy tác tử từ một ứng dụng web do người dùng tự cài) | Chỉ dùng được dạng API cho nền tảng web; cần kiểm tra điều khoản khi lập TSD |

### 9.2. Ràng buộc

- Đội thực hiện gồm một người. Chưa xác định ngân sách và mốc thời gian (Open item 15).
- Mã nguồn mở toàn bộ; giấy phép cụ thể chưa chọn (Open item 16).
- Giữ tên "SDLC Studio" dù trùng với dự án DarrenBenson/sdlc-studio và tên miền sdlc-studio.com.
- Chỉ dùng mô hình AI Claude, theo dạng thuê bao hoặc API.
- Người dùng đầu tiên và người thực hiện là cùng một người.
- Dự án mẫu là chính SDLC Studio; nền tảng web tự cài, chạy trước hết trên máy của chủ sản phẩm.

### 9.3. Phụ thuộc

- Tác tử code của bên thứ ba cho giai đoạn 5.
- Công cụ chuyên biệt của bên thứ ba cho thiết kế giao diện, tự động hóa trình duyệt, kiểm thử tải, quét bảo mật.
- Mô hình AI Claude và công cụ tác tử chạy trên Claude.
- Bộ template do dự án tự xây cho BRD, SRS, TSD, DDD, test case, biên bản UAT, checklist go-live, runbook, hướng dẫn sử dụng. Đây là hạng mục công việc của dự án, không còn là phụ thuộc bên ngoài.

## 10. Rủi ro

| Mã | Rủi ro | Hệ quả | Cách xử lý (đề xuất) |
|---|---|---|---|
| RR-01 | Phạm vi 8 giai đoạn quá rộng so với nguồn lực một người | Không giai đoạn nào đủ sâu để dùng cho dự án thật | Đi theo lát cắt dọc: một dự án mẫu nhỏ đi hết chuỗi của từng pha trước khi mở rộng |
| RR-02 | Mô hình AI bịa số liệu thị trường hoặc quy định | BRD sai từ gốc, kéo sai cả chuỗi | Cổng 1 bắt buộc dẫn nguồn; người ký kiểm tra nguồn |
| RR-03 | Tài liệu lệch khỏi code theo thời gian | Mất giá trị truy vết | Lệnh kiểm tra truy vết chạy trong CI ở mỗi thay đổi mã nguồn |
| RR-04 | Dữ liệu nhạy cảm của tổ chức đi vào mô hình AI bên ngoài | Vi phạm quy định nội bộ | NFR-01, NFR-02; mô hình là tham số cấu hình (BRQ-COR-12) |
| RR-05 | Các dự án lớn bổ sung tính năng tương tự | Mất lợi thế đi trước | Tương thích với hệ sinh thái lớn (ví dụ đóng gói giai đoạn 5 thành phần mở rộng của spec-kit) thay vì đối đầu |
| RR-06 | Trùng tên với dự án đã có (chủ sản phẩm đã quyết định giữ tên) | Nhầm lẫn khi tìm kiếm; tên miền sdlc-studio.com đã có chủ | Chọn tên miền và tên gói phát hành khác biệt; nêu rõ sự khác nhau ở README |
| RR-07 | Chi phí mô hình AI cho cả 8 giai đoạn cao hơn giá trị mang lại | Khó thuyết phục tổ chức áp dụng | BRQ-COR-13: ghi chi phí theo giai đoạn để có số liệu so sánh |
| RR-08 | Người ký duyệt hình thức, không đọc tài liệu; ở các pha đầu người soạn và người ký là một người | Cổng mất tác dụng dù có đủ chữ ký | Máy kiểm chặn trước khi tới người ký; tác tử review độc lập gắn cờ các điểm cần đọc |
| RR-09 | Làm nền tảng web ngay từ đầu trong khi mô hình tài liệu chưa ổn định, với đội một người | Công sức dồn vào giao diện và hạ tầng web; phần khác biệt (truy vết, cổng, 7 giai đoạn ngoài lập trình) chậm lại; phải làm lại màn hình khi mô hình tài liệu đổi | Giữ lõi tách khỏi giao diện; pha 0 chỉ làm khung web tối thiểu; mỗi pha chỉ làm màn hình cho giai đoạn của pha đó |
| RR-10 | Phụ thuộc một nhà cung cấp mô hình AI | Tổ chức không được phép dùng Claude thì không dùng được sản phẩm; thay đổi giá, hạn mức hoặc điều khoản của gói thuê bao và API ảnh hưởng trực tiếp | BRQ-COR-12: mô hình và cách kết nối là tham số cấu hình; hỗ trợ cả thuê bao và API; theo dõi GD-06 |
| RR-11 | Duy trì hai bản ngôn ngữ cho mọi tài liệu | Hai bản lệch nhau; chi phí mô hình AI và công rà soát tăng | BRQ-COR-16: cổng chặn khi lệch mã hoặc lệch phiên bản; người ký chọn một bản làm bản gốc khi có khác biệt về nghĩa (đề xuất) |

## 11. Tiêu chí thành công và nghiệm thu

Dự án được coi là đạt mục tiêu của BRD khi (đề xuất):

1. Một dự án mẫu có đủ màn hình, API và quy tắc tính toán đi trọn 8 giai đoạn trên nền tảng web, qua đủ 8 cổng, có đủ hồ sơ ký duyệt (BO-01, BO-04).
2. Lệnh kiểm tra truy vết trên dự án mẫu báo 100 % BO có FR, FR có test case, SCR có mục hướng dẫn sử dụng, và 0 mã mồ côi (BO-03).
3. Mọi loại tài liệu ở mục 2.1 xuất được theo bộ template tự xây của gói ngân hàng, ở cả tiếng Việt và tiếng Anh (BO-02).
4. Một yêu cầu thay đổi trên BRD của dự án mẫu chạy trọn luồng ở mục 6.3 và liệt kê đúng các tài liệu bị ảnh hưởng theo đáp án của bộ đề đánh giá (BO-05).
5. Cả 8 giai đoạn chạy trên mô hình Claude; đổi mô hình bằng cấu hình mà không sửa nội dung skill (BO-08).
6. Các ngưỡng của BO-02, BO-05, BO-06 được đặt sau khi đo ở dự án mẫu trong pha 1, và đạt ở các pha sau.
7. Mã nguồn được phát hành công khai theo giấy phép mã nguồn mở đã chọn (NFR-08).

## 12. Thuật ngữ và từ viết tắt

| Thuật ngữ | Giải thích |
|---|---|
| SDLC | Software Development Life Cycle, vòng đời phát triển phần mềm |
| BRD | Business Requirement Document, tài liệu yêu cầu nghiệp vụ |
| SRS | Software Requirement Specification, tài liệu đặc tả yêu cầu phần mềm |
| TSD | Techspec document, tài liệu đặc tả kỹ thuật |
| DDD | Detail design document, tài liệu thiết kế chi tiết |
| SIT | System Integration Test, kiểm thử tích hợp hệ thống |
| UAT | User Acceptance Test, kiểm thử chấp nhận của người dùng |
| HDSD | Hướng dẫn sử dụng |
| Tác tử (agent) | Chương trình AI tự thực hiện một chuỗi công việc theo chỉ dẫn |
| Skill | Gói chỉ dẫn, template và script để tác tử thực hiện một loại công việc |
| Cổng (gate) | Điểm kiểm soát giữa hai giai đoạn, gồm máy kiểm và người ký |
| Máy kiểm | Kiểm tra tất định bằng script, cho kết quả đạt hoặc không đạt |
| Truy vết | Liên kết bằng mã giữa các tài liệu của các giai đoạn |
| Mã mồ côi | Mã không được tài liệu nào ở tầng trên hoặc tầng dưới tham chiếu |
| Gói miền | Bộ template, thuật ngữ, checklist riêng của một ngành, cài thêm vào lõi |
| CR | Change Request, yêu cầu thay đổi |
| BO, BRQ, FR, BR, NFR, UC, SCR, API, ERR, TC, DEF, REL | Mã mục tiêu kinh doanh, yêu cầu nghiệp vụ, yêu cầu chức năng, quy tắc nghiệp vụ, yêu cầu phi chức năng, use case, màn hình, API, mã lỗi, test case, lỗi, bản phát hành |

## 13. Quyết định đã chốt và điểm mở

### 13.1. Quyết định của chủ sản phẩm ngày 28/11/2026

Số 14 và 17 giữ nguyên số của điểm mở tương ứng ở bản 0.3.

| Số | Điểm | Quyết định | Tác động vào tài liệu |
|---|---|---|---|
| 1 | Người dùng mục tiêu đầu tiên | Chính chủ sản phẩm (trả lời sau, thay cho lựa chọn "đội dự án trong ngân hàng" trước đó) | Mục 4.2, 9.2, RR-08 |
| 2 | Hình thức sản phẩm | Nền tảng web ngay từ đầu (khác khuyến nghị của bản 0.1) | Mục 5.1, 5.3, BRQ-COR-15, NFR-03, RR-09 |
| 3 | Tên dự án | Giữ "SDLC Studio" | Mục 9.2, RR-06 |
| 4 | Định nghĩa "số 1 thế giới" | Số 1 ở hạng mục định vị tại mục 3.1, đo bằng ma trận độ phủ và bộ đề đánh giá | Mục 3.1, BO-07 |
| 5 | Mô hình kinh doanh và giấy phép | Mã nguồn mở toàn bộ | NFR-08, mục 5.2, Open item 16 |
| 6 | Quy mô đội | Một người | Mục 5.3, 9.2, RR-01, RR-09, Open item 15 |
| 7 | Dự án mẫu | Chọn bài toán về phần mềm | Quyết định 14 |
| 8 | Bộ template | Dự án tự xây bộ template | BRQ-COR-11, mục 9.3, GD-04 |
| 9 | Công cụ tác tử và mô hình AI | Chỉ dùng Claude, theo dạng thuê bao hoặc API | BO-08, BRQ-COR-12, NFR-01, GD-06, RR-10 |
| 10 | Ngưỡng và số liệu nền | Đo ở dự án mẫu trong pha 1 rồi đặt ngưỡng | BO-02, BO-05, BO-06, mục 5.3 |
| 11 | Ngôn ngữ tài liệu sinh ra | Song ngữ Việt, Anh từ đầu (khác khuyến nghị của bản 0.1) | BRQ-COR-16, NFR-05, RR-11 |
| 12 | Mã BRQ | Dùng BRQ-<NHÓM>-nn | Mục 7 |
| 13 | Người ký tại từng cổng | Lấy theo người dùng mục tiêu đầu tiên, tức chủ sản phẩm ký mọi cổng ở các pha đầu; danh sách vai trò ở mục 4.1 là mặc định, cấu hình được | Mục 4.1, BRQ-COR-10 |
| 14 | Bài toán cụ thể của dự án mẫu | Chính SDLC Studio: dùng sản phẩm để làm ra sản phẩm | Bộ đề đánh giá (BRQ-COR-14), mục 5.3, bộ BRD chi tiết |
| 17 | Hình thức triển khai nền tảng web | Người dùng tự cài; chạy trước hết trên máy của chủ sản phẩm; tài liệu lưu trong repo git của từng dự án | NFR-03, mục 5.2, BRD-00 |

### 13.2. Điểm mở còn lại

Các điểm này phát sinh từ chính các quyết định trên. Mức "Chặn SRS" nghĩa là SRS chưa thể lập khi điểm này chưa chốt.

| Số | Điểm mở | Phương án | Khuyến nghị | Mức |
|---|---|---|---|---|
| 15 | Mốc thời gian và ngân sách (từ điểm 6) | Chủ sản phẩm cung cấp số giờ mỗi tuần và hạn mong muốn cho pha 0, pha 1 | Không có | Trước khi lập kế hoạch pha 1 |
| 16 | Giấy phép mã nguồn mở cụ thể (từ điểm 5) | MIT; Apache-2.0; giấy phép copyleft như AGPL-3.0 | Apache-2.0, vì có điều khoản bằng sáng chế mà tổ chức lớn thường yêu cầu; hai dự án quản trị gần nhất (chainloop, ai-sdlc) cũng dùng giấy phép này | Trước khi công bố mã nguồn |

## 14. Phê duyệt

| Vai trò | Họ tên | Ngày | Kết quả |
|---|---|---|---|
| Chủ sản phẩm | Huy | 29/11/2026 | Đã duyệt bản 1.0 |

## Phụ lục A. Ma trận độ phủ 8 giai đoạn của các dự án tham chiếu

Ký hiệu: ● đầy đủ; ◐ có chạm tới nhưng không ra tài liệu chuẩn để ký duyệt; ○ không có. Đánh giá từ README và tài liệu của từng dự án ngày 28/11/2026, chưa chạy thử.

| Dự án | 1. Thị trường, BRD | 2. SRS | 3. TSD, DDD | 4. UI/UX | 5. Lập trình | 6. Test, SIT, UAT | 7. Hạ tầng, go-live | 8. Vận hành, HDSD |
|---|---|---|---|---|---|---|---|---|
| spec-kit | ◐ | ◐ | ◐ | ○ | ● | ◐ | ○ | ○ |
| OpenSpec | ○ | ◐ | ◐ | ○ | ● | ○ | ○ | ○ |
| BMAD-METHOD | ◐ | ◐ | ◐ | ◐ | ● | ◐ | ○ | ○ |
| AI-DLC | ○ | ◐ | ◐ | ○ | ● | ◐ | ◐ | ○ |
| MetaGPT | ◐ | ◐ | ◐ | ○ | ● | ◐ | ○ | ○ |
| superpowers | ○ | ◐ | ◐ | ○ | ● | ◐ | ○ | ○ |
| gstack | ◐ | ○ | ◐ | ◐ | ● | ◐ | ◐ | ○ |
| konductor | ◐ | ◐ | ◐ | ◐ | ● | ◐ | ◐ | ◐ |
| sdlc-studio (DarrenBenson) | ○ | ◐ | ◐ | ○ | ● | ◐ | ◐ | ○ |
| apexyard | ○ | ◐ | ◐ | ◐ | ● | ◐ | ◐ | ○ |
| pangon/ai-sdlc-framework | ○ | ◐ | ◐ | ○ | ● | ◐ | ◐ | ◐ |
| SDLC Studio (mục tiêu) | ● | ● | ● | ● | ● | ● | ● | ● |

## Phụ lục B. Nguồn tham khảo

- Yêu cầu khởi tạo dự án của chủ sản phẩm, ngày 28/11/2026.
- [Nghiên cứu và tư vấn xây dựng SDLC Studio](https://claude.ai/artifact/L1hGz7LAPoUc4Rm9uPnM2t): số sao, ngày cập nhật và giấy phép lấy từ GitHub Search API ngày 28/11/2026; nhận định kiến trúc dựa trên README của các repo, đọc cùng ngày. Danh sách repo và đường dẫn nằm trong tài liệu này.
- Phép thử 58/100 so với 61/99: do dự án [garrytan/gstack](https://github.com/garrytan/gstack) tự công bố tháng 11/2026.
- Dự án trùng tên: [DarrenBenson/sdlc-studio](https://github.com/DarrenBenson/sdlc-studio).
