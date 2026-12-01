---
sdlc: 1
id: SRS-05
type: SRS
stage: 2
title: "SRS-05. Giai đoạn 5: lập trình"
language: vi
version: "0.5"
---
# SRS-05. Giai đoạn 5: lập trình

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-05 |
| Phiên bản | 0.5 |
| Trạng thái | Bản 0.1 đã ký ngày 28/11/2026. Bản 0.2 bổ sung kế hoạch triển khai chi tiết theo yêu cầu thay đổi số 3, chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026; bản 0.3 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.4; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.1 |
| BRD nguồn | [BRD-05](../BRD/BRD-05-lap-trinh.vi.md) bản 1.1: BRQ-S5-11 đến BRQ-S5-29, BR-S5-01 đến 09, CHK-S5-01 đến 14 |
| Chức năng | 15 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-05 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 29/11/2026 | Mục 1 đến 13 | Yêu cầu thay đổi số 3: kế hoạch công việc của đợt thành kế hoạch triển khai chi tiết. Thêm FR-S5-18 đến FR-S5-23, UC-15.5, BR-S5-25 đến BR-S5-27, ERR-S5-08 đến ERR-S5-10, đặc tả CHK-S5-13 và CHK-S5-14, tiêu chí chấp nhận 8 đến 10, Open item 58. Sửa: tên và FR của UC-15.1; điều kiện trước, luồng 4, 5 và luồng ngoại lệ của UC-15.2; SCR-53, SCR-54 và bảng trường; đầu vào của API-08; dữ liệu mục 6; thống kê của CHK-S5-12. FR-S5-01 đến FR-S5-17 giữ nguyên nội dung | BRD-05 bản 1.1 | 0.2 |
| 0.2 | 29/11/2026 | Mục 7.2 (SCR-53), mục 13 | Thêm trường "FR của đợt" vào bảng trường của SCR-53; đóng Open item 48 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S5-01, FR-S5-06 đến 10, FR-S5-15, FR-S5-17, FR-S5-19, FR-S5-20 | FR dẫn tới BR-S5-01 đến 06, BR-S5-09, BR-S5-21 đến 24, BR-S5-27, API-09 | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S5-21 đến 27 | Thêm nhãn Phạm vi; nội dung quy tắc giữ nguyên | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.5 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S5-01 đến FR-S5-14 ứng lần lượt với BRQ-S5-11 đến BRQ-S5-24. FR-S5-18 đến FR-S5-23 thuộc bản 0.2, ứng với BRQ-S5-25 đến BRQ-S5-29, chủ sản phẩm đã ký ngày 29/11/2026.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp chuyển thiết kế đã ký thành mã nguồn chạy được. SDLC Studio không tự xây tác tử lập trình: hệ thống tách thiết kế thành công việc, cấp đúng tài liệu cho tác tử code chạy trên Claude, kiểm tra đầu ra, và giữ liên kết giữa mã nguồn với yêu cầu.

### 1.2. Phạm vi

Trong phạm vi: kế hoạch triển khai chi tiết (kế hoạch công việc của đợt) và TSK, bước thực hiện của TSK, bảng phủ thiết kế, bản sửa đổi kế hoạch, gói ngữ cảnh, giao việc cho tác tử code, nhánh của TSK, quy ước ghi mã trong commit, các kiểm tra tự động, review mã, nhận hoặc trả lại TSK, truy vết FR tới mã nguồn, cổng 5. Màn hình SCR-53 đến SCR-56. Tích hợp API-08, API-09.

Ngoài phạm vi: tự xây tác tử lập trình; thay công cụ quản lý mã nguồn và CI; SIT và UAT (giai đoạn 6); triển khai lên môi trường thật (giai đoạn 7); yêu cầu gộp nhánh trên GitHub ở Pha 3 (chờ xác nhận, Open item 38).

"Đợt" trong tài liệu này là tập FR mà trưởng nhóm kỹ thuật đưa vào một kế hoạch công việc; mỗi lần nộp vào cổng 5 ứng với một đợt.

"Kế hoạch triển khai chi tiết" là kế hoạch công việc của một đợt: phần tổng quan (cách tiếp cận, thứ tự xây theo lớp, mốc, rủi ro), bảng TSK, bước thực hiện của từng TSK và bảng phủ thiết kế. "Triển khai" ở đây là hiện thực thiết kế thành mã nguồn, khác với triển khai lên môi trường của giai đoạn 7. Trong tài liệu này "kế hoạch công việc" và "kế hoạch" chỉ cùng kế hoạch đó. "Mục thiết kế" là một thực thể dữ liệu, một điểm cuối API, một màn hình SCR hoặc một tích hợp API-nn.

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Trưởng nhóm kỹ thuật | Người soạn, Người ký | Rà, sửa và duyệt kế hoạch triển khai chi tiết và các bản sửa đổi; ký cổng 5 |
| Lập trình viên | Người soạn | Giao việc cho tác tử, xem thay đổi, nhận hoặc trả lại TSK, sửa mã |
| Tác tử lập kế hoạch | (tác tử) | Soạn kế hoạch triển khai chi tiết: phần tổng quan, các TSK và bước thực hiện của từng TSK |
| Tác tử code | (tác tử) | Viết mã, migration, unit test theo từng TSK |
| Tác tử review | (tác tử) | Rà soát thay đổi mã trong phiên riêng |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | TSD, DDD ở Đã ký (bắt buộc); thiết kế giao diện và bộ quy chuẩn ở Đã ký (khi dự án có giao diện); SRS ở Đã ký | `docs` |
| Đầu vào | DEF từ giai đoạn 6 hoặc giai đoạn 7 (khi sửa lỗi) | `docs/TEST` |
| Đầu ra | Kế hoạch triển khai chi tiết (kế hoạch công việc của đợt), sinh mã TSK; bản đọc dạng Markdown của kế hoạch | `.sdlc`, thư mục kế hoạch |
| Đầu ra | Mã nguồn, migration cơ sở dữ liệu, unit test | Thư mục mã nguồn của repo |
| Đầu ra | Báo cáo kiểm tra của từng TSK và của đợt | `.sdlc/gates` |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[TSD, DDD, thiết kế giao diện Đã ký] --> B[Tác tử lập kế hoạch soạn kế hoạch triển khai chi tiết: SCR-53]
    B --> C[Trưởng nhóm kỹ thuật rà bảng phủ thiết kế, sửa TSK và bước thực hiện, duyệt]
    C --> D[Chọn một TSK Sẵn sàng; hệ thống lập gói ngữ cảnh: SCR-54]
    D --> E[Giao cho tác tử code trên nhánh riêng của TSK]
    E --> F[Hệ thống chạy kiểm tra của TSK; tác tử review rà soát]
    F --> G{Lập trình viên quyết định}
    G -- Trả lại kèm lý do --> E
    G -- Phát hiện thiết kế sai --> H[Tạo CR trên DDD hoặc SRS]
    H --> M[Hệ thống đánh dấu TSK bị ảnh hưởng là cần rà lại]
    G -- Kế hoạch cần đổi --> L[Lập bản sửa đổi có lý do, duyệt lại: SCR-53]
    M --> L
    L --> D
    G -- Nhận --> I[Gộp nhánh TSK vào nhánh chính]
    I --> J{Mọi TSK của đợt đã nhận?}
    J -- Chưa --> D
    J -- Rồi --> K[Nộp vào cổng 5]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Trưởng nhóm kỹ thuật | Chọn FR của đợt; bấm lập kế hoạch | SCR-53 | Chạy tác tử lập kế hoạch: soạn phần tổng quan, các TSK và bước thực hiện; cấp mã TSK; TSK ở trạng thái Mới; ghi mã commit cơ sở | 2 | Cổng 3 hoặc cổng 4 chưa Đã ký: ERR-GAT-01. FR-S5-18, FR-S5-19 |
| 2 | Trưởng nhóm kỹ thuật | Xem bảng phủ thiết kế; sửa phần tổng quan, sửa, gộp, tách, sắp lại TSK, sửa bước thực hiện; ghi mục để lại; bấm duyệt | SCR-53 | Kiểm tra mỗi FR của đợt có TSK, mỗi mục thiết kế được phủ, mỗi TSK có lớp và bước thực hiện; chuyển TSK sang Sẵn sàng | 3 | FR-S5-02, FR-S5-17, FR-S5-20; ERR-S5-07, ERR-S5-08 |
| 2a | Trưởng nhóm kỹ thuật | Sau khi duyệt, khi cần đổi kế hoạch: mở bản sửa đổi kèm lý do; sửa; bấm duyệt | SCR-53 | Kiểm tra như bước 2; tăng số bản của kế hoạch; TSK mới sang Sẵn sàng | 3 | FR-S5-21; ERR-S5-10 |
| 3 | Lập trình viên | Mở một TSK; xem bước thực hiện và gói ngữ cảnh; bấm giao việc | SCR-54 | Kiểm tra TSK phụ thuộc, bước thực hiện, dấu cần rà lại; tạo nhánh; chạy tác tử code (API-08); TSK sang Đang làm | 4 | ERR-S5-01, ERR-S5-02, ERR-S5-09 |
| 4 | Hệ thống | (không có) | SCR-54 | Khi tác tử xong: chạy kiểm tra của TSK (API-09); chạy tác tử review; TSK sang Chờ nhận | 5 | FR-S5-08 đến 10 |
| 5 | Lập trình viên | Xem thay đổi mã, kết quả kiểm tra, điểm gắn cờ; nhận hoặc trả lại | SCR-54 | Nhận: gộp nhánh vào nhánh chính, TSK sang Đã nhận. Trả lại: TSK về Đang làm, tác tử chạy lại với lý do trả lại | 3 hoặc 6 | BR-S5-05, BR-S5-23 |
| 6 | Trưởng nhóm kỹ thuật | Nộp vào cổng 5 | SCR-06 | Chạy mọi kiểm tra trên nhánh chính; theo SRS-00 mục 2.1 | Kết thúc | |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-15.1 | Lập, duyệt và theo dõi kế hoạch triển khai chi tiết | Trưởng nhóm kỹ thuật, tác tử lập kế hoạch | Must Have | FR-S5-01, FR-S5-02, FR-S5-17 đến 20, FR-S5-23 |
| UC-15.2 | Giao TSK cho tác tử code | Lập trình viên, tác tử code | Must Have | FR-S5-03 đến 07, FR-S5-14, FR-S5-16 |
| UC-15.3 | Nhận hoặc trả lại TSK | Lập trình viên | Must Have | FR-S5-08 đến 11, FR-S5-15 |
| UC-15.4 | Tra truy vết FR tới mã nguồn và tạo CR từ TSK | Lập trình viên | Must Have | FR-S5-12, FR-S5-13 |
| UC-15.5 | Sửa đổi kế hoạch sau khi duyệt và rà lại TSK bị ảnh hưởng | Trưởng nhóm kỹ thuật, lập trình viên | Must Have | FR-S5-21, FR-S5-22 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-15.2 |
| Name | Giao TSK cho tác tử code |
| Description | Là lập trình viên, tôi muốn giao một TSK cho tác tử code cùng đúng các mục tài liệu liên quan, để không phải dán tài liệu bằng tay |
| Actor(s) | Lập trình viên; tác tử code |
| Priority | Must Have |
| Trigger | Lập trình viên bấm "Giao việc" trên SCR-54 |
| Pre-Condition(s) | Kế hoạch đã duyệt và TSK không nằm trong bản sửa đổi chưa duyệt; TSK ở Sẵn sàng, có ít nhất 1 bước thực hiện và không mang dấu cần rà lại; mọi TSK mà nó phụ thuộc ở Đã nhận; kết nối Claude đã cấu hình |
| Post-Condition(s) | Có một nhánh riêng của TSK chứa các commit của tác tử, mỗi commit ghi mã TSK và ít nhất một mã FR hoặc DEF; TSK ở Chờ nhận kèm kết quả kiểm tra và điểm gắn cờ |
| Basic Flow | 1. Hệ thống lập gói ngữ cảnh: các mục của SRS, DDD và thiết kế giao diện mà TSK tham chiếu, cùng bộ quy chuẩn giao diện nếu TSK có giao diện. 2. Hệ thống hiển thị gói ngữ cảnh; lập trình viên xác nhận. 3. Hệ thống tạo nhánh của TSK từ nhánh chính. 4. Hệ thống chạy tác tử code với các bước thực hiện của TSK, gói ngữ cảnh, điều kiện hoàn thành và quy ước commit. 5. Tác tử làm lần lượt theo các bước thực hiện: viết test, viết mã, chạy kiểm tra cục bộ, commit vào nhánh của TSK; bước nào không làm đúng như kế hoạch thì tác tử ghi lý do vào diễn biến của lần chạy. 6. Hệ thống chạy các kiểm tra của TSK qua API-09 và chạy tác tử review. 7. Hệ thống chuyển TSK sang Chờ nhận |
| Alternative Flow | 2a. Lập trình viên thêm hoặc bớt mục trong gói ngữ cảnh trước khi xác nhận. 4a. TSK sửa một DEF: gói ngữ cảnh có thêm DEF, và điều kiện hoàn thành có thêm "có test tái hiện lỗi ghi mã DEF" (BR-S5-07). 5a. Lập trình viên dừng tác tử: TSK giữ ở Đang làm; các commit đã có trên nhánh được giữ |
| Exception Flow | 1a. Kế hoạch chưa duyệt: ERR-S5-01. 1b. Còn TSK phụ thuộc chưa Đã nhận: ERR-S5-02. 1c. TSK mang dấu cần rà lại, không có bước thực hiện, hoặc nằm trong bản sửa đổi chưa duyệt: ERR-S5-09. 6a. Một công cụ kiểm tra không chạy được: ERR-S5-05; kiểm tra đó ghi kết quả "không chạy được" và được tính là không đạt |
| Business Rules | BR-S5-01, BR-S5-05, BR-S5-07, BR-S5-08, BR-S5-21, BR-S5-22 |
| Non-Functional Requirement | NFR-01, NFR-13 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S5-01 | Hệ thống tách DDD thành danh sách TSK cho các FR của đợt. Mỗi TSK có: mã, mô tả, CMP, FR liên quan, TSK phụ thuộc, điều kiện hoàn thành (BR-S5-22) | BRQ-S5-11 | Bắt buộc | 3 |
| FR-S5-02 | Trước khi duyệt kế hoạch, người dùng sửa, gộp, tách và sắp lại TSK trên web; mã của TSK bị gộp hoặc bị bỏ không được cấp lại | BRQ-S5-12 | Bắt buộc | 3 |
| FR-S5-03 | Với mỗi TSK, hệ thống lập gói ngữ cảnh gồm các mục của SRS, DDD và thiết kế giao diện mà TSK tham chiếu, và hiển thị gói này cho người dùng trước khi giao việc | BRQ-S5-13 | Bắt buộc | 3 |
| FR-S5-04 | Hệ thống giao TSK cho tác tử code chạy trên Claude qua API-08, hiển thị tiến độ, và cho người dùng dừng tác tử | BRQ-S5-14 | Bắt buộc | 3 |
| FR-S5-05 | Mỗi TSK làm trên một nhánh riêng tạo từ nhánh chính. Thay đổi của TSK chỉ được gộp vào nhánh chính khi lập trình viên nhận TSK | BRQ-S5-15 | Bắt buộc | 3 |
| FR-S5-06 | Mỗi commit của TSK và commit gộp nhánh ghi mã TSK và ít nhất một mã FR hoặc DEF trong thông điệp commit; hệ thống kiểm tra điều này trước khi gộp (BR-S5-01, BR-S5-21) | BRQ-S5-16 | Bắt buộc | 3 |
| FR-S5-07 | Tác tử code viết ít nhất một unit test cho mỗi BR mà TSK thực hiện; tên hoặc chú thích của test ghi mã BR (BR-S5-06) | BRQ-S5-17 | Bắt buộc | 3 |
| FR-S5-08 | Hệ thống chạy kiểm tra hợp đồng API: đối chiếu API thực tế của mã nguồn với đặc tả API trong DDD về điểm cuối, tên trường, kiểu, tính bắt buộc, mã lỗi (BR-S5-03, API-09) | BRQ-S5-18 | Bắt buộc | 3 |
| FR-S5-09 | Hệ thống đối chiếu cấu trúc dữ liệu do migration tạo ra với mô hình dữ liệu trong DDD về thực thể, thuộc tính, kiểu, ràng buộc (BR-S5-04) | BRQ-S5-19 | Bắt buộc | 3 |
| FR-S5-10 | Hệ thống chạy quét mã tĩnh về bảo mật, quét thông tin bí mật và quét lỗ hổng của thư viện phụ thuộc bằng công cụ do dự án cấu hình trên SCR-56 (chờ xác nhận, Open item 37) (BR-S5-24, API-09) | BRQ-S5-20 | Bắt buộc | 3 |
| FR-S5-11 | Màn hình TSK hiển thị: trạng thái, gói ngữ cảnh, tiến độ tác tử, thay đổi mã theo tệp, kết quả từng kiểm tra, điểm gắn cờ của review | BRQ-S5-21 | Bắt buộc | 3 |
| FR-S5-12 | Màn hình truy vết hiển thị cho mỗi FR: các TSK, các tệp mã nguồn đã đổi, các unit test; mở được từ một FR trong tối đa 2 lần bấm | BRQ-S5-22 | Bắt buộc | 3 |
| FR-S5-13 | Từ màn hình TSK, người dùng mở biểu mẫu CR trên DDD hoặc SRS đã điền sẵn mã liên quan của TSK | BRQ-S5-23 | Bắt buộc | 3 |
| FR-S5-14 | Khi TSK có giao diện, gói ngữ cảnh có bộ quy chuẩn giao diện của giai đoạn 4, và giao diện của sản phẩm dùng các giá trị của bộ quy chuẩn đó | BRQ-S5-24 | Nên có | 3 |
| FR-S5-15 | Hệ thống quản lý trạng thái TSK theo mục 6.2. Lập trình viên nhận hoặc trả lại TSK ở Chờ nhận; trả lại bắt buộc có lý do; tác tử không tự gộp nhánh (BR-S5-05, BR-S5-23) | BRQ-S5-15 | Bắt buộc | 3 |
| FR-S5-16 | Khi TSK sửa một DEF, hệ thống yêu cầu thay đổi có ít nhất một test ghi mã DEF đó (BR-S5-07) | BRQ-S5-17 | Bắt buộc | 3 |
| FR-S5-17 | Hệ thống chỉ cho giao TSK sau khi trưởng nhóm kỹ thuật duyệt kế hoạch; khi duyệt, hệ thống kiểm tra mỗi FR của đợt có ít nhất một TSK (BR-S5-02) | BRQ-S5-12 | Bắt buộc | 3 |
| FR-S5-18 | Kế hoạch công việc của đợt là kế hoạch triển khai chi tiết. Ngoài bảng TSK, kế hoạch lưu: FR và DEF của đợt, cách tiếp cận, thứ tự xây theo lớp, các mốc, rủi ro và giả định, và mã commit cơ sở của SRS, DDD, thiết kế giao diện tại lúc lập. Tác tử lập kế hoạch soạn các phần này; người dùng sửa trên SCR-53 trước khi duyệt. Hệ thống xuất kế hoạch thành một tệp Markdown đọc được, sinh lại sau mỗi lần duyệt | BRQ-S5-25 | Bắt buộc | 3 |
| FR-S5-19 | Mỗi TSK có thêm: lớp theo BR-S5-25, mốc, danh sách mục thiết kế phải hiện thực, và các bước thực hiện. Mỗi bước có: số thứ tự, việc làm, tệp dự kiến tạo hoặc sửa, mã BR mà test của bước phải ghi, cách kiểm tra bước xong. Hệ thống hiển thị các bước trên SCR-54 và đưa chúng vào đầu vào của tác tử code qua API-08; TSK không có bước thực hiện không giao được (BR-S5-08, BR-S5-27) | BRQ-S5-26 | Bắt buộc | 3 |
| FR-S5-20 | Hệ thống lập bảng phủ thiết kế của kế hoạch theo BR-S5-26: với mỗi mục thiết kế của đợt, liệt kê các TSK hiện thực và đánh dấu mục chưa phủ. Người dùng ghi một mục là "để lại" kèm lý do. Khi duyệt, kế hoạch còn mục chưa phủ, còn TSK thiếu lớp hoặc thiếu bước thực hiện thì không duyệt được (ERR-S5-08, BR-S5-09) | BRQ-S5-27 | Bắt buộc | 3 |
| FR-S5-21 | Sau khi kế hoạch được duyệt, trưởng nhóm kỹ thuật mở một bản sửa đổi kèm lý do để: thêm TSK; sửa, gộp, tách hoặc bỏ TSK ở Mới và Sẵn sàng; sửa bước thực hiện của TSK ở Đang làm và Chờ nhận (có hiệu lực từ lần giao kế); sửa phần tổng quan và mục để lại. TSK ở Đã nhận không sửa được. Bản sửa đổi được duyệt với cùng các kiểm tra như lần duyệt đầu; khi duyệt, hệ thống tăng số bản của kế hoạch thêm 1 và lưu lý do, người duyệt, thời điểm, danh sách TSK thay đổi. Mỗi kế hoạch có tối đa 1 bản sửa đổi chưa duyệt | BRQ-S5-28 | Bắt buộc | 3 |
| FR-S5-22 | Khi một CR được duyệt có trong danh sách tác động một mã hoặc một mục thiết kế mà TSK chưa ở Đã nhận tham chiếu, hoặc khi nội dung của mục thiết kế đó khác với nội dung tại mã commit cơ sở của kế hoạch, hệ thống gắn dấu "cần rà lại" cho TSK kèm mã CR và mã bị đổi. Dấu được gỡ khi lập trình viên xác nhận đã rà trên SCR-54 hoặc khi một bản sửa đổi có TSK đó được duyệt. Sau mỗi lần đối chiếu, hệ thống ghi mã commit vừa đối chiếu làm mã commit cơ sở mới của kế hoạch | BRQ-S5-28 | Bắt buộc | 3 |
| FR-S5-23 | SCR-53 hiển thị tiến độ của đợt theo lớp và theo mốc: số TSK ở từng trạng thái, số TSK Sẵn sàng đang chờ TSK phụ thuộc chưa Đã nhận, số TSK cần rà lại | BRQ-S5-29 | Nên có | 3 |

## 5. Quy tắc nghiệp vụ

BR-S5-01 đến BR-S5-09 giữ nguyên mã và nội dung ở mục 6 của BRD-05. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S5-21 | Commit được miễn ghi mã | Phạm vi: CHK-S5 về quy ước commit; làm rõ NGOẠI LỆ của BR-S5-01: commit chỉ đổi tệp trong `docs` và `.sdlc` được miễn. KHI một commit đổi cả tệp trong hai thư mục đó và tệp ngoài hai thư mục đó THÌ không được miễn | Áp dụng cho CHK-S5-01 |
| BR-S5-22 | Thứ tự phụ thuộc | Phạm vi: kế hoạch TSK của giai đoạn 5. KHI một TSK có TSK phụ thuộc chưa ở Đã nhận THÌ không giao được TSK đó (ERR-S5-02). KHI khai báo phụ thuộc tạo thành vòng THÌ kế hoạch không duyệt được | |
| BR-S5-23 | Điều kiện nhận TSK | Phạm vi: mọi TSK của đợt. KHI một kiểm tra loại Chặn của TSK không đạt hoặc không chạy được THÌ lập trình viên không nhận được TSK (ERR-S5-06). Kiểm tra loại Chặn của TSK: build, unit test, quy chuẩn mã, hợp đồng API, migration, quét bảo mật, quét bí mật, quy ước commit, và test ghi mã DEF đối với TSK sửa lỗi | Điểm gắn cờ của review không chặn việc nhận |
| BR-S5-24 | Ngưỡng phát hiện bảo mật | Phạm vi: CHK-S5-07. KHI công cụ quét xếp một phát hiện vào mức được cấu hình là "cao" hoặc mức cao hơn trong thang của công cụ THÌ CHK-S5-07 không đạt | Mức "cao" của từng công cụ khai báo trên SCR-56 (Open item 37) |
| BR-S5-25 | Lớp của TSK | Phạm vi: mọi TSK của kế hoạch. Mỗi TSK thuộc đúng một lớp: cơ sở dữ liệu (thực thể, migration), backend (quy tắc nghiệp vụ), API (điểm cuối), frontend (màn hình), tích hợp (API-nn với hệ thống ngoài), khác (cấu hình, công cụ, khung mã). KHI một TSK không khai báo lớp THÌ kế hoạch không duyệt được (ERR-S5-08) | Thứ tự xây mặc định: cơ sở dữ liệu, backend, API, frontend, tích hợp. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22) |
| BR-S5-26 | Cách tính phủ thiết kế | Phạm vi: kế hoạch TSK của một đợt. Tập mục thiết kế của đợt gồm mọi thực thể dữ liệu, điểm cuối API, SCR và API-nn mà các FR của đợt liên kết tới trong SRS và DDD. Một mục được phủ KHI có ít nhất một TSK không ở Không áp dụng của kế hoạch khai báo mục đó, HOẶC một TSK ở Đã nhận của đợt trước đã khai báo mục đó, HOẶC mục được ghi "để lại" kèm lý do từ 10 ký tự. Tỷ lệ phủ = số mục được phủ ÷ tổng số mục × 100, làm tròn 1 chữ số thập phân. KHI tỷ lệ phủ nhỏ hơn 100,0 % THÌ kế hoạch không duyệt được | Ví dụ: đợt có 4 thực thể, 9 điểm cuối, 3 SCR, 1 API-nn, tổng 17 mục; 15 mục có TSK, 1 mục để lại, 1 mục chưa phủ. Tỷ lệ phủ = 16 ÷ 17 × 100 = 94,1 %: không duyệt được. Ở cổng 5, CHK-S5-13 tính lại với TSK ở Đã nhận |
| BR-S5-27 | Cảnh báo cỡ TSK | Phạm vi: kế hoạch TSK trên SCR-53. KHI một TSK có hơn 10 bước thực hiện hoặc hơn 15 tệp dự kiến THÌ SCR-53 hiển thị cảnh báo "nên tách" ở dòng TSK đó; cảnh báo không chặn việc duyệt (chờ xác nhận, Open item 58) | Ví dụ: TSK có 11 bước và 6 tệp: có cảnh báo. TSK có 10 bước và 15 tệp: không có cảnh báo |

## 6. Dữ liệu

### 6.1. Đối tượng và thuộc tính

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Kế hoạch công việc (kế hoạch triển khai chi tiết) | Đợt; danh sách FR và DEF của đợt; số bản; trạng thái (Chưa duyệt, Đã duyệt, Đang sửa đổi); cách tiếp cận; thứ tự xây theo lớp; các mốc; rủi ro và giả định; mã commit cơ sở; mục thiết kế để lại; người duyệt; thời điểm | Mỗi FR của đợt có ít nhất 1 TSK và tỷ lệ phủ thiết kế bằng 100,0 % khi duyệt |
| TSK | Mã; mô tả; lớp; mốc; CMP; FR liên quan; DEF liên quan; mục thiết kế phải hiện thực; TSK phụ thuộc; các bước thực hiện; điều kiện hoàn thành; trạng thái; dấu cần rà lại và nguyên nhân; nhánh; số lần trả lại | Ít nhất 1 FR hoặc 1 DEF; đúng 1 lớp; ít nhất 1 bước thực hiện khi duyệt |
| Bước thực hiện | TSK; số thứ tự; việc làm; tệp dự kiến tạo hoặc sửa; mã BR mà test phải ghi; cách kiểm tra bước xong | Số thứ tự từ 1, liên tục trong một TSK; tệp dự kiến nằm ngoài `docs` và `.sdlc` |
| Bản sửa đổi kế hoạch | Kế hoạch; số bản; lý do; người mở; thời điểm mở; người duyệt; thời điểm duyệt; danh sách TSK thêm, sửa, bỏ | Tối đa 1 bản chưa duyệt cho mỗi kế hoạch |
| Mục thiết kế để lại | Kế hoạch; mục thiết kế; lý do | Lý do từ 10 đến 1.000 ký tự |
| Gói ngữ cảnh | TSK; danh sách mục (tài liệu, mục, mã commit); mục do người dùng thêm, bớt | |
| Thay đổi mã | TSK; commit; tệp đã đổi; mã FR, DEF, BR ghi trong commit và trong test | |
| Kết quả kiểm tra của TSK | TSK; loại kiểm tra; công cụ; kết quả (đạt, không đạt, không chạy được); phát hiện (mức, vị trí, mô tả) | |
| Cấu hình công cụ kiểm tra | Loại kiểm tra; lệnh chạy; thư mục chạy; thời gian chờ; cách đọc kết quả; mức được coi là "cao" | Loại kiểm tra Chặn phải có cấu hình trước khi giao TSK đầu tiên |

### 6.2. Trạng thái TSK

```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> SanSang: Kế hoạch hoặc bản sửa đổi được duyệt
    SanSang --> DangLam: Giao việc
    DangLam --> ChoNhan: Tác tử xong, đã có kết quả kiểm tra và review
    ChoNhan --> DangLam: Trả lại kèm lý do
    ChoNhan --> DaNhan: Lập trình viên nhận, gộp nhánh thành công
    Moi --> KhongApDung: Bị gộp hoặc bị bỏ trước khi duyệt
    SanSang --> KhongApDung: Bị gộp hoặc bị bỏ trong bản sửa đổi được duyệt
```

"Cần rà lại" (FR-S5-22) là một dấu trên TSK, không phải một trạng thái: TSK giữ trạng thái đang có, và không giao được cho tới khi dấu được gỡ.

Trạng thái của kế hoạch: Chưa duyệt, sang Đã duyệt khi trưởng nhóm kỹ thuật duyệt; Đã duyệt sang Đang sửa đổi khi mở bản sửa đổi; Đang sửa đổi về Đã duyệt khi bản sửa đổi được duyệt hoặc bị hủy. Khi bản sửa đổi bị hủy, kế hoạch giữ nội dung và số bản trước đó.

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 5 dùng chung SCR-06, SCR-10, SCR-11, SCR-22 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-53 | Kế hoạch triển khai chi tiết và bảng TSK | Chọn FR của đợt; phần tổng quan (cách tiếp cận, thứ tự xây theo lớp, mốc, rủi ro, số bản, mã commit cơ sở); bảng TSK với lớp, mốc, CMP, FR, phụ thuộc, số bước, trạng thái, dấu cần rà lại, cảnh báo cỡ; sửa, gộp, tách, sắp lại TSK và sửa bước thực hiện; bảng phủ thiết kế với mục chưa phủ và mục để lại; FR chưa có TSK; tiến độ theo lớp và theo mốc; danh sách bản sửa đổi; nút duyệt, nút mở bản sửa đổi | FR-S5-01, FR-S5-02, FR-S5-17 đến 21, FR-S5-23 | Sửa, duyệt, mở bản sửa đổi: Người soạn giữ vai trò Trưởng nhóm kỹ thuật |
| SCR-54 | Chi tiết TSK | Trạng thái; các bước thực hiện; mục thiết kế phải hiện thực; dấu cần rà lại kèm nguyên nhân; gói ngữ cảnh; tiến độ tác tử; thay đổi mã theo tệp, đánh dấu tệp ngoài danh sách dự kiến; kết quả từng kiểm tra; điểm gắn cờ; nút giao việc, dừng, nhận, trả lại, tạo CR, xác nhận đã rà | FR-S5-03, FR-S5-04, FR-S5-11, FR-S5-13, FR-S5-15, FR-S5-19, FR-S5-22 | Thao tác: Người soạn |
| SCR-55 | Truy vết FR tới mã nguồn | Mỗi FR: TSK, tệp mã nguồn đã đổi, unit test; mỗi BR: unit test ghi mã BR | FR-S5-12 | Mọi quyền |
| SCR-56 | Cấu hình công cụ kiểm tra | Biểu mẫu ở mục 7.2 cho từng loại kiểm tra | FR-S5-10 | Quản trị dự án |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-53 Kế hoạch triển khai chi tiết, phần tổng quan, mục để lại và bản sửa đổi:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Cách tiếp cận | Văn bản nhiều dòng | M | Do tác tử lập kế hoạch soạn | 50 đến 10.000 ký tự: ERR-S5-08 |
| 2 | Thứ tự xây theo lớp | Danh sách sắp lại được | M | Cơ sở dữ liệu, backend, API, frontend, tích hợp, khác | Có đủ mọi lớp đang có TSK (BR-S5-25) |
| 3 | Mốc | Danh sách tên | O | (trống) | Mỗi tên 1 đến 100 ký tự, không trùng trong kế hoạch |
| 4 | Rủi ro và giả định | Văn bản nhiều dòng | O | Do tác tử lập kế hoạch soạn | Tối đa 10.000 ký tự |
| 5 | Lý do để lại | Văn bản | M khi ghi một mục thiết kế là để lại | (trống) | 10 đến 1.000 ký tự: ERR-S5-08 |
| 6 | Lý do sửa đổi | Văn bản nhiều dòng | M khi mở bản sửa đổi | (trống) | 10 đến 5.000 ký tự: ERR-S5-10 |
| 7 | FR của đợt | Chọn nhiều, tìm theo mã | M | FR thuộc pha hiện tại chưa nằm trong đợt nào đã duyệt | Ít nhất 1 FR; chỉ FR của bản SRS Đã ký; khi duyệt, mỗi FR của đợt phải có ít nhất một TSK (FR-S5-17) |

SCR-53 Kế hoạch triển khai chi tiết, một TSK và các bước thực hiện của nó (bổ sung cho các trường mô tả, CMP, FR, phụ thuộc, điều kiện hoàn thành đã có):

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Lớp | Chọn một | M | Do tác tử lập kế hoạch đặt | Một trong 6 lớp của BR-S5-25: ERR-S5-08 |
| 2 | Mốc | Chọn một | O | (trống) | Một mốc đã khai báo ở phần tổng quan |
| 3 | Mục thiết kế phải hiện thực | Chọn nhiều | O | Do tác tử lập kế hoạch đặt | Thực thể, điểm cuối, SCR, API-nn tồn tại trong SRS và DDD |
| 4 | Bước: việc làm | Văn bản nhiều dòng | M | Do tác tử lập kế hoạch soạn | 10 đến 2.000 ký tự; mỗi TSK ít nhất 1 bước: ERR-S5-08 |
| 5 | Bước: tệp dự kiến | Danh sách đường dẫn | O | (trống) | Đường dẫn tương đối trong repo, ngoài `docs` và `.sdlc` |
| 6 | Bước: mã BR của test | Chọn nhiều | O | (trống) | BR tồn tại và được một FR của TSK tham chiếu |
| 7 | Bước: cách kiểm tra xong | Văn bản | M | (trống) | 1 đến 500 ký tự |

SCR-54 Chi tiết TSK, phần trả lại:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Lý do trả lại | Văn bản nhiều dòng | M khi trả lại | (trống) | 10 đến 5.000 ký tự: ERR-S5-03; được chuyển cho tác tử code ở lần chạy sau |

SCR-56 Cấu hình công cụ kiểm tra (lặp cho từng loại: build, unit test, quy chuẩn mã, hợp đồng API, migration, quét mã tĩnh, quét bí mật, quét thư viện phụ thuộc):

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Lệnh chạy | Văn bản | M | (trống) | 1 đến 500 ký tự; không chứa thông tin bí mật (NFR-13) |
| 2 | Thư mục chạy | Văn bản | M | Gốc repo | Đường dẫn tương đối trong repo |
| 3 | Thời gian chờ | Số nguyên (phút) | M | 30 | Từ 1 đến 240 |
| 4 | Cách đọc kết quả | Chọn một | M | Theo mã thoát | Theo mã thoát; theo tệp báo cáo có cấu trúc |
| 5 | Mức được coi là "cao" | Văn bản | M với ba loại quét | (trống) | Tên mức trong thang của công cụ (BR-S5-24) |

## 8. Tích hợp

### 8.1. API-08 Tác tử code

| Mục | Nội dung |
|---|---|
| Mục đích | Giao một TSK cho tác tử code chạy trên Claude |
| FR liên quan | FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16, FR-S5-19 |
| Đầu vào | Mô tả TSK và điều kiện hoàn thành; các bước thực hiện của TSK; gói ngữ cảnh; nhánh của TSK; quy ước commit; lý do trả lại của lần trước nếu có |
| Đầu ra | Trạng thái (hoàn thành, bị dừng, lỗi); danh sách commit trên nhánh của TSK; diễn biến từng bước; lượng sử dụng |
| Ràng buộc | Tác tử chỉ ghi vào nhánh của TSK. Tác tử không có quyền gộp vào nhánh chính (BR-S5-05). Tác tử không nhận thông tin bí mật của môi trường. Sửa tài liệu đã ký bị phát hiện theo BR-COR-04 |
| Thời gian chờ, gọi lại, mã lỗi | Như API-01 |

Công cụ tác tử code cụ thể chờ TSD (Open item 36).

### 8.2. API-09 Công cụ kiểm tra của dự án

| Mục | Nội dung |
|---|---|
| Mục đích | Chạy một công cụ kiểm tra do dự án cấu hình và đọc kết quả |
| FR liên quan | FR-S5-08, FR-S5-09, FR-S5-10 |
| Đầu vào | Lệnh chạy; thư mục chạy; thời gian chờ; nhánh hoặc commit cần kiểm tra |
| Đầu ra | Mã thoát; tệp báo cáo; danh sách phát hiện (mức, vị trí, mô tả) khi đọc theo tệp báo cáo |
| Điều kiện đạt | Đọc theo mã thoát: mã thoát bằng 0. Đọc theo tệp báo cáo: không có phát hiện ở mức "cao" trở lên |
| Thời gian chờ | Theo cấu hình của từng công cụ; quá thời gian thì kết quả là "không chạy được" |
| Gọi lại | Không gọi lại tự động |
| Mã lỗi | ERR-S5-05 |

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S5-01 | Giao TSK khi kế hoạch chưa duyệt | Kế hoạch công việc chưa được duyệt | Không giao việc | Duyệt kế hoạch trên SCR-53 | SCR-54 |
| ERR-S5-02 | Giao TSK khi còn TSK phụ thuộc chưa Đã nhận | Còn công việc phụ thuộc chưa xong, kèm mã TSK | Không giao việc | Hoàn tất TSK phụ thuộc | SCR-54 |
| ERR-S5-03 | Trả lại TSK không có lý do | Cần nhập lý do trả lại | Không đổi trạng thái | Nhập lý do | SCR-54 |
| ERR-S5-04 | Gộp nhánh của TSK vào nhánh chính bị xung đột | Không gộp được do xung đột, kèm danh sách tệp | Không gộp; TSK giữ ở Chờ nhận | Trả lại TSK để tác tử cập nhật nhánh, hoặc sửa tay | SCR-54 |
| ERR-S5-05 | Công cụ kiểm tra chưa cấu hình, không chạy được hoặc quá thời gian chờ | Kiểm tra không chạy được, kèm loại kiểm tra | Ghi kết quả "không chạy được" | Kiểm tra cấu hình trên SCR-56 | SCR-54, SCR-10 |
| ERR-S5-06 | Nhận TSK khi còn kiểm tra loại Chặn không đạt | Còn kiểm tra chưa đạt | Không gộp nhánh | Trả lại TSK hoặc sửa mã | SCR-54 |
| ERR-S5-07 | Duyệt kế hoạch khi có FR của đợt chưa có TSK, hoặc phụ thuộc tạo thành vòng | Kế hoạch chưa hợp lệ, kèm danh sách FR hoặc TSK | Không duyệt | Bổ sung TSK hoặc sửa phụ thuộc | SCR-53 |
| ERR-S5-08 | Duyệt kế hoạch hoặc bản sửa đổi khi còn mục thiết kế chưa phủ, còn TSK thiếu lớp hoặc thiếu bước thực hiện, hoặc một trường của phần tổng quan, mục để lại sai độ dài | Kế hoạch chưa đủ chi tiết, kèm danh sách mục thiết kế, TSK hoặc trường | Không duyệt | Thêm TSK, ghi mục để lại kèm lý do, hoặc bổ sung bước thực hiện | SCR-53 |
| ERR-S5-09 | Giao TSK đang mang dấu cần rà lại, không có bước thực hiện, hoặc nằm trong bản sửa đổi chưa duyệt | Công việc cần được rà lại trước khi giao, kèm nguyên nhân | Không giao việc | Xác nhận đã rà trên SCR-54, hoặc duyệt bản sửa đổi trên SCR-53 | SCR-54 |
| ERR-S5-10 | Mở bản sửa đổi không có lý do, hoặc khi kế hoạch đã có bản sửa đổi chưa duyệt, hoặc sửa một TSK ở Đã nhận | Không mở hoặc không lưu được bản sửa đổi, kèm nguyên nhân | Không đổi kế hoạch | Nhập lý do; duyệt hoặc hủy bản sửa đổi đang mở | SCR-53 |

## 10. Cổng 5

Vai trò ký mặc định: Trưởng nhóm kỹ thuật. Tầng mà cổng 5 chịu trách nhiệm cho CHK-COR-04: TSK (nối lên FR hoặc DEF). Mọi kiểm tra chạy trên nhánh chính tại mã commit của lần nộp.

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S5-01 | Chặn | Mọi commit trên nhánh chính kể từ lần cổng 5 Đã ký gần nhất | Mỗi commit ghi một mã TSK tồn tại và ít nhất một mã FR hoặc DEF tồn tại; trừ commit được miễn theo BR-S5-21 | Mã commit, phần còn thiếu |
| CHK-S5-02 | Chặn | Mọi FR của đợt | Mỗi FR có ít nhất một TSK ở Đã nhận (BR-S5-02) | Mã FR |
| CHK-S5-03 | Chặn | Kết quả build qua API-09 | Đạt | Thông báo của công cụ |
| CHK-S5-04 | Chặn | Kết quả unit test và kiểm tra quy chuẩn mã qua API-09 | Cả hai đạt; số test không đạt bằng 0 | Tên test hoặc vị trí vi phạm quy chuẩn |
| CHK-S5-05 | Chặn | Kết quả kiểm tra hợp đồng API | Số khác biệt với đặc tả API trong DDD bằng 0 (BR-S5-03) | Điểm cuối, trường, giá trị ở DDD, giá trị thực tế |
| CHK-S5-06 | Chặn | Kết quả đối chiếu migration | Số khác biệt với mô hình dữ liệu trong DDD bằng 0 (BR-S5-04) | Thực thể, thuộc tính, khác biệt |
| CHK-S5-07 | Chặn | Kết quả quét mã tĩnh và quét thư viện phụ thuộc | Không có phát hiện ở mức "cao" trở lên theo BR-S5-24 | Công cụ, mức, vị trí, mô tả |
| CHK-S5-08 | Chặn | Kết quả quét thông tin bí mật | Số phát hiện bằng 0 | Vị trí; không hiển thị giá trị bí mật |
| CHK-S5-09 | Chặn | Mọi BR được các FR của đợt tham chiếu | Mỗi BR có ít nhất một unit test ghi mã BR | Mã BR |
| CHK-S5-10 | Gắn cờ | Thay đổi mã của đợt | Không có thay đổi bỏ qua, vô hiệu hóa hoặc xóa một test đang có (BR-S5-06) | Commit, tệp test, loại thay đổi |
| CHK-S5-11 | Gắn cờ | Thay đổi mã của từng TSK | Tác tử review đánh giá thay đổi nằm trong phạm vi của TSK | Mã TSK, tệp ngoài phạm vi |
| CHK-S5-12 | Thống kê | Đợt | (không có điều kiện đạt) | Tỷ lệ phủ mã của unit test do công cụ báo; số TSK; số lần trả lại; số bản sửa đổi của kế hoạch; số mục thiết kế để lại |
| CHK-S5-13 | Chặn | Mọi mục thiết kế của đợt theo BR-S5-26 | Mỗi mục có ít nhất một TSK ở Đã nhận khai báo mục đó, hoặc được ghi để lại kèm lý do (BR-S5-09); kế hoạch ở Đã duyệt, không có bản sửa đổi chưa duyệt | Mục thiết kế, loại mục |
| CHK-S5-14 | Gắn cờ | Thay đổi mã của từng TSK và tệp dự kiến trong các bước thực hiện của TSK đó | Mọi tệp đã đổi nằm trong danh sách tệp dự kiến; TSK không khai báo tệp dự kiến nào thì không xét | Mã TSK, tệp ngoài danh sách |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Từ DDD đã ký của dự án mẫu, hệ thống tạo kế hoạch TSK trong đó 100 % FR của đợt có ít nhất một TSK | FR-S5-01, FR-S5-17 |
| 2 | Một TSK của dự án mẫu được tác tử code thực hiện và qua đủ kiểm tra loại Chặn, người dùng không dán tài liệu bằng tay | FR-S5-03, FR-S5-04 |
| 3 | Mã nguồn có cài sẵn 1 commit không có mã FR, 1 API lệch đặc tả và 1 khóa bí mật trong mã bị cổng 5 chặn với đúng 3 vi phạm thuộc CHK-S5-01, CHK-S5-05, CHK-S5-08 | Cổng 5 |
| 4 | Từ một FR, người dùng mở được danh sách tệp mã nguồn và unit test liên quan trong tối đa 2 lần bấm | FR-S5-12 |
| 5 | Nhận một TSK có unit test không đạt bị từ chối với ERR-S5-06; nhánh chính không đổi | BR-S5-23, FR-S5-15 |
| 6 | Một commit chỉ đổi tệp trong `docs` không bị CHK-S5-01 tính là vi phạm; commit đổi cả `docs` và mã nguồn mà thiếu mã TSK thì bị tính | BR-S5-21 |
| 7 | TSK sửa một DEF mà không có test ghi mã DEF không nhận được | FR-S5-16, BR-S5-07 |
| 8 | Kế hoạch của dự án mẫu có cài sẵn 1 điểm cuối API và 1 màn hình không có TSK nào khai báo bị từ chối duyệt với ERR-S5-08, kèm đúng 2 mục chưa phủ; sau khi thêm 1 TSK và ghi 1 mục để lại kèm lý do thì duyệt được | FR-S5-20, BR-S5-26 |
| 9 | Một TSK không có bước thực hiện không giao được (ERR-S5-09). Với TSK có bước thực hiện, đầu vào của tác tử code chứa đủ các bước theo đúng thứ tự | FR-S5-19, BR-S5-08 |
| 10 | Sau khi duyệt một bản sửa đổi thêm 1 TSK, số bản của kế hoạch tăng đúng 1, TSK mới ở Sẵn sàng, các TSK Đã nhận không đổi. Một CR được duyệt trên một FR của đợt làm các TSK chưa nhận tham chiếu FR đó mang dấu cần rà lại và không giao được | FR-S5-21, FR-S5-22 |

Trên dự án mẫu, mã nguồn của chính SDLC Studio được viết qua giai đoạn này kể từ khi giai đoạn này dùng được.

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S5-11 | BRQ-S5-01 | FR-S5-01 |
| BRQ-S5-12 | BRQ-S5-01 | FR-S5-02, FR-S5-17 |
| BRQ-S5-13 | BRQ-S5-01 | FR-S5-03 |
| BRQ-S5-14 | BRQ-S5-01 | FR-S5-04 |
| BRQ-S5-15 | BRQ-S5-02 | FR-S5-05, FR-S5-15 |
| BRQ-S5-16 | BRQ-S5-02 | FR-S5-06 |
| BRQ-S5-17 | BRQ-S5-02 | FR-S5-07, FR-S5-16 |
| BRQ-S5-18 | BRQ-S5-03 | FR-S5-08 |
| BRQ-S5-19 | BRQ-S5-03 | FR-S5-09 |
| BRQ-S5-20 | BRQ-S5-03 | FR-S5-10 |
| BRQ-S5-21 | BRQ-S5-01 | FR-S5-11 |
| BRQ-S5-22 | BRQ-S5-02 | FR-S5-12 |
| BRQ-S5-23 | BRQ-S5-01 | FR-S5-13 |
| BRQ-S5-24 | BRQ-S5-01 | FR-S5-14 |
| BRQ-S5-25 | BRQ-S5-01 | FR-S5-18 |
| BRQ-S5-26 | BRQ-S5-01 | FR-S5-19 |
| BRQ-S5-27 | BRQ-S5-01 | FR-S5-20 |
| BRQ-S5-28 | BRQ-S5-01 | FR-S5-21, FR-S5-22 |
| BRQ-S5-29 | BRQ-S5-01 | FR-S5-23 |

19 trên 19 yêu cầu chi tiết của BRD-05 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 36, 37, 38, 58. Open item 48 đã đóng ở bản 0.3.
