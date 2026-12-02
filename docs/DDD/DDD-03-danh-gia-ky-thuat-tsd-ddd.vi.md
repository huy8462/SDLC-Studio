---
sdlc: 1
id: DDD-03
type: DDD
stage: 3
title: "DDD-03. Gói giai đoạn 3: đánh giá kỹ thuật, TSD và DDD"
language: vi
version: "0.1"
---
# DDD-03. Gói giai đoạn 3: đánh giá kỹ thuật, TSD và DDD

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-03 |
| Phiên bản | 0.1 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.1 |
| SRS nguồn | [SRS-03](../SRS/SRS-03-danh-gia-ky-thuat-tsd-ddd.vi.md), đã ký 28/11/2026 |
| Thành phần | CMP-23 (`packages/stages/s3`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |

## 1. Phạm vi

Thiết kế CMP-23, thực hiện 14 FR của nhóm S3, 12 kiểm tra CHK-S3 và 5 UC từ UC-13.1 đến UC-13.5. Giai đoạn 3 không có giao diện tích hợp riêng. Bộ TSD và DDD của chính SDLC Studio (tài liệu này) là sản phẩm mẫu của gói: cấu trúc tệp, chỉ thị và tệp máy đọc được ở đây là định dạng mà CMP-23 sẽ sinh và kiểm.

## 2. Đăng ký với lõi

### 2.1. Loại tài liệu

| Loại | Tệp | Template | Mã khai báo |
|---|---|---|---|
| TSD | `docs/TSD/tsd.<ngôn ngữ>.md` | `tsd@1`: mô tả chung, ràng buộc, hiện trạng, phương án, sơ đồ 3 mức, CMP, công nghệ, gán yêu cầu, triển khai, mối đe dọa, điểm mở | CMP |
| Sổ ADR | `docs/TSD/adr.<ngôn ngữ>.md` | `adr@1` | ADR |
| Bảng gán | `docs/TSD/gan-yeu-cau.<ngôn ngữ>.md` | `assignment@1` | (không; chỉ tham chiếu) |
| DDD tổng quan | `docs/DDD/ddd-tong-quan.<ngôn ngữ>.md` | `ddd-overview@1` | (không) |
| DDD chi tiết | `docs/DDD/ddd-<nn>-<tên>.<ngôn ngữ>.md` | `ddd-detail@1` | (không) |
| Đặc tả API | `docs/DDD/api/openapi.yaml`, `docs/DDD/api/integrations.yaml` | (lược đồ) | (không) |

Tệp dữ liệu trong `docs/TSD/_data/`: `constraints.yaml`, `options.yaml`, `open-items.yaml`. Tệp `docs/DDD/_data/entities.yaml` và `endpoints.yaml` là nguồn của bảng thực thể, bảng điểm cuối và `openapi.yaml` (ở bản 0.1 của chính SDLC Studio, hai tệp này là `tools/tsd-ddd/spec/*.txt`).

### 2.2. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|
| `options` | `skills/arch-options` | SRS (NFR, phạm vi), `constraints.yaml`; với hệ thống đang chạy: mã nguồn trong repo (chỉ đọc) | `options.yaml`; mục hiện trạng của TSD | Tài liệu | Có ít nhất một dòng ràng buộc hoặc người dùng xác nhận "không có ràng buộc" |
| `compose-tsd` | `skills/tsd` | SRS, `constraints.yaml`, `options.yaml` với phương án đã chọn | TSD, sổ ADR | Mục | Mỗi quyết định trong `options.yaml` có phương án được chọn |
| `compose-ddd` | `skills/ddd` | TSD, sổ ADR, SRS | DDD, `entities.yaml`, `endpoints.yaml`, `integrations.yaml` | CMP | TSD có danh sách CMP |
| `review` | `skills/review-s3` | TSD, DDD tại commit lần nộp; CHK-S3-10, CHK-S3-11 | `review.json` | (không commit) | Do bộ máy cổng gọi |

`compose-ddd` soạn lần lượt theo từng CMP, theo thứ tự mã, và commit sau mỗi CMP (FR-S3-14). Sau mỗi đơn vị, bộ điều phối chạy bộ sinh (mục 5.5) để dựng lại `openapi.yaml` và các bảng trong văn bản, và đưa kết quả vào cùng commit. Với hệ thống đang chạy (FR-S3-12), tác tử `options` được thêm thư mục mã nguồn vào danh sách chỉ đọc và phải viết mục "Kiến trúc hiện trạng"; nó không được ghi ngoài `docs/TSD`.

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-03 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    ArchOption }o--o{ NfrRating : ratings
    TechConstraint
    ApiDiff
    AssignmentStats
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Ràng buộc kỹ thuật (`TechConstraint`)

Nơi lưu: `docs/TSD/_data/constraints.yaml`. Thành phần quản lý: CMP-23.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `kind` | enum[must_use, must_not_use, available] | M | Mặc định must_use | Loại |
| `name` | string | M | 1..100 ký tự; không cùng lúc must_use và must_not_use (ERR-S3-02) | Tên công nghệ hoặc hạ tầng |
| `version` | string | O | Tối đa 50 ký tự | Phiên bản |
| `note` | string | O | Tối đa 500 ký tự | Ghi chú |

#### Phương án kiến trúc (`ArchOption`)

Nơi lưu: `docs/TSD/_data/options.yaml`. Thành phần quản lý: CMP-23.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `decisionKey` | string | M |  | Quyết định mà phương án thuộc về |
| `name` | string | M |  | Tên |
| `description` | text | M |  | Mô tả |
| `pros` | text | M |  | Ưu điểm |
| `cons` | text | M |  | Nhược điểm |
| `ratings` | list:NfrRating | M | Đủ mọi NFR của pha hiện tại mới chọn được (ERR-S3-04) | Mức đáp ứng từng NFR |
| `chosen` | boolean | M | Mỗi decisionKey tối đa 1 phương án chosen | Được chọn |
| `id` | string | O | Dạng <khóa quyết định>.<số thứ tự từ 1>; có ở `listArchOptions` | Mã phương án trong đường dẫn |
| `decisionTitle` | string | O | Có ở `listArchOptions` khi quyết định có tiêu đề | Tiêu đề của quyết định |

#### Mức đáp ứng NFR (`NfrRating`)

Nơi lưu: Trong ArchOption. Thành phần quản lý: CMP-23.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `nfr` | code | M |  | NFR |
| `level` | enum[meets, partial, fails] | M |  | Mức đáp ứng (BR-S3-23) |
| `reason` | string | M | 1..500 ký tự | Lý do |

#### Khác biệt API giữa SRS và DDD (`ApiDiff`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-23. Theo BR-S3-21.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `api` | code | M |  | Mã API của SRS |
| `operation` | string | O |  | Thao tác trong DDD |
| `subject` | enum[field, error, operation] | M |  | Đối tượng khác biệt |
| `name` | string | M |  | Tên trường hoặc mã lỗi |
| `attribute` | enum[missing_in_ddd, extra_in_ddd, type, required] | M |  | Thuộc tính khác |
| `srsValue` | string | O |  | Giá trị ở SRS |
| `dddValue` | string | O |  | Giá trị ở DDD |

#### Thống kê bảng gán (`AssignmentStats`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-23.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `unassignedRequirements` | list:code | M |  | FR, NFR chưa gán CMP trong pha hiện tại |
| `emptyComponents` | list:code | M |  | CMP chưa có yêu cầu và không phải hạ tầng có ADR |
<!-- GEN:ENTITIES:END -->

### 3.3. Dữ liệu nằm trong văn bản

| Đối tượng của SRS | Cách ghi |
|---|---|
| ADR | Dòng trong bảng `sdlc:table declares=ADR` (mã, tiêu đề, trạng thái, NFR liên quan, ADR thay thế) và một mục `sdlc:item code=ADR-nnn` với bảng 6 dòng: trạng thái, bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan |
| CMP | Bảng `sdlc:table declares=CMP`: mã, tên, trách nhiệm, loại, vị trí mã nguồn, ADR giải thích, pha |
| Công nghệ | Bảng sau `<!-- sdlc:table declares=TECH -->` với cột: tên, phiên bản, giấy phép, lý do chọn, ADR. `TECH` là loại không có mã; khóa là tên |
| Gán FR | Bảng trong tệp bảng gán: FR, pha, CMP chính, CMP cùng tham gia |
| Gán NFR | Bảng ở TSD: NFR, CMP, ADR, cách đáp ứng |
| Thực thể dữ liệu | `entities.yaml`; bảng trong DDD được sinh |
| Điểm cuối | `endpoints.yaml`, `integrations.yaml` |
| Sơ đồ | Khối `mermaid` sau chỉ thị `sdlc:diagram` |
| Mối đe dọa | Bảng sau `<!-- sdlc:table declares=THREAT -->`: số, tài sản, ranh giới tin cậy, mối đe dọa, biện pháp, NFR hoặc CMP của biện pháp |

## 4. Trạng thái

<!-- sdlc:diagram type=state ref=ADR -->
```mermaid
stateDiagram-v2
    [*] --> DeXuat: tác tử hoặc người soạn ghi ADR
    DeXuat --> DaChon: kiến trúc sư chọn phương án, hoặc cổng 3 được ký
    DaChon --> BiThayThe: một ADR mới thay ADR này
    BiThayThe --> [*]
```

Trạng thái ADR nằm trong văn bản (cột trạng thái của bảng ADR) vì nó là nội dung được ký. Chuyển hợp lệ theo BR-S3-22: Đề xuất sang Đã chọn; Đã chọn sang Bị thay thế. ADR không bị xóa: `commitUnit` loại đơn vị làm mất một mã ADR đã có.

## 5. Quy tắc và thuật toán

### 5.1. Ràng buộc kỹ thuật (FR-S3-01)

`saveConstraints` chuẩn hóa tên (bỏ khoảng trắng thừa, so sánh không phân biệt hoa thường) rồi kiểm: một tên không được vừa có dòng `must_use` vừa có dòng `must_not_use` (ERR-S3-02). Phiên bản là tùy chọn; ràng buộc có phiên bản được so theo tên, không so phiên bản.

### 5.2. Phương án và chọn phương án (FR-S3-02, BR-S3-23)

`options.yaml` nhóm phương án theo `decisionKey` (ví dụ `architecture-style`, `storage`). `chooseArchOption(optionId, reason)`:

1. Số phương án cùng `decisionKey` nhỏ hơn 2: ERR-S3-01. Lớn hơn 3 bị chặn ngay khi tác tử commit `options.yaml`.
2. Phương án được chọn phải có `ratings` cho mọi NFR có pha nhỏ hơn hoặc bằng pha hiện tại, mỗi dòng có `level` và `reason` từ 1 đến 500 ký tự: thiếu thì ERR-S3-04 kèm danh sách NFR còn trống.
3. Đặt `chosen = true` cho phương án này và `false` cho các phương án cùng `decisionKey`.
4. Thêm một ADR vào sổ ADR với trạng thái Đã chọn: bối cảnh lấy từ mô tả quyết định; quyết định là tên và mô tả phương án; phương án đã loại là các phương án còn lại kèm nhược điểm; NFR liên quan là các NFR có `level` khác `fails`. Mã ADR cấp qua `allocateCode`.
5. Một commit cho `options.yaml` và sổ ADR.

`supersedeAdr(adr, reason)`: ADR phải ở Đã chọn; tạo ADR mới ở Đề xuất với bối cảnh có lý do; khi ADR mới chuyển Đã chọn thì ADR cũ chuyển Bị thay thế và ghi mã ADR thay nó. Tài liệu Đã ký thì cần CR (ERR-DOC-03).

### 5.3. Bảng gán (FR-S3-06, BR-S3-24)

Bảng gán FR được sinh, không soạn tay: quy tắc gán mặc định theo nhóm FR và danh sách ghi đè theo từng FR nằm trong `docs/TSD/_data/assignment-rules.yaml`; tác tử `compose-tsd` viết tệp quy tắc, bộ sinh viết bảng. `getAssignment(phase)` trả từng dòng và `AssignmentStats`: `unassignedRequirements` là FR, NFR có pha nhỏ hơn hoặc bằng `phase` mà không có CMP; `emptyComponents` là CMP không có FR, NFR nào và không thuộc loại hạ tầng dùng chung có ADR.

### 5.4. Đối chiếu API (FR-S3-09, BR-S3-21)

`compareApiSpec` thực hiện thuật toán ở mục 6.5 của DDD tổng quan và trả từng khác biệt thành một `ApiDiff`. Kết quả không được lưu; CHK-S3-04 tính lại trên `Snapshot`. Từ một khác biệt, SCR-45 có nút mở biểu mẫu CR trên SRS với mã API đã điền (FR-S3-13).

### 5.5. Bộ sinh của DDD

`generate(snap) -> tệp`: đọc `entities.yaml` và `endpoints.yaml`; sinh `openapi.yaml`; sinh bảng thực thể, sơ đồ quan hệ và bảng điểm cuối vào giữa các dòng `GEN` của từng tệp DDD; sinh bảng gán. Bộ sinh là hàm thuần và đầu ra ổn định theo thứ tự khai báo. CHK-S3-03 kiểm thêm rằng chạy lại bộ sinh trên `Snapshot` cho đúng nội dung đang có trong repo, để phát hiện phần sinh bị sửa tay.

### 5.6. Mô hình dữ liệu và mối đe dọa trên web

`getDataModel` đọc `entities.yaml` và trả kèm `unused`: thực thể không được điểm cuối nào tham chiếu và không có CMP quản lý. `listThreats` đọc bảng `THREAT` của TSD.

### 5.7. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Lưu ràng buộc, sửa mức đáp ứng | Người soạn |
| Chọn phương án, thay ADR | Người ký giữ vai trò ký Kiến trúc sư của cổng 3 |

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 3** | | | | | | | | |
| `GET /projects/{projectId}/s3/constraints` | `listConstraints` | Ràng buộc kỹ thuật | SCR-39 | FR-S3-01 | CMP-23 |  | `TechConstraint[]` |  |
| `PUT /projects/{projectId}/s3/constraints` | `saveConstraints` | Lưu danh sách ràng buộc | SCR-39 | FR-S3-01 | CMP-23 | `{constraints:list:TechConstraint!}` | `{constraints:list:TechConstraint!}` | ERR-S3-02 |
| `GET /projects/{projectId}/s3/options` | `listArchOptions` | Phương án kiến trúc và bảng so sánh theo NFR | SCR-40 | FR-S3-02 | CMP-23 |  | `ArchOption[]` |  |
| `PUT /projects/{projectId}/s3/options/{optionId}/ratings` | `saveOptionRatings` | Sửa mức đáp ứng NFR của một phương án | SCR-40 | FR-S3-02 | CMP-23 | `{ratings:list:NfrRating!}` | `ArchOption` |  |
| `POST /projects/{projectId}/s3/options/{optionId}/choose` | `chooseArchOption` | Chọn phương án, tạo ADR ở trạng thái Đã chọn | SCR-40, SCR-41 | FR-S3-02, FR-S3-03 | CMP-23 | `{reason:text!}` | `{adr:code!}` | ERR-S3-01, ERR-S3-04 |
| `POST /projects/{projectId}/s3/adrs/{adr}/supersede` | `supersedeAdr` | Thay một ADR Đã chọn bằng ADR mới | SCR-41 | FR-S3-03 | CMP-23 | `{reason:text!}` | `{adr:code!}` | ERR-DOC-03 |
| `GET /projects/{projectId}/s3/assignment` | `getAssignment` | Bảng gán FR, NFR vào CMP và thống kê | SCR-43 | FR-S3-06 | CMP-23 | `{phase:integer}` | `{rows:list:object!, stats:AssignmentStats!}` |  |
| `PUT /projects/{projectId}/s3/assignment/{fr}` | `saveFrAssignment` | Sửa gán một FR vào CMP (ghi đè trong quy tắc gán, sinh lại bảng gán của TSD; DEF-P4-043) | SCR-43 | FR-S3-06 | CMP-23 | `{cmps:list:string!}` | `{rows:list:object!, stats:AssignmentStats!}` | ERR-DOC-03 |
| `GET /projects/{projectId}/s3/data-model` | `getDataModel` | Thực thể, thuộc tính và sơ đồ quan hệ đọc từ DDD | SCR-44 | FR-S3-07 | CMP-23 |  | `{entities:list:object!, unused:list:string!}` |  |
| `POST /projects/{projectId}/s3/api-diff` | `compareApiSpec` | Đối chiếu đặc tả API chi tiết với SRS | SCR-45 | FR-S3-08, FR-S3-09 | CMP-23 |  | `ApiDiff[]` | ERR-S3-03 |
| `GET /projects/{projectId}/s3/integrations` | `listIntegrationApis` | Hợp đồng tích hợp theo mã API của SRS và thao tác của từng hợp đồng (DEF-P4-044) | SCR-45 | FR-S3-08 | CMP-23 |  | `{contracts:list:object!}` | ERR-S3-03 |
| `GET /projects/{projectId}/s3/threats` | `listThreats` | Mô hình mối đe dọa đọc từ TSD | SCR-46 | FR-S3-11 | CMP-23 |  | `{threats:list:object!}` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-13.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Nhập ràng buộc trên SCR-39
    Web->>API: saveConstraints
    API->>CMP23: chuẩn hóa tên, kiểm trùng hai loại
    alt một tên vừa bắt buộc dùng vừa không được dùng
        CMP23-->>API: ERR-S3-02
    else
        CMP23->>CMP02: commit constraints.yaml
        CMP23-->>API: danh sách ràng buộc
    end
```

<!-- sdlc:diagram type=sequence ref=UC-13.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    actor KT as Kiến trúc sư
    ND->>Web: Bấm nêu phương án trên SCR-06
    Web->>API: startRun(stage 3, options)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP02: commit options.yaml (2 đến 3 phương án mỗi quyết định)
    KT->>Web: Xem bảng so sánh trên SCR-40, sửa mức đáp ứng
    Web->>API: saveOptionRatings
    KT->>Web: Chọn một phương án, nhập lý do
    Web->>API: chooseArchOption
    API->>CMP23: chooseArchOption
    alt dưới 2 phương án hoặc còn ô trống
        CMP23-->>API: ERR-S3-01 hoặc ERR-S3-04
    else
        CMP23->>CMP01: allocateCode(ADR)
        CMP23->>CMP02: commit options.yaml và ADR Đã chọn
        CMP23-->>API: mã ADR
    end
```

<!-- sdlc:diagram type=sequence ref=UC-13.3 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm soạn TSD trên SCR-06
    Web->>API: startRun(stage 3, compose-tsd)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    loop từng mục của TSD
        CMP06->>CMP06: kiểm cấu trúc, mã CMP và ADR trong dải
        CMP06->>CMP23: generate bảng gán từ quy tắc gán
        CMP06->>CMP02: commit mục
    end
    ND->>Web: Mở SCR-42, SCR-43
    Web->>API: getAssignment(phase)
    API->>CMP23: bảng gán và thống kê
    CMP23->>CMP03: FR, NFR theo pha; CMP
    CMP23-->>API: dòng gán, yêu cầu chưa gán, CMP rỗng
```

<!-- sdlc:diagram type=sequence ref=UC-13.4 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm soạn DDD trên SCR-06
    Web->>API: startRun(stage 3, compose-ddd)
    API->>CMP06: startRun
    loop từng CMP theo thứ tự mã
        CMP06->>CMP07: runSession tiếp tục
        CMP06->>CMP23: generate openapi.yaml và các bảng
        CMP06->>CMP06: kiểm lược đồ entities, endpoints, integrations
        CMP06->>CMP02: commit CMP
    end
    ND->>Web: Mở SCR-45
    Web->>API: compareApiSpec
    API->>CMP23: đối chiếu với bảng API của SRS
    alt tệp đặc tả không đọc được
        CMP23-->>API: ERR-S3-03
    else
        CMP23-->>API: ApiDiff[]
    end
```

<!-- sdlc:diagram type=sequence ref=UC-13.5 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Từ một khác biệt trên SCR-45 hoặc một FR trên SCR-43, bấm tạo CR trên SRS
    Web->>API: previewImpact(mã API hoặc FR)
    API->>CMP10: previewImpact
    CMP10-->>API: danh sách tác động
    ND->>Web: Xác nhận biểu mẫu SCR-16
    Web->>API: createCr
    API->>CMP10: createCr
    CMP10->>CMP02: commit CR
    Note over CMP04: Khi người ký của SRS duyệt CR, cổng 2 Mở lại và cổng 3 không nộp được cho tới khi cổng 2 ký lại (ERR-GAT-06)
```

## 8. Thực hiện các kiểm tra CHK-S3

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S3-01 | Chặn | Mỗi FR, NFR còn hiệu lực có pha nhỏ hơn hoặc bằng `currentPhase`: có ít nhất một dòng gán tới một CMP tồn tại |
| CHK-S3-02 | Chặn | Mỗi CMP: có ít nhất một FR hoặc NFR gán tới; hoặc cột loại là "Hạ tầng dùng chung" và cột ADR có một mã ADR tồn tại |
| CHK-S3-03 | Chặn | Bộ quy tắc ở mục 6.4 của DDD tổng quan; và đầu ra của bộ sinh bằng nội dung trong repo |
| CHK-S3-04 | Chặn | `compareApiSpec` trả danh sách rỗng, xét API của SRS có FR liên quan thuộc pha hiện tại |
| CHK-S3-05 | Chặn | Mỗi dòng bảng `TECH`: cột phiên bản và giấy phép không trống; cột ADR có mã ADR tồn tại |
| CHK-S3-06 | Chặn | Mỗi NFR: có ADR ghi NFR đó ở dòng "NFR liên quan" và ADR không ở Bị thay thế; hoặc dòng gán NFR có cột cách đáp ứng không trống |
| CHK-S3-07 | Chặn | Không có tên ở bảng `TECH` trùng (sau chuẩn hóa) với một dòng `must_not_use` |
| CHK-S3-08 | Chặn | Mỗi UC của SRS thuộc pha hiện tại có đúng một chỉ thị `sdlc:diagram type=sequence ref=<mã UC>` trong DDD; mỗi đối tượng có trạng thái (danh sách ở `docs/DDD/_data/stateful-objects.yaml`, do tác tử lập từ các sơ đồ trạng thái và bảng trạng thái của SRS và người soạn duyệt) có một chỉ thị `type=state ref=<tên>` |
| CHK-S3-09 | Chặn | Mỗi thực thể trong `entities.yaml` có CMP quản lý tồn tại, hoặc được một điểm cuối tham chiếu |
| CHK-S3-10 | Gắn cờ | Mỗi dòng bảng `THREAT` có cột biện pháp không trống |
| CHK-S3-11 | Gắn cờ | Tác tử review nhận từng NFR kèm ADR và cách đáp ứng, nêu điểm gắn cờ khi phương án không cho thấy đạt được ngưỡng |
| CHK-S3-12 | Thống kê | Số ADR theo trạng thái, số CMP, số công nghệ, số thực thể, số điểm cuối, số sơ đồ theo loại |

Tầng mà cổng 3 chịu trách nhiệm trong CHK-COR-04: ADR liên kết lên NFR hoặc FR; CMP liên kết lên FR hoặc NFR (qua bảng gán).
