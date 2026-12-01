---
sdlc: 1
id: DDD-02
type: DDD
stage: 3
title: "DDD-02. Gói giai đoạn 2: phân tích nghiệp vụ và SRS"
language: vi
version: "0.4"
---
# DDD-02. Gói giai đoạn 2: phân tích nghiệp vụ và SRS

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-02 |
| Phiên bản | 0.4 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026; bản 0.2 theo yêu cầu thay đổi số 12; bản 0.3 theo yêu cầu thay đổi số 13 (kết quả Pha 1), chủ sản phẩm duyệt ngày 01/12/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.1 |
| SRS nguồn | [SRS-02](../SRS/SRS-02-phan-tich-nghiep-vu-va-srs.vi.md), đã ký 28/11/2026 |
| Thành phần | CMP-22 (`packages/stages/s2`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 2.1; mục 2.2 | SRS tổng quan chỉ khai báo NFR; skill của tác tử `compose`, `review` là hai thư mục gộp từ bộ skill SRS; ghi vị trí skill và template | Yêu cầu thay đổi số 12: kết quả làm TSK-030 | 0.2 |
| 0.2 | 01/12/2026 | Cuối mục 2, mục 3, mục 5 | `decimal.js`; danh mục đơn vị NFR; skill `scope`; `scanVagueWords` ở lõi; gắn khối `sdlc-example` với BR; cột "Quy tắc"; cách nhận BR có công thức; CHK-S2-01 qua con cháu; kiểm phạm vi qua `beforeUnit`; quyền của các điểm cuối | Yêu cầu thay đổi số 13: kết quả làm TSK-034 đến TSK-089 (Pha 1), chủ sản phẩm duyệt ngày 01/12/2026 | 0.3 |
| 0.3 | 01/12/2026 | Mục 3 (`NumericExample`, `ExampleResult`); mục 5 (`answerBrdReviewLine`, `listFunctions`, `recomputeExamples`, `renderDiagram`) | `NumericExample.variables` nhận số hoặc chuỗi; thực thể `ExampleResult` là đầu ra của `recomputeExamples`; `answerBrdReviewLine` nhận khuyến nghị, trạng thái và mã CR; `listFunctions` trả bảng phạm vi; `renderDiagram` giới hạn độ dài và loại sơ đồ | Yêu cầu thay đổi số 14: kết quả làm TSK-090 đến TSK-111 (Pha 2) | 0.4 |

## 1. Phạm vi

Thiết kế CMP-22, thực hiện 16 FR của nhóm S2, 11 kiểm tra CHK-S2 và 5 UC từ UC-12.1 đến UC-12.5. Giai đoạn 2 không có giao diện tích hợp riêng.

## 2. Đăng ký với lõi

### 2.1. Loại tài liệu

| Loại | Tệp trong `docs/SRS/` | Template | Mã khai báo |
|---|---|---|---|
| SRS tổng quan | `srs-tong-quan.<ngôn ngữ>.md` | `srs-overview@1` | NFR. Danh sách UC, SCR, API ở đây không có chỉ thị khai báo, vì các mã đó khai báo ở SRS chi tiết (khai báo hai nơi là CHK-COR-02; yêu cầu thay đổi số 12) |
| SRS chi tiết | `srs-<nn>-<tên>.<ngôn ngữ>.md` | `srs-detail@1` | FR, BR, UC, SCR, API, ERR, CHK |

Tệp dữ liệu trong `docs/SRS/_data/`: `brd-review.yaml`, `functions.yaml`, `open-items.yaml`. Hồ sơ duyệt danh sách chức năng nằm ở `.sdlc/stages/S2/function-approval.yaml`.

### 2.2. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|
| `brd-review` | `skills/srs-writing-ba` (bước đánh giá BRD) | Bộ BRD đã ký | `brd-review.yaml` | Tài liệu | Cổng 1 Đã ký |
| `scope` | `skills/srs-section-writing` (phạm vi) | BRD, `brd-review.yaml` | `functions.yaml`; mục phạm vi của SRS tổng quan | Tài liệu | Mọi dòng đánh giá khác trạng thái Mới |
| `compose` | `skills/compose`: gộp phần soạn của bộ skill SRS (quy trình, quy ước, từng mục, quy tắc nghiệp vụ, màn hình, API) | BRD, `functions.yaml`, các mục SRS đã có | Tệp SRS | Mục | Danh sách chức năng đã duyệt (ERR-S2-01) |
| `rewrite` | `skills/rewrite-section` | Mục được chọn, các mục tham chiếu tới nó, chỉ dẫn của người dùng | Các mục thuộc tập cho phép của BR-S2-22 | Tài liệu | Như `compose` |
| `review` | `skills/review`: phần truy vết và rà soát của bộ skill SRS | SRS tại commit lần nộp; CHK-S2-09, CHK-S2-10 | `review.json` | (không commit) | Do bộ máy cổng gọi |

Bộ skill SRS sẵn có được dùng lại sau khi thay template ngân hàng bằng template của gói miền (FR-S2-14). Việc chuyển đổi gồm: bỏ mọi tham chiếu tới template và thuật ngữ của một ngân hàng cụ thể; thay bước xuất DOCX, HTML của skill bằng lời gọi trình xuất bản của lõi; thêm chỉ thị `sdlc:table` và `sdlc:item` vào khung đầu ra. Tập lệnh Python của bộ skill không được lõi gọi (chờ xác nhận, Open item 56). Skill nằm ở `packages/stages/s2/skills/<loại tác tử>/SKILL.md` theo mục 4.1 của DDD tổng quan; template ở `packs/default/templates/<loại>/<tên>@<n>.<ngôn ngữ>.md` (yêu cầu thay đổi số 12).

`compose` soạn lần lượt theo thứ tự cố định của template: mô tả chung, quy trình, use case, FR, BR, dữ liệu, SCR, API, ERR, CHK, tiêu chí chấp nhận, truy vết (FR-S2-15). Sau mỗi mục, bộ điều phối commit; nếu lần chạy dừng giữa chừng, lần chạy sau đọc danh sách mục đã có nội dung khác chữ mẫu và tiếp từ mục kế.

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): thư viện `decimal.js` cho tính lại ví dụ số. Danh mục đơn vị NFR đặt trong gói giai đoạn 2. Thêm skill `scope` cho tác tử kiểm phạm vi. `scanVagueWords` đặt ở lõi để CHK-COR và CHK-S2 dùng chung.


## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-02 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    FunctionListApproval }o--|| User : approvedBy
    ExampleResult }o--|| NumericExample : example
    BrdReviewLine
    FunctionItem
    VagueWordHit
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Dòng đánh giá BRD (`BrdReviewLine`)

Nơi lưu: `docs/SRS/_data/brd-review.yaml`. Thành phần quản lý: CMP-22.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | integer | M |  | Số thứ tự |
| `kind` | enum[missing_info, conflict, question] | M |  | Loại |
| `brqCodes` | list:code | M | Ít nhất 1 BRQ | BRQ liên quan |
| `content` | text | M |  | Nội dung |
| `status` | enum[new, answered, open_item, cr] | M |  | Trạng thái |
| `answer` | text | O |  | Câu trả lời |
| `crCode` | string | O | Có khi status là cr | CR liên quan |

#### Chức năng (`FunctionItem`)

Nơi lưu: `docs/SRS/_data/functions.yaml`. Thành phần quản lý: CMP-22.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `no` | integer | M | Duy nhất | Số thứ tự |
| `name` | string | M | 1..150 ký tự | Tên |
| `phase` | integer | M | Thuộc bảng phạm vi theo pha | Pha |
| `note` | string | O |  | Ghi chú |

#### Duyệt danh sách chức năng (`FunctionListApproval`)

Nơi lưu: `.sdlc/stages/S2/function-approval.yaml`. Thành phần quản lý: CMP-22.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `approvedBy` | ref:User | M |  | Người duyệt |
| `approvedAt` | datetime | M |  | Thời điểm |
| `listHash` | hash | M | Mã băm của `functions.yaml` lúc duyệt; khác thì coi là chưa duyệt | Dấu nội dung đã duyệt |

#### Ví dụ số (`NumericExample`)

Nơi lưu: Khối `sdlc-example` trong ô "Kết quả, ghi chú" của bảng BR, hoặc `docs/SRS/_data/examples.yaml`. Thành phần quản lý: CMP-22. Theo BR-S2-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `br` | code | M | BR tồn tại | Quy tắc |
| `expression` | string | M | Chỉ gồm số, tên biến, + - * / và ngoặc | Biểu thức |
| `variables` | object | M | Mỗi biến một số thập phân | Giá trị biến |
| `rounding` | enum[truncate, half_up, none] | M |  | Quy tắc làm tròn |
| `decimals` | integer | M | 0..6 | Số chữ số thập phân |
| `result` | decimal | M |  | Kết quả khai báo |

#### Kết quả tính lại ví dụ số (`ExampleResult`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-22.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `br` | code | M |  | Mã BR của ví dụ |
| `docId` | string | O |  | Tài liệu chứa khối sdlc-example; vắng khi ví dụ ở examples.yaml |
| `line` | integer | O |  | Dòng của khối |
| `example` | NumericExample | O |  | Ví dụ số đã khai báo |
| `computed` | string | O |  | Kết quả tính lại sau khi làm tròn; vắng khi không tính được |
| `matches` | boolean | M |  | Kết quả tính lại bằng kết quả khai báo (chênh lệch 0) |
| `problem` | string | O |  | Lý do không tính được (biến thiếu, chia cho 0), hoặc ERR-S2-02 khi ví dụ thiếu phần |
| `missing` | list:string | O |  | Phần còn thiếu của ví dụ (ERR-S2-02) |

#### Vị trí từ mơ hồ (`VagueWordHit`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-22.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `word` | string | M | Thuộc danh mục của gói miền | Từ |
| `docId` | string | M |  | Tài liệu |
| `code` | string | O | FR, BR hoặc NFR chứa từ | Mã yêu cầu |
| `line` | integer | M |  | Dòng |
| `suggestion` | string | O |  | Gợi ý viết lại |
<!-- GEN:ENTITIES:END -->

### 3.3. Dữ liệu nằm trong văn bản

Các đối tượng FR, BR, NFR, UC, SCR, trường của SCR, API, ERR, sơ đồ của mục 6 trong SRS-02 là nội dung của tệp SRS, không có tệp dữ liệu riêng. Bộ đọc bảng của CMP-22 (`readSpecTables`) trả chúng thành đối tượng có kiểu cho CHK và cho các giai đoạn sau.

| Đối tượng | Chỉ thị | Cột bắt buộc (tên cột theo template, so khớp không phân biệt hoa thường) |
|---|---|---|
| FR | `sdlc:table declares=FR` | Mã; Yêu cầu; BRQ nguồn; Ưu tiên; Pha |
| BR | `sdlc:table declares=BR` | Mã; Tên; Quy tắc (có nhãn Phạm vi, KHI, THÌ, NGOẠI LỆ); Kết quả, ghi chú |
| NFR | `sdlc:table declares=NFR` | Mã; Yêu cầu; Chỉ tiêu; Cách kiểm chứng; Pha |
| UC | `sdlc:item code=UC-x.y` trước tiêu đề, kèm bảng thuộc tính | Tác nhân; Điều kiện trước; Luồng chính; Luồng thay thế; Luồng ngoại lệ |
| SCR | `sdlc:table declares=SCR` cho danh sách; `sdlc:item code=SCR-nn` cho đặc tả, kèm bảng trường | Trường; Loại; Bắt buộc; Mặc định; Kiểm tra và ghi chú |
| API | `sdlc:item code=API-nn` kèm bảng mục, nội dung | Mục đích; FR liên quan; Đầu vào; Đầu ra; Mã lỗi; Thời gian chờ; Gọi lại |
| ERR | `sdlc:table declares=ERR` | Mã; Điều kiện phát sinh; Thông báo cho người dùng; Phản ứng hệ thống; Hành động khuyến nghị; Màn hình; Hiển thị cho người dùng cuối |
| Ví dụ số | Khối mã `sdlc-example` trong vùng khai báo của BR | Theo `NumericExample` |

Một khối ví dụ số:

````text
```sdlc-example
expression: A / B * 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95.1"
```
````

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): khối `sdlc-example` gắn với BR theo khóa `br`, không có khóa thì gắn với BR gần nhất phía trước. Bảng BR nhận cột "Quy tắc" là tên của BR.


## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Dòng đánh giá BRD -->
```mermaid
stateDiagram-v2
    [*] --> Moi: tác tử đánh giá BRD nêu
    Moi --> DaTraLoi: người dùng trả lời
    Moi --> ThanhDiemMo: người dùng chuyển thành điểm mở của SRS
    Moi --> ThanhCR: người dùng tạo CR trên BRD từ dòng này
    DaTraLoi --> ThanhCR: câu trả lời cho thấy BRD phải sửa
```

<!-- sdlc:diagram type=state ref=Danh sách chức năng -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: tác tử lập danh sách
    ChuaDuyet --> ChuaDuyet: người dùng sửa
    ChuaDuyet --> DaDuyet: người giữ vai trò ký của cổng 2 duyệt
    DaDuyet --> ChuaDuyet: danh sách bị sửa sau khi duyệt
```

Trạng thái duyệt là giá trị tính: Đã duyệt khi `FunctionListApproval.listHash` bằng mã băm SHA-256 của `functions.yaml` hiện tại.

## 5. Quy tắc và thuật toán

### 5.1. Tạo CR trên BRD từ một dòng đánh giá (FR-S2-02)

`createCrFromReviewLine` không tạo CR. Nó trả dữ liệu điền sẵn cho biểu mẫu SCR-16: tiêu đề lấy 150 ký tự đầu của nội dung dòng; mô tả gồm nội dung và câu trả lời; mã bị thay đổi là `brqCodes`. Người dùng xem, sửa rồi gọi `createCr` của lõi. Khi CR được tạo, giao diện gọi `answerBrdReviewLine` để ghi `status = cr` và `crCode`.

### 5.2. Bộ tính tất định cho ví dụ số (FR-S2-06, BR-S2-21)

`evaluateExample(ex) -> decimal`:

1. Phân tích `expression` bằng bộ phân tích viết tay cho văn phạm: số, tên biến, `+ - * /`, ngoặc đơn, và các hàm `min`, `max`, `floor`, `ceil`, `abs`. Không dùng `eval`. Dấu `×` và `÷` được nhận như `*` và `/`.
2. Tính bằng số thập phân độ chính xác tùy ý (thư viện `decimal.js`, 40 chữ số có nghĩa), không dùng số dấu phẩy động.
3. Áp `rounding` với `decimals`: `truncate` cắt bỏ về phía 0; `half_up` làm tròn nửa lên; `none` giữ nguyên.
4. So với `result` sau khi chuẩn hóa: bỏ dấu ngăn nghìn, đổi dấu phẩy thập phân thành dấu chấm.

Ví dụ thiếu một trong 4 phần `expression`, `variables`, `rounding`, `result` trả ERR-S2-02. Biến trong biểu thức không có giá trị, hoặc chia cho 0, là vi phạm của CHK-S2-05 với nội dung nêu rõ biến. Một BR có công thức (cột quy tắc chứa dấu `=` cùng một toán tử số học) mà không có khối ví dụ nào cũng là vi phạm.

### 5.3. Quét từ mơ hồ (FR-S2-13, BR-S2-23)

`scanVagueWords`: với mỗi vùng khai báo của FR, BR, NFR, lấy văn bản của cột phát biểu; bỏ phần trong dấu ngoặc kép và phần sau nhãn "Trích BRD:"; tách từ theo ranh giới Unicode; so với `vague-words.yaml` của ngôn ngữ, không phân biệt hoa thường, cụm nhiều từ so theo chuỗi liền. Bảng thuật ngữ và bảng danh mục từ mơ hồ không nằm trong vùng khai báo của FR, BR, NFR nên không bị quét. Mỗi kết quả là một `VagueWordHit` kèm gợi ý từ danh mục. CHK-COR-09 dùng chính hàm này.

### 5.4. Viết lại một mục (FR-S2-12, BR-S2-22)

Tập mục được phép sửa = mục được chọn, cộng mọi mục (trong mọi tệp SRS) có ít nhất một tham chiếu tới một mã khai báo trong mục được chọn. CMP-22 tính tập này từ chỉ mục trước khi chạy và đưa cho bộ điều phối làm phạm vi ghi ở mức mục. Sau phiên, bộ điều phối so từng mục cấp 2 của từng tệp đã đổi: mục ngoài tập có mã băm khác trước thì toàn bộ đơn vị bị loại với ERR-S2-03 và tên các mục vi phạm. Mã đã khai báo trong mục được chọn không được biến mất.

### 5.5. Sơ đồ (FR-S2-11)

`renderDiagram` nhận mô tả Mermaid, gọi CMP-19 để vẽ thành SVG trên một trang cục bộ; lỗi cú pháp trả ERR-S2-04 kèm dòng lỗi của Mermaid. Loại sơ đồ được nhận: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, và `flowchart` có chỉ thị `type=usecase`. Khi tác tử commit một mục có khối `mermaid`, bộ điều phối kiểm cú pháp bằng bộ phân tích của thư viện `mermaid` trong Node, không mở trình duyệt.

### 5.6. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Trả lời dòng đánh giá, sửa danh sách chức năng, viết lại một mục | Người soạn |
| Duyệt danh sách chức năng | Người ký giữ vai trò ký của cổng 2 |

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): BR được coi là "có công thức" khi cột quy tắc có dấu `=` và một toán tử số học giữa hai toán hạng là số, tên biến viết hoa ngắn hoặc ngoặc; mã có gạch nối như FR-S2-12 không tính là phép trừ. CHK-S2-01 nhận BRQ cha qua mọi tầng con cháu. Kiểm phạm vi khi viết lại chạy qua `beforeUnit`, sai trả ERR-S2-03. `saveFunctions` và `answerBrdReviewLine` đòi quyền `document.edit`; `approveFunctions` đòi quyền `gate.approve` của người giữ vai trò ký cổng 2; `createCrFromReviewLine` đòi quyền `cr.create` và chỉ trả dữ liệu điền sẵn, không tự tạo CR.


## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 2** | | | | | | | | |
| `GET /projects/{projectId}/s2/brd-review` | `getBrdReview` | Báo cáo đánh giá BRD và câu hỏi | SCR-31 | FR-S2-01 | CMP-22 |  | `BrdReviewLine[]` |  |
| `PUT /projects/{projectId}/s2/brd-review/{lineId}` | `answerBrdReviewLine` | Trả lời một câu hỏi của báo cáo đánh giá | SCR-31 | FR-S2-01 | CMP-22 | `{answer:text, recommendation:string, status:enum[answered, open_item, cr], crCode:string}` | `BrdReviewLine` |  |
| `POST /projects/{projectId}/s2/brd-review/{lineId}/cr` | `createCrFromReviewLine` | Mở biểu mẫu CR trên BRD đã điền sẵn từ một câu hỏi | SCR-31 | FR-S2-02 | CMP-22 |  | `{title:string!, description:text!, changedCodes:list:code!}` |  |
| `GET /projects/{projectId}/s2/functions` | `listFunctions` | Phạm vi theo pha và danh sách chức năng | SCR-32 | FR-S2-03 | CMP-22 |  | `{functions:list:FunctionItem!, approval:FunctionListApproval, scope:object}` |  |
| `PUT /projects/{projectId}/s2/functions` | `saveFunctions` | Sửa danh sách chức năng trước khi duyệt | SCR-32 | FR-S2-03 | CMP-22 | `{functions:list:FunctionItem!}` | `{functions:list:FunctionItem!}` | ERR-DOC-03 |
| `POST /projects/{projectId}/s2/functions/approve` | `approveFunctions` | Duyệt danh sách chức năng | SCR-32 | FR-S2-16 | CMP-22 |  | `FunctionListApproval` | ERR-PRJ-05 |
| `POST /projects/{projectId}/s2/sections/{sectionId}/rewrite` | `rewriteSection` | Yêu cầu tác tử viết lại một mục | SCR-33, SCR-34, SCR-35 | FR-S2-12 | CMP-22 | `{docId:string!, instruction:text!}` | `AgentRun` | ERR-S2-01, ERR-S2-03, ERR-AIC-01, ERR-AIC-06 |
| `GET /projects/{projectId}/s2/vague-words` | `scanVagueWords` | Quét từ mơ hồ trong phát biểu FR, BR, NFR | SCR-37 | FR-S2-13 | CMP-22 |  | `VagueWordHit[]` |  |
| `POST /projects/{projectId}/s2/examples/recompute` | `recomputeExamples` | Tính lại mọi ví dụ số bằng bộ tính tất định | SCR-37 | FR-S2-06 | CMP-22 |  | `ExampleResult[]` | ERR-S2-02 |
| `POST /projects/{projectId}/s2/diagrams/render` | `renderDiagram` | Vẽ sơ đồ từ mô tả văn bản | SCR-36 | FR-S2-11 | CMP-22 | `{source:text!, type:enum[flowchart, sequence, state, usecase]!}` | `{svg:text!}` | ERR-S2-04 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-12.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm đánh giá BRD trên SCR-06
    Web->>API: startRun(stage 2, brd-review)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP02: commit brd-review.yaml
    loop từng dòng trên SCR-31
        alt trả lời
            Web->>API: answerBrdReviewLine
            API->>CMP22: ghi câu trả lời
        else BRD có lỗi
            Web->>API: createCrFromReviewLine
            API-->>Web: dữ liệu điền sẵn
            ND->>Web: Xác nhận trên SCR-16
            Web->>API: createCr
            API->>CMP10: createCr trên BRD
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-12.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    actor NK as Người ký cổng 2
    ND->>Web: Bấm lập phạm vi trên SCR-06
    Web->>API: startRun(stage 2, scope)
    API->>CMP06: startRun
    CMP06->>CMP02: commit functions.yaml và mục phạm vi
    ND->>Web: Sửa danh sách trên SCR-32
    Web->>API: saveFunctions
    API->>CMP22: kiểm số thứ tự duy nhất, pha hợp lệ
    CMP22->>CMP02: commit
    NK->>Web: Bấm duyệt
    Web->>API: approveFunctions
    API->>CMP22: kiểm vai trò ký (ERR-PRJ-05)
    CMP22->>CMP02: commit function-approval.yaml với listHash
```

<!-- sdlc:diagram type=sequence ref=UC-12.3 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm soạn SRS trên SCR-06
    Web->>API: startRun(stage 2, compose)
    API->>CMP06: startRun
    CMP06->>CMP22: điều kiện trước
    alt danh sách chức năng chưa duyệt
        CMP22-->>API: ERR-S2-01
    else
        CMP06->>CMP07: runSession với bộ skill SRS
        loop từng mục theo thứ tự của template
            CMP07-->>CMP06: unit-done
            CMP06->>CMP06: kiểm cấu trúc, mã trong dải, cú pháp sơ đồ
            CMP06->>CMP02: commit mục
            CMP06-->>Web: sự kiện tiến độ
        end
    end
    ND->>Web: Rà trên SCR-33 đến SCR-36, sửa từng mục
    Web->>API: saveSection
```

<!-- sdlc:diagram type=sequence ref=UC-12.4 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Chọn một mục, nhập yêu cầu viết lại
    Web->>API: rewriteSection(docId, sectionId, instruction)
    API->>CMP22: tính tập mục được phép sửa (BR-S2-22)
    CMP22->>CMP03: mục có tham chiếu tới mã của mục được chọn
    CMP22->>CMP06: startRun(rewrite) với phạm vi ghi theo mục
    CMP06->>CMP07: runSession
    CMP06->>CMP06: so mã băm từng mục ngoài tập
    alt có mục ngoài tập bị sửa
        CMP06->>CMP06: loại đơn vị, ghi ERR-S2-03
    else
        CMP06->>CMP02: commit (1 commit)
        CMP06->>CMP03: checkTrace
    end
    CMP06-->>Web: kết quả lần chạy
```

<!-- sdlc:diagram type=sequence ref=UC-12.5 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Mở SCR-37
    Web->>API: scanVagueWords
    API->>CMP22: scanVagueWords(snap)
    CMP22->>CMP09: danh mục từ mơ hồ của gói miền
    CMP22-->>API: VagueWordHit[]
    Web->>API: recomputeExamples
    API->>CMP22: evaluateExample cho từng khối sdlc-example
    alt ví dụ thiếu phần
        CMP22-->>API: ERR-S2-02 kèm vị trí
    else
        CMP22-->>API: từng ví dụ kèm kết quả tính lại
    end
    Web-->>ND: Vị trí từ mơ hồ; ví dụ lệch kết quả
```

## 8. Thực hiện các kiểm tra CHK-S2

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S2-01 | Chặn | Với mỗi BRQ có ưu tiên Bắt buộc và pha thuộc bảng phạm vi của SRS: có ít nhất một FR liên kết lên nó, hoặc SRS có dòng ghi mã BRQ kèm "Không áp dụng: <lý do>" |
| CHK-S2-02 | Chặn | Mỗi dòng bảng FR: cột BRQ nguồn có ít nhất một mã BRQ tồn tại; cột pha thuộc bảng phạm vi; cột ưu tiên thuộc 3 giá trị |
| CHK-S2-03 | Chặn | Mỗi SCR và API: vùng khai báo có ít nhất một tham chiếu tới FR tồn tại |
| CHK-S2-04 | Chặn | Cột chỉ tiêu của mỗi NFR khớp `\d` kèm một đơn vị trong danh mục đơn vị của gói miền, hoặc có chuỗi "(chờ xác nhận, Open item n)" với `n` tồn tại |
| CHK-S2-05 | Chặn | Mỗi khối `sdlc-example` đủ 4 phần và `evaluateExample` bằng `result`; BR có công thức phải có ít nhất một khối |
| CHK-S2-06 | Chặn | Cột quy tắc của mỗi BR có ba nhãn Phạm vi, KHI, THÌ và phần sau mỗi nhãn không trống. BR giữ nguyên từ BRD ở dạng "làm rõ" được miễn khi tên có chuỗi "(làm rõ)" |
| CHK-S2-07 | Chặn | Mỗi mã ERR được tham chiếu trong vùng khai báo của SCR hoặc API có khai báo trong một bảng ERR |
| CHK-S2-08 | Chặn | Mỗi dòng của mỗi bảng trường: cột Loại và cột Kiểm tra không trống |
| CHK-S2-09 | Gắn cờ | Tác tử review nhận từng FR và nêu điểm gắn cờ khi phát biểu có hơn một ý hoặc không kiểm chứng được |
| CHK-S2-10 | Gắn cờ | Tác tử review nhận từng BR và nêu điểm gắn cờ khi trường hợp biên của điều kiện chưa được mô tả |
| CHK-S2-11 | Thống kê | Số FR, BR, NFR, UC, SCR, API, ERR; số FR theo pha; số điểm mở |

Tầng mà cổng 2 chịu trách nhiệm trong CHK-COR-04: FR và NFR liên kết lên BRQ; BR, UC, SCR, API liên kết lên FR.
