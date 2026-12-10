---
sdlc: 1
id: DDD-06
type: DDD
stage: 3
title: "DDD-06. Gói giai đoạn 6: kiểm thử SIT và UAT"
language: vi
version: "0.1"
---
# DDD-06. Gói giai đoạn 6: kiểm thử SIT và UAT

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-06 |
| Phiên bản | 0.1 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.1 |
| SRS nguồn | [SRS-06](../SRS/SRS-06-kiem-thu-sit-uat.vi.md), đã ký 28/11/2026 |
| Thành phần | CMP-26 (`packages/stages/s6`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |

## 1. Phạm vi

Thiết kế CMP-26, thực hiện 21 FR của nhóm S6, 11 kiểm tra CHK-S6, 6 UC từ UC-16.1 đến UC-16.6, tích hợp API-10 và phần dùng API-07 của giai đoạn 6. Giai đoạn 6 có hai phần mở riêng (BR-COR-25): phần thiết kế test (`design`) mở khi cổng 2 Đã ký; phần SIT và UAT (`execution`) mở khi cổng 5 Đã ký. Cổng 6 có một lần ký cho cả hai phần.

## 2. Đăng ký với lõi

### 2.1. Loại tài liệu

| Loại | Phần | Tệp trong `docs/TEST/` | Template | Mã khai báo |
|---|---|---|---|---|
| Kế hoạch kiểm thử | design | `ke-hoach-kiem-thu.<ngôn ngữ>.md` | `test-plan@1` | (không) |
| Bộ test case | design | `test-case-<nhóm>.<ngôn ngữ>.md` | `test-cases@1` | TC |
| Kịch bản UAT | design | `kich-ban-uat.<ngôn ngữ>.md` | `uat@1` | (không; mỗi kịch bản ghi mã UC) |
| Biên bản nghiệm thu | execution | `bien-ban-nghiem-thu.<ngôn ngữ>.md` | `acceptance@1`, 5 mục | (không) |

Tệp khác trong `docs/TEST/`: `_data/test-data/<tên bộ>.yaml` (dữ liệu kiểm thử, mỗi tệp có `sample: true`); `scripts/ui/<mã TC>.spec.ts` (kịch bản giao diện chạy bằng Playwright); `scripts/api/<mã TC>.yaml` (kịch bản API). Hồ sơ ở `.sdlc/stages/S6/`: `tc-approval.yaml`, `runs/`, `defects/`, `uat/`, `evidence/`.

Mã DEF được khai báo bằng tệp `defects/DEF-<nnn>.yaml`; gói đăng ký bộ nạp để chỉ mục thấy DEF như một tầng, liên kết lên `tc` và `requirement`.

### 2.2. Tác tử

| Loại | Phần | Skill | Đầu vào | Được ghi | Đơn vị commit |
|---|---|---|---|---|---|
| `test-design` | design | `skills/srs-test-support` | SRS (FR, BR, ví dụ số, SCR, API, ERR, UC) | Kế hoạch, bộ test case, kịch bản UAT, `test-data/` | Mục |
| `test-script` | execution | `skills/test-script` | Bộ test case, DDD (`openapi.yaml`), `data-scr` của giao diện | `scripts/ui/`, `scripts/api/` | TC |
| `review` | cả hai | `skills/review-s6` | Bộ test case tại commit lần nộp; CHK-S6-10 | `review.json` | (không commit) |

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-06 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    TestRun }o--|| User : runBy
    TestRun }o--o{ TcResult : results
    TcResult }o--o{ StepResult : steps
    Defect }o--|| User : decidedBy
    Defect }o--o{ StatusChange : history
    StatusChange }o--|| User : by
    UatResult }o--o{ StepResult : steps
    UatResult }o--|| User : recordedBy
    TestCaseApproval }o--|| User : approvedBy
    TestCaseApproval }o--o{ ExpectedEdit : expectedEdits
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Đợt chạy SIT (`TestRun`)

Nơi lưu: `.sdlc/stages/S6/runs/SIT-<nnn>.yaml`. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `seq` | integer | M | Tăng dần | Số thứ tự |
| `build` | string | M |  | Bản build |
| `environment` | string | M | Môi trường tồn tại | Môi trường |
| `runBy` | ref:User | M |  | Người chạy |
| `startedAt` | datetime | M |  | Bắt đầu |
| `endedAt` | datetime | O |  | Kết thúc |
| `stoppedBy` | string | O |  | Mã lỗi khi đợt dừng giữa chừng (ERR-S6-07: môi trường mất kết nối) |
| `results` | list:TcResult | M |  | Kết quả từng TC |

#### Kết quả TC (`TcResult`)

Nơi lưu: Trong TestRun. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `tc` | code | M |  | Mã TC |
| `build` | string | M |  | Bản build |
| `outcome` | enum[pass, fail, not_run] | M |  | Kết quả |
| `steps` | list:StepResult | M |  | Kết quả từng bước |
| `evidence` | list:path | O | Ở `.sdlc/stages/S6/evidence/`; không chứa thông tin xác thực | Bằng chứng |
| `def` | code | O |  | DEF liên quan |
| `manual` | boolean | M |  | Nhập thủ công |

#### Kết quả một bước (`StepResult`)

Nơi lưu: Trong TcResult và UatResult. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `step` | integer | M |  | Số bước |
| `outcome` | enum[pass, fail] | M |  | Kết quả |
| `message` | string | O |  | Thông báo lỗi hoặc nhận xét |

#### DEF (`Defect`)

Nơi lưu: `.sdlc/stages/S6/defects/DEF-<nnn>.yaml`. Thành phần quản lý: CMP-26. Tầng DEF của chuỗi truy vết.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | string | M | `^DEF-[0-9]{3,}$` | Mã |
| `title` | string | O | 5 đến 150 ký tự (DEF ghi trước Pha 4 có thể thiếu) | Tiêu đề |
| `tc` | code | O | TC phát hiện | TC |
| `uatStep` | string | O | Kịch bản và bước UAT | Bước UAT phát hiện |
| `requirement` | code | O | Bắt buộc, trừ khi outOfScope | Mã yêu cầu |
| `outOfScope` | boolean | M | true thì phải có crCode (ERR-S6-05) | Ngoài yêu cầu |
| `crCode` | string | O |  | Mã CR |
| `build` | string | M |  | Bản build |
| `severity` | enum[critical, high, medium, low] | M |  | Mức nghiêm trọng |
| `reproSteps` | text | M |  | Bước tái hiện |
| `evidence` | list:path | O |  | Bằng chứng |
| `status` | enum[new, fixing, awaiting_retest, closed, not_a_defect, deferred] | M |  | Trạng thái |
| `source` | enum[sit, uat, performance, security] | M |  | Nguồn |
| `decisionReason` | text | O | Bắt buộc với not_a_defect, deferred (ERR-S6-03) | Lý do |
| `decidedBy` | ref:User | O | Bắt buộc với not_a_defect, deferred | Người quyết định |
| `fixBuild` | string | O |  | Bản build chứa bản sửa |
| `history` | list:StatusChange | M |  | Lịch sử trạng thái |

#### Thay đổi trạng thái (`StatusChange`)

Nơi lưu: Trong Defect, SecurityFinding. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `at` | datetime | M |  | Thời điểm |
| `by` | ref:User | M |  | Người đổi |
| `from` | string | M |  | Trạng thái cũ |
| `to` | string | M |  | Trạng thái mới |

#### Kết quả UAT (`UatResult`)

Nơi lưu: `.sdlc/stages/S6/uat/<mã UC>-<bản build>.yaml`. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `uc` | code | M |  | Kịch bản theo UC |
| `build` | string | M |  | Bản build |
| `steps` | list:StepResult | M | Bước fail bắt buộc có message (ERR-S6-06) | Kết quả từng bước |
| `evidence` | list:path | O | Ở `.sdlc/stages/S6/evidence/`; không chứa thông tin xác thực | Bằng chứng |
| `recordedBy` | ref:User | M |  | Người ghi |
| `recordedAt` | datetime | M |  | Thời điểm |

#### Duyệt bộ test case (`TestCaseApproval`)

Nơi lưu: `.sdlc/stages/S6/tc-approval.yaml`. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `approvedBy` | ref:User | M |  | Người duyệt |
| `approvedAt` | datetime | M |  | Thời điểm |
| `commit` | commit | M |  | Commit của bộ TC lúc duyệt |
| `expectedEdits` | list:ExpectedEdit | M |  | Lịch sử sửa kết quả mong đợi sau khi duyệt |

#### Lần sửa kết quả mong đợi (`ExpectedEdit`)

Nơi lưu: Trong TestCaseApproval. Thành phần quản lý: CMP-26.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `tc` | code | M |  | TC |
| `commit` | commit | M |  | Commit sửa |
| `oldValue` | text | M |  | Giá trị cũ |
| `newValue` | text | M |  | Giá trị mới |
| `reason` | text | O | Bắt buộc khi sửa sau khi duyệt (DDD-06 mục 5.2) | Lý do sửa |
| `editedBy` | string | O |  | Người sửa |
| `editedAt` | datetime | O |  | Thời điểm sửa |
<!-- GEN:ENTITIES:END -->

### 3.3. Dữ liệu nằm trong văn bản

Bảng TC đặt sau `<!-- sdlc:table declares=TC -->` với các cột: Mã; Yêu cầu nguồn; Điều kiện trước; Dữ liệu; Các bước; Kết quả mong đợi; Loại (thuận, biên, ngoại lệ, ví dụ số, API, giao diện); Cách chạy (tự động, thủ công); Ưu tiên (Bắt buộc, Nên có, Có thể có). Mã TC dạng `TC-<nhóm của FR>-<nnn>`. Kịch bản UAT là một mục `sdlc:item` cho mỗi UC với bảng bước: số thứ tự; mô tả; kết quả mong đợi; FR. Kịch bản UAT viết bằng ngôn ngữ nghiệp vụ, không có mã phần tử giao diện (FR-S6-13).

Một kịch bản API (`scripts/api/<TC>.yaml`) là danh sách bước, mỗi bước gồm `method`, `path`, `headers`, `body`, và `expect` (`status`, các phép so trên thân phản hồi theo đường dẫn JSON). Đây là dữ liệu, không phải mã: bộ chạy của CMP-26 diễn giải và gọi `http.callSut`.

## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Bộ test case -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: tác tử sinh bộ test case
    ChuaDuyet --> ChuaDuyet: người soạn sửa
    ChuaDuyet --> DaDuyet: trưởng nhóm kiểm thử duyệt
    DaDuyet --> DaDuyet: sửa kết quả mong đợi kèm lý do, ghi vào lịch sử
```

<!-- sdlc:diagram type=state ref=Kết quả TC -->
```mermaid
stateDiagram-v2
    [*] --> ChuaChay
    ChuaChay --> Dat: mọi bước đạt
    ChuaChay --> KhongDat: có bước không đạt hoặc quá thời gian chờ
    Dat --> KhongOnDinh: lần chạy khác trên cùng bản build cho kết quả khác
    KhongDat --> KhongOnDinh: lần chạy khác trên cùng bản build cho kết quả khác
    KhongOnDinh --> Dat: 3 lần chạy liên tiếp Đạt trên cùng bản build
```

<!-- sdlc:diagram type=state ref=DEF -->
```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> DangSua: lập trình viên nhận sửa
    Moi --> KhongPhaiLoi: có lý do và người quyết định
    Moi --> Hoan: người ký cổng 6 quyết định, có lý do
    DangSua --> ChoKiemThuLai: bản sửa đã vào một bản build
    DangSua --> Hoan: người ký cổng 6 quyết định, có lý do
    ChoKiemThuLai --> DaDong: TC phát hiện lỗi chạy Đạt trên bản build chứa bản sửa
    ChoKiemThuLai --> DangSua: TC phát hiện lỗi vẫn Không đạt
    Hoan --> DangSua: mở lại
```

`Defect.status` được lưu kèm `history`. Kết quả TC của một bản build và cờ "không ổn định" là giá trị tính từ các `TestRun` (mục 5.4).

## 5. Quy tắc và thuật toán

### 5.1. Sinh test case (FR-S6-01 đến FR-S6-05, BR-S6-21)

Skill `test-design` nhận từ CMP-26 một bảng tính sẵn cho từng BR: `G` là số ngưỡng trong điều kiện KHI (số lần xuất hiện của một phép so với một số, đếm bằng biểu thức trên các cụm "lớn hơn", "nhỏ hơn", "bằng", "từ ... đến", `>`, `<`, `≥`, `≤`), `N` là số NGOẠI LỆ, và số TC tối thiểu `1 + 2 × G + N`. Số này là sàn để kiểm; người soạn sửa `G`, `N` của một BR trong `docs/TEST/_data/br-thresholds.yaml` khi phép đếm tự động sai. Với mỗi khối `sdlc-example` của SRS, tác tử tạo một TC loại "ví dụ số" mà cột dữ liệu chép nguyên giá trị biến và cột kết quả mong đợi chép nguyên kết quả (FR-S6-03). Với mỗi API: một TC cho luồng đúng, một TC cho mỗi trường bắt buộc bị thiếu, một TC cho mỗi mã lỗi (FR-S6-04).

Dữ liệu kiểm thử là dữ liệu giả: tệp `test-data` có `sample: true`, và `commitUnit` chạy bộ quét bí mật và bộ quét dữ liệu cá nhân theo mẫu của gói miền (số định danh, số thẻ, thư điện tử có tên miền thật) trên tệp; có kết quả thì loại đơn vị (FR-S6-05, NFR-02).

### 5.2. Duyệt bộ test case (FR-S6-19, BR-S6-05)

`approveTestCases` ghi người duyệt và commit nội dung của bộ test case. Sau khi duyệt, `saveSection` trên tệp test case vẫn được phép; khi nội dung cột "Kết quả mong đợi" của một TC đã có khác trước, giao diện gọi `editExpectedResult` thay vì `saveSection`, đòi lý do 10 đến 2.000 ký tự, sửa ô và thêm một `ExpectedEdit`. CHK-S6-08 còn tự so cột này giữa commit duyệt và commit hiện tại, nên sửa bằng đường khác cũng bị gắn cờ.

### 5.3. Chạy đợt SIT (FR-S6-07, FR-S6-08, FR-S6-21)

`startTestRun(build, environment, testCases?)`: thiếu `build` hoặc môi trường không có trong `environments.yaml`: ERR-S6-01. Gọi thử `GET <address>` qua `http.callSut`; không kết nối được trong 30 giây: ERR-S6-07. Đợt chạy là việc nền, tiến độ đẩy qua cùng kênh SSE của lần chạy tác tử.

- TC tự động loại API: diễn giải `scripts/api/<TC>.yaml`, mỗi bước một lời gọi `http.callSut`, không gọi lại. Bằng chứng là yêu cầu và phản hồi đã che tiêu đề xác thực.
- TC tự động loại giao diện: chạy `scripts/ui/<TC>.spec.ts` bằng Playwright qua CMP-19 với địa chỉ gốc là địa chỉ môi trường. Bằng chứng là ảnh chụp ở bước cuối và ở bước không đạt.
- TC thủ công: ghi `not_run`; người kiểm thử nhập qua `saveManualResult`.

Mỗi `TcResult` ghi `build`. Bằng chứng lưu ở `.sdlc/stages/S6/evidence/SIT-<nnn>/<TC>/`. Bản build là chuỗi do dự án đặt; với dự án mẫu là mã commit 12 ký tự của nhánh chính.

Tệp bằng chứng người dùng tải lên (`uploadEvidence`, cho bước TC thủ công, DEF, bước UAT): PNG, JPEG, PDF hoặc TXT, tối đa 10 MB, loại kiểm bằng chữ ký đầu tệp (TXT là UTF-8 không có byte 0); sai loại hoặc cỡ: SYS-02. Tệp lưu ở `.sdlc/stages/S6/evidence/files/<sha256>.<đuôi>` bằng một commit; cùng nội dung tải lần hai không ghi thêm. Tên tệp gốc chỉ dùng để lấy đuôi, không thành đường dẫn. `saveManualResult`, `createDefect`, `saveUatResult` nhận `evidence` là danh sách đường dẫn đó (phải có trong repo). `downloadEvidence` nhận đường dẫn dưới `evidence/` (một đoạn đã mã hóa URL), không nhận `..`, trả tệp tại đầu nhánh.

`saveManualResult`: bước `fail` phải có `message` (ERR-S6-06); kết quả TC là `fail` khi có ít nhất một bước `fail`.

### 5.4. Kết quả theo bản build, TC không ổn định, tỷ lệ đạt (BR-S6-23, BR-S6-24, FR-S6-17)

`tcOutcome(tc, build)`: lấy mọi `TcResult` của TC trên bản build theo thứ tự thời gian, bỏ `not_run`. Rỗng: `not_run`. Nếu có hai kết quả khác nhau: TC "không ổn định", trừ khi 3 kết quả gần nhất đều `pass`, khi đó là `pass`. TC không ổn định không được tính là Đạt. Còn lại: kết quả gần nhất.

Tỷ lệ đạt: `truncate1(số TC có tcOutcome = pass, số TC có tcOutcome khác not_run)`; ví dụ `truncate1(188, 200) = 94,0`.

### 5.5. Quản lý lỗi (FR-S6-10 đến FR-S6-12, BR-S6-02, BR-S6-06)

`createDefect`: phải có `requirement` là mã tồn tại, hoặc `outOfScope = true` kèm `crCode` tồn tại (ERR-S6-05). `severity` mặc định gợi ý theo BR-S6-25 từ ưu tiên của FR; người kiểm thử chọn lại được.

`changeDefectStatus` chỉ nhận chuyển có trong sơ đồ (ERR-DOC-01):

- Sang `deferred`: người gọi giữ vai trò ký của cổng 6 và có `decisionReason` (ERR-S6-03).
- Sang `not_a_defect`: có `decisionReason`; `decidedBy` là người gọi (ERR-S6-03).
- Sang `awaiting_retest`: có `fixBuild`. Hệ thống tạo một đợt SIT chỉ gồm `Defect.tc` trên `fixBuild` (FR-S6-12). Khi đợt chạy xong: TC `pass` thì DEF sang `closed`; `fail` thì về `fixing`.
- Sang `closed` bằng tay: `tcOutcome(Defect.tc, fixBuild)` phải là `pass` (ERR-S6-04). DEF không có TC (tạo từ UAT) cần một `UatResult` đạt của bước đó trên `fixBuild`.

Lỗi lọt theo BR-S6-22: DEF có `source = uat` mà `requirement` có ít nhất một TC với `tcOutcome = pass` trên cùng `build` trong một đợt SIT (FR-S6-16).

### 5.6. UAT và biên bản nghiệm thu (FR-S6-13 đến FR-S6-15, FR-S6-20)

`startUat(uc, build)`: còn DEF `critical` hoặc `high` có trạng thái khác `closed` và `not_a_defect`: ERR-S6-02 (BR-S6-03). `saveUatResult`: bước `fail` phải có nhận xét (ERR-S6-06); từ một bước `fail`, giao diện mở biểu mẫu DEF với `uatStep` và `source = uat` đã điền.

`composeAcceptanceReport(build)` sinh tệp biên bản 5 mục từ dữ liệu, không qua tác tử: phạm vi (đợt, FR); bản build; kết quả theo UC (từ `UatResult`); DEF còn mở và quyết định; kết luận (để trống cho người ký điền). Kèm tỷ lệ đạt SIT và số lỗi lọt. Một commit; bản xuất DOCX qua trình xuất bản của lõi.

### 5.7. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Sửa test case, chạy đợt SIT, nhập kết quả thủ công, tạo DEF, chuyển DEF sang Đang sửa và Chờ kiểm thử lại | Người soạn |
| Duyệt bộ test case; quyết định Hoãn | Người ký giữ vai trò ký Trưởng nhóm kiểm thử của cổng 6 |
| Ghi kết quả UAT | Người ký giữ vai trò ký Người dùng nghiệp vụ của cổng 6 |

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 6** | | | | | | | | |
| `GET /projects/{projectId}/s6/test-cases/approval` | `getTestCaseApproval` | Trạng thái duyệt bộ test case và các lần sửa kết quả mong đợi | SCR-58 | FR-S6-19 | CMP-26 |  | `TestCaseApproval` |  |
| `POST /projects/{projectId}/s6/test-cases/approval` | `approveTestCases` | Duyệt bộ test case | SCR-58 | FR-S6-19 | CMP-26 |  | `TestCaseApproval` | ERR-PRJ-05 |
| `POST /projects/{projectId}/s6/test-cases/{tc}/expected` | `editExpectedResult` | Sửa kết quả mong đợi sau khi duyệt, kèm lý do | SCR-58 | FR-S6-19 | CMP-26 | `{expected:text!, reason:text!}` | `ExpectedEdit` | ERR-PRJ-05 |
| `GET /projects/{projectId}/s6/coverage` | `getTestCoverage` | Ma trận độ phủ FR, BR, SCR, API theo TC | SCR-59 | FR-S6-06 | CMP-26 | `{phase:integer}` | `{rows:list:object!}` |  |
| `GET /projects/{projectId}/s6/runs` | `listTestRuns` | Các đợt chạy SIT | SCR-60 | FR-S6-08, FR-S6-17 | CMP-26 |  | `TestRun[]` |  |
| `POST /projects/{projectId}/s6/runs` | `startTestRun` | Chạy một đợt SIT trên một bản build | SCR-60 | FR-S6-08, FR-S6-21 | CMP-26 | `{build:string!, environment:string!, testCases:list:string}` | `TestRun` | ERR-S6-01, ERR-S6-07 |
| `GET /projects/{projectId}/s6/runs/{sitRunId}` | `getTestRun` | Kết quả từng TC của một đợt | SCR-60 | FR-S6-08 | CMP-26 |  | `TestRun` |  |
| `PUT /projects/{projectId}/s6/runs/{sitRunId}/results/{tc}` | `saveManualResult` | Nhập kết quả thủ công theo từng bước | SCR-61 | FR-S6-09 | CMP-26 | `{steps:list:StepResult!, evidence:list:path}` | `TcResult` | ERR-S6-06 |
| `GET /projects/{projectId}/s6/defects` | `listDefects` | Sổ lỗi | SCR-62 | FR-S6-10, FR-S6-16 | CMP-26 | `{status:string, severity:string}` | `Defect[]` |  |
| `POST /projects/{projectId}/s6/defects` | `createDefect` | Tạo DEF | SCR-62 | FR-S6-10 | CMP-26 | `{title:string!, tc:code, uatStep:string, requirement:code, outOfScope:boolean, crCode:string, build:string!, severity:enum[critical, high, medium, low], reproSteps:text!, source:enum[sit, uat, performance, security]!, evidence:list:path}` | `Defect` | ERR-S6-05 |
| `POST /projects/{projectId}/s6/defects/{def}/status` | `changeDefectStatus` | Chuyển trạng thái DEF | SCR-62 | FR-S6-11, FR-S6-12 | CMP-26 | `{to:enum[fixing, awaiting_retest, closed, not_a_defect, deferred]!, decisionReason:text, fixBuild:string}` | `Defect` | ERR-S6-03, ERR-S6-04 |
| `GET /projects/{projectId}/s6/uat` | `listUatResults` | Kịch bản UAT và kết quả theo UC | SCR-63 | FR-S6-13 | CMP-26 | `{build:string}` | `{scripts:list:object!, results:list:UatResult!}` |  |
| `POST /projects/{projectId}/s6/uat/{uc}/start` | `startUat` | Bắt đầu phiên UAT của một UC | SCR-63 | FR-S6-20 | CMP-26 | `{build:string!}` | `UatResult` | ERR-S6-02 |
| `PUT /projects/{projectId}/s6/uat/{uc}` | `saveUatResult` | Ghi kết quả từng bước UAT | SCR-63 | FR-S6-14, FR-S6-21 | CMP-26 | `{build:string!, steps:list:StepResult!, evidence:list:path}` | `UatResult` | ERR-S6-06 |
| `POST /projects/{projectId}/s6/acceptance` | `composeAcceptanceReport` | Lập biên bản nghiệm thu từ kết quả SIT, UAT | SCR-64 | FR-S6-15, FR-S6-16 | CMP-26 | `{build:string!}` | `Document` | ERR-S6-02 |
| `POST /projects/{projectId}/s6/evidence` | `uploadEvidence` | Tải lên tệp bằng chứng (PNG, JPEG, PDF, TXT, tối đa 10 MB), lưu theo mã băm | SCR-61, SCR-62, SCR-63 | FR-S6-09, FR-S6-10, FR-S6-14 | CMP-26 | `file` | `{path:path!, sha256:string!}` |  |
| `GET /projects/{projectId}/s6/evidence/{evidenceId}` | `downloadEvidence` | Tải về tệp bằng chứng | SCR-60, SCR-61, SCR-62, SCR-63 | FR-S6-09, FR-S6-10, FR-S6-14 | CMP-26 |  | `file` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-16.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    actor TN as Trưởng nhóm kiểm thử
    ND->>Web: Bấm sinh test case trên SCR-06 (phần thiết kế test)
    Web->>API: startRun(stage 6, test-design)
    API->>CMP06: startRun
    CMP06->>CMP26: bảng số TC tối thiểu của từng BR
    CMP06->>CMP07: runSession
    loop từng mục
        CMP06->>CMP06: kiểm mã TC, quét dữ liệu kiểm thử
        CMP06->>CMP02: commit
    end
    ND->>Web: Rà trên SCR-58, xem độ phủ trên SCR-59
    Web->>API: getTestCoverage
    TN->>Web: Bấm duyệt
    Web->>API: approveTestCases
    API->>CMP26: kiểm vai trò ký
    CMP26->>CMP02: commit tc-approval.yaml
```

<!-- sdlc:diagram type=sequence ref=UC-16.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm viết kịch bản tự động trên SCR-06 (phần SIT và UAT)
    Web->>API: startRun(stage 6, test-script)
    API->>CMP06: startRun
    CMP06->>CMP04: stageOpen(6, execution)
    alt cổng 5 chưa Đã ký
        CMP04-->>API: ERR-GAT-01
    else
        CMP06->>CMP07: runSession
        loop từng TC có cách chạy tự động
            CMP06->>CMP26: kiểm tệp ghi đúng một mã TC, kịch bản API đúng lược đồ
            CMP06->>CMP02: commit kịch bản
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-16.3 -->
```mermaid
sequenceDiagram
    actor ND as Người kiểm thử
    ND->>Web: Chọn bản build và môi trường trên SCR-60, bấm chạy
    Web->>API: startTestRun
    API->>CMP26: startTestRun
    alt chưa khai báo bản build hoặc môi trường
        CMP26-->>API: ERR-S6-01
    else môi trường không truy cập được
        CMP26->>CMP20: http.callSut thử kết nối
        CMP26-->>API: ERR-S6-07
    else
        loop từng TC tự động
            alt TC API
                CMP26->>CMP20: http.callSut từng bước
            else TC giao diện
                CMP26->>CMP19: browser.run(script)
            end
            CMP26->>CMP26: ghi TcResult kèm bản build và bằng chứng
        end
        CMP26->>CMP02: commit đợt chạy
    end
    ND->>Web: Nhập kết quả TC thủ công trên SCR-61
    Web->>API: saveManualResult
    API->>CMP26: kiểm nhận xét của bước Không đạt (ERR-S6-06)
    CMP26->>CMP02: commit
```

<!-- sdlc:diagram type=sequence ref=UC-16.4 -->
```mermaid
sequenceDiagram
    actor ND as Người kiểm thử
    actor LT as Lập trình viên
    ND->>Web: Từ một TC Không đạt, tạo DEF trên SCR-62
    Web->>API: createDefect
    API->>CMP26: kiểm mã yêu cầu hoặc "ngoài yêu cầu" kèm CR (ERR-S6-05)
    CMP26->>CMP02: commit DEF (Mới)
    LT->>Web: Nhận sửa
    Web->>API: changeDefectStatus(fixing)
    Note over CMP25: Bản sửa đi qua một TSK có defCodes
    LT->>Web: Khai báo bản build chứa bản sửa
    Web->>API: changeDefectStatus(awaiting_retest, fixBuild)
    API->>CMP26: tạo đợt SIT cho TC phát hiện lỗi
    CMP26->>CMP19: chạy lại TC (hoặc CMP20 với TC API)
    alt TC Đạt
        CMP26->>CMP02: commit DEF Đã đóng
    else
        CMP26->>CMP02: commit DEF về Đang sửa
    end
```

<!-- sdlc:diagram type=sequence ref=UC-16.5 -->
```mermaid
sequenceDiagram
    actor NV as Người dùng nghiệp vụ
    NV->>Web: Chọn UC và bản build trên SCR-63, bấm bắt đầu
    Web->>API: startUat(uc, build)
    API->>CMP26: kiểm DEF Nghiêm trọng và Cao
    alt còn DEF Nghiêm trọng hoặc Cao chưa đóng
        CMP26-->>API: ERR-S6-02
    else
        CMP26-->>API: kịch bản UAT của UC
        loop từng bước
            NV->>Web: Chọn Đạt hoặc Không đạt, nhập nhận xét
        end
        Web->>API: saveUatResult
        API->>CMP26: kiểm nhận xét của bước Không đạt (ERR-S6-06)
        CMP26->>CMP02: commit kết quả UAT kèm bản build
        opt có bước Không đạt
            NV->>Web: Tạo DEF từ bước
            Web->>API: createDefect(source = uat)
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-16.6 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Chọn bản build trên SCR-64, bấm lập biên bản
    Web->>API: composeAcceptanceReport(build)
    API->>CMP26: gom kết quả UAT theo UC, DEF còn mở, tỷ lệ đạt, số lỗi lọt
    alt còn DEF Nghiêm trọng hoặc Cao chưa đóng
        CMP26-->>API: ERR-S6-02
    else
        CMP26->>CMP02: commit biên bản nghiệm thu
        CMP26-->>API: Document
    end
    ND->>Web: Xuất DOCX
    Web->>API: createExport
    API->>CMP08: sinh tệp
    ND->>Web: Nộp vào cổng 6
    Web->>API: submitToGate(6)
```

## 8. Thực hiện các kiểm tra CHK-S6

"Bản build nộp vào cổng" là `build` ghi ở phần đầu YAML của biên bản nghiệm thu (trường riêng `build` do template `acceptance@1` khai báo).

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S6-01 | Chặn | Mỗi FR của đợt và mỗi BR nối với chúng có ít nhất một TC liên kết lên; mỗi BR có số TC không nhỏ hơn `1 + 2 × G + N` |
| CHK-S6-02 | Chặn | Mỗi khối `sdlc-example` của SRS có một TC loại "ví dụ số" liên kết tới BR đó, với cột dữ liệu chứa đủ từng cặp biến và giá trị, và cột kết quả mong đợi chứa `result` |
| CHK-S6-03 | Chặn | Mỗi TC ưu tiên Bắt buộc có `tcOutcome` trên bản build nộp vào cổng là `pass` hoặc `fail`; `not_run` và không ổn định là vi phạm |
| CHK-S6-04 | Chặn | Mỗi DEF có `requirement` tồn tại, hoặc `outOfScope` kèm `crCode` tồn tại |
| CHK-S6-05 | Chặn | Mỗi DEF `critical` hoặc `high` ở `closed` hoặc `not_a_defect` |
| CHK-S6-06 | Chặn | Mỗi DEF `deferred` có `decisionReason` và `decidedBy` giữ một vai trò ký của cổng 6 trong `users.yaml` |
| CHK-S6-07 | Chặn | Mỗi UC của đợt có `UatResult` trên bản build nộp vào cổng với kết quả cho mọi bước của kịch bản; biên bản nghiệm thu đủ 5 mục có nội dung |
| CHK-S6-08 | Gắn cờ | `expectedEdits` rỗng, và cột kết quả mong đợi của mọi TC bằng giá trị tại commit duyệt |
| CHK-S6-09 | Gắn cờ | Không có TC không ổn định trên bản build nộp vào cổng |
| CHK-S6-10 | Gắn cờ | Tác tử review nhận từng BR kèm các TC của nó, nêu trường hợp biên chưa có TC |
| CHK-S6-11 | Thống kê | Số TC theo loại và cách chạy; tỷ lệ đạt; số DEF theo mức và trạng thái; số lỗi lọt |

Tầng mà cổng 6 chịu trách nhiệm trong CHK-COR-04: TC liên kết lên FR, BR, SCR hoặc API; DEF liên kết lên TC hoặc yêu cầu.

## 9. Tích hợp

API-10: hợp đồng `http.callSut`. Địa chỉ gốc phải bằng `Environment.address` của môi trường được chọn; kịch bản không ghi được địa chỉ tuyệt đối. Thông tin xác thực của môi trường lấy từ kho bí mật theo `Environment.secretRef` lúc gọi và không vào bằng chứng (NFR-13). Thời gian chờ 30 giây, không gọi lại. Với bản cài đặt trên máy cá nhân, môi trường SIT của dự án mẫu là một phiên `sdlc serve` thứ hai chạy trên cổng khác với thư mục dữ liệu riêng và repo mẫu.

API-07: kịch bản giao diện là tệp Playwright do tác tử viết, chạy trong tiến trình con của CMP-19 với biến `BASE_URL`; tệp chỉ được nhập `@playwright/test`, kiểm bằng quét câu lệnh `import` và `require` khi commit.
