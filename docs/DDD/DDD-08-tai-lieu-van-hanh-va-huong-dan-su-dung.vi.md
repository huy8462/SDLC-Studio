---
sdlc: 1
id: DDD-08
type: DDD
stage: 3
title: "DDD-08. Gói giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng"
language: vi
version: "0.2"
---
# DDD-08. Gói giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-08 |
| Phiên bản | 0.2 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026. Bản 0.2 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.1 |
| SRS nguồn | [SRS-08](../SRS/SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md), đã ký 28/11/2026 |
| Thành phần | CMP-28 (`packages/stages/s8`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 5.4 | Đặt mã ví dụ trong dấu huyền | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.2 |

## 1. Phạm vi

Thiết kế CMP-28, thực hiện 17 FR của nhóm S8, 10 kiểm tra CHK-S8, 5 UC từ UC-18.1 đến UC-18.5 và phần dùng API-07 của giai đoạn 8. Giai đoạn 8 mở cùng giai đoạn 7 khi cổng 6 Đã ký, và cổng 8 phải Đã ký trước khi nộp vào cổng 7 (BR-COR-25). Gói bắt đầu được xây ở Pha 4.

## 2. Đăng ký với lõi

### 2.1. Loại tài liệu

| Loại | Tệp | Template | Mã khai báo |
|---|---|---|---|
| Tài liệu vận hành | `docs/OPS/van-hanh.<ngôn ngữ>.md` | `ops@1`, 8 mục cố định của FR-S8-01 | OPS |
| Hướng dẫn sử dụng | `docs/UG/huong-dan-<vai trò>.<ngôn ngữ>.md`, một tệp cho mỗi vai trò người dùng (FR-S8-07) | `ug@1` | UG |
| Release notes | `docs/OPS/release-notes/REL-<phiên bản>.<ngôn ngữ>.md` | `release-notes@1`, 4 phần của FR-S8-10 | (không; tham chiếu FR, DEF) |

Tệp dữ liệu: `docs/OPS/_data/alerts.yaml`; `docs/UG/_data/capture/<mã UG>.yaml` (kịch bản chụp của từng mục UG); `docs/UG/images/<REL>/<ngôn ngữ>/<mã UG>-<bước>.png` (ảnh dùng trong hướng dẫn, thuộc nội dung được ký). Hồ sơ ở `.sdlc/stages/S8/`: `trials/`, `updates/`, `screenshots/index.yaml`, `screenshots/failures.yaml`.

### 2.2. Hai nhóm ký của cổng 8 (FR-S8-17)

Cổng 8 có hai vai trò ký trong `GateConfig.signRoles`: Vận hành (ký tài liệu vận hành và release notes) và Chủ sản phẩm (ký hướng dẫn sử dụng). Lõi yêu cầu đủ cả hai hồ sơ trên cùng một lần nộp (BR-COR-26). Gói khai báo `documentTypes[].signRole` để SCR-11 chỉ hiện cho mỗi người ký các tài liệu và điểm gắn cờ thuộc nhóm của họ; hồ sơ ký vẫn ghi đủ tài liệu của lần nộp.

### 2.3. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|
| `compose-ops` | `skills/ops-docs` | TSD (CMP, triển khai), mô tả hạ tầng, `alerts.yaml`, kế hoạch rollback | Tài liệu vận hành | Mục | Cổng 6 Đã ký |
| `compose-ug` | `skills/user-guide` | SRS (UC, SCR, ERR có đánh dấu người dùng cuối), ảnh đã chụp | Hướng dẫn sử dụng, `capture/<UG>.yaml` | Mục UG | Cổng 6 Đã ký |
| `release-notes` | `skills/release-notes` | REL (FR, DEF), SRS, DEF | Release notes của REL ở hai ngôn ngữ | Tài liệu | Dự án có ít nhất một REL (ERR-S8-07) |
| `review` | `skills/review-s8` | Tài liệu và ảnh tại commit lần nộp; CHK-S8-08, CHK-S8-09 | `review.json` | (không commit) | Do bộ máy cổng gọi |

Hai tác tử soạn của giai đoạn 8 ghi vào hai thư mục khác nhau, nhưng quy tắc "một tác tử soạn trên một giai đoạn" (BR-COR-27) vẫn áp dụng: chạy lần lượt.

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-08 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    OpsItem }o--o{ OpsStep : steps
    OpsItem }o--o{ OpsStep : rollback
    UgItem }o--o{ UgStep : steps
    Alert
    TrialRun
    ErrorHelp
    ReleaseNotes
    UpdateItem
    CaptureStepFailure
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Cảnh báo (`Alert`)

Nơi lưu: `docs/OPS/_data/alerts.yaml`. Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `name` | string | M | Duy nhất trong dự án (ERR-S8-01) | Tên |
| `meaning` | text | M |  | Ý nghĩa |
| `level` | enum[info, warning, critical] | M |  | Mức |
| `emitter` | string | M |  | Nguồn phát |
| `cmp` | code | O |  | CMP liên quan |
| `ops` | code | O | Thiếu thì CHK-S8-03 không đạt | Mục OPS xử lý |

#### Kết quả chạy thử (`TrialRun`)

Nơi lưu: `.sdlc/stages/S8/trials/<số>.yaml`. Thành phần quản lý: CMP-28. Không sửa, không xóa.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `ops` | code | M | Mục OPS loại thao tác | Mục OPS |
| `contentHash` | hash | M | Mã băm nội dung mục lúc chạy thử (BR-S8-21) | Mã băm nội dung |
| `runBy` | string | M |  | Người chạy |
| `date` | date | M |  | Ngày |
| `environment` | string | M | Không phải production (ERR-S8-02) | Môi trường |
| `build` | string | M |  | Bản build |
| `passed` | boolean | M |  | Kết quả |
| `note` | string | O |  | Ghi chú |
| `seq` | integer | O | Chỉ ở đầu ra của `listTrialRuns`, `addTrialRun`; số của tệp (CR số 16) | Số thứ tự |
| `stale` | boolean | O | Chỉ ở đầu ra; true khi mã băm hiện tại của mục khác `contentHash` (BR-S8-21, CR số 16) | Đã lệch mã băm |

#### Mục xử lý lỗi (`ErrorHelp`)

Nơi lưu: Bảng `declares=UGERR` trong `docs/UG/*.md`. Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `err` | code | M | ERR có đánh dấu hiển thị cho người dùng cuối; mỗi ERR đúng 1 mục | Mã ERR |
| `message` | string | M |  | Thông báo |
| `cause` | text | M |  | Nguyên nhân |
| `fix` | text | M |  | Cách xử lý |
| `ug` | code | M |  | Mục UG chứa |

#### Release notes (`ReleaseNotes`)

Nơi lưu: `docs/OPS/release-notes/REL-<phiên bản>.<ngôn ngữ>.md`. Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `rel` | string | M | `^REL-[0-9]+\.[0-9]+\.[0-9]+$` | REL |
| `language` | enum[vi, en] | M | Mỗi REL 1 bản cho mỗi ngôn ngữ | Ngôn ngữ |
| `frCodes` | list:code | M |  | FR được nêu |
| `defCodes` | list:code | M |  | DEF được nêu |
| `content` | text | O |  | Nội dung tệp (CR số 16) |
| `missing` | list:code | O | Mã FR, DEF của REL chưa được nêu (BR-S8-25, CR số 16) | Mã còn thiếu |

#### Mục cần cập nhật (`UpdateItem`)

Nơi lưu: `.sdlc/stages/S8/updates/<REL>.yaml`. Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `rel` | string | M | `^REL-[0-9]+\.[0-9]+\.[0-9]+$` | REL |
| `target` | code | M | Mục OPS hoặc UG | Mục |
| `cause` | list:string | M | Mã SCR, FR, CMP hoặc tên cảnh báo đã đổi | Lý do |
| `status` | enum[pending, updated, no_change] | M |  | Trạng thái |
| `noChangeReason` | string | O | Bắt buộc khi no_change | Lý do không cần đổi |
| `baseHash` | hash | M | Mã băm của mục lúc lập danh sách; `updated` chỉ nhận khi mã băm hiện tại khác (CR số 16) | Mã băm gốc |

#### Bước của mục OPS (`OpsStep`)

Nơi lưu: Không lưu; đọc từ bảng sau chỉ thị `sdlc:steps` hoặc `sdlc:rollback` (CR số 16). Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `no` | string | M |  | Số bước |
| `action` | text | M |  | Thao tác |
| `expected` | text | M |  | Kết quả mong đợi |
| `line` | integer | M |  | Dòng trong tệp |

#### Mục tài liệu vận hành (`OpsItem`)

Nơi lưu: Không lưu; đọc từ vùng mục `OPS-nn` trong `docs/OPS/*.md` (CR số 16). Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | code | M |  | Mã OPS |
| `title` | string | M |  | Tên mục |
| `part` | object | O |  | Phần của template chứa mục |
| `kind` | enum[operation, reference] | M |  | Loại mục |
| `condition` | string | O |  | Điều kiện áp dụng |
| `cmps` | list:code | M |  | CMP liên quan |
| `alerts` | list:string | M |  | Cảnh báo được xử lý |
| `steps` | list:OpsStep | M |  | Các bước |
| `rollback` | list:OpsStep | M |  | Bước quay lui |
| `hash` | hash | M |  | Mã băm nội dung mục |
| `file` | path | M |  | Tệp |
| `line` | integer | M |  | Dòng |
| `trialState` | enum[not_run, passed, failed, rerun_needed] | O | Chỉ mục loại thao tác (BR-S8-21) | Trạng thái chạy thử |

#### Bước của mục UG (`UgStep`)

Nơi lưu: Không lưu; đọc từ bảng bước của mục UG (CR số 16). Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `no` | integer | M |  | Số bước |
| `action` | text | M |  | Thao tác |
| `scrs` | list:code | M |  | SCR của bước |
| `image` | path | O |  | Ảnh của bước |
| `line` | integer | M |  | Dòng |

#### Mục hướng dẫn sử dụng (`UgItem`)

Nơi lưu: Không lưu; đọc từ vùng mục `UG-nn` trong `docs/UG/*.md` (CR số 16). Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | code | M |  | Mã UG |
| `title` | string | M |  | Tên mục |
| `file` | path | M |  | Tệp |
| `line` | integer | M |  | Dòng |
| `guide` | string | M |  | Vai trò của tệp hướng dẫn |
| `ucs` | list:code | M |  | UC |
| `roles` | list:string | M |  | Vai trò áp dụng |
| `purpose` | text | O |  | Mục đích |
| `scrs` | list:code | M |  | SCR |
| `frs` | list:code | M |  | FR |
| `steps` | list:UgStep | M |  | Các bước |
| `hash` | hash | M |  | Mã băm nội dung mục |

#### Bước không chụp được (`CaptureStepFailure`)

Nơi lưu: `.sdlc/stages/S8/screenshots/failures.yaml`. Thành phần quản lý: CMP-28.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `ug` | code | M |  | Mục UG |
| `step` | integer | M |  | Bước |
| `build` | string | M |  | Bản build |
| `uiLanguage` | enum[vi, en] | M |  | Ngôn ngữ giao diện |
| `error` | string | M | ERR-S8-05 kèm thông báo của trình duyệt | Lỗi |
<!-- GEN:ENTITIES:END -->

Ảnh chụp của giai đoạn 8 dùng thực thể `Screenshot` của DDD-04 với các thuộc tính `build`, `uiLanguage`, `ug`, `step`, `highlight`, `environment`.

### 3.3. Dữ liệu nằm trong văn bản

Mục OPS: `<!-- sdlc:item code=OPS-nn -->` trước tiêu đề, kèm bảng thuộc tính (loại: thao tác hoặc tham khảo; điều kiện áp dụng; CMP liên quan; cảnh báo liên quan), một bảng bước sau `<!-- sdlc:steps -->` (số thứ tự; thao tác hoặc lệnh; kết quả mong đợi) và một bảng bước quay lui sau `<!-- sdlc:rollback -->`. Mỗi mục OPS nằm dưới một trong 8 mục cấp 2 của template.

Mục UG: `<!-- sdlc:item code=UG-nn -->` trước tiêu đề, kèm bảng thuộc tính (UC; vai trò áp dụng; mục đích; điều kiện; SCR và FR liên quan) và bảng bước (số thứ tự; thao tác; SCR; ảnh). Cột ảnh ghi đường dẫn tương đối tới tệp ảnh của ngôn ngữ đó.

Mục xử lý lỗi: bảng sau `<!-- sdlc:table declares=UGERR -->` trong hướng dẫn sử dụng, với cột: mã ERR; thông báo; nguyên nhân; cách xử lý. `UGERR` là loại không cấp mã; khóa là mã ERR.

Mã băm nội dung của một mục OPS: SHA-256 của văn bản từ chỉ thị `sdlc:item` tới hết vùng khai báo, sau khi bỏ khoảng trắng cuối dòng (FR-S8-15).

## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Mục OPS -->
```mermaid
stateDiagram-v2
    [*] --> ChuaChayThu: mục loại thao tác được soạn
    ChuaChayThu --> DaChayThuDat: kết quả chạy thử mới nhất Đạt, mã băm trùng nội dung hiện tại
    ChuaChayThu --> ChayThuKhongDat: kết quả chạy thử mới nhất Không đạt
    ChayThuKhongDat --> DaChayThuDat: chạy thử lại Đạt
    DaChayThuDat --> CanChayThuLai: nội dung mục đổi, mã băm khác
    CanChayThuLai --> DaChayThuDat: chạy thử lại Đạt trên nội dung mới
    CanChayThuLai --> ChayThuKhongDat: chạy thử lại Không đạt
```

<!-- sdlc:diagram type=state ref=Mục cần cập nhật -->
```mermaid
stateDiagram-v2
    [*] --> ChuaCapNhat: REL mới làm mục OPS hoặc UG nằm trong danh sách đã đổi
    ChuaCapNhat --> DaCapNhat: nội dung mục đổi sau thời điểm tạo REL
    ChuaCapNhat --> KhongCanDoi: người soạn xác nhận kèm lý do
```

Trạng thái của mục OPS là giá trị tính theo BR-S8-21 từ `TrialRun` và nội dung hiện tại. Mục loại tham khảo không có vòng đời chạy thử. `UpdateItem.status` được lưu; chuyển sang `updated` được hệ thống đề xuất khi mã băm của mục khác mã băm lúc tạo danh sách, và người soạn xác nhận.

## 5. Quy tắc và thuật toán

### 5.1. Mục OPS và cảnh báo (FR-S8-01 đến FR-S8-03, FR-S8-14)

`checkOpsDocs` trả vi phạm cho: mục loại thao tác không có bước nào hoặc không có bước quay lui (ERR-S8-08); bước của mục loại thao tác có cột thao tác chỉ là mô tả chung mà không có lệnh trong mã nội dòng hoặc không nêu tên màn hình và nút (FR-S8-14, kiểm bằng điều kiện: cột thao tác có ít nhất một đoạn mã nội dòng, hoặc một chuỗi trong dấu ngoặc kép); tài liệu có chuỗi khớp mẫu bí mật qua Gitleaks (ERR-S8-06). `saveSection` trên tài liệu vận hành và `commitUnit` của `compose-ops` gọi cùng hàm này và từ chối lưu khi có ERR-S8-06 hoặc ERR-S8-08.

`addAlert`, `saveAlert`: tên duy nhất trong dự án sau khi chuẩn hóa hoa thường và khoảng trắng (ERR-S8-01); `ops` nếu có phải là mã OPS tồn tại; `cmp` nếu có phải là CMP tồn tại.

### 5.2. Chạy thử runbook (FR-S8-04, FR-S8-15, BR-S8-21)

`addTrialRun`: môi trường có `isProduction` thì ERR-S8-02. Hệ thống tự ghi `contentHash` là mã băm hiện tại của mục OPS và `runBy` là người gọi. Bản ghi không sửa, không xóa; chạy lại thì ghi bản mới.

`trialValid(ops)`: bản ghi có `date` mới nhất (cùng ngày thì số thứ tự lớn nhất) có `passed` đúng và `contentHash` bằng mã băm hiện tại của mục. `listTrialRuns` trả kèm cờ "đã lệch mã băm" cho từng bản ghi.

### 5.3. Hướng dẫn sử dụng và độ phủ (FR-S8-05 đến FR-S8-07, FR-S8-16, BR-S8-24)

`getUgCoverage`:

- SCR dành cho người dùng cuối: SCR của SRS có pha nhỏ hơn hoặc bằng pha hiện tại và không có đánh dấu "màn hình nội bộ". `missingScreens` là các SCR này không xuất hiện ở cột SCR của bước nào trong mọi mục UG.
- ERR hiển thị cho người dùng cuối: ERR có đánh dấu ở cột "Hiển thị cho người dùng cuối" của bảng ERR. `missingErrors` là các ERR này không có dòng trong bảng `UGERR`, hoặc có dòng mà cột nguyên nhân hay cột cách xử lý trống. Một ERR có hai dòng là vi phạm.
- Mỗi mục UG phải ghi ít nhất một SCR và một FR, và một UC tồn tại.

Bộ SRS hiện tại của SDLC Studio chưa có cột đánh dấu "màn hình nội bộ" và cột "hiển thị cho người dùng cuối" ở mọi bảng; khi cột vắng, mọi SCR được coi là dành cho người dùng cuối và mọi ERR có cột "Thông báo cho người dùng" không trống được coi là hiển thị cho người dùng cuối.

### 5.4. Chụp ảnh từ bản build (FR-S8-08, FR-S8-09, FR-S8-13, BR-S8-23, BR-S8-26)

`captureGuideScreens(rel, environment, ugCodes?)`, kiểm theo thứ tự:

1. Môi trường có `isProduction`, hoặc không có `usesSampleData`: ERR-S8-03. Không có ngoại lệ và không có tham số bỏ qua.
2. Bản build đang chạy trên môi trường: gọi `GET <address>/api/v1/session` (với sản phẩm khác: địa chỉ kiểm tra phiên bản khai báo trong `environments.yaml`) và so trường `version` với `Release.build`. Khác: ERR-S8-04.
3. Với mỗi mục UG, mỗi ngôn ngữ giao diện của sản phẩm: gọi `browser.run` với kịch bản `capture/<UG>.yaml`, kích thước cửa sổ 1440 x 900, `uiLanguage`, và `accountRef` của vai trò áp dụng. Mỗi bước có `capture: true` cho một ảnh PNG và tọa độ hộp của phần tử được thao tác.
4. Bước không thực hiện được trong 30 giây: gọi lại 1 lần; vẫn lỗi thì ghi `CaptureStepFailure` với ERR-S8-05 và tiếp tục bước sau của mục khác; các bước còn lại của mục đó bị bỏ.
5. Đánh dấu vùng: vẽ khung và số bước lên bản sao của ảnh tại tọa độ hộp (thư viện `sharp`), lưu vào `docs/UG/images/<REL>/<ngôn ngữ>/`; ảnh gốc và `highlight` lưu ở `.sdlc/stages/S8/screenshots/`.
6. Một commit cho ảnh, chỉ mục và danh sách bước lỗi.

Số ảnh cần có theo BR-S8-26: mỗi bước có ảnh của một mục UG cần đúng `n` ảnh với `n` là số ngôn ngữ giao diện, cùng `build`. Ví dụ của SRS: 2 ngôn ngữ, mục `UG-03` có 4 bước có ảnh: cần 8 ảnh.

### 5.5. Release notes (FR-S8-10, BR-S8-25)

`composeReleaseNotes(rel)`: dự án chưa có REL nào: ERR-S8-07. Tác tử nhận danh sách `frCodes`, `defCodes` của REL và viết 4 phần của template. `commitUnit` kiểm độ phủ: mỗi mã FR và mỗi mã DEF của REL xuất hiện ít nhất một lần trong tệp; thiếu thì loại đơn vị và nêu mã thiếu. `ReleaseNotes.frCodes` và `defCodes` là các mã tìm thấy trong tệp. Ví dụ của SRS: REL có 5 FR và 3 DEF, release notes nêu 5 FR và 2 DEF: không đạt, thiếu 1 DEF.

### 5.6. Mục cần cập nhật theo REL (FR-S8-11, BR-S8-22)

Khi `createRelease` của CMP-27 ghi một REL mới, CMP-28 lập `updates/<REL>.yaml`:

1. Danh sách đã đổi: các FR của REL; các SCR liên kết lên các FR đó, cộng các SCR có vùng khai báo trong SRS khác giữa commit của REL trước và commit hiện tại; các CMP được gán các FR đó; các cảnh báo có nội dung đổi từ REL trước.
2. Một mục UG cần cập nhật khi cột SCR của một bước, hoặc dòng SCR và FR liên quan, có mã thuộc danh sách đã đổi.
3. Một mục OPS cần cập nhật khi CMP liên quan hoặc cảnh báo liên quan thuộc danh sách đã đổi.
4. Mỗi mục thành một `UpdateItem` với `cause` là các mã gây ra và `status = pending`.

`resolveUpdateItem`: `no_change` đòi `noChangeReason` từ 5 đến 500 ký tự; `updated` chỉ nhận khi mã băm của mục khác mã băm lúc lập danh sách. Mục UG `updated` có bước dẫn tới SCR thuộc danh sách đã đổi thì ảnh của bước đó phải được chụp lại trên bản build của REL (CHK-S8-04). REL đầu tiên của dự án: mọi mục OPS và UG được coi là mới, danh sách rỗng.

### 5.7. Xuất bản hướng dẫn sử dụng (FR-S8-12)

Dùng trình xuất bản của lõi: HTML nhúng ảnh dạng dữ liệu nội tuyến để một tệp tự đủ; DOCX nhúng ảnh PNG với chiều rộng tối đa bằng chiều rộng vùng in. Ảnh lấy theo ngôn ngữ của bản xuất.

### 5.8. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Soạn tài liệu, chụp ảnh, soạn release notes, xử lý mục cần cập nhật | Người soạn |
| Khai báo cảnh báo, ghi kết quả chạy thử | Người ký giữ vai trò ký Vận hành của cổng 8 |

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 8** | | | | | | | | |
| `GET /projects/{projectId}/s8/alerts` | `listAlerts` | Cảnh báo và mục xử lý | SCR-75 | FR-S8-03 | CMP-28 |  | `Alert[]` |  |
| `POST /projects/{projectId}/s8/alerts` | `addAlert` | Khai báo một cảnh báo | SCR-75 | FR-S8-03 | CMP-28 | `{name:string!, meaning:text!, level:enum[info, warning, critical]!, emitter:string, cmp:code, ops:code}` | `Alert` | ERR-S8-01 |
| `PUT /projects/{projectId}/s8/alerts/{alertId}` | `saveAlert` | Sửa một cảnh báo, gắn mục OPS xử lý | SCR-75 | FR-S8-03 | CMP-28 | `{name:string!, meaning:text!, level:enum[info, warning, critical]!, emitter:string, cmp:code, ops:code}` | `Alert` | ERR-S8-01 |
| `GET /projects/{projectId}/s8/ops-check` | `checkOpsDocs` | Kiểm tra mục OPS: bước, bước quay lui, thông tin bí mật | SCR-74 | FR-S8-01, FR-S8-02, FR-S8-14 | CMP-28 |  | `{violations:list:Violation!}` | ERR-S8-06, ERR-S8-08 |
| `GET /projects/{projectId}/s8/ops-items` | `listOpsItems` | Mục OPS kèm bước, bước quay lui và trạng thái chạy thử (CR số 16) | SCR-74 | FR-S8-01, FR-S8-02, FR-S8-04 | CMP-28 |  | `OpsItem[]` |  |
| `GET /projects/{projectId}/s8/trials` | `listTrialRuns` | Kết quả chạy thử runbook và mục đã lệch mã băm | SCR-76 | FR-S8-04, FR-S8-15 | CMP-28 | `{opsCode:string}` | `TrialRun[]` |  |
| `POST /projects/{projectId}/s8/trials` | `addTrialRun` | Ghi kết quả chạy thử một mục runbook | SCR-76 | FR-S8-04, FR-S8-15 | CMP-28 | `{ops:code!, environment:string!, build:string!, date:date!, passed:boolean!, note:string}` | `TrialRun` | ERR-S8-02 |
| `GET /projects/{projectId}/s8/ug-items` | `listUgItems` | Mục UG kèm bước và ảnh (CR số 16) | SCR-77 | FR-S8-05, FR-S8-06 | CMP-28 |  | `UgItem[]` |  |
| `GET /projects/{projectId}/s8/ug-coverage` | `getUgCoverage` | SCR và ERR dành cho người dùng cuối chưa có mục UG | SCR-77 | FR-S8-05, FR-S8-06, FR-S8-07, FR-S8-16 | CMP-28 |  | `{missingScreens:list:string!, missingErrors:list:string!, errorHelp:list:ErrorHelp!, itemIssues:list:Violation!}` |  |
| `POST /projects/{projectId}/s8/capture` | `captureGuideScreens` | Chụp ảnh màn hình từ bản build cho hướng dẫn sử dụng | SCR-78 | FR-S8-08, FR-S8-09, FR-S8-13 | CMP-28 | `{rel:string!, environment:string!, ugCodes:list:string}` | `{screenshots:list:Screenshot!, failures:list:CaptureStepFailure!}` | ERR-S8-03..05 |
| `GET /projects/{projectId}/s8/screenshots` | `listGuideScreenshots` | Thư viện ảnh của hướng dẫn sử dụng | SCR-78 | FR-S8-08 | CMP-28 | `{rel:string}` | `{screenshots:list:Screenshot!, failures:list:CaptureStepFailure!}` |  |
| `GET /projects/{projectId}/s8/screenshots/file` | `downloadGuideScreenshot` | Tải về một ảnh của thư viện ảnh hướng dẫn sử dụng (PNG) để hiện trên màn hình | SCR-78 | FR-S8-08 | CMP-28 | `{path:path!}` | `file` |  |
| `POST /projects/{projectId}/s8/release-notes/{rel}` | `composeReleaseNotes` | Chạy tác tử soạn release notes cho một REL | SCR-79 | FR-S8-10 | CMP-28 |  | `AgentRun` | ERR-S8-07, ERR-AIC-01 |
| `GET /projects/{projectId}/s8/release-notes/{rel}` | `getReleaseNotes` | Release notes của một REL | SCR-79 | FR-S8-10 | CMP-28 | `{language:enum[vi, en]}` | `ReleaseNotes` |  |
| `GET /projects/{projectId}/s8/updates/{rel}` | `listUpdateItems` | Mục OPS, UG phải cập nhật theo REL mới | SCR-80 | FR-S8-11 | CMP-28 |  | `UpdateItem[]` |  |
| `PUT /projects/{projectId}/s8/updates/{rel}/{itemId}` | `resolveUpdateItem` | Đánh dấu một mục đã cập nhật hoặc không cần cập nhật kèm lý do | SCR-80 | FR-S8-11 | CMP-28 | `{status:enum[updated, no_change]!, noChangeReason:string}` | `UpdateItem` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-18.1 -->
```mermaid
sequenceDiagram
    actor VH as Vận hành
    actor ND as Người soạn
    VH->>Web: Khai báo cảnh báo trên SCR-75
    Web->>API: addAlert
    API->>CMP28: kiểm tên không trùng (ERR-S8-01)
    CMP28->>CMP02: commit alerts.yaml
    ND->>Web: Bấm soạn tài liệu vận hành trên SCR-06
    Web->>API: startRun(stage 8, compose-ops)
    API->>CMP06: startRun
    loop 8 mục của template
        CMP06->>CMP28: checkOpsDocs trên mục
        alt thiếu bước, thiếu bước quay lui, hoặc có bí mật
            CMP06->>CMP06: loại đơn vị, ghi ERR-S8-08 hoặc ERR-S8-06
        else
            CMP06->>CMP02: commit mục
        end
    end
    VH->>Web: Gắn mục OPS xử lý cho từng cảnh báo
    Web->>API: saveAlert
```

<!-- sdlc:diagram type=sequence ref=UC-18.2 -->
```mermaid
sequenceDiagram
    actor VH as Vận hành
    VH->>Web: Mở một mục OPS trên SCR-76, làm theo các bước trên môi trường thử
    VH->>Web: Ghi kết quả chạy thử
    Web->>API: addTrialRun
    API->>CMP28: addTrialRun
    CMP28->>CMP27: môi trường có phải production không
    alt môi trường production
        CMP28-->>API: ERR-S8-02
    else
        CMP28->>CMP01: mã băm nội dung hiện tại của mục OPS
        CMP28->>CMP02: commit TrialRun kèm mã băm
        CMP28-->>API: TrialRun
    end
    Web->>API: listTrialRuns
    API-->>Web: kết quả kèm cờ đã lệch mã băm
```

<!-- sdlc:diagram type=sequence ref=UC-18.3 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm soạn hướng dẫn sử dụng trên SCR-06
    Web->>API: startRun(stage 8, compose-ug)
    API->>CMP06: startRun
    loop từng mục UG
        CMP06->>CMP02: commit mục UG và kịch bản chụp
    end
    ND->>Web: Chọn REL và môi trường trên SCR-78, bấm chụp
    Web->>API: captureGuideScreens
    API->>CMP28: captureGuideScreens
    alt môi trường production hoặc không dùng dữ liệu mẫu
        CMP28-->>API: ERR-S8-03
    else bản build trên môi trường khác bản build của REL
        CMP28->>CMP20: đọc phiên bản đang chạy
        CMP28-->>API: ERR-S8-04
    else
        loop từng mục UG, từng ngôn ngữ
            CMP28->>CMP19: browser.run theo kịch bản chụp
            CMP19-->>CMP28: ảnh và tọa độ từng bước, hoặc bước lỗi sau 1 lần gọi lại
        end
        CMP28->>CMP02: commit ảnh đã đánh dấu vùng, chỉ mục, bước lỗi (ERR-S8-05)
        CMP28-->>API: ảnh và danh sách bước không chụp được
    end
    Web->>API: getUgCoverage
```

<!-- sdlc:diagram type=sequence ref=UC-18.4 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Chọn REL trên SCR-79, bấm soạn release notes
    Web->>API: composeReleaseNotes(rel)
    API->>CMP28: composeReleaseNotes
    CMP28->>CMP27: REL và danh sách FR, DEF
    alt dự án chưa có REL
        CMP28-->>API: ERR-S8-07
    else
        CMP28->>CMP06: startRun(release-notes)
        CMP06->>CMP07: runSession
        CMP06->>CMP28: kiểm mỗi FR và DEF của REL được nêu
        alt thiếu mã
            CMP06->>CMP06: loại đơn vị, nêu mã thiếu
        else
            CMP06->>CMP02: commit release notes hai ngôn ngữ
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-18.5 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    Note over CMP27,CMP28: Khi một REL mới được tạo, CMP-28 lập danh sách mục cần cập nhật
    CMP28->>CMP03: FR của REL, SCR và CMP nối với chúng
    CMP28->>CMP02: commit updates/REL.yaml
    ND->>Web: Mở SCR-80
    Web->>API: listUpdateItems(rel)
    loop từng mục
        alt cần sửa
            ND->>Web: Sửa mục OPS hoặc UG trên SCR-07
            Web->>API: saveSection
            ND->>Web: Xác nhận đã cập nhật
            Web->>API: resolveUpdateItem(updated)
            API->>CMP28: kiểm mã băm của mục đã đổi
        else không cần đổi
            ND->>Web: Nhập lý do
            Web->>API: resolveUpdateItem(no_change)
        end
        CMP28->>CMP02: commit
    end
    ND->>Web: Chụp lại ảnh của các bước dẫn tới SCR đã đổi
    Web->>API: captureGuideScreens(rel)
```

## 8. Thực hiện các kiểm tra CHK-S8

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S8-01 | Chặn | `missingScreens` của mục 5.3 rỗng |
| CHK-S8-02 | Chặn | `missingErrors` của mục 5.3 rỗng |
| CHK-S8-03 | Chặn | Mỗi `Alert` có `ops` là mã OPS tồn tại, và mục OPS đó có ít nhất một bước |
| CHK-S8-04 | Chặn | Với REL gần nhất: mỗi bước có ảnh của mục UG dẫn tới một SCR thuộc danh sách đã đổi có đủ `n` ảnh theo BR-S8-26 với `build` bằng `Release.build`; tệp ảnh ghi ở cột ảnh tồn tại; không còn `CaptureStepFailure` cho các bước đó |
| CHK-S8-05 | Chặn | Mỗi mục OPS loại thao tác có `trialValid` đúng |
| CHK-S8-06 | Chặn | Với REL gần nhất: mỗi mã trong `Release.frCodes` và `Release.defCodes` xuất hiện trong release notes của REL ở mỗi ngôn ngữ |
| CHK-S8-07 | Chặn | Tài liệu vận hành có đủ 8 mục cấp 2 của template và mỗi mục có nội dung khác chữ mẫu (trường hợp riêng của CHK-COR-05, báo theo tên mục của FR-S8-01) |
| CHK-S8-08 | Gắn cờ | Tác tử review nhận từng mục UG kèm các FR mà mục ghi, nêu điểm gắn cờ khi mục mô tả hành vi không FR nào nêu |
| CHK-S8-09 | Gắn cờ | Tác tử review nhận từng bước kèm ảnh, nêu điểm gắn cờ khi nội dung bước không khớp ảnh |
| CHK-S8-10 | Thống kê | Số mục OPS theo loại; số mục có kết quả chạy thử còn hiệu lực; số mục UG; số ảnh theo ngôn ngữ; số mục cần cập nhật theo trạng thái |

Tầng mà cổng 8 chịu trách nhiệm trong CHK-COR-04: OPS liên kết lên CMP hoặc NFR; UG liên kết lên UC hoặc SCR.

## 9. Tích hợp API-07 ở giai đoạn 8

Hợp đồng `browser.run` trong [integrations.yaml](api/integrations.yaml) với các điểm riêng: địa chỉ thuộc môi trường đã qua kiểm tra BR-S8-23; kích thước cửa sổ 1440 x 900; thời gian chờ 30 giây mỗi bước; gọi lại 1 lần cho mỗi bước không chụp được; mã lỗi ERR-S8-03, ERR-S8-04, ERR-S8-05. Tài khoản mẫu theo vai trò lưu ở kho bí mật với khóa `sdlc-studio/sample-account/<dự án>/<vai trò>`; mật khẩu được gõ vào trang bởi CMP-19 và không xuất hiện trong kịch bản chụp, trong nhật ký hay trong ảnh (trường mật khẩu được che trước khi chụp).

Kịch bản chụp (`capture/<UG>.yaml`) là danh sách bước `open`, `click`, `fill`, `wait` với bộ chọn theo `data-scr` và vai trò, nhãn của phần tử; mỗi bước tương ứng một bước của mục UG có cờ `capture`.
