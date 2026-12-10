---
sdlc: 1
id: DDD-05
type: DDD
stage: 3
title: "DDD-05. Gói giai đoạn 5: lập trình"
language: vi
version: "0.2"
---
# DDD-05. Gói giai đoạn 5: lập trình

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-05 |
| Phiên bản | 0.2 |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026. Bản 0.2 bổ sung kế hoạch triển khai chi tiết theo yêu cầu thay đổi số 3, chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.2 |
| SRS nguồn | [SRS-05](../SRS/SRS-05-lap-trinh.vi.md) bản 0.2 (bản 0.1 đã ký 28/11/2026; bản 0.2 đã ký 29/11/2026) |
| Thành phần | CMP-25 (`packages/stages/s5`) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 1 đến 9 | Yêu cầu thay đổi số 3: thiết kế kế hoạch triển khai chi tiết. Thêm thực thể `TaskStep`, `PlanRevision`, `DeferredItem`; thêm thuộc tính cho `WorkPlan` và `Task`; thêm 5 điểm cuối, sửa 4 điểm cuối; viết lại mục 5.1; thêm mục 5.8, 5.9; sửa mục 5.3; thêm sơ đồ tuần tự UC-15.5, sửa UC-15.1 và UC-15.2; thêm CHK-S5-13, CHK-S5-14; API-08 nhận các bước thực hiện | SRS-05 bản 0.2; ADR-023 | 0.2 |

## 1. Phạm vi

Thiết kế CMP-25, thực hiện 23 FR của nhóm S5, 14 kiểm tra CHK-S5, 5 UC từ UC-15.1 đến UC-15.5 và hai tích hợp API-08, API-09. Gói bắt đầu được xây ở Pha 3; chi tiết gọi công cụ ngoài được rà lại bằng CR khi tới pha (mục 1.4 của DDD tổng quan).

## 2. Đăng ký với lõi

### 2.1. Sản phẩm của giai đoạn

Sản phẩm của giai đoạn 5 là mã nguồn của dự án, nằm ngoài `docs/` và `.sdlc/`. Giai đoạn không có tài liệu văn bản được ký; "tài liệu của cổng 5" theo nghĩa của BR-COR-04 là toàn bộ cây mã nguồn ngoài `docs/` và `.sdlc/`. Hồ sơ của giai đoạn nằm ở `.sdlc/stages/S5/`: `plans/`, `tasks/`, `context/`, `checks/`. Kế hoạch triển khai chi tiết của một đợt (FR-S5-18) gồm tệp `plans/<đợt>.yaml` và các tệp `tasks/TSK-<nnn>.yaml` của đợt đó; `plans/<đợt>.md` là bản đọc do CMP-25 sinh lại ở mỗi lần duyệt và không phải nguồn dữ liệu (ADR-023). Cấu hình công cụ ở `.sdlc/project/tools.yaml`.

Mã TSK được khai báo bằng tệp `tasks/TSK-<nnn>.yaml`; gói đăng ký bộ nạp để chỉ mục của CMP-03 thấy TSK như một tầng của chuỗi truy vết, với liên kết lên `frCodes`, `defCodes` và `cmp`.

### 2.2. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|
| `plan` | `skills/work-plan` | DDD, bảng gán, `entities.yaml`, `openapi.yaml`, danh mục SCR của thiết kế giao diện, FR của đợt, DEF được chọn sửa, cây thư mục mã nguồn hiện có | `plans/<đợt>.yaml`, `tasks/` qua tệp trung gian `plan.json`: phần tổng quan, các TSK kèm lớp, mục thiết kế phải hiện thực và bước thực hiện | Tài liệu | Cổng 3 và cổng 4 Đã ký |
| `code` | `skills/code-task` | Các bước thực hiện và gói ngữ cảnh của TSK, lý do trả lại gần nhất | Cây làm việc của nhánh `tsk/<mã TSK>`, ngoài `docs/` và `.sdlc/` | TSK (tác tử tự commit trên nhánh của TSK) | Mục 5.3 |
| `review` | `skills/review-task` | Khác biệt của nhánh TSK so với nhánh chính, mô tả TSK | `review.json` | (không commit) | Sau khi kiểm tra của TSK chạy xong |

Tác tử `plan` không ghi trực tiếp vào `.sdlc/`: nó ghi `plan.json` trong cây làm việc của lần chạy; CMP-25 kiểm lược đồ rồi tạo tệp kế hoạch và tệp TSK, cấp mã TSK qua `counters.yaml`. Tác tử `code` là ngoại lệ duy nhất của quy tắc "lõi commit thay tác tử": nó commit trên nhánh riêng của TSK, và lõi là bên duy nhất gộp nhánh đó vào nhánh chính (BR-S5-05, ADR-007).

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-05 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    WorkPlan }o--o{ DeferredItem : deferred
    WorkPlan }o--o{ PlanRevision : revisions
    WorkPlan }o--|| User : approvedBy
    PlanRevision }o--|| User : openedBy
    PlanRevision }o--|| User : approvedBy
    Task }o--o{ TaskStep : steps
    ContextPack }o--o{ ContextItem : items
    TaskCheckResult }o--o{ ToolFinding : findings
    TaskReview }o--o{ TaskFlag : flags
    ToolConfig
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Kế hoạch công việc (`WorkPlan`)

Nơi lưu: `.sdlc/stages/S5/plans/<đợt>.yaml`. Thành phần quản lý: CMP-25. Là kế hoạch triển khai chi tiết của đợt (FR-S5-18).

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `batch` | string | M | Duy nhất | Đợt |
| `frCodes` | list:code | M | Ít nhất 1 | FR của đợt |
| `defCodes` | list:code | O |  | DEF của đợt |
| `version` | integer | M | Từ 1; tăng 1 mỗi bản sửa đổi được duyệt | Số bản của kế hoạch |
| `status` | enum[draft, approved, revising] | M |  | Chưa duyệt, Đã duyệt, Đang sửa đổi |
| `approach` | text | M | 50..10.000 ký tự | Cách tiếp cận |
| `buildOrder` | list:string | M | Giá trị của Task.layer; có đủ mọi lớp đang có TSK | Thứ tự xây theo lớp |
| `milestones` | list:string | O | Mỗi tên 1..100 ký tự, không trùng | Các mốc |
| `risks` | text | O | Tối đa 10.000 ký tự | Rủi ro và giả định |
| `baselineCommit` | commit | M |  | Mã commit cơ sở: commit của nhánh chính mà kế hoạch đã đối chiếu thiết kế gần nhất |
| `deferred` | list:DeferredItem | O |  | Mục thiết kế để lại |
| `revisions` | list:PlanRevision | O | Tối đa 1 bản chưa duyệt | Các bản sửa đổi |
| `approvedBy` | ref:User | O |  | Người duyệt |
| `approvedAt` | datetime | O |  | Thời điểm duyệt |

#### Mục thiết kế để lại (`DeferredItem`)

Nơi lưu: Trong WorkPlan. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `ref` | string | M | Như một phần tử của Task.designRefs | Mục thiết kế |
| `reason` | string | M | 10..1.000 ký tự (ERR-S5-08) | Lý do để lại |

#### Bản sửa đổi kế hoạch (`PlanRevision`)

Nơi lưu: Trong WorkPlan; nội dung đang soạn ở `.sdlc/stages/S5/plans/<đợt>.revision.yaml`. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `number` | integer | M | Bằng WorkPlan.version sau khi được duyệt | Số bản |
| `reason` | text | M | 10..5.000 ký tự (ERR-S5-10) | Lý do sửa đổi |
| `openedBy` | ref:User | M |  | Người mở |
| `openedAt` | datetime | M |  | Thời điểm mở |
| `approvedBy` | ref:User | O |  | Người duyệt |
| `approvedAt` | datetime | O |  | Thời điểm duyệt |
| `changedTasks` | list:code | M |  | TSK thêm, sửa, bỏ |

#### TSK (`Task`)

Nơi lưu: `.sdlc/stages/S5/tasks/TSK-<nnn>.yaml`. Thành phần quản lý: CMP-25. Tầng TSK của chuỗi truy vết.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | string | M | `^TSK-[0-9]{3,}$`; không cấp lại | Mã |
| `batch` | string | M |  | Đợt |
| `description` | text | M |  | Mô tả |
| `layer` | enum[database, backend, api, frontend, integration, other] | O | Bắt buộc khi ghi qua API; TSK sửa tay thiếu lớp vẫn đọc được, duyệt kế hoạch báo ERR-S5-08 (BR-S5-25) | Lớp (BR-S5-25) |
| `milestone` | string | O | Có trong WorkPlan.milestones | Mốc |
| `cmp` | code | M | CMP tồn tại | Thành phần |
| `frCodes` | list:code | O | Ít nhất 1 FR hoặc 1 DEF | FR liên quan |
| `defCodes` | list:code | O |  | DEF liên quan |
| `designRefs` | list:string | O | Mỗi phần tử là tên thực thể, operationId của điểm cuối, mã SCR hoặc mã API tồn tại | Mục thiết kế phải hiện thực |
| `dependsOn` | list:code | O | Không tạo thành vòng (ERR-S5-07) | TSK phụ thuộc |
| `steps` | list:TaskStep | O | Ít nhất 1 khi duyệt kế hoạch (ERR-S5-08) | Các bước thực hiện |
| `doneCriteria` | text | M |  | Điều kiện hoàn thành |
| `needsReview` | boolean | M | Mặc định false | Dấu cần rà lại (FR-S5-22) |
| `reviewCauses` | list:string | O | Có khi needsReview là true | Mã CR và mã bị đổi khiến TSK cần rà lại |
| `status` | enum[new, ready, in_progress, awaiting_accept, accepted, not_applicable] | M |  | Trạng thái |
| `branch` | string | O | `tsk/<mã>` | Nhánh |
| `returnCount` | integer | M | Mặc định 0 | Số lần trả lại |
| `lastReturnReason` | text | O |  | Lý do trả lại gần nhất |
| `mergeCommit` | commit | O | Có khi accepted | Commit gộp nhánh |

#### Bước thực hiện (`TaskStep`)

Nơi lưu: Trong Task. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `order` | integer | M | Từ 1, liên tục trong một TSK | Số thứ tự |
| `action` | text | M | 10..2.000 ký tự | Việc làm |
| `files` | list:path | O | Tương đối so với gốc repo; ngoài `docs/` và `.sdlc/` | Tệp dự kiến tạo hoặc sửa |
| `brCodes` | list:code | O | BR tồn tại và được một FR của TSK tham chiếu | BR mà test của bước phải ghi mã |
| `verify` | string | M | 1..500 ký tự | Cách kiểm tra bước xong |

#### Gói ngữ cảnh (`ContextPack`)

Nơi lưu: `.sdlc/stages/S5/context/TSK-<nnn>.yaml`. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `task` | code | M |  | TSK |
| `items` | list:ContextItem | M |  | Danh sách mục |

#### Mục của gói ngữ cảnh (`ContextItem`)

Nơi lưu: Trong ContextPack. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `docId` | string | M |  | Tài liệu |
| `sectionId` | string | M |  | Mục |
| `commit` | commit | M |  | Mã commit của nội dung |
| `source` | enum[system, user_add, user_remove] | M |  | Do hệ thống lập hay người dùng thêm, bớt |

#### Kết quả kiểm tra của TSK (`TaskCheckResult`)

Nơi lưu: `.sdlc/stages/S5/checks/TSK-<nnn>/<số>.yaml`. Thành phần quản lý: CMP-25. Đầu ra của API-09.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `task` | code | M |  | TSK |
| `commit` | commit | M |  | Commit được kiểm |
| `checkType` | enum[build, unit_test, lint, api_contract, migration, sast, secrets, dependencies] | M |  | Loại kiểm tra |
| `tool` | string | M |  | Công cụ |
| `outcome` | enum[pass, fail, not_run] | M |  | Kết quả |
| `findings` | list:ToolFinding | M |  | Phát hiện |
| `coveragePercent` | decimal | O | 0..100, một chữ số thập phân; khi ToolConfig có coverageReport | Tỷ lệ phủ dòng |

#### Kết quả review của TSK (`TaskReview`)

Nơi lưu: `.sdlc/stages/S5/reviews/TSK-<nnn>.yaml`. Thành phần quản lý: CMP-25. Lần review gần nhất của tác tử review trên nhánh TSK; ghi đè ở mỗi lần review.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `task` | code | M |  | TSK |
| `commit` | commit | M |  | Commit đầu nhánh TSK được review |
| `runId` | string | M |  | Lần chạy của tác tử review |
| `flags` | list:TaskFlag | M |  | Điểm gắn cờ |

#### Điểm gắn cờ của review TSK (`TaskFlag`)

Nơi lưu: Trong TaskReview. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `check` | code | M | Mã CHK loại Gắn cờ của giai đoạn 5 | Kiểm tra |
| `file` | path | O |  | Tệp |
| `line` | integer | O | Từ 1 | Dòng |
| `content` | text | M |  | Nội dung |

#### Phát hiện của công cụ (`ToolFinding`)

Nơi lưu: Trong TaskCheckResult và ScanRun. Thành phần quản lý: CMP-18.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `level` | enum[note, warning, error] | M | error là mức "cao" (BR-S5-24) | Mức theo SARIF |
| `location` | string | O |  | Vị trí |
| `description` | text | M |  | Mô tả |

#### Cấu hình công cụ kiểm tra (`ToolConfig`)

Nơi lưu: `.sdlc/project/tools.yaml`. Thành phần quản lý: CMP-25. Dùng chung cho API-09, API-11, API-12.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `checkType` | string | M | Như TaskCheckResult.checkType, hoặc load_test, active_scan | Loại kiểm tra |
| `tool` | string | O | Mặc định tên tệp của tham số đầu của lệnh | Tên công cụ |
| `command` | list:string | M | Danh sách tham số, không qua trình thông dịch lệnh | Lệnh chạy |
| `cwd` | path | M | Tương đối so với gốc repo | Thư mục chạy |
| `timeoutSeconds` | integer | M | 1..86.400 | Thời gian chờ |
| `resultMode` | enum[exit_code, sarif, junit, json_map] | M |  | Cách đọc kết quả |
| `reportPath` | path | O | Bắt buộc khi resultMode khác exit_code và lệnh không có {report} (báo cáo ở thư mục tạm) | Tệp báo cáo |
| `highLevel` | string | O | Tên mức trong thang của công cụ (info, low, medium, high, critical và tên đồng nghĩa) hoặc mức SARIF (note, warning, error); 1 đến 40 ký tự A-Z, a-z, 0-9, _, -; mặc định error; bắt buộc với sast, secrets, dependencies | Mức được coi là "cao" |
| `jsonPath` | string | O | Với json_map; khóa cách nhau bằng dấu chấm, trống thì gốc là mảng | Vị trí mảng khác biệt |
| `coverageReport` | path | O | Tương đối so với gốc repo; tệp json-summary của Istanbul (total.lines.pct) | Tệp tóm tắt độ phủ |
<!-- GEN:ENTITIES:END -->

"Thay đổi mã" của SRS-05 không lưu thành tệp: nó được đọc từ lịch sử git của nhánh chính (commit, tệp đã đổi, mã ghi ở thông điệp và trong tệp test) qua hàm `codeChanges(task)`.

## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Kế hoạch công việc -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: tác tử lập kế hoạch của đợt
    ChuaDuyet --> ChuaDuyet: sửa phần tổng quan, sửa, gộp, tách, sắp lại TSK, sửa bước thực hiện
    ChuaDuyet --> DaDuyet: trưởng nhóm kỹ thuật duyệt, mọi FR của đợt có TSK, phủ thiết kế 100,0 %, phụ thuộc không tạo vòng
    DaDuyet --> DangSuaDoi: mở bản sửa đổi kèm lý do
    DangSuaDoi --> DaDuyet: bản sửa đổi được duyệt, số bản tăng 1
    DangSuaDoi --> DaDuyet: bản sửa đổi bị hủy, số bản giữ nguyên
```

`WorkPlan.status` nhận `draft`, `approved`, `revising` ứng với ba trạng thái trên.

<!-- sdlc:diagram type=state ref=TSK -->
```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> SanSang: kế hoạch hoặc bản sửa đổi được duyệt
    SanSang --> DangLam: giao việc
    DangLam --> ChoNhan: tác tử xong, đã có kết quả kiểm tra và review
    ChoNhan --> DangLam: trả lại kèm lý do
    ChoNhan --> DaNhan: lập trình viên nhận, gộp nhánh thành công
    Moi --> KhongApDung: bị gộp hoặc bị bỏ trước khi duyệt
    SanSang --> KhongApDung: bị gộp hoặc bị bỏ trong bản sửa đổi được duyệt
```

`Task.status` được lưu trong tệp TSK vì mỗi lần chuyển là một sự kiện có người thực hiện; mỗi lần chuyển là một commit với `Sdlc-Task`. Bảng chuyển hợp lệ đúng như sơ đồ; chuyển khác bị từ chối với ERR-DOC-01. `Task.needsReview` là một dấu độc lập với trạng thái (FR-S5-22): nó không đổi `status` và chỉ chặn việc giao TSK.

## 5. Quy tắc và thuật toán

### 5.1. Kế hoạch triển khai chi tiết (FR-S5-01, FR-S5-02, FR-S5-17 đến FR-S5-20, BR-S5-22, BR-S5-25 đến BR-S5-27)

Lập kế hoạch. Tác tử `plan` ghi `plan.json` gồm: `approach`, `buildOrder`, `milestones`, `risks` và danh sách TSK; mỗi TSK có `description`, `layer`, `milestone`, `cmp`, `frCodes`, `defCodes`, `designRefs`, `dependsOn`, `steps`, `doneCriteria`. CMP-25 kiểm `plan.json` theo lược đồ, kiểm mọi mã và mọi phần tử của `designRefs` tồn tại trong chỉ mục của CMP-03, rồi tạo tệp kế hoạch ở `draft` với `version = 1`, `baselineCommit` là commit đầu nhánh chính lúc chạy tác tử, và các tệp TSK ở `new`. `plan.json` sai lược đồ thì lần chạy kết thúc ở trạng thái lỗi và không tạo tệp nào.

Một phần tử của `designRefs` là một trong bốn dạng: tên thực thể trong `entities.yaml`, `operationId` của một điểm cuối trong `openapi.yaml`, mã SCR, mã API. Lớp của TSK (BR-S5-25) không ràng buộc dạng của `designRefs`: một TSK lớp `backend` được khai báo cả thực thể lẫn điểm cuối.

`saveTasks(planId, tasks)` và `saveWorkPlan(planId, ...)` ghi thẳng vào tệp kế hoạch và tệp TSK khi kế hoạch ở `draft`; khi kế hoạch ở `revising` chúng ghi vào tệp nháp của bản sửa đổi (mục 5.8); khi kế hoạch ở `approved` chúng bị từ chối với ERR-S5-10. Gộp: các TSK bị gộp chuyển `not_applicable`, TSK nhận gộp nhận hợp của `frCodes`, `designRefs` và nối `steps` theo thứ tự, đánh lại `order`. Tách: TSK mới được cấp mã, TSK cũ giữ mã. Mã TSK không tái sử dụng.

Bảng phủ thiết kế, `planCoverage(plan)` (FR-S5-20, BR-S5-26):

1. Tập mục thiết kế của đợt: với mỗi FR trong `frCodes`, lấy từ chỉ mục của CMP-03 các SCR và API mà FR liên kết xuống; các điểm cuối có `x-fr` chứa FR đó; các thực thể mà những điểm cuối đó tham chiếu ở đầu vào hoặc đầu ra, đi theo `$ref` một mức. Bỏ phần tử trùng.
2. Với mỗi mục: `tasks` là các TSK của kế hoạch không ở `not_applicable` có mục trong `designRefs`; `earlier` là các TSK `accepted` của đợt khác có mục trong `designRefs`; `deferred` là dòng của mục trong `WorkPlan.deferred`.
3. Mục được phủ khi một trong ba danh sách trên không rỗng. `coveragePercent` = số mục được phủ ÷ tổng số mục × 100, làm tròn 1 chữ số thập phân; đợt không có mục thiết kế nào thì bằng 100,0.

Hàm không gọi mô hình và chỉ đọc tệp ở commit hiện tại, nên hai lần chạy trên cùng một commit cho cùng kết quả (NFR-11). `getWorkPlan` trả kế hoạch kèm bảng này, tiến độ (mục 5.9) và `warnings`: các TSK có hơn 10 bước hoặc hơn 15 tệp dự kiến khác nhau trong `steps[].files` (BR-S5-27; hai ngưỡng là hằng số cấu hình của gói, Open item 58).

`approveWorkPlan` kiểm theo thứ tự:

1. Mỗi FR trong `WorkPlan.frCodes` có ít nhất một TSK không ở `not_applicable`; mỗi TSK có ít nhất một FR hoặc một DEF và một CMP tồn tại; đồ thị `dependsOn` không có vòng (sắp xếp tô-pô bằng thuật toán Kahn; còn đỉnh thừa thì có vòng). Không đạt: ERR-S5-07 kèm danh sách FR thiếu TSK hoặc vòng phụ thuộc.
2. Mỗi TSK không ở `not_applicable` có `layer` và ít nhất một phần tử trong `steps`, `order` liên tục từ 1; `buildOrder` chứa mọi `layer` đang dùng; `approach` và lý do của từng dòng `deferred` đúng độ dài; `coveragePercent` bằng 100,0. Không đạt: ERR-S5-08 kèm danh sách mục chưa phủ, TSK hoặc trường.

Đạt: ghi người duyệt, `status = approved`, chuyển mọi TSK `new` sang `ready`, sinh lại `plans/<đợt>.md`, tất cả trong một commit. Khi kế hoạch ở `revising`, cùng thao tác này duyệt bản sửa đổi theo mục 5.8.

Bản đọc `plans/<đợt>.md` có các mục: phạm vi của đợt; cách tiếp cận; thứ tự xây theo lớp và các mốc; bảng TSK xếp theo thứ tự tô-pô; với mỗi TSK là bảng các bước; bảng phủ thiết kế; mục để lại; rủi ro và giả định; lịch sử bản sửa đổi.

### 5.2. Gói ngữ cảnh (FR-S5-03, FR-S5-14)

`buildContextPack(task)`:

1. Từ `frCodes`: mục của SRS khai báo từng FR; các BR, SCR, API, ERR mà FR liên kết xuống và mục khai báo chúng.
2. Từ `cmp`: mục của DDD thiết kế CMP đó; thực thể do CMP quản lý; điểm cuối có `x-cmp` là CMP đó; ADR ghi ở dòng của CMP.
3. Từ `defCodes`: tệp DEF và TC phát hiện lỗi.
4. Khi một SCR có mặt: `tokens.json`, dòng của SCR trong `screens.yaml` và ảnh chụp trạng thái `default`.
5. Mỗi mục ghi thành `ContextItem` kèm commit lúc lập. Người dùng thêm, bớt mục trên SCR-54; dòng sửa tay ghi `source`.

Gói ngữ cảnh được đóng băng lúc giao việc: lần giao lại sau khi trả lại dùng lại gói cũ, trừ khi người dùng bấm lập lại.

### 5.3. Giao TSK (FR-S5-04, FR-S5-05, FR-S5-16)

`assignTask(tsk)`, kiểm theo thứ tự: kế hoạch đã duyệt ít nhất một lần (ERR-S5-01); mọi TSK trong `dependsOn` ở `accepted` (ERR-S5-02); TSK có ít nhất một bước trong `steps`, không nằm trong `changedTasks` của bản sửa đổi chưa duyệt, và `needsReview` là false sau khi chạy `checkDesignDrift` của mục 5.8 (ERR-S5-09, BR-S5-08); mọi loại kiểm tra Chặn của BR-S5-23 đã có `ToolConfig` (ERR-S5-05); kết nối Claude và mô hình (ERR-AIC-01, ERR-AIC-04). Sau đó:

1. Tạo nhánh `tsk/<mã TSK>` từ commit đầu nhánh chính nếu chưa có, và cây làm việc phụ cho nhánh đó. Lần giao lại dùng lại nhánh.
2. Chuyển TSK sang `in_progress`.
3. Gọi `codeAgent.runTask` (API-08) qua bộ điều phối với loại tác tử `code`, đầu vào có `steps` của TSK theo thứ tự `order`. Skill `code-task` yêu cầu tác tử làm lần lượt từng bước và ghi vào diễn biến của lần chạy bước nào làm khác kế hoạch kèm lý do. Bộ điều phối không dùng khóa "một tác tử soạn": nhiều TSK không phụ thuộc nhau chạy song song được, mỗi TSK một cây làm việc.
4. Khi phiên kết thúc với trạng thái hoàn thành: kiểm mọi commit trên nhánh có thông điệp theo quy ước và không chạm `docs/`, `.sdlc/` (chạm thì các commit đó bị báo ở kết quả và TSK không sang được Chờ nhận); chạy `runTaskChecks`; chạy tác tử `review`; chuyển TSK sang `awaiting_accept`.

Quy ước commit (FR-S5-06): dòng đầu `<TSK>: <tóm tắt>`; dòng cuối `Refs: <FR hoặc DEF>[, <BR>...]`. TSK có `defCodes` phải có ít nhất một tệp test đổi và tệp đó chứa mã DEF (FR-S5-16). Mã BR trong unit test được nhận qua chuỗi khớp biểu thức mã trong tên test hoặc trong chú thích ngay trên test (FR-S5-07).

### 5.4. Kiểm tra của TSK (FR-S5-08 đến FR-S5-10, BR-S5-23, BR-S5-24)

`runTaskChecks(tsk)` chạy lần lượt từng `ToolConfig` trong cây làm việc của nhánh TSK qua `tools.run` (API-09) và ghi một `TaskCheckResult` cho mỗi loại:

| Loại kiểm tra | Chặn | Công cụ mặc định của dự án mẫu (ADR-016) | Cách đọc kết quả |
|---|---|---|---|
| `build` | Có | `npm run build` | Mã thoát |
| `unit_test` | Có | `vitest run --reporter=junit` | Tệp JUnit: số test không đạt bằng 0 |
| `lint` | Có | `eslint . --format sarif` | SARIF |
| `api_contract` | Có | Kiểm thử hợp đồng so điểm cuối đăng ký với `openapi.yaml` | Tệp JSON có ánh xạ: số khác biệt |
| `migration` | Có | So lược đồ tệp thực tế với `entities.yaml` | Tệp JSON có ánh xạ: số khác biệt |
| `sast` | Có | Semgrep | SARIF |
| `secrets` | Có | Gitleaks | SARIF: số phát hiện bằng 0 |
| `dependencies` | Có | OSV-Scanner | SARIF |

Với SARIF: không đạt khi có phát hiện ở mức `highLevel` của `ToolConfig` trở lên (mặc định `error`). Quá thời gian chờ hoặc không khởi chạy được: `not_run` và ERR-S5-05. Dự án khác cấu hình công cụ khác trên SCR-56; lõi chỉ biết lệnh, cách đọc và ngưỡng.

### 5.5. Nhận và trả lại (FR-S5-15)

`acceptTask(tsk)`: người gọi giữ vai trò Lập trình viên; TSK ở `awaiting_accept`; kết quả kiểm tra gần nhất được chạy trên đúng commit đầu nhánh TSK và mọi loại Chặn đều `pass` (ERR-S5-06). Gộp bằng `git.mergeTask` với thông điệp `<TSK>: merge` và dòng `Refs` gom từ các commit của nhánh; xung đột thì hủy gộp, TSK giữ Chờ nhận và trả ERR-S5-04. Thành công: ghi `mergeCommit`, chuyển `accepted`, gỡ cây làm việc phụ, xóa nhánh.

`returnTask(tsk, reason)`: lý do 10 đến 2.000 ký tự (ERR-S5-03); tăng `returnCount`; ghi `lastReturnReason`; chuyển về `in_progress`. Lần giao kế đưa lý do này vào đầu vào của API-08.

### 5.6. Truy vết FR tới mã nguồn (FR-S5-12)

`getCodeTrace(phase)`: với mỗi FR của pha: các TSK có FR trong `frCodes`; các tệp đã đổi trong commit gộp của các TSK đó; các test có mã FR hoặc mã BR của FR. FR chưa có TSK `accepted` được đánh dấu. Dữ liệu đọc từ lịch sử git theo dòng `Sdlc-Task` và `Refs`.

### 5.7. Quyền riêng

| Thao tác | Quyền |
|---|---|
| Sửa kế hoạch, mở, sửa và hủy bản sửa đổi, giao TSK, chạy kiểm tra, cấu hình công cụ | Người soạn |
| Duyệt kế hoạch và duyệt bản sửa đổi | Người ký giữ vai trò ký Trưởng nhóm kỹ thuật của cổng 5 |
| Nhận, trả lại TSK; xác nhận đã rà TSK | Người ký giữ vai trò ký Lập trình viên hoặc Trưởng nhóm kỹ thuật của cổng 5 |

### 5.8. Bản sửa đổi và dấu cần rà lại (FR-S5-21, FR-S5-22)

`openPlanRevision(planId, reason)`: kế hoạch phải ở `approved` và lý do dài 10 đến 5.000 ký tự, nếu không thì ERR-S5-10. Hệ thống chuyển kế hoạch sang `revising` và tạo tệp nháp `plans/<đợt>.revision.yaml` chứa lý do, người mở, thời điểm mở, bản sao phần tổng quan và danh sách TSK thay đổi (ban đầu rỗng).

Trong lúc `revising`, `saveWorkPlan` và `saveTasks` chỉ ghi vào tệp nháp; tệp kế hoạch và tệp TSK chưa đổi. Quy tắc theo trạng thái hiện tại của TSK:

| Trạng thái TSK | Được làm trong bản sửa đổi |
|---|---|
| (TSK mới) | Thêm; mã được cấp khi bản sửa đổi được duyệt |
| `new`, `ready` | Sửa mọi thuộc tính, gộp, tách, bỏ |
| `in_progress`, `awaiting_accept` | Chỉ sửa `steps`; có hiệu lực từ lần giao kế |
| `accepted`, `not_applicable` | Không sửa được: ERR-S5-10 |

Mỗi TSK được thêm, sửa hoặc bỏ được ghi vào `changedTasks`; các TSK này không giao được cho tới khi bản sửa đổi được duyệt hoặc bị hủy (ERR-S5-09). TSK khác vẫn giao, nhận, trả lại như thường.

Duyệt bản sửa đổi là `approveWorkPlan` chạy trên nội dung sau khi áp tệp nháp, với đúng hai nhóm kiểm tra của mục 5.1. Đạt: trong một commit, hệ thống áp tệp nháp vào tệp kế hoạch và các tệp TSK, cấp mã cho TSK mới và chuyển chúng sang `ready`, chuyển TSK bị bỏ sang `not_applicable`, tăng `version` thêm 1, thêm một `PlanRevision` có `number` bằng `version` mới, gỡ `needsReview` của các TSK trong `changedTasks`, xóa tệp nháp, sinh lại bản đọc và chuyển kế hoạch về `approved`. `cancelPlanRevision` xóa tệp nháp và chuyển kế hoạch về `approved`; `version` không đổi.

Dấu cần rà lại được gắn ở hai thời điểm:

1. Khi một CR chuyển sang Đã duyệt, CMP-10 phát sự kiện `cr.approved` kèm danh sách tác động. CMP-25 xét mọi TSK không ở `accepted` và `not_applicable` của mọi kế hoạch: TSK có `frCodes`, `defCodes`, mã BR mà các FR đó liên kết xuống, hoặc mã SCR, mã API trong `designRefs` trùng với một mã trong danh sách tác động thì nhận `needsReview = true` và thêm vào `reviewCauses` một dòng dạng `<mã CR>: <mã bị đổi>`.
2. `checkDesignDrift(plan)`, chạy trong `assignTask` và khi mở SCR-53: với mỗi TSK như trên, so mã băm nội dung của mục tài liệu khai báo từng mã trong `frCodes` và từng phần tử của `designRefs` ở commit hiện tại của nhánh chính với cùng mục đó ở `baselineCommit` (mã băm theo mục của CMP-03; thực thể và điểm cuối so theo khối của chúng trong `entities.yaml` và `openapi.yaml`). Khác nhau thì gắn dấu với nguyên nhân `<mã hoặc mục>: đổi sau commit cơ sở`. Sau đó ghi `baselineCommit` bằng commit vừa đối chiếu. Cách này bắt cả thay đổi không đi qua CR.

`confirmTaskReview(tsk)` đặt `needsReview = false` và xóa `reviewCauses`; người gọi và thời điểm được ghi vào dòng `Sdlc-Task` của commit và vào lưu vết (NFR-15). TSK cần sửa nội dung thì sửa qua bản sửa đổi.

### 5.9. Tiến độ theo kế hoạch (FR-S5-23)

`planProgress(plan)`, trả trong `getWorkPlan`: một dòng cho mỗi lớp theo thứ tự `buildOrder` và một dòng cho mỗi mốc, mỗi dòng có số TSK theo từng `status`, số TSK `ready` còn ít nhất một TSK trong `dependsOn` chưa `accepted`, và số TSK có `needsReview`. Số liệu tính từ tệp TSK ở commit hiện tại; không lưu riêng.

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 5** | | | | | | | | |
| `GET /projects/{projectId}/s5/plans` | `listWorkPlans` | Kế hoạch công việc theo đợt | SCR-53 | FR-S5-01 | CMP-25 |  | `WorkPlan[]` |  |
| `GET /projects/{projectId}/s5/plans/{planId}` | `getWorkPlan` | Kế hoạch triển khai chi tiết của đợt kèm bảng phủ thiết kế và tiến độ | SCR-53 | FR-S5-18, FR-S5-20, FR-S5-23 | CMP-25 |  | `{plan:WorkPlan!, tasks:list:Task!, coverage:list:object!, coveragePercent:decimal!, progress:list:object!, warnings:list:object!, revision:object}` |  |
| `PUT /projects/{projectId}/s5/plans/{planId}` | `saveWorkPlan` | Sửa phần tổng quan và mục thiết kế để lại của kế hoạch | SCR-53 | FR-S5-18, FR-S5-20, FR-S5-21 | CMP-25 | `{approach:text!, buildOrder:list:string!, milestones:list:string, risks:text, deferred:list:DeferredItem}` | `WorkPlan` | ERR-S5-08, ERR-S5-10 |
| `POST /projects/{projectId}/s5/plans/{planId}/approve` | `approveWorkPlan` | Duyệt kế hoạch công việc hoặc bản sửa đổi đang mở | SCR-53 | FR-S5-17, FR-S5-20, FR-S5-21 | CMP-25 |  | `WorkPlan` | ERR-S5-07, ERR-S5-08, ERR-PRJ-05 |
| `POST /projects/{projectId}/s5/plans/{planId}/revisions` | `openPlanRevision` | Mở bản sửa đổi của kế hoạch đã duyệt | SCR-53 | FR-S5-21 | CMP-25 | `{reason:text!}` | `WorkPlan` | ERR-S5-10 |
| `DELETE /projects/{projectId}/s5/plans/{planId}/revisions/current` | `cancelPlanRevision` | Hủy bản sửa đổi chưa duyệt | SCR-53 | FR-S5-21 | CMP-25 |  | `WorkPlan` | ERR-S5-10 |
| `GET /projects/{projectId}/s5/tasks` | `listTasks` | Bảng TSK | SCR-53 | FR-S5-01, FR-S5-15 | CMP-25 | `{planId:string, status:string}` | `Task[]` |  |
| `PUT /projects/{projectId}/s5/tasks` | `saveTasks` | Sửa, gộp, tách, sắp lại TSK và bước thực hiện, trước khi duyệt hoặc trong bản sửa đổi | SCR-53 | FR-S5-02, FR-S5-19, FR-S5-21 | CMP-25 | `{planId:string!, tasks:list:object!}` | `{tasks:list:Task!, created:list:string!}` | ERR-S5-07, ERR-S5-10 |
| `GET /projects/{projectId}/s5/tasks/{tsk}` | `getTask` | Chi tiết TSK, bước thực hiện, gói ngữ cảnh, kết quả kiểm tra | SCR-54 | FR-S5-03, FR-S5-11, FR-S5-14, FR-S5-19 | CMP-25 |  | `{task:Task!, context:ContextPack!, checks:list:TaskCheckResult!, review:TaskReview, changes:list:object!, pendingRevision:integer}` |  |
| `PUT /projects/{projectId}/s5/tasks/{tsk}/context` | `editContextPack` | Thêm, bớt mục của gói ngữ cảnh trước khi giao | SCR-54 | FR-S5-03, FR-S5-14 | CMP-25 | `{add:list:object, remove:list:object}` | `ContextPack` |  |
| `POST /projects/{projectId}/s5/tasks/{tsk}/assign` | `assignTask` | Giao TSK cho tác tử code qua API-08 | SCR-54 | FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16, FR-S5-19, FR-S5-22 | CMP-25 |  | `AgentRun` | ERR-S5-01, ERR-S5-02, ERR-S5-09, ERR-AIC-01, ERR-AIC-04, ERR-AIC-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/checks` | `runTaskChecks` | Chạy các kiểm tra của TSK qua API-09 | SCR-54 | FR-S5-08, FR-S5-09, FR-S5-10 | CMP-25 |  | `{results:list:TaskCheckResult!}` | ERR-S5-05, ERR-AIC-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/accept` | `acceptTask` | Nhận TSK: gộp nhánh vào nhánh chính | SCR-54 | FR-S5-05, FR-S5-06, FR-S5-15 | CMP-25 |  | `Task` | ERR-S5-04, ERR-S5-06, ERR-AIC-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/return` | `returnTask` | Trả lại TSK kèm lý do | SCR-54 | FR-S5-15 | CMP-25 | `{reason:text!}` | `Task` | ERR-S5-03 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/confirm-review` | `confirmTaskReview` | Xác nhận đã rà TSK mang dấu cần rà lại | SCR-54 | FR-S5-22 | CMP-25 |  | `Task` |  |
| `GET /projects/{projectId}/s5/trace` | `getCodeTrace` | Mỗi FR: các TSK, tệp mã nguồn, unit test | SCR-55 | FR-S5-12 | CMP-25 | `{phase:integer}` | `{rows:list:object!}` |  |
| `GET /projects/{projectId}/s5/tools` | `getToolConfig` | Cấu hình công cụ kiểm tra | SCR-56 | FR-S5-10 | CMP-25 |  | `{tools:list:ToolConfig!, isDefault:boolean!, missingBlocking:list:string!}` |  |
| `PUT /projects/{projectId}/s5/tools` | `saveToolConfig` | Lưu cấu hình công cụ kiểm tra | SCR-56 | FR-S5-10 | CMP-25 | `{tools:list:ToolConfig!}` | `{tools:list:ToolConfig!, missingBlocking:list:string!}` |  |
| `POST /projects/{projectId}/s5/tools/test` | `testToolConfig` | Chạy thử một cấu hình công cụ kiểm tra | SCR-56 | FR-S5-10 | CMP-25 | `{tool:ToolConfig!}` | `{tool:string!, outcome:enum[pass, fail, not_run]!, exitCode:integer, findings:list:ToolFinding!, durationMs:integer!, reason:string, output:text!, via:enum[direct, node, cmd]}` | ERR-AIC-06 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự

<!-- sdlc:diagram type=sequence ref=UC-15.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    actor TN as Trưởng nhóm kỹ thuật
    ND->>Web: Chọn FR của đợt, bấm lập kế hoạch trên SCR-53
    Web->>API: startRun(stage 5, plan)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP25: plan.json gồm phần tổng quan, TSK và bước thực hiện
    CMP25->>CMP03: kiểm mã và mục thiết kế tồn tại
    CMP25->>CMP02: commit kế hoạch và các tệp TSK
    ND->>Web: Xem bảng phủ thiết kế và tiến độ
    Web->>API: getWorkPlan
    API->>CMP25: planCoverage, planProgress
    ND->>Web: Sửa phần tổng quan, ghi mục để lại
    Web->>API: saveWorkPlan
    ND->>Web: Sửa, gộp, tách, sắp lại TSK, sửa bước thực hiện
    Web->>API: saveTasks
    TN->>Web: Bấm duyệt
    Web->>API: approveWorkPlan
    API->>CMP25: kiểm FR có TSK, phụ thuộc không tạo vòng, TSK có lớp và bước, phủ thiết kế 100,0 %
    alt FR thiếu TSK hoặc phụ thuộc tạo vòng
        CMP25-->>API: ERR-S5-07
    else còn mục chưa phủ, TSK thiếu lớp hoặc thiếu bước
        CMP25-->>API: ERR-S5-08
    else
        CMP25->>CMP02: commit kế hoạch Đã duyệt, TSK sang Sẵn sàng, bản đọc Markdown
    end
```

<!-- sdlc:diagram type=sequence ref=UC-15.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Mở TSK trên SCR-54, xem gói ngữ cảnh, bấm giao việc
    Web->>API: assignTask(tsk)
    API->>CMP25: assignTask
    alt kế hoạch chưa duyệt hoặc TSK phụ thuộc chưa Đã nhận
        CMP25-->>API: ERR-S5-01 hoặc ERR-S5-02
    else TSK thiếu bước, cần rà lại hoặc nằm trong bản sửa đổi chưa duyệt
        CMP25-->>API: ERR-S5-09
    else
        CMP25->>CMP02: tạo nhánh tsk và cây làm việc phụ
        CMP25->>CMP06: startRun(code) với các bước thực hiện và gói ngữ cảnh
        CMP06->>CMP07: runSession trong cây làm việc của nhánh TSK
        CMP07-->>CMP06: tác tử commit trên nhánh TSK
        CMP06->>CMP25: phiên kết thúc
        CMP25->>CMP18: tools.run cho từng loại kiểm tra
        CMP25->>CMP06: startRun(review) trên khác biệt của nhánh
        CMP25->>CMP02: commit kết quả kiểm tra, TSK sang Chờ nhận
    end
    CMP06-->>Web: tiến độ qua SSE
```

<!-- sdlc:diagram type=sequence ref=UC-15.3 -->
```mermaid
sequenceDiagram
    actor LT as Lập trình viên
    LT->>Web: Xem khác biệt, kết quả kiểm tra, điểm review trên SCR-54
    Web->>API: getTask
    alt nhận
        LT->>Web: Bấm Nhận
        Web->>API: acceptTask
        API->>CMP25: kiểm mọi kiểm tra Chặn đạt trên commit đầu nhánh
        alt còn kiểm tra Chặn không đạt
            CMP25-->>API: ERR-S5-06
        else
            CMP25->>CMP02: mergeTask vào nhánh chính
            alt xung đột
                CMP02-->>CMP25: ERR-S5-04, đã hủy gộp
            else
                CMP25->>CMP02: commit TSK Đã nhận, gỡ nhánh
            end
        end
    else trả lại
        LT->>Web: Nhập lý do, bấm Trả lại
        Web->>API: returnTask
        API->>CMP25: kiểm lý do (ERR-S5-03)
        CMP25->>CMP02: commit TSK về Đang làm, tăng số lần trả lại
    end
```

<!-- sdlc:diagram type=sequence ref=UC-15.4 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-55
    Web->>API: getCodeTrace(phase)
    API->>CMP25: getCodeTrace
    CMP25->>CMP02: log nhánh chính theo dòng Sdlc-Task và Refs
    CMP25->>CMP03: FR của pha và BR nối với FR
    CMP25-->>API: mỗi FR kèm TSK, tệp mã nguồn, unit test
    opt thiết kế không khả thi
        ND->>Web: Từ SCR-54, bấm tạo CR trên DDD hoặc SRS
        Web->>API: previewImpact, createCr
        API->>CMP10: createCr với mã FR hoặc CMP của TSK
        Note over CMP25: TSK giữ trạng thái; cổng 5 không nộp được khi cổng 2 hoặc 3 Mở lại
    end
```

<!-- sdlc:diagram type=sequence ref=UC-15.5 -->
```mermaid
sequenceDiagram
    actor TN as Trưởng nhóm kỹ thuật
    actor LT as Lập trình viên
    opt một CR được duyệt
        CMP10->>CMP25: cr.approved kèm danh sách tác động
        CMP25->>CMP02: commit dấu cần rà lại trên các TSK bị ảnh hưởng
    end
    alt TSK không cần sửa
        LT->>Web: Xem nguyên nhân trên SCR-54, bấm xác nhận đã rà
        Web->>API: confirmTaskReview
        API->>CMP25: gỡ dấu cần rà lại
    else kế hoạch cần đổi
        TN->>Web: Bấm mở bản sửa đổi trên SCR-53, nhập lý do
        Web->>API: openPlanRevision(reason)
        alt thiếu lý do hoặc đã có bản sửa đổi chưa duyệt
            CMP25-->>API: ERR-S5-10
        else
            CMP25->>CMP02: commit kế hoạch Đang sửa đổi và tệp nháp
            TN->>Web: Thêm, sửa, bỏ TSK và bước thực hiện
            Web->>API: saveTasks, saveWorkPlan
            API->>CMP25: ghi tệp nháp, từ chối sửa TSK Đã nhận (ERR-S5-10)
            alt duyệt
                TN->>Web: Bấm duyệt
                Web->>API: approveWorkPlan
                API->>CMP25: kiểm như lần duyệt đầu (ERR-S5-07, ERR-S5-08)
                CMP25->>CMP02: commit áp bản sửa đổi, số bản tăng 1, TSK mới sang Sẵn sàng
            else hủy
                TN->>Web: Bấm hủy bản sửa đổi
                Web->>API: cancelPlanRevision
                CMP25->>CMP02: commit xóa tệp nháp, kế hoạch về Đã duyệt
            end
        end
    end
```

## 8. Thực hiện các kiểm tra CHK-S5

Các CHK từ 03 đến 08 cần dữ liệu `task-checks`: bước thu thập chạy lại 8 loại kiểm tra trên commit đầu nhánh chính và ghi vào `.sdlc/stages/S5/checks/main/<commit>.yaml`.

| Mã | Loại | Cách thực hiện |
|---|---|---|
| CHK-S5-01 | Chặn | Duyệt các commit trên nhánh chính kể từ commit của lần ký cổng 5 gần nhất (hoặc từ commit `project.create`). Bỏ commit chỉ đổi tệp trong `docs/` và `.sdlc/` (BR-S5-21). Commit còn lại phải có mã TSK tồn tại ở dòng đầu hoặc dòng `Sdlc-Task`, và dòng `Refs` có ít nhất một FR hoặc DEF tồn tại |
| CHK-S5-02 | Chặn | Mỗi FR trong `frCodes` của kế hoạch của đợt có ít nhất một TSK `accepted` |
| CHK-S5-03 | Chặn | Kết quả `build` của commit hiện tại là `pass` |
| CHK-S5-04 | Chặn | Kết quả `unit_test` và `lint` là `pass` |
| CHK-S5-05 | Chặn | Kết quả `api_contract` là `pass` (số khác biệt bằng 0) |
| CHK-S5-06 | Chặn | Kết quả `migration` là `pass` |
| CHK-S5-07 | Chặn | Kết quả `sast` và `dependencies` không có phát hiện ở mức `highLevel` trở lên |
| CHK-S5-08 | Chặn | Kết quả `secrets` có 0 phát hiện |
| CHK-S5-09 | Chặn | Với mỗi BR mà FR của đợt liên kết xuống: có ít nhất một tệp test ở commit hiện tại chứa mã BR. Thư mục test lấy từ `tools.yaml` (khóa `testGlobs`) |
| CHK-S5-10 | Gắn cờ | Trong khác biệt của đợt: tệp test bị xóa; dòng thêm chứa `.skip(`, `.only(`, `xit(`, `xdescribe(`, `@Disabled`, `@Ignore` hoặc mẫu do dự án khai báo |
| CHK-S5-11 | Gắn cờ | Điểm gắn cờ của tác tử `review` trên từng TSK, gom lại theo đợt |
| CHK-S5-12 | Thống kê | Số TSK theo trạng thái; số lần trả lại; số commit; số test; số phát hiện theo mức; `WorkPlan.version` trừ 1 là số bản sửa đổi; số dòng của `WorkPlan.deferred` |
| CHK-S5-13 | Chặn | Kế hoạch của đợt ở `approved` (không ở `revising`). Chạy `planCoverage` với điều kiện chặt hơn ở bước 2: `tasks` chỉ tính TSK `accepted`. Mỗi mục thiết kế không được phủ là một vi phạm ghi mục và loại mục |
| CHK-S5-14 | Gắn cờ | Với mỗi TSK `accepted` của đợt có ít nhất một đường dẫn trong `steps[].files`: các tệp đã đổi trong `mergeCommit` mà không nằm trong hợp của `steps[].files`. Đường dẫn so sau khi chuẩn hóa dấu phân cách; mỗi tệp là một điểm gắn cờ |

Tầng mà cổng 5 chịu trách nhiệm trong CHK-COR-04: TSK liên kết lên FR (hoặc DEF) và CMP.

## 9. Tích hợp

API-08: hợp đồng `codeAgent.runTask` trong [integrations.yaml](api/integrations.yaml). Từ bản 0.2, đầu vào có thêm `steps` là các bước thực hiện của TSK (FR-S5-19). Biến môi trường của tiến trình tác tử theo danh sách cho phép ở mục 5.7 của DDD-00; `Environment.secretRef` và mọi bí mật của môi trường không bao giờ nằm trong gói ngữ cảnh. Thời gian chờ, gọi lại và mã lỗi như API-01.

API-09: hợp đồng `tools.run`. Lệnh trong `tools.yaml` là danh sách tham số; ký tự `{ref}` và `{report}` trong tham số được thay bằng commit và đường dẫn tệp báo cáo. Lệnh chạy với thư mục làm việc nằm trong repo; đường dẫn `cwd` thoát ra ngoài repo bị từ chối khi lưu cấu hình.
