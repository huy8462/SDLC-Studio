---
sdlc: 1
id: DDD-01
type: DDD
stage: 3
title: "DDD-01. Gói giai đoạn 1: nghiên cứu thị trường và BRD"
language: vi
version: "0.3"
---
# DDD-01. Gói giai đoạn 1: nghiên cứu thị trường và BRD

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-01 |
| Phiên bản | 0.3 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026; bản 0.2 theo yêu cầu thay đổi số 13 (kết quả Pha 1), chủ sản phẩm duyệt ngày 01/12/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.1 |
| SRS nguồn | [SRS-01](../SRS/SRS-01-nghien-cuu-thi-truong-va-brd.vi.md), đã ký 28/11/2026 |
| Thành phần | CMP-21 (`packages/stages/s1`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 01/12/2026 | Cuối mục 3, mục 5, mục 8 | `IdeaBrief.attachments` nhận xlsx; thực thể `MarketReview`; nơi lưu kết quả kiểm tra đường dẫn; `StagePack` trong gói giai đoạn; tầng cổng 1 là BRQ; CHK-S1-04 qua cột Cha; tên skill; số điểm mở mới; quyền quyết định điểm mở | Yêu cầu thay đổi số 13: kết quả làm TSK-034 đến TSK-089 (Pha 1), chủ sản phẩm duyệt ngày 01/12/2026 | 0.2 |
| 0.2 | 01/12/2026 | Mục 3 (`LinkCheck`); mục 5 (`listSources`, `checkSourceLinks`) | Nơi lưu kết quả kiểm tra đường dẫn là kết quả thu thập của cổng 1; `listSources` trả thêm báo cáo thị trường và kết quả kiểm tra đường dẫn; `checkSourceLinks` trả danh sách | Yêu cầu thay đổi số 14: kết quả làm TSK-090 đến TSK-111 (Pha 2) | 0.3 |

## 1. Phạm vi

Thiết kế CMP-21, thực hiện 16 FR của nhóm S1, 10 kiểm tra CHK-S1, 5 UC từ UC-11.1 đến UC-11.5 và tích hợp API-06. Phần dùng chung (chạy tác tử, nộp vào cổng, ký, CR) thuộc DDD-00.

## 2. Đăng ký với lõi

### 2.1. Loại tài liệu

| Loại | Tệp trong `docs/BRD/` | Template của gói miền | Mã khai báo |
|---|---|---|---|
| MKT (báo cáo thị trường) | `bao-cao-thi-truong.<ngôn ngữ>.md` | `mkt@1`, 7 mục của FR-S1-03 | (không) |
| BRD | `brd-tong-quan.<ngôn ngữ>.md`; sau khi tách thêm `brd-<nn>-<tên>.<ngôn ngữ>.md` | `brd@1`, 14 mục của FR-S1-08; `brd-detail@1` | BO, BRQ, BR, CHK |
| BC (business case) | `business-case.<ngôn ngữ>.md` | `bc@1` | (không) |

Tệp dữ liệu đi kèm trong `docs/BRD/_data/`: `idea.yaml`, `questions.yaml`, `sources.yaml`, `data-points.yaml`, `claims.yaml`, `open-items.yaml`. Tệp người dùng tải lên nằm ở `docs/BRD/_data/attachments/`. Các tệp này thuộc nội dung được ký của cổng 1.

### 2.2. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Công cụ | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|---|
| `clarify` | `skills/clarify` | `idea.yaml`, tệp đính kèm | `_data/questions.yaml` | Đọc tệp | Tài liệu | Phiếu ý tưởng hợp lệ (ERR-S1-01) |
| `research` | `skills/research` | `idea.yaml`, `questions.yaml`, tệp đính kèm | Báo cáo thị trường; `sources.yaml`, `data-points.yaml`, `claims.yaml` | Đọc tệp, ghi tệp, tìm kiếm web, đọc trang web | Mục | Không còn câu hỏi `unanswered` (ERR-S1-02) |
| `compose` | `skills/brd` | Mọi tệp trên | BRD, business case; `open-items.yaml` | Đọc tệp, ghi tệp | Mục | Không còn câu hỏi `unanswered` (ERR-S1-02); đã rà soát xong báo cáo thị trường (ERR-S1-05) |
| `review` | `skills/review-s1` | Tài liệu của cổng 1 tại commit lần nộp; CHK-S1-09 | `review.json` | Đọc tệp | (không commit) | Do bộ máy cổng gọi |

Tác tử `research` là tác tử duy nhất của hệ thống được dùng công cụ tìm kiếm và đọc trang web; hai công cụ này là công cụ có sẵn của Claude Code và đi qua API-01 (FR-S1-15). Skill yêu cầu: mỗi số liệu ghi vào `data-points.yaml` kèm số nguồn, ngày lấy và đoạn trích nguyên văn tối đa 500 ký tự; trong văn bản chỉ viết `[[SL-n]]`, không viết lại con số.

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-01 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    IdeaBrief
    ClarifyQuestion
    Source
    LinkCheck
    DataPoint
    Claim
    OpenItem
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Phiếu ý tưởng (`IdeaBrief`)

Nơi lưu: `docs/BRD/_data/idea.yaml`. Thành phần quản lý: CMP-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `problem` | text | M | 10..5.000 ký tự | Vấn đề |
| `users` | text | M | 10..5.000 ký tự | Người dùng dự kiến |
| `outcome` | text | M | 10..5.000 ký tự | Kết quả mong muốn |
| `constraints` | text | M | 10..5.000 ký tự | Ràng buộc đã biết |
| `attachments` | list:path | O | Mỗi tệp tối đa 20 MB; định dạng pdf, docx, md, txt, png, jpg | Tài liệu tham khảo, lưu ở `docs/BRD/_data/attachments/` |

#### Câu hỏi làm rõ (`ClarifyQuestion`)

Nơi lưu: `docs/BRD/_data/questions.yaml`. Thành phần quản lý: CMP-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | integer | M | Tăng dần | Số thứ tự |
| `content` | text | M |  | Nội dung câu hỏi |
| `status` | enum[unanswered, answered, undecided] | M |  | Trạng thái |
| `answer` | text | O | Bắt buộc khi answered | Câu trả lời |
| `openItem` | integer | O | Có khi undecided | Số điểm mở liên quan |

#### Nguồn (`Source`)

Nơi lưu: `docs/BRD/_data/sources.yaml`. Thành phần quản lý: CMP-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `no` | integer | M | Duy nhất trong báo cáo, không tái sử dụng | Số thứ tự |
| `kind` | enum[url, upload, owner] | M |  | Loại |
| `ref` | string | M | Với url: bắt đầu bằng http hoặc https | Đường dẫn hoặc tên tài liệu |
| `status` | enum[used, unused] | M | Mặc định used | Trạng thái |

#### Kết quả kiểm tra đường dẫn (`LinkCheck`)

Nơi lưu: `.sdlc/stages/S1/collected/link-check.yaml` (kết quả thu thập của cổng 1). Thành phần quản lý: CMP-21. Đầu ra của API-06.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `sourceNo` | integer | M |  | Nguồn |
| `checkedAt` | datetime | M |  | Thời điểm kiểm tra |
| `finalStatus` | integer | O | Trống khi quá thời gian chờ | Mã phản hồi cuối cùng |
| `passed` | boolean | M | true khi finalStatus từ 200 đến 299 | Đạt hay không |

#### Số liệu (`DataPoint`)

Nơi lưu: `docs/BRD/_data/data-points.yaml`; trong văn bản tham chiếu bằng `[[SL-n]]`. Thành phần quản lý: CMP-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | integer | M | Duy nhất | Số thứ tự |
| `value` | string | M |  | Giá trị |
| `unit` | string | O |  | Đơn vị |
| `sourceNo` | integer | M | Nguồn tồn tại | Nguồn |
| `retrievedOn` | date | M | Không sau ngày hiện tại | Ngày lấy số liệu |
| `excerpt` | string | M | 1..500 ký tự | Đoạn trích của nguồn có chứa số liệu |
| `needsFix` | boolean | M | true khi nguồn chuyển sang unused | Trạng thái "cần sửa" |

#### Nhận định (`Claim`)

Nơi lưu: `docs/BRD/_data/claims.yaml`; trong văn bản tham chiếu bằng `[[ND-n]]`. Thành phần quản lý: CMP-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | integer | M | Duy nhất | Số thứ tự |
| `content` | text | M |  | Nội dung |
| `kind` | enum[derived, unverified] | M |  | Suy từ nguồn hoặc chưa kiểm chứng |
| `sourceNos` | list:integer | O | Ít nhất 1 khi kind là derived | Các nguồn căn cứ |
| `needsFix` | boolean | M |  | Trạng thái "cần sửa" |

#### Điểm mở (`OpenItem`)

Nơi lưu: `docs/BRD/_data/open-items.yaml`. Thành phần quản lý: CMP-21. Lõi đọc tệp cùng tên ở thư mục của từng loại tài liệu cho CHK-COR-07, CHK-COR-11.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `no` | integer | M | Không tái sử dụng | Số |
| `content` | text | M |  | Nội dung |
| `options` | list:string | M | Ít nhất 2 | Phương án |
| `recommendation` | string | O |  | Khuyến nghị |
| `blocking` | enum[blocks_srs, before_milestone, none] | M |  | Mức chặn |
| `decision` | string | O |  | Phương án được chọn |
| `decidedOn` | date | O |  | Ngày quyết định |
| `history` | list:string | O |  | Quyết định trước đó |
<!-- GEN:ENTITIES:END -->

### 3.3. Dữ liệu nằm trong văn bản

| Đối tượng của SRS | Cách ghi | Cột của bảng |
|---|---|---|
| BO | Bảng sau `<!-- sdlc:table declares=BO -->` trong BRD | Mã; mục tiêu; chỉ số đo; ngưỡng hoặc cách đặt ngưỡng |
| BRQ | Bảng sau `<!-- sdlc:table declares=BRQ -->` | Mã; yêu cầu; BO liên quan; BRQ cha; ưu tiên; pha |
| Số liệu trong văn bản | `[[SL-n]]` với `n` là `DataPoint.id` | Khi hiển thị và xuất bản, được thay bằng giá trị, đơn vị và chú thích nguồn, ngày lấy (FR-S1-04) |
| Nhận định | `[[ND-n]]` với `n` là `Claim.id` đặt cuối đoạn | Đoạn không có `[[SL-n]]` và không có `[[ND-n]]` trong báo cáo thị trường là đoạn "chưa phân loại" và bị CHK-S1-10 đếm (FR-S1-05) |

Tham chiếu `[[SL-n]]` tới số liệu không tồn tại là lỗi cấu trúc khi tác tử commit đơn vị và là vi phạm của CHK-S1-01.

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): `IdeaBrief.attachments` nhận cả tệp xlsx. Thêm thực thể `MarketReview` (kết quả đánh giá báo cáo thị trường). Kết quả kiểm tra đường dẫn nguồn lưu ở `.sdlc/stages/S1/collected/link-check.yaml`.


## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Câu hỏi làm rõ -->
```mermaid
stateDiagram-v2
    [*] --> ChuaTraLoi: tác tử nêu câu hỏi
    ChuaTraLoi --> DaTraLoi: người dùng trả lời
    ChuaTraLoi --> ChuaQuyetDinh: người dùng chọn "chưa quyết định", hệ thống tạo điểm mở
    DaTraLoi --> DaTraLoi: sửa câu trả lời
    ChuaQuyetDinh --> DaTraLoi: điểm mở liên quan được quyết định
```

<!-- sdlc:diagram type=state ref=Điểm mở -->
```mermaid
stateDiagram-v2
    [*] --> Mo: tác tử hoặc người dùng tạo
    Mo --> DaQuyetDinh: chủ sản phẩm chọn phương án
    DaQuyetDinh --> DaQuyetDinh: đổi quyết định khi BRD chưa ký, quyết định cũ vào lịch sử
    DaQuyetDinh --> DaQuyetDinh: đổi quyết định khi BRD Đã ký, chỉ qua CR Đã duyệt
```

Trạng thái của điểm mở là giá trị tính: `Mở` khi `decision` trống. Số của điểm mở cấp qua `counters.yaml` và không tái sử dụng. Nguồn (`used`, `unused`) và cờ `needsFix` của số liệu, nhận định là thuộc tính hai giá trị, không có vòng đời riêng.

## 5. Quy tắc và thuật toán

### 5.1. Phiếu ý tưởng và hỏi đáp (FR-S1-01, FR-S1-02)

`saveIdeaBrief` kiểm 4 trường `problem`, `users`, `outcome`, `constraints`: mỗi trường 10 đến 5.000 ký tự sau khi bỏ khoảng trắng đầu cuối (ERR-S1-01). Tệp đính kèm: tối đa 20 MB; đuôi thuộc `pdf`, `docx`, `xlsx`, `md`, `txt`, `png`, `jpg`; kiểm cả chữ ký đầu tệp, không chỉ đuôi (ERR-S1-04).

`answerClarifyQuestion` với `status = undecided` tạo một `OpenItem` có `content` là câu hỏi, `blocking = none`, và ghi số điểm mở vào `ClarifyQuestion.openItem`, trong cùng một commit.

### 5.2. Nguồn, số liệu, nhận định (FR-S1-04 đến FR-S1-07, FR-S1-16)

`markSource(no, unused)`: đặt `Source.status`; đặt `needsFix = true` cho mọi `DataPoint` có `sourceNo = no` và mọi `Claim` loại `derived` mà sau khi bỏ nguồn này không còn nguồn `used` nào. Đánh dấu dùng lại thì tính lại theo cùng quy tắc. Một commit.

Tuổi số liệu theo BR-S1-21: `age = số ngày lịch giữa retrievedOn và ngày của thời điểm commit lần nộp` (theo giờ UTC). `age > ProjectParams.maxDataAgeDays` thì số liệu bị gắn cờ. Trên SCR-27, tuổi hiển thị tính tới ngày hiện tại và có nhãn "tạm tính".

`completeMarketReview` ghi `.sdlc/stages/S1/market-review.yaml` gồm người rà soát, thời điểm và commit nội dung của báo cáo. Bản ghi mất hiệu lực khi commit nội dung của báo cáo đổi; `compose` khi đó bị từ chối với ERR-S1-05.

### 5.3. Điểm mở (FR-S1-11, FR-S1-12)

`decideOpenItem`: khi `documentStatus` của BRD là Đã ký và không có CR Đã duyệt có BRD trong danh sách tác động thì trả ERR-S1-03. Ngược lại, chuyển `decision` hiện có (nếu có) kèm `decidedOn` vào `history`, ghi quyết định mới và ngày. Chuỗi "(chờ xác nhận, Open item n)" trong văn bản không được hệ thống tự xóa; người soạn hoặc tác tử sửa câu chữ, và CHK-S1-10 đếm số chuỗi còn lại của các điểm mở đã quyết định.

### 5.4. Tách BRD (FR-S1-14)

`splitBrd(parts)` với mỗi phần gồm tên tệp và danh sách mục cấp 2 của BRD tổng quan: tạo tệp BRD chi tiết với `parent` là BRD tổng quan; chuyển nguyên văn các mục được chọn; để lại ở BRD tổng quan tiêu đề mục và một dòng liên kết. Mã không đổi. Điều kiện: mỗi mã khai báo xuất hiện ở đúng một tệp sau khi tách; BRD đang Đã ký thì cần CR (ERR-DOC-03). Cả hai ngôn ngữ được tách trong cùng một commit.

### 5.5. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Lưu phiếu ý tưởng, trả lời câu hỏi, đánh dấu nguồn, hoàn tất rà soát, tách BRD | Người soạn |
| Quyết định điểm mở | Người ký giữ vai trò ký của cổng 1 |

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): `StagePack` định nghĩa trong gói giai đoạn. Tầng của cổng 1 cho CHK-COR-04 là BRQ. CHK-S1-04 nhận BRQ nối với BO qua cột Cha. Skill của tác tử đặt tên `compose`, `review`. Số điểm mở mới lấy số lớn nhất hiện có cộng 1. Quyết định điểm mở dùng quyền `document.edit`.


## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 1** | | | | | | | | |
| `GET /projects/{projectId}/s1/idea` | `getIdeaBrief` | Phiếu ý tưởng | SCR-25 | FR-S1-01 | CMP-21 |  | `IdeaBrief` |  |
| `PUT /projects/{projectId}/s1/idea` | `saveIdeaBrief` | Lưu phiếu ý tưởng | SCR-25 | FR-S1-01 | CMP-21 | `IdeaBrief` | `IdeaBrief` | ERR-S1-01 |
| `POST /projects/{projectId}/s1/idea/attachments` | `uploadIdeaAttachment` | Đính kèm tệp cho phiếu ý tưởng | SCR-25 | FR-S1-01 | CMP-21 | `file` | `{path:path!}` | ERR-S1-04 |
| `GET /projects/{projectId}/s1/questions` | `listClarifyQuestions` | Câu hỏi làm rõ | SCR-26 | FR-S1-02 | CMP-21 |  | `ClarifyQuestion[]` |  |
| `PUT /projects/{projectId}/s1/questions/{questionId}` | `answerClarifyQuestion` | Trả lời hoặc bỏ qua một câu hỏi kèm lý do | SCR-26 | FR-S1-02 | CMP-21 | `{status:enum[answered, undecided]!, answer:text}` | `ClarifyQuestion` | ERR-S1-01 |
| `GET /projects/{projectId}/s1/sources` | `listSources` | Nguồn, số liệu và nhận định của báo cáo thị trường | SCR-27 | FR-S1-03, FR-S1-04, FR-S1-05, FR-S1-16 | CMP-21 |  | `{sources:list:Source!, dataPoints:list:DataPoint!, claims:list:Claim!, report:object, linkChecks:list:LinkCheck!}` |  |
| `PUT /projects/{projectId}/s1/sources/{sourceId}` | `markSource` | Đánh dấu nguồn "không dùng" hoặc dùng lại | SCR-27 | FR-S1-07 | CMP-21 | `{status:enum[used, unused]!}` | `Source` |  |
| `POST /projects/{projectId}/s1/sources/check-links` | `checkSourceLinks` | Kiểm tra từng đường dẫn nguồn qua API-06 | SCR-27 | FR-S1-06 | CMP-21 |  | `LinkCheck[]` |  |
| `POST /projects/{projectId}/s1/review-done` | `completeMarketReview` | Ghi nhận đã rà soát xong báo cáo thị trường | SCR-27 | FR-S1-03 | CMP-21 |  |  | ERR-PRJ-05 |
| `PUT /projects/{projectId}/s1/open-items/{itemId}` | `decideOpenItem` | Chọn phương án cho một điểm mở | SCR-29 | FR-S1-11, FR-S1-12 | CMP-21 | `{decision:string!}` | `OpenItem` | ERR-S1-03 |
| `POST /projects/{projectId}/s1/brd/split` | `splitBrd` | Tách BRD thành BRD tổng quan và các BRD chi tiết | SCR-28 | FR-S1-14 | CMP-21 | `{parts:list:object!}` | `Document[]` | ERR-DOC-03 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-11.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Nhập phiếu ý tưởng trên SCR-25
    Web->>API: saveIdeaBrief
    API->>CMP21: kiểm 4 trường (ERR-S1-01)
    CMP21->>CMP02: commit idea.yaml
    ND->>Web: Bấm nêu câu hỏi làm rõ
    Web->>API: startRun(stage 1, clarify)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP02: commit questions.yaml
    loop từng câu hỏi trên SCR-26
        ND->>Web: Trả lời hoặc chọn "chưa quyết định"
        Web->>API: answerClarifyQuestion
        API->>CMP21: ghi câu trả lời, tạo điểm mở khi chưa quyết định
        CMP21->>CMP02: commit
    end
```

<!-- sdlc:diagram type=sequence ref=UC-11.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm chạy nghiên cứu trên SCR-06
    Web->>API: startRun(stage 1, research)
    API->>CMP06: startRun
    CMP06->>CMP21: điều kiện trước
    alt còn câu hỏi chưa trả lời
        CMP21-->>API: ERR-S1-02
    else
        CMP06->>CMP07: runSession với công cụ tìm kiếm và đọc trang web
        loop từng mục của báo cáo
            CMP06->>CMP02: commit mục, sources, data-points, claims
        end
    end
    ND->>Web: Rà soát trên SCR-27
    opt nguồn không dùng
        Web->>API: markSource(unused)
        API->>CMP21: đánh dấu số liệu và nhận định cần sửa
    end
    ND->>Web: Bấm hoàn tất rà soát
    Web->>API: completeMarketReview
    API->>CMP21: ghi market-review.yaml
```

<!-- sdlc:diagram type=sequence ref=UC-11.3 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm soạn BRD trên SCR-06
    Web->>API: startRun(stage 1, compose)
    API->>CMP06: startRun
    CMP06->>CMP21: điều kiện trước
    alt chưa rà soát xong báo cáo thị trường
        CMP21-->>API: ERR-S1-05
    else
        CMP06->>CMP07: runSession với template brd@1
        loop 14 mục của BRD, rồi business case
            CMP06->>CMP06: kiểm phạm vi ghi, cấu trúc, mã BO và BRQ trong dải được cấp
            CMP06->>CMP02: commit mục
        end
    end
    ND->>Web: Xem và sửa BO, BRQ trên SCR-28
    Web->>API: saveSection
    ND->>Web: Nộp vào cổng 1
    Web->>API: submitToGate(1)
    API->>CMP04: bước thu thập gọi checkSourceLinks, rồi chạy CHK-COR và CHK-S1
```

<!-- sdlc:diagram type=sequence ref=UC-11.4 -->
```mermaid
sequenceDiagram
    actor ND as Người ký cổng 1
    ND->>Web: Mở SCR-29
    Web->>API: listOpenItems
    ND->>Web: Chọn phương án cho một điểm mở
    Web->>API: decideOpenItem(decision)
    API->>CMP21: decideOpenItem
    CMP21->>CMP04: documentStatus của BRD
    alt BRD Đã ký và không có CR Đã duyệt
        CMP21-->>API: ERR-S1-03
        Web-->>ND: Gợi ý tạo CR
    else
        CMP21->>CMP02: commit open-items.yaml, quyết định cũ vào lịch sử
        CMP21-->>API: OpenItem
    end
```

<!-- sdlc:diagram type=sequence ref=UC-11.5 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Chọn các mục chuyển sang từng BRD chi tiết trên SCR-28
    Web->>API: splitBrd(parts)
    API->>CMP21: splitBrd
    CMP21->>CMP01: đọc BRD tổng quan ở hai ngôn ngữ
    CMP21->>CMP21: kiểm mỗi mã thuộc đúng một tệp
    alt BRD Đã ký và không có CR
        CMP21-->>API: ERR-DOC-03
    else
        CMP21->>CMP02: commit các tệp BRD chi tiết và BRD tổng quan
        CMP21->>CMP03: checkTrace
        CMP21-->>API: Document[]
    end
```

## 8. Thực hiện các kiểm tra CHK-S1

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S1-01 | Chặn | Mỗi `[[SL-n]]` trong tài liệu của cổng trỏ tới một `DataPoint` có `sourceNo` tồn tại và `retrievedOn`; nguồn loại `upload` có tệp trong `attachments/`; nguồn loại `owner` có ngày. Chuỗi số có đơn vị (biểu thức `\d[\d.,]*\s?(%|triệu|tỷ|USD|VND|người|...)` theo danh mục đơn vị của gói miền) nằm ngoài `[[SL-n]]` trong báo cáo thị trường và business case là vi phạm "số liệu không có nguồn" |
| CHK-S1-02 | Chặn | Cần dữ liệu `link-check`. Với mỗi `Source` loại `url` ở trạng thái `used`: có `LinkCheck` trong tệp `.sdlc/stages/S1/link-checks/<commit>.yaml` của đúng commit nội dung lần nộp và `passed = true` (BR-S1-23) |
| CHK-S1-03 | Chặn | Mỗi dòng bảng BO có cột chỉ số đo không trống, và cột ngưỡng không trống |
| CHK-S1-04 | Chặn | Cột "BO liên quan" của mỗi BRQ có ít nhất một mã BO tồn tại; mỗi BO có ít nhất một BRQ liên kết tới |
| CHK-S1-05 | Chặn | Cột ưu tiên thuộc Bắt buộc, Nên có, Có thể có (tiếng Anh: Must, Should, Could); cột pha là số nguyên |
| CHK-S1-06 | Chặn | Không có `OpenItem` với `blocking = blocks_srs` và `decision` trống |
| CHK-S1-07 | Chặn | Mục phạm vi của BRD có hai mục con theo template, mỗi mục có ít nhất một dòng danh sách hoặc một dòng bảng |
| CHK-S1-08 | Gắn cờ | Mỗi `DataPoint` được tham chiếu có `age` không lớn hơn `maxDataAgeDays` |
| CHK-S1-09 | Gắn cờ | Tác tử review nhận từng nhận định `derived` kèm đoạn trích của các số liệu căn cứ, và nêu điểm gắn cờ khi nhận định không suy ra được từ đoạn trích |
| CHK-S1-10 | Thống kê | Số nguồn dùng và không dùng; số số liệu; số nhận định theo loại; số đoạn chưa phân loại; số điểm mở còn mở |

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): kiểm tra đường dẫn nguồn (CHK-S1) đọc `.sdlc/stages/S1/collected/link-check.yaml` là dữ liệu thu thập loại `link-check` của bộ máy cổng, do `sdlc collect 1` hoặc `checkSourceLinks` ghi bằng commit `gate.collect`; `checkSourceLinks` trả một dòng `LinkCheck` cho mỗi nguồn.


## 9. Tích hợp API-06

`checkSourceLinks` gọi `http.checkLink` của CMP-20 cho từng nguồn loại `url` ở trạng thái `used`, tối đa 4 lời gọi đồng thời, theo hợp đồng trong [integrations.yaml](api/integrations.yaml): thời gian chờ 15 giây, tối đa 2 lần gọi lại cách 5 giây, đạt khi mã phản hồi cuối từ 200 đến 299 sau tối đa 5 lần chuyển hướng. Yêu cầu thử phương thức GET và chỉ đọc tối đa 64 KB đầu của thân phản hồi. Kết quả ghi thành một tệp cho mỗi commit nội dung. Một nguồn không đạt không làm thao tác lỗi; nó làm CHK-S1-02 không đạt và người soạn chọn sửa đường dẫn hoặc đánh dấu "không dùng".
