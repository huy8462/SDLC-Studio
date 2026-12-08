---
sdlc: 1
id: DDD-04
type: DDD
stage: 3
title: "DDD-04. Gói giai đoạn 4: thiết kế UI/UX và prototype"
language: vi
version: "0.3"
---
# DDD-04. Gói giai đoạn 4: thiết kế UI/UX và prototype

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-04 |
| Phiên bản | 0.3 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026; bản 0.2 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.3 ghi nhận chủ sản phẩm chốt ngày 29/11/2026 Open item 33 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.1 |
| SRS nguồn | [SRS-04](../SRS/SRS-04-thiet-ke-ui-ux-va-prototype.vi.md), bản 0.2 |
| Thành phần | CMP-24 (`packages/stages/s4`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 2.1, 2.2, 3 (Ảnh chụp), 5.3, 8 (CHK-S4-08, CHK-S4-09, CHK-S4-10) | Cho phép prototype nạp thêm hai tệp cục bộ `proto.js` và `strings.en.js` để đổi ngôn ngữ ngay trên trang; ảnh chụp là bằng chứng sinh lại được, repo chỉ lưu `index.yaml` và ảnh trạng thái mặc định; CHK-S4-10 so khớp sau khi bỏ phần đuôi ", kèm …" | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Mục 5.3 | Bỏ ghi chú chờ xác nhận ở mức nghiêm trọng của vi phạm khả năng truy cập | Chủ sản phẩm chốt Open item 33, 34, 35 ngày 29/11/2026 | 0.3 |

## 1. Phạm vi

Thiết kế CMP-24, thực hiện 13 FR của nhóm S4, 11 kiểm tra CHK-S4, 5 UC từ UC-14.1 đến UC-14.5 và phần dùng API-07 của giai đoạn 4.

## 2. Đăng ký với lõi

### 2.1. Tệp của giai đoạn

Giai đoạn 4 không có tài liệu văn bản dài; nội dung được ký của cổng 4 là các tệp trong `docs/UIUX/`:

| Tệp | Nội dung |
|---|---|
| `tokens.json` | Bộ quy chuẩn giao diện theo định dạng Design Tokens (nhóm `color`, `typography`, `spacing`) và danh sách thành phần dùng lại |
| `flows.yaml` | Một luồng màn hình cho mỗi UC |
| `screens.yaml` | Danh sách thiết kế theo cặp (SCR, trạng thái) |
| `prototype/index.html` | Trang mục lục của prototype |
| `prototype/<SCR>/<trạng thái>.html` | Một tệp cho mỗi cặp (SCR, trạng thái) |
| `prototype/assets/tokens.css` | Biến CSS sinh từ `tokens.json`; không sửa tay |
| `prototype/assets/proto.css` | Kiểu trình bày dùng chung của prototype; chỉ dùng biến của `tokens.css` |
| `prototype/assets/proto.js` | Mã cục bộ dùng chung: đổi ngôn ngữ hiển thị ngay trên trang; không gọi máy chủ |
| `prototype/assets/strings.en.js` | Chuỗi tiếng Anh của prototype, sinh từ `strings.json`; không sửa tay |
| `uiux.<ngôn ngữ>.md` | Tài liệu thuyết minh ngắn: nguyên tắc thiết kế, danh sách SCR, biên bản nhận xét; template `uiux@1` |

Prototype nằm riêng trong `docs/UIUX/prototype` và không được giai đoạn 5 chép làm mã nguồn (FR-S4-13); gói ngữ cảnh của TSK có giao diện chỉ trỏ tới `tokens.json` và ảnh chụp.

### 2.2. Quy ước của một tệp màn hình

Mỗi tệp `prototype/<SCR>/<trạng thái>.html` là HTML tĩnh tự đủ, chỉ nạp bốn tệp cục bộ `../assets/tokens.css`, `../assets/proto.css`, `../assets/proto.js` và `../assets/strings.en.js`, không nạp tài nguyên từ mạng và không có mã gọi máy chủ. Hai tệp `.js` chỉ để đổi ngôn ngữ hiển thị ngay trên trang: không dùng `fetch`, `XMLHttpRequest`, `WebSocket` và không đọc ghi dữ liệu ngoài trang; khi tắt JavaScript trang vẫn hiện đủ nội dung tiếng Việt. Khung `sandbox` phục vụ prototype (mục 7 của DDD tổng quan) dùng `allow-scripts` và không có `allow-same-origin`. Quy ước bắt buộc:

- Phần tử gốc `<main data-scr="SCR-nn" data-state="<trạng thái>">` (FR-S4-06).
- Mỗi trường của bảng trường trong SRS là một phần tử có `data-field="<tên trường của SRS>"` (FR-S4-04).
- Mỗi phần tử chuyển màn hình là thẻ `<a data-action="<tên thao tác>" href="../<SCR đích>/<trạng thái>.html">`; tên thao tác trùng `FlowEdge.action`.
- Màu, cỡ chữ, khoảng cách chỉ dùng biến `var(--...)` của `tokens.css`; không có giá trị viết trực tiếp.
- Thông báo lỗi ở trạng thái `error` nằm trong phần tử `data-err="<mã ERR>"`.

Trình xem prototype của SDLC Studio (SCR-50) nhúng tệp trong một `iframe` có thuộc tính `sandbox` và hiện mã SCR, trạng thái, kích thước đang xem ở thanh trên (FR-S4-05, FR-S4-06).

### 2.3. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|
| `tokens` | `skills/design-tokens` | SRS (NFR giao diện), gói miền | `tokens.json`, `tokens.css` | Tài liệu | Cổng 2 Đã ký |
| `compose` | `skills/screen-design` | SRS (UC, SCR, bảng trường, ERR), `tokens.json` | `flows.yaml`, `screens.yaml`, `prototype/`, `uiux.md` | SCR (mọi trạng thái của một SCR) | Bộ quy chuẩn đã duyệt (ERR-S4-01) |
| `revise` | `skills/screen-revise` | Tệp của một SCR, chỉ dẫn, nhận xét liên quan | Chỉ `prototype/<SCR>/` và dòng của SCR đó trong `screens.yaml` | Tài liệu | Như `compose` |
| `review` | `skills/review-s4` | Ảnh chụp tại commit lần nộp, bảng ERR của SRS; CHK-S4-09, CHK-S4-10 | `review.json` | (không commit) | Do bộ máy cổng gọi |

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-04 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    TokensApproval }o--|| User : approvedBy
    ScreenFlow }o--o{ FlowEdge : edges
    DesignComment }o--|| User : author
    DesignTokens
    ScreenDesign
    Screenshot
    ScreenDesignView
    ScreenshotView
    A11yViolation
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Bộ quy chuẩn giao diện (`DesignTokens`)

Nơi lưu: `docs/UIUX/tokens.json`, định dạng Design Tokens của W3C. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `colors` | object | M | Tên duy nhất | Màu: tên và giá trị |
| `typography` | object | M | Tên duy nhất | Kiểu chữ: phông, cỡ, độ đậm |
| `spacing` | object | M | Tên duy nhất | Khoảng cách |
| `components` | list:string | M |  | Thành phần dùng lại |

#### Duyệt bộ quy chuẩn (`TokensApproval`)

Nơi lưu: `.sdlc/stages/S4/tokens-approval.yaml`. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `approvedBy` | ref:User | M | Giữ vai trò ký Trưởng thiết kế | Người duyệt |
| `approvedAt` | datetime | M |  | Thời điểm |
| `tokensHash` | hash | M | Khác mã băm hiện tại của `tokens.json` thì về chờ duyệt | Dấu nội dung đã duyệt |

#### Luồng màn hình (`ScreenFlow`)

Nơi lưu: `docs/UIUX/flows.yaml`. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `uc` | code | M | UC tồn tại | Mã UC |
| `name` | string | O |  | Tên UC |
| `nodes` | list:code | M | Mỗi nút là một SCR tồn tại | Các nút |
| `edges` | list:FlowEdge | M |  | Các cạnh |

#### Cạnh của luồng màn hình (`FlowEdge`)

Nơi lưu: Trong ScreenFlow. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `from` | code | M | Thuộc nodes | Nút đi |
| `to` | code | M | Thuộc nodes | Nút đến |
| `action` | string | M |  | Thao tác chuyển màn hình |

#### Thiết kế màn hình (`ScreenDesign`)

Nơi lưu: `docs/UIUX/screens.yaml`; tệp HTML ở `docs/UIUX/prototype/`. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `scr` | code | M |  | Mã SCR |
| `state` | string | M | default, loading, empty, error hoặc role:<quyền>; mỗi cặp (scr, state) tối đa 1 | Trạng thái |
| `file` | path | M | Tệp HTML có thuộc tính `data-scr` bằng mã SCR | Tệp thiết kế trong prototype |
| `fields` | list:string | M |  | Tập trường hiển thị |
| `noDataLoad` | boolean | M | Mặc định false | Đánh dấu "không tải dữ liệu" |
| `noDataLoadReason` | string | O | Bắt buộc khi noDataLoad là true | Lý do |

#### Ảnh chụp (`Screenshot`)

Nơi lưu: `.sdlc/stages/S4/screenshots/index.yaml`; tệp ảnh cùng thư mục. Thành phần quản lý: CMP-24. Giai đoạn 8 dùng cùng lược đồ ở `.sdlc/stages/S8/screenshots/`.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `scr` | code | M |  | Mã SCR |
| `state` | string | O | Giai đoạn 4 | Trạng thái |
| `viewport` | string | M |  | Kích thước |
| `commit` | commit | O | Giai đoạn 4: commit của prototype | Mã commit |
| `build` | string | O | Giai đoạn 8 | Mã bản build |
| `uiLanguage` | enum[vi, en] | O | Giai đoạn 8 | Ngôn ngữ giao diện |
| `ug` | code | O | Giai đoạn 8 | Mục UG |
| `step` | integer | O | Giai đoạn 8 | Bước của mục UG |
| `file` | path | M | PNG | Tệp ảnh |
| `highlight` | object | O | x, y, width, height tính bằng điểm ảnh | Vùng đánh dấu |
| `takenAt` | datetime | M |  | Thời điểm chụp |
| `environment` | string | O |  | Môi trường |
| `rel` | string | O | Giai đoạn 8 (CR số 16) | REL được chụp cho |
| `original` | path | O | Giai đoạn 8, ảnh chưa đánh dấu ở `.sdlc/stages/S8/screenshots/` (CR số 16) | Ảnh gốc |

#### Dòng thiết kế màn hình (`ScreenDesignView`)

Nơi lưu: Không lưu; tính khi đọc từ `screens.yaml`, prototype và SRS. Thành phần quản lý: CMP-24. Một dòng của `listScreenDesigns`, gồm `ScreenDesign` và phần tính được ở mức SCR (CR số 14 điểm 11).

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `scr` | code | M |  | Mã SCR |
| `state` | string | M |  | Trạng thái |
| `file` | path | M |  | Tệp thiết kế trong prototype |
| `fields` | list:string | M |  | Tập trường hiển thị |
| `noDataLoad` | boolean | M |  | Đánh dấu "không tải dữ liệu" |
| `noDataLoadReason` | string | O |  | Lý do |
| `designed` | boolean | M |  | Dòng có trong `screens.yaml` |
| `fileExists` | boolean | M |  | Tệp thiết kế có trong prototype |
| `name` | string | O | SCR ngoài SRS thì vắng | Tên màn hình theo SRS |
| `frCodes` | list:code | O |  | FR của màn hình theo SRS |
| `srsDocId` | string | O |  | Tài liệu SRS đặc tả màn hình |
| `phase` | integer | O |  | Pha của màn hình theo SRS |
| `designStatus` | enum[not_designed, missing_states, complete, field_mismatch] | M |  | Trạng thái thiết kế của SCR |
| `requiredStates` | list:string | M | BR-S4-21; SCR ngoài SRS thì rỗng | Trạng thái bắt buộc |
| `missingStates` | list:string | M |  | Trạng thái bắt buộc còn thiếu |
| `missingFields` | list:string | M | BR-S4-03, của trạng thái default | Trường của SRS chưa có trong thiết kế |
| `extraFields` | list:string | M |  | Trường có trong thiết kế mà SRS không có |

#### Dòng thư viện ảnh chụp (`ScreenshotView`)

Nơi lưu: Không lưu; tính khi đọc từ chỉ mục ảnh và thư mục đệm. Thành phần quản lý: CMP-24. Một dòng của `listScreenshots`, gồm `Screenshot` của giai đoạn 4 và nguồn, tính hiện tại, địa chỉ tệp (CR số 14 điểm 11).

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `scr` | code | M |  | Mã SCR |
| `state` | string | O |  | Trạng thái |
| `viewport` | string | M |  | Kích thước |
| `commit` | commit | O |  | Mã commit của prototype |
| `file` | path | M |  | Tệp ảnh |
| `takenAt` | datetime | M |  | Thời điểm chụp |
| `source` | enum[repo, cache] | M |  | Ảnh trong repo (trạng thái default) hay trong thư mục đệm |
| `current` | boolean | M | BR-S4-22 | Ảnh còn hiện tại |
| `url` | string | O | Đường dẫn tương đối dưới /api/v1; vắng khi chỉ mục không có tệp | Địa chỉ tệp ảnh |

#### Vi phạm khả năng truy cập (`A11yViolation`)

Nơi lưu: `.sdlc/stages/S4/a11y/<mã commit ngắn>.yaml`. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `scr` | code | M |  | Mã SCR |
| `state` | string | M |  | Trạng thái |
| `rule` | string | M | Mã quy tắc của axe-core | Quy tắc |
| `impact` | enum[minor, moderate, serious, critical] | M | serious và critical là "nghiêm trọng" (BR-S4-24) | Mức |
| `element` | string | M |  | Phần tử |
| `commit` | commit | M |  | Mã commit |

#### Nhận xét (`DesignComment`)

Nơi lưu: `.sdlc/stages/S4/comments.yaml`. Thành phần quản lý: CMP-24.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | integer | M |  | Số thứ tự |
| `scr` | code | M |  | Mã SCR |
| `content` | text | M | 5..2.000 ký tự (ERR-S4-02) | Nội dung |
| `author` | ref:User | M |  | Người ghi |
| `at` | datetime | M |  | Thời điểm |
| `status` | enum[new, fixed, to_cr, wont_fix] | M |  | Trạng thái |
| `crCode` | string | O | Bắt buộc khi to_cr | Mã CR |
| `wontFixReason` | string | O | Bắt buộc khi wont_fix (ERR-S4-03) | Lý do không sửa |
<!-- GEN:ENTITIES:END -->

`Screenshot` dùng chung cho giai đoạn 4 và giai đoạn 8; các thuộc tính `build`, `uiLanguage`, `ug`, `step`, `highlight`, `environment` chỉ có ở giai đoạn 8. "Cấu hình kích thước" của SRS-04 là `Viewport` trong `ProjectParams` (DDD-00).

## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Bộ quy chuẩn giao diện -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: tác tử soạn tokens.json
    ChuaDuyet --> ChuaDuyet: người soạn sửa
    ChuaDuyet --> DaDuyet: trưởng thiết kế duyệt
    DaDuyet --> ChuaDuyet: tokens.json bị sửa sau khi duyệt
```

<!-- sdlc:diagram type=state ref=Thiết kế màn hình -->
```mermaid
stateDiagram-v2
    [*] --> ChuaThietKe: SCR có trong SRS
    ChuaThietKe --> ThieuTrangThai: có ít nhất một tệp trạng thái
    ThieuTrangThai --> DuTrangThai: đủ tập trạng thái của BR-S4-21
    DuTrangThai --> LechTruong: tập trường khác bảng trường của SRS
    LechTruong --> DuTrangThai: sửa thiết kế, hoặc CR trên SRS được ký lại
    DuTrangThai --> ThieuTrangThai: SRS thêm mức phân quyền cho SCR
```

<!-- sdlc:diagram type=state ref=Nhận xét -->
```mermaid
stateDiagram-v2
    [*] --> Moi: người dùng ghi nhận xét
    Moi --> DaSua: người soạn xác nhận đã sửa
    Moi --> ThanhCR: nhận xét đòi đổi SRS, đã tạo CR
    Moi --> KhongSua: có lý do từ 5 đến 1.000 ký tự
```

Bộ quy chuẩn Đã duyệt khi `TokensApproval.tokensHash` bằng mã băm của `tokens.json` hiện tại. Trạng thái thiết kế của một SCR là giá trị tính từ `screens.yaml`, các tệp trong `prototype/` và SRS.

## 5. Quy tắc và thuật toán

### 5.1. Trạng thái bắt buộc của một SCR (BR-S4-21)

`requiredStates(scr)`: 4 trạng thái chung `default`, `loading`, `empty`, `error`, cộng một trạng thái `role-<tên quyền>` cho mỗi mức phân quyền ghi ở cột "Quyền" của SCR trong SRS (tách theo dấu chấm phẩy). SCR được đánh dấu `noDataLoad` kèm lý do trong `screens.yaml` thì bỏ `loading` và `empty`. Chỉ xét SCR có pha nhỏ hơn hoặc bằng pha hiện tại.

### 5.2. So tập trường (FR-S4-04, BR-S4-03)

`fieldDiff(scr)`: tập A là cột "Trường" của bảng trường của SCR trong SRS; tập B là các giá trị `data-field` trong tệp trạng thái `default`. So theo tên sau khi chuẩn hóa (bỏ khoảng trắng đầu cuối, không phân biệt hoa thường). Trả `missing = A \ B` và `extra = B \ A`. SCR không có bảng trường trong SRS thì A rỗng và mọi `data-field` là thừa.

### 5.3. Chụp ảnh và kiểm tra khả năng truy cập (FR-S4-07, FR-S4-08)

`captureScreens(screens?)`: máy chủ phục vụ `prototype/` tại commit nội dung hiện tại ở `http://127.0.0.1:<cổng>/prototype/<projectId>/`. Với mỗi cặp (SCR, trạng thái) và mỗi `Viewport`: gọi `browser.run` của CMP-19 với `job = screenshot`, rồi `job = a11y` một lần cho mỗi cặp ở kích thước đầu tiên. Ảnh lưu tại `.sdlc/stages/S4/screenshots/<SCR>/<trạng thái>@<tên kích thước>.png`; `index.yaml` ghi `commit` là commit gần nhất chạm tới thư mục `prototype/<SCR>/` hoặc `tokens.json`. Trang không mở được trong 30 giây: ERR-S4-04 cho cặp đó, các cặp khác vẫn chạy. Kết quả khả năng truy cập ghi vào `.sdlc/stages/S4/a11y/<commit>.yaml`.

Ảnh là bằng chứng sinh lại được (BR-S4-22). `captureScreens` ghi vào repo, trong cùng một commit, `index.yaml` và tệp ảnh của trạng thái `default` ở mọi `Viewport`. Ảnh của các trạng thái khác ghi vào thư mục đệm ngoài repo `<thư mục dữ liệu của bản cài đặt>/cache/<projectId>/s4/screenshots/<commit>/<SCR>/<trạng thái>@<tên kích thước>.png`; `listScreenshots` và tác tử review đọc từ đó, và khi thư mục đệm chưa có ảnh của commit nội dung hiện tại thì CMP-24 chụp lại trước khi trả kết quả. Xóa thư mục đệm không làm đổi kết quả của cổng.

Số ảnh cần có trong repo của một SCR theo BR-S4-22: số `Viewport`. Một ảnh được tính khi có dòng trong `index.yaml` với `state = default`, tệp ảnh tồn tại và `Screenshot.commit` bằng commit gần nhất chạm tới tệp của màn hình đó. Ví dụ của SRS: 6 trạng thái × 2 kích thước thì repo cần 2 ảnh, đủ bộ 12 ảnh được chụp lại khi cần.

Mức nghiêm trọng theo BR-S4-24: `impact` của axe-core là `critical` hoặc `serious` (chủ sản phẩm chốt ngày 29/11/2026, Open item 33 đã đóng).

### 5.4. Kiểm luồng bấm được (CHK-S4-04)

Với mỗi `ScreenFlow`: tìm đường đi từ nút đầu tới nút cuối theo thứ tự cạnh; lập danh sách bước `open` trang của nút đầu ở trạng thái `default`, rồi với mỗi cạnh `click` vào `a[data-action="<action>"]` và `wait` phần tử `main[data-scr="<SCR đích>"]`. Chạy qua `browser.run` với `job = script`, mỗi bước chờ tối đa 10 giây. Kết quả ghi vào `.sdlc/stages/S4/flows/<commit>.yaml`. Đây là dữ liệu ngoài của CHK (mục 6.2 của DDD tổng quan).

### 5.5. Giá trị ngoài bộ quy chuẩn (CHK-S4-05)

Phân tích từng tệp HTML của prototype và CSS nội tuyến (thư viện `postcss`): mọi khai báo của thuộc tính màu (`color`, `background*`, `border*`, `fill`, `stroke`, `box-shadow`), cỡ chữ (`font-size`, `font`, `line-height`) và khoảng cách (`margin*`, `padding*`, `gap`) phải có giá trị là `var(--<tên>)` với tên có trong `tokens.json`, hoặc một trong `0`, `auto`, `inherit`, `transparent`, `currentColor`. Giá trị khác là vi phạm kèm tệp, dòng và giá trị.

### 5.6. Nhận xét (FR-S4-09)

`addDesignComment`: nội dung dưới 5 ký tự sau khi bỏ khoảng trắng: ERR-S4-02. `resolveDesignComment`: `wont_fix` đòi `wontFixReason` 5 đến 1.000 ký tự (ERR-S4-03, BR-S4-23); `to_cr` đòi `crCode` của một CR tồn tại. Nhận xét nằm ở `.sdlc/stages/S4/comments.yaml`; biên bản nhận xét trong `uiux.md` được sinh từ tệp này khi nộp vào cổng.

### 5.7. Sửa một màn hình (FR-S4-10)

`reviseScreen(scr, instruction)` gọi `startRun` với tác tử `revise` và phạm vi ghi là `docs/UIUX/prototype/<scr>/` cùng `screens.yaml`. `commitUnit` kiểm thêm: `tokens.json` và `tokens.css` không đổi; trong `screens.yaml` chỉ các dòng có `scr` bằng SCR được chọn khác trước. Vi phạm: loại đơn vị với ERR-S4-05.

### 5.8. Nhập thiết kế từ công cụ ngoài (FR-S4-11, Pha 4)

`importDesign` nhận tệp nén gồm các tệp HTML theo quy ước ở mục 2.2 và `screens.yaml`; kiểm quy ước; ghi vào `prototype/` bằng một commit. Định dạng trao đổi với từng công cụ thiết kế cụ thể được đặc tả bằng CR khi tới Pha 4.

### 5.9. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Duyệt bộ quy chuẩn | Người ký giữ vai trò ký Trưởng thiết kế của cổng 4 |
| Chụp ảnh, sửa màn hình, xử lý nhận xét | Người soạn |
| Ghi nhận xét | Mọi quyền |

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 4** | | | | | | | | |
| `GET /projects/{projectId}/s4/tokens` | `getDesignTokens` | Bộ quy chuẩn giao diện và trạng thái duyệt | SCR-47 | FR-S4-01 | CMP-24 |  | `{tokens:DesignTokens!, approval:TokensApproval}` |  |
| `POST /projects/{projectId}/s4/tokens/approve` | `approveDesignTokens` | Duyệt bộ quy chuẩn giao diện | SCR-47 | FR-S4-12 | CMP-24 |  | `TokensApproval` | ERR-PRJ-05 |
| `GET /projects/{projectId}/s4/flows` | `listScreenFlows` | Luồng màn hình theo UC | SCR-48 | FR-S4-02 | CMP-24 |  | `ScreenFlow[]` |  |
| `GET /projects/{projectId}/s4/screens` | `listScreenDesigns` | SCR, trạng thái thiết kế và khác biệt trường so với SRS | SCR-49 | FR-S4-03, FR-S4-04, FR-S4-06 | CMP-24 |  | `ScreenDesignView[]` |  |
| `POST /projects/{projectId}/s4/screens/{scr}/revise` | `reviseScreen` | Yêu cầu tác tử sửa một màn hình | SCR-50 | FR-S4-10 | CMP-24 | `{instruction:text!}` | `AgentRun` | ERR-S4-01, ERR-S4-05, ERR-AIC-01, ERR-AIC-06 |
| `POST /projects/{projectId}/s4/capture` | `captureScreens` | Chụp ảnh và kiểm tra khả năng truy cập cho mọi SCR | SCR-51, SCR-52 | FR-S4-07, FR-S4-08 | CMP-24 | `{screens:list:string}` | `{screenshots:list:Screenshot!, violations:list:A11yViolation!}` | ERR-S4-04, ERR-AIC-06 |
| `GET /projects/{projectId}/s4/screenshots` | `listScreenshots` | Thư viện ảnh chụp | SCR-51 | FR-S4-07 | CMP-24 | `{scr:string, capture:boolean}` | `ScreenshotView[]` |  |
| `GET /projects/{projectId}/s4/a11y` | `listA11yViolations` | Kết quả kiểm tra khả năng truy cập gần nhất | SCR-52 | FR-S4-08 | CMP-24 |  | `A11yViolation[]` |  |
| `GET /projects/{projectId}/s4/comments` | `listDesignComments` | Nhận xét trên prototype | SCR-50 | FR-S4-09 | CMP-24 | `{scr:string, status:string}` | `DesignComment[]` |  |
| `POST /projects/{projectId}/s4/comments` | `addDesignComment` | Ghi một nhận xét trên một màn hình | SCR-50 | FR-S4-09 | CMP-24 | `{scr:code!, content:text!}` | `DesignComment` | ERR-S4-02 |
| `PUT /projects/{projectId}/s4/comments/{commentId}` | `resolveDesignComment` | Chọn cách xử lý cho một nhận xét | SCR-50 | FR-S4-09 | CMP-24 | `{status:enum[fixed, to_cr, wont_fix]!, crCode:string, wontFixReason:string}` | `DesignComment` | ERR-S4-03 |
| `POST /projects/{projectId}/s4/import` | `importDesign` | Nhập thiết kế từ công cụ ngoài (Pha 4) | SCR-49 | FR-S4-11 | CMP-24 | `file` | `ScreenDesign[]` | ERR-PUB-02 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-14.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    actor TK as Trưởng thiết kế
    ND->>Web: Bấm soạn bộ quy chuẩn trên SCR-06
    Web->>API: startRun(stage 4, tokens)
    API->>CMP06: startRun
    CMP06->>CMP02: commit tokens.json và tokens.css
    TK->>Web: Xem trên SCR-47
    Web->>API: getDesignTokens
    TK->>Web: Bấm duyệt
    Web->>API: approveDesignTokens
    API->>CMP24: kiểm vai trò ký (ERR-PRJ-05), kiểm tên duy nhất trong từng nhóm
    CMP24->>CMP02: commit tokens-approval.yaml với tokensHash
```

<!-- sdlc:diagram type=sequence ref=UC-14.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm thiết kế màn hình trên SCR-06
    Web->>API: startRun(stage 4, compose)
    API->>CMP06: startRun
    CMP06->>CMP24: điều kiện trước
    alt bộ quy chuẩn chưa duyệt
        CMP24-->>API: ERR-S4-01
    else
        CMP06->>CMP07: runSession
        CMP06->>CMP02: commit flows.yaml
        loop từng SCR
            CMP06->>CMP24: kiểm quy ước tệp màn hình, giá trị trong bộ quy chuẩn
            CMP06->>CMP02: commit thư mục của SCR và screens.yaml
        end
    end
    ND->>Web: Mở SCR-48, SCR-49
    Web->>API: listScreenFlows, listScreenDesigns
    API->>CMP24: requiredStates và fieldDiff từng SCR
```

<!-- sdlc:diagram type=sequence ref=UC-14.3 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm chụp ảnh và kiểm tra trên SCR-51
    Web->>API: captureScreens
    API->>CMP24: captureScreens
    loop từng SCR, trạng thái, kích thước
        CMP24->>CMP19: browser.run(screenshot)
        alt trang không mở được trong 30 giây
            CMP19-->>CMP24: ERR-S4-04 cho cặp này
        else
            CMP19-->>CMP24: tệp ảnh
        end
    end
    loop từng SCR, trạng thái
        CMP24->>CMP19: browser.run(a11y)
        CMP19-->>CMP24: vi phạm theo quy tắc, mức, phần tử
    end
    CMP24->>CMP02: commit index.yaml, ảnh, a11y theo commit
    CMP24-->>API: ảnh và vi phạm
    Web-->>ND: SCR-51, SCR-52
```

<!-- sdlc:diagram type=sequence ref=UC-14.4 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    actor NS as Người soạn
    ND->>Web: Mở prototype trên SCR-50, bấm theo luồng
    Web->>API: tải tệp tĩnh của prototype
    ND->>Web: Ghi nhận xét trên một màn hình
    Web->>API: addDesignComment(scr, content)
    API->>CMP24: kiểm độ dài (ERR-S4-02)
    CMP24->>CMP02: commit comments.yaml
    NS->>Web: Chọn cách xử lý
    Web->>API: resolveDesignComment
    API->>CMP24: kiểm lý do khi Không sửa (ERR-S4-03), kiểm mã CR khi Thành CR
    CMP24->>CMP02: commit
```

<!-- sdlc:diagram type=sequence ref=UC-14.5 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Trên SCR-50, nhập yêu cầu sửa một màn hình
    Web->>API: reviseScreen(scr, instruction)
    API->>CMP24: reviseScreen
    CMP24->>CMP06: startRun(revise) với phạm vi ghi của một SCR
    CMP06->>CMP07: runSession
    CMP06->>CMP06: kiểm tokens không đổi, màn hình khác không đổi
    alt sửa ngoài phạm vi
        CMP06->>CMP06: loại đơn vị, ghi ERR-S4-05
    else
        CMP06->>CMP02: commit (1 commit)
    end
    CMP06-->>Web: kết quả
    Note over CMP24: Ảnh cũ của SCR không còn được tính; cần chụp lại trước khi nộp
```

## 8. Thực hiện các kiểm tra CHK-S4

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S4-01 | Chặn | Mỗi SCR thuộc pha hiện tại: có tệp `prototype/<SCR>/<trạng thái>.html` cho mọi trạng thái của `requiredStates` |
| CHK-S4-02 | Chặn | Mỗi tệp màn hình có `data-scr` là mã SCR khai báo trong SRS, và SCR đó có liên kết lên ít nhất một FR |
| CHK-S4-03 | Chặn | `fieldDiff(scr)` rỗng cho mọi SCR |
| CHK-S4-04 | Chặn | Cần dữ liệu `flows`. Mọi bước của mọi luồng đạt trên commit nội dung hiện tại |
| CHK-S4-05 | Chặn | Mục 5.5 không có vi phạm; `tokens.css` bằng kết quả sinh từ `tokens.json`; bộ quy chuẩn ở Đã duyệt |
| CHK-S4-06 | Chặn | Cần dữ liệu `a11y`. Tệp kết quả của commit nội dung hiện tại không có vi phạm `critical` hoặc `serious` |
| CHK-S4-07 | Chặn | Không có `DesignComment` với `status = new` |
| CHK-S4-08 | Chặn | Với mỗi SCR: số ảnh trạng thái `default` được tính trong repo bằng số ảnh cần có theo mục 5.3 |
| CHK-S4-09 | Gắn cờ | Trước khi chạy, CMP-24 chụp lại vào thư mục đệm ảnh của mọi trạng thái tại commit của lần nộp (mục 5.3). Tác tử review nhận từng ảnh và nêu điểm gắn cờ khi thấy chữ tràn, phần tử chồng nhau, nội dung bị cắt |
| CHK-S4-10 | Gắn cờ | Với mỗi phần tử `data-err`: văn bản của phần tử bằng cột "Thông báo cho người dùng" của mã ERR đó trong SRS, sau khi bỏ phần đuôi khớp biểu thức `,\s*kèm .*$` và chuẩn hóa khoảng trắng. Dữ liệu đi kèm (tên tệp, số cổng, mã CR) hiện ở phần tử riêng ngay sau phần tử `data-err` |
| CHK-S4-11 | Thống kê | Số SCR, số thiết kế, số ảnh, số vi phạm khả năng truy cập theo mức, số nhận xét theo trạng thái |

## 9. Tích hợp API-07

Giai đoạn 4 gọi `browser.run` với ba loại việc: `screenshot`, `a11y`, `script`. Địa chỉ luôn thuộc `127.0.0.1` của bản cài đặt, nên danh sách đích cho phép chỉ có nguồn gốc đó. Thời gian chờ 30 giây mỗi lần mở trang và 10 giây mỗi bước; không gọi lại. Prototype chỉ có dữ liệu mẫu do tác tử viết vào HTML (NFR-02); skill cấm chép dữ liệu thật từ tệp đính kèm của giai đoạn 1.
