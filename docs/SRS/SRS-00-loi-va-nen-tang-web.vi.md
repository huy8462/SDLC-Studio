---
sdlc: 1
id: SRS-00
type: SRS
stage: 2
title: SRS-00. Lõi dùng chung và nền tảng web
language: vi
version: "0.8"
---
# SRS-00. Lõi dùng chung và nền tảng web

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-00 |
| Phiên bản | 0.7 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026; bản 0.3 theo hai yêu cầu thay đổi chủ sản phẩm duyệt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.5 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.6 theo yêu cầu thay đổi số 11 (kết quả làm TSK-019 đến TSK-021), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.5 |
| BRD nguồn | [BRD-00](../BRD/BRD-00-loi-va-nen-tang-web.vi.md) bản 0.2: BRQ-COR-21 đến BRQ-COR-59, BR-COR-01 đến 09, CHK-COR-01 đến 11 |
| Chức năng | 1 đến 8 theo mục 5.2 của SRS tổng quan |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-00 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 28/11/2026 | FR-AIC-07, BR-COR-25 | Bỏ ghi chú chờ xác nhận: ghi lượng sử dụng từ Pha 1; thứ tự mở giai đoạn 6, 7, 8 và cổng 8 trước cổng 7 | Chủ sản phẩm chốt ngày 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | FR-AIC-01, FR-AIC-03, SCR-20 trường 3, API-01 dòng "Đầu vào", FR-DOC-07 | Với cách thuê bao, hệ thống không lưu thông tin đăng nhập, việc đăng nhập do người dùng làm trong Claude Code; số phiên bản và dòng ghi nhận thay đổi được ghi ở bước nộp vào cổng thay vì lúc ký | Hai đề xuất ở mục 11 của TSD (đóng Open item 24), chủ sản phẩm duyệt ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Mục 7.2, mục 9, mục 13 | Thêm bảng trường của SCR-01, SCR-05, SCR-07, SCR-08, SCR-09, SCR-19 (24 trường); thêm ERR-PRJ-06 là mã lỗi chung khi màn hình không tải được dữ liệu; đóng Open item 48 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.4 |
| 0.4 | 29/11/2026 | FR-PRJ-02, FR-PUB-07, FR-GAT-13, FR-AIC-01, FR-AIC-05; bảng BR mục 5 | FR dẫn tới BR-COR-08, BR-COR-26, BR-COR-27, API-01, API-02; tách bảng BR: BR-COR-01, BR-COR-04 (làm rõ quy tắc của BRD-00) thành bảng tra | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.5 |
| 0.5 | 29/11/2026 | Mục 7.2 (bảng trường SCR-01) | Thêm trường 2 "Thư điện tử" không bắt buộc; ngôn ngữ giao diện thành trường 3 | Yêu cầu thay đổi số 11: kết quả làm TSK-020 | 0.6 |
| 0.6 | 30/11/2026 | FR-CHG-01; bảng BR mục 5; sau bảng BR | Cột Pha của FR-CHG-01 thành một số; thêm nhãn Phạm vi, KHI, THÌ cho BR-COR-23 đến 27; thêm khối ví dụ số cho BR-COR-21, 23, 24 | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.7 |
| 0.7 | 01/12/2026 | Mục 8.3 (API-03, API-04, API-05) | Đầu ra của API-03 và API-05 viết thành tên trường kèm phần giải thích trong ngoặc; mã thoát 2 của API-04 nêu ERR-TRC-01, của API-05 nêu ERR-AIC-01 | Yêu cầu thay đổi số 14: kết quả TSK-111, đối chiếu API của SRS với đặc tả chi tiết (CHK-S3-04) | 0.8 |

Toàn bộ nội dung ở trạng thái (đề xuất), trừ các điểm thuộc quyết định của chủ sản phẩm ở mục 13.1 của BRD tổng quan. Phạm vi theo pha, hệ mã, NFR và Open item theo SRS tổng quan, không nhắc lại ở đây.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả các chức năng mà cả 8 giai đoạn dùng chung: dự án và người dùng, tài liệu và hệ mã, truy vết, cổng và ký duyệt, xuất bản và song ngữ, yêu cầu thay đổi, kết nối Claude và tác tử, bộ đề đánh giá. SRS-01 đến SRS-08 chỉ đặc tả phần riêng của từng giai đoạn và gọi lại các chức năng ở đây bằng mã FR.

### 1.2. Phạm vi

Trong phạm vi: chức năng 1 đến 8; màn hình SCR-01 đến SCR-23; tích hợp API-01 đến API-05; kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11.

Ngoài phạm vi: nội dung, template và kiểm tra riêng của từng giai đoạn; kiến trúc và công nghệ (thuộc TSD); giao diện giữa trình duyệt và máy chủ của SDLC Studio (thuộc DDD).

### 1.3. Tác nhân

| Tác nhân | Mô tả |
|---|---|
| Quản trị dự án | Tạo và cấu hình dự án, gán vai trò, cấu hình kết nối Claude |
| Người soạn | Chạy tác tử, sửa tài liệu, nộp vào cổng, tạo CR |
| Người ký | Duyệt hoặc trả lại tại cổng thuộc vai trò ký của mình; duyệt CR |
| Người xem | Đọc tài liệu, ma trận truy vết, hồ sơ cổng; xuất bản |
| CI của dự án | Gọi lệnh kiểm tra truy vết, chạy cổng, chạy bộ đề đánh giá |
| Claude | Hệ thống ngoài, chạy phiên tác tử soạn, review, dịch |

## 2. Quy trình nghiệp vụ

### 2.1. Soạn và qua cổng

```mermaid
flowchart TD
    A[Người soạn mở giai đoạn trên SCR-06] --> B{Giai đoạn đã mở? BR-COR-01, BR-COR-25}
    B -- Chưa --> X[ERR-GAT-01]
    B -- Rồi --> C[Chạy tác tử soạn: FR-AIC-05]
    C --> D[Tác tử ghi tệp nguồn vào repo]
    D --> E[Người soạn xem, sửa trên SCR-07: FR-DOC-03]
    E --> F[Nộp vào cổng: FR-GAT-04]
    F --> G{Có CHK Chặn không đạt?}
    G -- Có --> H[Cổng: Máy kiểm không đạt; hiện vi phạm trên SCR-10] --> E
    G -- Không --> I[Chạy tác tử review trong phiên riêng: FR-GAT-06]
    I --> J[Cổng: Chờ ký; tài liệu: Chờ ký]
    J --> K[Người ký xử lý từng điểm gắn cờ trên SCR-11]
    K --> L{Quyết định}
    L -- Trả lại kèm lý do --> E
    L -- Duyệt --> M{Đủ chữ ký theo cấu hình?}
    M -- Chưa --> K
    M -- Đủ --> N[Ghi hồ sơ ký; tài liệu và cổng: Đã ký; mở giai đoạn sau]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Người soạn | Mở giai đoạn, bấm chạy tác tử soạn | SCR-06 | Kiểm tra BR-COR-01, BR-COR-25; lập đầu vào từ tài liệu Đã ký của giai đoạn trước; tạo lần chạy | 2 | Giai đoạn chưa mở: ERR-GAT-01 |
| 2 | Hệ thống | (không có) | SCR-22 | Chạy phiên tác tử, ghi tệp nguồn, commit | 3 | Người soạn dừng được: FR-AIC-06 |
| 3 | Người soạn | Xem, sửa từng mục, lưu | SCR-07 | Tạo commit; chạy kiểm tra truy vết | 4 | FR-DOC-03, FR-TRC-05 |
| 4 | Người soạn | Bấm nộp vào cổng | SCR-06 | Chạy mọi CHK của cổng trên commit hiện tại; lưu lần nộp | 5 hoặc 6 | FR-GAT-04 |
| 5 | Người soạn | Xem từng vi phạm, sửa | SCR-10 | Cổng ở Máy kiểm không đạt | 3 | BR-COR-02 |
| 6 | Hệ thống | (không có) | SCR-22 | Chạy tác tử review; lưu điểm gắn cờ; chuyển Chờ ký | 7 | BR-COR-03 |
| 7 | Người ký | Ghi cách xử lý từng điểm gắn cờ; duyệt hoặc trả lại | SCR-11 | Kiểm tra quyền và vai trò ký; ghi hồ sơ ký hoặc lý do trả lại | 8 hoặc 3 | ERR-GAT-03, ERR-GAT-04 |
| 8 | Hệ thống | (không có) | SCR-04 | Khi đủ chữ ký: tài liệu và cổng sang Đã ký; mở giai đoạn sau | Kết thúc | FR-GAT-13 |

### 2.2. Yêu cầu thay đổi

```mermaid
flowchart TD
    A[Tạo CR, chọn mã bị thay đổi: FR-CHG-01] --> B[Hệ thống lập danh sách tác động: FR-CHG-02]
    B --> C[Người tạo thêm, bớt dòng kèm lý do: FR-CHG-03]
    C --> D{Người ký của tài liệu gốc quyết định}
    D -- Từ chối --> E[CR: Từ chối]
    D -- Duyệt --> F[CR: Đã duyệt; tài liệu: Cần cập nhật; cổng: Mở lại]
    F --> G[Từng tài liệu đi lại quy trình 2.1; CR: Đang thực hiện]
    G --> H{Mọi cổng bị mở lại đã về Đã ký?}
    H -- Chưa --> G
    H -- Rồi --> I[CR: Đã đóng]
```

### 2.3. Vòng đời trạng thái

Trạng thái tài liệu và trạng thái cổng theo mục 3.2 và 3.4 của BRD-00. Bảng chuyển trạng thái hợp lệ:

| Đối tượng | Từ | Sang | Điều kiện | Yêu cầu |
|---|---|---|---|---|
| Tài liệu | Nháp | Chờ ký | Lần nộp gần nhất không có CHK Chặn không đạt và đã có kết quả review | FR-GAT-04, FR-GAT-06 |
| Tài liệu | Chờ ký | Nháp | Người ký trả lại; hoặc tệp nguồn đổi sau lần nộp | FR-GAT-08, FR-GAT-16 |
| Tài liệu | Chờ ký | Đã ký | Đủ chữ ký | FR-GAT-13 |
| Tài liệu | Đã ký | Cần cập nhật | Một CR Đã duyệt có tài liệu trong danh sách tác động | FR-CHG-05 |
| Tài liệu | Đã ký | Nháp | Tệp nguồn đổi mà không có CR Đã duyệt | FR-GAT-16, BR-COR-04 |
| Tài liệu | Cần cập nhật | Chờ ký | Như Nháp sang Chờ ký | FR-GAT-04 |
| Tài liệu | Đã ký | Hết hiệu lực | Dự án đóng hoặc tài liệu bị thay thế | FR-DOC-04 |
| Cổng | Chưa mở | Đang soạn | BR-COR-01 và BR-COR-25 thỏa | FR-GAT-02 |
| Cổng | Đang soạn, Máy kiểm không đạt | Máy kiểm không đạt | Lần nộp có ít nhất một CHK Chặn không đạt | FR-GAT-05 |
| Cổng | Đang soạn, Máy kiểm không đạt, Mở lại | Chờ ký | Lần nộp không có CHK Chặn không đạt và đã có kết quả review | FR-GAT-06 |
| Cổng | Chờ ký | Đang soạn | Người ký trả lại; hoặc tệp nguồn đổi sau lần nộp | FR-GAT-08, FR-GAT-16 |
| Cổng | Chờ ký | Đã ký | Đủ chữ ký | FR-GAT-13 |
| Cổng | Đã ký | Mở lại | CR Đã duyệt tác động tới tài liệu của cổng | FR-CHG-05 |
| Cổng | Đã ký | Đang soạn | Tệp nguồn của tài liệu Đã ký đổi mà không có CR | FR-GAT-16 |
| CR | Mới | Đã duyệt, Từ chối | Người ký của tài liệu gốc quyết định | FR-CHG-04 |
| CR | Đã duyệt | Đang thực hiện | Tài liệu đầu tiên trong danh sách tác động được sửa | FR-CHG-05 |
| CR | Đang thực hiện | Đã đóng | Mọi cổng bị mở lại đã về Đã ký | FR-CHG-08 |

Mọi chuyển trạng thái ngoài bảng bị từ chối với ERR-DOC-01.

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-1.1 | Tạo dự án | Quản trị dự án | Must Have | FR-PRJ-01 đến 03 |
| UC-1.2 | Xem danh sách và tổng quan dự án | Mọi quyền | Must Have | FR-PRJ-04, FR-PRJ-05 |
| UC-1.3 | Gán vai trò | Quản trị dự án | Must Have | FR-PRJ-06, FR-PRJ-07 |
| UC-1.4 | Cấu hình dự án | Quản trị dự án | Must Have | FR-PRJ-09, FR-PRJ-10 |
| UC-2.1 | Xem tài liệu | Mọi quyền | Must Have | FR-DOC-02 |
| UC-2.2 | Sửa tài liệu | Người soạn | Must Have | FR-DOC-03, FR-DOC-05 |
| UC-2.3 | So sánh hai phiên bản | Mọi quyền | Should Have | FR-DOC-08 |
| UC-2.4 | Bỏ một mục có mã | Người soạn | Must Have | FR-DOC-06 |
| UC-3.1 | Chạy kiểm tra truy vết | Người soạn, CI | Must Have | FR-TRC-01 đến 05 |
| UC-3.2 | Xem ma trận truy vết | Mọi quyền | Must Have | FR-TRC-06, FR-TRC-08 |
| UC-3.3 | Tra cứu theo mã | Mọi quyền | Must Have | FR-TRC-07 |
| UC-4.1 | Nộp vào cổng | Người soạn | Must Have | FR-GAT-04 đến 07 |
| UC-4.2 | Ký duyệt hoặc trả lại | Người ký | Must Have | FR-GAT-08 đến 13 |
| UC-4.3 | Xem lịch sử hồ sơ ký | Mọi quyền | Must Have | FR-GAT-14 |
| UC-4.4 | Chạy cổng trong CI | CI | Must Have | FR-GAT-15 |
| UC-5.1 | Xuất bản tài liệu | Mọi quyền | Must Have | FR-PUB-01 đến 05 |
| UC-5.2 | Dịch và đồng bộ bản dịch | Người soạn | Must Have | FR-PUB-06, FR-PUB-07, FR-PUB-10 |
| UC-5.3 | Chọn gói miền và ngôn ngữ giao diện | Quản trị dự án, mọi quyền | Must Have | FR-PUB-08, FR-PUB-09 |
| UC-6.1 | Tạo yêu cầu thay đổi | Người soạn | Must Have | FR-CHG-01 đến 03 |
| UC-6.2 | Duyệt yêu cầu thay đổi | Người ký | Must Have | FR-CHG-04 đến 06 |
| UC-6.3 | Theo dõi và đóng yêu cầu thay đổi | Người soạn | Must Have | FR-CHG-07 đến 09 |
| UC-7.1 | Cấu hình kết nối Claude | Quản trị dự án | Must Have | FR-AIC-01 đến 04 |
| UC-7.2 | Chạy tác tử | Người soạn | Must Have | FR-AIC-05, FR-AIC-10 |
| UC-7.3 | Theo dõi và dừng tác tử | Người soạn | Must Have | FR-AIC-06 |
| UC-7.4 | Xem báo cáo thời gian và chi phí | Mọi quyền | Should Have | FR-AIC-07 đến 09 |
| UC-8.1 | Chạy bộ đề đánh giá | Người soạn, CI | Must Have | FR-EVL-01 đến 04 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-1.1 |
| Name | Tạo dự án |
| Description | Là Quản trị dự án, tôi muốn tạo một dự án gắn với một repo git để bắt đầu giai đoạn 1 |
| Actor(s) | Quản trị dự án |
| Priority | Must Have |
| Trigger | Người dùng bấm "Tạo dự án" trên SCR-02 |
| Pre-Condition(s) | Người dùng có quyền Quản trị dự án; thư mục repo đã tồn tại trên máy cài đặt |
| Post-Condition(s) | Dự án có trong danh sách; repo có cấu trúc thư mục cố định và tệp cấu hình dự án; cổng 1 ở Đang soạn, cổng 2 đến 8 ở Chưa mở |
| Basic Flow | 1. Người dùng mở SCR-03. 2. Người dùng nhập mã, tên, mô tả, đường dẫn repo, chọn gói miền, ngôn ngữ gốc. 3. Người dùng bấm "Tạo". 4. Hệ thống kiểm tra dữ liệu và kiểm tra repo theo FR-PRJ-02. 5. Hệ thống tạo cấu trúc thư mục và tệp cấu hình, commit vào repo. 6. Hệ thống mở SCR-04 của dự án mới |
| Alternative Flow | 4a. Repo đã có cấu trúc thư mục của SDLC Studio và chưa thuộc dự án nào trong bản cài đặt này: hệ thống hỏi người dùng có mở lại dự án từ repo hay không; nếu có thì đọc trạng thái từ repo (NFR-20) và bỏ qua bước 5 |
| Exception Flow | 4b. Mã dự án trùng: ERR-PRJ-01. 4c. Đường dẫn không tồn tại hoặc không phải repo git: ERR-PRJ-02. 4d. Repo đã thuộc dự án khác: ERR-PRJ-03. 5a. Không ghi được vào repo: ERR-PRJ-04, không tạo dự án |
| Business Rules | BR-COR-09 |
| Non-Functional Requirement | NFR-12, NFR-15 |

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-4.1 |
| Name | Nộp vào cổng |
| Description | Là Người soạn, tôi muốn nộp tài liệu của giai đoạn vào cổng để máy kiểm và tác tử review chạy trước khi trình ký |
| Actor(s) | Người soạn; Claude |
| Priority | Must Have |
| Trigger | Người soạn bấm "Nộp vào cổng" trên SCR-06 |
| Pre-Condition(s) | Cổng ở Đang soạn, Máy kiểm không đạt hoặc Mở lại; không có cổng phía trước ở Mở lại (BR-COR-07); không có tác tử đang chạy trên giai đoạn |
| Post-Condition(s) | Có một lần nộp mới gắn với mã commit hiện tại, kèm kết quả từng CHK; cổng ở Máy kiểm không đạt hoặc Chờ ký |
| Basic Flow | 1. Người soạn bấm "Nộp vào cổng". 2. Hệ thống ghi mã commit hiện tại của repo. 3. Hệ thống chạy CHK-COR-01 đến 11, CHK của giai đoạn và CHK bổ sung của gói miền. 4. Hệ thống lưu kết quả từng CHK. 5. Không có CHK Chặn không đạt: hệ thống chạy tác tử review trong phiên riêng. 6. Hệ thống lưu danh sách điểm gắn cờ, chuyển cổng và tài liệu sang Chờ ký, mở SCR-11 |
| Alternative Flow | 5a. Tác tử review không gắn cờ điểm nào: danh sách rỗng, cổng vẫn sang Chờ ký |
| Exception Flow | 1a. Có cổng phía trước ở Mở lại: ERR-GAT-06. 3a. Có CHK Chặn không đạt: cổng sang Máy kiểm không đạt, mở SCR-10, kết thúc. 5b. Phiên review lỗi kết nối: ERR-AIC-05; cổng giữ trạng thái trước bước 5; người soạn bấm chạy lại review mà không phải chạy lại CHK nếu mã commit chưa đổi |
| Business Rules | BR-COR-02, BR-COR-03, BR-COR-07, BR-COR-08 |
| Non-Functional Requirement | NFR-04, NFR-11 |

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-4.2 |
| Name | Ký duyệt hoặc trả lại |
| Description | Là Người ký, tôi muốn xem tài liệu, kết quả máy kiểm và điểm gắn cờ rồi duyệt hoặc trả lại, để việc chuyển giai đoạn có hồ sơ |
| Actor(s) | Người ký |
| Priority | Must Have |
| Trigger | Người ký mở SCR-11 của một cổng ở Chờ ký |
| Pre-Condition(s) | Cổng ở Chờ ký; người dùng có quyền Người ký và giữ một vai trò ký mà cổng yêu cầu và vai trò đó chưa ký ở lần nộp này |
| Post-Condition(s) | Duyệt: có một hồ sơ ký mới trong repo. Trả lại: tài liệu về Nháp hoặc Cần cập nhật như trước lần nộp, cổng về Đang soạn hoặc Mở lại, có bản ghi lý do |
| Basic Flow | 1. Hệ thống hiển thị tài liệu, kết quả từng CHK, danh sách điểm gắn cờ. 2. Người ký chọn cách xử lý cho từng điểm gắn cờ: Đã sửa, Chấp nhận, Không áp dụng. 3. Người ký chọn vai trò ký và bấm "Duyệt". 4. Hệ thống kiểm tra mã commit của repo trùng mã commit của lần nộp. 5. Hệ thống ghi hồ sơ ký thành tệp và commit. 6. Hệ thống kiểm tra đủ chữ ký; đủ thì chuyển tài liệu và cổng sang Đã ký, mở giai đoạn sau |
| Alternative Flow | 3a. Người ký bấm "Trả lại" và nhập lý do: hệ thống lưu lý do, chuyển trạng thái, kết thúc. 6a. Chưa đủ chữ ký: cổng giữ Chờ ký, hiển thị vai trò ký còn thiếu |
| Exception Flow | 3b. Còn điểm gắn cờ chưa có cách xử lý: ERR-GAT-04. 3c. Trả lại không có lý do: ERR-GAT-03. 3d. Người dùng không giữ vai trò ký mà cổng yêu cầu: ERR-GAT-05. 4a. Mã commit đã đổi: ERR-GAT-07, áp dụng FR-GAT-16 |
| Business Rules | BR-COR-03, BR-COR-04 |
| Non-Functional Requirement | NFR-06, NFR-15 |

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-6.1 |
| Name | Tạo yêu cầu thay đổi |
| Description | Là Người soạn, tôi muốn ghi một yêu cầu thay đổi trỏ tới các mã bị đổi để biết mọi tài liệu và cổng bị ảnh hưởng |
| Actor(s) | Người soạn |
| Priority | Must Have |
| Trigger | Người dùng bấm "Tạo CR" trên SCR-15, hoặc bấm "Tạo CR" từ một mã trên SCR-14, hoặc từ màn hình của giai đoạn (SRS-02 đến SRS-05) |
| Pre-Condition(s) | Có ít nhất một tài liệu ở Đã ký |
| Post-Condition(s) | CR ở trạng thái Mới với danh sách tác động đã lưu |
| Basic Flow | 1. Người dùng nhập tiêu đề, mô tả, chọn ít nhất một mã bị thay đổi. 2. Hệ thống duyệt chuỗi truy vết theo hai chiều từ từng mã đã chọn và lập danh sách tác động gồm tài liệu, mục, mã, cổng, nhóm theo giai đoạn. 3. Người dùng xem danh sách; thêm hoặc bớt dòng và ghi lý do cho từng dòng thêm, bớt. 4. Người dùng bấm "Gửi duyệt". 5. Hệ thống cấp mã CR, lưu CR vào repo |
| Alternative Flow | 2a. Mã đã chọn không có liên kết nào: danh sách chỉ gồm tài liệu chứa mã đó |
| Exception Flow | 1a. Không chọn mã nào: ERR-CHG-01. 3a. Thêm hoặc bớt dòng không có lý do: ERR-CHG-02 |
| Business Rules | BR-COR-06, BR-COR-07 |
| Non-Functional Requirement | NFR-15 |

## 4. Yêu cầu chức năng

### 4.1. Chức năng 1: quản lý dự án và người dùng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-PRJ-01 | Hệ thống cho Quản trị dự án tạo dự án với các trường: mã, tên, mô tả, mức rủi ro, gói miền, ngôn ngữ gốc, đường dẫn repo git | BRQ-COR-21 | Bắt buộc | 0 |
| FR-PRJ-02 | Khi tạo dự án, hệ thống kiểm tra đường dẫn repo: tồn tại, là repo git, có quyền ghi, và không thuộc dự án nào khác (BR-COR-09, API-02) | BRQ-COR-21 | Bắt buộc | 0 |
| FR-PRJ-03 | Khi tạo dự án, hệ thống tạo cấu trúc thư mục cố định ở mục 6.2 trong repo và commit | BRQ-COR-25 | Bắt buộc | 0 |
| FR-PRJ-04 | Hệ thống hiển thị danh sách dự án mà người dùng có quyền, mỗi dòng gồm mã, tên, giai đoạn đang làm, trạng thái cổng của giai đoạn đó | BRQ-COR-24 | Bắt buộc | 0 |
| FR-PRJ-05 | Màn hình tổng quan dự án hiển thị 8 giai đoạn, trạng thái cổng của từng giai đoạn, tỷ lệ truy vết của từng cặp tầng theo BR-COR-21, và số CR ở trạng thái Mới, Đã duyệt, Đang thực hiện | BRQ-COR-23 | Bắt buộc | 0 |
| FR-PRJ-06 | Quản trị dự án gán cho từng người, theo từng dự án, một hoặc nhiều quyền hệ thống và một hoặc nhiều vai trò ký | BRQ-COR-22 | Bắt buộc | 0 |
| FR-PRJ-07 | Hệ thống chỉ cho phép một thao tác khi người dùng có quyền tương ứng trong ma trận quyền ở mục 4.9; thao tác bị từ chối trả ERR-PRJ-05 | BRQ-COR-22 | Bắt buộc | 0 |
| FR-PRJ-08 | Ở Pha 0, hệ thống chạy với một người dùng cục bộ được tạo ở lần chạy đầu trên SCR-01; người dùng này có đủ 4 quyền hệ thống và mọi vai trò ký (chờ xác nhận, Open item 23) | BRQ-COR-22 | Bắt buộc | 0 |
| FR-PRJ-09 | Quản trị dự án sửa tên, mô tả và các tham số ở mục 11.2 của SRS tổng quan. Mã dự án, đường dẫn repo và gói miền không sửa được sau khi tạo | BRQ-COR-21 | Bắt buộc | 0 |
| FR-PRJ-10 | Quản trị dự án chọn mức rủi ro Thấp, Trung bình hoặc Cao. Mức rủi ro quyết định cổng nào bắt buộc và mỗi cổng cần vai trò ký nào. Trước Pha 4, hệ thống dùng một mức với đủ 8 cổng (chờ xác nhận, Open item 22) | BRQ-COR-42 | Nên có | 4 |

### 4.2. Chức năng 2: quản lý tài liệu và hệ mã

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-DOC-01 | Hệ thống lưu mỗi tài liệu thành tệp nguồn có cấu trúc trong repo của dự án, đúng thư mục của giai đoạn theo mục 6.2 (định dạng tệp: chờ xác nhận, Open item 21) | BRQ-COR-25 | Bắt buộc | 0 |
| FR-DOC-02 | Hệ thống hiển thị tài liệu trên web theo mục, kèm mục lục, mã định danh của từng mục, sơ đồ, số phiên bản, trạng thái và ngôn ngữ | BRQ-COR-26 | Bắt buộc | 0 |
| FR-DOC-03 | Người soạn sửa từng mục trên web. Mỗi lần lưu, hệ thống tạo đúng một commit ghi người sửa và thời điểm. Nếu tệp đã đổi từ lúc mở, hệ thống từ chối lưu với ERR-DOC-02 | BRQ-COR-26 | Bắt buộc | 0 |
| FR-DOC-04 | Hệ thống quản lý trạng thái tài liệu và chỉ cho phép các chuyển trạng thái ở mục 2.3 | BRQ-COR-27 | Bắt buộc | 1 |
| FR-DOC-05 | Khi người soạn hoặc tác tử thêm một mục cần mã, hệ thống cấp mã kế tiếp theo định dạng của loại mã và nhóm; số kế tiếp là số lớn nhất từng cấp trong dự án cộng 1, kể cả số của mục đã bỏ | BRQ-COR-28 | Bắt buộc | 0 |
| FR-DOC-06 | Khi người soạn bỏ một mục có mã, hệ thống giữ mục với ghi chú "Không áp dụng" và bắt buộc nhập lý do (BR-COR-05) | BRQ-COR-28 | Bắt buộc | 0 |
| FR-DOC-07 | Mỗi tài liệu có số phiên bản dạng M.n và bảng ghi nhận thay đổi 6 cột. Khi tài liệu được nộp vào cổng, hệ thống tăng số phiên bản theo BR-S2-06 và thêm một dòng vào bảng, kèm mã CR nếu có, trong một commit trước khi chạy các kiểm tra; số phiên bản đó có hiệu lực khi đủ chữ ký. Bị trả lại rồi nộp lại thì không tăng thêm | BRQ-COR-29 | Bắt buộc | 1 |
| FR-DOC-08 | Hệ thống hiển thị khác biệt giữa hai phiên bản của một tài liệu theo từng mục: mục thêm, mục bỏ, mục sửa kèm nội dung cũ và mới | BRQ-COR-30 | Nên có | 1 |
| FR-DOC-09 | Hệ thống nhận biết ba trạng thái thông tin trong nội dung: đã xác nhận, "(đề xuất)", "(chờ xác nhận, Open item n)", và liệt kê các điểm mở của tài liệu | BRQ-COR-27 | Bắt buộc | 1 |

### 4.3. Chức năng 3: truy vết

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-TRC-01 | Bộ kiểm tra truy vết đọc mọi tệp nguồn trong repo và lập chỉ mục: mỗi mã được khai báo ở đâu, mỗi mã được tham chiếu ở đâu, mỗi liên kết nối hai mã nào | BRQ-COR-31 | Bắt buộc | 0 |
| FR-TRC-02 | Bộ kiểm tra báo 4 loại vi phạm: mã sai định dạng, mã trùng, tham chiếu tới mã không tồn tại, mã mồ côi; và tính tỷ lệ phủ của từng cặp tầng theo BR-COR-21 | BRQ-COR-32 | Bắt buộc | 0 |
| FR-TRC-03 | Mỗi vi phạm gồm: loại vi phạm, mã, tài liệu, vị trí (mục và dòng trong tệp nguồn) | BRQ-COR-32 | Bắt buộc | 0 |
| FR-TRC-04 | Bộ kiểm tra chạy được từ web và từ dòng lệnh (API-03) và cho cùng danh sách vi phạm trên cùng một commit | BRQ-COR-31 | Bắt buộc | 0 |
| FR-TRC-05 | Hệ thống chạy bộ kiểm tra sau mỗi lần lưu tài liệu trên web và hiển thị số vi phạm theo loại trên SCR-07 | BRQ-COR-31 | Bắt buộc | 0 |
| FR-TRC-06 | Màn hình ma trận truy vết hiển thị các tầng BO, BRQ, FR và NFR, BR, SCR, API, TC, DEF, REL, UG; lọc theo mã, theo giai đoạn, theo trạng thái thiếu liên kết | BRQ-COR-33 | Bắt buộc | 1 |
| FR-TRC-07 | Từ một mã bất kỳ, hệ thống hiển thị mọi mã nối với nó ở tầng trên và tầng dưới, kèm tài liệu và mục chứa từng mã | BRQ-COR-34 | Bắt buộc | 1 |
| FR-TRC-08 | Hệ thống xuất ma trận truy vết đang hiển thị ra XLSX và HTML | BRQ-COR-33 | Bắt buộc | 1 |

### 4.4. Chức năng 4: cổng, review và ký duyệt

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-GAT-01 | Hệ thống quản lý trạng thái của 8 cổng và chỉ cho phép các chuyển trạng thái ở mục 2.3 | BRQ-COR-35 | Bắt buộc | 1 |
| FR-GAT-02 | Hệ thống mở một giai đoạn khi điều kiện của BR-COR-01 và BR-COR-25 thỏa; giai đoạn chưa mở không chạy được tác tử soạn | BRQ-COR-35 | Bắt buộc | 1 |
| FR-GAT-03 | Mỗi CHK có mã, mô tả, loại (Chặn, Gắn cờ, Thống kê) và kết quả. CHK loại Chặn chỉ dùng kiểm tra tất định, không gọi mô hình AI | BRQ-COR-36 | Bắt buộc | 1 |
| FR-GAT-04 | Khi người soạn nộp vào cổng, hệ thống chạy mọi CHK dùng chung, CHK của giai đoạn và CHK bổ sung của gói miền trên commit hiện tại, và lưu lần nộp cùng kết quả từng CHK | BRQ-COR-35, BRQ-COR-36 | Bắt buộc | 1 |
| FR-GAT-05 | Khi có CHK Chặn không đạt, hệ thống hiển thị từng vi phạm kèm vị trí và không cho trình ký. Hệ thống không có chức năng bỏ qua CHK Chặn (BR-COR-02) | BRQ-COR-36 | Bắt buộc | 1 |
| FR-GAT-06 | Khi không có CHK Chặn không đạt, hệ thống chạy tác tử review trong một phiên riêng. Phiên này chỉ nhận tài liệu được nộp và đầu vào của giai đoạn, không nhận lịch sử hội thoại của phiên soạn | BRQ-COR-37 | Bắt buộc | 1 |
| FR-GAT-07 | Kết quả review là danh sách điểm gắn cờ, mỗi điểm gồm vị trí, nội dung và mã CHK loại Gắn cờ liên quan. Điểm gắn cờ không làm cổng bị chặn và không làm cổng được duyệt | BRQ-COR-37 | Bắt buộc | 1 |
| FR-GAT-08 | Người ký duyệt hoặc trả lại trên web. Trả lại bắt buộc có lý do | BRQ-COR-38 | Bắt buộc | 1 |
| FR-GAT-09 | Trước khi duyệt, người ký chọn một cách xử lý cho từng điểm gắn cờ: Đã sửa, Chấp nhận, Không áp dụng (BR-COR-03) | BRQ-COR-39 | Bắt buộc | 1 |
| FR-GAT-10 | Mỗi lần duyệt, hệ thống ghi một hồ sơ ký gồm: người ký, vai trò ký, thời điểm, mã commit của tài liệu, phiên bản tài liệu, kết quả từng CHK, danh sách điểm gắn cờ và cách xử lý từng điểm | BRQ-COR-39 | Bắt buộc | 1 |
| FR-GAT-11 | Hệ thống lưu hồ sơ ký thành tệp trong repo. Hệ thống không có chức năng sửa hoặc xóa hồ sơ ký; ký lại tạo hồ sơ mới | BRQ-COR-40 | Bắt buộc | 1 |
| FR-GAT-12 | Khi người ký trùng với người đã tạo commit nội dung gần nhất của tài liệu, hệ thống ghi "người soạn và người ký là một" vào hồ sơ ký và hiển thị trên SCR-12 | BRQ-COR-41 | Bắt buộc | 1 |
| FR-GAT-13 | Khi mọi vai trò ký mà cổng yêu cầu đã có hồ sơ ký trên cùng một lần nộp, hệ thống chuyển tài liệu và cổng sang Đã ký và mở các giai đoạn sau theo BR-COR-01 (BR-COR-26) | BRQ-COR-35, BRQ-COR-38 | Bắt buộc | 1 |
| FR-GAT-14 | Hệ thống hiển thị lịch sử hồ sơ ký của từng cổng và truy xuất được theo mã dự án, mã cổng, phiên bản tài liệu | BRQ-COR-40 | Bắt buộc | 1 |
| FR-GAT-15 | Lệnh chạy cổng (API-04) chạy mọi CHK loại Chặn và Thống kê của một cổng trên commit hiện tại, không chạy tác tử review, và trả mã thoát theo NFR-04 | BRQ-COR-36 | Bắt buộc | 1 |
| FR-GAT-16 | Khi mã commit gần nhất chạm tới tệp nguồn của một tài liệu khác mã commit ghi trong lần nộp hoặc hồ sơ ký có hiệu lực, hệ thống áp dụng BR-COR-04: tài liệu về Nháp, cổng về Đang soạn, hồ sơ ký được đánh dấu hết hiệu lực. Thay đổi theo CR Đã duyệt không thuộc trường hợp này | BRQ-COR-27, BRQ-COR-40 | Bắt buộc | 1 |
| FR-GAT-17 | Hệ thống tính tỷ lệ qua cổng ngay lần nộp đầu theo BR-COR-23 cho từng cổng và cho cả dự án, hiển thị trên SCR-18 | BRQ-COR-36 | Bắt buộc | 1 |

### 4.5. Chức năng 5: xuất bản, song ngữ và gói miền

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-PUB-01 | Hệ thống xuất một tài liệu ra DOCX và HTML theo template của gói miền, từ tệp nguồn tại một commit xác định | BRQ-COR-43 | Bắt buộc | 1 |
| FR-PUB-02 | Hệ thống xuất bảng đặc tả (bảng FR, BR, API, test case) và ma trận ra XLSX | BRQ-COR-43 | Bắt buộc | 1 |
| FR-PUB-03 | Mỗi bản xuất ghi số phiên bản, trạng thái tài liệu, ngôn ngữ và mã commit nguồn ở trang đầu hoặc trang tính đầu | BRQ-COR-43 | Bắt buộc | 1 |
| FR-PUB-04 | Bản xuất của tài liệu chưa ở Đã ký mang nhãn "Bản nháp" trên mọi trang (DOCX), mọi trang tính (XLSX) và đầu trang (HTML) | BRQ-COR-44 | Bắt buộc | 1 |
| FR-PUB-05 | Hệ thống không có chức năng nhập bản xuất đã sửa tay vào nguồn; mỗi lần xuất sinh lại toàn bộ tệp từ nguồn | BRQ-COR-43 | Bắt buộc | 1 |
| FR-PUB-06 | Mỗi tài liệu có bản tiếng Việt và bản tiếng Anh. Người soạn chọn một bản làm bản gốc; hệ thống chạy tác tử dịch để tạo bản còn lại và đánh dấu đó là bản dịch | BRQ-COR-45 | Bắt buộc | 1 |
| FR-PUB-07 | Khi một mục của bản gốc thay đổi, hệ thống đánh dấu mục tương ứng của bản dịch là "chưa cập nhật" cho tới khi mục đó được dịch lại hoặc được người soạn xác nhận không cần đổi (BR-COR-08) | BRQ-COR-46 | Bắt buộc | 1 |
| FR-PUB-08 | Gói miền cung cấp: template của từng loại tài liệu, bảng thuật ngữ có cặp Việt, Anh, danh mục từ mơ hồ, danh sách CHK bổ sung. Quản trị dự án chọn gói miền khi tạo dự án | BRQ-COR-47 | Bắt buộc | 1 |
| FR-PUB-09 | Giao diện web hiển thị bằng tiếng Việt hoặc tiếng Anh theo lựa chọn của từng người dùng; lựa chọn được giữ giữa các lần dùng | BRQ-COR-48 | Bắt buộc | 1 |
| FR-PUB-10 | Tác tử dịch nhận bảng thuật ngữ của gói miền làm đầu vào bắt buộc; mã định danh, số liệu và tên riêng giữ nguyên giữa hai bản | BRQ-COR-45 | Bắt buộc | 1 |

### 4.6. Chức năng 6: yêu cầu thay đổi

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-CHG-01 | Người soạn tạo CR với tiêu đề, mô tả và ít nhất một mã bị thay đổi. Hệ thống cấp mã CR-nn; pha 1 cho BRD, SRS, pha 4 đủ 8 giai đoạn | BRQ-COR-49 | Bắt buộc | 1 |
| FR-CHG-02 | Hệ thống duyệt chuỗi truy vết theo hai chiều từ từng mã bị thay đổi và lập danh sách tác động gồm tài liệu, mục, mã, cổng | BRQ-COR-50 | Bắt buộc | 1 |
| FR-CHG-03 | Hệ thống hiển thị danh sách tác động theo giai đoạn. Người dùng thêm hoặc bớt dòng; mỗi dòng thêm, bớt bắt buộc có lý do và được đánh dấu là sửa tay | BRQ-COR-50 | Bắt buộc | 1 |
| FR-CHG-04 | Người ký của tài liệu chứa mã bị thay đổi duyệt hoặc từ chối CR; từ chối bắt buộc có lý do | BRQ-COR-49 | Bắt buộc | 1 |
| FR-CHG-05 | Khi CR được duyệt, hệ thống chuyển mọi tài liệu Đã ký trong danh sách tác động sang Cần cập nhật và mọi cổng chứa tài liệu đó sang Mở lại (BR-COR-06, BR-COR-07) | BRQ-COR-49 | Bắt buộc | 1 |
| FR-CHG-06 | Khi một cổng ở Mở lại, hệ thống từ chối lần nộp vào mọi cổng phía sau nó với ERR-GAT-06; nội dung đang soạn ở giai đoạn sau được giữ nguyên | BRQ-COR-49 | Bắt buộc | 1 |
| FR-CHG-07 | Khi một tài liệu trong danh sách tác động được ký lại, hệ thống ghi mã CR vào dòng mới của bảng ghi nhận thay đổi | BRQ-COR-49 | Bắt buộc | 1 |
| FR-CHG-08 | Hệ thống chuyển CR sang Đã đóng khi mọi cổng bị mở lại bởi CR đó đã về Đã ký | BRQ-COR-49 | Bắt buộc | 1 |
| FR-CHG-09 | Hệ thống hiển thị danh sách CR, lọc theo trạng thái: Mới, Đã duyệt, Đang thực hiện, Đã đóng, Từ chối | BRQ-COR-51 | Bắt buộc | 1 |

### 4.7. Chức năng 7: kết nối Claude, tác tử và chi phí

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-AIC-01 | Quản trị dự án cấu hình kết nối Claude theo một trong hai cách: tài khoản thuê bao hoặc khóa API. Với cả hai cách, hệ thống chạy Claude Code nguyên bản do người dùng cài (ADR-006 của TSD) (API-01) | BRQ-COR-52 | Bắt buộc | 0 |
| FR-AIC-02 | Hệ thống kiểm tra kết nối khi lưu cấu hình và khi người dùng bấm "Kiểm tra", và báo kết quả: thành công, sai thông tin xác thực, hết hạn mức, không kết nối được | BRQ-COR-52 | Bắt buộc | 0 |
| FR-AIC-03 | Hệ thống lưu khóa API ở ngoài repo; sau khi nhập, màn hình chỉ hiển thị 4 ký tự cuối. Với cách thuê bao, hệ thống không lưu thông tin đăng nhập hay mã phiên: người dùng đăng nhập trong Claude Code và Claude Code tự giữ phiên đăng nhập | BRQ-COR-53 | Bắt buộc | 0 |
| FR-AIC-04 | Quản trị dự án chọn mô hình Claude cho tác tử soạn và tác tử review của từng giai đoạn, từ danh sách mô hình đã cấu hình | BRQ-COR-54 | Nên có | 1 |
| FR-AIC-05 | Hệ thống chạy tác tử của một giai đoạn với đầu vào là skill của gói giai đoạn và các tài liệu Đã ký mà giai đoạn đó cần. Trên một giai đoạn của một dự án chỉ có tối đa một tác tử soạn chạy tại một thời điểm (BR-COR-27) | BRQ-COR-55 | Bắt buộc | 1 |
| FR-AIC-06 | Hệ thống hiển thị tiến độ của tác tử đang chạy: bước hiện tại, tệp đã ghi, thời gian đã chạy. Người soạn dừng được tác tử; sau khi dừng, repo không còn tệp dở chưa commit trong thư mục tài liệu | BRQ-COR-55 | Bắt buộc | 1 |
| FR-AIC-07 | Hệ thống ghi cho mỗi lần chạy tác tử: giai đoạn, loại tác tử, mô hình, thời điểm bắt đầu và kết thúc, lượng sử dụng, kết quả (hoàn thành, bị dừng, lỗi). Dữ liệu được ghi từ Pha 1 (chủ sản phẩm đã chốt ngày 28/11/2026); báo cáo chi phí ở Pha 3 | BRQ-COR-56 | Nên có | 1 |
| FR-AIC-08 | Với kết nối API, hệ thống quy lượng sử dụng ra chi phí theo bảng giá do người dùng cấu hình (BR-COR-22). Với kết nối thuê bao, hệ thống chỉ báo lượng sử dụng, không quy ra tiền | BRQ-COR-56 | Nên có | 3 |
| FR-AIC-09 | Báo cáo dự án tổng hợp thời gian chạy tác tử, lượng sử dụng và chi phí theo giai đoạn và theo loại tác tử | BRQ-COR-57 | Nên có | 3 |
| FR-AIC-10 | Hệ thống chỉ gọi mô hình có trong danh sách mô hình đã cấu hình, và ghi một dòng nhật ký cho mỗi lần gọi gồm thời điểm, mô hình, giai đoạn, lần chạy; nhật ký không chứa nội dung tài liệu | BRQ-COR-52 | Bắt buộc | 0 |
| FR-AIC-11 | Nội dung skill không chứa tên mô hình và cách kết nối; hai giá trị này được truyền vào khi chạy | BRQ-COR-54 | Bắt buộc | 1 |

### 4.8. Chức năng 8: bộ đề đánh giá

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-EVL-01 | Bộ đề đánh giá gồm các dự án mẫu; mỗi dự án mẫu có đầu vào, đáp án và danh sách lỗi cài sẵn (mã mồ côi, mã trùng, tham chiếu tới mã không tồn tại, yêu cầu thiếu test case) | BRQ-COR-58 | Bắt buộc | 0 |
| FR-EVL-02 | Lệnh chạy bộ đề (API-05) chạy mọi dự án mẫu và báo theo từng giai đoạn: tỷ lệ lỗi cài sẵn được phát hiện và tỷ lệ tác động của CR được liệt kê đúng theo BR-COR-24 | BRQ-COR-59 | Bắt buộc | 1 (Pha 0: phần lỗi truy vết) |
| FR-EVL-03 | Hệ thống lưu kết quả mỗi lần chạy bộ đề kèm phiên bản skill và mô hình, và hiển thị so sánh giữa các lần chạy trên SCR-23 | BRQ-COR-59 | Bắt buộc | 1 |
| FR-EVL-04 | Bộ đề chỉ chứa dữ liệu mẫu (NFR-02) | BRQ-COR-58 | Bắt buộc | 0 |

### 4.9. Ma trận quyền

| Thao tác | Quản trị dự án | Người soạn | Người ký | Người xem |
|---|---|---|---|---|
| Tạo, cấu hình dự án; gán vai trò; cấu hình kết nối Claude | Có | Không | Không | Không |
| Chạy và dừng tác tử; sửa tài liệu; nộp vào cổng | Không | Có | Không | Không |
| Tạo CR; sửa danh sách tác động | Không | Có | Có | Không |
| Duyệt, trả lại tại cổng; duyệt, từ chối CR | Không | Không | Có, theo vai trò ký | Không |
| Xem tài liệu, ma trận truy vết, hồ sơ cổng, báo cáo; xuất bản | Có | Có | Có | Có |
| Chạy kiểm tra truy vết, chạy bộ đề đánh giá | Có | Có | Không | Không |

## 5. Quy tắc nghiệp vụ

BR-COR-01 đến BR-COR-09 giữ nguyên mã và nội dung ở mục 6 của BRD-00; đó là nơi gốc. Bảng dưới chỉ ghi phần SRS làm rõ và các quy tắc bổ sung.

| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-COR-01 | Mở giai đoạn (làm rõ) | "Giai đoạn đứng ngay trước" của từng giai đoạn: GĐ2 là GĐ1; GĐ3 và GĐ4 là GĐ2; GĐ5 là GĐ3 và GĐ4; GĐ7 là GĐ6. Giai đoạn 6 và 8 theo BR-COR-25 | Thay cho cách đọc sơ đồ 6.1 của BRD tổng quan ở hai giai đoạn 6 và 8 |
| BR-COR-04 | Hiệu lực chữ ký (làm rõ) | Phạm vi so sánh là các tệp nguồn của tài liệu thuộc cổng, ở cả hai ngôn ngữ. Commit chỉ thêm hồ sơ ký, kết quả lần nộp hoặc bản ghi lần chạy không tính là thay đổi | Thực hiện bởi FR-GAT-16 |

Quy tắc bổ sung của SRS-00:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-COR-21 | Tỷ lệ phủ giữa hai tầng | Phạm vi: mọi cặp tầng ở sơ đồ 6.2 của BRD tổng quan. Tỷ lệ phủ = A ÷ B × 100, với B là số mã còn hiệu lực ở tầng trên thuộc phạm vi đang xét, A là số mã trong B có ít nhất một liên kết tới tầng dưới. Kết quả cắt bỏ tới 1 chữ số thập phân, không làm tròn lên. KHI B = 0 THÌ hiển thị "Không áp dụng" | Mã ghi "Không áp dụng" không tính vào B. Ví dụ: 41 BRQ, 39 BRQ có FR: 39 ÷ 41 × 100 = 95,12, hiển thị 95,1 %. Ví dụ biên: 1.999 trên 2.000 = 99,95, hiển thị 99,9 %, không hiển thị 100 % |
| BR-COR-22 | Quy chi phí của kết nối API | Phạm vi: lần chạy dùng kết nối API. Chi phí = token vào ÷ 1.000.000 × đơn giá vào + token ra ÷ 1.000.000 × đơn giá ra, với đơn giá của mô hình tại thời điểm chạy trong bảng giá do người dùng cấu hình. KHI mô hình chưa có đơn giá THÌ chi phí để trống và lần chạy được đánh dấu "chưa có đơn giá" | Ví dụ với đơn giá giả định do người dùng nhập là 3,00 và 15,00 cho 1.000.000 token: 120.000 token vào và 30.000 token ra cho 0,12 × 3,00 + 0,03 × 15,00 = 0,36 + 0,45 = 0,81 đơn vị tiền |
| BR-COR-23 | Tỷ lệ qua cổng lần đầu | Phạm vi: một cổng hoặc cả dự án. KHI tính tỷ lệ qua cổng lần đầu THÌ tỷ lệ = C ÷ D × 100, với D là số tài liệu đã có ít nhất một lần nộp, C là số tài liệu trong D mà lần nộp đầu tiên không có CHK Chặn không đạt và không bị người ký trả lại. Cắt bỏ tới 1 chữ số thập phân | Ví dụ: 8 tài liệu đã nộp, 6 tài liệu qua ngay lần đầu: 6 ÷ 8 × 100 = 75,0 % |
| BR-COR-24 | Tỷ lệ tác động của CR được liệt kê đúng | Phạm vi: bộ đề đánh giá. KHI chấm một đề có CR THÌ tỷ lệ = E ÷ F × 100, với F là số dòng tác động trong đáp án, E là số dòng trong F có trong danh sách do hệ thống lập trước khi người dùng sửa tay. Số dòng hệ thống liệt kê mà đáp án không có được báo riêng là "số dòng thừa". Cắt bỏ tới 1 chữ số thập phân | Ví dụ: đáp án 12 dòng, hệ thống liệt kê 13 dòng trong đó 11 dòng trùng đáp án: 11 ÷ 12 × 100 = 91,66, hiển thị 91,6 %; số dòng thừa là 2 |
| BR-COR-25 | Mở giai đoạn 6 và giai đoạn 8 | Phạm vi: giai đoạn 6, 7, 8 của mọi dự án. KHI cổng 2 ở Đã ký THÌ phần thiết kế test của giai đoạn 6 mở. KHI cổng 5 ở Đã ký THÌ phần SIT và UAT của giai đoạn 6 mở. KHI cổng 6 ở Đã ký THÌ giai đoạn 7 và giai đoạn 8 cùng mở. KHI cổng 8 chưa ở Đã ký THÌ không nộp được vào cổng 7. NGOẠI LỆ: cổng không bắt buộc theo mức rủi ro được coi là Đã ký | Chủ sản phẩm đã chốt ngày 28/11/2026 |
| BR-COR-26 | Đủ chữ ký | Phạm vi: mọi cổng của dự án. KHI mọi vai trò ký mà cấu hình dự án yêu cầu cho cổng đã có hồ sơ ký trên cùng một lần nộp THÌ cổng đủ chữ ký. Một người giữ nhiều vai trò ký phải ký riêng cho từng vai trò | Mỗi hồ sơ ký ghi đúng một vai trò ký |
| BR-COR-27 | Một tác tử soạn trên một giai đoạn | Phạm vi: tác tử soạn tài liệu của mọi giai đoạn. KHI đã có một tác tử soạn đang chạy trên một giai đoạn của một dự án THÌ yêu cầu chạy tác tử soạn thứ hai trên giai đoạn đó bị từ chối với ERR-AIC-06 | Tránh hai phiên ghi đè tệp của nhau |

Ví dụ số máy kiểm tính lại được cho BR-COR-21, BR-COR-23, BR-COR-24 (BR-S2-21):

```sdlc-example
br: BR-COR-21
expression: A ÷ B × 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95,1"
```

```sdlc-example
br: BR-COR-23
expression: C ÷ D × 100
variables: {C: 6, D: 8}
rounding: truncate
decimals: 1
result: "75,0"
```

```sdlc-example
br: BR-COR-24
expression: E ÷ F × 100
variables: {E: 11, F: 12}
rounding: truncate
decimals: 1
result: "91,6"
```

## 6. Dữ liệu

### 6.1. Đối tượng và thuộc tính

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Dự án | Mã; tên; mô tả; mức rủi ro; gói miền và phiên bản gói; ngôn ngữ gốc; đường dẫn repo; ngày tạo | Mã: 3 đến 20 ký tự gồm chữ in hoa, chữ số, dấu gạch nối; duy nhất trong bản cài đặt. Tên: 1 đến 100 ký tự. Mức rủi ro: Thấp, Trung bình, Cao. Ngôn ngữ gốc: vi hoặc en |
| Người dùng | Tên hiển thị; định danh; ngôn ngữ giao diện | Định danh duy nhất |
| Phân vai | Người dùng; dự án; quyền hệ thống; vai trò ký | Mỗi người dùng có ít nhất một quyền hệ thống trên dự án |
| Tài liệu | Loại (BRD, SRS, TSD, DDD và các loại của giai đoạn 4 đến 8); giai đoạn; ngôn ngữ; bản gốc hay bản dịch; phiên bản; trạng thái; bảng ghi nhận thay đổi | Phiên bản dạng M.n; hai bản ngôn ngữ cùng phiên bản |
| Mã định danh | Mã; loại mã; tài liệu; mục; trạng thái (hiệu lực, không áp dụng); lý do không áp dụng | Duy nhất trong dự án; đúng định dạng của loại mã |
| Liên kết | Mã nguồn; mã đích; tài liệu và vị trí khai báo liên kết | Hai mã đều tồn tại |
| Lần nộp | Cổng; số thứ tự; mã commit; người nộp; thời điểm; kết quả tổng (đạt, không đạt) | Số thứ tự tăng dần theo cổng |
| Kết quả CHK | Lần nộp; mã CHK; loại; kết quả (đạt, không đạt, giá trị thống kê); danh sách vi phạm (mã, tài liệu, vị trí, mô tả) | |
| Điểm gắn cờ | Lần nộp; mã CHK liên quan; vị trí; nội dung; cách xử lý; người xử lý | Cách xử lý: Đã sửa, Chấp nhận, Không áp dụng |
| Hồ sơ ký | Cổng; lần nộp; người ký; vai trò ký; thời điểm; mã commit; phiên bản tài liệu; kết quả từng CHK; điểm gắn cờ và cách xử lý; cờ "người soạn và người ký là một"; hiệu lực | Không sửa, không xóa |
| CR | Mã; tiêu đề; mô tả; mã bị thay đổi; người tạo; trạng thái; người duyệt; lý do từ chối | Tiêu đề 1 đến 150 ký tự; ít nhất 1 mã bị thay đổi |
| Dòng tác động | CR; giai đoạn; tài liệu; mục; mã; cổng; nguồn (hệ thống, sửa tay); lý do sửa tay | Sửa tay bắt buộc có lý do |
| Lần chạy tác tử | Dự án; giai đoạn; loại tác tử (soạn, review, dịch và các loại riêng của giai đoạn); mô hình; cách kết nối; bắt đầu; kết thúc; token vào; token ra; chi phí; kết quả | Không lưu nội dung hội thoại trong repo |
| Kết nối Claude | Cách kết nối; thông tin xác thực; danh sách mô hình; bảng giá theo mô hình | Lưu ngoài repo |

### 6.2. Cấu trúc thư mục trong repo

Cấu trúc cố định (đề xuất; tên thư mục cụ thể chốt cùng Open item 21):

| Thư mục | Nội dung |
|---|---|
| `docs/BRD`, `docs/SRS`, `docs/TSD`, `docs/DDD` | Tệp nguồn tài liệu của giai đoạn 1, 2, 3 |
| `docs/UIUX`, `docs/TEST`, `docs/RELEASE`, `docs/OPS`, `docs/UG` | Tệp nguồn tài liệu của giai đoạn 4, 6, 7, 8 |
| `.sdlc/project` | Cấu hình dự án, người dùng và phân vai |
| `.sdlc/gates` | Lần nộp, kết quả CHK, điểm gắn cờ theo từng cổng |
| `.sdlc/signoffs` | Hồ sơ ký |
| `.sdlc/cr` | CR và danh sách tác động |
| `.sdlc/runs` | Bản ghi lần chạy tác tử |

Bản tiếng Việt và bản tiếng Anh của một tài liệu nằm cùng thư mục, phân biệt bằng hậu tố ngôn ngữ.

## 7. Màn hình

### 7.1. Danh sách màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền | Pha |
|---|---|---|---|---|---|
| SCR-01 | Thiết lập lần đầu | Tạo người dùng cục bộ, chọn ngôn ngữ giao diện | FR-PRJ-08, FR-PUB-09 | (lần chạy đầu) | 0 |
| SCR-02 | Danh sách dự án | Bảng dự án; nút tạo dự án | FR-PRJ-04 | Mọi quyền | 0 |
| SCR-03 | Tạo dự án | Biểu mẫu ở mục 7.2 | FR-PRJ-01 đến 03 | Quản trị dự án | 0 |
| SCR-04 | Tổng quan dự án | 8 ô giai đoạn kèm trạng thái cổng; tỷ lệ truy vết; số CR đang mở | FR-PRJ-05 | Mọi quyền | 0 |
| SCR-05 | Cấu hình dự án | Tên, mô tả, mức rủi ro, vai trò ký của từng cổng, tham số | FR-PRJ-09, FR-PRJ-10 | Quản trị dự án | 0 |
| SCR-06 | Không gian làm việc của giai đoạn | Đầu vào; nút chạy tác tử; danh sách tài liệu; trạng thái cổng; nút nộp vào cổng | FR-AIC-05, FR-GAT-02, FR-GAT-04 | Người soạn; người khác chỉ xem | 1 |
| SCR-07 | Xem và sửa tài liệu | Mục lục; nội dung theo mục; sửa mục; chuyển ngôn ngữ; dấu "chưa cập nhật" của bản dịch; số vi phạm truy vết | FR-DOC-02, FR-DOC-03, FR-DOC-05, FR-DOC-06, FR-DOC-09, FR-TRC-05, FR-PUB-06, FR-PUB-07 | Sửa: Người soạn | 0 |
| SCR-08 | So sánh phiên bản | Chọn hai phiên bản; khác biệt theo mục | FR-DOC-08 | Mọi quyền | 1 |
| SCR-09 | Xuất bản | Chọn tài liệu, ngôn ngữ, định dạng; tải tệp | FR-PUB-01 đến 05 | Mọi quyền | 1 |
| SCR-10 | Kết quả CHK | Danh sách CHK của lần nộp theo loại; từng vi phạm kèm liên kết tới vị trí | FR-GAT-03, FR-GAT-05 | Mọi quyền | 1 |
| SCR-11 | Ký duyệt | Tài liệu; kết quả CHK; điểm gắn cờ và cách xử lý; duyệt, trả lại | FR-GAT-07 đến 10, FR-GAT-12 | Người ký | 1 |
| SCR-12 | Lịch sử hồ sơ ký | Danh sách hồ sơ ký theo cổng; hiệu lực; cờ người soạn là người ký | FR-GAT-11, FR-GAT-12, FR-GAT-14 | Mọi quyền | 1 |
| SCR-13 | Ma trận truy vết | Bảng theo tầng; bộ lọc; xuất XLSX, HTML | FR-TRC-06, FR-TRC-08 | Mọi quyền | 1 |
| SCR-14 | Tra cứu theo mã | Ô nhập mã; mã tầng trên, tầng dưới; nút tạo CR từ mã | FR-TRC-07 | Mọi quyền | 1 |
| SCR-15 | Danh sách CR | Bảng CR; lọc theo trạng thái | FR-CHG-09 | Mọi quyền | 1 |
| SCR-16 | Chi tiết CR | Biểu mẫu ở mục 7.2; danh sách tác động; duyệt, từ chối | FR-CHG-01 đến 08 | Người soạn, Người ký | 1 |
| SCR-17 | Báo cáo thời gian và chi phí | Bảng theo giai đoạn và loại tác tử | FR-AIC-09 | Mọi quyền | 3 |
| SCR-18 | Báo cáo cổng | Tỷ lệ qua cổng lần đầu; số lần nộp; số lần trả lại theo cổng | FR-GAT-17 | Mọi quyền | 1 |
| SCR-19 | Người dùng và vai trò | Bảng người dùng; quyền hệ thống; vai trò ký | FR-PRJ-06, FR-PRJ-07 | Quản trị dự án | 0 |
| SCR-20 | Kết nối Claude | Biểu mẫu ở mục 7.2 | FR-AIC-01 đến 04, FR-AIC-08 | Quản trị dự án | 0 |
| SCR-21 | Gói miền | Gói đang dùng; template; bảng thuật ngữ; danh mục từ mơ hồ; CHK bổ sung | FR-PUB-08 | Xem: mọi quyền | 1 |
| SCR-22 | Tiến độ tác tử | Lần chạy đang chạy và đã chạy; bước hiện tại; nút dừng | FR-AIC-06, FR-AIC-07 | Dừng: Người soạn | 1 |
| SCR-23 | Bộ đề đánh giá | Kết quả từng lần chạy theo giai đoạn; so sánh giữa các lần | FR-EVL-02, FR-EVL-03 | Mọi quyền | 1 |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-01 Thiết lập lần đầu:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tên hiển thị | Văn bản | M | (trống) | 1 đến 100 ký tự; ghi vào hồ sơ ký và lịch sử thay đổi (FR-PRJ-08) |
| 2 | Thư điện tử | Văn bản | O | (trống) | 3 đến 254 ký tự, dạng tên@miền; dùng làm thư điện tử tác giả của commit (yêu cầu thay đổi số 10, 11) |
| 3 | Ngôn ngữ giao diện | Chọn một | M | Tiếng Việt | Tiếng Việt, tiếng Anh; đổi lại được ở mọi màn hình (FR-PUB-09) |

SCR-05 Cấu hình dự án, phần thông tin chung, vai trò ký và tham số (phần kích thước chụp ảnh ở mục 7.2 của SRS-04):

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tên dự án | Văn bản | M | Giá trị đang lưu | 1 đến 100 ký tự (FR-PRJ-09) |
| 2 | Mô tả | Văn bản nhiều dòng | O | Giá trị đang lưu | Tối đa 1.000 ký tự |
| 3 | Mức rủi ro | Danh sách chọn | M | Trung bình | Thấp, Trung bình, Cao; trước Pha 4 trường này chỉ để ghi nhận (FR-PRJ-10) |
| 4 | Vai trò ký của cổng 1 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Chủ sản phẩm | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 5 | Vai trò ký của cổng 2 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Đơn vị nghiệp vụ, Trưởng nhóm BA | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 6 | Vai trò ký của cổng 3 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Kiến trúc sư trưởng | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 7 | Vai trò ký của cổng 4 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Đơn vị nghiệp vụ, Trưởng thiết kế | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 8 | Vai trò ký của cổng 5 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Trưởng nhóm kỹ thuật | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 9 | Vai trò ký của cổng 6 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Trưởng nhóm kiểm thử, Đơn vị nghiệp vụ | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 10 | Vai trò ký của cổng 7 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Vận hành, An toàn thông tin | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 11 | Vai trò ký của cổng 8 | Văn bản, nhiều vai trò cách nhau bằng dấu phẩy | M | Vận hành, Đơn vị nghiệp vụ | Ít nhất 1 vai trò ký; mỗi tên vai trò 1 đến 50 ký tự; mặc định theo mục 10 của SRS chi tiết của giai đoạn (FR-PRJ-10) |
| 12 | Số ngày tối đa của tuổi số liệu | Số nguyên | M | 90 | Từ 1 đến 3.650; dùng cho BR-S1-21 |

SCR-07 Xem và sửa tài liệu, phần sửa mục:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Nội dung mục | Văn bản nhiều dòng (Markdown) | M khi sửa mục | Nội dung hiện tại của mục | Mã mới được cấp khi lưu (FR-DOC-05); tệp nguồn đã đổi từ lúc mở: ERR-DOC-02; tài liệu Đã ký không có CR Đã duyệt: ERR-DOC-03 |
| 2 | Lý do không áp dụng | Văn bản | M khi bỏ một mục có mã | (trống) | 5 đến 500 ký tự; trống: ERR-DOC-04 |

SCR-08 So sánh phiên bản:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tài liệu | Danh sách chọn | M | Tài liệu đang xem nếu mở từ SCR-07 | Chỉ tài liệu của dự án |
| 2 | Phiên bản cũ | Danh sách chọn | M | Phiên bản liền trước phiên bản mới | Phải khác phiên bản mới (FR-DOC-08) |
| 3 | Phiên bản mới | Danh sách chọn | M | Bản đang soạn | Một phiên bản đã ghi nhận hoặc bản đang soạn |

SCR-09 Xuất bản:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tài liệu | Chọn nhiều, tìm theo tên | M | Tài liệu đang xem nếu mở từ SCR-07 | Ít nhất 1 tài liệu |
| 2 | Ngôn ngữ | Chọn nhiều | M | Ngôn ngữ gốc của dự án | Tiếng Việt, tiếng Anh; ít nhất 1 |
| 3 | Định dạng | Chọn một | M | DOCX | DOCX, XLSX, HTML; XLSX chỉ cho bảng đặc tả và ma trận (FR-PUB-02); gói miền chưa có template: ERR-PUB-01 |

SCR-19 Người dùng và vai trò (lặp cho từng người dùng):

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Quyền hệ thống | Chọn nhiều | M | (trống) | Quản trị dự án, Người soạn, Người ký, Người xem; ít nhất 1 quyền (FR-PRJ-06) |
| 2 | Vai trò ký | Chọn nhiều | O | (trống) | Chỉ chọn trong các vai trò ký đã cấu hình cho các cổng trên SCR-05 |

SCR-03 Tạo dự án:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Mã dự án | Văn bản | M | (trống) | 3 đến 20 ký tự; chữ in hoa, chữ số, gạch nối; trùng: ERR-PRJ-01 |
| 2 | Tên dự án | Văn bản | M | (trống) | 1 đến 100 ký tự |
| 3 | Mô tả | Văn bản nhiều dòng | O | (trống) | Tối đa 1.000 ký tự |
| 4 | Đường dẫn repo | Văn bản | M | (trống) | Theo FR-PRJ-02: ERR-PRJ-02, ERR-PRJ-03, ERR-PRJ-04 |
| 5 | Gói miền | Danh sách chọn | M | Gói đầu tiên trong danh sách đã cài | Không sửa được sau khi tạo |
| 6 | Ngôn ngữ gốc | Danh sách chọn | M | Tiếng Việt | Tiếng Việt, tiếng Anh |
| 7 | Mức rủi ro | Danh sách chọn | M | Trung bình | Trước Pha 4 trường này chỉ để ghi nhận |

SCR-11 Ký duyệt:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Cách xử lý của từng điểm gắn cờ | Danh sách chọn | M | (trống) | Đã sửa, Chấp nhận, Không áp dụng; còn trống khi duyệt: ERR-GAT-04 |
| 2 | Vai trò ký | Danh sách chọn | M | Vai trò ký đầu tiên còn thiếu mà người dùng giữ | Chỉ hiện vai trò ký mà cổng yêu cầu và người dùng giữ |
| 3 | Lý do trả lại | Văn bản nhiều dòng | M khi trả lại | (trống) | 10 đến 2.000 ký tự; trống: ERR-GAT-03 |
| 4 | Ghi chú của người ký | Văn bản nhiều dòng | O | (trống) | Tối đa 2.000 ký tự; ghi vào hồ sơ ký |

SCR-16 Chi tiết CR:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tiêu đề | Văn bản | M | (trống) | 1 đến 150 ký tự |
| 2 | Mô tả thay đổi | Văn bản nhiều dòng | M | (trống) | 10 đến 5.000 ký tự |
| 3 | Mã bị thay đổi | Chọn nhiều, tìm theo mã | M | Mã đang xem nếu mở từ SCR-14 | Ít nhất 1 mã; mã phải tồn tại và còn hiệu lực: ERR-CHG-01 |
| 4 | Lý do thêm hoặc bớt dòng tác động | Văn bản | M với dòng sửa tay | (trống) | 5 đến 500 ký tự: ERR-CHG-02 |
| 5 | Lý do từ chối | Văn bản nhiều dòng | M khi từ chối | (trống) | 10 đến 2.000 ký tự: ERR-CHG-03 |

SCR-20 Kết nối Claude:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Cách kết nối | Chọn một | M | (trống) | Tài khoản thuê bao; khóa API |
| 2 | Khóa API | Mật khẩu | M khi chọn khóa API | (trống) | Sau khi lưu chỉ hiện 4 ký tự cuối; không ghi vào repo, nhật ký |
| 3 | Trạng thái đăng nhập Claude Code | Chỉ xem, kèm nút "Kiểm tra" | Hiện khi chọn thuê bao | Chưa kiểm tra | Hiện đã đăng nhập hay chưa và thời điểm kiểm tra gần nhất; chưa đăng nhập thì hiện hướng dẫn đăng nhập trong Claude Code. Hệ thống không nhận và không lưu thông tin đăng nhập |
| 4 | Danh sách mô hình được dùng | Chọn nhiều | M | (trống) | Ít nhất 1 mô hình Claude |
| 5 | Mô hình cho tác tử soạn, tác tử review của từng giai đoạn | Danh sách chọn | O | Mô hình đầu tiên trong danh sách | Chỉ chọn trong trường 4 |
| 6 | Đơn giá vào, đơn giá ra theo mô hình | Số thập phân | O | (trống) | Lớn hơn hoặc bằng 0; tối đa 4 chữ số thập phân; chỉ áp dụng cho khóa API |
| 7 | Đơn vị tiền | Văn bản | O | USD | 3 ký tự |

## 8. Tích hợp

Tên lệnh, tên trường và định dạng do người soạn đề xuất; đặc tả chi tiết chốt ở DDD.

### 8.1. API-01 Kết nối Claude

| Mục | Nội dung |
|---|---|
| Mục đích | Kiểm tra kết nối; chạy phiên tác tử soạn, review, dịch và các tác tử riêng của giai đoạn |
| FR liên quan | FR-AIC-01, FR-AIC-02, FR-AIC-05, FR-AIC-06, FR-AIC-10, FR-GAT-06, FR-PUB-06 |
| Đầu vào | Cách kết nối; thông tin xác thực (chỉ với khóa API; với thuê bao, Claude Code dùng phiên đăng nhập của chính nó); mô hình; nội dung skill; danh sách tệp đầu vào; thư mục được phép ghi; công cụ được phép dùng |
| Đầu ra | Trạng thái (hoàn thành, bị dừng, lỗi); danh sách tệp đã ghi; diễn biến từng bước để hiển thị tiến độ; token vào và token ra (kết nối API) hoặc lượng sử dụng do gói thuê bao báo (kết nối thuê bao) |
| Thời gian chờ | Kiểm tra kết nối: tối đa 30 giây. Phiên tác tử: nếu 10 phút không có diễn biến mới thì hệ thống báo "không phản hồi" trên SCR-22 và người soạn quyết định dừng hay chờ |
| Gọi lại | Lỗi tạm thời (mất kết nối, quá tải): gọi lại tối đa 3 lần, cách nhau 5, 15, 45 giây. Lỗi xác thực và hết hạn mức: không gọi lại |
| Mã lỗi | ERR-AIC-01 đến ERR-AIC-05 |
| Ràng buộc | Phiên review không nhận lịch sử của phiên soạn (FR-GAT-06). Chỉ gọi mô hình trong danh sách đã cấu hình (NFR-01) |

### 8.2. API-02 Repo git của dự án

| Mục | Nội dung |
|---|---|
| Mục đích | Đọc và ghi tệp nguồn; tạo commit; đọc lịch sử và khác biệt giữa hai commit |
| FR liên quan | FR-PRJ-02, FR-PRJ-03, FR-DOC-01, FR-DOC-03, FR-DOC-08, FR-GAT-11, FR-GAT-16 |
| Thao tác | Kiểm tra thư mục là repo git; đọc tệp tại một commit; ghi tệp và commit với tác giả và thông điệp; lấy mã commit gần nhất chạm tới một tập tệp; lấy khác biệt giữa hai commit |
| Ràng buộc | Mỗi lần lưu là đúng 1 commit (NFR-12). Hệ thống không đẩy lên máy chủ git từ xa. Hệ thống không viết lại lịch sử |
| Mã lỗi | ERR-PRJ-02, ERR-PRJ-04, ERR-DOC-02 |

### 8.3. API-03, API-04, API-05 Giao diện dòng lệnh

| Mục | API-03 Kiểm tra truy vết | API-04 Chạy cổng | API-05 Chạy bộ đề đánh giá |
|---|---|---|---|
| Lệnh (đề xuất) | `sdlc check` | `sdlc gate <số cổng>` | `sdlc eval` |
| FR liên quan | FR-TRC-01 đến 04 | FR-GAT-15 | FR-EVL-02, FR-EVL-03 |
| Đầu vào | Đường dẫn repo (mặc định: thư mục hiện tại) | Đường dẫn repo; số cổng từ 1 đến 8 | Đường dẫn bộ đề; giai đoạn cần chạy (mặc định: tất cả) |
| Đầu ra | Danh sách vi phạm (loại, mã, tài liệu, vị trí); tỷ lệ phủ từng cặp tầng (cả hai ở dạng bảng cho người đọc và dạng có cấu trúc cho máy đọc) | Kết quả từng CHK loại Chặn và Thống kê; danh sách vi phạm | Kết quả theo từng giai đoạn (tỷ lệ lỗi cài sẵn được phát hiện, tỷ lệ theo BR-COR-24, số dòng thừa) |
| Mã thoát | 0: không có vi phạm; 1: có ít nhất một vi phạm; 2: không chạy được (ERR-TRC-01) | 0: mọi CHK Chặn đạt; 1: có CHK Chặn không đạt; 2: không chạy được (ERR-TRC-01) | 0: chạy xong; 2: không chạy được (ERR-AIC-01 khi phần cần tác tử chưa có kết nối Claude) |
| Ràng buộc | Không cần máy chủ web (NFR-19); không gọi mô hình AI; không cần internet | Như API-03; không chạy tác tử review | Phần cần tác tử thì cần kết nối Claude |

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-PRJ-01 | Mã dự án đã tồn tại | Mã dự án đã được dùng | Không tạo dự án | Nhập mã khác | SCR-03 |
| ERR-PRJ-02 | Đường dẫn không tồn tại hoặc không phải repo git | Thư mục không phải là một repo git | Không tạo dự án | Chạy khởi tạo git trong thư mục hoặc chọn thư mục khác | SCR-03 |
| ERR-PRJ-03 | Repo đã thuộc dự án khác | Repo này đã gắn với dự án khác | Không tạo dự án | Chọn repo khác | SCR-03 |
| ERR-PRJ-04 | Không ghi được vào repo | Không ghi được vào thư mục repo | Không thay đổi dữ liệu | Kiểm tra quyền ghi của thư mục | SCR-03, SCR-07 |
| ERR-PRJ-05 | Người dùng không có quyền cho thao tác | Bạn không có quyền thực hiện thao tác này | Từ chối thao tác | Liên hệ Quản trị dự án | Mọi màn hình |
| ERR-PRJ-06 | Màn hình không tải được dữ liệu: mất kết nối tới máy chủ, quá thời gian chờ hoặc máy chủ báo lỗi | Không tải được dữ liệu | Hiện trạng thái lỗi của màn hình; giữ nội dung người dùng đang nhập | Bấm "Thử lại"; nếu vẫn lỗi thì kiểm tra máy chủ SDLC Studio còn chạy | Mọi màn hình |
| ERR-DOC-01 | Chuyển trạng thái không có trong mục 2.3 | Không chuyển được trạng thái tài liệu | Giữ trạng thái cũ | Xem trạng thái hiện tại của cổng | SCR-06, SCR-07 |
| ERR-DOC-02 | Tệp nguồn đã đổi từ lúc mở để sửa | Tài liệu đã thay đổi từ lúc bạn mở | Không lưu; giữ nội dung đang sửa trên màn hình | Tải lại, xem khác biệt rồi sửa lại | SCR-07 |
| ERR-DOC-03 | Sửa tài liệu Đã ký khi không có CR Đã duyệt | Tài liệu đã ký; cần có yêu cầu thay đổi được duyệt | Hỏi xác nhận; nếu người dùng vẫn lưu thì áp dụng BR-COR-04 | Tạo CR trước khi sửa | SCR-07 |
| ERR-DOC-04 | Bỏ mục có mã mà không nhập lý do | Cần nhập lý do không áp dụng | Không lưu | Nhập lý do | SCR-07 |
| ERR-TRC-01 | Tệp nguồn sai cấu trúc, không đọc được | Không đọc được tệp nguồn, kèm tên tệp | Dừng kiểm tra; mã thoát 2 | Sửa tệp theo vị trí được báo | SCR-07, dòng lệnh |
| ERR-GAT-01 | Chạy tác tử soạn khi giai đoạn chưa mở | Giai đoạn chưa mở, kèm cổng còn thiếu | Không chạy tác tử | Hoàn tất cổng còn thiếu | SCR-06 |
| ERR-GAT-02 | Trình ký khi có CHK Chặn không đạt | Còn kiểm tra chưa đạt | Không trình ký | Sửa các vi phạm trên SCR-10 | SCR-06, SCR-10 |
| ERR-GAT-03 | Trả lại không có lý do | Cần nhập lý do trả lại | Không lưu | Nhập lý do | SCR-11 |
| ERR-GAT-04 | Duyệt khi còn điểm gắn cờ chưa xử lý | Còn điểm gắn cờ chưa có cách xử lý | Không ghi hồ sơ ký | Chọn cách xử lý cho từng điểm | SCR-11 |
| ERR-GAT-05 | Người dùng không giữ vai trò ký mà cổng yêu cầu | Bạn không giữ vai trò ký của cổng này | Từ chối | Liên hệ Quản trị dự án | SCR-11 |
| ERR-GAT-06 | Nộp vào cổng khi có cổng phía trước ở Mở lại | Có cổng phía trước đang mở lại, kèm số cổng và mã CR | Không tạo lần nộp | Hoàn tất cổng đang mở lại | SCR-06 |
| ERR-GAT-07 | Ký khi mã commit đã khác lần nộp | Tài liệu đã thay đổi sau khi nộp | Không ghi hồ sơ ký; áp dụng FR-GAT-16 | Nộp lại vào cổng | SCR-11 |
| ERR-PUB-01 | Gói miền không có template cho loại tài liệu và định dạng được chọn | Chưa có template cho định dạng này | Không xuất | Chọn định dạng khác hoặc bổ sung template | SCR-09 |
| ERR-PUB-02 | Lỗi khi sinh tệp | Xuất bản không thành công | Không tạo tệp dở | Thử lại; xem nhật ký | SCR-09 |
| ERR-CHG-01 | CR không có mã bị thay đổi, hoặc mã không tồn tại | Cần chọn ít nhất một mã hợp lệ | Không lưu | Chọn mã | SCR-16 |
| ERR-CHG-02 | Thêm hoặc bớt dòng tác động không có lý do | Cần nhập lý do | Không lưu dòng | Nhập lý do | SCR-16 |
| ERR-CHG-03 | Từ chối CR không có lý do | Cần nhập lý do từ chối | Không lưu | Nhập lý do | SCR-16 |
| ERR-AIC-01 | Chạy tác tử khi chưa cấu hình kết nối | Chưa cấu hình kết nối Claude | Không chạy | Cấu hình trên SCR-20 | SCR-06 |
| ERR-AIC-02 | Thông tin xác thực sai hoặc hết hạn | Không xác thực được với Claude | Không chạy; không gọi lại | Nhập lại khóa API hoặc đăng nhập lại | SCR-20, SCR-22 |
| ERR-AIC-03 | Hết hạn mức của gói thuê bao hoặc của khóa API | Đã hết hạn mức sử dụng | Dừng lần chạy; giữ các tệp đã commit | Chờ hạn mức mới hoặc đổi cách kết nối | SCR-22 |
| ERR-AIC-04 | Mô hình không có trong danh sách đã cấu hình | Mô hình chưa được cho phép | Không chạy | Thêm mô hình trên SCR-20 | SCR-06 |
| ERR-AIC-05 | Mất kết nối sau 3 lần gọi lại | Mất kết nối tới Claude | Dừng lần chạy; ghi kết quả lỗi | Kiểm tra mạng, chạy lại | SCR-22 |
| ERR-AIC-06 | Đã có tác tử soạn đang chạy trên giai đoạn | Đang có tác tử chạy ở giai đoạn này | Không chạy lần thứ hai | Chờ hoặc dừng lần đang chạy | SCR-06 |

ERR-PRJ-06 là mã lỗi chung cho trạng thái lỗi của mọi màn hình khi tải dữ liệu. Màn hình có mã lỗi riêng cho một nguyên nhân cụ thể thì hiện mã riêng đó.

## 10. Đặc tả kiểm tra dùng chung của mọi cổng

Mỗi CHK chạy trên tệp nguồn tại mã commit của lần nộp. "Tài liệu của cổng" là mọi tài liệu thuộc giai đoạn của cổng, ở cả hai ngôn ngữ.

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-COR-01 | Chặn | Mọi mã được khai báo trong tài liệu của cổng | Mỗi mã khớp định dạng của loại mã ở mục 4 của SRS tổng quan | Mã, tài liệu, vị trí, định dạng mong đợi |
| CHK-COR-02 | Chặn | Chỉ mục mã của toàn dự án | Không có mã nào được khai báo ở hai vị trí trong cùng một ngôn ngữ | Mã, hai vị trí khai báo |
| CHK-COR-03 | Chặn | Mọi tham chiếu trong tài liệu của cổng | Mỗi mã được tham chiếu có khai báo trong dự án | Mã được tham chiếu, vị trí tham chiếu |
| CHK-COR-04 | Chặn | Các tầng mà giai đoạn của cổng chịu trách nhiệm (nêu ở mục 10 của từng SRS chi tiết) | Mỗi mã còn hiệu lực của tầng đó có ít nhất một liên kết lên tầng trên | Mã, tầng, loại liên kết còn thiếu |
| CHK-COR-05 | Chặn | Cấu trúc mục của tài liệu so với template của gói miền | Mọi mục bắt buộc của template đều có và có nội dung; không còn chữ mẫu của template | Mục thiếu hoặc trống; vị trí chữ mẫu |
| CHK-COR-06 | Chặn | Hai bản ngôn ngữ của từng tài liệu | Hai bản có cùng tập mã khai báo và cùng số phiên bản (BR-COR-08) | Mã chỉ có ở một bản; hai số phiên bản |
| CHK-COR-07 | Chặn | Mọi chuỗi "(chờ xác nhận, Open item n)" | Số n có trong danh sách điểm mở của tài liệu hoặc của tài liệu tổng quan cùng loại | Vị trí, số n không tồn tại |
| CHK-COR-08 | Chặn | Bảng ghi nhận thay đổi | Có dòng mà cột "Phiên bản mới" bằng số phiên bản hiện tại | Số phiên bản hiện tại |
| CHK-COR-09 | Chặn ở cổng 2; Gắn cờ ở cổng khác | Nội dung tài liệu so với danh mục từ mơ hồ của gói miền | Không có từ nào của danh mục trong phần phát biểu yêu cầu | Từ, vị trí, gợi ý viết lại |
| CHK-COR-10 | Gắn cờ | Nội dung tài liệu so với bảng thuật ngữ | Không dùng từ đồng nghĩa bị bảng thuật ngữ đánh dấu là không dùng | Từ, vị trí, thuật ngữ chuẩn |
| CHK-COR-11 | Thống kê | Danh sách điểm mở | (không có điều kiện đạt) | Số điểm mở chưa quyết định |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm | Pha |
|---|---|---|---|
| 1 | Tạo dự án mẫu trên web và gắn với một repo trống trong tối đa 5 bước nhập liệu | FR-PRJ-01 đến 03 | 0 |
| 2 | Trên dự án mẫu có cài sẵn 1 mã trùng, 1 mã mồ côi và 1 tham chiếu tới mã không tồn tại, bộ kiểm tra báo đúng 3 vi phạm kèm vị trí; web và dòng lệnh cho cùng kết quả; mã thoát của dòng lệnh là 1 | FR-TRC-01 đến 04, NFR-04, NFR-11 | 0 |
| 3 | Một tài liệu có CHK Chặn không đạt không trình ký được bằng bất kỳ thao tác nào trên web | FR-GAT-05, BR-COR-02 | 1 |
| 4 | Sửa tệp nguồn của một tài liệu Đã ký mà không có CR làm tài liệu về Nháp, cổng về Đang soạn, hồ sơ ký được đánh dấu hết hiệu lực | FR-GAT-16, BR-COR-04 | 1 |
| 5 | Một CR trên một BO của dự án mẫu liệt kê danh sách tác động đạt 100,0 % theo BR-COR-24 với 0 dòng thừa, và mở lại đúng các cổng trong đáp án | FR-CHG-02, FR-CHG-05, FR-EVL-02 | 1 |
| 6 | Một tài liệu xuất được ra DOCX và HTML ở cả hai ngôn ngữ; bản xuất ghi đúng phiên bản, trạng thái và mã commit; bản của tài liệu chưa ký có nhãn "Bản nháp" trên mọi trang | FR-PUB-01, FR-PUB-03, FR-PUB-04, FR-PUB-06 | 1 |
| 7 | Kết nối Claude chạy được bằng tài khoản thuê bao và bằng khóa API; quét bí mật trên repo cho 0 phát hiện | FR-AIC-01 đến 03, NFR-13 | 0 |
| 8 | Dừng một tác tử đang chạy: lần chạy có kết quả "bị dừng" và repo không còn tệp dở chưa commit | FR-AIC-06, NFR-12 | 1 |
| 9 | Hai bản ngôn ngữ lệch một mã làm CHK-COR-06 không đạt, nêu đúng mã bị lệch | CHK-COR-06, BR-COR-08 | 1 |
| 10 | Các ví dụ số của BR-COR-21 đến BR-COR-24 cho đúng kết quả 95,1 %; 99,9 %; 0,81; 75,0 %; 91,6 % | BR-COR-21 đến 24 | 1 |

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-COR-21 | BRQ-COR-15 | FR-PRJ-01, FR-PRJ-02, FR-PRJ-09 |
| BRQ-COR-22 | BRQ-COR-06 | FR-PRJ-06, FR-PRJ-07, FR-PRJ-08 |
| BRQ-COR-23 | BRQ-COR-15 | FR-PRJ-05 |
| BRQ-COR-24 | BRQ-COR-15 | FR-PRJ-04 |
| BRQ-COR-25 | BRQ-COR-02 | FR-PRJ-03, FR-DOC-01 |
| BRQ-COR-26 | BRQ-COR-02 | FR-DOC-02, FR-DOC-03 |
| BRQ-COR-27 | BRQ-COR-05 | FR-DOC-04, FR-DOC-09, FR-GAT-16 |
| BRQ-COR-28 | BRQ-COR-01 | FR-DOC-05, FR-DOC-06 |
| BRQ-COR-29 | BRQ-COR-02 | FR-DOC-07 |
| BRQ-COR-30 | BRQ-COR-02 | FR-DOC-08 |
| BRQ-COR-31 | BRQ-COR-03 | FR-TRC-01, FR-TRC-04, FR-TRC-05 |
| BRQ-COR-32 | BRQ-COR-03 | FR-TRC-02, FR-TRC-03 |
| BRQ-COR-33 | BRQ-COR-04 | FR-TRC-06, FR-TRC-08 |
| BRQ-COR-34 | BRQ-COR-04 | FR-TRC-07 |
| BRQ-COR-35 | BRQ-COR-05 | FR-GAT-01, FR-GAT-02, FR-GAT-04, FR-GAT-13 |
| BRQ-COR-36 | BRQ-COR-05 | FR-GAT-03, FR-GAT-04, FR-GAT-05, FR-GAT-15, FR-GAT-17 |
| BRQ-COR-37 | BRQ-COR-07 | FR-GAT-06, FR-GAT-07 |
| BRQ-COR-38 | BRQ-COR-06 | FR-GAT-08, FR-GAT-13 |
| BRQ-COR-39 | BRQ-COR-06 | FR-GAT-09, FR-GAT-10 |
| BRQ-COR-40 | BRQ-COR-06 | FR-GAT-11, FR-GAT-14, FR-GAT-16 |
| BRQ-COR-41 | BRQ-COR-06 | FR-GAT-12 |
| BRQ-COR-42 | BRQ-COR-10 | FR-PRJ-10 |
| BRQ-COR-43 | BRQ-COR-08 | FR-PUB-01, FR-PUB-02, FR-PUB-03, FR-PUB-05 |
| BRQ-COR-44 | BRQ-COR-08 | FR-PUB-04 |
| BRQ-COR-45 | BRQ-COR-16 | FR-PUB-06, FR-PUB-10 |
| BRQ-COR-46 | BRQ-COR-16 | FR-PUB-07 |
| BRQ-COR-47 | BRQ-COR-11 | FR-PUB-08 |
| BRQ-COR-48 | BRQ-COR-16 | FR-PUB-09 |
| BRQ-COR-49 | BRQ-COR-09 | FR-CHG-01, FR-CHG-04, FR-CHG-05, FR-CHG-06, FR-CHG-07, FR-CHG-08 |
| BRQ-COR-50 | BRQ-COR-09 | FR-CHG-02, FR-CHG-03 |
| BRQ-COR-51 | BRQ-COR-09 | FR-CHG-09 |
| BRQ-COR-52 | BRQ-COR-12 | FR-AIC-01, FR-AIC-02, FR-AIC-10 |
| BRQ-COR-53 | BRQ-COR-12 | FR-AIC-03 |
| BRQ-COR-54 | BRQ-COR-12 | FR-AIC-04, FR-AIC-11 |
| BRQ-COR-55 | BRQ-COR-15 | FR-AIC-05, FR-AIC-06 |
| BRQ-COR-56 | BRQ-COR-13 | FR-AIC-07, FR-AIC-08 |
| BRQ-COR-57 | BRQ-COR-13 | FR-AIC-09 |
| BRQ-COR-58 | BRQ-COR-14 | FR-EVL-01, FR-EVL-04 |
| BRQ-COR-59 | BRQ-COR-14 | FR-EVL-02, FR-EVL-03 |

39 trên 39 yêu cầu chi tiết của BRD-00 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 21, 22, 23, 24, 25, 26, 49, 50, 51, 52. Open item 48 đã đóng ở bản 0.4.
