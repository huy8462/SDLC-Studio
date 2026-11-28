# DDD-05. Gói giai đoạn 5: lập trình

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-05 |
| Phiên bản | 0.1 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.md) bản 0.1 |
| SRS nguồn | [SRS-05](../SRS/SRS-05-lap-trinh.md), đã ký 28/11/2026 |
| Thành phần | CMP-25 (`packages/stages/s5`) |

## Bảng ghi nhận thay đổi

| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |

## 1. Phạm vi

Thiết kế CMP-25, thực hiện 17 FR của nhóm S5, 12 kiểm tra CHK-S5, 4 UC từ UC-15.1 đến UC-15.4 và hai tích hợp API-08, API-09. Gói bắt đầu được xây ở Pha 3; chi tiết gọi công cụ ngoài được rà lại bằng CR khi tới pha (mục 1.4 của DDD tổng quan).

## 2. Đăng ký với lõi

### 2.1. Sản phẩm của giai đoạn

Sản phẩm của giai đoạn 5 là mã nguồn của dự án, nằm ngoài `docs/` và `.sdlc/`. Giai đoạn không có tài liệu văn bản được ký; "tài liệu của cổng 5" theo nghĩa của BR-COR-04 là toàn bộ cây mã nguồn ngoài `docs/` và `.sdlc/`. Hồ sơ của giai đoạn nằm ở `.sdlc/stages/S5/`: `plans/`, `tasks/`, `context/`, `checks/`. Cấu hình công cụ ở `.sdlc/project/tools.yaml`.

Mã TSK được khai báo bằng tệp `tasks/TSK-<nnn>.yaml`; gói đăng ký bộ nạp để chỉ mục của CMP-03 thấy TSK như một tầng của chuỗi truy vết, với liên kết lên `frCodes`, `defCodes` và `cmp`.

### 2.2. Tác tử

| Loại | Skill | Đầu vào | Được ghi | Đơn vị commit | Điều kiện trước |
|---|---|---|---|---|---|
| `plan` | `skills/work-plan` | DDD, bảng gán, FR của đợt, DEF được chọn sửa | `plans/<đợt>.yaml`, `tasks/` qua tệp trung gian `plan.json` | Tài liệu | Cổng 3 và cổng 4 Đã ký |
| `code` | `skills/code-task` | Gói ngữ cảnh của TSK, lý do trả lại gần nhất | Cây làm việc của nhánh `tsk/<mã TSK>`, ngoài `docs/` và `.sdlc/` | TSK (tác tử tự commit trên nhánh của TSK) | Mục 5.3 |
| `review` | `skills/review-task` | Khác biệt của nhánh TSK so với nhánh chính, mô tả TSK | `review.json` | (không commit) | Sau khi kiểm tra của TSK chạy xong |

Tác tử `plan` không ghi trực tiếp vào `.sdlc/`: nó ghi `plan.json` trong cây làm việc của lần chạy; CMP-25 kiểm lược đồ rồi tạo tệp kế hoạch và tệp TSK, cấp mã TSK qua `counters.yaml`. Tác tử `code` là ngoại lệ duy nhất của quy tắc "lõi commit thay tác tử": nó commit trên nhánh riêng của TSK, và lõi là bên duy nhất gộp nhánh đó vào nhánh chính (BR-S5-05, ADR-007).

## 3. Mô hình dữ liệu

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-05 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    WorkPlan }o--|| User : approvedBy
    ContextPack }o--o{ ContextItem : items
    TaskCheckResult }o--o{ ToolFinding : findings
    Task
    ToolConfig
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Kế hoạch công việc (`WorkPlan`)

Nơi lưu: `.sdlc/stages/S5/plans/<đợt>.yaml`. Thành phần quản lý: CMP-25.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `batch` | string | M | Duy nhất | Đợt |
| `frCodes` | list:code | M | Ít nhất 1 | FR của đợt |
| `approvedBy` | ref:User | O |  | Người duyệt |
| `approvedAt` | datetime | O |  | Thời điểm duyệt |

#### TSK (`Task`)

Nơi lưu: `.sdlc/stages/S5/tasks/TSK-<nnn>.yaml`. Thành phần quản lý: CMP-25. Tầng TSK của chuỗi truy vết.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | string | M | `^TSK-[0-9]{3,}$`; không cấp lại | Mã |
| `batch` | string | M |  | Đợt |
| `description` | text | M |  | Mô tả |
| `cmp` | code | M | CMP tồn tại | Thành phần |
| `frCodes` | list:code | O | Ít nhất 1 FR hoặc 1 DEF | FR liên quan |
| `defCodes` | list:code | O |  | DEF liên quan |
| `dependsOn` | list:code | O | Không tạo thành vòng (ERR-S5-07) | TSK phụ thuộc |
| `doneCriteria` | text | M |  | Điều kiện hoàn thành |
| `status` | enum[new, ready, in_progress, awaiting_accept, accepted, not_applicable] | M |  | Trạng thái |
| `branch` | string | O | `tsk/<mã>` | Nhánh |
| `returnCount` | integer | M | Mặc định 0 | Số lần trả lại |
| `lastReturnReason` | text | O |  | Lý do trả lại gần nhất |
| `mergeCommit` | commit | O | Có khi accepted | Commit gộp nhánh |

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
| `command` | list:string | M | Danh sách tham số, không qua trình thông dịch lệnh | Lệnh chạy |
| `cwd` | path | M | Tương đối so với gốc repo | Thư mục chạy |
| `timeoutSeconds` | integer | M | 1..86.400 | Thời gian chờ |
| `resultMode` | enum[exit_code, sarif, json_map] | M |  | Cách đọc kết quả |
| `reportPath` | path | O | Bắt buộc khi resultMode khác exit_code | Tệp báo cáo |
| `highLevel` | string | O | Mặc định error | Mức được coi là "cao" |
<!-- GEN:ENTITIES:END -->

"Thay đổi mã" của SRS-05 không lưu thành tệp: nó được đọc từ lịch sử git của nhánh chính (commit, tệp đã đổi, mã ghi ở thông điệp và trong tệp test) qua hàm `codeChanges(task)`.

## 4. Trạng thái

<!-- sdlc:diagram type=state ref=Kế hoạch công việc -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: tác tử lập kế hoạch của đợt
    ChuaDuyet --> ChuaDuyet: sửa, gộp, tách, sắp lại TSK
    ChuaDuyet --> DaDuyet: trưởng nhóm kỹ thuật duyệt, mọi FR của đợt có TSK, phụ thuộc không tạo vòng
```

<!-- sdlc:diagram type=state ref=TSK -->
```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> SanSang: kế hoạch được duyệt
    SanSang --> DangLam: giao việc
    DangLam --> ChoNhan: tác tử xong, đã có kết quả kiểm tra và review
    ChoNhan --> DangLam: trả lại kèm lý do
    ChoNhan --> DaNhan: lập trình viên nhận, gộp nhánh thành công
    Moi --> KhongApDung: bị gộp hoặc bị bỏ trước khi duyệt
```

`Task.status` được lưu trong tệp TSK vì mỗi lần chuyển là một sự kiện có người thực hiện; mỗi lần chuyển là một commit với `Sdlc-Task`. Bảng chuyển hợp lệ đúng như sơ đồ; chuyển khác bị từ chối với ERR-DOC-01.

## 5. Quy tắc và thuật toán

### 5.1. Kế hoạch (FR-S5-01, FR-S5-02, FR-S5-17, BR-S5-22)

`saveTasks(planId, tasks)` chỉ được gọi khi kế hoạch chưa duyệt. Gộp: các TSK bị gộp chuyển `not_applicable`, TSK nhận gộp nhận hợp của `frCodes`. Tách: TSK mới được cấp mã, TSK cũ giữ mã. Mã TSK không tái sử dụng.

`approveWorkPlan` kiểm: mỗi FR trong `WorkPlan.frCodes` có ít nhất một TSK không ở `not_applicable`; mỗi TSK có ít nhất một FR hoặc một DEF và một CMP tồn tại; đồ thị `dependsOn` không có vòng (sắp xếp tô-pô bằng thuật toán Kahn; còn đỉnh thừa thì có vòng). Không đạt: ERR-S5-07 kèm danh sách FR thiếu TSK hoặc vòng phụ thuộc. Đạt: ghi người duyệt, chuyển mọi TSK `new` sang `ready`.

### 5.2. Gói ngữ cảnh (FR-S5-03, FR-S5-14)

`buildContextPack(task)`:

1. Từ `frCodes`: mục của SRS khai báo từng FR; các BR, SCR, API, ERR mà FR liên kết xuống và mục khai báo chúng.
2. Từ `cmp`: mục của DDD thiết kế CMP đó; thực thể do CMP quản lý; điểm cuối có `x-cmp` là CMP đó; ADR ghi ở dòng của CMP.
3. Từ `defCodes`: tệp DEF và TC phát hiện lỗi.
4. Khi một SCR có mặt: `tokens.json`, dòng của SCR trong `screens.yaml` và ảnh chụp trạng thái `default`.
5. Mỗi mục ghi thành `ContextItem` kèm commit lúc lập. Người dùng thêm, bớt mục trên SCR-54; dòng sửa tay ghi `source`.

Gói ngữ cảnh được đóng băng lúc giao việc: lần giao lại sau khi trả lại dùng lại gói cũ, trừ khi người dùng bấm lập lại.

### 5.3. Giao TSK (FR-S5-04, FR-S5-05, FR-S5-16)

`assignTask(tsk)`, kiểm theo thứ tự: kế hoạch đã duyệt (ERR-S5-01); mọi TSK trong `dependsOn` ở `accepted` (ERR-S5-02); mọi loại kiểm tra Chặn của BR-S5-23 đã có `ToolConfig` (ERR-S5-05); kết nối Claude và mô hình (ERR-AIC-01, ERR-AIC-04). Sau đó:

1. Tạo nhánh `tsk/<mã TSK>` từ commit đầu nhánh chính nếu chưa có, và cây làm việc phụ cho nhánh đó. Lần giao lại dùng lại nhánh.
2. Chuyển TSK sang `in_progress`.
3. Gọi `codeAgent.runTask` (API-08) qua bộ điều phối với loại tác tử `code`. Bộ điều phối không dùng khóa "một tác tử soạn": nhiều TSK không phụ thuộc nhau chạy song song được, mỗi TSK một cây làm việc.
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
| Sửa kế hoạch, giao TSK, chạy kiểm tra, cấu hình công cụ | Người soạn |
| Duyệt kế hoạch | Người ký giữ vai trò ký Trưởng nhóm kỹ thuật của cổng 5 |
| Nhận, trả lại TSK | Người ký giữ vai trò ký Lập trình viên hoặc Trưởng nhóm kỹ thuật của cổng 5 |

## 6. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Giai đoạn 5** | | | | | | | | |
| `GET /projects/{projectId}/s5/plans` | `listWorkPlans` | Kế hoạch công việc theo đợt | SCR-53 | FR-S5-01 | CMP-25 |  | `WorkPlan[]` |  |
| `POST /projects/{projectId}/s5/plans/{planId}/approve` | `approveWorkPlan` | Duyệt kế hoạch công việc | SCR-53 | FR-S5-17 | CMP-25 |  | `WorkPlan` | ERR-S5-07, ERR-PRJ-05 |
| `GET /projects/{projectId}/s5/tasks` | `listTasks` | Bảng TSK | SCR-53 | FR-S5-01, FR-S5-15 | CMP-25 | `{planId:string, status:string}` | `Task[]` |  |
| `PUT /projects/{projectId}/s5/tasks` | `saveTasks` | Sửa, gộp, tách, sắp lại TSK trước khi duyệt | SCR-53 | FR-S5-02 | CMP-25 | `{planId:string!, tasks:list:Task!}` | `{tasks:list:Task!}` | ERR-S5-07 |
| `GET /projects/{projectId}/s5/tasks/{tsk}` | `getTask` | Chi tiết TSK, gói ngữ cảnh, kết quả kiểm tra | SCR-54 | FR-S5-03, FR-S5-11, FR-S5-14 | CMP-25 |  | `{task:Task!, context:ContextPack!, checks:list:TaskCheckResult!}` |  |
| `POST /projects/{projectId}/s5/tasks/{tsk}/assign` | `assignTask` | Giao TSK cho tác tử code qua API-08 | SCR-54 | FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16 | CMP-25 |  | `AgentRun` | ERR-S5-01, ERR-S5-02, ERR-AIC-01, ERR-AIC-04 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/checks` | `runTaskChecks` | Chạy các kiểm tra của TSK qua API-09 | SCR-54 | FR-S5-08, FR-S5-09, FR-S5-10 | CMP-25 |  | `TaskCheckResult` | ERR-S5-05 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/accept` | `acceptTask` | Nhận TSK: gộp nhánh vào nhánh chính | SCR-54 | FR-S5-05, FR-S5-06, FR-S5-15 | CMP-25 |  | `Task` | ERR-S5-04, ERR-S5-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/return` | `returnTask` | Trả lại TSK kèm lý do | SCR-54 | FR-S5-15 | CMP-25 | `{reason:text!}` | `Task` | ERR-S5-03 |
| `GET /projects/{projectId}/s5/trace` | `getCodeTrace` | Mỗi FR: các TSK, tệp mã nguồn, unit test | SCR-55 | FR-S5-12 | CMP-25 | `{phase:integer}` | `{rows:list:object!}` |  |
| `GET /projects/{projectId}/s5/tools` | `getToolConfig` | Cấu hình công cụ kiểm tra | SCR-56 | FR-S5-10 | CMP-25 |  | `ToolConfig[]` |  |
| `PUT /projects/{projectId}/s5/tools` | `saveToolConfig` | Lưu cấu hình công cụ kiểm tra | SCR-56 | FR-S5-10 | CMP-25 | `{tools:list:ToolConfig!}` | `{tools:list:ToolConfig!}` | ERR-S5-05 |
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
    CMP06->>CMP25: plan.json
    CMP25->>CMP02: commit kế hoạch và các tệp TSK
    ND->>Web: Sửa, gộp, tách, sắp lại TSK
    Web->>API: saveTasks
    TN->>Web: Bấm duyệt
    Web->>API: approveWorkPlan
    API->>CMP25: kiểm FR có TSK, phụ thuộc không tạo vòng
    alt không đạt
        CMP25-->>API: ERR-S5-07
    else
        CMP25->>CMP02: commit kế hoạch Đã duyệt, TSK sang Sẵn sàng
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
    else
        CMP25->>CMP02: tạo nhánh tsk và cây làm việc phụ
        CMP25->>CMP06: startRun(code) với gói ngữ cảnh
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
| CHK-S5-12 | Thống kê | Số TSK theo trạng thái; số lần trả lại; số commit; số test; số phát hiện theo mức |

Tầng mà cổng 5 chịu trách nhiệm trong CHK-COR-04: TSK liên kết lên FR (hoặc DEF) và CMP.

## 9. Tích hợp

API-08: hợp đồng `codeAgent.runTask` trong [integrations.yaml](api/integrations.yaml). Biến môi trường của tiến trình tác tử theo danh sách cho phép ở mục 5.7 của DDD-00; `Environment.secretRef` và mọi bí mật của môi trường không bao giờ nằm trong gói ngữ cảnh. Thời gian chờ, gọi lại và mã lỗi như API-01.

API-09: hợp đồng `tools.run`. Lệnh trong `tools.yaml` là danh sách tham số; ký tự `{ref}` và `{report}` trong tham số được thay bằng commit và đường dẫn tệp báo cáo. Lệnh chạy với thư mục làm việc nằm trong repo; đường dẫn `cwd` thoát ra ngoài repo bị từ chối khi lưu cấu hình.
