---
sdlc: 1
id: DDD-00
type: DDD
stage: 3
title: DDD-00. Lõi và nền tảng web
language: vi
version: "0.10"
---
# DDD-00. Lõi và nền tảng web

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-00 |
| Phiên bản | 0.10 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 29/11/2026; bản 0.2 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.3 theo yêu cầu thay đổi số 6 (kết quả phép thử rủi ro Pha 0), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 7 (kết quả chạy thử ở mốc M0.2), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.5 theo yêu cầu thay đổi số 9 (kết quả làm TSK-013, TSK-014), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.6 theo yêu cầu thay đổi số 10 (kết quả làm TSK-015 đến TSK-018), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.7 theo yêu cầu thay đổi số 11 (kết quả làm TSK-019 đến TSK-021), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.8 theo yêu cầu thay đổi số 12 (kết quả Pha 0), chủ sản phẩm duyệt ngày 30/11/2026; bản 0.9 theo yêu cầu thay đổi số 13 (kết quả Pha 1), chủ sản phẩm duyệt ngày 01/12/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) bản 0.7 |
| SRS nguồn | [SRS-00](../SRS/SRS-00-loi-va-nen-tang-web.vi.md), đã ký 28/11/2026 |
| Thành phần | CMP-01 đến CMP-20 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục giao diện web (CMP-16) | Thư viện thành phần giao diện Mantine đã được chủ sản phẩm xác nhận (đóng Open item 54); giao diện web xử lý lỗi tải dữ liệu bằng ERR-PRJ-06 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Mục 5.2; mục 5.6 (phần kết thúc); mục 5.7 | Lệnh git chạy với `core.longpaths=true`; dừng tác tử trên Windows bằng cách dừng cả cây tiến trình; bộ nối Claude chuẩn hóa đường dẫn về dạng dài, coi lệnh bị Claude Code từ chối quyền là lỗi, đọc `rate_limit_event`; ghi rõ vì sao `testConnection` chạy phiên thật | Yêu cầu thay đổi số 6: kết quả phép thử TSK-003, TSK-004 trên máy chủ sản phẩm | 0.3 |
| 0.3 | 29/11/2026 | Mục 5.1 (`allocateCode`); mục 5.3 (bộ chuyển nạp mã, dựng chỉ mục, mã mồ côi, tỷ lệ phủ) | `allocateCode` ghi `counters.yaml` bằng commit riêng ngay khi cấp mã; bộ chuyển nạp mã TSK có từ Pha 0; khoảng mã chỉ mở ra các mã có khai báo; mã mồ côi và tỷ lệ phủ tính liên kết khai báo ở cả hai đầu | Yêu cầu thay đổi số 7: kết quả chạy thử TSK-012 và các điểm lệch thiết kế của TSK-007, TSK-008, TSK-010 | 0.4 |
| 0.4 | 29/11/2026 | Mục 3.2 (`AuditRecord`); mục 5.13; mục 5.14; mục 5.17 | `AuditRecord` thêm `result` và `baseCommit`; bảng kiểm của `sdlc doctor` ghi rõ mục bắt buộc, phiên bản cần và mã thoát; lỗi đọc ghi `config.yaml` dùng SYS-01; dòng lưu vết đi vào commit qua phần ghi thêm của `commit`; chỉ 7 thao tác của NFR-15 có dòng lưu vết | Yêu cầu thay đổi số 9: kết quả làm TSK-013, TSK-014 | 0.5 |
| 0.5 | 29/11/2026 | Mục 3.2 (`User`); mục 5.5; mục 5.15; mục 6 (`completeSetup`, `exchangeToken`, mã lỗi của `updateProject`, `saveGateConfig`, `addUser`, `assignRoles`); sơ đồ UC-1.1 ở mục 7.1 | `User` thêm `email` không bắt buộc, `completeSetup` bỏ bắt buộc `email`; `exchangeToken` không cần phiên; tạo dự án không ghi dòng lưu vết, mã sai mẫu trả SYS-02, HEAD tách rời trả ERR-PRJ-04; ghi rõ bố cục `users.yaml`, lỗi lược đồ của `project.yaml`, `users.yaml`, chỉ ghi dòng `denied` cho thao tác thuộc NFR-15; thêm ERR-DOC-02 (409) cho 4 điểm cuối sửa cấu hình; `openapi.yaml` xếp mỗi mã lỗi vào đúng phản hồi HTTP | Yêu cầu thay đổi số 10: kết quả làm TSK-015 đến TSK-018 | 0.6 |
| 0.6 | 29/11/2026 | Mục 3.2 (thêm `DoctorCheck`); mục 5.16; mục 6 (`runDoctor`) | Thêm thực thể `DoctorCheck` làm đầu ra của `runDoctor`; giao diện web nạp biến CSS và lớp toàn cục của Mantine bằng tệp CSS sinh sẵn từ `docs/UIUX/tokens.json`, `MantineProvider` chạy với `withCssVariables` và `withGlobalClasses` bằng false, không dùng thuộc tính kiểu theo khung nhìn | Yêu cầu thay đổi số 11: kết quả làm TSK-019 đến TSK-021; tiêu đề CSP `default-src 'self'` chặn thẻ `<style>` mà Mantine chèn | 0.7 |
| 0.7 | 29/11/2026 | Mục 3.2 (`DocumentView`, `EvalRun`, `Section`); mục 5.1; mục 5.7; mục 5.9; mục 5.12; mục 5.16; mục 5.17; mục 6 (`saveConnection`, `testConnection`); sơ đồ UC-7.1 ở mục 7.7 | `DocumentView` thêm `source`, giao diện dựng Markdown; bộ nối Claude: thêm biến môi trường được truyền, kiểm tra kết nối trước khi ghi kho bí mật, mã lỗi và kết quả của hai điểm cuối kết nối, hướng dẫn đăng nhập thuê bao thay nút; `EvalRun` thêm `appVersion`, lược đồ bộ đề; template gói miền có hậu tố ngôn ngữ; sơ đồ vẽ trong khung riêng; `sdlc eval` bỏ trống bộ đề dùng bộ đề đi kèm | Yêu cầu thay đổi số 12: kết quả làm TSK-022 đến TSK-033 (Pha 0) | 0.8 |
| 0.8 | 01/12/2026 | Mục 4.2 (bước 2); mục 4.3 (bước 2); mục 4.4; mục 4.7; cuối các mục 5.1, 5.2, 5.4, 5.6, 5.8, 5.9, 5.10, 5.12, 5.16; mục 8 | Câu chữ trạng thái theo sơ đồ (Chờ ký đòi lần nộp chưa đủ chữ ký; cổng không có vai trò ký không "đủ chữ ký"); cổng Mở lại coi như đã ký khi mở giai đoạn sau; phiên bản tài liệu và `draft`; bộ nhớ đệm của CMP-02; tăng phiên bản khi nộp, hiệu lực hồ sơ ký; trường mới của `AgentDefinition`, SSE, review; xuất bản; so bản dịch; CR và bộ đề; đường dẫn màn hình Pha 1; `CheckContext` và CHK-COR | Yêu cầu thay đổi số 13: kết quả làm TSK-034 đến TSK-089 (Pha 1), chủ sản phẩm duyệt ngày 01/12/2026 | 0.9 |
| 0.9 | 01/12/2026 | Mục 3.2 (`DomainPackInfo`, `EvalStageResult`, `RunUnit`, `SignoffView`); mục 6 (`saveSection`, `listSignoffs`, `getEvalRun`) | `DomainPackInfo` thêm tên hiển thị, ngôn ngữ, thư mục, template và từ mơ hồ; `EvalStageResult` thêm `note`; thực thể `SignoffView` (hồ sơ ký kèm hiệu lực) là đầu ra của `listSignoffs`; `saveSection` nhận `confirmUnsigned`; `getEvalRun` nhận `suitePath`; `RunUnit` thêm `rejectDetail` (tệp và lý do khi đơn vị bị loại). Dữ liệu sinh đặt ở `docs/DDD/_data`, `openapi.yaml` sinh lại từ đó | Yêu cầu thay đổi số 14: kết quả làm TSK-090 đến TSK-111 (Pha 2) | 0.10 |

## 1. Phạm vi

Tài liệu thiết kế 20 thành phần của lõi và nền tảng web, thực hiện 85 FR của SRS-00 (nhóm PRJ, DOC, TRC, GAT, PUB, CHG, AIC, EVL), 11 kiểm tra CHK-COR và 26 UC từ UC-1.1 đến UC-8.1. Quy ước dùng chung (định dạng tệp, bố cục repo, khung CHK, quy ước HTTP) nằm ở DDD tổng quan và không lặp lại ở đây.

## 2. Thành phần và phụ thuộc

Mũi tên chỉ chiều gọi. Thành phần hạ tầng không gọi thành phần nghiệp vụ.

<!-- sdlc:diagram type=component ref=DDD-00 -->
```mermaid
flowchart TD
    subgraph Vo[Lớp vỏ]
        C16[CMP-16 Giao diện web] --> C15[CMP-15 Máy chủ web]
        C17[CMP-17 Dòng lệnh]
    end
    subgraph NV[Nghiệp vụ của lõi]
        C04[CMP-04 Bộ máy cổng]
        C10[CMP-10 Quản lý thay đổi]
        C06[CMP-06 Điều phối tác tử]
        C01[CMP-01 Kho tài liệu]
        C03[CMP-03 Chỉ mục và truy vết]
        C05[CMP-05 Dự án và phân quyền]
        C08[CMP-08 Xuất bản]
        C09[CMP-09 Song ngữ và gói miền]
        C11[CMP-11 Báo cáo]
        C12[CMP-12 Bộ đề]
    end
    subgraph HT[Hạ tầng dùng chung]
        C02[CMP-02 Cổng git]
        C07[CMP-07 Bộ nối Claude]
        C13[CMP-13 Bí mật và cấu hình]
        C14[CMP-14 Lưu vết]
        C18[CMP-18 Công cụ ngoài]
        C19[CMP-19 Trình duyệt]
        C20[CMP-20 HTTP ra ngoài]
    end
    C15 --> NV
    C17 --> NV
    C04 --> C03
    C04 --> C06
    C04 --> C01
    C10 --> C03
    C10 --> C04
    C06 --> C07
    C06 --> C02
    C01 --> C02
    C03 --> C01
    C08 --> C01
    C08 --> C19
    C09 --> C06
    C11 --> C04
    C12 --> C04
    C12 --> C10
    C05 --> C13
    C07 --> C13
    NV --> C14
    NV --> C05
```

Thứ tự xây theo pha: Pha 0 gồm CMP-01, 02, 03, 05, 13, 14, 15, 16, 17 và phần kiểm tra kết nối của CMP-07; Pha 1 thêm CMP-04, 06, 08, 09, 10, 11, 12; Pha 2 thêm CMP-18, 19, 20.

## 3. Mô hình dữ liệu

Bảng dưới sinh từ `tools/tsd-ddd/spec/entities.txt`; lược đồ máy đọc được ở `components.schemas` của [openapi.yaml](api/openapi.yaml). Cột "Nơi lưu" ghi "Giá trị tính" với thực thể không lưu mà tính từ dữ liệu khác.

### 3.1. Sơ đồ quan hệ

<!-- sdlc:diagram type=er ref=DDD-00 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    InstallConfig }o--|| User : localUser
    InstallConfig }o--o{ ProjectRef : projects
    InstallConfig }o--|| ClaudeConnection : connection
    ClaudeConnection }o--o{ ModelPrice : prices
    ClaudeConnection }o--|| ConnectionTestResult : lastTest
    Project }o--o{ GateConfig : gates
    Project }o--o{ AgentModelConfig : agentModels
    Project }o--|| ProjectParams : params
    ProjectParams }o--o{ Viewport : viewports
    RoleAssignment }o--|| User : userId
    TraceReport }o--o{ Violation : violations
    TraceReport }o--o{ CoverageRow : coverage
    Submission }o--|| User : submittedBy
    Submission }o--o{ SubmittedDoc : documents
    Submission }o--o{ CheckResult : checks
    Submission }o--|| ReturnRecord : returned
    CheckResult }o--o{ Violation : violations
    Review }o--|| AgentRun : runId
    Review }o--o{ Flag : flags
    Flag }o--|| User : resolvedBy
    Signoff }o--|| User : signer
    Signoff }o--o{ SubmittedDoc : documents
    Signoff }o--o{ CheckResult : checks
    Signoff }o--o{ Flag : flags
    ReturnRecord }o--|| User : by
    Cr }o--|| User : createdBy
    Cr }o--o{ ImpactLine : impact
    Cr }o--o{ ImpactLine : systemImpact
    Cr }o--|| CrDecision : decision
    CrDecision }o--|| User : by
    AgentRun }o--|| User : startedBy
    AgentRun }o--o{ RunUnit : units
    EvalRun }o--o{ EvalStageResult : stages
    ProjectOverview }o--|| Project : project
    ProjectOverview }o--o{ GateState : gates
    ProjectOverview }o--o{ CoverageRow : coverage
    StageWorkspace }o--|| GateState : gate
    StageWorkspace }o--o{ Document : inputs
    StageWorkspace }o--o{ Document : documents
    StageWorkspace }o--|| AgentRun : activeRun
    DocumentView }o--|| Document : document
    DocumentView }o--o{ Section : sections
    CodeNeighbors }o--|| CodeEntry : entry
    CodeNeighbors }o--o{ CodeEntry : upper
    CodeNeighbors }o--o{ CodeEntry : lower
    DoctorCheck
    ModelCallLog
    Link
    SignoffView
    RunEvent
    AuditRecord
    ExportFile
    DomainPackInfo
    GlossaryTerm
    ProjectSummary
```
<!-- GEN:ER:END -->

### 3.2. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
#### Cấu hình bản cài đặt (`InstallConfig`)

Nơi lưu: `<thư mục dữ liệu>/config.yaml`. Thành phần quản lý: CMP-13. Ngoài repo.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `schemaVersion` | integer | M | Bằng 1 ở bản 0.1 | Phiên bản lược đồ |
| `localUser` | User | O | Trống trước khi qua SCR-01 | Người dùng cục bộ |
| `projects` | list:ProjectRef | M | Mã dự án và đường dẫn repo đều duy nhất | Sổ đăng ký dự án |
| `serverHost` | string | M | Mặc định 127.0.0.1 | Địa chỉ nghe của máy chủ web |
| `serverPort` | integer | M | 1024..65535, mặc định 4680 | Cổng của máy chủ web |
| `connection` | ClaudeConnection | O |  | Kết nối Claude |
| `claudePath` | string | O | Đường dẫn tuyệt đối tới tệp chạy | Vị trí Claude Code khi không có trong PATH |

#### Đăng ký dự án (`ProjectRef`)

Nơi lưu: Trong `config.yaml`. Thành phần quản lý: CMP-13.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | string | M | Như Project.code | Mã dự án |
| `repoPath` | path | M | Đường dẫn tuyệt đối, chuẩn hóa; so sánh không phân biệt hoa thường trên Windows | Đường dẫn repo |
| `addedAt` | datetime | M |  | Thời điểm gắn repo vào bản cài đặt |

#### Kết nối Claude (`ClaudeConnection`)

Nơi lưu: Trong `config.yaml`; khóa API ở kho bí mật. Thành phần quản lý: CMP-07. Ngoài repo (FR-AIC-03).

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `mode` | enum[subscription, api_key] | M |  | Cách kết nối |
| `secretRef` | string | O | Bắt buộc khi mode là api_key | Tên mục trong kho bí mật |
| `last4` | string | O | Đúng 4 ký tự | 4 ký tự cuối của khóa API |
| `models` | list:string | M | Ít nhất 1 mô hình | Danh sách mô hình được dùng |
| `prices` | list:ModelPrice | O | Chỉ dùng khi mode là api_key | Bảng giá theo mô hình |
| `currency` | string | M | 3 ký tự, mặc định USD | Đơn vị tiền |
| `claudeCodeVersion` | string | O |  | Phiên bản Claude Code đọc được ở lần kiểm tra gần nhất |
| `lastTest` | ConnectionTestResult | O |  | Kết quả kiểm tra gần nhất |

#### Đơn giá mô hình (`ModelPrice`)

Nơi lưu: Trong `config.yaml`. Thành phần quản lý: CMP-07.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `model` | string | M | Thuộc ClaudeConnection.models | Mô hình |
| `inputPerMTok` | decimal | M | Lớn hơn hoặc bằng 0; tối đa 4 chữ số thập phân | Đơn giá cho 1.000.000 token vào |
| `outputPerMTok` | decimal | M | Lớn hơn hoặc bằng 0; tối đa 4 chữ số thập phân | Đơn giá cho 1.000.000 token ra |

#### Kết quả kiểm tra kết nối (`ConnectionTestResult`)

Nơi lưu: Trong `config.yaml`. Thành phần quản lý: CMP-07.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `at` | datetime | M |  | Thời điểm kiểm tra |
| `outcome` | enum[ok, auth_failed, quota_exceeded, unreachable, claude_code_missing] | M |  | Kết quả theo FR-AIC-02; giá trị cuối là kỹ thuật (ADR-006) |

#### Mục kiểm tra công cụ (`DoctorCheck`)

Nơi lưu: Giá trị tính, không lưu. Thành phần quản lý: CMP-13. Đầu ra của `runDoctor` (yêu cầu thay đổi số 11).

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `name` | string | M |  | Tên mục kiểm tra (`node`, `git`, `claude_code`, `chromium`, `data_dir`, `secret_store`) |
| `found` | string | O |  | Phiên bản hoặc giá trị thấy được; không thấy thì không có |
| `required` | string | O |  | Phiên bản cần |
| `mandatory` | boolean | M |  | Mục bắt buộc: không đạt thì bản cài đặt không chạy được |
| `ok` | boolean | M |  | Đạt hay không |
| `detail` | string | O |  | Lý do khi không đạt, hoặc ghi chú |

#### Dòng nhật ký gọi mô hình (`ModelCallLog`)

Nơi lưu: `<thư mục dữ liệu>/logs/model-calls.jsonl`. Thành phần quản lý: CMP-14. Chỉ ghi thêm; không chứa nội dung tài liệu.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `at` | datetime | M |  | Thời điểm gọi |
| `model` | string | M |  | Mô hình |
| `projectCode` | string | M |  | Dự án |
| `stage` | integer | M | 0..8; 0 là kiểm tra kết nối | Giai đoạn |
| `runId` | string | O |  | Lần chạy |
| `mode` | enum[subscription, api_key] | M |  | Cách kết nối |

#### Dự án (`Project`)

Nơi lưu: `.sdlc/project/project.yaml`. Thành phần quản lý: CMP-05. Đường dẫn repo không nằm trong tệp này.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `schemaVersion` | integer | M | Bằng 1 | Phiên bản lược đồ của `.sdlc` |
| `code` | string | M | 3..20 ký tự; `^[A-Z0-9-]+$`; duy nhất trong bản cài đặt | Mã dự án |
| `name` | string | M | 1..100 ký tự | Tên |
| `description` | text | O | Tối đa 1.000 ký tự | Mô tả |
| `riskLevel` | enum[low, medium, high] | M | Mặc định medium | Mức rủi ro |
| `domainPack` | string | M | Không sửa sau khi tạo | Tên gói miền |
| `domainPackVersion` | string | M |  | Phiên bản gói miền |
| `sourceLanguage` | enum[vi, en] | M | Mặc định vi | Ngôn ngữ gốc |
| `mainBranch` | string | M | Nhánh đang chọn của repo lúc tạo dự án | Nhánh chính mà hệ thống commit vào |
| `currentPhase` | integer | M | 0..4 | Pha hiện tại, dùng cho BR-S3-24 |
| `createdAt` | datetime | M |  | Ngày tạo |
| `gates` | list:GateConfig | M | Đủ 8 phần tử | Cấu hình vai trò ký của từng cổng |
| `agentModels` | list:AgentModelConfig | O |  | Mô hình cho từng loại tác tử |
| `params` | ProjectParams | M |  | Tham số ở mục 11.2 của SRS tổng quan |
| `retiredDocs` | list:string | O |  | Mã các tài liệu Hết hiệu lực: bị thay thế hoặc dự án đóng (FR-DOC-04) |

#### Cấu hình cổng (`GateConfig`)

Nơi lưu: Trong `project.yaml`. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Số cổng |
| `required` | boolean | M | Trước Pha 4 luôn là true | Cổng có bắt buộc theo mức rủi ro không |
| `signRoles` | list:string | M | Ít nhất 1 khi required là true | Vai trò ký mà cổng yêu cầu |

#### Mô hình của tác tử (`AgentModelConfig`)

Nơi lưu: Trong `project.yaml`. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `stage` | integer | M | 1..8 | Giai đoạn |
| `agentType` | string | M | Loại tác tử do gói giai đoạn đăng ký | Loại tác tử |
| `model` | string | M | Thuộc ClaudeConnection.models, nếu không: ERR-AIC-04 khi chạy | Mô hình |

#### Tham số dự án (`ProjectParams`)

Nơi lưu: Trong `project.yaml`. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `maxDataAgeDays` | integer | M | 1..3650, mặc định 90 | Số ngày tối đa của tuổi số liệu (BR-S1-05) |
| `viewports` | list:Viewport | M | Ít nhất 1 | Kích thước màn hình để chụp ảnh |

#### Người dùng (`User`)

Nơi lưu: `.sdlc/project/users.yaml`. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | string | M | `^[a-z0-9-]{3,40}$`; duy nhất | Định danh |
| `displayName` | string | M | 1..100 ký tự | Tên hiển thị |
| `email` | string | O | 3..254 ký tự, dạng `tên@miền` | Địa chỉ thư dùng làm tác giả commit; không có thì dùng `<id>@localhost` (CR số 10) |
| `uiLanguage` | enum[vi, en] | M | Mặc định vi | Ngôn ngữ giao diện |

#### Phân vai (`RoleAssignment`)

Nơi lưu: `.sdlc/project/users.yaml`. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `userId` | ref:User | M |  | Người dùng |
| `permissions` | list:enum[admin, author, signer, viewer] | M | Ít nhất 1 | Quyền hệ thống |
| `signRoles` | list:string | O | Mỗi giá trị thuộc danh sách vai trò ký của dự án | Vai trò ký |

#### Tài liệu (`Document`)

Nơi lưu: Phần đầu YAML của `docs/<LOẠI>/<tên>.<ngôn ngữ>.md`; `status` và `contentCommit` là giá trị tính. Thành phần quản lý: CMP-01.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `docId` | string | M | `^[A-Z]{2,5}(-[A-Z0-9]+)*$`; duy nhất trong dự án | Mã tài liệu, chung cho hai bản ngôn ngữ |
| `type` | enum[BRD, SRS, TSD, DDD, UIUX, TEST, RELEASE, OPS, UG] | M |  | Loại |
| `stage` | integer | M | 1..8 | Giai đoạn |
| `language` | enum[vi, en] | M |  | Ngôn ngữ |
| `translationOf` | string | O | Chỉ có ở bản dịch | docId của bản gốc |
| `sourceHashes` | object | O | Chỉ có ở bản dịch; khóa là định danh mục | Mã băm mục gốc tại lần dịch gần nhất (ADR-019) |
| `version` | string | M | `^[0-9]+\.[0-9]+$` | Phiên bản M.n |
| `title` | string | M | 1..200 ký tự | Tiêu đề |
| `parent` | string | O |  | docId của tài liệu cha |
| `status` | enum[draft, awaiting_sign, signed, needs_update, retired] | M | Tính theo mục 4.2 của DDD-00 | Trạng thái |
| `contentCommit` | commit | M | Giá trị tính | Commit gần nhất chạm tới tệp nguồn của tài liệu |

#### Mục của tài liệu (`Section`)

Nơi lưu: Giá trị tính từ tệp nguồn. Thành phần quản lý: CMP-01.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | string | M | Đường dẫn tiêu đề đã chuẩn hóa (ví dụ `3/uc-1.1.-tao-du-an`), kể cả với mục có chỉ thị `sdlc:item`; mã của mục nằm ở `Declaration` (yêu cầu thay đổi số 12) | Định danh mục |
| `title` | string | M |  | Tiêu đề |
| `level` | integer | M | 1..6 | Cấp tiêu đề |
| `lineStart` | integer | M |  | Dòng đầu trong tệp nguồn |
| `lineEnd` | integer | M |  | Dòng cuối |
| `hash` | hash | M | SHA-256 của nội dung mục đã chuẩn hóa khoảng trắng | Mã băm nội dung |
| `translationStale` | boolean | O | Chỉ có ở bản dịch | Mục "chưa cập nhật" (FR-PUB-07) |

#### Mã định danh (`CodeEntry`)

Nơi lưu: Giá trị tính (chỉ mục). Thành phần quản lý: CMP-03.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | code | M | Duy nhất trong dự án theo từng ngôn ngữ | Mã |
| `type` | string | M | Tiền tố loại mã: BO, BRQ, FR, BR, NFR, UC, SCR, API, EVT, ERR, CHK, CMP, ADR, TSK, TC, DEF, REL, OPS, UG, CR | Loại mã |
| `docId` | string | M |  | Tài liệu khai báo |
| `language` | enum[vi, en] | M |  | Ngôn ngữ của bản khai báo |
| `sectionId` | string | M |  | Mục khai báo |
| `line` | integer | M |  | Dòng khai báo |
| `status` | enum[active, not_applicable] | M |  | Hiệu lực |
| `reason` | string | O | Bắt buộc khi status là not_applicable | Lý do không áp dụng |
| `phase` | integer | O | 0..4; đọc từ cột "Pha" của dòng khai báo | Pha |

#### Liên kết (`Link`)

Nơi lưu: Giá trị tính (chỉ mục). Thành phần quản lý: CMP-03.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `from` | code | M |  | Mã ở dòng hoặc khối khai báo |
| `to` | code | M |  | Mã được tham chiếu |
| `docId` | string | M |  | Tài liệu khai báo liên kết |
| `line` | integer | M |  | Dòng |

#### Vi phạm (`Violation`)

Nơi lưu: Trong TraceReport và CheckResult. Thành phần quản lý: CMP-03. Thứ tự sắp: check, docId, line, code.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `kind` | enum[bad_format, duplicate, dangling, orphan, rule] | M | 4 giá trị đầu theo FR-TRC-02; rule dùng cho CHK | Loại vi phạm |
| `check` | string | O | Mã CHK khi sinh từ một CHK | Mã kiểm tra |
| `code` | string | O |  | Mã liên quan |
| `docId` | string | O |  | Tài liệu |
| `sectionId` | string | O |  | Mục |
| `line` | integer | O |  | Dòng trong tệp nguồn |
| `message` | string | M |  | Mô tả theo cột "Nội dung một vi phạm" của CHK |

#### Tỷ lệ phủ của một cặp tầng (`CoverageRow`)

Nơi lưu: Trong TraceReport. Thành phần quản lý: CMP-03.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `upper` | string | M |  | Tầng trên |
| `lower` | string | M |  | Tầng dưới |
| `total` | integer | M | Số mã còn hiệu lực ở tầng trên (B) | B của BR-COR-21 |
| `covered` | integer | M | Nhỏ hơn hoặc bằng total (A) | A của BR-COR-21 |
| `percent` | decimal | O | Cắt bỏ tới 1 chữ số thập phân; trống khi total bằng 0 | Tỷ lệ phủ |

#### Kết quả kiểm tra truy vết (`TraceReport`)

Nơi lưu: Giá trị tính; đầu ra của API-03. Thành phần quản lý: CMP-03.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `commit` | commit | M |  | Commit được kiểm |
| `violations` | list:Violation | M |  | Danh sách vi phạm |
| `coverage` | list:CoverageRow | M |  | Tỷ lệ phủ từng cặp tầng |

#### Lần nộp (`Submission`)

Nơi lưu: `.sdlc/gates/G<n>/submissions/<seq>.yaml`. Thành phần quản lý: CMP-04. Không sửa sau khi ghi.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Cổng |
| `seq` | integer | M | Tăng dần theo cổng, bắt đầu từ 1 | Số thứ tự |
| `commit` | commit | M |  | Commit được kiểm |
| `submittedBy` | ref:User | M |  | Người nộp |
| `submittedAt` | datetime | M |  | Thời điểm |
| `documents` | list:SubmittedDoc | M | Ít nhất 1, trừ cổng 5 (giai đoạn không có tài liệu) | Tài liệu được nộp |
| `result` | enum[pass, fail] | M | fail khi có CHK loại Chặn không đạt | Kết quả tổng |
| `checks` | list:CheckResult | M |  | Kết quả từng CHK |
| `crCodes` | list:string | O |  | Các CR Đã duyệt mà lần nộp này thực hiện |
| `returned` | ReturnRecord | O | Chỉ có khi người ký đã trả lại; giá trị tính, không lưu trong tệp lần nộp | Bản ghi trả lại của lần nộp này (FR-GAT-08) |

#### Tài liệu trong lần nộp (`SubmittedDoc`)

Nơi lưu: Trong Submission và Signoff. Thành phần quản lý: CMP-04.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `docId` | string | M |  | Tài liệu |
| `version` | string | M |  | Phiên bản được nộp |
| `previousVersion` | string | O |  | Phiên bản Đã ký trước đó |

#### Kết quả CHK (`CheckResult`)

Nơi lưu: Trong Submission. Thành phần quản lý: CMP-04.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `check` | string | M | `^CHK-[A-Z0-9]+-[0-9]{2}$` hoặc mã CHK của gói miền | Mã CHK |
| `kind` | enum[block, flag, stat] | M |  | Loại |
| `outcome` | enum[pass, fail, stat] | M |  | Kết quả |
| `value` | string | O | Chỉ với loại stat | Giá trị thống kê |
| `violations` | list:Violation | M | Rỗng khi pass | Danh sách vi phạm |

#### Kết quả review của lần nộp (`Review`)

Nơi lưu: `.sdlc/gates/G<n>/submissions/<seq>.review.yaml`. Thành phần quản lý: CMP-04. Tệp riêng để chạy lại review mà không đổi tệp lần nộp.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `runId` | ref:AgentRun | M |  | Lần chạy tác tử review |
| `flags` | list:Flag | M | Có thể rỗng | Điểm gắn cờ |

#### Điểm gắn cờ (`Flag`)

Nơi lưu: Trong Review; cách xử lý ghi ở `<seq>.resolutions.yaml`. Thành phần quản lý: CMP-04.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | integer | M | Tăng dần trong lần nộp | Số thứ tự |
| `check` | string | M | Mã một CHK loại Gắn cờ | CHK liên quan |
| `docId` | string | M |  | Tài liệu |
| `sectionId` | string | O |  | Mục |
| `line` | integer | O |  | Dòng |
| `content` | text | M | 1..2.000 ký tự | Nội dung |
| `resolution` | enum[fixed, accepted, not_applicable] | O | Bắt buộc trước khi duyệt | Cách xử lý |
| `resolvedBy` | ref:User | O |  | Người xử lý |

#### Hồ sơ ký (`Signoff`)

Nơi lưu: `.sdlc/signoffs/G<n>/<seq>-<vai trò ký>.yaml`. Thành phần quản lý: CMP-04. Không sửa, không xóa. Hiệu lực là giá trị tính.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Cổng |
| `submissionSeq` | integer | M |  | Lần nộp |
| `signer` | ref:User | M |  | Người ký |
| `signRole` | string | M | Đúng một vai trò ký (BR-COR-26) | Vai trò ký |
| `signedAt` | datetime | M |  | Thời điểm |
| `commit` | commit | M | Bằng Submission.commit | Mã commit của tài liệu |
| `documents` | list:SubmittedDoc | M |  | Tài liệu và phiên bản |
| `checks` | list:CheckResult | M |  | Kết quả từng CHK tại lần nộp |
| `flags` | list:Flag | M | Mọi phần tử có resolution | Điểm gắn cờ và cách xử lý |
| `authorIsSigner` | boolean | M |  | Cờ "người soạn và người ký là một" (FR-GAT-12) |
| `note` | text | O | Tối đa 2.000 ký tự | Ghi chú của người ký |

#### Hồ sơ ký kèm hiệu lực (`SignoffView`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-04. Mọi thuộc tính của Signoff, thêm validity (allOf trong openapi.yaml)

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `validity` | enum[valid, invalid, superseded] | M |  | Hiệu lực tính trên đầu nhánh (mục 4.4 của DDD-00; FR-GAT-14, FR-GAT-16) |

#### Bản ghi trả lại (`ReturnRecord`)

Nơi lưu: `.sdlc/gates/G<n>/returns/<seq>.yaml`. Thành phần quản lý: CMP-04.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `gate` | integer | M |  | Cổng |
| `submissionSeq` | integer | M |  | Lần nộp |
| `by` | ref:User | M |  | Người trả lại |
| `signRole` | string | M |  | Vai trò ký |
| `at` | datetime | M |  | Thời điểm |
| `reason` | text | M | 10..2.000 ký tự | Lý do |

#### Trạng thái cổng (`GateState`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-04.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Cổng |
| `status` | enum[not_open, drafting, check_failed, awaiting_sign, signed, reopened] | M | Tính theo mục 4.3 của DDD-00 | Trạng thái |
| `lastSubmission` | integer | O |  | Lần nộp gần nhất |
| `missingSignRoles` | list:string | O |  | Vai trò ký còn thiếu |
| `reopenedBy` | list:string | O |  | Mã các CR làm cổng mở lại |
| `part` | enum[whole, design, execution] | M | Cổng 6 có hai phần mở riêng (BR-COR-25) | Phần của giai đoạn đang mở |

#### Yêu cầu thay đổi (`Cr`)

Nơi lưu: `.sdlc/cr/CR-<nn>.yaml`. Thành phần quản lý: CMP-10. Trạng thái là giá trị tính.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | string | M | `^CR-[0-9]{2,}$` | Mã CR |
| `title` | string | M | 1..150 ký tự | Tiêu đề |
| `description` | text | M | 10..5.000 ký tự | Mô tả thay đổi |
| `changedCodes` | list:code | M | Ít nhất 1; mã tồn tại và còn hiệu lực | Mã bị thay đổi |
| `createdBy` | ref:User | M |  | Người tạo |
| `createdAt` | datetime | M |  | Thời điểm tạo |
| `impact` | list:ImpactLine | M |  | Danh sách tác động |
| `systemImpact` | list:ImpactLine | M | Không sửa sau khi tạo | Danh sách do hệ thống lập trước khi người dùng sửa tay (BR-COR-24) |
| `decision` | CrDecision | O |  | Quyết định |
| `status` | enum[new, approved, in_progress, closed, rejected] | M | Giá trị tính | Trạng thái |

#### Dòng tác động (`ImpactLine`)

Nơi lưu: Trong Cr. Thành phần quản lý: CMP-10.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `stage` | integer | M | 1..8 | Giai đoạn |
| `docId` | string | M |  | Tài liệu |
| `sectionId` | string | O |  | Mục |
| `code` | string | O |  | Mã |
| `gate` | integer | M | 1..8 | Cổng |
| `source` | enum[system, manual_add, manual_remove] | M |  | Nguồn |
| `reason` | string | O | 5..500 ký tự; bắt buộc khi source khác system | Lý do sửa tay |

#### Quyết định CR (`CrDecision`)

Nơi lưu: Trong Cr. Thành phần quản lý: CMP-10.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `by` | ref:User | M |  | Người duyệt |
| `at` | datetime | M |  | Thời điểm |
| `approved` | boolean | M |  | Duyệt hay từ chối |
| `reason` | text | O | 10..2.000 ký tự; bắt buộc khi từ chối | Lý do từ chối |
| `reopenedGates` | list:integer | O |  | Các cổng chuyển sang Mở lại |

#### Lần chạy tác tử (`AgentRun`)

Nơi lưu: `.sdlc/runs/<năm>/<runId>.yaml`. Thành phần quản lý: CMP-06. Không lưu nội dung hội thoại.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `runId` | string | M | `^R[0-9]{8}-[0-9]{6}-[a-z0-9]{4}$` | Mã lần chạy |
| `stage` | integer | M | 1..8 | Giai đoạn |
| `agentType` | string | M | compose, review, translate hoặc loại riêng của gói giai đoạn | Loại tác tử |
| `model` | string | M |  | Mô hình |
| `connectionMode` | enum[subscription, api_key] | M |  | Cách kết nối |
| `startedBy` | ref:User | M |  | Người chạy |
| `startedAt` | datetime | M |  | Bắt đầu |
| `endedAt` | datetime | O |  | Kết thúc |
| `inputTokens` | integer | O |  | Token vào |
| `outputTokens` | integer | O |  | Token ra |
| `cost` | decimal | O | Chỉ với api_key và mô hình có đơn giá (BR-COR-22) | Chi phí |
| `costNote` | enum[priced, no_price, subscription] | O |  | Ghi chú chi phí |
| `outcome` | enum[running, completed, stopped, error] | M |  | Kết quả |
| `errorCode` | string | O |  | Mã ERR khi lỗi |
| `target` | string | O |  | Tài liệu, mục, CMP hoặc TSK mà lần chạy nhắm tới |
| `units` | list:RunUnit | M |  | Các đơn vị đã xử lý |

#### Đơn vị của lần chạy (`RunUnit`)

Nơi lưu: Trong AgentRun. Thành phần quản lý: CMP-06.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `name` | string | M |  | Tên đơn vị: mục, CMP, tài liệu |
| `status` | enum[committed, rejected] | M |  | Được commit hay bị loại |
| `commit` | commit | O | Có khi committed | Commit trên nhánh chính |
| `files` | list:path | M |  | Tệp đã ghi |
| `rejectReason` | string | O |  | Mã ERR khi bị loại |
| `rejectDetail` | string | O |  | Chi tiết khi bị loại (tệp, lý do), để người dùng biết sửa ở đâu |
| `warning` | string | O | Có khi committed mà phần ngoài phạm vi đã bị loại (ERR-S2-03, ERR-S4-05) | Mã ERR khi một phần thay đổi bị loại |
| `warningDetail` | string | O |  | Phần bị loại (mục, tệp) |

#### Sự kiện tiến độ (`RunEvent`)

Nơi lưu: Không lưu; đẩy qua SSE. Thành phần quản lý: CMP-06.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `runId` | string | M |  | Lần chạy |
| `seq` | integer | M | Tăng dần | Số thứ tự |
| `at` | datetime | M |  | Thời điểm |
| `kind` | enum[step, file_written, unit_committed, unit_rejected, usage, stalled, ended] | M | stalled khi 10 phút không có diễn biến | Loại |
| `message` | string | O |  | Mô tả bước hiện tại |

#### Bản ghi lưu vết (`AuditRecord`)

Nơi lưu: `.sdlc/audit/<năm>-<tháng>.jsonl`; với kết nối Claude: `<thư mục dữ liệu>/logs/audit.jsonl`. Thành phần quản lý: CMP-14. Chỉ ghi thêm.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `at` | datetime | M |  | Thời điểm |
| `userId` | string | M |  | Người thao tác |
| `action` | enum[sign, return, cr_approve, cr_reject, project_config, roles, connection, task_review] | M | Danh sách của NFR-15; task_review theo mục 5.8 của DDD-05 | Thao tác |
| `target` | string | M |  | Đối tượng: cổng, CR, trường cấu hình |
| `result` | enum[ok, denied] | M |  | Kết quả: thực hiện xong hoặc bị từ chối quyền |
| `baseCommit` | commit | O |  | Commit đầu nhánh trước thao tác |
| `oldValue` | string | O | Bí mật thay bằng 4 ký tự cuối | Giá trị cũ |
| `newValue` | string | O | Bí mật thay bằng 4 ký tự cuối | Giá trị mới |

#### Bản xuất (`ExportFile`)

Nơi lưu: `<thư mục dữ liệu>/exports/`; không vào repo. Thành phần quản lý: CMP-08.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `id` | string | M |  | Mã bản xuất |
| `docId` | string | O | Trống với ma trận truy vết | Tài liệu |
| `language` | enum[vi, en] | M |  | Ngôn ngữ |
| `format` | enum[docx, xlsx, html, zip] | M |  | Định dạng |
| `commit` | commit | M |  | Commit nguồn |
| `version` | string | O |  | Phiên bản tài liệu |
| `draft` | boolean | M | true khi tài liệu chưa ở Đã ký | Có nhãn "Bản nháp" |
| `fileName` | string | M |  | Tên tệp |

#### Gói miền (`DomainPackInfo`)

Nơi lưu: `packs/<tên>/pack.yaml` trong bản cài đặt. Thành phần quản lý: CMP-09.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `name` | string | M |  | Tên gói |
| `version` | string | M |  | Phiên bản |
| `documentTypes` | list:string | M |  | Loại tài liệu có template |
| `formats` | list:string | M |  | Định dạng xuất có template |
| `glossaryCount` | integer | M |  | Số thuật ngữ |
| `vagueWordCount` | integer | M |  | Số từ mơ hồ |
| `extraChecks` | list:string | M |  | Mã CHK bổ sung |
| `title` | object | O |  | Tên hiển thị theo ngôn ngữ (yêu cầu thay đổi số 13, SCR-21) |
| `languages` | list:enum[vi, en] | O |  | Ngôn ngữ của template (yêu cầu thay đổi số 13, SCR-21) |
| `source` | string | O |  | Thư mục gói, tương đối với bản cài đặt, ví dụ packs/default (yêu cầu thay đổi số 13, SCR-21) |
| `templates` | list:object | O |  | Template tài liệu của gói (yêu cầu thay đổi số 13, SCR-21) |
| `vagueWords` | list:object | O |  | Danh mục từ mơ hồ kèm gợi ý viết lại (yêu cầu thay đổi số 13, SCR-21) |

#### Thuật ngữ (`GlossaryTerm`)

Nơi lưu: `packs/<tên>/glossary.yaml`. Thành phần quản lý: CMP-09.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `vi` | string | M |  | Thuật ngữ tiếng Việt |
| `en` | string | M |  | Thuật ngữ tiếng Anh |
| `avoid` | list:string | O |  | Từ đồng nghĩa không dùng (CHK-COR-10) |

#### Lần chạy bộ đề (`EvalRun`)

Nơi lưu: `<đường dẫn bộ đề>/results/<runId>.yaml`. Thành phần quản lý: CMP-12.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `runId` | string | M |  | Mã lần chạy |
| `at` | datetime | M |  | Thời điểm |
| `suiteVersion` | string | M |  | Phiên bản bộ đề |
| `appVersion` | string | M |  | Phiên bản SDLC Studio chạy bộ đề (FR-EVL-03; yêu cầu thay đổi số 12) |
| `skillVersions` | object | M | Khóa là tên skill | Phiên bản skill |
| `model` | string | O | Trống khi chỉ chạy phần tất định | Mô hình |
| `stages` | list:EvalStageResult | M |  | Kết quả theo giai đoạn |

#### Kết quả bộ đề của một giai đoạn (`EvalStageResult`)

Nơi lưu: Trong EvalRun. Thành phần quản lý: CMP-12.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `stage` | integer | M | 0..8; 0 là lõi | Giai đoạn |
| `seededTotal` | integer | M |  | Số lỗi cài sẵn |
| `seededFound` | integer | M |  | Số lỗi được phát hiện |
| `detectionPercent` | decimal | O | Cắt bỏ tới 1 chữ số thập phân | Tỷ lệ phát hiện |
| `impactExpected` | integer | O | F của BR-COR-24 | Số dòng tác động trong đáp án |
| `impactMatched` | integer | O | E của BR-COR-24 | Số dòng trùng đáp án |
| `impactPercent` | decimal | O |  | Tỷ lệ theo BR-COR-24 |
| `extraLines` | integer | O |  | Số dòng thừa |
| `note` | string | O |  | Ghi chú, ví dụ giai đoạn chưa chấm được theo cổng hoặc cổng tác động khác đáp án |

#### Kích thước màn hình (`Viewport`)

Nơi lưu: Trong `project.yaml`. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `name` | string | M | Duy nhất | Tên |
| `width` | integer | M | 320..3840 | Chiều rộng, điểm ảnh |
| `height` | integer | M | 320..3840 | Chiều cao, điểm ảnh |

#### Dòng danh sách dự án (`ProjectSummary`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-05.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `code` | string | M |  | Mã |
| `name` | string | M |  | Tên |
| `activeStage` | integer | M | Giai đoạn có số nhỏ nhất mà cổng chưa Đã ký | Giai đoạn đang làm |
| `gateStatus` | string | M | Như GateState.status | Trạng thái cổng của giai đoạn đó |

#### Tổng quan dự án (`ProjectOverview`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-11.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `project` | Project | M |  | Dự án |
| `gates` | list:GateState | M | 8 phần tử | Trạng thái 8 cổng |
| `coverage` | list:CoverageRow | M |  | Tỷ lệ truy vết từng cặp tầng |
| `crNew` | integer | M |  | Số CR ở Mới |
| `crApproved` | integer | M |  | Số CR ở Đã duyệt |
| `crInProgress` | integer | M |  | Số CR ở Đang thực hiện |

#### Không gian làm việc của giai đoạn (`StageWorkspace`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-04.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `stage` | integer | M |  | Giai đoạn |
| `gate` | GateState | M |  | Trạng thái cổng |
| `inputs` | list:Document | M |  | Tài liệu Đã ký làm đầu vào |
| `documents` | list:Document | M |  | Tài liệu của giai đoạn |
| `agentTypes` | list:string | M |  | Loại tác tử chạy được |
| `activeRun` | AgentRun | O |  | Lần chạy đang chạy |

#### Tài liệu để hiển thị (`DocumentView`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-01.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `document` | Document | M |  | Siêu dữ liệu |
| `sections` | list:Section | M |  | Mục lục |
| `blob` | hash | M | Mã băm của tệp tại lúc đọc; gửi lại khi lưu | Dấu phiên bản để phát hiện ERR-DOC-02 |
| `violationCounts` | object | M | Khóa là Violation.kind | Số vi phạm truy vết theo loại |
| `openItems` | list:integer | M |  | Số của các điểm mở trong tài liệu |
| `source` | string | M | Nguyên văn tệp nguồn tại lúc đọc, kể cả phần đầu YAML; dòng đếm từ 1 như Section.lineStart | Nội dung Markdown để giao diện dựng và soạn mục (yêu cầu thay đổi số 12) |

#### Mã và các mã nối với nó (`CodeNeighbors`)

Nơi lưu: Giá trị tính. Thành phần quản lý: CMP-03.

| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |
|---|---|---|---|---|
| `entry` | CodeEntry | M |  | Mã đang tra |
| `upper` | list:CodeEntry | M |  | Mã ở tầng trên |
| `lower` | list:CodeEntry | M |  | Mã ở tầng dưới |
<!-- GEN:ENTITIES:END -->

### 3.3. Thực thể và nơi sử dụng

Mỗi thực thể được ít nhất một điểm cuối hoặc một thành phần dùng (CHK-S3-09). Cột "Thành phần quản lý" ở từng bảng là nơi ghi; nơi đọc là các điểm cuối ở mục 6 có đầu vào hoặc đầu ra tham chiếu thực thể.

## 4. Trạng thái và quy tắc tính

### 4.1. Dữ liệu vào của các hàm tính

Mọi hàm ở mục này là hàm thuần trên một `Snapshot` (mục 6.1 của DDD tổng quan). Ký hiệu dùng chung cho một cổng `g`:

- `docs(g)`: các tài liệu của giai đoạn `g` do gói giai đoạn đăng ký, ở cả hai ngôn ngữ, kèm tệp `_data` của chúng.
- `contentCommit(g)`: commit gần nhất chạm tới ít nhất một tệp của `docs(g)` (thao tác `git.lastCommitTouching`).
- `sub(g)`: lần nộp có `seq` lớn nhất của cổng `g`; `null` khi chưa có.
- `signoffs(g, s)`: các hồ sơ ký của cổng `g` trên lần nộp `s`.
- `returned(g, s)`: có bản ghi trả lại cho lần nộp `s`.
- `required(g)`: `GateConfig.required` của cổng `g`. Cổng không bắt buộc được coi là Đã ký trong mọi phép tính dưới đây (BR-COR-25).
- `openCrs(g)`: các CR đang ở Đã duyệt hoặc Đang thực hiện có `decision.reopenedGates` chứa `g` mà cổng `g` chưa được ký lại sau thời điểm duyệt CR.

### 4.2. Trạng thái tài liệu

<!-- sdlc:diagram type=state ref=Tài liệu -->
```mermaid
stateDiagram-v2
    [*] --> Nhap: tệp nguồn được tạo
    Nhap --> ChoKy: lần nộp đạt CHK Chặn và có kết quả review
    ChoKy --> Nhap: người ký trả lại, hoặc tệp nguồn đổi sau lần nộp
    ChoKy --> DaKy: đủ chữ ký
    DaKy --> CanCapNhat: CR Đã duyệt có tài liệu trong danh sách tác động
    DaKy --> Nhap: tệp nguồn đổi mà không có CR Đã duyệt
    CanCapNhat --> ChoKy: lần nộp đạt CHK Chặn và có kết quả review
    DaKy --> HetHieuLuc: dự án đóng hoặc tài liệu bị thay thế
    HetHieuLuc --> [*]
```

Tên trạng thái trong sơ đồ viết không dấu vì giới hạn của cú pháp: Nhap là Nháp, ChoKy là Chờ ký, DaKy là Đã ký, CanCapNhat là Cần cập nhật, HetHieuLuc là Hết hiệu lực.

`documentStatus(doc)` với `g` là cổng của tài liệu, xét theo thứ tự, lấy kết quả đầu tiên đúng:

1. `doc` thuộc `Project.retiredDocs` (tài liệu bị thay thế hoặc dự án đóng): `Hết hiệu lực`.
2. Có CR trong `openCrs(g)` mà danh sách tác động chứa `doc`, và `doc` chưa nằm trong một lần nộp đã đủ chữ ký sau thời điểm duyệt CR đó: nếu `sub(g)` chứa `doc`, đạt, có review, chưa bị trả lại, chưa đủ chữ ký và `sub(g).commit = contentCommit(g)` thì `Chờ ký`; ngược lại `Cần cập nhật`.
3. `sub(g)` là `null` hoặc không chứa `doc`: `Nháp`.
4. `sub(g).commit ≠ contentCommit(g)` (tệp nguồn đổi sau lần nộp): `Nháp`.
5. `sub(g).result = fail` hoặc `returned(g, sub(g))`: `Nháp`.
6. `fullySigned(g, sub(g))` (mục 4.4): `Đã ký`.
7. Có tệp review của `sub(g)`: `Chờ ký`.
8. Còn lại (đang chạy review): `Nháp`.

Thao tác yêu cầu một chuyển trạng thái không có trong bảng ở mục 2.3 của SRS-00 bị từ chối với ERR-DOC-01. Vì trạng thái là giá trị tính, việc kiểm này nằm ở điều kiện trước của từng thao tác: `submitToGate` chỉ nhận tài liệu ở Nháp hoặc Cần cập nhật; `approveSubmission` và `returnSubmission` chỉ nhận lần nộp mà mọi tài liệu ở Chờ ký.

### 4.3. Trạng thái cổng

<!-- sdlc:diagram type=state ref=Cổng -->
```mermaid
stateDiagram-v2
    [*] --> ChuaMo
    ChuaMo --> DangSoan: BR-COR-01 và BR-COR-25 thỏa
    DangSoan --> MayKiemKhongDat: lần nộp có CHK Chặn không đạt
    MayKiemKhongDat --> MayKiemKhongDat: lần nộp lại vẫn không đạt
    DangSoan --> ChoKy: lần nộp đạt và có kết quả review
    MayKiemKhongDat --> ChoKy: lần nộp đạt và có kết quả review
    MoLai --> ChoKy: lần nộp đạt và có kết quả review
    ChoKy --> DangSoan: người ký trả lại, hoặc tệp nguồn đổi sau lần nộp
    ChoKy --> DaKy: đủ chữ ký
    DaKy --> MoLai: CR Đã duyệt tác động tới tài liệu của cổng
    DaKy --> DangSoan: tệp nguồn của tài liệu Đã ký đổi mà không có CR
```

`gateStatus(g)`, xét theo thứ tự:

1. `stageOpen(g)` sai (mục 4.7): `not_open` (Chưa mở).
2. `s = sub(g)`. Nếu `s` khác `null`, `s.commit = contentCommit(g)`, `s.result = pass`, chưa bị trả lại:
   - `fullySigned(g, s)` và `openCrs(g)` rỗng: `signed` (Đã ký).
   - có tệp review của `s` và `fullySigned(g, s)` sai: `awaiting_sign` (Chờ ký). Lần nộp cũ đã đủ chữ ký của cổng vừa bị CR mở lại không làm cổng ra Chờ ký; cổng đi tiếp xuống bước 3 (Mở lại), đúng sơ đồ trạng thái.
3. `openCrs(g)` không rỗng: `reopened` (Mở lại).
4. `s` khác `null`, `s.commit = contentCommit(g)` và `s.result = fail`: `check_failed` (Máy kiểm không đạt).
5. Còn lại: `drafting` (Đang soạn).

Bước 2 đứng trước bước 3 để một cổng Mở lại chuyển sang Chờ ký khi có lần nộp đạt, đúng bảng chuyển trạng thái. Sau khi cổng được ký lại, `openCrs(g)` rỗng theo định nghĩa ở mục 4.1.

### 4.4. Hiệu lực của hồ sơ ký và đủ chữ ký

<!-- sdlc:diagram type=state ref=Hồ sơ ký -->
```mermaid
stateDiagram-v2
    [*] --> CoHieuLuc: người ký duyệt
    CoHieuLuc --> HetHieuLuc: tệp nguồn của tài liệu thuộc cổng đổi sau commit của hồ sơ
    CoHieuLuc --> BiThayThe: có lần nộp mới hơn đã đủ chữ ký
    HetHieuLuc --> [*]
    BiThayThe --> [*]
```

`signoffValidity(x)` với hồ sơ ký `x` của cổng `g`:

- `superseded` (bị thay thế) khi có lần nộp `s' > x.submissionSeq` với `fullySigned(g, s')` tại thời điểm ký của nó.
- `valid` (có hiệu lực) khi `x.commit = contentCommit(g)`.
- `invalid` (hết hiệu lực) trong trường hợp còn lại (BR-COR-04, FR-GAT-16).

Hồ sơ không bao giờ bị sửa hay xóa; hiệu lực là giá trị tính nên "đánh dấu hết hiệu lực" của tiêu chí chấp nhận 4 xảy ra ngay khi có commit làm đổi `contentCommit(g)`.

`fullySigned(g, s)`: với mỗi vai trò ký `r` trong `GateConfig.signRoles` của cổng `g`, tồn tại hồ sơ trong `signoffs(g, s)` có `signRole = r` và `commit = s.commit` (BR-COR-26). Một người giữ hai vai trò ký tạo hai hồ sơ. Cổng không có vai trò ký nào (`signRoles` rỗng) thì `fullySigned` sai, để không có "đủ chữ ký" rỗng.

`contentCommit` bỏ qua commit chỉ chạm `.sdlc/`. Commit tăng phiên bản lúc nộp (mục 3.7 của DDD tổng quan) chạm tệp nguồn, nên nó được tạo trước khi lấy `Submission.commit`; lần nộp và hồ sơ ký đều ghi commit sau khi tăng phiên bản.

### 4.5. Trạng thái CR

<!-- sdlc:diagram type=state ref=CR -->
```mermaid
stateDiagram-v2
    [*] --> Moi: người soạn tạo CR
    Moi --> DaDuyet: người ký của tài liệu gốc duyệt
    Moi --> TuChoi: người ký từ chối kèm lý do
    DaDuyet --> DangThucHien: tài liệu đầu tiên trong danh sách tác động được sửa
    DangThucHien --> DaDong: mọi cổng bị mở lại đã về Đã ký
    DaDuyet --> DaDong: CR không mở lại cổng nào
    TuChoi --> [*]
    DaDong --> [*]
```

`crStatus(cr)`:

1. `cr.decision` trống: `new`.
2. `cr.decision.approved` sai: `rejected`.
3. Mọi cổng trong `cr.decision.reopenedGates` có lần nộp đủ chữ ký với `submittedAt` sau `cr.decision.at` và có `crCodes` chứa `cr.code`; hoặc danh sách cổng rỗng: `closed` (FR-CHG-08).
4. Có ít nhất một commit chạm tệp của một tài liệu trong `cr.impact` sau `cr.decision.at`: `in_progress`.
5. Còn lại: `approved`.

Chuyển "Đã duyệt sang Đã đóng" khi danh sách cổng rỗng xảy ra với CR chỉ tác động tài liệu chưa từng ký; trường hợp này không có trong bảng của SRS-00 và được ghi ở đây như một làm rõ, không cần CR vì không đổi hành vi với tài liệu đã ký.

### 4.6. Trạng thái lần chạy tác tử

<!-- sdlc:diagram type=state ref=Lần chạy tác tử -->
```mermaid
stateDiagram-v2
    [*] --> DangChay: startRun qua đủ điều kiện trước
    DangChay --> DangChay: một đơn vị được commit hoặc bị loại
    DangChay --> HoanThanh: Claude Code kết thúc với mã thoát 0
    DangChay --> BiDung: người soạn bấm dừng
    DangChay --> Loi: ERR-AIC-02, 03, 05 hoặc tiến trình thoát khác 0
    HoanThanh --> [*]
    BiDung --> [*]
    Loi --> [*]
```

Khác các đối tượng trên, `AgentRun.outcome` được lưu vì nó ghi lại một sự kiện đã xảy ra. Bản ghi được viết hai lần: lúc bắt đầu (`running`) và lúc kết thúc. Khi máy chủ khởi động mà thấy bản ghi `running` không có tiến trình tương ứng, bản ghi được đóng với `error` và `errorCode = SYS-01`, cây làm việc của lần chạy bị gỡ. "Không phản hồi" sau 10 phút là một sự kiện `stalled` trên luồng tiến độ, không phải trạng thái.

### 4.7. Mở giai đoạn

`stageOpen(g, part)` với `signedOrOptional(x) = gateStatus(x) = signed hoặc không required(x)`:

| Giai đoạn | Điều kiện mở |
|---|---|
| 1 | Luôn mở |
| 2 | `signedOrOptional(1)` |
| 3 | `signedOrOptional(2)` |
| 4 | `signedOrOptional(2)` |
| 5 | `signedOrOptional(3)` và `signedOrOptional(4)` |
| 6, phần `design` | `signedOrOptional(2)` |
| 6, phần `execution` | `signedOrOptional(5)` |
| 7 | `signedOrOptional(6)` |
| 8 | `signedOrOptional(6)` |

Điều kiện thêm khi nộp: nộp vào cổng 7 đòi `signedOrOptional(8)`, không thì ERR-S7-10 (BR-COR-25). Nộp vào cổng `g` bị từ chối với ERR-GAT-06 khi có cổng `x < g` thuộc chuỗi phía trước của `g` đang ở `reopened` (FR-CHG-06). Chuỗi phía trước của `g` là bao đóng của quan hệ "đứng ngay trước" trong bảng trên.

Một cổng đã Đã ký không quay về Chưa mở khi cổng phía trước Mở lại; nó giữ trạng thái của mình và chỉ bị chặn nộp. Vì vậy khi xét mở giai đoạn sau, `signedOrOptional(x)` coi cổng `x` ở `reopened` như đã ký; nếu không, ERR-GAT-01 luôn đến trước và ERR-GAT-06 không bao giờ xảy ra.

## 5. Thiết kế từng thành phần

### 5.1. CMP-01 Kho tài liệu

Giao diện công khai:

| Hàm | Mô tả | Yêu cầu |
|---|---|---|
| `listDocuments(snap, filter)` | Tài liệu theo giai đoạn và ngôn ngữ, kèm trạng thái tính | FR-DOC-01, FR-DOC-04 |
| `getDocumentView(snap, docId, language)` | Mục lục, nội dung từng mục đã dựng thành HTML an toàn, mã khai báo, ba trạng thái thông tin, dấu "chưa cập nhật" | FR-DOC-02, FR-DOC-09 |
| `saveSection(actor, docId, sectionId, content, baseHash)` | Thay nội dung một mục và commit | FR-DOC-03 |
| `allocateCode(actor, docId, prefix)` | Cấp mã kế tiếp | FR-DOC-05 |
| `retireItem(actor, docId, code, reason)` | Đánh dấu "Không áp dụng" | FR-DOC-06 |
| `bumpVersion(actor, docIds, kind, summary)` | Tăng phiên bản và thêm dòng bảng ghi nhận thay đổi; chỉ bộ máy cổng gọi | FR-DOC-07 |
| `diffVersions(docId, from, to)` | Khác biệt theo mục giữa hai phiên bản | FR-DOC-08 |

`saveSection`:

1. Kiểm quyền `document.edit`.
2. Đọc tệp tại commit đầu nhánh, tìm mục theo `sectionId`; mã băm của mục khác `baseHash` thì trả ERR-DOC-02.
3. Nếu `documentStatus` là Đã ký và không có CR Đã duyệt hoặc Đang thực hiện có tài liệu trong danh sách tác động: trả ERR-DOC-03 với `details.confirmable = true`. Giao diện hỏi xác nhận; lời gọi lại kèm `confirmUnsigned = true` thì tiếp tục, và hệ quả theo BR-COR-04 tự xảy ra qua mục 4.
4. Thay các dòng của mục bằng `content`; phân tích lại cả tệp; lỗi cấu trúc thì trả ERR-TRC-01 và không ghi.
5. Kiểm mã: mã khai báo mới trong `content` phải đã được cấp qua `allocateCode` (có trong `counters.yaml`); mã khai báo cũ không được biến mất, trừ khi còn chỉ thị `status=na`. Vi phạm trả ERR-DOC-04.
6. `commit` (mục 4.5 của DDD tổng quan) với `Sdlc-Action: document.save`; nếu tài liệu thuộc danh sách tác động của đúng một CR đang mở thì thêm `Sdlc-Cr`.
7. Gọi `checkTrace` trên commit mới và trả danh sách vi phạm của tài liệu (FR-TRC-05).

`allocateCode`: đọc `.sdlc/counters.yaml` (khóa là tiền tố đầy đủ, ví dụ `FR-PRJ`); số kế tiếp là số lớn nhất giữa giá trị trong tệp và số lớn nhất đang có trong chỉ mục, cộng 1; ghi lại `counters.yaml` ngay bằng một commit riêng qua `commit` (mục 4.5 của DDD tổng quan) với `Sdlc-Action: code.allocate`, trong cùng khóa ghi; gặp ERR-DOC-02 vì có lời gọi khác vừa ghi thì đọc lại và thử lại. Commit riêng làm số đã cấp bền ngay cả khi người dùng bỏ không lưu mục, và hai lời gọi liền nhau không bao giờ nhận cùng một số. Vì số đã cấp không giảm, mã bị bỏ không bao giờ được cấp lại.

`diffVersions`: tìm commit của từng phiên bản bằng cách duyệt lịch sử của tệp và đọc `version` ở phần đầu YAML; commit của phiên bản `v` là commit cuối cùng mà tệp mang `version = v`. Phân tích hai bản thành mục, ghép theo `sectionId`, trả từng mục với trạng thái `added`, `removed`, `changed`, `same` và khác biệt theo dòng (thư viện `diff`).

Dựng HTML: `getDocumentView` trả nguyên văn tệp nguồn (`DocumentView.source`) cùng danh sách mục; giao diện dựng Markdown bằng `react-markdown` với `remark-gfm`, cùng bộ đọc với lõi, và không hiện HTML thô trong Markdown (chú thích chỉ thị bị bỏ khi hiển thị). Khối `mermaid` được trả nguyên văn để giao diện vẽ (mục 5.16; yêu cầu thay đổi số 12).

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): phiên bản tài liệu. `bumpVersion` nhận `{docIds, kind, entry}`; liệt kê và so sánh phiên bản gộp vào `versions.ts` (`listVersions`, `diffVersions`, `diffSources`). Trường phiên bản nhận thêm giá trị `draft` cho bản đang soạn. Commit của phiên bản v là commit `gate.bump` đặt v; tệp chưa qua cổng thì commit cuối mang v.


### 5.2. CMP-02 Cổng git

Thực hiện hợp đồng API-02 trong [integrations.yaml](api/integrations.yaml). Mỗi thao tác gọi `git` bằng `child_process.execFile` với danh sách tham số, không qua shell, với biến môi trường `GIT_TERMINAL_PROMPT=0`, `LC_ALL=C` và `-c core.quotepath=false -c core.autocrlf=false -c core.longpaths=true`. `checkRepo` khi tạo dự án và `worktree.add` ghi thêm `core.longpaths=true` vào cấu hình cục bộ của repo để lệnh git do tác tử code tự gọi cũng chạy được với đường dẫn dài (ADR-005, ADR-018). Thời gian chờ mỗi lệnh 30 giây.

| Thao tác | Lệnh git |
|---|---|
| `checkRepo` | `rev-parse --is-inside-work-tree`, `rev-parse --show-toplevel`, `symbolic-ref --short HEAD`; thử tạo và xóa một tệp trong `.git` để biết quyền ghi |
| `readFile` | `cat-file -p <commit>:<path>`; mã băm blob bằng `rev-parse <commit>:<path>` |
| `listFiles` | `ls-tree -r --format='%(objectname) %(path)' <commit> -- docs .sdlc` |
| `commitFiles` | Trình tự ở mục 4.5 của DDD tổng quan |
| `lastCommitTouching` | `log -1 --format=%H%x00%an%x00%aI <ref> -- <paths>` |
| `diff` | `diff --no-color --unified=3 <from> <to> -- <paths>` |
| `log` | `log --format=... --follow -- <path>` |
| `worktree.add` | `worktree add -b <nhánh> <thư mục> <commit>` |
| `worktree.remove` | `worktree remove --force <thư mục>`, `branch -D <nhánh>` |
| `changedFiles` | `status --porcelain=v1 -z` trong cây làm việc phụ |
| `mergeTask` | `merge --no-ff --no-edit <nhánh>` trên nhánh chính; xung đột thì `merge --abort` và trả ERR-S5-04 |

Ánh xạ lỗi: thư mục không tồn tại hoặc `rev-parse` thất bại là ERR-PRJ-02; lỗi quyền ghi hoặc đĩa đầy là ERR-PRJ-04; cây làm việc chính có thay đổi chưa commit ở tệp sắp ghi là ERR-DOC-02. Phiên bản git tối thiểu 2.40; thấp hơn thì SYS-07 lúc khởi động.

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): bộ nhớ đệm cho NFR-09. HEAD đọc thẳng từ tệp ref (`packages/core/git/refs.ts`), không gọi lệnh git; danh sách tệp của một commit giữ trong bộ nhớ LRU; nội dung blob nhớ theo mã băm, chỉ nhớ blob tới 64 MB; `openRepoCached` dùng lại đối tượng kho theo đường dẫn. Khi bộ nhớ ấm, một lần mở trang không chạy lệnh git nào.


### 5.3. CMP-03 Chỉ mục và kiểm tra truy vết

Sổ loại mã. Thứ tự tầng dùng để xác định chiều liên kết; loại cùng số tầng là cùng tầng.

| Loại | Định dạng | Tầng | Liên kết lên bắt buộc tới |
|---|---|---|---|
| BO | `BO-\d{2}` | 1 | (không) |
| BRQ | `BRQ(-[A-Z0-9]{2,4})?-\d{2}` | 2 | BO hoặc BRQ cha |
| FR | `FR-[A-Z0-9]{2,4}-\d{2}` | 3 | BRQ |
| NFR | `NFR-\d{2}` | 3 | BRQ hoặc BO |
| BR | `BR-[A-Z0-9]{2,4}-\d{2}` | 4 | FR |
| UC | `UC-\d{1,2}\.\d{1,2}` | 4 | FR |
| SCR | `SCR-\d{2,3}` | 4 | FR |
| API | `API-\d{2}` | 4 | FR |
| ERR | `ERR-[A-Z0-9]{2,4}-\d{2}` | 4 | (không) |
| ADR | `ADR-\d{3}` | 5 | NFR hoặc FR |
| CMP | `CMP-\d{2}` | 5 | FR hoặc NFR |
| TSK | `TSK-\d{3,}` | 6 | FR và CMP |
| TC | `TC-[A-Z0-9]{2,4}-\d{3}` | 7 | FR, BR, SCR hoặc API |
| DEF | `DEF-\d{3,}` | 8 | TC hoặc FR |
| REL | `REL-\d+\.\d+\.\d+` | 9 | FR |
| OPS | `OPS-\d{2,3}` | 10 | CMP hoặc NFR |
| UG | `UG-\d{2,3}` | 10 | UC hoặc SCR |
| CHK | `CHK-[A-Z0-9]{2,4}-\d{2}` | (ngoài chuỗi) | (không) |
| CR | `CR-\d{2,}` | (ngoài chuỗi) | (không) |

Mã TSK, DEF, REL, CR được khai báo bằng tệp YAML trong `.sdlc` chứ không bằng Markdown; chỉ mục nạp chúng qua bộ chuyển của gói giai đoạn (`codeKinds[].loader`). Một bộ chuyển nhận ảnh chụp của commit và trả hai danh sách: mã khai báo (vị trí là đường dẫn tệp YAML và dòng của khóa) và tham chiếu từ mã đó tới mã khác; chỉ mục lập liên kết từ các tham chiếu này như với tham chiếu trong vùng khai báo. Mã nạp từ `.sdlc` không có bản dịch nên được ghi cho mọi ngôn ngữ có trong dự án. Bộ chuyển của mã TSK có từ Pha 0 (gói giai đoạn 5, `packages/stages/s5/src/task-codes.ts`): mỗi tệp `.sdlc/stages/S5/tasks/*.yaml` khai báo mã ở trường `code`, tham chiếu tới các mã ở `frCodes` và `cmp`; lệnh `sdlc check` và máy chủ dùng cùng danh sách bộ chuyển. Bộ chuyển của DEF, REL, CR làm cùng gói giai đoạn tương ứng và CMP-10; cho tới lúc đó tham chiếu tới các mã này bị CHK-COR-03 báo. Cột cuối là mặc định; gói giai đoạn khai báo chính xác tầng mà cổng của mình chịu trách nhiệm qua `layers` (CHK-COR-04).

Dựng chỉ mục `buildIndex(snap) -> Index`:

1. Với mỗi tệp trong `docs/` có đuôi `.vi.md` hoặc `.en.md`: lấy kết quả `parseDocument` từ bộ đệm theo mã băm blob, không có thì phân tích. Một tệp lỗi làm cả lần dựng dừng với ERR-TRC-01 kèm tên tệp và dòng.
2. Nạp mã và tham chiếu từ `.sdlc` qua bộ chuyển của các gói giai đoạn.
3. Lập ba bảng: `codes` (khóa: mã và ngôn ngữ), `refs` (mã nguồn hoặc rỗng, mã đích, vị trí), `links` (mã nguồn, mã đích, chiều). Tham chiếu sinh ra do mở một khoảng mã mà mã đích nằm giữa hai đầu khoảng và không có trong `codes` thì bị bỏ (mục 3.5 của DDD tổng quan).
4. Liên kết được lập trên bản ngôn ngữ gốc của dự án. Bản dịch chỉ dùng cho CHK-COR-06.

Bốn loại vi phạm của `checkTrace` (FR-TRC-02), mỗi vi phạm có đủ trường của `Violation` (FR-TRC-03):

| Loại | `check` | Điều kiện |
|---|---|---|
| Mã sai định dạng | CHK-COR-01 | Mã khai báo không khớp định dạng của loại ghi ở chỉ thị |
| Mã trùng | CHK-COR-02 | Một mã có hai vị trí khai báo trong cùng ngôn ngữ |
| Tham chiếu tới mã không tồn tại | CHK-COR-03 | Mã đích của một tham chiếu không có trong `codes` |
| Mã mồ côi | CHK-COR-04 | Mã còn hiệu lực của tầng có liên kết lên bắt buộc mà không có liên kết nào với mã thuộc loại cho phép. Liên kết được tính dù khai báo ở đầu nào: ở dòng của mã tầng dưới dẫn mã tầng trên, hoặc ở dòng của mã tầng trên dẫn mã tầng dưới |

Tỷ lệ phủ `coverage(upper, lower, scope)` theo BR-COR-21: `B` là số mã còn hiệu lực của tầng trên trong phạm vi; `A` là số mã trong `B` có ít nhất một liên kết với mã tầng dưới, khai báo ở đầu nào cũng tính. `B = 0` trả `null` và giao diện hiện "Không áp dụng". Giá trị là `floor(A × 1000 ÷ B) ÷ 10`, tính bằng số nguyên để không có sai số dấu phẩy động. Ví dụ của SRS: `floor(39 × 1000 ÷ 41) ÷ 10 = floor(951,2) ÷ 10 = 95,1`. Hàm `truncate1(a, b)` này được dùng chung cho BR-COR-23 và BR-COR-24.

Ma trận truy vết (FR-TRC-06): mỗi dòng xuất phát từ một mã của tầng đầu tiên được chọn; các cột kế tiếp là tập mã của từng tầng đạt tới được qua liên kết xuống. Bộ lọc `onlyGaps` giữ dòng có ít nhất một cột rỗng. Bộ lọc `phase` giữ FR, NFR có pha nhỏ hơn hoặc bằng giá trị lọc.

Duyệt chuỗi `neighbors(code)` (FR-TRC-07) trả mã ở tầng trên và tầng dưới trực tiếp. `closure(codes)` (FR-CHG-02) duyệt theo chiều rộng theo cả hai chiều: đi xuống tới mọi mã phụ thuộc, đi lên một bước tới mã cha trực tiếp để người duyệt biết nguồn gốc; không đi xuống từ mã cha, để danh sách không lan sang nhánh khác.

### 5.4. CMP-04 Bộ máy cổng

`submitToGate(actor, gate, docIds, part)`:

1. Kiểm quyền `gate.submit`. Kiểm `stageOpen(gate, part)`; kiểm chuỗi phía trước không có cổng Mở lại (ERR-GAT-06); cổng 7 kiểm cổng 8 (ERR-S7-10). Mỗi tài liệu phải ở Nháp hoặc Cần cập nhật (ERR-DOC-01).
2. Tài liệu nào có nội dung khác phiên bản đã ký gần nhất, hoặc chưa từng nộp ở phiên bản hiện tại sau khi bị trả lại: gọi `bumpVersion`, tạo một commit `gate.bump`.
3. Chạy bước thu thập của các CHK có `needs` (mục 6.2 của DDD tổng quan); kết quả được commit vào `.sdlc/stages`.
4. Lấy `commit = contentCommit(gate)`; dựng `Snapshot`; `runGate(snap, gate)`.
5. Ghi `submissions/<seq>.yaml` với `result = fail` khi có CHK loại Chặn không đạt; commit `gate.submit`. Số `seq` là số tệp lớn nhất cộng 1.
6. `result = pass`: gọi `startRun` với tác tử `review` của giai đoạn (FR-GAT-06). Phiên review là tiến trình mới, đầu vào chỉ gồm tệp của `docs(gate)` tại `commit`, skill review và danh sách CHK loại Gắn cờ; không có lịch sử của phiên soạn. Khi lần chạy kết thúc, bộ điều phối gọi lại `recordReview`.
7. `recordReview(gate, seq, runId, flags)`: gộp điểm gắn cờ của tác tử với vi phạm của các CHK loại Gắn cờ tất định, đánh số `id` từ 1, ghi `<seq>.review.yaml`, commit `gate.review`. Lần chạy review lỗi thì không có tệp review; cổng ở Đang soạn và người soạn bấm `runReview` để chạy lại.

Tác tử review ghi kết quả vào một tệp duy nhất `review.json` trong cây làm việc của nó theo lược đồ `Flag[]`; đó là tệp duy nhất nó được ghi. Bộ điều phối đọc tệp, kiểm lược đồ, rồi bỏ cây làm việc. Tác tử review không sửa được tài liệu.

`resolveFlag`: ghi vào `<seq>.resolutions.yaml` (tệp riêng để tệp review không bị sửa); chỉ người giữ vai trò ký của cổng được gọi (ERR-GAT-05).

`approveSubmission(actor, gate, seq, signRole, note)`, kiểm theo thứ tự:

1. `actor.signRoles` chứa `signRole` và `signRole` thuộc `GateConfig.signRoles`: không thì ERR-GAT-05.
2. `seq = sub(gate).seq` và `sub.commit = contentCommit(gate)`: không thì ERR-GAT-07.
3. `sub.result = pass` và có tệp review: không thì ERR-GAT-02.
4. Mọi điểm gắn cờ có `resolution`: không thì ERR-GAT-04.
5. Chưa có hồ sơ của `signRole` trên lần nộp này; có rồi thì trả hồ sơ cũ, không ghi thêm.
6. Tính `authorIsSigner`: so `actor.email` với email tác giả của commit `sub.commit` và của mọi commit chạm `docs(gate)` kể từ lần ký đủ gần nhất (FR-GAT-12).
7. Ghi `signoffs/G<n>/<seq>-<signRole>.yaml` gồm bản sao của tài liệu, kết quả CHK và điểm gắn cờ kèm cách xử lý (FR-GAT-10); commit `gate.sign`.

Không có hàm xóa hoặc sửa hồ sơ ký trong giao diện công khai của thành phần (FR-GAT-11). `returnSubmission` kiểm bước 1 và 2, đòi `reason` từ 10 đến 2.000 ký tự (ERR-GAT-03), ghi `returns/<seq>.yaml`.

Tỷ lệ qua cổng lần đầu `firstPassRate(scope)` theo BR-COR-23: `D` là tập `docId` xuất hiện trong ít nhất một lần nộp thuộc phạm vi; với mỗi tài liệu lấy lần nộp có `seq` nhỏ nhất chứa nó; tài liệu thuộc `C` khi lần nộp đó có `result = pass` và không có bản ghi trả lại. Kết quả `truncate1(|C|, |D|)`; ví dụ `truncate1(6, 8) = 75,0`.

Lệnh `sdlc gate <n>` gọi bước 4 trên commit đầu nhánh, in kết quả CHK loại Chặn và Thống kê, không ghi gì vào repo và không chạy review (FR-GAT-15).

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): quy tắc tăng phiên bản khi nộp (bước 2). Phiên bản tăng khi phiên bản hiện tại bằng phiên bản của lần nộp đủ chữ ký gần nhất chứa tài liệu, hoặc của một lần nộp bị trả lại; nộp lần đầu và nộp lại sau CHK không đạt giữ nguyên phiên bản. `listSignoffs` trả mỗi hồ sơ kèm `validity` (valid, invalid, superseded). Điều kiện và mã lỗi của duyệt, trả lại theo `packages/core/gate/sign.ts`; lần nộp không đạt CHK Chặn không duyệt được (ERR-GAT-02).


### 5.5. CMP-05 Dự án và phân quyền

`createProject`: mã sai mẫu `^[A-Z0-9-]{3,20}$`, tên hay mô tả sai độ dài, gói miền không có thì trả SYS-02 kèm tên trường; mã đã có trong sổ đăng ký thì ERR-PRJ-01; `checkRepo` (ERR-PRJ-02, ERR-PRJ-04; repo có HEAD không trỏ vào nhánh nào cũng trả ERR-PRJ-04 kèm lý do `detached HEAD`, vì `mainBranch` là nhánh đang chọn lúc tạo); repo đã có `.sdlc/project/project.yaml` với mã khác, hoặc đường dẫn đã có trong sổ đăng ký (ERR-PRJ-03); tạo cây thư mục ở mục 2.2 của DDD tổng quan với tệp `.gitkeep`, `project.yaml`, `users.yaml` (người tạo giữ mọi quyền và mọi vai trò ký), `counters.yaml` rỗng; một commit `project.create` (tác giả là người tạo, có dòng `Sdlc-Action: project.create`; không có dòng lưu vết vì tạo dự án không thuộc 7 thao tác của NFR-15); thêm `ProjectRef` vào `config.yaml`. Repo đã có `.sdlc` với cùng mã thì chỉ đăng ký lại, không ghi (dùng khi chuyển máy).

`users.yaml` có hai danh sách: `users` (`User`) và `roles` (`RoleAssignment`), cùng dạng với đầu ra của `listUsers`. Người dùng mới thêm chưa có phân vai thì không có quyền nào. `project.yaml`, `users.yaml` sai lược đồ thì trả SYS-01 kèm tên tệp, đường dẫn tới trường sai và lý do, như `config.yaml` ở mục 5.13; `schemaVersion` mới hơn bản cài đặt thì trả SYS-08 ngay khi đọc. `updateProject`, `saveGateConfig`, `addUser`, `assignRoles` ghi kèm mã băm blob lúc đọc; tệp đã đổi từ lúc đọc thì trả ERR-DOC-02 (409), không ghi.

Bảng quyền. Quyền hệ thống: Quản trị dự án (`admin`), Người soạn (`author`), Người ký (`signer`), Người xem (`viewer`). Vai trò ký là danh sách riêng theo cổng và chỉ có nghĩa với người có quyền `signer`.

| Thao tác (`action`) | admin | author | signer | viewer |
|---|---|---|---|---|
| `project.read`, mọi thao tác đọc, `export.create`, `trace.check` | Có | Có | Có | Có |
| `project.update`, `project.users`, `project.gateConfig`, `connection.update` | Có | | | |
| `document.edit`, `code.allocate`, `item.retire` | | Có | | |
| `agent.start`, `agent.stop`, `translate.start` | | Có | | |
| `gate.submit`, `review.rerun` | | Có | | |
| `gate.resolveFlag`, `gate.approve`, `gate.return` | | | Có, và giữ vai trò ký của cổng | |
| `cr.create`, `cr.editImpact` | | Có | Có | |
| `cr.approve`, `cr.reject` | | | Có, và giữ một vai trò ký của cổng chứa tài liệu của mã bị thay đổi | |
| `eval.run` | Có | Có | | |
| Thao tác riêng của giai đoạn | Theo bảng quyền ở mục 5 của từng DDD chi tiết | | | |

Một người có thể giữ nhiều quyền. Ở Pha 0 đến Pha 2 chỉ có một người dùng cục bộ, được tạo ở SCR-01 và giữ cả bốn quyền (FR-PRJ-08); bảng quyền vẫn được kiểm trong mọi lời gọi để Pha 3 thêm người dùng mà không đổi lõi. Từ chối quyền trả ERR-PRJ-05. Dòng lưu vết `denied` chỉ ghi khi thao tác thuộc 7 thao tác của NFR-15: sửa cấu hình dự án và cấu hình cổng, phân vai, đổi kết nối Claude, ký, trả lại, duyệt và từ chối CR.

Mức rủi ro (FR-PRJ-10): trước Pha 4, `GateConfig.required` luôn là `true` và giao diện khóa trường này. Từ Pha 4, đổi mức rủi ro đặt lại `required` theo bảng của gói miền (`pack.yaml`, khóa `riskMatrix`), người quản trị sửa tiếp được.

### 5.6. CMP-06 Bộ điều phối tác tử

`startRun(actor, {stage, agentType, target, instruction})`:

1. Kiểm quyền `agent.start`. Kết nối chưa cấu hình: ERR-AIC-01. Mô hình của cặp (giai đoạn, loại tác tử) lấy từ `Project.agentModels`, không có thì lấy mô hình đầu tiên của `ClaudeConnection.models`; không thuộc danh sách: ERR-AIC-04.
2. Tác tử loại soạn: `stageOpen(stage)` sai thì ERR-GAT-01; đã có lần chạy loại soạn `running` trên giai đoạn thì ERR-AIC-06 (BR-COR-27). Khóa là tệp `<thư mục dữ liệu>/worktrees/<projectId>/S<n>.compose.lock`. Tác tử review, dịch và tác tử code của TSK không dùng khóa này.
3. Điều kiện riêng của gói giai đoạn (`AgentDefinition.precondition`), ví dụ ERR-S2-01, ERR-S4-01.
4. Sinh `runId`; `worktree.add` nhánh `sdlc/run/<runId>` từ commit đầu nhánh chính vào `<thư mục dữ liệu>/worktrees/<projectId>/<runId>`.
5. Ghi bản ghi `AgentRun` với `outcome = running`, commit `agent.start`.
6. Lập đầu vào của phiên từ `AgentDefinition`: nội dung skill; danh sách tệp đầu vào; thư mục được ghi; công cụ được phép; chỉ dẫn của người dùng nếu có. Bảng thuật ngữ của gói miền luôn nằm trong tệp đầu vào của tác tử dịch (FR-PUB-10).
7. Gọi `claude.runSession` với `cwd` là cây làm việc phụ. Trả `AgentRun` ngay; phần còn lại chạy nền.

Xử lý luồng sự kiện trong lúc chạy:

- Mỗi sự kiện của bộ nối được đánh `seq`, đẩy vào bộ đệm của lần chạy và phát qua SSE (FR-AIC-06).
- Ranh giới đơn vị: skill yêu cầu tác tử ghi một dòng `<<unit-done: <tên đơn vị>>>` vào đầu ra sau khi xong một đơn vị (một mục, một CMP, một tài liệu). Khi thấy dòng này, và một lần nữa khi phiên kết thúc, bộ điều phối chạy `commitUnit`.
- 10 phút không có sự kiện: phát `stalled`. Người soạn chọn dừng hoặc chờ; hệ thống không tự dừng.

`commitUnit(run, unitName)`:

1. `changedFiles` trong cây làm việc phụ.
2. Kiểm phạm vi ghi: mọi tệp phải nằm trong thư mục được ghi của `AgentDefinition`, không thuộc `.sdlc/`, không thuộc `.git/`, không phải liên kết tượng trưng, kích thước tối đa 2 MB. Với tác tử "viết lại một mục" và "sửa một màn hình", tập tệp và tập mục được phép hẹp hơn do gói giai đoạn cung cấp (ERR-S2-03, ERR-S4-05).
3. Kiểm cấu trúc: mỗi tệp `.md` qua `parseDocument`; mỗi tệp `_data/*.yaml` qua lược đồ của nó.
4. Kiểm mã: mã khai báo mới phải nằm trong dải mà bộ điều phối cấp trước cho lần chạy (mỗi lần chạy được cấp sẵn một dải 50 số cho mỗi tiền tố nó được phép khai báo, ghi trong đầu vào của phiên; số chưa dùng trả lại `counters.yaml` khi kết thúc bằng cách không ghi nhận, vì số cấp chỉ tăng theo mã thực có).
5. Đạt: chép các tệp vào cây làm việc chính và `commit` một commit với `Sdlc-Action: agent.unit`, `Sdlc-Run`; tác giả là người chạy, tên người commit ghi thêm loại tác tử. Thêm `RunUnit` với `status = committed`.
6. Không đạt: `git checkout -- .` và `git clean -fd` trong cây làm việc phụ để bỏ thay đổi của đơn vị; thêm `RunUnit` với `status = rejected` và `rejectReason`; phát sự kiện `unit_rejected` nêu tệp vi phạm. Lần chạy tiếp tục với đơn vị kế.

Kết thúc: tính lượng sử dụng và chi phí; ghi bản ghi `AgentRun` lần cuối, commit `agent.end`; `worktree.remove`; nhả khóa. `stopRun` gửi tín hiệu kết thúc cho tiến trình Claude Code, chờ 5 giây rồi buộc dừng. Trên Windows, `claude` cài bằng npm là lớp vỏ `claude.cmd` bọc tiến trình `claude.exe`, và tín hiệu gửi cho tiến trình con trực tiếp không tới `claude.exe` (phép thử TSK-003: phiên chạy tiếp 36,8 giây sau tín hiệu); vì vậy trên Windows `stopRun` dừng cả cây tiến trình bằng `taskkill /PID <pid> /T /F` (phép thử: thoát sau 1,5 giây); thay đổi chưa thành đơn vị bị bỏ cùng cây làm việc phụ, nên repo không còn tệp dở (tiêu chí chấp nhận 8). Các đơn vị đã commit được giữ.

Chi phí theo BR-COR-22, tính bằng số nguyên trên đơn vị 10⁻⁶ của đơn vị tiền: `cost = (inputTokens × priceIn + outputTokens × priceOut) ÷ 1.000.000`, với đơn giá đọc từ `ClaudeConnection.prices` tại lúc kết thúc; làm tròn nửa lên tới 4 chữ số thập phân. Ví dụ theo SRS: `(120.000 × 3,00 + 30.000 × 15,00) ÷ 1.000.000 = 0,81`. Kết nối thuê bao: `cost` trống, `costNote = subscription`. Mô hình chưa có đơn giá: `cost` trống, `costNote = no_price`.

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): `AgentDefinition` thêm `writeFiles` (tệp đơn vị được ghi), `keepOut` (tệp không được chạm), `finish` (bước kết thúc sau mọi đơn vị) và `beforeUnit` (kiểm trước khi ghi một đơn vị). Sự kiện tiến độ thêm `unitDone`. Khi máy chủ khởi động, bản ghi lần chạy còn `running` không có tiến trình được đóng với kết quả lỗi. SSE gửi gói giữ kết nối mỗi 15 giây và phát lại theo Last-Event-ID. Tác tử review ở `core/gate/review.ts`: `review.json` là mảng Flag; các trường `id`, `resolution`, `resolvedBy` do SDLC Studio gán nên bị bỏ qua nếu tác tử chép vào; nộp đạt thì tự chạy review.


### 5.7. CMP-07 Bộ nối Claude

Thực hiện API-01 theo ADR-006. Bộ nối chạy tệp `claude` do người dùng tự cài, tìm qua `PATH` hoặc `InstallConfig.claudePath`, và không sửa, không đóng gói lại tệp này.

Lệnh của một phiên:

```text
claude -p --output-format stream-json --verbose
       --model <model>
       --allowedTools <danh sách công cụ>
       --add-dir <từng thư mục đầu vào ngoài cwd>
       --permission-mode acceptEdits
       --append-system-prompt-file <tệp skill đã ghép>
```

Chỉ dẫn của lần chạy được đưa qua đầu vào chuẩn. Mọi đường dẫn truyền cho `claude` (`cwd`, `--add-dir`, tệp skill) được chuẩn hóa về dạng dài bằng `fs.realpathSync.native` trước khi tạo tiến trình: Claude Code từ chối công cụ ghi vào đường dẫn chứa tên ngắn 8.3 của Windows (ví dụ `ADMINI~1` trong `%TEMP%`), kể cả với `--permission-mode acceptEdits` (phép thử TSK-003). Tên tham số trên theo tài liệu của Claude Code tại thời điểm lập; bộ nối đọc `claude --version` lúc khởi động và giữ bảng ánh xạ tham số theo phiên bản trong một tệp riêng (`packages/core/claude/cli-flags.ts`), để khi Claude Code đổi tham số thì chỉ sửa một chỗ (rủi ro 1 của TSD).

Hai cách xác thực:

| Cách | Bộ nối làm gì | SDLC Studio lưu gì |
|---|---|---|
| Thuê bao (`subscription`) | Chạy `claude` với biến môi trường không có `ANTHROPIC_API_KEY`. Claude Code dùng phiên đăng nhập mà người dùng đã tạo bằng chính Claude Code. SCR-20 hướng dẫn người dùng tự mở cửa sổ dòng lệnh, chạy `claude` rồi gõ `/login` (nút mở sẵn cửa sổ dòng lệnh để sau Pha 0, yêu cầu thay đổi số 12); SDLC Studio không đọc, không nhận, không chuyển tiếp thông tin đăng nhập | Chỉ lưu `mode` |
| Khóa API (`api_key`) | Đọc khóa từ kho bí mật của hệ điều hành ngay trước khi tạo tiến trình và truyền qua biến môi trường `ANTHROPIC_API_KEY` của riêng tiến trình con | Khóa ở kho bí mật; `config.yaml` chỉ có 4 ký tự cuối |

Đây là điểm lệch số 1 với SRS (mục 11 của TSD): FR-AIC-03 nói hệ thống lưu thông tin đăng nhập ngoài repo; với thuê bao, hệ thống không lưu gì cả.

Biến môi trường của tiến trình con lấy từ danh sách cho phép: `PATH`, `HOME` hoặc `USERPROFILE`, `APPDATA`, `LANG`, `TMP`, `TEMP`, các biến proxy (`HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY`, nhận cả chữ thường) cùng chứng chỉ của proxy (`NODE_EXTRA_CA_CERTS`, `SSL_CERT_FILE`), `CLAUDE_CONFIG_DIR` (thư mục Claude Code giữ phiên đăng nhập thuê bao), và `ANTHROPIC_API_KEY` khi dùng khóa API. Mọi biến khác của máy chủ không được truyền (yêu cầu thay đổi số 12).

Chuẩn hóa luồng: mỗi dòng JSON của Claude Code được ánh xạ thành `StepEvent` (`step` cho lượt của mô hình và lời gọi công cụ, `file_written` cho công cụ ghi tệp, `usage` cho số token, `ended` cho dòng kết quả cuối). Dòng `rate_limit_event` cho biết mức đã dùng của cửa sổ hạn mức (`utilization`, `resetsAt`, `status`); bộ nối chuyển dòng này thành sự kiện `usage` của luồng, kèm mức đã dùng, để giao diện cảnh báo trước khi hết hạn mức; giá trị không được lưu vào hồ sơ, nên mô hình dữ liệu không đổi. Dòng `system/thinking_tokens` và `system/commands_changed` bị bỏ qua. Dữ liệu phát lại của các trường hợp này ở `packages/core/claude/__fixtures__/`. Nội dung hội thoại không được lưu; chỉ tên công cụ và đường dẫn tệp đi vào `message`.

Ánh xạ lỗi và gọi lại:

| Dấu hiệu | Mã | Gọi lại |
|---|---|---|
| Không tìm thấy `claude` hoặc chưa có `mode` | ERR-AIC-01 | Không |
| Phản hồi 401, 403, hoặc Claude Code báo chưa đăng nhập | ERR-AIC-02 | Không |
| Phản hồi 429 kèm thông báo hết hạn mức, hoặc Claude Code báo hết hạn mức của gói | ERR-AIC-03 | Không |
| `model` ngoài `ClaudeConnection.models` (kiểm trước khi tạo tiến trình) | ERR-AIC-04 | Không |
| Lỗi mạng, phản hồi 5xx, 529 quá tải | ERR-AIC-05 sau lần gọi lại thứ ba | 3 lần, cách 5, 15, 45 giây |
| Dòng `system/permission_denied`, hoặc `permission_denials` của dòng kết quả không rỗng: Claude Code từ chối một lời gọi công cụ mà không có ai duyệt | ERR-PRJ-04 (không ghi được vào repo), kèm tên công cụ và đường dẫn bị từ chối; lần chạy kết thúc là lỗi dù dòng kết quả có `is_error: false` | Không |

Gọi lại chỉ áp dụng khi phiên chưa ghi tệp nào; phiên đã ghi tệp mà mất kết nối thì kết thúc với ERR-AIC-05 và các đơn vị đã commit được giữ. `testConnection` chạy một phiên một lượt với câu lệnh cố định, không công cụ, thời gian chờ 30 giây, và ghi `ConnectionTestResult`. Không dùng `claude auth status` thay cho phiên thật: phép thử TSK-003 gặp trường hợp lệnh này báo đã đăng nhập trong khi phiên thật bị 401. Dấu hiệu nhận biết đã đo: chưa đăng nhập cho dòng `assistant` có `error: authentication_failed` và mã thoát 1; sai mô hình cho `error: model_not_found`, `api_error_status: 404`.

Kiểm tra và lưu kết nối (yêu cầu thay đổi số 12):

- `testConnection` dùng mô hình đầu tiên của `ClaudeConnection.models`, không gọi lại; dòng `ModelCallLog` của lần kiểm tra có `projectCode` là `-` và `stage` là 0. Điểm cuối trả `ConnectionTestResult` với mã 200 cho mọi kết quả (`ok`, `auth_failed`, `quota_exceeded`, `unreachable`, `claude_code_missing`); chỉ hai trường hợp là lỗi: chưa cấu hình (ERR-AIC-01) và Claude Code báo không có mô hình đầu tiên (ERR-AIC-04). Khóa API không còn trong kho bí mật cho kết quả `auth_failed`.
- `saveConnection` kiểm dữ liệu (SYS-02 kèm tên trường), rồi kiểm tra kết nối dự kiến với khóa mới truyền qua biến môi trường của tiến trình con, trước khi ghi gì. Không đạt: trả ERR-AIC-01 đến ERR-AIC-05 tương ứng, kho bí mật, `config.yaml` và lưu vết không đổi. Đạt: ghi khóa vào kho bí mật, ghi `config.yaml` kèm `lastTest`, rồi ghi dòng lưu vết. Chuyển từ khóa API sang thuê bao thì xóa khóa khỏi kho bí mật; bỏ trống ô khóa khi đang dùng khóa API thì giữ khóa cũ. Khóa dài 20 đến 512 ký tự, không có khoảng trắng.
- `file_written` phát khi công cụ ghi (Write, Edit, MultiEdit, NotebookEdit) trả kết quả thành công, không phát lúc gọi công cụ; lần ghi bị từ chối không thành `file_written`.

Mỗi lần tạo tiến trình, bộ nối ghi một dòng `ModelCallLog` (NFR-01). Một kiểm thử tích hợp xác nhận rằng không có đường mã nào tạo tiến trình `claude` mà không qua hàm kiểm danh sách mô hình.

### 5.8. CMP-08 Trình xuất bản

Mô hình trung gian: `parseDocument` cho cây Markdown; trình xuất bản chuyển cây thành `PubDoc` gồm các khối `heading`, `paragraph`, `table`, `list`, `code`, `image`, `diagram`. Từ `PubDoc` có ba bộ sinh:

| Định dạng | Thư viện | Ghi chú |
|---|---|---|
| HTML | `rehype-stringify` và template của gói miền (Handlebars) | Một tệp, CSS nhúng, sơ đồ nhúng dạng SVG |
| DOCX | `docx` | Kiểu đoạn và kiểu bảng lấy từ tệp `template.docx.json` của gói miền; sơ đồ nhúng dạng PNG |
| XLSX | `exceljs` | Bảng đặc tả và ma trận truy vết; mỗi bảng một trang tính; dòng đầu cố định |

Sơ đồ Mermaid được vẽ thành SVG và PNG qua CMP-19 (mở một trang cục bộ có thư viện `mermaid`). Lỗi cú pháp sơ đồ làm bản xuất dừng với ERR-PUB-02 và nêu vị trí.

Trang đầu và chân trang của mọi bản xuất ghi: mã tài liệu, số phiên bản, trạng thái tính, ngôn ngữ, mã commit 12 ký tự, thời điểm xuất (FR-PUB-03). Tài liệu không ở Đã ký: mọi trang mang nhãn "Bản nháp" (tiếng Anh: "Draft") ở đầu trang, và tên tệp có hậu tố `-draft` (FR-PUB-04). Gói miền thiếu template cho loại tài liệu và định dạng: ERR-PUB-01. Tệp được ghi ra tệp tạm rồi đổi tên, nên không có tệp dở khi lỗi. Không có điểm cuối nào nhận tệp DOCX hoặc XLSX để nhập vào nguồn (FR-PUB-05).

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): lệnh `sdlc diagram` vẽ sơ đồ từ dòng lệnh. Khung HTML dùng cú pháp con của Handlebars. Định dạng DOCX khai báo bằng `template.docx.json`. Bộ ghi XLSX tự dựng trên `fflate` thay `exceljs`, vì phụ thuộc của `exceljs` có giấy phép ngoài ADR-022. Bản xuất lưu ở thư mục `<thời điểm>-<6 hex>/`, tên tệp `<mã>-<phiên bản>.<ngôn ngữ>[-draft].<đuôi>`.


### 5.9. CMP-09 Song ngữ và gói miền

`translationStatus(docId, language)`: với mỗi mục cấp 2 của bản gốc, so mã băm hiện tại với `sourceHashes[sectionId]` của bản dịch; trả `in_sync`, `stale` hoặc `missing`. `translateDocument` gọi `startRun` với tác tử `translate` cho các mục `stale` và `missing`; đơn vị commit là mục. Sau khi commit một mục dịch, bộ điều phối cập nhật `sourceHashes` của mục đó trong cùng commit. Tác tử dịch nhận bảng thuật ngữ làm tệp đầu vào bắt buộc và skill yêu cầu giữ nguyên mã, chỉ thị, khối sơ đồ.

Gói miền là một thư mục trong bản cài đặt:

```text
packs/<tên>/
  pack.yaml            tên, phiên bản, ngôn ngữ hỗ trợ, bảng mức rủi ro, CHK bổ sung dạng dữ liệu
  templates/<loại>/<tên>@<n>.<ngôn ngữ>.md   khung mục bắt buộc và chữ mẫu, ở định dạng tệp nguồn
  templates/<loại>/template.docx.json    kiểu trình bày DOCX
  templates/<loại>/template.html.hbs     khung HTML
  glossary.yaml        thuật ngữ vi, en, từ không dùng
  vague-words.yaml     danh mục từ mơ hồ theo ngôn ngữ
```

Gói miền chỉ có dữ liệu; lõi không nạp mã từ gói miền. `pack.yaml` được kiểm theo lược đồ lúc khởi động; gói sai lược đồ không hiện trong danh sách.

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): hai bản ngôn ngữ được so theo mục cấp 2, mỗi mục ở một trong hai trạng thái lệch `missing` (chưa có) hoặc `stale` (bản gốc đổi sau bản dịch). Gói miền được kiểm lược đồ khi nạp, sai trả ERR-TRC-01. Đối tượng của lần chạy dịch viết `<mã>@<ngôn ngữ>[#mục]`.


### 5.10. CMP-10 Quản lý thay đổi

`previewImpact(changedCodes)`: mỗi mã phải tồn tại và còn hiệu lực (ERR-CHG-01). Lấy `closure(changedCodes)` của CMP-03. Mỗi mã trong bao đóng cho một `ImpactLine` gồm giai đoạn và cổng của tài liệu khai báo mã, tài liệu, mục, mã, `source = system`. Mã khai báo trong `.sdlc` (TSK, DEF, REL) cho dòng với `docId` là loại hồ sơ. Kết quả sắp theo giai đoạn, tài liệu, mã; trùng (tài liệu, mục, mã) thì gộp.

`createCr`: nhận danh sách tác động sau khi người dùng sửa; so với `previewImpact` để xác định dòng `manual_add` và `manual_remove`; mỗi dòng sửa tay cần `reason` 5 đến 500 ký tự (ERR-CHG-02). Dòng `manual_remove` được giữ trong tệp để lưu vết nhưng không tham gia mở lại cổng. Mã CR cấp qua `counters.yaml`. Danh sách do hệ thống lập được lưu riêng trong trường `systemImpact` để bộ đề tính BR-COR-24.

`approveCr`: người duyệt phải giữ vai trò ký của cổng chứa tài liệu khai báo ít nhất một mã bị thay đổi (ERR-GAT-05). `reopenedGates` là tập cổng của các dòng tác động còn hiệu lực mà cổng đang ở Đã ký. Ghi `decision`, commit `cr.approve`. Việc tài liệu chuyển Cần cập nhật và cổng chuyển Mở lại là hệ quả của mục 4, không có bước ghi riêng (FR-CHG-05). `rejectCr` đòi lý do 10 đến 2.000 ký tự (ERR-CHG-03).

FR-CHG-07: khi lần nộp ký lại một tài liệu thuộc danh sách tác động, `Submission.crCodes` ghi mã CR, và dòng bảng ghi nhận thay đổi do `bumpVersion` thêm có mã CR ở cột lý do.

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): trạng thái CR là giá trị tính; mã trong CR là tham chiếu, không là khai báo. Bước 4 của `crStatus` so theo lịch sử git kể từ commit `cr.approve`. `submitToGate` tự ghi các CR đang mở lại cổng vào lần nộp.


### 5.11. CMP-11 Báo cáo

Ba hàm đọc, không ghi: `projectOverview` (8 giai đoạn với `gateStatus`, tỷ lệ phủ từng cặp tầng, số CR đang mở, lần chạy gần nhất); `gateReport` (theo cổng: số lần nộp, số lần trả lại, `firstPassRate`, thời gian từ lần nộp đạt tới khi đủ chữ ký); `usageReport` (theo giai đoạn và loại tác tử: số lần chạy, tổng thời gian, token vào, token ra, tổng chi phí của các lần `priced`, số lần `no_price` và `subscription` báo riêng, không cộng vào tổng).

### 5.12. CMP-12 Bộ đề đánh giá

Một bộ đề là một thư mục:

```text
<bộ đề>/
  suite.yaml                      tên, phiên bản, danh sách dự án mẫu
  <dự án mẫu>/repo/               repo git mẫu (chỉ dữ liệu mẫu, FR-EVL-04)
  <dự án mẫu>/expected.yaml       lỗi cài sẵn theo giai đoạn: mã CHK và vị trí mong đợi; CR mẫu và đáp án tác động
  results/<runId>.yaml            kết quả từng lần chạy
```

`runEval(suitePath, stages)`: với mỗi dự án mẫu, chép `repo/` vào thư mục tạm; với mỗi giai đoạn chạy `runGate`; lỗi cài sẵn được tính là phát hiện khi có vi phạm trùng `check` và `docId` và dòng lệch không quá 2. Với mỗi CR mẫu: chạy `previewImpact` và tính theo BR-COR-24: `E` là số dòng đáp án có trong danh sách hệ thống, `F` là số dòng đáp án, tỷ lệ `truncate1(E, F)`, số dòng thừa là số dòng hệ thống không có trong đáp án. Ví dụ `truncate1(11, 12) = 91,6` và 2 dòng thừa. Phần cần tác tử (đánh giá chất lượng skill) chỉ chạy khi có kết nối Claude; không có thì giai đoạn đó ghi "bỏ qua phần tác tử" và lệnh vẫn kết thúc với mã thoát 0. `EvalRun` ghi phiên bản bản cài đặt (`appVersion`) và mã băm của thư mục skill (FR-EVL-03). `suite.yaml` có `schemaVersion`, `name`, `version`, `projects`; `expected.yaml` có `schemaVersion`, `project`, `description` và danh sách `seeded` (giai đoạn, loại vi phạm hoặc mã CHK, tài liệu, dòng, mã, ghi chú). Ở Pha 0 giai đoạn 0 (lõi) chấm lỗi truy vết; lỗi cài sẵn của giai đoạn 1 đến 8 chỉ được đếm và ghi chú (yêu cầu thay đổi số 12).

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): `expected.yaml` của bộ đề có danh sách `crs` để chấm tác động CR. `startEvalRun` chạy đồng bộ và không đòi kết nối Claude khi bộ đề không có phần chấm bằng tác tử. Bộ đề đi kèm ở `evals/library/`.


### 5.13. CMP-13 Kho bí mật và cấu hình bản cài đặt

`config.yaml` được đọc và ghi qua một hàm duy nhất có khóa tệp; quyền tệp đặt 600 trên macOS và Linux. Bí mật đi qua giao diện `SecretStore` với ba hàm `get`, `set`, `delete`, khóa dạng `sdlc-studio/<loại>/<tên>`; bản thực hiện dùng `@napi-rs/keyring` (Windows Credential Manager, macOS Keychain, Secret Service trên Linux). Máy Linux không có Secret Service: `set` trả SYS-07 kèm hướng dẫn, hệ thống không rơi về lưu tệp thường. Không có điểm cuối nào trả giá trị bí mật; `getConnection` chỉ trả `last4`.

`runDoctor` kiểm: phiên bản Node.js, git, Claude Code, Chromium của Playwright, quyền ghi thư mục dữ liệu, kho bí mật dùng được; mỗi mục trả tên, phiên bản thấy, phiên bản cần, có bắt buộc không, đạt hay không. Mục bắt buộc: Node.js 24 trở lên, git 2.40 trở lên, Claude Code 2.1 trở lên (nhánh phiên bản đã thử ở TSK-003), quyền ghi thư mục dữ liệu. Mục không bắt buộc: Chromium của Playwright (cần từ giai đoạn 4), kho bí mật (chỉ cần khi kết nối bằng khóa API), và với mỗi dự án đã đăng ký, lịch sử lưu vết không có dòng bị sửa hoặc xóa (mục 9 của DDD tổng quan). Lỗi đọc hoặc ghi `config.yaml` (tệp hỏng, sai lược đồ, không ghi được) trả SYS-01 kèm tên tệp; lược đồ mới hơn bản cài đặt trả SYS-08 (yêu cầu thay đổi số 9).

### 5.14. CMP-14 Lưu vết và nhật ký

`audit(actor, action, target, result, extra)` được gọi ở cuối mỗi hàm nghiệp vụ có tác dụng ghi thuộc danh sách thao tác của NFR-15 (thuộc tính `action` của `AuditRecord`), kể cả khi bị từ chối quyền. Thao tác trên tài liệu (lưu mục, cấp mã, bỏ mục, `sdlc migrate`) không có dòng lưu vết riêng: commit của chúng đã ghi tác giả và dòng `Sdlc-Action`. Với thao tác tạo commit, dòng lưu vết được thêm vào `.sdlc/audit/<năm>-<tháng>.jsonl` trong chính commit đó qua phần ghi thêm (`appends`) của hàm `commit` (mục 4.5 của DDD tổng quan), nên lưu vết và thay đổi không tách rời; thao tác không đổi gì thì không có commit và không có dòng lưu vết (yêu cầu thay đổi số 9). Với thao tác bị từ chối, dòng lưu vết được gom và ghi cùng commit kế tiếp của dự án, hoặc sau 60 giây bằng một commit `audit.flush`. Quy tắc che bí mật ở mục 9 của DDD tổng quan.

### 5.15. CMP-15 Máy chủ web

Fastify với ba phần cắm: kiểm lược đồ từ `openapi.yaml` (`fastify-openapi-glue`), cookie phiên, phục vụ tệp tĩnh. Mỗi `operationId` ánh xạ tới đúng một hàm của lõi hoặc của gói giai đoạn; máy chủ không chứa quy tắc nghiệp vụ. Trình tự xử lý một yêu cầu: kiểm `Host` và `Origin`; kiểm phiên; kiểm lược đồ; nạp `Actor` từ `users.yaml` của dự án; gọi hàm; `Result` lỗi thì ánh xạ mã sang HTTP theo mục 7 của DDD tổng quan và điền thông báo; ghi thời gian xử lý vào nhật ký vận hành. Phiên nằm trong bộ nhớ; khởi động lại máy chủ thì người dùng mở lại địa chỉ có mã khởi động mới. Chỉ `exchangeToken` không cần phiên (`security: []` trong `openapi.yaml`), vì đó là bước đổi mã khởi động lấy phiên; mã sai, đã dùng hay hết hạn trả 403 ERR-PRJ-05.

### 5.16. CMP-16 Giao diện web

React với Vite; định tuyến bằng React Router; dữ liệu máy chủ qua TanStack Query; kiểu dữ liệu và hàm gọi sinh từ `openapi.yaml` bằng `openapi-typescript`; thành phần giao diện Mantine (chủ sản phẩm xác nhận ngày 29/11/2026, Open item 54 đã đóng). Mỗi màn hình có bốn trạng thái dữ liệu theo thiết kế giai đoạn 4: đang tải, rỗng, lỗi, có dữ liệu; trạng thái lỗi khi tải dữ liệu hiện ERR-PRJ-06 theo mục 7 của DDD tổng quan, trừ khi máy chủ trả một mã ERR riêng. Đường dẫn: `/setup` (SCR-01), `/projects` (SCR-02, SCR-03), `/p/:projectId` (SCR-04), `/p/:projectId/settings/*` (SCR-05, SCR-19, SCR-20, SCR-21), `/p/:projectId/stage/:n` (SCR-06 và màn hình của gói giai đoạn), `/p/:projectId/doc/:docId` (SCR-07, SCR-08, SCR-09), `/p/:projectId/gate/:n/*` (SCR-10, SCR-11, SCR-12), `/p/:projectId/trace/*` (SCR-13, SCR-14), `/p/:projectId/cr/*` (SCR-15, SCR-16), `/p/:projectId/reports/*` (SCR-17, SCR-18), `/p/:projectId/runs/*` (SCR-22), `/evals` (SCR-23).

Soạn mục ở SCR-07 dùng ô văn bản Markdown với xem trước; không dùng trình soạn thảo trực quan ở Pha 0 đến Pha 2 để nội dung lưu đúng như người dùng gõ. Sơ đồ vẽ bằng `mermaid` phía trình duyệt với `securityLevel: 'strict'`. Mỗi màn hình đặt `data-scr="<mã SCR>"` ở phần tử gốc để kiểm thử giao diện và việc chụp ảnh của giai đoạn 8 tìm được. Thiết kế chi tiết từng màn hình thuộc giai đoạn 4.

Tiêu đề `Content-Security-Policy: default-src 'self'` (mục 7 của DDD tổng quan) chặn thẻ `<style>` mà `MantineProvider` chèn vào trang theo mặc định. Vì vậy biến CSS của chủ đề và lớp toàn cục của Mantine được sinh sẵn thành tệp CSS từ `docs/UIUX/tokens.json` bằng `tools/dev/tokens-to-theme.mjs` và nạp như tệp tĩnh; `MantineProvider` chạy với `withCssVariables` và `withGlobalClasses` bằng false; giao diện không dùng thuộc tính kiểu theo khung nhìn (responsive style props) của Mantine, vì thuộc tính đó cũng sinh thẻ `<style>`. CSP giữ nguyên (yêu cầu thay đổi số 11).

Sơ đồ `mermaid` được vẽ trong một khung ẩn cùng nguồn `/mermaid-frame.html`, vì `mermaid` chèn thẻ `<style>` và thuộc tính `style` khi đo chữ. Riêng trang khung này nhận tiêu đề `Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'` và `X-Frame-Options: SAMEORIGIN`; trang chính giữ CSP của mục 7 DDD tổng quan. Khung tách thẻ `<style>` và thuộc tính `style` khỏi SVG trước khi gửi (CSS gửi riêng, thuộc tính `style` đổi thành `data-sdlc-style`), vì trình duyệt mới áp CSP của trang chính cho cả tài liệu dựng bằng `DOMParser`. SVG trả về trang chính được làm sạch (bỏ `script`, `foreignObject`, thuộc tính `on*`, liên kết ngoài), CSS của sơ đồ nạp qua CSSOM và kiểu nội dòng gán lại qua `style.cssText`. Danh sách tài liệu theo giai đoạn ở `/p/:projectId/stage/:n` là phần tài liệu của SCR-06; ô giai đoạn trên SCR-04 dẫn tới đó. `Modal` của Mantine chạy với `lockScroll` bằng false vì phần khóa cuộn cũng chèn thẻ `<style>` (yêu cầu thay đổi số 12).

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): đường dẫn của các màn hình làm ở Pha 1: SCR-08 đến SCR-16, SCR-18, SCR-21 đến SCR-23 dưới `/p/:projectId/`; SCR-25 đến SCR-29 ở `/p/:projectId/stage/1/{idea,clarify,market,objectives,open-items}`; SCR-31 đến SCR-37 ở `/p/:projectId/stage/2/{brd-review,functions,spec,screens,api,diagrams,quality}`. Thanh điều hướng thêm hai nhóm "Tác tử và báo cáo" và "Giai đoạn".


### 5.17. CMP-17 Giao diện dòng lệnh

| Lệnh | Gọi | Cần máy chủ | Cần mạng |
|---|---|---|---|
| `sdlc serve [--port n] [--no-open]` | Khởi động CMP-15, in địa chỉ có mã khởi động, mở trình duyệt | (là máy chủ) | Không |
| `sdlc check [repo] [--format table\|json] [--commit c]` | `checkTrace` (API-03) | Không | Không |
| `sdlc gate <n> [repo] [--format ...]` | `runGate` (API-04) | Không | Không |
| `sdlc collect <n> [repo]` | Bước thu thập của cổng n | Không | Có, tùy CHK |
| `sdlc eval [bộ đề] [--stage n] [--format table\|json]` | `runEval` (API-05); bỏ trống bộ đề thì dùng bộ đề đi kèm bản cài đặt (yêu cầu thay đổi số 12) | Không | Chỉ phần tác tử |
| `sdlc migrate [repo]` | Chuyển định dạng tệp và lược đồ `.sdlc` | Không | Không |
| `sdlc doctor [--format table\|json]` | `runDoctor`; mã thoát 0 khi mọi mục bắt buộc đạt, 1 khi có mục bắt buộc không đạt, 2 khi không chạy được | Không | Không |

`check`, `gate`, `eval` không đọc `config.yaml` của bản cài đặt và không cần dự án được đăng ký: chúng chỉ cần thư mục repo, để chạy được trong CI (NFR-19, UC-4.4). Mã thoát theo [integrations.yaml](api/integrations.yaml). Đầu ra `json` là đúng đối tượng mà điểm cuối tương ứng trả về, với khóa sắp theo thứ tự cố định; một kiểm thử so từng byte đầu ra của `sdlc check --format json` với phản hồi của `checkTrace` trên cùng commit (tiêu chí chấp nhận 2).

### 5.18. CMP-18, CMP-19, CMP-20 Ba bộ nối ra ngoài

Hợp đồng ở [integrations.yaml](api/integrations.yaml): CMP-18 thực hiện API-09, API-11, API-12; CMP-19 thực hiện API-07; CMP-20 thực hiện API-06, API-10. Điểm thiết kế chung:

- Mỗi bộ nối nhận một danh sách đích cho phép từ bên gọi và từ chối trước khi làm bất cứ việc gì nếu đích nằm ngoài danh sách: CMP-19 và CMP-20 so nguồn gốc của địa chỉ với `Environment.baseUrl` của dự án và với `127.0.0.1` của bản cài đặt; CMP-18 chỉ chạy lệnh có trong `tools.yaml`.
- Lệnh ngoài chạy bằng danh sách tham số, không qua shell, có thời gian chờ, và bị dừng cả cây tiến trình khi quá thời gian.
- CMP-18 đọc SARIF 2.1.0 và chuẩn hóa mức: `error` thành `high`, `warning` thành `medium`, `note` thành `low`; thuộc tính `security-severity` từ 9,0 trở lên thành `critical`. Ngưỡng "mức cao trở lên" của BR-S5-24 là `high` và `critical`.
- CMP-19 giữ một tiến trình Chromium cho mỗi việc và đóng khi xong; không dùng lại hồ sơ trình duyệt giữa các việc.
- CMP-20 không theo chuyển hướng tự động; nó tự đếm tối đa 5 lần chuyển hướng và kiểm lại danh sách cấm sau mỗi lần phân giải tên miền.

## 6. Điểm cuối

Bảng dưới sinh từ `tools/tsd-ddd/spec/endpoints.txt`; đặc tả đầy đủ ở [openapi.yaml](api/openapi.yaml). Đường dẫn tính từ `/api/v1`.

<!-- GEN:ENDPOINTS:BEGIN -->
| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |
|---|---|---|---|---|---|---|---|---|
| **Phiên và bản cài đặt** | | | | | | | | |
| `GET /session` | `getSession` | Phiên hiện tại và trạng thái thiết lập | SCR-01, SCR-02 | FR-PRJ-08 | CMP-15 |  | `{user:User, uiLanguage:enum[vi, en]!, setupDone:boolean!, version:string!}` |  |
| `POST /session/exchange` | `exchangeToken` | Đổi mã khởi động dùng một lần lấy cookie phiên |  | FR-PRJ-08 | CMP-15 | `{token:string!}` |  | ERR-PRJ-05 |
| `POST /setup` | `completeSetup` | Tạo người dùng cục bộ ở lần chạy đầu | SCR-01 | FR-PRJ-08 | CMP-13 | `{displayName:string!, email:string, uiLanguage:enum[vi, en]!}` | `User` |  |
| `GET /doctor` | `runDoctor` | Kiểm tra các công cụ ngoài cần có và phiên bản của chúng | SCR-01 |  | CMP-13 |  | `{checks:list:DoctorCheck!}` |  |
| `PUT /settings/ui-language` | `setUiLanguage` | Đổi ngôn ngữ giao diện | SCR-21 | FR-PUB-09 | CMP-13 | `{uiLanguage:enum[vi, en]!}` |  |  |
| `GET /domain-packs` | `listDomainPacks` | Danh sách gói miền của bản cài đặt | SCR-21, SCR-03 | FR-PUB-08 | CMP-09 |  | `DomainPackInfo[]` |  |
| `GET /domain-packs/{pack}/glossary` | `getGlossary` | Bảng thuật ngữ của gói miền | SCR-21 | FR-PUB-08, FR-PUB-10 | CMP-09 |  | `GlossaryTerm[]` |  |
| **Kết nối Claude** | | | | | | | | |
| `GET /connection` | `getConnection` | Cấu hình kết nối Claude, không trả về khóa | SCR-20 | FR-AIC-01, FR-AIC-03 | CMP-07 |  | `ClaudeConnection` |  |
| `PUT /connection` | `saveConnection` | Lưu cách kết nối, danh sách mô hình, bảng đơn giá; kiểm tra kết nối khi lưu | SCR-20 | FR-AIC-01, FR-AIC-02, FR-AIC-03, FR-AIC-10 | CMP-07 | `{mode:enum[subscription, api_key]!, apiKey:string, models:list:string!, prices:list:ModelPrice, currency:string}` | `ClaudeConnection` | ERR-AIC-01, ERR-AIC-02, ERR-AIC-03, ERR-AIC-04, ERR-AIC-05 |
| `POST /connection/test` | `testConnection` | Kiểm tra kết nối bằng một lần gọi tối thiểu | SCR-20 | FR-AIC-02 | CMP-07 |  | `ConnectionTestResult` | ERR-AIC-01, ERR-AIC-04 |
| **Dự án** | | | | | | | | |
| `GET /projects` | `listProjects` | Danh sách dự án người dùng có quyền | SCR-02 | FR-PRJ-04 | CMP-05 |  | `ProjectSummary[]` |  |
| `POST /projects` | `createProject` | Tạo dự án và cấu trúc thư mục trong repo | SCR-03 | FR-PRJ-01, FR-PRJ-02, FR-PRJ-03, FR-PRJ-10 | CMP-05 | `{code:string!, name:string!, description:text, repoPath:path!, riskLevel:enum[low, medium, high]!, domainPack:string!, sourceLanguage:enum[vi, en]!}` | `Project` | ERR-PRJ-01..04 |
| `GET /projects/{projectId}` | `getProject` | Cấu hình dự án | SCR-05 | FR-PRJ-09 | CMP-05 |  | `Project` |  |
| `PATCH /projects/{projectId}` | `updateProject` | Sửa tên, mô tả, mức rủi ro, pha hiện tại, tham số | SCR-05 | FR-PRJ-09, FR-PRJ-10 | CMP-05 | `{name:string, description:text, riskLevel:enum[low, medium, high], currentPhase:integer, params:ProjectParams}` | `Project` | ERR-PRJ-04, ERR-DOC-02 |
| `GET /projects/{projectId}/overview` | `getProjectOverview` | 8 giai đoạn, trạng thái cổng, CR đang mở, lần chạy gần nhất | SCR-04 | FR-PRJ-05 | CMP-11 |  | `ProjectOverview` |  |
| `PUT /projects/{projectId}/gate-config` | `saveGateConfig` | Sửa vai trò ký của từng cổng | SCR-05 | FR-PRJ-09, FR-PRJ-10 | CMP-05 | `{gates:list:GateConfig!}` | `Project` | ERR-PRJ-04, ERR-DOC-02 |
| `PUT /projects/{projectId}/agent-models` | `saveAgentModels` | Chọn mô hình cho từng loại tác tử | SCR-05, SCR-20 | FR-AIC-04 | CMP-05 | `{agentModels:list:AgentModelConfig!}` | `Project` | ERR-AIC-04 |
| `GET /projects/{projectId}/users` | `listUsers` | Người dùng và vai trò trong dự án | SCR-19 | FR-PRJ-06 | CMP-05 |  | `{users:list:User!, roles:list:RoleAssignment!}` |  |
| `POST /projects/{projectId}/users` | `addUser` | Thêm người dùng vào dự án (từ Pha 3) | SCR-19 | FR-PRJ-06 | CMP-05 | `{displayName:string!, email:string!}` | `User` | ERR-PRJ-04, ERR-DOC-02 |
| `PUT /projects/{projectId}/users/{userId}/roles` | `assignRoles` | Gán vai trò và vai trò ký | SCR-19 | FR-PRJ-06, FR-PRJ-07 | CMP-05 | `{roles:list:string!, signRoles:list:string!}` | `RoleAssignment` | ERR-PRJ-04, ERR-DOC-02 |
| `GET /projects/{projectId}/audit` | `listAudit` | Tra cứu bản ghi lưu vết theo khoảng thời gian | SCR-05 |  | CMP-14 | `{from:date, to:date, action:string}` | `AuditRecord[]` |  |
| **Tài liệu** | | | | | | | | |
| `GET /projects/{projectId}/stages/{stage}` | `getStageWorkspace` | Tài liệu, trạng thái cổng, lần chạy và thao tác của một giai đoạn | SCR-06 | FR-GAT-02, FR-DOC-04 | CMP-04 |  | `StageWorkspace` |  |
| `GET /projects/{projectId}/documents` | `listDocuments` | Danh sách tài liệu, lọc theo giai đoạn | SCR-06 | FR-DOC-01, FR-DOC-04 | CMP-01 | `{stage:integer, language:enum[vi, en]}` | `Document[]` |  |
| `GET /projects/{projectId}/documents/{docId}` | `getDocument` | Tài liệu theo mục, mục lục, mã, ba trạng thái thông tin | SCR-07 | FR-DOC-02, FR-DOC-09 | CMP-01 | `{language:enum[vi, en], commit:commit}` | `DocumentView` | ERR-TRC-01 |
| `PUT /projects/{projectId}/documents/{docId}/sections/{sectionId}` | `saveSection` | Lưu một mục: ghi tệp, commit, chạy lại kiểm tra truy vết | SCR-07 | FR-DOC-03, FR-TRC-05, FR-CHG-07 | CMP-01 | `{content:text!, baseHash:hash!, language:enum[vi, en]!, confirmUnsigned:boolean}` | `{commit:commit!, violations:list:Violation!}` | ERR-DOC-02, ERR-DOC-03, ERR-PRJ-04 |
| `POST /projects/{projectId}/documents/{docId}/codes` | `allocateCode` | Cấp mã kế tiếp cho một mục mới | SCR-07 | FR-DOC-05 | CMP-01 | `{prefix:string!}` | `{code:code!}` | ERR-DOC-03 |
| `POST /projects/{projectId}/documents/{docId}/items/{code}/retire` | `retireItem` | Bỏ một mục có mã, giữ mã với ghi chú | SCR-07 | FR-DOC-06 | CMP-01 | `{reason:string!}` | `{commit:commit!}` | ERR-DOC-04, ERR-DOC-03 |
| `GET /projects/{projectId}/documents/{docId}/versions` | `listVersions` | Các phiên bản và bảng ghi nhận thay đổi | SCR-08 | FR-DOC-07 | CMP-01 |  | `{versions:list:object!}` |  |
| `GET /projects/{projectId}/documents/{docId}/diff` | `compareVersions` | Khác biệt giữa hai phiên bản theo mục | SCR-08 | FR-DOC-08 | CMP-01 | `{from:string!, to:string!}` | `{sections:list:object!}` |  |
| `GET /projects/{projectId}/open-items` | `listOpenItems` | Điểm mở và nội dung chờ xác nhận của cả dự án | SCR-06, SCR-29 | FR-DOC-09 | CMP-01 | `{status:string}` | `OpenItem[]` |  |
| **Truy vết** | | | | | | | | |
| `POST /projects/{projectId}/trace/check` | `checkTrace` | Chạy kiểm tra truy vết trên commit hiện tại | SCR-10, SCR-13 | FR-TRC-01, FR-TRC-02, FR-TRC-03, FR-TRC-04 | CMP-03 | `{commit:commit}` | `TraceReport` | ERR-TRC-01 |
| `GET /projects/{projectId}/trace/report` | `getTraceReport` | Xem kết quả kiểm tra truy vết (chỉ đọc, mọi quyền; DEF-P4-012) | SCR-07 | FR-TRC-01, FR-DOC-04 | CMP-03 | `{commit:commit}` | `TraceReport` | ERR-TRC-01 |
| `GET /projects/{projectId}/trace/matrix` | `getTraceMatrix` | Ma trận truy vết theo tầng, lọc theo pha và theo chỗ thiếu | SCR-13 | FR-TRC-06 | CMP-03 | `{layers:string, phase:integer, onlyGaps:boolean}` | `{rows:list:object!, coverage:list:CoverageRow!}` | ERR-TRC-01 |
| `GET /projects/{projectId}/trace/codes/{code}` | `getCodeNeighbors` | Một mã và mọi mã nối với nó ở tầng trước, tầng sau | SCR-14 | FR-TRC-07 | CMP-03 |  | `CodeNeighbors` |  |
| `GET /projects/{projectId}/trace/codes` | `searchCodes` | Tìm mã theo tiền tố hoặc theo từ trong phát biểu | SCR-14 | FR-TRC-07 | CMP-03 | `{q:string!}` | `CodeEntry[]` |  |
| **Cổng** | | | | | | | | |
| `GET /projects/{projectId}/gates` | `listGates` | Trạng thái 8 cổng | SCR-04, SCR-18 | FR-GAT-01, FR-GAT-02 | CMP-04 |  | `GateState[]` |  |
| `POST /projects/{projectId}/gates/{gate}/submissions` | `submitToGate` | Nộp vào cổng: tăng phiên bản, chạy CHK, khi đạt thì chạy review | SCR-06, SCR-10 | FR-GAT-04, FR-GAT-05, FR-GAT-06, FR-GAT-16, FR-DOC-07, FR-CHG-06 | CMP-04 | `{documents:list:string!, part:enum[whole, design, execution]}` | `Submission` | ERR-GAT-06, ERR-DOC-01, ERR-TRC-01, ERR-PRJ-04, ERR-S7-10, ERR-AIC-06 |
| `GET /projects/{projectId}/gates/{gate}/submissions` | `listSubmissions` | Các lần nộp của một cổng | SCR-10, SCR-18 | FR-GAT-17 | CMP-04 |  | `Submission[]` |  |
| `GET /projects/{projectId}/gates/{gate}/submissions/{seq}` | `getSubmission` | Kết quả từng CHK và từng vi phạm | SCR-10 | FR-GAT-03, FR-GAT-05 | CMP-04 |  | `Submission` |  |
| `POST /projects/{projectId}/gates/{gate}/submissions/{seq}/review` | `runReview` | Chạy lại tác tử review cho lần nộp | SCR-10, SCR-11 | FR-GAT-06 | CMP-04 |  | `AgentRun` | ERR-GAT-02, ERR-AIC-01, ERR-AIC-04 |
| `GET /projects/{projectId}/gates/{gate}/submissions/{seq}/review` | `getReview` | Danh sách điểm gắn cờ và cách xử lý | SCR-11 | FR-GAT-07 | CMP-04 |  | `Review` |  |
| `PUT /projects/{projectId}/gates/{gate}/submissions/{seq}/flags/{flagId}` | `resolveFlag` | Chọn cách xử lý cho một điểm gắn cờ | SCR-11 | FR-GAT-09 | CMP-04 | `{resolution:enum[fixed, accepted, not_applicable]!}` | `Flag` | ERR-GAT-05 |
| `POST /projects/{projectId}/gates/{gate}/submissions/{seq}/approve` | `approveSubmission` | Duyệt: ghi hồ sơ ký cho một vai trò ký | SCR-11 | FR-GAT-08, FR-GAT-10, FR-GAT-11, FR-GAT-12, FR-GAT-13 | CMP-04 | `{signRole:string!, note:text}` | `Signoff` | ERR-GAT-02, ERR-GAT-04, ERR-GAT-05, ERR-GAT-07, ERR-PRJ-04 |
| `POST /projects/{projectId}/gates/{gate}/submissions/{seq}/return` | `returnSubmission` | Trả lại kèm lý do | SCR-11 | FR-GAT-08 | CMP-04 | `{signRole:string!, reason:text!}` | `ReturnRecord` | ERR-GAT-03, ERR-GAT-05 |
| `GET /projects/{projectId}/gates/{gate}/signoffs` | `listSignoffs` | Lịch sử hồ sơ ký và hiệu lực của từng hồ sơ | SCR-12 | FR-GAT-14 | CMP-04 |  | `SignoffView[]` |  |
| **Xuất bản và song ngữ** | | | | | | | | |
| `POST /projects/{projectId}/exports` | `createExport` | Xuất tài liệu, bảng đặc tả hoặc ma trận truy vết | SCR-09, SCR-13 | FR-PUB-01, FR-PUB-02, FR-PUB-03, FR-PUB-04, FR-TRC-08 | CMP-08 | `{kind:enum[document, spec_table, trace_matrix]!, docId:string, table:string, format:enum[docx, html, xlsx]!, language:enum[vi, en]!, commit:string, layers:string, phase:integer, status:enum[all, gaps, full], query:string}` | `ExportFile` | ERR-PUB-01, ERR-PUB-02 |
| `GET /projects/{projectId}/exports` | `listExports` | Các bản xuất đã tạo | SCR-09 | FR-PUB-03 | CMP-08 |  | `ExportFile[]` |  |
| `GET /projects/{projectId}/exports/{exportId}/file` | `downloadExport` | Tải tệp của bản xuất | SCR-09 | FR-PUB-01 | CMP-08 |  | `file` |  |
| `GET /projects/{projectId}/documents/{docId}/translation` | `getTranslationStatus` | Các mục của bản dịch đã lệch so với bản gốc | SCR-07 | FR-PUB-06, FR-PUB-07 | CMP-09 | `{language:enum[vi, en]!}` | `{sections:list:object!}` |  |
| `POST /projects/{projectId}/documents/{docId}/translation` | `translateDocument` | Chạy tác tử dịch cho các mục chưa đồng bộ | SCR-07 | FR-PUB-06, FR-PUB-10 | CMP-09 | `{language:enum[vi, en]!, sections:list:string}` | `AgentRun` | ERR-AIC-01, ERR-AIC-04, ERR-AIC-06 |
| **Thay đổi** | | | | | | | | |
| `GET /projects/{projectId}/crs` | `listCrs` | Danh sách CR, lọc theo trạng thái | SCR-15 | FR-CHG-09 | CMP-10 | `{status:string}` | `Cr[]` |  |
| `POST /projects/{projectId}/crs/impact-preview` | `previewImpact` | Tính danh sách tác động từ các mã bị thay đổi, chưa lưu | SCR-16 | FR-CHG-02, FR-CHG-03 | CMP-10 | `{changedCodes:list:code!}` | `{impact:list:ImpactLine!}` | ERR-CHG-01 |
| `POST /projects/{projectId}/crs` | `createCr` | Tạo CR | SCR-16, SCR-45, SCR-54 | FR-CHG-01, FR-CHG-02, FR-CHG-03, FR-S3-13, FR-S5-13, FR-S7-17 | CMP-10 | `{title:string!, description:text!, changedCodes:list:code!, impact:list:ImpactLine!}` | `Cr` | ERR-CHG-01, ERR-CHG-02 |
| `GET /projects/{projectId}/crs/{crCode}` | `getCr` | Chi tiết CR, tác động và tiến độ ký lại | SCR-16 | FR-CHG-03, FR-CHG-08 | CMP-10 |  | `Cr` |  |
| `PUT /projects/{projectId}/crs/{crCode}/impact` | `editImpact` | Thêm hoặc bớt dòng tác động kèm lý do, khi CR còn Mới | SCR-16 | FR-CHG-03 | CMP-10 | `{impact:list:ImpactLine!}` | `Cr` | ERR-CHG-02 |
| `POST /projects/{projectId}/crs/{crCode}/approve` | `approveCr` | Duyệt CR: mở lại các cổng trong danh sách tác động | SCR-16 | FR-CHG-04, FR-CHG-05 | CMP-10 |  | `Cr` | ERR-GAT-05 |
| `POST /projects/{projectId}/crs/{crCode}/reject` | `rejectCr` | Từ chối CR kèm lý do | SCR-16 | FR-CHG-04 | CMP-10 | `{reason:text!}` | `Cr` | ERR-CHG-03, ERR-GAT-05 |
| **Tác tử và báo cáo** | | | | | | | | |
| `POST /projects/{projectId}/runs` | `startRun` | Chạy tác tử của một giai đoạn | SCR-06, SCR-22 | FR-AIC-05, FR-AIC-10, FR-AIC-11 | CMP-06 | `{stage:integer!, agentType:string!, target:string, instruction:text}` | `AgentRun` | ERR-AIC-01, ERR-AIC-04, ERR-AIC-06, ERR-GAT-01 |
| `GET /projects/{projectId}/runs` | `listRuns` | Các lần chạy tác tử | SCR-22, SCR-17 | FR-AIC-07 | CMP-06 | `{stage:integer, outcome:string}` | `AgentRun[]` |  |
| `GET /projects/{projectId}/runs/{runId}` | `getRun` | Một lần chạy và các đơn vị đã xử lý | SCR-22 | FR-AIC-06, FR-AIC-07 | CMP-06 |  | `AgentRun` |  |
| `GET /projects/{projectId}/runs/{runId}/events` | `streamRunEvents` | Luồng sự kiện tiến độ | SCR-22 | FR-AIC-06 | CMP-15 |  | `sse` |  |
| `POST /projects/{projectId}/runs/{runId}/stop` | `stopRun` | Dừng tác tử, giữ các đơn vị đã commit | SCR-22 | FR-AIC-06 | CMP-06 |  | `AgentRun` |  |
| `GET /projects/{projectId}/reports/usage` | `getUsageReport` | Thời gian chạy, lượng sử dụng, chi phí theo giai đoạn | SCR-17 | FR-AIC-08, FR-AIC-09 | CMP-11 | `{from:date, to:date}` | `{rows:list:object!, totalCost:decimal, unpricedRuns:integer!}` |  |
| `GET /projects/{projectId}/reports/gates` | `getGateReport` | Số lần nộp, tỷ lệ qua cổng ngay lần đầu, thời gian chờ ký | SCR-18 | FR-GAT-17 | CMP-11 |  | `{rows:list:object!}` |  |
| **Bộ đề đánh giá** | | | | | | | | |
| `GET /evals` | `listEvalRuns` | Các lần chạy bộ đề và kết quả theo giai đoạn | SCR-23 | FR-EVL-01, FR-EVL-03 | CMP-12 | `{suitePath:path}` | `EvalRun[]` |  |
| `POST /evals` | `startEvalRun` | Chạy bộ đề (cùng lõi với API-05) | SCR-23 | FR-EVL-02, FR-EVL-03 | CMP-12 | `{suitePath:path!, stages:list:integer}` | `EvalRun` | ERR-AIC-01, ERR-PRJ-02 |
| `GET /evals/{evalRunId}` | `getEvalRun` | Kết quả một lần chạy, so với lần trước | SCR-23 | FR-EVL-03 | CMP-12 | `{suitePath:string}` | `EvalRun` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sơ đồ tuần tự của từng UC

Ký hiệu: ND là người dùng; Web là CMP-16; API là CMP-15. Kiểm phiên, kiểm lược đồ và kiểm quyền xảy ra ở mọi yêu cầu và chỉ được vẽ khi là điểm chính của UC.

### 7.1. Dự án và phân quyền

<!-- sdlc:diagram type=sequence ref=UC-1.1 -->
```mermaid
sequenceDiagram
    actor ND as Quản trị dự án
    ND->>Web: Nhập biểu mẫu SCR-03
    Web->>API: createProject
    API->>CMP05: createProject(actor, dữ liệu)
    CMP05->>CMP13: mã đã có trong sổ đăng ký?
    alt mã sai mẫu, tên sai độ dài
        CMP05-->>API: SYS-02
    else mã trùng
        CMP05-->>API: ERR-PRJ-01
    else
        CMP05->>CMP02: checkRepo(repoPath)
        alt không phải repo, đã thuộc dự án khác, không ghi được
            CMP02-->>CMP05: ERR-PRJ-02, ERR-PRJ-03 hoặc ERR-PRJ-04
        else
            CMP05->>CMP02: commit cây thư mục, project.yaml, users.yaml
            CMP05->>CMP13: thêm ProjectRef
            CMP05-->>API: Project
        end
    end
    API-->>Web: 201, 400 hoặc 422
    Web-->>ND: Mở SCR-04 hoặc hiện lỗi tại trường
```

<!-- sdlc:diagram type=sequence ref=UC-1.2 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-02
    Web->>API: listProjects
    API->>CMP05: listProjects(actor)
    CMP05->>CMP13: đọc sổ đăng ký
    CMP05-->>API: ProjectSummary[] của dự án người dùng có quyền
    ND->>Web: Chọn một dự án
    Web->>API: getProjectOverview
    API->>CMP11: projectOverview(snap)
    CMP11->>CMP04: gateStatus cho 8 cổng
    CMP11->>CMP03: coverage từng cặp tầng
    CMP11->>CMP10: số CR đang mở
    CMP11-->>API: ProjectOverview
    API-->>Web: 200
    Web-->>ND: SCR-04
```

<!-- sdlc:diagram type=sequence ref=UC-1.3 -->
```mermaid
sequenceDiagram
    actor ND as Quản trị dự án
    ND->>Web: Mở SCR-19, chọn quyền và vai trò ký cho một người
    Web->>API: assignRoles
    API->>CMP05: authorize(actor, project.users)
    alt không phải Quản trị dự án
        CMP05-->>API: ERR-PRJ-05
    else
        CMP05->>CMP02: commit users.yaml
        CMP05->>CMP14: audit project.users
        CMP05-->>API: RoleAssignment
    end
    API-->>Web: 200 hoặc 403
```

<!-- sdlc:diagram type=sequence ref=UC-1.4 -->
```mermaid
sequenceDiagram
    actor ND as Quản trị dự án
    ND->>Web: Sửa tên, mức rủi ro, vai trò ký của cổng, tham số trên SCR-05
    Web->>API: updateProject hoặc saveGateConfig
    API->>CMP05: kiểm quyền và kiểm giá trị
    CMP05->>CMP02: commit project.yaml
    CMP05->>CMP14: audit project.update
    CMP05-->>API: Project
    API-->>Web: 200
    Note over CMP04: Trạng thái cổng được tính lại ở lần đọc kế tiếp theo cấu hình mới
```

### 7.2. Tài liệu

<!-- sdlc:diagram type=sequence ref=UC-2.1 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở một tài liệu trên SCR-07
    Web->>API: getDocument(docId, language)
    API->>CMP01: getDocumentView
    CMP01->>CMP02: readFile tại commit đầu nhánh
    CMP01->>CMP01: parseDocument, dựng HTML an toàn
    CMP01->>CMP04: documentStatus
    CMP01->>CMP09: translationStatus
    CMP01->>CMP03: vi phạm truy vết của tài liệu
    CMP01-->>API: DocumentView
    API-->>Web: 200
    Web-->>ND: Mục lục, nội dung, mã, trạng thái thông tin
```

<!-- sdlc:diagram type=sequence ref=UC-2.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Sửa một mục và bấm Lưu
    Web->>API: saveSection(content, baseHash)
    API->>CMP01: saveSection
    alt mục đã đổi từ lúc mở
        CMP01-->>API: ERR-DOC-02
    else tài liệu Đã ký, không có CR Đã duyệt, chưa xác nhận
        CMP01-->>API: ERR-DOC-03 (hỏi xác nhận)
    else
        CMP01->>CMP01: thay mục, phân tích lại, kiểm mã
        CMP01->>CMP02: commit (1 commit)
        CMP01->>CMP14: audit document.save
        CMP01->>CMP03: checkTrace trên commit mới
        CMP01-->>API: commit và danh sách vi phạm
    end
    API-->>Web: 200, 409 hoặc 422
    Web-->>ND: Số vi phạm truy vết hoặc thông báo lỗi
```

<!-- sdlc:diagram type=sequence ref=UC-2.3 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-08
    Web->>API: listVersions(docId)
    API->>CMP01: phiên bản từ bảng ghi nhận thay đổi và lịch sử
    CMP01->>CMP02: log của tệp
    API-->>Web: danh sách phiên bản
    ND->>Web: Chọn hai phiên bản
    Web->>API: compareVersions(from, to)
    API->>CMP01: diffVersions
    CMP01->>CMP02: readFile tại hai commit
    CMP01-->>API: khác biệt theo mục
    API-->>Web: 200
```

<!-- sdlc:diagram type=sequence ref=UC-2.4 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Chọn bỏ một mục có mã, nhập lý do
    Web->>API: retireItem(code, reason)
    API->>CMP01: retireItem
    alt lý do trống
        CMP01-->>API: ERR-DOC-04
    else
        CMP01->>CMP01: thêm "Không áp dụng: lý do", giữ mã
        CMP01->>CMP02: commit
        CMP01->>CMP03: checkTrace
        CMP01-->>API: commit
    end
    API-->>Web: 201 hoặc 422
```

### 7.3. Truy vết

<!-- sdlc:diagram type=sequence ref=UC-3.1 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    alt từ web
        ND->>Web: Bấm chạy kiểm tra
        Web->>API: checkTrace
        API->>CMP03: checkTrace(snap)
    else từ dòng lệnh
        ND->>CMP17: sdlc check
        CMP17->>CMP03: checkTrace(snap)
    end
    CMP03->>CMP02: listFiles tại commit
    CMP03->>CMP01: parseDocument cho tệp chưa có trong bộ đệm
    alt có tệp sai cấu trúc
        CMP03-->>ND: ERR-TRC-01 kèm tệp và dòng, mã thoát 2
    else
        CMP03->>CMP03: dựng chỉ mục, tìm 4 loại vi phạm, tính tỷ lệ phủ
        CMP03-->>ND: TraceReport, mã thoát 0 hoặc 1
    end
```

<!-- sdlc:diagram type=sequence ref=UC-3.2 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-13, chọn tầng và bộ lọc
    Web->>API: getTraceMatrix(layers, phase, onlyGaps)
    API->>CMP03: matrix(index, bộ lọc)
    CMP03-->>API: dòng ma trận và tỷ lệ phủ
    API-->>Web: 200
    opt xuất tệp
        ND->>Web: Bấm xuất XLSX hoặc HTML
        Web->>API: createExport(kind = trace_matrix)
        API->>CMP08: sinh tệp từ ma trận với cùng bộ lọc
        CMP08-->>API: ExportFile
    end
```

<!-- sdlc:diagram type=sequence ref=UC-3.3 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Nhập mã trên SCR-14
    Web->>API: getCodeNeighbors(code)
    API->>CMP03: neighbors(index, code)
    alt mã không tồn tại
        CMP03-->>API: SYS-03
    else
        CMP03-->>API: CodeNeighbors
    end
    API-->>Web: 200 hoặc 404
    opt tạo CR từ mã
        ND->>Web: Bấm tạo CR
        Web-->>ND: SCR-16 với mã đã điền
    end
```

### 7.4. Cổng

<!-- sdlc:diagram type=sequence ref=UC-4.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm nộp vào cổng trên SCR-06
    Web->>API: submitToGate
    API->>CMP04: submitToGate
    alt cổng phía trước đang Mở lại
        CMP04-->>API: ERR-GAT-06
    else
        CMP04->>CMP01: bumpVersion (commit)
        CMP04->>CMP04: bước thu thập, runGate trên Snapshot
        CMP04->>CMP02: commit submissions/seq.yaml
        alt có CHK Chặn không đạt
            CMP04-->>API: Submission(result = fail)
            Web-->>ND: SCR-10 với từng vi phạm
        else
            CMP04->>CMP06: startRun(review), phiên mới
            CMP04-->>API: Submission(result = pass)
            CMP06->>CMP07: runSession
            CMP07-->>CMP06: review.json
            CMP06->>CMP04: recordReview
            CMP04->>CMP02: commit seq.review.yaml
            Note over CMP04: Cổng và tài liệu sang Chờ ký
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-4.2 -->
```mermaid
sequenceDiagram
    actor ND as Người ký
    ND->>Web: Mở SCR-11
    Web->>API: getSubmission, getReview
    loop từng điểm gắn cờ
        ND->>Web: Chọn cách xử lý
        Web->>API: resolveFlag
        API->>CMP04: ghi seq.resolutions.yaml
    end
    alt duyệt
        ND->>Web: Chọn vai trò ký, bấm Duyệt
        Web->>API: approveSubmission
        API->>CMP04: kiểm ERR-GAT-05, 07, 02, 04
        CMP04->>CMP02: commit hồ sơ ký
        CMP04->>CMP14: audit gate.sign
        CMP04-->>API: Signoff
        Note over CMP04: Đủ vai trò ký thì cổng sang Đã ký, giai đoạn sau mở
    else trả lại
        ND->>Web: Nhập lý do, bấm Trả lại
        Web->>API: returnSubmission
        API->>CMP04: kiểm ERR-GAT-03, ERR-GAT-05
        CMP04->>CMP02: commit bản ghi trả lại
        Note over CMP04: Cổng về Đang soạn, tài liệu về Nháp
    end
```

<!-- sdlc:diagram type=sequence ref=UC-4.3 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-12, chọn cổng
    Web->>API: listSignoffs(gate)
    API->>CMP04: đọc signoffs/G(n), tính signoffValidity từng hồ sơ
    CMP04->>CMP02: contentCommit(gate)
    CMP04-->>API: Signoff[] kèm hiệu lực và cờ người soạn là người ký
    API-->>Web: 200
```

<!-- sdlc:diagram type=sequence ref=UC-4.4 -->
```mermaid
sequenceDiagram
    participant CI as Hệ thống CI
    CI->>CMP17: sdlc gate n --format json
    CMP17->>CMP02: listFiles tại HEAD
    CMP17->>CMP04: runGate(snap, n), chỉ CHK Chặn và Thống kê
    CMP04->>CMP03: buildIndex
    alt không đọc được repo hoặc tệp nguồn
        CMP17-->>CI: mã thoát 2
    else có CHK Chặn không đạt
        CMP17-->>CI: kết quả, mã thoát 1
    else
        CMP17-->>CI: kết quả, mã thoát 0
    end
    Note over CMP17: Không gọi mô hình, không ghi vào repo, không cần máy chủ web
```

### 7.5. Xuất bản, song ngữ, gói miền

<!-- sdlc:diagram type=sequence ref=UC-5.1 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Chọn tài liệu, ngôn ngữ, định dạng trên SCR-09
    Web->>API: createExport
    API->>CMP08: export(docId, format, language)
    CMP08->>CMP09: template của gói miền
    alt không có template
        CMP08-->>API: ERR-PUB-01
    else
        CMP08->>CMP01: PubDoc từ tệp nguồn tại commit đầu nhánh
        CMP08->>CMP19: vẽ sơ đồ thành hình
        CMP08->>CMP04: documentStatus để gắn nhãn Bản nháp
        CMP08->>CMP08: sinh tệp, ghi tệp tạm rồi đổi tên
        CMP08-->>API: ExportFile hoặc ERR-PUB-02
    end
    Web->>API: downloadExport
```

<!-- sdlc:diagram type=sequence ref=UC-5.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Chuyển sang bản dịch trên SCR-07
    Web->>API: getTranslationStatus
    API->>CMP09: so mã băm từng mục với sourceHashes
    API-->>Web: mục chưa cập nhật
    ND->>Web: Bấm dịch các mục chưa cập nhật
    Web->>API: translateDocument
    API->>CMP09: translateDocument
    CMP09->>CMP06: startRun(translate) kèm bảng thuật ngữ
    loop từng mục
        CMP06->>CMP07: runSession
        CMP06->>CMP06: kiểm mã và chỉ thị giữ nguyên
        CMP06->>CMP02: commit mục dịch và sourceHashes
    end
    CMP06-->>Web: sự kiện tiến độ qua SSE
```

<!-- sdlc:diagram type=sequence ref=UC-5.3 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-21
    Web->>API: listDomainPacks, getGlossary
    API->>CMP09: đọc packs của bản cài đặt
    API-->>Web: gói đang dùng, template, thuật ngữ, từ mơ hồ, CHK bổ sung
    ND->>Web: Đổi ngôn ngữ giao diện
    Web->>API: setUiLanguage
    API->>CMP13: ghi config.yaml
    Web-->>ND: Giao diện hiển thị theo ngôn ngữ mới
    Note over CMP05: Gói miền của dự án được chọn lúc tạo dự án và không đổi
```

### 7.6. Yêu cầu thay đổi

<!-- sdlc:diagram type=sequence ref=UC-6.1 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Mở SCR-16, chọn mã bị thay đổi
    Web->>API: previewImpact(changedCodes)
    API->>CMP10: previewImpact
    CMP10->>CMP03: closure(changedCodes)
    alt mã không tồn tại hoặc không còn hiệu lực
        CMP10-->>API: ERR-CHG-01
    else
        CMP10-->>API: danh sách tác động theo giai đoạn
    end
    ND->>Web: Thêm, bớt dòng kèm lý do, bấm Tạo
    Web->>API: createCr
    API->>CMP10: createCr
    alt dòng sửa tay thiếu lý do
        CMP10-->>API: ERR-CHG-02
    else
        CMP10->>CMP02: commit cr/CR-nn.yaml
        CMP10-->>API: Cr (Mới)
    end
```

<!-- sdlc:diagram type=sequence ref=UC-6.2 -->
```mermaid
sequenceDiagram
    actor ND as Người ký của tài liệu gốc
    ND->>Web: Mở CR trên SCR-16
    Web->>API: getCr
    alt duyệt
        ND->>Web: Bấm Duyệt
        Web->>API: approveCr
        API->>CMP10: kiểm vai trò ký (ERR-GAT-05)
        CMP10->>CMP04: cổng đang Đã ký trong danh sách tác động
        CMP10->>CMP02: commit decision với reopenedGates
        Note over CMP04: Tài liệu sang Cần cập nhật, cổng sang Mở lại (giá trị tính)
    else từ chối
        ND->>Web: Nhập lý do, bấm Từ chối
        Web->>API: rejectCr
        API->>CMP10: kiểm lý do (ERR-CHG-03)
        CMP10->>CMP02: commit decision
    end
    API-->>Web: Cr
```

<!-- sdlc:diagram type=sequence ref=UC-6.3 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-15, lọc theo trạng thái
    Web->>API: listCrs(status)
    API->>CMP10: đọc cr/, tính crStatus từng CR
    CMP10->>CMP04: lần nộp đủ chữ ký sau thời điểm duyệt, theo từng cổng mở lại
    CMP10-->>API: Cr[]
    ND->>Web: Mở một CR
    Web->>API: getCr
    API-->>Web: từng dòng tác động kèm trạng thái tài liệu và cổng
    Note over CMP10: Mọi cổng mở lại đã ký lại thì CR là Đã đóng, không cần thao tác đóng
```

### 7.7. Kết nối Claude và tác tử

<!-- sdlc:diagram type=sequence ref=UC-7.1 -->
```mermaid
sequenceDiagram
    actor ND as Quản trị dự án
    ND->>Web: Chọn cách kết nối trên SCR-20
    alt khóa API
        ND->>Web: Nhập khóa, danh sách mô hình, đơn giá
    else thuê bao
        Web-->>ND: Hướng dẫn tự chạy claude và /login trong cửa sổ dòng lệnh
        ND->>Web: Nhập danh sách mô hình
    end
    ND->>Web: Bấm Lưu kết nối
    Web->>API: saveConnection
    API->>CMP07: saveConnection
    CMP07->>CMP07: kiểm tra kết nối dự kiến, khóa mới qua biến môi trường, tối đa 30 giây
    alt không đạt
        CMP07-->>API: ERR-AIC-01 đến ERR-AIC-05, không ghi gì
    else đạt
        CMP07->>CMP13: SecretStore.set(khóa) khi dùng khóa API
        CMP07->>CMP13: ghi config.yaml kèm lastTest (không có khóa)
        CMP07->>CMP14: audit connection
        CMP07-->>API: ClaudeConnection với last4
    end
```

<!-- sdlc:diagram type=sequence ref=UC-7.2 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Bấm chạy tác tử trên SCR-06
    Web->>API: startRun(stage, agentType)
    API->>CMP06: startRun
    alt chưa cấu hình, mô hình không cho phép, giai đoạn chưa mở, đã có tác tử soạn
        CMP06-->>API: ERR-AIC-01, ERR-AIC-04, ERR-GAT-01 hoặc ERR-AIC-06
    else
        CMP06->>CMP02: worktree.add
        CMP06->>CMP02: commit AgentRun (running)
        CMP06-->>API: AgentRun
        CMP06->>CMP07: runSession(skill, tệp đầu vào, thư mục được ghi)
        loop từng đơn vị
            CMP07-->>CMP06: sự kiện, dấu unit-done
            CMP06->>CMP06: kiểm phạm vi ghi, cấu trúc, mã
            alt đạt
                CMP06->>CMP02: commit đơn vị vào nhánh chính
            else
                CMP06->>CMP06: bỏ thay đổi của đơn vị, ghi lý do
            end
        end
        CMP06->>CMP02: commit AgentRun (kết quả, lượng sử dụng, chi phí)
        CMP06->>CMP02: worktree.remove
    end
```

<!-- sdlc:diagram type=sequence ref=UC-7.3 -->
```mermaid
sequenceDiagram
    actor ND as Người soạn
    ND->>Web: Mở SCR-22
    Web->>API: getRun
    Web->>API: streamRunEvents (SSE)
    loop trong lúc chạy
        CMP06-->>API: RunEvent
        API-->>Web: sự kiện
    end
    opt 10 phút không có diễn biến
        CMP06-->>Web: sự kiện stalled
        Web-->>ND: Báo "không phản hồi", hỏi dừng hay chờ
    end
    opt dừng
        ND->>Web: Bấm Dừng
        Web->>API: stopRun
        API->>CMP06: stopRun
        CMP06->>CMP07: kết thúc tiến trình
        CMP06->>CMP02: bỏ cây làm việc phụ, commit AgentRun (stopped)
        CMP06-->>API: AgentRun
    end
```

<!-- sdlc:diagram type=sequence ref=UC-7.4 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    ND->>Web: Mở SCR-17, chọn khoảng thời gian
    Web->>API: getUsageReport(from, to)
    API->>CMP11: usageReport
    CMP11->>CMP06: đọc runs/ trong khoảng
    CMP11->>CMP11: gộp theo giai đoạn và loại tác tử, tách lần chưa có đơn giá
    CMP11-->>API: dòng báo cáo, tổng chi phí, số lần chưa có đơn giá
    API-->>Web: 200
```

### 7.8. Bộ đề đánh giá

<!-- sdlc:diagram type=sequence ref=UC-8.1 -->
```mermaid
sequenceDiagram
    actor ND as Người dùng
    alt từ dòng lệnh
        ND->>CMP17: sdlc eval <bộ đề>
        CMP17->>CMP12: runEval
    else từ web
        ND->>Web: Bấm chạy trên SCR-23
        Web->>API: startEvalRun
        API->>CMP12: runEval
    end
    loop từng dự án mẫu, từng giai đoạn
        CMP12->>CMP04: runGate trên bản chép của repo mẫu
        CMP12->>CMP10: previewImpact cho từng CR mẫu
        CMP12->>CMP12: so với expected.yaml, tính 3 chỉ số
    end
    CMP12->>CMP12: ghi results/runId.yaml kèm phiên bản skill
    CMP12-->>ND: kết quả theo giai đoạn, so với lần trước, mã thoát 0 hoặc 2
```

## 8. Thực hiện các kiểm tra CHK-COR

Mỗi dòng là một `CheckDefinition` trong `packages/core/gate/checks/`. Dữ liệu vào đều lấy từ `Snapshot`.

| Mã | Loại | Cách thực hiện | Thành phần |
|---|---|---|---|
| CHK-COR-01 | Chặn | Với mỗi khai báo trong `docs(g)`: so mã với biểu thức của loại ở sổ loại mã (mục 5.3) | CMP-03 |
| CHK-COR-02 | Chặn | Nhóm bảng `codes` theo (mã, ngôn ngữ) trên toàn dự án; nhóm có từ 2 vị trí là vi phạm | CMP-03 |
| CHK-COR-03 | Chặn | Với mỗi tham chiếu trong `docs(g)`: mã đích không có trong `codes` là vi phạm | CMP-03 |
| CHK-COR-04 | Chặn | Với mỗi tầng trong `layers` của gói giai đoạn `g`: mã còn hiệu lực không có liên kết lên loại cho phép là vi phạm | CMP-03 |
| CHK-COR-05 | Chặn | So danh sách mục của tài liệu với template ghi ở `template`; mục bắt buộc thiếu, mục chỉ có khoảng trắng, hoặc còn chuỗi `{{...}}` và chữ mẫu của template là vi phạm | CMP-04, CMP-09 |
| CHK-COR-06 | Chặn | Với mỗi `id`: tập mã khai báo của bản vi và bản en phải bằng nhau, `version` phải bằng nhau; thiếu hẳn một bản là vi phạm | CMP-09 |
| CHK-COR-07 | Chặn | Với mỗi chuỗi "(chờ xác nhận, Open item n)": `n` phải có trong `open-items.yaml` của loại tài liệu hoặc của tài liệu tổng quan | CMP-04 |
| CHK-COR-08 | Chặn | Dòng cuối của bảng sau `sdlc:changelog` có cột "phiên bản mới" bằng `version` | CMP-01 |
| CHK-COR-09 | Chặn ở cổng 2, Gắn cờ ở cổng khác | Tách từ trong vùng khai báo của FR, BR, NFR; so với `vague-words.yaml` theo ngôn ngữ, không phân biệt hoa thường, theo ranh giới từ | CMP-09 |
| CHK-COR-10 | Gắn cờ | So nội dung với cột "từ không dùng" của `glossary.yaml` | CMP-09 |
| CHK-COR-11 | Thống kê | Đếm mục của `open-items.yaml` chưa có quyết định | CMP-04 |

Bổ sung theo yêu cầu thay đổi số 13 (Pha 1): `CheckContext` thêm `languages` (mặc định vi, en; CHK-COR-06 dùng) và `layers` (loại mã của giai đoạn; CHK-COR-04 dùng). CHK-COR-05 lấy các mục cấp 2 của template làm mục bắt buộc. CHK-COR-07 nhận chuỗi chờ xác nhận tiếng Anh. `glossary.yaml` thêm `avoidEn` cho từ cần tránh ở bản tiếng Anh. Mã khai báo ở tài liệu chưa dịch được tra ở bản ngôn ngữ gốc khi CHK-COR-03 xét bản tiếng Anh.


## 9. Đối chiếu với tiêu chí chấp nhận của SRS-00

| Tiêu chí | Thiết kế đáp ứng | Kiểm thử |
|---|---|---|
| 1. Tạo dự án trong tối đa 5 bước nhập liệu | SCR-03 có 4 trường bắt buộc không có mặc định và 1 nút; mục 5.5 | Giao diện |
| 2. Ba vi phạm cài sẵn; web và dòng lệnh cùng kết quả | Mục 5.3; mục 5.17 | Tích hợp, bộ đề |
| 3. CHK Chặn không đạt thì không trình ký được | `approveSubmission` bước 3; không có điểm cuối nào khác ghi hồ sơ ký | Tích hợp |
| 4. Sửa tệp của tài liệu Đã ký | Mục 4.2 bước 4, mục 4.3, mục 4.4 | Tích hợp |
| 5. CR trên một BO | Mục 5.10, mục 5.12 | Bộ đề |
| 6. Xuất DOCX, HTML hai ngôn ngữ | Mục 5.8 | Tích hợp |
| 7. Hai cách kết nối; 0 bí mật trong repo | Mục 5.7, mục 5.13; Gitleaks trong CI | Hợp đồng với Claude Code |
| 8. Dừng tác tử không để tệp dở | Mục 5.6, phần kết thúc | Tích hợp |
| 9. Hai bản ngôn ngữ lệch một mã | CHK-COR-06 ở mục 8 | Đơn vị |
| 10. Ví dụ số của BR-COR-21 đến 24 | `truncate1` ở mục 5.3; chi phí ở mục 5.6 | Đơn vị |
