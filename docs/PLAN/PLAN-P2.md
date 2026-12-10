# Kế hoạch triển khai chi tiết đợt P2: Pha 2. Thiết kế

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P2 |
| Phiên bản | 0.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm ký ngày 01/12/2026; mọi TSK ở Sẵn sàng |
| Ngày lập | 29/11/2026 |
| Đợt | P2, số bản 1 |
| Mã commit cơ sở của thiết kế | `3133ff8` (nhánh `claude/project-thread-oeuomv`: SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, prototype 0.2) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P2.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P2.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

35 FR có cột Pha bằng 2 trong bảng gán yêu cầu của TSD: FR-S3-01 đến 14, FR-S4-01 đến 13, FR-S6-01 đến 06, FR-S6-18, FR-S6-19.

Đợt có 22 TSK, tổng 59,5 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 7 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 66 mục; tỷ lệ phủ 100,0 %.

## 2. Cách tiếp cận

Không thêm chức năng lõi; ba gói giai đoạn dùng lại khung tài liệu, cổng, tác tử, CR của Pha 1. Gói giai đoạn 3 làm trước, trong đó phần đối chiếu đặc tả API và bảng gán yêu cầu chuyển từ tập lệnh `tools/tsd-ddd` hiện có sang mã của sản phẩm. Gói giai đoạn 4 cần bộ tự động hóa trình duyệt đầy đủ (chụp ảnh, kiểm tra khả năng truy cập); phần sinh prototype chuyển từ `tools/uiux`. Cuối đợt là phần thiết kế test của giai đoạn 6. Kết thúc đợt, bộ TSD, DDD, UI/UX hiện có của SDLC-Studio được nộp lại vào cổng 3 và cổng 4 trên sản phẩm.

## 3. Thứ tự xây theo lớp và các mốc

Thứ tự xây theo lớp: Tích hợp, Cơ sở dữ liệu, Backend, API, Frontend, Khác. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22).

| Mốc | Hết tuần | Bản chạy được trên máy chủ sản phẩm | Số TSK | Điểm |
|---|---|---|---|---|
| M2.1. Giai đoạn 3: ràng buộc, phương án, ADR, bảng gán | 19 | Bảng gán 219 FR vào CMP của SDLC-Studio hiển thị trên web; chọn phương án kiến trúc sinh ADR | 2 | 5,5 |
| M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3 | 21 | Bộ TSD, DDD của SDLC-Studio qua `sdlc gate 3`; đối chiếu openapi.yaml với SRS báo 0 lệch | 5 | 16,5 |
| M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập | 23 | Mở prototype 77 SCR trong sản phẩm, chụp ảnh và chạy axe trên từng màn hình, ghi nhận xét, sửa một màn hình bằng lời | 8 | 22,5 |
| M2.4. Thiết kế test của giai đoạn 6 | 24 | Sinh test case từ BR của SRS-00, ma trận độ phủ, duyệt bộ test case | 5 | 10,5 |
| M2.5. Đóng Pha 2 | 25 | Mỗi FR, NFR của dự án mẫu gán vào thành phần; mỗi SCR có prototype; cổng 3 và 4 ký trên sản phẩm | 2 | 4,5 |

Số TSK theo lớp: Cơ sở dữ liệu 3; Backend 5; API 3; Frontend 5; Tích hợp 1; Khác 5.

## 4. Bảng TSK theo thứ tự thực hiện

Thứ tự là một sắp xếp tô-pô của đồ thị phụ thuộc. Cột "Cỡ" ghi số bước và số tệp dự kiến; có chữ "nên tách" khi vượt ngưỡng của BR-S5-27.

| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Cỡ |
|---|---|---|---|---|---|---|---|---|
| [TSK-090](#tsk-090) | Giai đoạn 3: ràng buộc kỹ thuật, phương án kiến trúc, đánh giá NFR, kết quả đối chiếu API, số liệu gán | Cơ sở dữ liệu | M2.1 | CMP-23 | FR-S3-01, FR-S3-02 | Không | 1,5 | 2 bước, 6 tệp |
| [TSK-091](#tsk-091) | Giai đoạn 3: ràng buộc, phương án, ADR, CMP, công nghệ, bảng gán FR và NFR | Backend | M2.1 | CMP-23 | FR-S3-01 đến 07, FR-S3-13 | TSK-090 | 4 | 3 bước, 7 tệp |
| [TSK-092](#tsk-092) | Giai đoạn 3: kiểm định dạng đặc tả API (Spectral) và đối chiếu với SRS; sơ đồ tuần tự, trạng thái; 12 kiểm tra CHK-S3 | Backend | M2.2 | CMP-23 | FR-S3-08 đến 11 | TSK-091 | 4 | 3 bước, 9 tệp |
| [TSK-093](#tsk-093) | Giai đoạn 3: skill soạn TSD, soạn DDD theo từng CMP, đọc mã nguồn hiện có | Khác | M2.2 | CMP-23 | FR-S3-04, FR-S3-05, FR-S3-12, FR-S3-14 | TSK-091 | 3 | 2 bước, 7 tệp |
| [TSK-094](#tsk-094) | Điểm cuối giai đoạn 3 | API | M2.2 | CMP-23 | FR-S3-01 đến 03, FR-S3-06 đến 09, FR-S3-11 | TSK-092 | 2 | 1 bước, 3 tệp |
| [TSK-095](#tsk-095) | SCR-39 Ràng buộc kỹ thuật, SCR-40 So sánh phương án kiến trúc, SCR-41 ADR | Frontend | M2.2 | CMP-16 | FR-S3-01 đến 03 | TSK-094 | 3 | 1 bước, 7 tệp |
| [TSK-096](#tsk-096) | SCR-42 Sơ đồ kiến trúc và CMP, SCR-43 Bảng gán, SCR-44 Mô hình dữ liệu, SCR-45 Đặc tả API và đối chiếu, SCR-46 Mô hình mối đe dọa | Frontend | M2.2 | CMP-16 | FR-S3-04, FR-S3-06, FR-S3-07, FR-S3-09, FR-S3-11, FR-S3-13 | TSK-094 | 4,5 | 2 bước, 8 tệp |
| [TSK-097](#tsk-097) | Tự động hóa trình duyệt đầy đủ: mở trang, chạy bước, chụp ảnh, axe-core (API-07) | Tích hợp | M2.3 | CMP-19 | FR-S4-07, FR-S4-08 | Không | 2,5 | 1 bước, 4 tệp |
| [TSK-098](#tsk-098) | Giai đoạn 4: bộ quy chuẩn, luồng màn hình, thiết kế theo trạng thái, ảnh chụp, vi phạm truy cập, nhận xét | Cơ sở dữ liệu | M2.3 | CMP-24 | FR-S4-01, FR-S4-13 | Không | 2 | 1 bước, 5 tệp |
| [TSK-099](#tsk-099) | Giai đoạn 4: quy chuẩn, luồng theo UC, so trường với SRS, phục vụ prototype trong sandbox, 11 kiểm tra CHK-S4 | Backend | M2.3 | CMP-24 | FR-S4-01 đến 06, FR-S4-09, FR-S4-12, FR-S4-13 | TSK-098 | 4 | 3 bước, 10 tệp |
| [TSK-100](#tsk-100) | Giai đoạn 4: chụp ảnh từng màn hình, trạng thái, khung nhìn; kiểm tra khả năng truy cập | Backend | M2.3 | CMP-24 | FR-S4-07, FR-S4-08 | TSK-099, TSK-097 | 2 | 1 bước, 2 tệp |
| [TSK-101](#tsk-101) | Giai đoạn 4: skill thiết kế màn hình, sửa một màn hình bằng lời, nhập và xuất thiết kế | Khác | M2.3 | CMP-24 | FR-S4-03, FR-S4-10, FR-S4-11 | TSK-099 | 3,5 | 2 bước, 10 tệp |
| [TSK-102](#tsk-102) | Điểm cuối giai đoạn 4 | API | M2.3 | CMP-24 | FR-S4-01 đến 04, FR-S4-06 đến 12 | TSK-100, TSK-101 | 2 | 1 bước, 3 tệp |
| [TSK-103](#tsk-103) | SCR-47 Bộ quy chuẩn giao diện, SCR-48 Luồng màn hình, SCR-49 Danh sách SCR và trạng thái thiết kế | Frontend | M2.3 | CMP-16 | FR-S4-01, FR-S4-02, FR-S4-04, FR-S4-12 | TSK-102 | 3 | 1 bước, 7 tệp |
| [TSK-104](#tsk-104) | SCR-50 Prototype và nhận xét, SCR-51 Thư viện ảnh chụp, SCR-52 Kết quả khả năng truy cập | Frontend | M2.3 | CMP-16 | FR-S4-05 đến 10 | TSK-102 | 3,5 | 1 bước, 6 tệp |
| [TSK-105](#tsk-105) | Giai đoạn 6 (thiết kế test): duyệt bộ test case, sửa kết quả mong đợi | Cơ sở dữ liệu | M2.4 | CMP-26 | FR-S6-19 | Không | 1 | 1 bước, 5 tệp |
| [TSK-106](#tsk-106) | Giai đoạn 6 (thiết kế test): cấu trúc TC, số TC tối thiểu cho mỗi BR, TC từ ví dụ số và từ API, dữ liệu giả, ma trận độ phủ, kiểm tra CHK-S6 phần thiết kế | Backend | M2.4 | CMP-26 | FR-S6-01 đến 06, FR-S6-19 | TSK-105 | 3,5 | 2 bước, 7 tệp |
| [TSK-107](#tsk-107) | Giai đoạn 6 (thiết kế test): skill soạn kế hoạch kiểm thử và sinh test case | Khác | M2.4 | CMP-26 | FR-S6-02, FR-S6-18 | TSK-106 | 2 | 1 bước, 5 tệp |
| [TSK-108](#tsk-108) | Điểm cuối giai đoạn 6 phần thiết kế test | API | M2.4 | CMP-26 | FR-S6-06, FR-S6-19 | TSK-106 | 1 | 1 bước, 3 tệp |
| [TSK-109](#tsk-109) | SCR-57 Kế hoạch kiểm thử, SCR-58 Bảng test case, SCR-59 Ma trận độ phủ | Frontend | M2.4 | CMP-16 | FR-S6-01, FR-S6-06, FR-S6-18, FR-S6-19 | TSK-108 | 3 | 1 bước, 7 tệp |
| [TSK-110](#tsk-110) | Kiểm thử giao diện của Pha 2 và kiểm tra khả năng truy cập | Khác | M2.5 | CMP-16 | FR-S3-06, FR-S4-05, FR-S6-06 | TSK-096, TSK-104, TSK-109 | 2,5 | 1 bước, 4 tệp |
| [TSK-111](#tsk-111) | Đóng Pha 2: bộ TSD, DDD, UI/UX của SDLC-Studio qua cổng 3 và 4 trên sản phẩm | Khác | M2.5 | CMP-17 | FR-S3-06, FR-S4-03 | TSK-110, TSK-093, TSK-107 | 2 | 2 bước, 2 tệp |

## 5. Chi tiết từng TSK

### TSK-090

**Giai đoạn 3: ràng buộc kỹ thuật, phương án kiến trúc, đánh giá NFR, kết quả đối chiếu API, số liệu gán**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M2.1. Giai đoạn 3: ràng buộc, phương án, ADR, bảng gán; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-01, FR-S3-02 |
| Mục thiết kế phải hiện thực | Thực thể: `TechConstraint`, `ArchOption`, `NfrRating`, `ApiDiff`, `AssignmentStats` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đọc, ghi `constraints.yaml`, `options.yaml`, `assignment-rules.yaml` đúng lược đồ; tệp sai lược đồ báo ERR-TRC-01 kèm tên tệp; test đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-090` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ `TechConstraint`, `ArchOption`, `NfrRating`, `ApiDiff`, `AssignmentStats`; tệp `docs/TSD/_data/constraints.yaml`, `options.yaml`, `assignment-rules.yaml`, `open-items.yaml` | `packages/stages/s3/src/model.ts`<br>`packages/stages/s3/src/model.test.ts` | Không | Lược đồ nhận ví dụ đúng, từ chối enum sai, chuỗi quá dài |
| 2 | `readS3Data` tại một commit và `s3DataFrom` cho ảnh chụp của cổng; ghi tệp với thứ tự khóa cố định | `packages/stages/s3/src/store.ts`<br>`packages/stages/s3/src/store.test.ts`<br>`packages/stages/s3/src/index.ts`<br>`packages/stages/s3/package.json` | Không | Đọc ghi khứ hồi giữ nguyên nội dung; tệp chưa có là danh sách rỗng |

### TSK-091

**Giai đoạn 3: ràng buộc, phương án, ADR, CMP, công nghệ, bảng gán FR và NFR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.1. Giai đoạn 3: ràng buộc, phương án, ADR, bảng gán; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-01 đến 07, FR-S3-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-090 |
| Điều kiện hoàn thành | Lưu ràng buộc chặn mâu thuẫn (ERR-S3-02); chọn phương án sinh ADR Đã chọn (ERR-S3-01, ERR-S3-04); bảng gán của SDLC-Studio sinh từ quy tắc gán cho cùng kết quả với `tools/tsd-ddd/gen.py`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-091` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đọc bảng `ADR`, `CMP`, `TECH`, `THREAT`, bảng gán NFR từ văn bản TSD; `saveConstraints` (chuẩn hóa tên, ERR-S3-02) | `packages/stages/s3/src/tsd.ts`<br>`packages/stages/s3/src/tsd.test.ts`<br>`packages/stages/s3/src/constraints.ts` | BR-S3-06 | Đọc đúng 26 ADR, CMP, công nghệ và mối đe dọa của TSD SDLC-Studio |
| 2 | `chooseArchOption` (ERR-S3-01, ERR-S3-04, sinh ADR qua `allocateCode`, một commit), `saveOptionRatings`, `supersedeAdr` (BR-S3-22) | `packages/stages/s3/src/options.ts`<br>`packages/stages/s3/src/options.test.ts` | BR-S3-05, BR-S3-22, BR-S3-23 | Ví dụ của SRS-03 tiêu chí 5: một phương án thì ERR-S3-01 |
| 3 | Bộ sinh bảng gán từ `assignment-rules.yaml` và bảng FR của SRS; `getAssignment(phase)` với `AssignmentStats` | `packages/stages/s3/src/assignment.ts`<br>`packages/stages/s3/src/assignment.test.ts` | BR-S3-01, BR-S3-02, BR-S3-24 | Bảng gán của SDLC-Studio giống tệp do `gen.py` sinh |

### TSK-092

**Giai đoạn 3: kiểm định dạng đặc tả API (Spectral) và đối chiếu với SRS; sơ đồ tuần tự, trạng thái; 12 kiểm tra CHK-S3**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-08 đến 11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-091 |
| Điều kiện hoàn thành | Bộ sinh DDD (thực thể, điểm cuối, openapi.yaml) cho cùng kết quả với `gen.py`; 5 quy tắc riêng và bộ quy tắc OpenAPI chạy trên openapi.yaml của SDLC-Studio; 12 CHK-S3 đăng ký vào cổng 3. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-092` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Bộ sinh của DDD (mục 5.5 của DDD-03): đọc `entities.yaml`, `endpoints.yaml`; sinh bảng thực thể, sơ đồ quan hệ, bảng điểm cuối, `openapi.yaml` | `packages/stages/s3/src/generate.ts`<br>`packages/stages/s3/src/generate.test.ts` | Không | Sinh từ dữ liệu của SDLC-Studio ra đúng byte so với tệp do `gen.py` sinh |
| 2 | Kiểm định dạng đặc tả API (mục 6.4 của DDD tổng quan) và `compareApiSpec` (mục 6.5, BR-S3-21, ERR-S3-03) | `packages/stages/s3/src/apispec.ts`<br>`packages/stages/s3/src/apispec.test.ts`<br>`package.json` | BR-S3-03, BR-S3-21 | Tiêu chí 6 của SRS-03: trường kỹ thuật có ADR không là khác biệt; bỏ ADR thì là khác biệt |
| 3 | 12 CHK-S3 và `StagePack` của giai đoạn 3 (loại TSD, DDD; tầng CMP, ADR); đăng ký vào máy chủ và dòng lệnh | `packages/stages/s3/src/checks.ts`<br>`packages/stages/s3/src/checks.test.ts`<br>`packages/stages/s3/src/pack.ts`<br>`packages/server/src/gate-engine.ts` | BR-S3-01, BR-S3-02, BR-S3-04, BR-S3-05, BR-S3-06 | Tiêu chí 3 của SRS-03: đúng 3 vi phạm thuộc CHK-S3-04, CHK-S3-01, CHK-S3-05 |

### TSK-093

**Giai đoạn 3: skill soạn TSD, soạn DDD theo từng CMP, đọc mã nguồn hiện có**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-04, FR-S3-05, FR-S3-12, FR-S3-14 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-091 |
| Điều kiện hoàn thành | Bốn tác tử `options`, `compose-tsd`, `compose-ddd`, `review` của giai đoạn 3 có skill không chứa tên mô hình; `compose-ddd` commit theo từng CMP và soạn tiếp từ CMP chưa có. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-093` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `arch-options`, `tsd`, `ddd`, `review-s3`; `AgentDefinition` với phạm vi ghi, điều kiện trước (ràng buộc đã lưu, phương án đã chọn, TSD có CMP) | `packages/stages/s3/skills/arch-options/SKILL.md`<br>`packages/stages/s3/skills/tsd/SKILL.md`<br>`packages/stages/s3/skills/ddd/SKILL.md`<br>`packages/stages/s3/skills/review-s3/SKILL.md`<br>`packages/stages/s3/src/agents.ts`<br>`packages/stages/s3/src/agents.test.ts`<br>`packages/server/src/agents.ts` | Không | Test với bộ nối Claude giả: đơn vị ghi ngoài `docs/TSD` bị loại |
| 2 | `compose-ddd` theo từng CMP: đơn vị là CMP, chạy bộ sinh sau mỗi đơn vị, bắt đầu lại từ CMP chưa có | `packages/stages/s3/src/agents.ts`<br>`packages/stages/s3/src/agents.test.ts` | Không | Dừng giữa chừng rồi chạy lại thì bắt đầu từ CMP chưa có |

### TSK-094

**Điểm cuối giai đoạn 3**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-01 đến 03, FR-S3-06 đến 09, FR-S3-11 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listConstraints`, `saveConstraints`, `listArchOptions`, `saveOptionRatings`, `chooseArchOption`, `supersedeAdr`, `getAssignment`, `getDataModel`, `compareApiSpec`, `listThreats`, `listIntegrationApis`, `saveFrAssignment` |
| Phụ thuộc | TSK-092 |
| Điều kiện hoàn thành | 10 điểm cuối giai đoạn 3 đạt test hợp đồng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-094` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thao tác của gói (kiểm quyền, đọc tại đầu nhánh, một commit) và bảng đường của máy chủ với tiền tố `/projects/{projectId}/s3/` | `packages/stages/s3/src/routes.ts`<br>`packages/server/src/routes/stages.ts`<br>`packages/server/src/routes/s3.test.ts` | Không | Test hợp đồng đạt |

### TSK-095

**SCR-39 Ràng buộc kỹ thuật, SCR-40 So sánh phương án kiến trúc, SCR-41 ADR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-16 Giao diện web |
| FR | FR-S3-01 đến 03 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-39, SCR-40, SCR-41 |
| Phụ thuộc | TSK-094 |
| Điều kiện hoàn thành | SCR-39, SCR-40, SCR-41 khớp prototype, đủ bốn trạng thái dữ liệu. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-095` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-39 Ràng buộc kỹ thuật, SCR-40 So sánh phương án (bảng NFR × phương án, chọn kèm lý do), SCR-41 ADR | `packages/web/src/screens/s3/Constraints.tsx`<br>`packages/web/src/screens/s3/ArchOptions.tsx`<br>`packages/web/src/screens/s3/Adrs.tsx`<br>`packages/web/src/screens/s3/s3a.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-096

**SCR-42 Sơ đồ kiến trúc và CMP, SCR-43 Bảng gán, SCR-44 Mô hình dữ liệu, SCR-45 Đặc tả API và đối chiếu, SCR-46 Mô hình mối đe dọa**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-16 Giao diện web |
| FR | FR-S3-04, FR-S3-06, FR-S3-07, FR-S3-09, FR-S3-11, FR-S3-13 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-42, SCR-43, SCR-44, SCR-45, SCR-46 |
| Phụ thuộc | TSK-094 |
| Điều kiện hoàn thành | Năm màn hình giai đoạn 3 khớp prototype; từ SCR-43 và SCR-45 mở được biểu mẫu CR trên SRS đã điền mã. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-096` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-42 Sơ đồ kiến trúc và CMP, SCR-43 Bảng gán (mở CR từ một FR) | `packages/web/src/screens/s3/Architecture.tsx`<br>`packages/web/src/screens/s3/Assignment.tsx`<br>`packages/web/src/screens/s3/s3b.test.tsx` | Không | Test giao diện đạt |
| 2 | SCR-44 Mô hình dữ liệu, SCR-45 Đặc tả API và đối chiếu (mở CR từ một khác biệt), SCR-46 Mô hình mối đe dọa | `packages/web/src/screens/s3/DataModel.tsx`<br>`packages/web/src/screens/s3/ApiSpec.tsx`<br>`packages/web/src/screens/s3/Threats.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-097

**Tự động hóa trình duyệt đầy đủ: mở trang, chạy bước, chụp ảnh, axe-core (API-07)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-19 Tự động hóa trình duyệt |
| FR | FR-S4-07, FR-S4-08 |
| Mục thiết kế phải hiện thực | Tích hợp: API-07 |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | `browser.run` chạy ba loại việc `screenshot`, `a11y`, `script` trên trang cục bộ; đích ngoài danh sách cho phép bị chặn; quá thời gian trả lỗi cho đúng trang. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-097` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `browser.run(job)` theo hợp đồng API-07: chỉ mở địa chỉ trong danh sách cho phép, chặn mọi yêu cầu khác; 30 giây mỗi lần mở trang, 10 giây mỗi bước; axe-core nạp từ gói cài kèm | `packages/core/browser/run.ts`<br>`packages/core/browser/run.test.ts`<br>`packages/core/browser/index.ts`<br>`packages/core/package.json` | Không | Test trên Chromium của cloud: chụp ảnh, axe tìm đúng vi phạm cài sẵn, bước click và wait |

### TSK-098

**Giai đoạn 4: bộ quy chuẩn, luồng màn hình, thiết kế theo trạng thái, ảnh chụp, vi phạm truy cập, nhận xét**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-01, FR-S4-13 |
| Mục thiết kế phải hiện thực | Thực thể: `DesignTokens`, `TokensApproval`, `ScreenFlow`, `FlowEdge`, `ScreenDesign`, `Screenshot`, `A11yViolation`, `DesignComment` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đọc, ghi `tokens.json`, `flows.yaml`, `screens.yaml`, `tokens-approval.yaml`, `comments.yaml`, ảnh chụp và kết quả a11y đúng lược đồ; đọc được dữ liệu UI/UX của SDLC-Studio. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-098` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ tám thực thể; đọc `docs/UIUX` và `.sdlc/stages/S4` tại một commit và từ ảnh chụp của cổng | `packages/stages/s4/src/model.ts`<br>`packages/stages/s4/src/store.ts`<br>`packages/stages/s4/src/store.test.ts`<br>`packages/stages/s4/src/index.ts`<br>`packages/stages/s4/package.json` | Không | Đọc đủ 77 SCR, luồng và bộ quy chuẩn của SDLC-Studio |

### TSK-099

**Giai đoạn 4: quy chuẩn, luồng theo UC, so trường với SRS, phục vụ prototype trong sandbox, 11 kiểm tra CHK-S4**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-01 đến 06, FR-S4-09, FR-S4-12, FR-S4-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-098 |
| Điều kiện hoàn thành | `requiredStates`, `fieldDiff`, kiểm giá trị ngoài bộ quy chuẩn, sinh `tokens.css` cho cùng kết quả với `tools/uiux`; 11 CHK-S4 đăng ký vào cổng 4; máy chủ phục vụ prototype tại `/prototype/<projectId>/` với CSP chặn mạng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-099` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `requiredStates` (BR-S4-21), `fieldDiff` (BR-S4-03), quét giá trị ngoài bộ quy chuẩn (postcss), sinh `tokens.css`, đọc bảng trường và bảng ERR của SRS | `packages/stages/s4/src/rules.ts`<br>`packages/stages/s4/src/rules.test.ts`<br>`packages/stages/s4/src/css.ts` | BR-S4-03, BR-S4-21 | Kết quả trên prototype SDLC-Studio giống `tools/uiux/verify.py` |
| 2 | 11 CHK-S4, `StagePack` của giai đoạn 4 (tầng SCR thiết kế), hàm thu thập `flows` và `a11y` | `packages/stages/s4/src/checks.ts`<br>`packages/stages/s4/src/checks.test.ts`<br>`packages/stages/s4/src/pack.ts`<br>`packages/server/src/gate-engine.ts` | BR-S4-22, BR-S4-24 | `sdlc gate 4` chạy đủ CHK-COR và CHK-S4 |
| 3 | Phục vụ tệp tĩnh `docs/UIUX/prototype` tại commit nội dung, chỉ đọc, CSP `default-src 'self'`, không cookie | `packages/server/src/prototype.ts`<br>`packages/server/src/prototype.test.ts`<br>`packages/server/src/app.ts` | Không | Tệp ngoài `prototype/` và đường dẫn có `..` trả 404 |

### TSK-100

**Giai đoạn 4: chụp ảnh từng màn hình, trạng thái, khung nhìn; kiểm tra khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-07, FR-S4-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-099, TSK-097 |
| Điều kiện hoàn thành | `captureScreens` ghi ảnh trạng thái default và `index.yaml` vào repo, ảnh khác vào thư mục đệm; kết quả a11y theo commit; bấm thử luồng theo mục 5.4 của DDD-04. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-100` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `captureScreens` (ERR-S4-04 cho từng cặp), thư mục đệm ảnh, kết quả a11y và luồng theo commit nội dung (mục 5.3, 5.4 của DDD-04) | `packages/stages/s4/src/capture.ts`<br>`packages/stages/s4/src/capture.test.ts` | BR-S4-22, BR-S4-24 | Chụp 2 SCR mẫu trên Chromium của cloud; ảnh default vào repo, ảnh khác vào thư mục đệm |

### TSK-101

**Giai đoạn 4: skill thiết kế màn hình, sửa một màn hình bằng lời, nhập và xuất thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-03, FR-S4-10, FR-S4-11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-099 |
| Điều kiện hoàn thành | Bốn tác tử `tokens`, `compose`, `revise`, `review` của giai đoạn 4; `revise` sửa ngoài phạm vi một SCR bị loại với ERR-S4-05; `importDesign` nhận tệp nén đúng quy ước. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-101` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `design-tokens`, `screen-design`, `screen-revise`, `review-s4`; `AgentDefinition` (ERR-S4-01 khi bộ quy chuẩn chưa duyệt) | `packages/stages/s4/skills/design-tokens/SKILL.md`<br>`packages/stages/s4/skills/screen-design/SKILL.md`<br>`packages/stages/s4/skills/screen-revise/SKILL.md`<br>`packages/stages/s4/skills/review-s4/SKILL.md`<br>`packages/stages/s4/src/agents.ts`<br>`packages/stages/s4/src/agents.test.ts`<br>`packages/server/src/agents.ts` | Không | Test với bộ nối Claude giả |
| 2 | `reviseScreen` với phạm vi ghi một SCR (ERR-S4-05); `importDesign` từ tệp zip (fflate), kiểm quy ước tệp màn hình | `packages/stages/s4/src/revise.ts`<br>`packages/stages/s4/src/import.ts`<br>`packages/stages/s4/src/revise.test.ts` | Không | Tác tử sửa `tokens.json` hoặc SCR khác thì đơn vị bị loại |

### TSK-102

**Điểm cuối giai đoạn 4**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-01 đến 04, FR-S4-06 đến 12 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getDesignTokens`, `approveDesignTokens`, `listScreenFlows`, `listScreenDesigns`, `reviseScreen`, `captureScreens`, `listScreenshots`, `listA11yViolations`, `listDesignComments`, `addDesignComment`, `resolveDesignComment`, `importDesign` |
| Phụ thuộc | TSK-100, TSK-101 |
| Điều kiện hoàn thành | 12 điểm cuối giai đoạn 4 đạt test hợp đồng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-102` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thao tác của gói và bảng đường với tiền tố `/projects/{projectId}/s4/`; phục vụ tệp ảnh chụp | `packages/stages/s4/src/routes.ts`<br>`packages/server/src/routes/stages.ts`<br>`packages/server/src/routes/s4.test.ts` | BR-S4-23 | Test hợp đồng đạt |

### TSK-103

**SCR-47 Bộ quy chuẩn giao diện, SCR-48 Luồng màn hình, SCR-49 Danh sách SCR và trạng thái thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-16 Giao diện web |
| FR | FR-S4-01, FR-S4-02, FR-S4-04, FR-S4-12 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-47, SCR-48, SCR-49 |
| Phụ thuộc | TSK-102 |
| Điều kiện hoàn thành | SCR-47, SCR-48, SCR-49 khớp prototype, đủ bốn trạng thái dữ liệu. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-103` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-47 Bộ quy chuẩn (duyệt), SCR-48 Luồng màn hình (sơ đồ Mermaid), SCR-49 Danh sách SCR với trạng thái thiết kế và khác biệt trường | `packages/web/src/screens/s4/DesignTokens.tsx`<br>`packages/web/src/screens/s4/ScreenFlows.tsx`<br>`packages/web/src/screens/s4/ScreenList.tsx`<br>`packages/web/src/screens/s4/s4a.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-104

**SCR-50 Prototype và nhận xét, SCR-51 Thư viện ảnh chụp, SCR-52 Kết quả khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-16 Giao diện web |
| FR | FR-S4-05 đến 10 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-50, SCR-51, SCR-52 |
| Phụ thuộc | TSK-102 |
| Điều kiện hoàn thành | SCR-50 nhúng prototype trong iframe sandbox, ghi và xử lý nhận xét, sửa một màn hình bằng lời; SCR-51, SCR-52 khớp prototype. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-104` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-50 Prototype trong iframe `sandbox="allow-scripts"`, đổi kích thước, nhận xét và sửa bằng lời; SCR-51 Thư viện ảnh; SCR-52 Kết quả khả năng truy cập | `packages/web/src/screens/s4/Prototype.tsx`<br>`packages/web/src/screens/s4/Screenshots.tsx`<br>`packages/web/src/screens/s4/A11y.tsx`<br>`packages/web/src/screens/s4/s4b.test.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-105

**Giai đoạn 6 (thiết kế test): duyệt bộ test case, sửa kết quả mong đợi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-19 |
| Mục thiết kế phải hiện thực | Thực thể: `TestCaseApproval`, `ExpectedEdit` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đọc, ghi `.sdlc/stages/S6/tc-approval.yaml` và `docs/TEST/_data/br-thresholds.yaml` đúng lược đồ. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-105` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ `TestCaseApproval`, `ExpectedEdit`, ngưỡng của BR; đọc ghi tại một commit | `packages/stages/s6/src/model.ts`<br>`packages/stages/s6/src/store.ts`<br>`packages/stages/s6/src/store.test.ts`<br>`packages/stages/s6/src/index.ts`<br>`packages/stages/s6/package.json` | Không | Đọc ghi khứ hồi giữ nguyên nội dung |

### TSK-106

**Giai đoạn 6 (thiết kế test): cấu trúc TC, số TC tối thiểu cho mỗi BR, TC từ ví dụ số và từ API, dữ liệu giả, ma trận độ phủ, kiểm tra CHK-S6 phần thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-01 đến 06, FR-S6-19 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-105 |
| Điều kiện hoàn thành | Đếm G, N và số TC tối thiểu cho mọi BR của SRS-00; ma trận độ phủ FR, BR, SCR, API; CHK-S6-01, 02, 08, 10, 11 đăng ký cho phần thiết kế của cổng 6. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-106` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đọc bảng TC (9 cột), đếm G và N của BR (BR-S6-21), số TC tối thiểu, TC từ ví dụ số và từ API, quét dữ liệu giả (`sample: true`, mẫu dữ liệu cá nhân của gói miền) | `packages/stages/s6/src/rules.ts`<br>`packages/stages/s6/src/rules.test.ts` | BR-S6-21 | Ví dụ đếm ngưỡng của SRS-06 là test |
| 2 | Ma trận độ phủ; CHK-S6 phần thiết kế; `StagePack` của giai đoạn 6 (loại TEST, tầng TC) | `packages/stages/s6/src/coverage.ts`<br>`packages/stages/s6/src/checks.ts`<br>`packages/stages/s6/src/checks.test.ts`<br>`packages/stages/s6/src/pack.ts`<br>`packages/server/src/gate-engine.ts` | BR-S6-05 | `sdlc gate 6` chạy CHK của phần thiết kế |

### TSK-107

**Giai đoạn 6 (thiết kế test): skill soạn kế hoạch kiểm thử và sinh test case**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-02, FR-S6-18 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-106 |
| Điều kiện hoàn thành | Tác tử `test-design` và phần review của giai đoạn 6 có skill; đầu vào có bảng ngưỡng tính sẵn; tệp dữ liệu kiểm thử có dữ liệu thật bị loại. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-107` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `test-design` (theo bộ skill srs-test-support), `review-s6`; `AgentDefinition` với bảng G, N tính sẵn; `beforeUnit` quét dữ liệu giả | `packages/stages/s6/skills/test-design/SKILL.md`<br>`packages/stages/s6/skills/review-s6/SKILL.md`<br>`packages/stages/s6/src/agents.ts`<br>`packages/stages/s6/src/agents.test.ts`<br>`packages/server/src/agents.ts` | Không | Test với bộ nối Claude giả: tệp test-data có số thẻ thật bị loại |

### TSK-108

**Điểm cuối giai đoạn 6 phần thiết kế test**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-06, FR-S6-19 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getTestCaseApproval`, `approveTestCases`, `editExpectedResult`, `getTestCoverage` |
| Phụ thuộc | TSK-106 |
| Điều kiện hoàn thành | 4 điểm cuối đạt test hợp đồng; sửa kết quả mong đợi sau duyệt đòi lý do 10 đến 2.000 ký tự. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-108` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thao tác `getTestCaseApproval`, `approveTestCases` (ERR-PRJ-05), `editExpectedResult`, `getTestCoverage`; bảng đường với tiền tố `/projects/{projectId}/s6/` | `packages/stages/s6/src/routes.ts`<br>`packages/server/src/routes/stages.ts`<br>`packages/server/src/routes/s6.test.ts` | BR-S6-05 | Test hợp đồng đạt |

### TSK-109

**SCR-57 Kế hoạch kiểm thử, SCR-58 Bảng test case, SCR-59 Ma trận độ phủ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.4. Thiết kế test của giai đoạn 6; CMP-16 Giao diện web |
| FR | FR-S6-01, FR-S6-06, FR-S6-18, FR-S6-19 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-57, SCR-58, SCR-59 |
| Phụ thuộc | TSK-108 |
| Điều kiện hoàn thành | SCR-57, SCR-58, SCR-59 khớp prototype, đủ bốn trạng thái dữ liệu. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-109` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-57 Kế hoạch kiểm thử, SCR-58 Bảng test case (duyệt, sửa kết quả mong đợi kèm lý do), SCR-59 Ma trận độ phủ | `packages/web/src/screens/s6/TestPlan.tsx`<br>`packages/web/src/screens/s6/TestCases.tsx`<br>`packages/web/src/screens/s6/Coverage.tsx`<br>`packages/web/src/screens/s6/s6.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt |

### TSK-110

**Kiểm thử giao diện của Pha 2 và kiểm tra khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.5. Đóng Pha 2; CMP-16 Giao diện web |
| FR | FR-S3-06, FR-S4-05, FR-S6-06 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-096, TSK-104, TSK-109 |
| Điều kiện hoàn thành | Luồng chọn phương án, xem bảng gán, mở prototype và ghi nhận xét, duyệt bộ test case chạy được trên Chromium; 0 vi phạm WCAG 2.2 AA mức nghiêm trọng trên màn hình mới. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-110` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểm thử giao diện các luồng của Pha 2 với dự án mẫu; kiểm axe-core cho SCR-39 đến 52, 57 đến 59 | `packages/web/e2e/s3.spec.ts`<br>`packages/web/e2e/s4.spec.ts`<br>`packages/web/e2e/s6.spec.ts`<br>`packages/web/e2e/a11y.spec.ts` | Không | Đạt trên Chromium trong cloud; Firefox, Edge ở CI và máy chủ sản phẩm |

### TSK-111

**Đóng Pha 2: bộ TSD, DDD, UI/UX của SDLC-Studio qua cổng 3 và 4 trên sản phẩm**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.5. Đóng Pha 2; CMP-17 Giao diện dòng lệnh |
| FR | FR-S3-06, FR-S4-03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-110, TSK-093, TSK-107 |
| Điều kiện hoàn thành | TSD, DDD, UI/UX của SDLC-Studio có 0 vi phạm Chặn ở cổng 3 và cổng 4; biên bản đóng Pha 2 ghi kết quả trên máy chủ sản phẩm. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-111` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Chuyển nguồn sinh của SDLC-Studio sang `docs/TSD/_data`, `docs/DDD/_data` (từ `tools/tsd-ddd/spec`), sinh lại bằng gói giai đoạn 3 và so với `gen.py`; sửa vi phạm của cổng 3, 4 (ghi vào CR gộp của Pha 2) | `tools/tsd-ddd/to-data.mjs`<br>`tools/dev/p2-acceptance.md` | Không | `sdlc gate 3`, `sdlc gate 4` 0 vi phạm Chặn |
| 2 | Test trên máy Windows của chủ sản phẩm: build, test, chụp ảnh và axe trên 77 SCR, nộp và ký cổng 3, 4 trên bản sao | `tools/dev/p2-acceptance.md` | Không | Mọi tiêu chí đạt hoặc có điểm ghi vào CR gộp của Pha 2 |

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 66 mục, được phủ 66 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại | Có TSK ở đợt sau |
|---|---|---|---|---|---|
| Thực thể | 20 | 15 | 3 | 0 | 2 |
| Điểm cuối | 28 | 28 | 0 | 0 | 0 |
| Màn hình | 17 | 17 | 0 | 0 | 0 |
| Tích hợp | 1 | 1 | 0 | 0 | 0 |

| Loại | Mục thiết kế | TSK hiện thực | Ghi chú |
|---|---|---|---|
| Thực thể | `A11yViolation` (Vi phạm khả năng truy cập) | TSK-098 |  |
| Thực thể | `AgentRun` (Lần chạy tác tử) | Không | Đã có TSK ở đợt trước: TSK-052 |
| Thực thể | `ApiDiff` (Khác biệt API giữa SRS và DDD) | TSK-090 |  |
| Thực thể | `ArchOption` (Phương án kiến trúc) | TSK-090 |  |
| Thực thể | `AssignmentStats` (Thống kê bảng gán) | TSK-090 |  |
| Thực thể | `DesignComment` (Nhận xét) | TSK-098 |  |
| Thực thể | `DesignTokens` (Bộ quy chuẩn giao diện) | TSK-098 |  |
| Thực thể | `ExpectedEdit` (Lần sửa kết quả mong đợi) | TSK-105 |  |
| Thực thể | `FlowEdge` (Cạnh của luồng màn hình) | TSK-098 |  |
| Thực thể | `NfrRating` (Mức đáp ứng NFR) | TSK-090 |  |
| Thực thể | `RunUnit` (Đơn vị của lần chạy) | Không | Đã có TSK ở đợt trước: TSK-052 |
| Thực thể | `ScreenDesign` (Thiết kế màn hình) | TSK-098 |  |
| Thực thể | `ScreenDesignView` (Dòng thiết kế màn hình) | Không | Có TSK ở đợt sau: TSK-115 |
| Thực thể | `ScreenFlow` (Luồng màn hình) | TSK-098 |  |
| Thực thể | `Screenshot` (Ảnh chụp) | TSK-098 |  |
| Thực thể | `ScreenshotView` (Dòng thư viện ảnh chụp) | Không | Có TSK ở đợt sau: TSK-115 |
| Thực thể | `TechConstraint` (Ràng buộc kỹ thuật) | TSK-090 |  |
| Thực thể | `TestCaseApproval` (Duyệt bộ test case) | TSK-105 |  |
| Thực thể | `TokensApproval` (Duyệt bộ quy chuẩn) | TSK-098 |  |
| Thực thể | `User` (Người dùng) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Điểm cuối | `listConstraints` | TSK-094 |  |
| Điểm cuối | `saveConstraints` | TSK-094 |  |
| Điểm cuối | `listArchOptions` | TSK-094 |  |
| Điểm cuối | `saveOptionRatings` | TSK-094 |  |
| Điểm cuối | `chooseArchOption` | TSK-094 |  |
| Điểm cuối | `supersedeAdr` | TSK-094 |  |
| Điểm cuối | `getAssignment` | TSK-094 |  |
| Điểm cuối | `saveFrAssignment` | TSK-094 |  |
| Điểm cuối | `getDataModel` | TSK-094 |  |
| Điểm cuối | `compareApiSpec` | TSK-094 |  |
| Điểm cuối | `listIntegrationApis` | TSK-094 |  |
| Điểm cuối | `listThreats` | TSK-094 |  |
| Điểm cuối | `getDesignTokens` | TSK-102 |  |
| Điểm cuối | `approveDesignTokens` | TSK-102 |  |
| Điểm cuối | `listScreenFlows` | TSK-102 |  |
| Điểm cuối | `listScreenDesigns` | TSK-102 |  |
| Điểm cuối | `reviseScreen` | TSK-102 |  |
| Điểm cuối | `captureScreens` | TSK-102 |  |
| Điểm cuối | `listScreenshots` | TSK-102 |  |
| Điểm cuối | `listA11yViolations` | TSK-102 |  |
| Điểm cuối | `listDesignComments` | TSK-102 |  |
| Điểm cuối | `addDesignComment` | TSK-102 |  |
| Điểm cuối | `resolveDesignComment` | TSK-102 |  |
| Điểm cuối | `importDesign` | TSK-102 |  |
| Điểm cuối | `getTestCaseApproval` | TSK-108 |  |
| Điểm cuối | `approveTestCases` | TSK-108 |  |
| Điểm cuối | `editExpectedResult` | TSK-108 |  |
| Điểm cuối | `getTestCoverage` | TSK-108 |  |
| Màn hình | SCR-39 Ràng buộc kỹ thuật | TSK-095 |  |
| Màn hình | SCR-40 So sánh phương án kiến trúc | TSK-095 |  |
| Màn hình | SCR-41 ADR | TSK-095 |  |
| Màn hình | SCR-42 Sơ đồ kiến trúc và CMP | TSK-096 |  |
| Màn hình | SCR-43 Bảng gán FR, NFR vào CMP | TSK-096 |  |
| Màn hình | SCR-44 Mô hình dữ liệu | TSK-096 |  |
| Màn hình | SCR-45 Đặc tả API và đối chiếu | TSK-096 |  |
| Màn hình | SCR-46 Mô hình mối đe dọa | TSK-096 |  |
| Màn hình | SCR-47 Bộ quy chuẩn giao diện | TSK-103 |  |
| Màn hình | SCR-48 Luồng màn hình | TSK-103 |  |
| Màn hình | SCR-49 Danh sách SCR và trạng thái thiết kế | TSK-103 |  |
| Màn hình | SCR-50 Prototype và nhận xét | TSK-104 |  |
| Màn hình | SCR-51 Thư viện ảnh chụp | TSK-104 |  |
| Màn hình | SCR-52 Kết quả khả năng truy cập | TSK-104 |  |
| Màn hình | SCR-57 Kế hoạch kiểm thử | TSK-109 |  |
| Màn hình | SCR-58 Bảng test case | TSK-109 |  |
| Màn hình | SCR-59 Ma trận độ phủ | TSK-109 |  |
| Tích hợp | API-07 Công cụ tự động hóa trình duyệt | TSK-097 |  |

## 7. Mục thiết kế để lại

Không có.

## 8. Rủi ro và giả định

(1) Chuyển hai bộ tập lệnh Python (`tools/tsd-ddd`, `tools/uiux`) sang TypeScript có thể cho kết quả lệch: giữ tập lệnh cũ làm đáp án so sánh cho tới khi hai bên cho cùng kết quả. (2) Tải trình duyệt của Playwright làm bước cài đặt chậm: tách thành lệnh `sdlc setup browsers`. (3) Chi tiết gọi công cụ ngoài có thể đổi theo phiên bản: rà lại bằng CR khi mở đợt (mục 1.4 của DDD tổng quan). Giả định: Pha 1 đã đóng; số đo tốc độ của Pha 0 và Pha 1 dùng để tính lại số tuần.

## 9. Lịch sử bản sửa đổi

| Số bản | Ngày | Lý do | Người duyệt | TSK thay đổi |
|---|---|---|---|---|
| 1 | 29/11/2026 | Lập lần đầu | Huy, 01/12/2026 | TSK-090 đến TSK-111 |
