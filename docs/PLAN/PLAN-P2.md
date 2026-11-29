# Kế hoạch triển khai chi tiết đợt P2: Pha 2. Thiết kế

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P2 |
| Phiên bản | 0.1 |
| Trạng thái | Chưa duyệt. Bản này có danh sách TSK và bảng phủ thiết kế; bước thực hiện soạn khi mở đợt, sau đó mới trình chủ sản phẩm duyệt để giao TSK (BR-S5-08) |
| Ngày lập | 29/11/2026 |
| Đợt | P2, số bản 1 |
| Mã commit cơ sở của thiết kế | `3133ff8` (nhánh `claude/project-thread-oeuomv`: SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, prototype 0.2) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P2.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P2.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

35 FR có cột Pha bằng 2 trong bảng gán yêu cầu của TSD: FR-S3-01 đến 14, FR-S4-01 đến 13, FR-S6-01 đến 06, FR-S6-18, FR-S6-19.

Đợt có 22 TSK, tổng 59,5 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 7 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 62 mục; tỷ lệ phủ 100,0 %.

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
| [TSK-090](#tsk-090) | Giai đoạn 3: ràng buộc kỹ thuật, phương án kiến trúc, đánh giá NFR, kết quả đối chiếu API, số liệu gán | Cơ sở dữ liệu | M2.1 | CMP-23 | FR-S3-01, FR-S3-02 | Không | 1,5 | chưa có bước |
| [TSK-091](#tsk-091) | Giai đoạn 3: ràng buộc, phương án, ADR, CMP, công nghệ, bảng gán FR và NFR | Backend | M2.1 | CMP-23 | FR-S3-01 đến 07, FR-S3-13 | TSK-090 | 4 | chưa có bước |
| [TSK-092](#tsk-092) | Giai đoạn 3: kiểm định dạng đặc tả API (Spectral) và đối chiếu với SRS; sơ đồ tuần tự, trạng thái; 12 kiểm tra CHK-S3 | Backend | M2.2 | CMP-23 | FR-S3-08 đến 11 | TSK-091 | 4 | chưa có bước |
| [TSK-093](#tsk-093) | Giai đoạn 3: skill soạn TSD, soạn DDD theo từng CMP, đọc mã nguồn hiện có | Khác | M2.2 | CMP-23 | FR-S3-04, FR-S3-05, FR-S3-12, FR-S3-14 | TSK-091 | 3 | chưa có bước |
| [TSK-094](#tsk-094) | Điểm cuối giai đoạn 3 | API | M2.2 | CMP-23 | FR-S3-01 đến 03, FR-S3-06 đến 09, FR-S3-11 | TSK-092 | 2 | chưa có bước |
| [TSK-095](#tsk-095) | SCR-39 Ràng buộc kỹ thuật, SCR-40 So sánh phương án kiến trúc, SCR-41 ADR | Frontend | M2.2 | CMP-16 | FR-S3-01 đến 03 | TSK-094 | 3 | chưa có bước |
| [TSK-096](#tsk-096) | SCR-42 Sơ đồ kiến trúc và CMP, SCR-43 Bảng gán, SCR-44 Mô hình dữ liệu, SCR-45 Đặc tả API và đối chiếu, SCR-46 Mô hình mối đe dọa | Frontend | M2.2 | CMP-16 | FR-S3-04, FR-S3-06, FR-S3-07, FR-S3-09, FR-S3-11, FR-S3-13 | TSK-094 | 4,5 | chưa có bước |
| [TSK-097](#tsk-097) | Tự động hóa trình duyệt đầy đủ: mở trang, chạy bước, chụp ảnh, axe-core (API-07) | Tích hợp | M2.3 | CMP-19 | FR-S4-07, FR-S4-08 | Không | 2,5 | chưa có bước |
| [TSK-098](#tsk-098) | Giai đoạn 4: bộ quy chuẩn, luồng màn hình, thiết kế theo trạng thái, ảnh chụp, vi phạm truy cập, nhận xét | Cơ sở dữ liệu | M2.3 | CMP-24 | FR-S4-01, FR-S4-13 | Không | 2 | chưa có bước |
| [TSK-099](#tsk-099) | Giai đoạn 4: quy chuẩn, luồng theo UC, so trường với SRS, phục vụ prototype trong sandbox, 11 kiểm tra CHK-S4 | Backend | M2.3 | CMP-24 | FR-S4-01 đến 06, FR-S4-09, FR-S4-12, FR-S4-13 | TSK-098 | 4 | chưa có bước |
| [TSK-100](#tsk-100) | Giai đoạn 4: chụp ảnh từng màn hình, trạng thái, khung nhìn; kiểm tra khả năng truy cập | Backend | M2.3 | CMP-24 | FR-S4-07, FR-S4-08 | TSK-099, TSK-097 | 2 | chưa có bước |
| [TSK-101](#tsk-101) | Giai đoạn 4: skill thiết kế màn hình, sửa một màn hình bằng lời, nhập và xuất thiết kế | Khác | M2.3 | CMP-24 | FR-S4-03, FR-S4-10, FR-S4-11 | TSK-099 | 3,5 | chưa có bước |
| [TSK-102](#tsk-102) | Điểm cuối giai đoạn 4 | API | M2.3 | CMP-24 | FR-S4-01 đến 04, FR-S4-06 đến 12 | TSK-100, TSK-101 | 2 | chưa có bước |
| [TSK-103](#tsk-103) | SCR-47 Bộ quy chuẩn giao diện, SCR-48 Luồng màn hình, SCR-49 Danh sách SCR và trạng thái thiết kế | Frontend | M2.3 | CMP-16 | FR-S4-01, FR-S4-02, FR-S4-04, FR-S4-12 | TSK-102 | 3 | chưa có bước |
| [TSK-104](#tsk-104) | SCR-50 Prototype và nhận xét, SCR-51 Thư viện ảnh chụp, SCR-52 Kết quả khả năng truy cập | Frontend | M2.3 | CMP-16 | FR-S4-05 đến 10 | TSK-102 | 3,5 | chưa có bước |
| [TSK-105](#tsk-105) | Giai đoạn 6 (thiết kế test): duyệt bộ test case, sửa kết quả mong đợi | Cơ sở dữ liệu | M2.4 | CMP-26 | FR-S6-19 | Không | 1 | chưa có bước |
| [TSK-106](#tsk-106) | Giai đoạn 6 (thiết kế test): cấu trúc TC, số TC tối thiểu cho mỗi BR, TC từ ví dụ số và từ API, dữ liệu giả, ma trận độ phủ, kiểm tra CHK-S6 phần thiết kế | Backend | M2.4 | CMP-26 | FR-S6-01 đến 06, FR-S6-19 | TSK-105 | 3,5 | chưa có bước |
| [TSK-107](#tsk-107) | Giai đoạn 6 (thiết kế test): skill soạn kế hoạch kiểm thử và sinh test case | Khác | M2.4 | CMP-26 | FR-S6-02, FR-S6-18 | TSK-106 | 2 | chưa có bước |
| [TSK-108](#tsk-108) | Điểm cuối giai đoạn 6 phần thiết kế test | API | M2.4 | CMP-26 | FR-S6-06, FR-S6-19 | TSK-106 | 1 | chưa có bước |
| [TSK-109](#tsk-109) | SCR-57 Kế hoạch kiểm thử, SCR-58 Bảng test case, SCR-59 Ma trận độ phủ | Frontend | M2.4 | CMP-16 | FR-S6-01, FR-S6-06, FR-S6-18, FR-S6-19 | TSK-108 | 3 | chưa có bước |
| [TSK-110](#tsk-110) | Kiểm thử giao diện của Pha 2 và kiểm tra khả năng truy cập | Khác | M2.5 | CMP-16 | FR-S3-06, FR-S4-05, FR-S6-06 | TSK-096, TSK-104, TSK-109 | 2,5 | chưa có bước |
| [TSK-111](#tsk-111) | Đóng Pha 2: bộ TSD, DDD, UI/UX của SDLC-Studio qua cổng 3 và 4 trên sản phẩm | Khác | M2.5 | CMP-17 | FR-S3-06, FR-S4-03 | TSK-110, TSK-093, TSK-107 | 2 | chưa có bước |

## 5. Chi tiết từng TSK

### TSK-090

**Giai đoạn 3: ràng buộc kỹ thuật, phương án kiến trúc, đánh giá NFR, kết quả đối chiếu API, số liệu gán**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M2.1. Giai đoạn 3: ràng buộc, phương án, ADR, bảng gán; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-01, FR-S3-02 |
| Mục thiết kế phải hiện thực | Thực thể: `TechConstraint`, `ArchOption`, `NfrRating`, `ApiDiff`, `AssignmentStats` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-090` |

Bước thực hiện: soạn khi mở đợt.

### TSK-091

**Giai đoạn 3: ràng buộc, phương án, ADR, CMP, công nghệ, bảng gán FR và NFR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.1. Giai đoạn 3: ràng buộc, phương án, ADR, bảng gán; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-01 đến 07, FR-S3-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-090 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-091` |

Bước thực hiện: soạn khi mở đợt.

### TSK-092

**Giai đoạn 3: kiểm định dạng đặc tả API (Spectral) và đối chiếu với SRS; sơ đồ tuần tự, trạng thái; 12 kiểm tra CHK-S3**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-08 đến 11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-091 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-092` |

Bước thực hiện: soạn khi mở đợt.

### TSK-093

**Giai đoạn 3: skill soạn TSD, soạn DDD theo từng CMP, đọc mã nguồn hiện có**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-04, FR-S3-05, FR-S3-12, FR-S3-14 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-091 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-093` |

Bước thực hiện: soạn khi mở đợt.

### TSK-094

**Điểm cuối giai đoạn 3**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-01 đến 03, FR-S3-06 đến 09, FR-S3-11 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listConstraints`, `saveConstraints`, `listArchOptions`, `saveOptionRatings`, `chooseArchOption`, `supersedeAdr`, `getAssignment`, `getDataModel`, `compareApiSpec`, `listThreats` |
| Phụ thuộc | TSK-092 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-094` |

Bước thực hiện: soạn khi mở đợt.

### TSK-095

**SCR-39 Ràng buộc kỹ thuật, SCR-40 So sánh phương án kiến trúc, SCR-41 ADR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-16 Giao diện web |
| FR | FR-S3-01 đến 03 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-39, SCR-40, SCR-41 |
| Phụ thuộc | TSK-094 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-095` |

Bước thực hiện: soạn khi mở đợt.

### TSK-096

**SCR-42 Sơ đồ kiến trúc và CMP, SCR-43 Bảng gán, SCR-44 Mô hình dữ liệu, SCR-45 Đặc tả API và đối chiếu, SCR-46 Mô hình mối đe dọa**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.2. Giai đoạn 3: mô hình dữ liệu, đối chiếu API, cổng 3; CMP-16 Giao diện web |
| FR | FR-S3-04, FR-S3-06, FR-S3-07, FR-S3-09, FR-S3-11, FR-S3-13 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-42, SCR-43, SCR-44, SCR-45, SCR-46 |
| Phụ thuộc | TSK-094 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-096` |

Bước thực hiện: soạn khi mở đợt.

### TSK-097

**Tự động hóa trình duyệt đầy đủ: mở trang, chạy bước, chụp ảnh, axe-core (API-07)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-19 Tự động hóa trình duyệt |
| FR | FR-S4-07, FR-S4-08 |
| Mục thiết kế phải hiện thực | Tích hợp: API-07 |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-097` |

Bước thực hiện: soạn khi mở đợt.

### TSK-098

**Giai đoạn 4: bộ quy chuẩn, luồng màn hình, thiết kế theo trạng thái, ảnh chụp, vi phạm truy cập, nhận xét**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-01, FR-S4-13 |
| Mục thiết kế phải hiện thực | Thực thể: `DesignTokens`, `TokensApproval`, `ScreenFlow`, `FlowEdge`, `ScreenDesign`, `Screenshot`, `A11yViolation`, `DesignComment` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-098` |

Bước thực hiện: soạn khi mở đợt.

### TSK-099

**Giai đoạn 4: quy chuẩn, luồng theo UC, so trường với SRS, phục vụ prototype trong sandbox, 11 kiểm tra CHK-S4**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-01 đến 06, FR-S4-09, FR-S4-12, FR-S4-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-098 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-099` |

Bước thực hiện: soạn khi mở đợt.

### TSK-100

**Giai đoạn 4: chụp ảnh từng màn hình, trạng thái, khung nhìn; kiểm tra khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-07, FR-S4-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-099, TSK-097 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-100` |

Bước thực hiện: soạn khi mở đợt.

### TSK-101

**Giai đoạn 4: skill thiết kế màn hình, sửa một màn hình bằng lời, nhập và xuất thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-03, FR-S4-10, FR-S4-11 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-099 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-101` |

Bước thực hiện: soạn khi mở đợt.

### TSK-102

**Điểm cuối giai đoạn 4**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-01 đến 04, FR-S4-06 đến 12 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getDesignTokens`, `approveDesignTokens`, `listScreenFlows`, `listScreenDesigns`, `reviseScreen`, `captureScreens`, `listScreenshots`, `listA11yViolations`, `listDesignComments`, `addDesignComment`, `resolveDesignComment`, `importDesign` |
| Phụ thuộc | TSK-100, TSK-101 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-102` |

Bước thực hiện: soạn khi mở đợt.

### TSK-103

**SCR-47 Bộ quy chuẩn giao diện, SCR-48 Luồng màn hình, SCR-49 Danh sách SCR và trạng thái thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-16 Giao diện web |
| FR | FR-S4-01, FR-S4-02, FR-S4-04, FR-S4-12 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-47, SCR-48, SCR-49 |
| Phụ thuộc | TSK-102 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-103` |

Bước thực hiện: soạn khi mở đợt.

### TSK-104

**SCR-50 Prototype và nhận xét, SCR-51 Thư viện ảnh chụp, SCR-52 Kết quả khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.3. Giai đoạn 4: quy chuẩn, luồng, prototype, ảnh chụp, khả năng truy cập; CMP-16 Giao diện web |
| FR | FR-S4-05 đến 10 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-50, SCR-51, SCR-52 |
| Phụ thuộc | TSK-102 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-104` |

Bước thực hiện: soạn khi mở đợt.

### TSK-105

**Giai đoạn 6 (thiết kế test): duyệt bộ test case, sửa kết quả mong đợi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-19 |
| Mục thiết kế phải hiện thực | Thực thể: `TestCaseApproval`, `ExpectedEdit` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-105` |

Bước thực hiện: soạn khi mở đợt.

### TSK-106

**Giai đoạn 6 (thiết kế test): cấu trúc TC, số TC tối thiểu cho mỗi BR, TC từ ví dụ số và từ API, dữ liệu giả, ma trận độ phủ, kiểm tra CHK-S6 phần thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-01 đến 06, FR-S6-19 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-105 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-106` |

Bước thực hiện: soạn khi mở đợt.

### TSK-107

**Giai đoạn 6 (thiết kế test): skill soạn kế hoạch kiểm thử và sinh test case**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-02, FR-S6-18 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-106 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-107` |

Bước thực hiện: soạn khi mở đợt.

### TSK-108

**Điểm cuối giai đoạn 6 phần thiết kế test**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M2.4. Thiết kế test của giai đoạn 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-06, FR-S6-19 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getTestCaseApproval`, `approveTestCases`, `editExpectedResult`, `getTestCoverage` |
| Phụ thuộc | TSK-106 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-108` |

Bước thực hiện: soạn khi mở đợt.

### TSK-109

**SCR-57 Kế hoạch kiểm thử, SCR-58 Bảng test case, SCR-59 Ma trận độ phủ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M2.4. Thiết kế test của giai đoạn 6; CMP-16 Giao diện web |
| FR | FR-S6-01, FR-S6-06, FR-S6-18, FR-S6-19 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-57, SCR-58, SCR-59 |
| Phụ thuộc | TSK-108 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-109` |

Bước thực hiện: soạn khi mở đợt.

### TSK-110

**Kiểm thử giao diện của Pha 2 và kiểm tra khả năng truy cập**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.5. Đóng Pha 2; CMP-16 Giao diện web |
| FR | FR-S3-06, FR-S4-05, FR-S6-06 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-096, TSK-104, TSK-109 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-110` |

Bước thực hiện: soạn khi mở đợt.

### TSK-111

**Đóng Pha 2: bộ TSD, DDD, UI/UX của SDLC-Studio qua cổng 3 và 4 trên sản phẩm**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M2.5. Đóng Pha 2; CMP-17 Giao diện dòng lệnh |
| FR | FR-S3-06, FR-S4-03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-110, TSK-093, TSK-107 |
| Điều kiện hoàn thành | Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt. |
| Nhánh | `tsk/TSK-111` |

Bước thực hiện: soạn khi mở đợt.

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 62 mục, được phủ 62 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại |
|---|---|---|---|---|
| Thực thể | 18 | 15 | 3 | 0 |
| Điểm cuối | 26 | 26 | 0 | 0 |
| Màn hình | 17 | 17 | 0 | 0 |
| Tích hợp | 1 | 1 | 0 | 0 |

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
| Thực thể | `ScreenFlow` (Luồng màn hình) | TSK-098 |  |
| Thực thể | `Screenshot` (Ảnh chụp) | TSK-098 |  |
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
| Điểm cuối | `getDataModel` | TSK-094 |  |
| Điểm cuối | `compareApiSpec` | TSK-094 |  |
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
| 1 | 29/11/2026 | Lập lần đầu | (chờ chủ sản phẩm ký) | TSK-090 đến TSK-111 |
