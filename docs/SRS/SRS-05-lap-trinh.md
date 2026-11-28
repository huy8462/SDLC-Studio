# SRS-05. Giai đoạn 5: lập trình

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-05 |
| Phiên bản | 0.1 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.md) bản 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.md) bản 0.1 |
| BRD nguồn | [BRD-05](../BRD/BRD-05-lap-trinh.md) bản 0.2: BRQ-S5-11 đến BRQ-S5-24, BR-S5-01 đến 07, CHK-S5-01 đến 12 |
| Chức năng | 15 |

## Bảng ghi nhận thay đổi

| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-05 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S5-01 đến FR-S5-14 ứng lần lượt với BRQ-S5-11 đến BRQ-S5-24.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp chuyển thiết kế đã ký thành mã nguồn chạy được. SDLC Studio không tự xây tác tử lập trình: hệ thống tách thiết kế thành công việc, cấp đúng tài liệu cho tác tử code chạy trên Claude, kiểm tra đầu ra, và giữ liên kết giữa mã nguồn với yêu cầu.

### 1.2. Phạm vi

Trong phạm vi: kế hoạch công việc và TSK, gói ngữ cảnh, giao việc cho tác tử code, nhánh của TSK, quy ước ghi mã trong commit, các kiểm tra tự động, review mã, nhận hoặc trả lại TSK, truy vết FR tới mã nguồn, cổng 5. Màn hình SCR-53 đến SCR-56. Tích hợp API-08, API-09.

Ngoài phạm vi: tự xây tác tử lập trình; thay công cụ quản lý mã nguồn và CI; SIT và UAT (giai đoạn 6); triển khai lên môi trường thật (giai đoạn 7); yêu cầu gộp nhánh trên GitHub ở Pha 3 (chờ xác nhận, Open item 38).

"Đợt" trong tài liệu này là tập FR mà trưởng nhóm kỹ thuật đưa vào một kế hoạch công việc; mỗi lần nộp vào cổng 5 ứng với một đợt.

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Trưởng nhóm kỹ thuật | Người soạn, Người ký | Duyệt kế hoạch công việc, ký cổng 5 |
| Lập trình viên | Người soạn | Giao việc cho tác tử, xem thay đổi, nhận hoặc trả lại TSK, sửa mã |
| Tác tử lập kế hoạch | (tác tử) | Tách DDD thành TSK |
| Tác tử code | (tác tử) | Viết mã, migration, unit test theo từng TSK |
| Tác tử review | (tác tử) | Rà soát thay đổi mã trong phiên riêng |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | TSD, DDD ở Đã ký (bắt buộc); thiết kế giao diện và bộ quy chuẩn ở Đã ký (khi dự án có giao diện); SRS ở Đã ký | `docs` |
| Đầu vào | DEF từ giai đoạn 6 hoặc giai đoạn 7 (khi sửa lỗi) | `docs/TEST` |
| Đầu ra | Kế hoạch công việc, sinh mã TSK | `.sdlc`, thư mục kế hoạch |
| Đầu ra | Mã nguồn, migration cơ sở dữ liệu, unit test | Thư mục mã nguồn của repo |
| Đầu ra | Báo cáo kiểm tra của từng TSK và của đợt | `.sdlc/gates` |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[TSD, DDD, thiết kế giao diện Đã ký] --> B[Tác tử lập kế hoạch tách DDD thành TSK: SCR-53]
    B --> C[Trưởng nhóm kỹ thuật sửa, gộp, tách, sắp lại và duyệt]
    C --> D[Chọn một TSK Sẵn sàng; hệ thống lập gói ngữ cảnh: SCR-54]
    D --> E[Giao cho tác tử code trên nhánh riêng của TSK]
    E --> F[Hệ thống chạy kiểm tra của TSK; tác tử review rà soát]
    F --> G{Lập trình viên quyết định}
    G -- Trả lại kèm lý do --> E
    G -- Phát hiện thiết kế sai --> H[Tạo CR trên DDD hoặc SRS]
    G -- Nhận --> I[Gộp nhánh TSK vào nhánh chính]
    I --> J{Mọi TSK của đợt đã nhận?}
    J -- Chưa --> D
    J -- Rồi --> K[Nộp vào cổng 5]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Trưởng nhóm kỹ thuật | Chọn FR của đợt; bấm lập kế hoạch | SCR-53 | Chạy tác tử lập kế hoạch; cấp mã TSK; TSK ở trạng thái Mới | 2 | Cổng 3 hoặc cổng 4 chưa Đã ký: ERR-GAT-01 |
| 2 | Trưởng nhóm kỹ thuật | Sửa, gộp, tách, sắp lại TSK; bấm duyệt | SCR-53 | Kiểm tra mỗi FR của đợt có TSK; chuyển TSK sang Sẵn sàng | 3 | FR-S5-02, FR-S5-17 |
| 3 | Lập trình viên | Mở một TSK; xem gói ngữ cảnh; bấm giao việc | SCR-54 | Kiểm tra TSK phụ thuộc; tạo nhánh; chạy tác tử code (API-08); TSK sang Đang làm | 4 | ERR-S5-01, ERR-S5-02 |
| 4 | Hệ thống | (không có) | SCR-54 | Khi tác tử xong: chạy kiểm tra của TSK (API-09); chạy tác tử review; TSK sang Chờ nhận | 5 | FR-S5-08 đến 10 |
| 5 | Lập trình viên | Xem thay đổi mã, kết quả kiểm tra, điểm gắn cờ; nhận hoặc trả lại | SCR-54 | Nhận: gộp nhánh vào nhánh chính, TSK sang Đã nhận. Trả lại: TSK về Đang làm, tác tử chạy lại với lý do trả lại | 3 hoặc 6 | BR-S5-05, BR-S5-23 |
| 6 | Trưởng nhóm kỹ thuật | Nộp vào cổng 5 | SCR-06 | Chạy mọi kiểm tra trên nhánh chính; theo SRS-00 mục 2.1 | Kết thúc | |

## 3. Use case

### 3.1. Danh sách use case

| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-15.1 | Lập và duyệt kế hoạch công việc | Trưởng nhóm kỹ thuật, tác tử lập kế hoạch | Must Have | FR-S5-01, FR-S5-02, FR-S5-17 |
| UC-15.2 | Giao TSK cho tác tử code | Lập trình viên, tác tử code | Must Have | FR-S5-03 đến 07, FR-S5-14, FR-S5-16 |
| UC-15.3 | Nhận hoặc trả lại TSK | Lập trình viên | Must Have | FR-S5-08 đến 11, FR-S5-15 |
| UC-15.4 | Tra truy vết FR tới mã nguồn và tạo CR từ TSK | Lập trình viên | Must Have | FR-S5-12, FR-S5-13 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-15.2 |
| Name | Giao TSK cho tác tử code |
| Description | Là lập trình viên, tôi muốn giao một TSK cho tác tử code cùng đúng các mục tài liệu liên quan, để không phải dán tài liệu bằng tay |
| Actor(s) | Lập trình viên; tác tử code |
| Priority | Must Have |
| Trigger | Lập trình viên bấm "Giao việc" trên SCR-54 |
| Pre-Condition(s) | Kế hoạch đã duyệt; TSK ở Sẵn sàng; mọi TSK mà nó phụ thuộc ở Đã nhận; kết nối Claude đã cấu hình |
| Post-Condition(s) | Có một nhánh riêng của TSK chứa các commit của tác tử, mỗi commit ghi mã TSK và ít nhất một mã FR hoặc DEF; TSK ở Chờ nhận kèm kết quả kiểm tra và điểm gắn cờ |
| Basic Flow | 1. Hệ thống lập gói ngữ cảnh: các mục của SRS, DDD và thiết kế giao diện mà TSK tham chiếu, cùng bộ quy chuẩn giao diện nếu TSK có giao diện. 2. Hệ thống hiển thị gói ngữ cảnh; lập trình viên xác nhận. 3. Hệ thống tạo nhánh của TSK từ nhánh chính. 4. Hệ thống chạy tác tử code với gói ngữ cảnh, điều kiện hoàn thành và quy ước commit. 5. Tác tử viết test, viết mã, chạy kiểm tra cục bộ, commit vào nhánh của TSK. 6. Hệ thống chạy các kiểm tra của TSK qua API-09 và chạy tác tử review. 7. Hệ thống chuyển TSK sang Chờ nhận |
| Alternative Flow | 2a. Lập trình viên thêm hoặc bớt mục trong gói ngữ cảnh trước khi xác nhận. 4a. TSK sửa một DEF: gói ngữ cảnh có thêm DEF, và điều kiện hoàn thành có thêm "có test tái hiện lỗi ghi mã DEF" (BR-S5-07). 5a. Lập trình viên dừng tác tử: TSK giữ ở Đang làm; các commit đã có trên nhánh được giữ |
| Exception Flow | 1a. Kế hoạch chưa duyệt: ERR-S5-01. 1b. Còn TSK phụ thuộc chưa Đã nhận: ERR-S5-02. 6a. Một công cụ kiểm tra không chạy được: ERR-S5-05; kiểm tra đó ghi kết quả "không chạy được" và được tính là không đạt |
| Business Rules | BR-S5-01, BR-S5-05, BR-S5-07, BR-S5-21, BR-S5-22 |
| Non-Functional Requirement | NFR-01, NFR-13 |

## 4. Yêu cầu chức năng

| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S5-01 | Hệ thống tách DDD thành danh sách TSK cho các FR của đợt. Mỗi TSK có: mã, mô tả, CMP, FR liên quan, TSK phụ thuộc, điều kiện hoàn thành | BRQ-S5-11 | Bắt buộc | 3 |
| FR-S5-02 | Trước khi duyệt kế hoạch, người dùng sửa, gộp, tách và sắp lại TSK trên web; mã của TSK bị gộp hoặc bị bỏ không được cấp lại | BRQ-S5-12 | Bắt buộc | 3 |
| FR-S5-03 | Với mỗi TSK, hệ thống lập gói ngữ cảnh gồm các mục của SRS, DDD và thiết kế giao diện mà TSK tham chiếu, và hiển thị gói này cho người dùng trước khi giao việc | BRQ-S5-13 | Bắt buộc | 3 |
| FR-S5-04 | Hệ thống giao TSK cho tác tử code chạy trên Claude qua API-08, hiển thị tiến độ, và cho người dùng dừng tác tử | BRQ-S5-14 | Bắt buộc | 3 |
| FR-S5-05 | Mỗi TSK làm trên một nhánh riêng tạo từ nhánh chính. Thay đổi của TSK chỉ được gộp vào nhánh chính khi lập trình viên nhận TSK | BRQ-S5-15 | Bắt buộc | 3 |
| FR-S5-06 | Mỗi commit của TSK và commit gộp nhánh ghi mã TSK và ít nhất một mã FR hoặc DEF trong thông điệp commit; hệ thống kiểm tra điều này trước khi gộp | BRQ-S5-16 | Bắt buộc | 3 |
| FR-S5-07 | Tác tử code viết ít nhất một unit test cho mỗi BR mà TSK thực hiện; tên hoặc chú thích của test ghi mã BR | BRQ-S5-17 | Bắt buộc | 3 |
| FR-S5-08 | Hệ thống chạy kiểm tra hợp đồng API: đối chiếu API thực tế của mã nguồn với đặc tả API trong DDD về điểm cuối, tên trường, kiểu, tính bắt buộc, mã lỗi | BRQ-S5-18 | Bắt buộc | 3 |
| FR-S5-09 | Hệ thống đối chiếu cấu trúc dữ liệu do migration tạo ra với mô hình dữ liệu trong DDD về thực thể, thuộc tính, kiểu, ràng buộc | BRQ-S5-19 | Bắt buộc | 3 |
| FR-S5-10 | Hệ thống chạy quét mã tĩnh về bảo mật, quét thông tin bí mật và quét lỗ hổng của thư viện phụ thuộc bằng công cụ do dự án cấu hình trên SCR-56 (chờ xác nhận, Open item 37) | BRQ-S5-20 | Bắt buộc | 3 |
| FR-S5-11 | Màn hình TSK hiển thị: trạng thái, gói ngữ cảnh, tiến độ tác tử, thay đổi mã theo tệp, kết quả từng kiểm tra, điểm gắn cờ của review | BRQ-S5-21 | Bắt buộc | 3 |
| FR-S5-12 | Màn hình truy vết hiển thị cho mỗi FR: các TSK, các tệp mã nguồn đã đổi, các unit test; mở được từ một FR trong tối đa 2 lần bấm | BRQ-S5-22 | Bắt buộc | 3 |
| FR-S5-13 | Từ màn hình TSK, người dùng mở biểu mẫu CR trên DDD hoặc SRS đã điền sẵn mã liên quan của TSK | BRQ-S5-23 | Bắt buộc | 3 |
| FR-S5-14 | Khi TSK có giao diện, gói ngữ cảnh có bộ quy chuẩn giao diện của giai đoạn 4, và giao diện của sản phẩm dùng các giá trị của bộ quy chuẩn đó | BRQ-S5-24 | Nên có | 3 |
| FR-S5-15 | Hệ thống quản lý trạng thái TSK theo mục 6.2. Lập trình viên nhận hoặc trả lại TSK ở Chờ nhận; trả lại bắt buộc có lý do; tác tử không tự gộp nhánh | BRQ-S5-15 | Bắt buộc | 3 |
| FR-S5-16 | Khi TSK sửa một DEF, hệ thống yêu cầu thay đổi có ít nhất một test ghi mã DEF đó (BR-S5-07) | BRQ-S5-17 | Bắt buộc | 3 |
| FR-S5-17 | Hệ thống chỉ cho giao TSK sau khi trưởng nhóm kỹ thuật duyệt kế hoạch; khi duyệt, hệ thống kiểm tra mỗi FR của đợt có ít nhất một TSK | BRQ-S5-12 | Bắt buộc | 3 |

## 5. Quy tắc nghiệp vụ

BR-S5-01 đến BR-S5-07 giữ nguyên mã và nội dung ở mục 6 của BRD-05. Quy tắc bổ sung:

| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S5-21 | Commit được miễn ghi mã | Làm rõ NGOẠI LỆ của BR-S5-01: commit chỉ đổi tệp trong `docs` và `.sdlc` được miễn. KHI một commit đổi cả tệp trong hai thư mục đó và tệp ngoài hai thư mục đó THÌ không được miễn | Áp dụng cho CHK-S5-01 |
| BR-S5-22 | Thứ tự phụ thuộc | KHI một TSK có TSK phụ thuộc chưa ở Đã nhận THÌ không giao được TSK đó (ERR-S5-02). KHI khai báo phụ thuộc tạo thành vòng THÌ kế hoạch không duyệt được | |
| BR-S5-23 | Điều kiện nhận TSK | KHI một kiểm tra loại Chặn của TSK không đạt hoặc không chạy được THÌ lập trình viên không nhận được TSK (ERR-S5-06). Kiểm tra loại Chặn của TSK: build, unit test, quy chuẩn mã, hợp đồng API, migration, quét bảo mật, quét bí mật, quy ước commit, và test ghi mã DEF đối với TSK sửa lỗi | Điểm gắn cờ của review không chặn việc nhận |
| BR-S5-24 | Ngưỡng phát hiện bảo mật | KHI công cụ quét xếp một phát hiện vào mức được cấu hình là "cao" hoặc mức cao hơn trong thang của công cụ THÌ CHK-S5-07 không đạt | Mức "cao" của từng công cụ khai báo trên SCR-56 (Open item 37) |

## 6. Dữ liệu

### 6.1. Đối tượng và thuộc tính

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Kế hoạch công việc | Đợt; danh sách FR của đợt; trạng thái duyệt; người duyệt; thời điểm | Mỗi FR của đợt có ít nhất 1 TSK khi duyệt |
| TSK | Mã; mô tả; CMP; FR liên quan; DEF liên quan; TSK phụ thuộc; điều kiện hoàn thành; trạng thái; nhánh; số lần trả lại | Ít nhất 1 FR hoặc 1 DEF |
| Gói ngữ cảnh | TSK; danh sách mục (tài liệu, mục, mã commit); mục do người dùng thêm, bớt | |
| Thay đổi mã | TSK; commit; tệp đã đổi; mã FR, DEF, BR ghi trong commit và trong test | |
| Kết quả kiểm tra của TSK | TSK; loại kiểm tra; công cụ; kết quả (đạt, không đạt, không chạy được); phát hiện (mức, vị trí, mô tả) | |
| Cấu hình công cụ kiểm tra | Loại kiểm tra; lệnh chạy; thư mục chạy; thời gian chờ; cách đọc kết quả; mức được coi là "cao" | Loại kiểm tra Chặn phải có cấu hình trước khi giao TSK đầu tiên |

### 6.2. Trạng thái TSK

```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> SanSang: Kế hoạch được duyệt
    SanSang --> DangLam: Giao việc
    DangLam --> ChoNhan: Tác tử xong, đã có kết quả kiểm tra và review
    ChoNhan --> DangLam: Trả lại kèm lý do
    ChoNhan --> DaNhan: Lập trình viên nhận, gộp nhánh thành công
    Moi --> KhongApDung: Bị gộp hoặc bị bỏ trước khi duyệt
```

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 5 dùng chung SCR-06, SCR-10, SCR-11, SCR-22 của SRS-00.

| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-53 | Kế hoạch và bảng TSK | Chọn FR của đợt; bảng TSK với CMP, FR, phụ thuộc, trạng thái; sửa, gộp, tách, sắp lại; FR chưa có TSK; nút duyệt | FR-S5-01, FR-S5-02, FR-S5-17 | Sửa, duyệt: Người soạn giữ vai trò Trưởng nhóm kỹ thuật |
| SCR-54 | Chi tiết TSK | Trạng thái; gói ngữ cảnh; tiến độ tác tử; thay đổi mã theo tệp; kết quả từng kiểm tra; điểm gắn cờ; nút giao việc, dừng, nhận, trả lại, tạo CR | FR-S5-03, FR-S5-04, FR-S5-11, FR-S5-13, FR-S5-15 | Thao tác: Người soạn |
| SCR-55 | Truy vết FR tới mã nguồn | Mỗi FR: TSK, tệp mã nguồn đã đổi, unit test; mỗi BR: unit test ghi mã BR | FR-S5-12 | Mọi quyền |
| SCR-56 | Cấu hình công cụ kiểm tra | Biểu mẫu ở mục 7.2 cho từng loại kiểm tra | FR-S5-10 | Quản trị dự án |

### 7.2. Bảng trường của màn hình nhập liệu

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
| FR liên quan | FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16 |
| Đầu vào | Mô tả TSK và điều kiện hoàn thành; gói ngữ cảnh; nhánh của TSK; quy ước commit; lý do trả lại của lần trước nếu có |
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

| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S5-01 | Giao TSK khi kế hoạch chưa duyệt | Kế hoạch công việc chưa được duyệt | Không giao việc | Duyệt kế hoạch trên SCR-53 | SCR-54 |
| ERR-S5-02 | Giao TSK khi còn TSK phụ thuộc chưa Đã nhận | Còn công việc phụ thuộc chưa xong, kèm mã TSK | Không giao việc | Hoàn tất TSK phụ thuộc | SCR-54 |
| ERR-S5-03 | Trả lại TSK không có lý do | Cần nhập lý do trả lại | Không đổi trạng thái | Nhập lý do | SCR-54 |
| ERR-S5-04 | Gộp nhánh của TSK vào nhánh chính bị xung đột | Không gộp được do xung đột, kèm danh sách tệp | Không gộp; TSK giữ ở Chờ nhận | Trả lại TSK để tác tử cập nhật nhánh, hoặc sửa tay | SCR-54 |
| ERR-S5-05 | Công cụ kiểm tra chưa cấu hình, không chạy được hoặc quá thời gian chờ | Kiểm tra không chạy được, kèm loại kiểm tra | Ghi kết quả "không chạy được" | Kiểm tra cấu hình trên SCR-56 | SCR-54, SCR-10 |
| ERR-S5-06 | Nhận TSK khi còn kiểm tra loại Chặn không đạt | Còn kiểm tra chưa đạt | Không gộp nhánh | Trả lại TSK hoặc sửa mã | SCR-54 |
| ERR-S5-07 | Duyệt kế hoạch khi có FR của đợt chưa có TSK, hoặc phụ thuộc tạo thành vòng | Kế hoạch chưa hợp lệ, kèm danh sách FR hoặc TSK | Không duyệt | Bổ sung TSK hoặc sửa phụ thuộc | SCR-53 |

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
| CHK-S5-12 | Thống kê | Đợt | (không có điều kiện đạt) | Tỷ lệ phủ mã của unit test do công cụ báo; số TSK; số lần trả lại |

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

14 trên 14 yêu cầu chi tiết của BRD-05 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 36, 37, 38, 48.
