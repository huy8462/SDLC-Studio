# Kế hoạch triển khai chi tiết đợt P0: Pha 0. Nền móng

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P0 |
| Phiên bản | 0.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm ký ngày 29/11/2026; mọi TSK ở Sẵn sàng |
| Ngày lập | 29/11/2026 |
| Đợt | P0, số bản 1 |
| Mã commit cơ sở của thiết kế | `3133ff8` (nhánh `claude/project-thread-oeuomv`: SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, prototype 0.2) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P0.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P0.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

26 FR có cột Pha bằng 0 trong bảng gán yêu cầu của TSD: FR-AIC-01 đến 03, FR-AIC-10, FR-DOC-01 đến 03, FR-DOC-05, FR-DOC-06, FR-EVL-01, FR-EVL-04, FR-PRJ-01 đến 09, FR-S2-14, FR-TRC-01 đến 05.

Đợt có 33 TSK, tổng 56,5 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 6 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 64 mục; tỷ lệ phủ 100,0 %.

## 2. Cách tiếp cận

Xây theo lát cắt dọc mỏng, mỗi tuần ra một bản chạy được trên máy Windows của chủ sản phẩm. Tuần đầu chỉ làm khung repo và ba phép thử rủi ro (chạy Claude Code theo thuê bao từ tiến trình Node, git và cây làm việc phụ trên Windows, kho bí mật của hệ điều hành); kết quả phép thử quyết định có phải mở CR trên TSD trước khi viết tiếp hay không. Sau đó đi từ trong ra ngoài: lõi tài liệu và truy vết chạy bằng dòng lệnh trước (không cần máy chủ, NFR-19), rồi máy chủ web và dự án, rồi xem và sửa tài liệu trên web, kết nối Claude, cuối cùng là bộ đề đánh giá và đo hiệu năng. Từ mốc M0.2, repo SDLC-Studio là dự án mẫu: lệnh `sdlc check` chạy trên chính bộ BRD, SRS, TSD, DDD đã ký. Mỗi TSK làm trên nhánh `tsk/<mã>`, do Claude Code viết theo các bước dưới đây, chủ sản phẩm nhận và gộp.

## 3. Thứ tự xây theo lớp và các mốc

Thứ tự xây theo lớp: Khác, Tích hợp, Cơ sở dữ liệu, Backend, API, Frontend. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22).

| Mốc | Hết tuần | Bản chạy được trên máy chủ sản phẩm | Số TSK | Điểm |
|---|---|---|---|---|
| M0.1. Khung repo và phép thử rủi ro | 1 | Lệnh `npm test` và CI chạy xanh trên ba hệ điều hành; ba báo cáo phép thử có kết luận dùng được hay phải đổi thiết kế | 4 | 4,5 |
| M0.2. Lõi tài liệu và truy vết qua dòng lệnh | 2 | `sdlc check` chạy trên repo SDLC-Studio, in bảng vi phạm kèm tệp và dòng, mã thoát 0 hoặc 1 | 8 | 14 |
| M0.3. Máy chủ web và dự án | 4 | `sdlc serve` mở trình duyệt: thiết lập lần đầu, tạo dự án gắn với repo, xem tổng quan, cấu hình, người dùng | 9 | 17 |
| M0.4. Tài liệu trên web và kết nối Claude | 5 | Xem và sửa một mục của SRS trên web, mỗi lần lưu là một commit, số vi phạm truy vết hiện ngay; kiểm tra kết nối Claude bằng thuê bao và bằng khóa API | 6 | 11,5 |
| M0.5. Bộ đề, hiệu năng, đóng Pha 0 | 6 | Bản cài bằng `npm install -g` trên máy chủ sản phẩm; `sdlc eval` báo đúng 3 lỗi cài sẵn; đạt tiêu chí chấp nhận 1, 2, 7 của SRS-00 | 6 | 9,5 |

Số TSK theo lớp: Cơ sở dữ liệu 5; Backend 4; API 4; Frontend 6; Tích hợp 6; Khác 8.

## 4. Bảng TSK theo thứ tự thực hiện

Thứ tự là một sắp xếp tô-pô của đồ thị phụ thuộc. Cột "Cỡ" ghi số bước và số tệp dự kiến; có chữ "nên tách" khi vượt ngưỡng của BR-S5-27.

| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Cỡ |
|---|---|---|---|---|---|---|---|---|
| [TSK-001](#tsk-001) | Khung repo nhiều gói, công cụ phát triển, tệp LICENSE | Khác | M0.1 | CMP-17 | FR-TRC-04 | Không | 1,5 | 4 bước, 15 tệp |
| [TSK-002](#tsk-002) | CI trên Windows, macOS, Ubuntu và quét bí mật | Khác | M0.1 | CMP-17 | FR-AIC-03 | TSK-001 | 0,5 | 2 bước, 2 tệp |
| [TSK-003](#tsk-003) | Phép thử 1: chạy Claude Code theo thuê bao từ tiến trình Node | Tích hợp | M0.1 | CMP-07 | FR-AIC-01, FR-AIC-02 | TSK-001 | 1,5 | 4 bước, 5 tệp |
| [TSK-004](#tsk-004) | Phép thử 2 và 3: git, cây làm việc phụ, kho bí mật trên Windows | Tích hợp | M0.1 | CMP-02 | FR-AIC-03, FR-DOC-03 | TSK-001 | 1 | 3 bước, 4 tệp |
| [TSK-005](#tsk-005) | Kiểu dùng chung của lõi: Result, AppError, Clock, Ids, bảng thông báo lỗi | Khác | M0.2 | CMP-01 | FR-DOC-01 | TSK-001 | 1 | 3 bước, 11 tệp |
| [TSK-006](#tsk-006) | Cổng git: kiểm repo, đọc tệp tại commit, commit có khóa ghi | Tích hợp | M0.2 | CMP-02 | FR-DOC-03, FR-PRJ-03 | TSK-005, TSK-004 | 2 | 3 bước, 8 tệp |
| [TSK-007](#tsk-007) | Kho tài liệu: đọc tệp nguồn thành mô hình tài liệu theo mục | Cơ sở dữ liệu | M0.2 | CMP-01 | FR-DOC-01, FR-DOC-02 | TSK-005 | 2,5 | 4 bước, 8 tệp |
| [TSK-008](#tsk-008) | Kho tài liệu: lưu mục, cấp mã, bỏ mục có mã | Backend | M0.2 | CMP-01 | FR-DOC-03, FR-DOC-05, FR-DOC-06 | TSK-007, TSK-006 | 2 | 3 bước, 7 tệp |
| [TSK-009](#tsk-009) | Chỉ mục truy vết: bảng mã, tham chiếu, liên kết và bộ đệm | Cơ sở dữ liệu | M0.2 | CMP-03 | FR-TRC-01 | TSK-007, TSK-006 | 2 | 3 bước, 5 tệp |
| [TSK-010](#tsk-010) | Kiểm tra truy vết: 4 loại vi phạm và tỷ lệ phủ | Backend | M0.2 | CMP-03 | FR-TRC-02, FR-TRC-03, FR-TRC-05 | TSK-009 | 2 | 3 bước, 6 tệp |
| [TSK-011](#tsk-011) | Lệnh `sdlc check` (API-03) | Tích hợp | M0.2 | CMP-17 | FR-TRC-04 | TSK-010 | 1 | 3 bước, 5 tệp |
| [TSK-012](#tsk-012) | Lệnh `sdlc migrate` và đưa repo SDLC-Studio về định dạng tệp nguồn | Khác | M0.2 | CMP-01 | FR-DOC-01 | TSK-007, TSK-011 | 1,5 | 2 bước, 4 tệp |
| [TSK-013](#tsk-013) | Cấu hình bản cài đặt, kho bí mật, `sdlc doctor` | Cơ sở dữ liệu | M0.3 | CMP-13 | FR-AIC-03, FR-PRJ-08 | TSK-005, TSK-004 | 1,5 | 3 bước, 8 tệp |
| [TSK-014](#tsk-014) | Lưu vết thao tác, nhật ký vận hành, che bí mật | Backend | M0.3 | CMP-14 | FR-AIC-10 | TSK-005, TSK-006 | 1 | 3 bước, 8 tệp |
| [TSK-015](#tsk-015) | Dự án và người dùng: mô hình dữ liệu và tệp `.sdlc/project` | Cơ sở dữ liệu | M0.3 | CMP-05 | FR-PRJ-01, FR-PRJ-06, FR-PRJ-08 | TSK-005, TSK-006, TSK-013 | 1,5 | 2 bước, 5 tệp |
| [TSK-016](#tsk-016) | Dự án và phân quyền: tạo dự án, cấu hình, gán vai trò, kiểm quyền | Backend | M0.3 | CMP-05 | FR-PRJ-01 đến 04, FR-PRJ-06 đến 09 | TSK-015, TSK-014 | 2,5 | 4 bước, 9 tệp |
| [TSK-017](#tsk-017) | Máy chủ web: khung Fastify từ openapi.yaml, phiên, `sdlc serve` | API | M0.3 | CMP-15 | FR-PRJ-08 | TSK-013, TSK-016 | 2,5 | 5 bước, 11 tệp |
| [TSK-018](#tsk-018) | Điểm cuối nhóm dự án, người dùng, lưu vết, tổng quan | API | M0.3 | CMP-05 | FR-PRJ-01 đến 07, FR-PRJ-09 | TSK-017, TSK-010 | 1,5 | 2 bước, 6 tệp |
| [TSK-019](#tsk-019) | Khung giao diện web: chủ đề từ bộ quy chuẩn, định tuyến, lớp gọi API, hai ngôn ngữ | Frontend | M0.3 | CMP-16 | FR-PRJ-08 | TSK-017 | 2 | 3 bước, 13 tệp |
| [TSK-020](#tsk-020) | SCR-01 Thiết lập lần đầu, SCR-02 Danh sách dự án | Frontend | M0.3 | CMP-16 | FR-PRJ-04, FR-PRJ-08 | TSK-019 | 1,5 | 2 bước, 4 tệp |
| [TSK-021](#tsk-021) | SCR-03 Tạo dự án, SCR-04 Tổng quan, SCR-05 Cấu hình, SCR-19 Người dùng và vai trò | Frontend | M0.3 | CMP-16 | FR-PRJ-01, FR-PRJ-05, FR-PRJ-06, FR-PRJ-09 | TSK-020, TSK-018 | 3 | 3 bước, 6 tệp |
| [TSK-022](#tsk-022) | Điểm cuối nhóm tài liệu và truy vết | API | M0.4 | CMP-01 | FR-DOC-01 đến 03, FR-DOC-05, FR-DOC-06, FR-TRC-01 đến 05 | TSK-017, TSK-008, TSK-010, TSK-011 | 2 | 3 bước, 7 tệp |
| [TSK-023](#tsk-023) | SCR-07 Xem tài liệu: mục lục, mục, mã, sơ đồ | Frontend | M0.4 | CMP-16 | FR-DOC-02 | TSK-021, TSK-022 | 2,5 | 3 bước, 7 tệp |
| [TSK-024](#tsk-024) | SCR-07 Sửa mục, cấp mã, bỏ mục, số vi phạm truy vết | Frontend | M0.4 | CMP-16 | FR-DOC-03, FR-DOC-05, FR-DOC-06, FR-TRC-05 | TSK-023 | 2,5 | 3 bước, 5 tệp |
| [TSK-025](#tsk-025) | Bộ nối Claude: cấu hình kết nối, kiểm tra kết nối, danh sách mô hình (API-01) | Tích hợp | M0.4 | CMP-07 | FR-AIC-01 đến 03, FR-AIC-10 | TSK-003, TSK-013, TSK-014 | 2,5 | 4 bước, 13 tệp |
| [TSK-026](#tsk-026) | Điểm cuối kết nối Claude | API | M0.4 | CMP-07 | FR-AIC-01 đến 03, FR-AIC-10 | TSK-017, TSK-025 | 0,5 | 1 bước, 2 tệp |
| [TSK-027](#tsk-027) | SCR-20 Kết nối Claude | Frontend | M0.4 | CMP-16 | FR-AIC-01 đến 03 | TSK-019, TSK-026 | 1,5 | 1 bước, 2 tệp |
| [TSK-028](#tsk-028) | Bộ đề đánh giá bản đầu: định dạng, dự án mẫu có lỗi cài sẵn | Cơ sở dữ liệu | M0.5 | CMP-12 | FR-EVL-01, FR-EVL-04 | TSK-010 | 1,5 | 2 bước, 7 tệp |
| [TSK-029](#tsk-029) | Lệnh `sdlc eval` phần lỗi truy vết (API-05) và điểm cuối `listEvalRuns` | Tích hợp | M0.5 | CMP-12 | FR-EVL-01, FR-EVL-04 | TSK-028, TSK-011, TSK-017 | 1,5 | 3 bước, 6 tệp |
| [TSK-030](#tsk-030) | Đưa bộ skill SRS vào repo và template BRD, SRS của gói miền mặc định | Khác | M0.5 | CMP-22 | FR-S2-14 | TSK-001 | 2 | 3 bước, 7 tệp |
| [TSK-031](#tsk-031) | Đo hiệu năng kiểm tra truy vết trên bộ dữ liệu 5.000 mã | Khác | M0.5 | CMP-03 | FR-TRC-01, FR-TRC-05 | TSK-010 | 1 | 2 bước, 3 tệp |
| [TSK-032](#tsk-032) | Kiểm thử giao diện của Pha 0 bằng Playwright và axe-core | Khác | M0.5 | CMP-16 | FR-AIC-02, FR-DOC-03, FR-PRJ-01, FR-TRC-04 | TSK-021, TSK-024, TSK-027 | 2 | 3 bước, 7 tệp |
| [TSK-033](#tsk-033) | Đóng Pha 0: đóng gói, cài trên máy chủ sản phẩm, chạy trên dự án SDLC-Studio | Khác | M0.5 | CMP-17 | FR-PRJ-01, FR-TRC-04 | TSK-032, TSK-029, TSK-031, TSK-030, TSK-012 | 1,5 | 3 bước, 4 tệp |

## 5. Chi tiết từng TSK

### TSK-001

**Khung repo nhiều gói, công cụ phát triển, tệp LICENSE**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.1. Khung repo và phép thử rủi ro; CMP-17 Giao diện dòng lệnh |
| FR | FR-TRC-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Căn cứ thiết kế | Phục vụ NFR-07, NFR-08, NFR-19 và quy tắc phụ thuộc ở mục 4.1 của DDD tổng quan. |
| Điều kiện hoàn thành | `npm ci && npm run build && npm test && npm run lint` đạt trên máy chủ sản phẩm; `npx sdlc --version` in số phiên bản. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-001` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tạo npm workspaces với các gói `packages/core`, `packages/cli`, `packages/server`, `packages/web`, `packages/stages/s1` đến `s8` (rỗng), thư mục `packs/default`, `evals`; khóa phiên bản theo bảng 7.1, 7.2 của TSD | `package.json`<br>`tsconfig.base.json`<br>`packages/core/package.json`<br>`packages/cli/package.json`<br>`packages/server/package.json`<br>`packages/web/package.json` | Không | `npm ci` chạy xong không lỗi; `npm ls --workspaces` liệt kê đủ các gói |
| 2 | Cấu hình TypeScript 5 chế độ strict, Vitest, Prettier, ESLint 9 kèm `eslint-plugin-boundaries` theo quy tắc: core không nhập từ stages, server, web, cli; gói giai đoạn không nhập lẫn nhau | `eslint.config.js`<br>`vitest.config.ts`<br>`.prettierrc.json`<br>`packages/core/kernel/index.ts` | Không | Một tệp thử cố ý nhập `packages/server` từ `packages/core` làm `npm run lint` báo lỗi; xóa tệp thử thì đạt |
| 3 | Thêm lệnh `sdlc --version` tối thiểu bằng commander và khai báo `bin` | `packages/cli/src/main.ts`<br>`packages/cli/src/main.test.ts` | Không | `npx sdlc --version` in đúng số phiên bản trong package.json; test đạt |
| 4 | Thêm tệp LICENSE (Apache-2.0, chờ Open item 16) và tập lệnh kiểm giấy phép của thư viện phụ thuộc theo danh sách cho phép của ADR-022, sinh danh mục thành phần | `LICENSE`<br>`tools/dev/check-licenses.mjs`<br>`THIRD-PARTY.md` | Không | `npm run licenses` đạt và sinh danh mục có tên, phiên bản, giấy phép của 100 % thư viện |

### TSK-002

**CI trên Windows, macOS, Ubuntu và quét bí mật**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.1. Khung repo và phép thử rủi ro; CMP-17 Giao diện dòng lệnh |
| FR | FR-AIC-03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-001 |
| Căn cứ thiết kế | Phục vụ NFR-13 (tiêu chí chấp nhận 7: quét bí mật cho 0 phát hiện), NFR-16, ADR-018. |
| Điều kiện hoàn thành | Một pull request thử chạy đủ 3 hệ điều hành và đạt; cố ý thêm một khóa giả thì bước quét bí mật không đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-002` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết quy trình GitHub Actions chạy build, lint, test, kiểm giấy phép trên ma trận windows-latest, macos-latest, ubuntu-latest với Node.js 24 | `.github/workflows/ci.yml` | Không | Lần chạy trên nhánh `tsk/TSK-002` xanh ở cả 3 hệ điều hành |
| 2 | Thêm bước Gitleaks quét toàn bộ repo và tệp cấu hình loại trừ dữ liệu mẫu của bộ đề | `.github/workflows/ci.yml`<br>`.gitleaks.toml` | Không | Commit thử có chuỗi dạng khóa API làm bước quét đỏ; gỡ commit thì xanh |

### TSK-003

**Phép thử 1: chạy Claude Code theo thuê bao từ tiến trình Node**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M0.1. Khung repo và phép thử rủi ro; CMP-07 Bộ nối Claude |
| FR | FR-AIC-01, FR-AIC-02 |
| Mục thiết kế phải hiện thực | Tích hợp: API-01 |
| Phụ thuộc | TSK-001 |
| Căn cứ thiết kế | Rủi ro 1, 2 ở mục 13 của TSD. Kết quả là báo cáo ở `tools/spikes/claude/REPORT.md`; nếu không đạt thì dừng và mở CR trên ADR-006, ADR-007. |
| Điều kiện hoàn thành | Báo cáo ghi rõ với từng cách kết nối: chạy được hay không, lệnh đã dùng, phiên bản Claude Code, thời gian một phiên tối thiểu, cách nhận biết chưa đăng nhập và hết hạn mức. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-003` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết tập lệnh chạy `claude -p --output-format stream-json --verbose` bằng execa trên Windows với môi trường không có `ANTHROPIC_API_KEY`, đưa chỉ dẫn qua đầu vào chuẩn, đọc từng dòng JSON | `tools/spikes/claude/run-session.mjs` | Không | Trên máy chủ sản phẩm đã đăng nhập thuê bao: tập lệnh in các sự kiện và kết thúc với mã 0 |
| 2 | Chạy lại với `--allowedTools`, `--permission-mode acceptEdits`, `--add-dir`, `--append-system-prompt-file` trong một thư mục tạm là repo git, yêu cầu ghi một tệp; ghi luồng JSON thật vào tệp dữ liệu phát lại | `tools/spikes/claude/run-session.mjs`<br>`packages/core/claude/__fixtures__/session-write-file.jsonl` | Không | Tệp được ghi đúng thư mục; tệp dữ liệu phát lại có dòng công cụ ghi tệp, dòng số token và dòng kết quả cuối |
| 3 | Thử ba tình huống lỗi: chưa đăng nhập, tên mô hình sai, dừng tiến trình giữa chừng; ghi lại mã thoát và dòng JSON nhận được | `packages/core/claude/__fixtures__/session-auth-failed.jsonl`<br>`packages/core/claude/__fixtures__/session-stopped.jsonl` | Không | Mỗi tình huống có một tệp dữ liệu và một dòng mô tả dấu hiệu nhận biết trong báo cáo |
| 4 | Chạy lại phiên tối thiểu bằng khóa API truyền qua biến môi trường của tiến trình con; viết báo cáo kết luận và so với bảng tham số ở mục 5.7 của DDD-00 | `tools/spikes/claude/REPORT.md` | Không | Báo cáo có bảng đối chiếu tham số dự kiến và tham số thực tế; chủ sản phẩm đọc và xác nhận kết luận |

### TSK-004

**Phép thử 2 và 3: git, cây làm việc phụ, kho bí mật trên Windows**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M0.1. Khung repo và phép thử rủi ro; CMP-02 Cổng git |
| FR | FR-AIC-03, FR-DOC-03 |
| Mục thiết kế phải hiện thực | Tích hợp: API-02 |
| Phụ thuộc | TSK-001 |
| Căn cứ thiết kế | Rủi ro 5 ở mục 13 của TSD; ADR-005, ADR-013, ADR-018. |
| Điều kiện hoàn thành | Báo cáo `tools/spikes/windows/REPORT.md` kết luận về: độ dài đường dẫn tối đa an toàn, cách đặt thư mục cây làm việc phụ, kho bí mật dùng được trên máy chủ sản phẩm. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-004` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết tập lệnh tạo repo tạm trong thư mục có dấu tiếng Việt và khoảng trắng, tạo 20 cây làm việc phụ dưới `%APPDATA%`, commit bằng tác giả tùy ý, gỡ cây làm việc phụ | `tools/spikes/windows/worktree.mjs` | Không | Chạy trên máy chủ sản phẩm (thư mục `C:\SDLC Studio`) không lỗi; không còn thư mục rác sau khi gỡ |
| 2 | Thử khóa ghi bằng tệp tạo với cờ độc quyền và ghi nguyên tử bằng đổi tên đè khi tệp đang mở ở trình soạn thảo | `tools/spikes/windows/lock-rename.mjs` | Không | Hai tiến trình cùng lấy khóa: đúng một tiến trình thắng; đổi tên đè không để lại tệp tạm |
| 3 | Thử `@napi-rs/keyring` ghi, đọc, xóa một mục trong Windows Credential Manager; viết báo cáo | `tools/spikes/windows/keyring.mjs`<br>`tools/spikes/windows/REPORT.md` | Không | Ba thao tác đạt; báo cáo ghi kết luận cho ba phép thử |

### TSK-005

**Kiểu dùng chung của lõi: Result, AppError, Clock, Ids, bảng thông báo lỗi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-01 Kho tài liệu |
| FR | FR-DOC-01 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-001 |
| Căn cứ thiết kế | Mục 4.2, 4.4 và 8 của DDD tổng quan. |
| Điều kiện hoàn thành | Mọi mã ERR của SRS-00 dùng ở Pha 0 và 8 mã SYS có thông báo ở hai ngôn ngữ; test so khóa hai tệp đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-005` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết `Result<T, AppError>`, hàm `ok`, `err`, kiểu `AppError` có `code`, `params`, `cause`; giao diện `Clock`, `Ids` kèm bản giả cho kiểm thử | `packages/core/kernel/result.ts`<br>`packages/core/kernel/clock.ts`<br>`packages/core/kernel/ids.ts`<br>`packages/core/kernel/kernel.test.ts` | Không | Unit test đạt; thời gian sinh ra ở dạng RFC 3339 giờ UTC làm tròn tới giây |
| 2 | Tạo bảng thông báo `messages.vi.yaml`, `messages.en.yaml` với khóa là mã lỗi, hàm `formatMessage(code, params, lang)`; tiếng Việt chép đúng cột 'Thông báo cho người dùng' của SRS-00 sau khi bỏ đuôi ', kèm …' | `packages/core/i18n/messages.vi.yaml`<br>`packages/core/i18n/messages.en.yaml`<br>`packages/core/i18n/messages.ts`<br>`packages/core/i18n/messages.test.ts` | Không | Test xác nhận hai tệp cùng tập khóa và mỗi mã ERR-PRJ, ERR-DOC, ERR-TRC, ERR-AIC của SRS-00 có thông báo trùng SRS |
| 3 | Viết bộ đọc, ghi YAML giữ thứ tự khóa và bộ kiểm lược đồ bằng Ajv dùng chung cho tệp trong `.sdlc` | `packages/core/kernel/yaml.ts`<br>`packages/core/kernel/schema.ts`<br>`packages/core/kernel/yaml.test.ts` | Không | Đọc rồi ghi lại một tệp mẫu cho kết quả giống từng byte |

### TSK-006

**Cổng git: kiểm repo, đọc tệp tại commit, commit có khóa ghi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-02 Cổng git |
| FR | FR-DOC-03, FR-PRJ-03 |
| Mục thiết kế phải hiện thực | Tích hợp: API-02 |
| Phụ thuộc | TSK-005, TSK-004 |
| Căn cứ thiết kế | Mục 4.5 của DDD tổng quan, mục 5.2 của DDD-00; NFR-12. |
| Điều kiện hoàn thành | Bộ test tích hợp với repo tạm đạt trên 3 hệ điều hành; một lời gọi `commit` tạo đúng 1 commit có các dòng cuối `Sdlc-Action`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-006` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết lớp chạy lệnh git bằng execa với danh sách tham số, thời gian chờ, kiểm phiên bản git từ 2.40; hàm `isRepo`, `canWrite`, `headCommit` | `packages/core/git/exec.ts`<br>`packages/core/git/repo.ts`<br>`packages/core/git/repo.test.ts` | Không | Test với thư mục không phải repo, repo chỉ đọc và repo hợp lệ trả đúng ba kết quả |
| 2 | Viết `readFileAt(commit, path)`, `listFiles(commit, dir)`, `log(path)`, `changedFiles(a, b)`, `blobHash(path)` | `packages/core/git/read.ts`<br>`packages/core/git/read.test.ts` | Không | Test đọc đúng nội dung tệp ở hai commit khác nhau của repo tạm |
| 3 | Viết `commit(repo, {files, deletes, message, trailers, author})` theo 6 bước của mục 4.5: khóa `.git/sdlc.lock`, kiểm thay đổi ngoài, ghi nguyên tử, `git add` đúng tệp, hoàn tác khi lỗi, nhả khóa | `packages/core/git/commit.ts`<br>`packages/core/git/lock.ts`<br>`packages/core/git/commit.test.ts` | Không | Test: một lời gọi cho đúng 1 commit; tệp có thay đổi ngoài chưa commit trả ERR-DOC-02; lỗi giữa chừng không để lại tệp dở; khóa quá 30 giây trả SYS-06 |

### TSK-007

**Kho tài liệu: đọc tệp nguồn thành mô hình tài liệu theo mục**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-01 Kho tài liệu |
| FR | FR-DOC-01, FR-DOC-02 |
| Mục thiết kế phải hiện thực | Thực thể: `Document`, `Section` |
| Phụ thuộc | TSK-005 |
| Căn cứ thiết kế | Mục 3 của DDD tổng quan (định dạng tệp nguồn, thuật toán đọc tệp ở 3.9); mục 5.1 của DDD-00. |
| Điều kiện hoàn thành | `parseDocument` đọc được 100 % tệp `.md` hiện có trong `docs/` của repo SDLC-Studio mà không trả ERR-TRC-01. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-007` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo kiểu `Document`, `Section` đúng bảng thuộc tính của DDD-00 mục 3.2 và sổ loại tài liệu, thư mục của từng giai đoạn | `packages/core/docstore/model.ts`<br>`packages/core/docstore/doc-types.ts` | Không | `tsc` đạt; test so tên thuộc tính của hai kiểu với lược đồ `Document`, `Section` trong openapi.yaml |
| 2 | Viết `parseDocument`: phần đầu YAML, cây mục theo tiêu đề, chỉ thị `<!-- sdlc:... -->`, bảng khai báo mã, khối mermaid, vị trí dòng của từng mục; dùng unified, remark-parse, remark-gfm | `packages/core/docstore/parse.ts`<br>`packages/core/docstore/directives.ts`<br>`packages/core/docstore/parse.test.ts` | Không | Test trên 6 tệp mẫu (đúng, thiếu phần đầu YAML, chỉ thị sai, bảng lệch cột, mục lồng 4 cấp, tệp rỗng) cho đúng cây mục hoặc ERR-TRC-01 kèm tên tệp |
| 3 | Viết `listDocuments(commit, stage)` và `loadDocument(docId, commit, language)` đọc qua cổng git, tính mã băm từng mục để chống ghi đè | `packages/core/docstore/store.ts`<br>`packages/core/docstore/store.test.ts` | Không | Test tích hợp với repo tạm: liệt kê đúng tài liệu theo thư mục giai đoạn; mã băm mục không đổi khi mục khác đổi |
| 4 | Chạy `parseDocument` trên toàn bộ `docs/` của repo SDLC-Studio trong một test dùng dữ liệu thật của repo | `packages/core/docstore/self-docs.test.ts` | Không | Test đạt, hoặc danh sách tệp không đọc được được ghi lại để TSK-012 xử lý bằng `sdlc migrate` |

### TSK-008

**Kho tài liệu: lưu mục, cấp mã, bỏ mục có mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-01 Kho tài liệu |
| FR | FR-DOC-03, FR-DOC-05, FR-DOC-06 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-007, TSK-006 |
| Căn cứ thiết kế | Mục 5.1 của DDD-00; `.sdlc/counters.yaml`. |
| Điều kiện hoàn thành | Ba hàm `saveSection`, `allocateCode`, `retireItem` đạt test tích hợp; mã đã bỏ không được cấp lại. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-008` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết `saveSection(actor, docId, sectionId, content, baseHash)`: thay nội dung đúng một mục trong tệp nguồn, kiểm `baseHash`, tạo đúng một commit ghi người sửa | `packages/core/docstore/save.ts`<br>`packages/core/docstore/save.test.ts` | Không | Test: lưu tạo đúng 1 commit có tác giả là người sửa; `baseHash` lệch trả ERR-DOC-02 và không commit |
| 2 | Viết `allocateCode(prefix)` đọc và tăng `.sdlc/counters.yaml` trong cùng khóa ghi, theo định dạng của từng loại mã trong sổ loại mã | `packages/core/docstore/codes.ts`<br>`packages/core/docstore/code-kinds.ts`<br>`packages/core/docstore/codes.test.ts` | BR-COR-05 | Test: hai lần cấp liên tiếp cho hai mã khác nhau, tăng dần; tiền tố không có trong sổ bị từ chối |
| 3 | Viết `retireItem(actor, code, reason)`: giữ mục, thêm ghi chú 'Không áp dụng' kèm lý do; thiếu lý do trả ERR-DOC-04 | `packages/core/docstore/retire.ts`<br>`packages/core/docstore/retire.test.ts` | BR-COR-05 | Test ghi mã BR-COR-05: sau khi bỏ, `allocateCode` không trả lại mã đó; mục vẫn còn trong tệp với ghi chú |

### TSK-009

**Chỉ mục truy vết: bảng mã, tham chiếu, liên kết và bộ đệm**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-01 |
| Mục thiết kế phải hiện thực | Thực thể: `CodeEntry`, `Link`, `Violation`, `CoverageRow`, `TraceReport` |
| Phụ thuộc | TSK-007, TSK-006 |
| Căn cứ thiết kế | Mục 5.3 của DDD-00, mục 4.7 của DDD tổng quan. CodeEntry thuộc điểm cuối của Pha 1 nhưng là nền của chỉ mục nên làm ở đây. |
| Điều kiện hoàn thành | Chỉ mục của repo SDLC-Studio liệt kê đủ các mã FR, BR, SCR, API, CHK, ERR, CMP, ADR đã khai báo, kèm tệp, mục, dòng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-009` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo kiểu `CodeEntry`, `Link`, `Violation`, `CoverageRow`, `TraceReport` đúng DDD-00 mục 3.2 | `packages/core/trace/model.ts` | Không | `tsc` đạt; test so tên thuộc tính với lược đồ trong openapi.yaml |
| 2 | Viết `buildIndex(commit)`: quét mọi tệp nguồn, thu mã được khai báo (bảng `declares`, chỉ thị), tham chiếu trong văn bản, liên kết giữa các tầng theo cột nguồn | `packages/core/trace/index-build.ts`<br>`packages/core/trace/index-build.test.ts` | Không | Test trên dự án mẫu nhỏ: số mã, số tham chiếu, số liên kết đúng con số đếm tay ghi trong test |
| 3 | Thêm bộ đệm kết quả phân tích từng tệp theo mã băm blob của git ở `<thư mục dữ liệu>/cache/<projectId>/`; xóa bộ đệm thì dựng lại được | `packages/core/trace/cache.ts`<br>`packages/core/trace/cache.test.ts` | Không | Test: lần chạy thứ hai chỉ phân tích lại tệp vừa đổi; kết quả có và không có bộ đệm giống nhau |

### TSK-010

**Kiểm tra truy vết: 4 loại vi phạm và tỷ lệ phủ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-02, FR-TRC-03, FR-TRC-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-009 |
| Căn cứ thiết kế | Mục 5.3 của DDD-00; NFR-11 (tính tất định). |
| Điều kiện hoàn thành | Trên dự án mẫu có cài sẵn 1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không tồn tại, hàm báo đúng 3 vi phạm kèm vị trí; hai lần chạy cho kết quả giống từng byte. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-010` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết `checkTrace(commit)` trả `TraceReport`: mã sai định dạng, mã trùng, tham chiếu tới mã không tồn tại, mã mồ côi; mỗi vi phạm có loại, mã, tài liệu, mục, dòng; sắp theo thứ tự cố định | `packages/core/trace/check.ts`<br>`packages/core/trace/check.test.ts` | Không | Test trên dự án mẫu cài 3 lỗi báo đúng 3 vi phạm với đúng tệp và dòng; dự án sạch báo 0 |
| 2 | Viết `coverage(upper, lower)` theo BR-COR-21 kèm phép cắt 1 chữ số thập phân; mỗi ví dụ số của SRS-00 là một test | `packages/core/trace/coverage.ts`<br>`packages/core/trace/coverage.test.ts` | BR-COR-21 | Test ghi mã BR-COR-21 cho đúng 95,1 % và 99,9 % như ví dụ của SRS-00 |
| 3 | Viết `violationCounts(report)` theo loại để hiển thị sau mỗi lần lưu; thêm test tính tất định chạy hai lần trên cùng commit | `packages/core/trace/summary.ts`<br>`packages/core/trace/determinism.test.ts` | Không | Hai lần chạy cho hai chuỗi JSON giống từng byte |

### TSK-011

**Lệnh `sdlc check` (API-03)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-17 Giao diện dòng lệnh |
| FR | FR-TRC-04 |
| Mục thiết kế phải hiện thực | Tích hợp: API-03 |
| Phụ thuộc | TSK-010 |
| Căn cứ thiết kế | Mục 5.17 của DDD-00; hợp đồng API-03 trong integrations.yaml; NFR-04, NFR-19. |
| Điều kiện hoàn thành | `sdlc check <repo>` chạy khi không có máy chủ web và không có `config.yaml`; mã thoát 0 khi không có vi phạm, 1 khi có. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-011` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết lệnh `sdlc check [repo] [--format table|json] [--commit c]` gọi `checkTrace`; mã thoát theo integrations.yaml | `packages/cli/src/commands/check.ts`<br>`packages/cli/src/commands/check.test.ts` | Không | Test chạy tệp lệnh trên dự án mẫu cài 3 lỗi: mã thoát 1, đầu ra có 3 dòng vi phạm; dự án sạch: mã thoát 0 |
| 2 | Viết bộ in bảng cho dòng lệnh và đầu ra JSON có khóa sắp theo thứ tự cố định | `packages/cli/src/output.ts`<br>`packages/cli/src/output.test.ts` | Không | Đầu ra JSON của hai lần chạy giống từng byte |
| 3 | Thêm bước CI chạy `sdlc check` trên dự án mẫu ở hai tình huống đạt và không đạt (cách kiểm chứng của NFR-04) | `.github/workflows/ci.yml` | Không | CI xanh; nhật ký của bước có mã thoát 0 và 1 đúng tình huống |

### TSK-012

**Lệnh `sdlc migrate` và đưa repo SDLC-Studio về định dạng tệp nguồn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.2. Lõi tài liệu và truy vết qua dòng lệnh; CMP-01 Kho tài liệu |
| FR | FR-DOC-01 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-007, TSK-011 |
| Căn cứ thiết kế | TR-01, TR-02 của SRS tổng quan mục 10; mục 2.2 và 3.9 của DDD tổng quan. Việc đổi tên tệp trong `docs/` của repo SDLC-Studio làm trong một commit riêng do chủ sản phẩm chạy, có CR nếu `sdlc check` phát hiện lỗi nội dung. |
| Điều kiện hoàn thành | `sdlc check` chạy được trên repo SDLC-Studio sau khi chuyển đổi; danh sách vi phạm (nếu có) được chủ sản phẩm xem và quyết định sửa bằng CR. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-012` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết lệnh `sdlc migrate [repo]`: thêm hậu tố ngôn ngữ `.vi.md`, thêm phần đầu YAML và chỉ thị khai báo mã, không đổi nội dung; chạy thử ở chế độ chỉ in kế hoạch (`--dry-run`) | `packages/cli/src/commands/migrate.ts`<br>`packages/core/docstore/migrate.ts`<br>`packages/core/docstore/migrate.test.ts` | Không | Test: sau chuyển đổi, nội dung từng mục giống trước từng ký tự; chạy lần hai không đổi gì |
| 2 | Chạy `sdlc migrate --dry-run` rồi chạy thật trên một bản sao của repo SDLC-Studio, sau đó chạy `sdlc check`; ghi kết quả vào báo cáo | `tools/dev/self-migrate-report.md` | Không | Báo cáo có số tệp đã đổi, số mã lập chỉ mục được, danh sách vi phạm theo loại |

### TSK-013

**Cấu hình bản cài đặt, kho bí mật, `sdlc doctor`**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M0.3. Máy chủ web và dự án; CMP-13 Kho bí mật và cấu hình bản cài đặt |
| FR | FR-AIC-03, FR-PRJ-08 |
| Mục thiết kế phải hiện thực | Thực thể: `InstallConfig`, `ProjectRef`, `DoctorCheck` |
| Phụ thuộc | TSK-005, TSK-004 |
| Căn cứ thiết kế | Mục 2.3 của DDD tổng quan; mục 5.13 của DDD-00; ADR-013. |
| Điều kiện hoàn thành | `sdlc doctor` in bảng kiểm Node.js, git, Claude Code, quyền ghi thư mục dữ liệu, kho bí mật trên máy chủ sản phẩm. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-013` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo `InstallConfig`, `ProjectRef`; viết hàm đọc, ghi `config.yaml` có khóa tệp; xác định thư mục dữ liệu theo hệ điều hành và biến `SDLC_HOME` | `packages/core/install/config.ts`<br>`packages/core/install/paths.ts`<br>`packages/core/install/config.test.ts` | Không | Test với `SDLC_HOME` trỏ tới thư mục tạm: tạo, đọc lại đúng; hai tiến trình ghi đồng thời không làm hỏng tệp |
| 2 | Viết giao diện `SecretStore` (`get`, `set`, `delete`) với bản thực hiện bằng `@napi-rs/keyring` và bản trong bộ nhớ cho kiểm thử | `packages/core/install/secret-store.ts`<br>`packages/core/install/secret-store.test.ts` | Không | Test bằng bản trong bộ nhớ đạt; kho bí mật không dùng được trả SYS-07, không rơi về lưu tệp |
| 3 | Viết `runDoctor()` và lệnh `sdlc doctor` kiểm phiên bản và quyền theo mục 5.13 | `packages/core/install/doctor.ts`<br>`packages/cli/src/commands/doctor.ts`<br>`packages/core/install/doctor.test.ts` | Không | Trên máy chủ sản phẩm: mọi dòng bắt buộc đạt; test với git giả phiên bản 2.30 báo không đạt |

### TSK-014

**Lưu vết thao tác, nhật ký vận hành, che bí mật**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M0.3. Máy chủ web và dự án; CMP-14 Lưu vết và nhật ký |
| FR | FR-AIC-10 |
| Mục thiết kế phải hiện thực | Thực thể: `AuditRecord`, `ModelCallLog` |
| Phụ thuộc | TSK-005, TSK-006 |
| Căn cứ thiết kế | Mục 9 của DDD tổng quan; mục 5.14 của DDD-00; NFR-13, NFR-15. |
| Điều kiện hoàn thành | Mỗi thao tác ghi của Pha 0 thêm một dòng vào `.sdlc/audit/<năm>-<tháng>.jsonl` trong chính commit của thao tác; không dòng nhật ký nào chứa giá trị bí mật. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-014` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo `AuditRecord`, `ModelCallLog`; viết `audit(actor, action, target, result, extra)` trả dòng JSONL để hàm `commit` ghi kèm | `packages/core/audit/audit.ts`<br>`packages/core/audit/audit.test.ts` | Không | Test: commit của một thao tác chứa cả tệp thay đổi và dòng lưu vết |
| 2 | Viết bộ che bí mật theo tên khóa và theo mẫu khóa API của Anthropic; cấu hình pino ghi `logs/app.log` xoay vòng | `packages/core/audit/redact.ts`<br>`packages/core/audit/logger.ts`<br>`packages/core/audit/redact.test.ts` | Không | Test: đối tượng có `apiKey`, `authorization`, và chuỗi dạng khóa API đều thành `***` |
| 3 | Viết `logModelCall` ghi `logs/model-calls.jsonl` và `listAudit(from, to, action)` | `packages/core/audit/model-calls.ts`<br>`packages/core/audit/query.ts`<br>`packages/core/audit/query.test.ts` | Không | Test lọc theo khoảng thời gian trả đúng số dòng |

### TSK-015

**Dự án và người dùng: mô hình dữ liệu và tệp `.sdlc/project`**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M0.3. Máy chủ web và dự án; CMP-05 Dự án và phân quyền |
| FR | FR-PRJ-01, FR-PRJ-06, FR-PRJ-08 |
| Mục thiết kế phải hiện thực | Thực thể: `Project`, `GateConfig`, `ProjectParams`, `User`, `RoleAssignment`, `Viewport`, `ProjectSummary` |
| Phụ thuộc | TSK-005, TSK-006, TSK-013 |
| Căn cứ thiết kế | Mục 3.2 và 5.5 của DDD-00. |
| Điều kiện hoàn thành | Đọc, ghi `project.yaml` và `users.yaml` qua lược đồ; tệp sai lược đồ bị từ chối kèm tên trường. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-015` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo kiểu và lược đồ JSON của `Project`, `GateConfig`, `ProjectParams`, `Viewport`, `User`, `RoleAssignment`, `ProjectSummary` đúng DDD-00 | `packages/core/project/model.ts`<br>`packages/core/project/schema.ts`<br>`packages/core/project/schema.test.ts` | Không | Test: tệp mẫu hợp lệ qua lược đồ; thiếu `code` hoặc `schemaVersion` bị từ chối |
| 2 | Viết kho đọc, ghi `.sdlc/project/project.yaml`, `users.yaml`; `schemaVersion` mới hơn bản cài đặt trả SYS-08 cho thao tác ghi | `packages/core/project/store.ts`<br>`packages/core/project/store.test.ts` | Không | Test tích hợp với repo tạm: ghi tạo 1 commit; đọc lại đúng; `schemaVersion` 99 trả SYS-08 |

### TSK-016

**Dự án và phân quyền: tạo dự án, cấu hình, gán vai trò, kiểm quyền**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M0.3. Máy chủ web và dự án; CMP-05 Dự án và phân quyền |
| FR | FR-PRJ-01 đến 04, FR-PRJ-06 đến 09 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-015, TSK-014 |
| Căn cứ thiết kế | Mục 5.5 của DDD-00; sơ đồ tuần tự UC-1.1 đến UC-1.4. |
| Điều kiện hoàn thành | Tiêu chí chấp nhận 1 của SRS-00 đạt ở mức hàm: tạo dự án trên repo trống sinh đúng cây thư mục mục 6.2 trong 1 commit. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-016` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết `authorize(actor, action, resource)` theo bảng quyền ở mục 5.5 của DDD-00; từ chối trả ERR-PRJ-05 và ghi lưu vết | `packages/core/project/authorize.ts`<br>`packages/core/project/authorize.test.ts` | Không | Test bảng: mỗi ô của ma trận quyền có một ca; người chỉ xem gọi thao tác ghi nhận ERR-PRJ-05 |
| 2 | Viết `createProject`: kiểm mã (ERR-PRJ-01), đường dẫn repo (ERR-PRJ-02), repo chưa thuộc dự án khác (ERR-PRJ-03, so không phân biệt hoa thường trên Windows), quyền ghi (ERR-PRJ-04); tạo cây thư mục `docs/`, `.sdlc/` và commit; đăng ký vào `config.yaml` | `packages/core/project/create.ts`<br>`packages/core/project/create.test.ts` | BR-COR-09 | Test ghi mã BR-COR-09: tạo dự án thứ hai trên cùng repo trả ERR-PRJ-03; repo trống sau khi tạo có đủ thư mục và đúng 1 commit |
| 3 | Viết `completeSetup` tạo người dùng cục bộ giữ cả bốn quyền; `listProjects`, `getProject`, `updateProject` (mã và đường dẫn không sửa được), `saveGateConfig` | `packages/core/project/setup.ts`<br>`packages/core/project/update.ts`<br>`packages/core/project/update.test.ts` | Không | Test: sửa tên tạo 1 commit và 1 dòng lưu vết có giá trị cũ, mới; cố sửa mã bị từ chối |
| 4 | Viết `listUsers`, `addUser`, `assignRoles` ghi `users.yaml` | `packages/core/project/users.ts`<br>`packages/core/project/users.test.ts` | Không | Test: gán vai trò ký cho người dùng cục bộ rồi đọc lại đúng |

### TSK-017

**Máy chủ web: khung Fastify từ openapi.yaml, phiên, `sdlc serve`**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M0.3. Máy chủ web và dự án; CMP-15 Máy chủ web |
| FR | FR-PRJ-08 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getSession`, `exchangeToken`, `completeSetup`, `runDoctor` |
| Phụ thuộc | TSK-013, TSK-016 |
| Căn cứ thiết kế | Mục 7 của DDD tổng quan; mục 5.15 của DDD-00; ADR-009, ADR-020; NFR-14. |
| Điều kiện hoàn thành | `sdlc serve` in địa chỉ có mã khởi động, trình duyệt đổi mã lấy phiên; yêu cầu từ máy khác hoặc sai `Host`, `Origin` bị từ chối. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-017` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Dựng Fastify nạp `docs/DDD/api/openapi.yaml` bằng `fastify-openapi-glue`, kiểm lược đồ đầu vào (SYS-02), ánh xạ `Result` lỗi sang mã HTTP và thông báo theo ngôn ngữ giao diện | `packages/server/src/app.ts`<br>`packages/server/src/errors.ts`<br>`packages/server/src/app.test.ts` | Không | Test: yêu cầu sai lược đồ nhận 400 SYS-02 kèm danh sách trường; lỗi không lường trước nhận 500 SYS-01 và không lộ `cause` |
| 2 | Viết phiên cục bộ: mã khởi động 32 byte dùng một lần hết hạn sau 5 phút, cookie `sdlc_session` HttpOnly SameSite=Strict, kiểm `Host` và `Origin` (SYS-05), chỉ nghe 127.0.0.1 | `packages/server/src/session.ts`<br>`packages/server/src/security.ts`<br>`packages/server/src/session.test.ts` | Không | Test: mã dùng lần hai bị từ chối; thiếu cookie nhận 401 SYS-04; `Host` lạ nhận 403 SYS-05 |
| 3 | Nối bốn điểm cuối `getSession`, `exchangeToken`, `completeSetup`, `runDoctor` tới hàm của lõi | `packages/server/src/routes/session.ts`<br>`packages/server/src/routes/session.test.ts` | Không | Test hợp đồng: phản hồi của bốn điểm cuối khớp lược đồ trong openapi.yaml |
| 4 | Viết lệnh `sdlc serve [--port n] [--no-open]`: thử cổng 4680 đến 4689, ghi `serve.lock`, mở trình duyệt; phục vụ tệp tĩnh của giao diện kèm tiêu đề CSP | `packages/cli/src/commands/serve.ts`<br>`packages/server/src/static.ts` | Không | Trên máy chủ sản phẩm: `sdlc serve` mở trình duyệt vào trang thiết lập; `curl` từ địa chỉ mạng nội bộ không kết nối được |
| 5 | Viết test hợp đồng dùng chung: mọi `operationId` đã đăng ký có trong openapi.yaml; danh sách điểm cuối chưa làm được ghi rõ theo pha | `packages/server/src/contract.test.ts` | Không | Test đạt và in số điểm cuối đã làm trên tổng 175 |

### TSK-018

**Điểm cuối nhóm dự án, người dùng, lưu vết, tổng quan**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M0.3. Máy chủ web và dự án; CMP-05 Dự án và phân quyền |
| FR | FR-PRJ-01 đến 07, FR-PRJ-09 |
| Mục thiết kế phải hiện thực | Thực thể: `ProjectOverview`; Điểm cuối: `listProjects`, `createProject`, `getProject`, `updateProject`, `saveGateConfig`, `listUsers`, `addUser`, `assignRoles`, `listAudit`, `getProjectOverview` |
| Phụ thuộc | TSK-017, TSK-010 |
| Căn cứ thiết kế | Bảng điểm cuối mục 6 của DDD-00. `getProjectOverview` (CMP-11) ở Pha 0 trả 8 giai đoạn với cổng Chưa mở, tỷ lệ truy vết từ `coverage`, số CR bằng 0. |
| Điều kiện hoàn thành | 10 điểm cuối qua test hợp đồng; tạo dự án qua HTTP cho cùng kết quả với gọi hàm lõi. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-018` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Nối 9 điểm cuối của nhóm dự án, người dùng, lưu vết tới hàm của lõi; nạp `Actor` từ `users.yaml` | `packages/server/src/routes/projects.ts`<br>`packages/server/src/actor.ts`<br>`packages/server/src/routes/projects.test.ts` | Không | Test hợp đồng cho 9 điểm cuối; tạo dự án trùng mã nhận 422 ERR-PRJ-01 |
| 2 | Viết `getProjectOverview` ở `packages/core/report`: 8 giai đoạn, trạng thái cổng, tỷ lệ truy vết theo tầng, số CR theo trạng thái | `packages/core/report/overview.ts`<br>`packages/core/report/overview.test.ts`<br>`packages/server/src/routes/overview.ts` | Không | Test: dự án mẫu trả đủ 8 giai đoạn; tỷ lệ truy vết khớp `coverage` của CMP-03 |

### TSK-019

**Khung giao diện web: chủ đề từ bộ quy chuẩn, định tuyến, lớp gọi API, hai ngôn ngữ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M0.3. Máy chủ web và dự án; CMP-16 Giao diện web |
| FR | FR-PRJ-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-017 |
| Căn cứ thiết kế | Mục 5.16 của DDD-00; `docs/UIUX/tokens.json`, `docs/UIUX/strings.json`; ADR-010. |
| Điều kiện hoàn thành | Trang khung chạy với máy chủ thật, đổi được ngôn ngữ, lỗi tải dữ liệu hiện ERR-PRJ-06 kèm nút 'Thử lại'. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-019` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khởi tạo Vite, React 19, Mantine 8 với chủ đề sinh từ `docs/UIUX/tokens.json`; React Router theo bảng đường dẫn của mục 5.16; TanStack Query | `packages/web/vite.config.ts`<br>`packages/web/src/main.tsx`<br>`packages/web/src/theme.ts`<br>`packages/web/src/routes.tsx`<br>`tools/dev/tokens-to-theme.mjs` | Không | `npm run build -w packages/web` ra tệp tĩnh; trang trống hiển thị đúng màu và phông của bộ quy chuẩn |
| 2 | Sinh kiểu và hàm gọi API từ openapi.yaml bằng `openapi-typescript`; viết lớp gọi có xử lý 401, lỗi tải dữ liệu thành ERR-PRJ-06 kèm nút 'Thử lại' | `packages/web/src/api/schema.d.ts`<br>`packages/web/src/api/client.ts`<br>`packages/web/src/api/client.test.ts` | Không | Test: phản hồi 503 và quá 30 giây đều cho trạng thái lỗi với ERR-PRJ-06 |
| 3 | Dựng i18next với `locales/vi.json`, `locales/en.json` lấy chuỗi từ `docs/UIUX/strings.json`; thành phần khung trang và bốn trạng thái dữ liệu (đang tải, rỗng, lỗi, có dữ liệu) | `packages/web/src/i18n.ts`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json`<br>`packages/web/src/components/AppShell.tsx`<br>`packages/web/src/components/DataState.tsx` | Không | Test: hai tệp ngôn ngữ cùng tập khóa; đổi ngôn ngữ đổi toàn bộ chuỗi của khung trang |

### TSK-020

**SCR-01 Thiết lập lần đầu, SCR-02 Danh sách dự án**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M0.3. Máy chủ web và dự án; CMP-16 Giao diện web |
| FR | FR-PRJ-04, FR-PRJ-08 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-01, SCR-02 |
| Phụ thuộc | TSK-019 |
| Căn cứ thiết kế | Prototype SCR-01, SCR-02 ở `docs/UIUX/prototype`; bảng trường mục 7.2 của SRS-00. |
| Điều kiện hoàn thành | Hai màn hình khớp prototype ở 1440 × 900 và 390 × 844, đủ bốn trạng thái dữ liệu, 0 vi phạm axe mức nghiêm trọng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-020` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Làm SCR-01: biểu mẫu tên hiển thị, thư điện tử, ngôn ngữ giao diện, bảng kết quả `runDoctor`; đặt `data-scr` ở phần tử gốc | `packages/web/src/screens/Setup.tsx`<br>`packages/web/src/screens/Setup.test.tsx` | Không | Chạy với máy chủ thật: thiết lập xong chuyển sang danh sách dự án; mở lại `/setup` khi đã thiết lập thì chuyển hướng |
| 2 | Làm SCR-02: bảng dự án (mã, tên, giai đoạn đang làm, trạng thái cổng), trạng thái rỗng kèm nút tạo dự án | `packages/web/src/screens/ProjectList.tsx`<br>`packages/web/src/screens/ProjectList.test.tsx` | Không | Test bốn trạng thái dữ liệu; so ảnh chụp với prototype SCR-01, SCR-02 ở hai khung nhìn |

### TSK-021

**SCR-03 Tạo dự án, SCR-04 Tổng quan, SCR-05 Cấu hình, SCR-19 Người dùng và vai trò**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M0.3. Máy chủ web và dự án; CMP-16 Giao diện web |
| FR | FR-PRJ-01, FR-PRJ-05, FR-PRJ-06, FR-PRJ-09 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-03, SCR-04, SCR-05, SCR-19 |
| Phụ thuộc | TSK-020, TSK-018 |
| Căn cứ thiết kế | Bảng trường mục 7.2 của SRS-00; prototype SCR-03, 04, 05, 19. |
| Điều kiện hoàn thành | Tạo dự án mẫu trên web trong tối đa 5 bước nhập liệu (tiêu chí chấp nhận 1); thông báo lỗi ERR-PRJ-01 đến 04 hiện đúng trường. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-021` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Làm SCR-03 theo bảng trường: mã, tên, mô tả, đường dẫn repo, gói miền, ngôn ngữ gốc, mức rủi ro; kiểm tại chỗ và hiện lỗi máy chủ theo trường | `packages/web/src/screens/ProjectCreate.tsx`<br>`packages/web/src/screens/ProjectCreate.test.tsx` | Không | Test: mã sai định dạng không gửi được; ERR-PRJ-02 hiện dưới ô đường dẫn |
| 2 | Làm SCR-04: 8 ô giai đoạn kèm trạng thái cổng, tỷ lệ truy vết, số CR đang mở; lối vào danh sách tài liệu | `packages/web/src/screens/ProjectOverview.tsx` | Không | Trên dự án SDLC-Studio: 8 ô hiển thị, tỷ lệ truy vết trùng `sdlc check --format json` |
| 3 | Làm SCR-05 (tên, mô tả, mức rủi ro, vai trò ký của từng cổng, tham số, bảng lưu vết) và SCR-19 (bảng người dùng, quyền hệ thống, vai trò ký) | `packages/web/src/screens/ProjectSettings.tsx`<br>`packages/web/src/screens/UsersRoles.tsx`<br>`packages/web/src/screens/ProjectSettings.test.tsx` | Không | Sửa tên dự án rồi tải lại trang thấy tên mới và một dòng lưu vết; mã dự án và đường dẫn ở dạng chỉ đọc |

### TSK-022

**Điểm cuối nhóm tài liệu và truy vết**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M0.4. Tài liệu trên web và kết nối Claude; CMP-01 Kho tài liệu |
| FR | FR-DOC-01 đến 03, FR-DOC-05, FR-DOC-06, FR-TRC-01 đến 05 |
| Mục thiết kế phải hiện thực | Thực thể: `DocumentView`; Điểm cuối: `listDocuments`, `getDocument`, `saveSection`, `allocateCode`, `retireItem`, `checkTrace`, `getTraceReport` |
| Phụ thuộc | TSK-017, TSK-008, TSK-010, TSK-011 |
| Căn cứ thiết kế | Bảng điểm cuối mục 6 của DDD-00; sơ đồ tuần tự UC-2.1, UC-2.2, UC-2.4, UC-3.1. `saveSection` chạy kiểm tra truy vết sau khi lưu (FR-TRC-05). |
| Điều kiện hoàn thành | Phản hồi của `checkTrace` giống từng byte với `sdlc check --format json` trên cùng commit (tiêu chí chấp nhận 2). Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-022` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Nối `listDocuments`, `getDocument` (trả `DocumentView`: mục lục, mục, mã, sơ đồ, mã băm mục) tới kho tài liệu | `packages/server/src/routes/documents.ts`<br>`packages/core/docstore/view.ts`<br>`packages/server/src/routes/documents.test.ts` | Không | Test hợp đồng; mở SRS-00 của repo SDLC-Studio trả đủ số mục đếm được trong tệp |
| 2 | Nối `saveSection`, `allocateCode`, `retireItem`; sau `saveSection` gọi `checkTrace` và trả số vi phạm theo loại cùng mã commit | `packages/server/src/routes/documents-write.ts`<br>`packages/server/src/routes/documents-write.test.ts` | Không | Test: lưu một mục có tham chiếu tới mã không tồn tại trả về 1 vi phạm loại đó; 409 ERR-DOC-02 khi `baseHash` lệch |
| 3 | Nối `checkTrace`; viết test so từng byte với đầu ra của `sdlc check --format json` | `packages/server/src/routes/trace.ts`<br>`packages/server/src/routes/trace-parity.test.ts` | Không | Test so byte đạt trên dự án mẫu cài 3 lỗi |

### TSK-023

**SCR-07 Xem tài liệu: mục lục, mục, mã, sơ đồ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M0.4. Tài liệu trên web và kết nối Claude; CMP-16 Giao diện web |
| FR | FR-DOC-02 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-07 |
| Phụ thuộc | TSK-021, TSK-022 |
| Căn cứ thiết kế | Prototype SCR-07; mục 5.16 của DDD-00 (mermaid với `securityLevel: 'strict'`); NFR-09. |
| Điều kiện hoàn thành | Mở SRS-00 (khoảng 300 mục) trên web trong tối đa 2 giây ở máy chủ sản phẩm; bảng, sơ đồ, mã định danh hiển thị đúng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-023` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Làm danh sách tài liệu theo giai đoạn mở từ SCR-04 và khung SCR-07: mục lục bên trái, nội dung theo mục, mã định danh của từng mục | `packages/web/src/screens/DocumentList.tsx`<br>`packages/web/src/screens/DocumentView.tsx`<br>`packages/web/src/components/Toc.tsx` | Không | Bấm một mục trong mục lục cuộn tới đúng mục; địa chỉ trang có mỏ neo của mục |
| 2 | Hiển thị Markdown bằng cùng bộ unified, remark với lõi: bảng, khối mã, sơ đồ mermaid vẽ phía trình duyệt | `packages/web/src/components/Markdown.tsx`<br>`packages/web/src/components/Mermaid.tsx`<br>`packages/web/src/components/Markdown.test.tsx` | Không | Test: khối mermaid có thẻ script không chạy mã; bảng 6 cột hiển thị đủ cột ở 390 × 844 bằng cuộn ngang |
| 3 | Đo thời gian mở SRS-00 và DDD-00 trên máy chủ sản phẩm, ghi vào báo cáo hiệu năng của Pha 0 | `tools/dev/perf-report-p0.md` | Không | P95 của 20 lần mở mỗi tài liệu tối đa 2 giây, hoặc ghi rõ con số và việc cần tối ưu |

### TSK-024

**SCR-07 Sửa mục, cấp mã, bỏ mục, số vi phạm truy vết**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M0.4. Tài liệu trên web và kết nối Claude; CMP-16 Giao diện web |
| FR | FR-DOC-03, FR-DOC-05, FR-DOC-06, FR-TRC-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-023 |
| Căn cứ thiết kế | Prototype SCR-07 các trạng thái sửa và lỗi; sơ đồ tuần tự UC-2.2, UC-2.4. |
| Điều kiện hoàn thành | Sửa một mục trên web tạo đúng 1 commit; số vi phạm theo loại cập nhật sau mỗi lần lưu; xung đột hiện ERR-DOC-02 và giữ nội dung đang gõ. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-024` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm chế độ sửa một mục: ô văn bản Markdown kèm xem trước, nút Lưu gửi `baseHash`; xử lý 409 ERR-DOC-02 không mất nội dung đang gõ | `packages/web/src/screens/SectionEditor.tsx`<br>`packages/web/src/screens/SectionEditor.test.tsx` | Không | Test: nhận 409 thì ô văn bản giữ nguyên nội dung và hiện thông báo ERR-DOC-02 |
| 2 | Thêm nút cấp mã (chèn mã kế tiếp vào vị trí con trỏ) và thao tác bỏ mục có mã kèm ô lý do bắt buộc (ERR-DOC-04) | `packages/web/src/screens/SectionEditor.tsx`<br>`packages/web/src/components/RetireDialog.tsx` | Không | Bỏ một mục không nhập lý do: nút xác nhận bị khóa; nhập lý do: mục hiện ghi chú 'Không áp dụng' |
| 3 | Hiện số vi phạm truy vết theo 4 loại ở đầu SCR-07 sau mỗi lần lưu, bấm vào mở danh sách vi phạm kèm liên kết tới mục và dòng | `packages/web/src/components/TraceBadge.tsx`<br>`packages/web/src/components/ViolationList.tsx` | Không | Thêm một tham chiếu tới mã không tồn tại rồi lưu: số của loại đó tăng 1; bấm vào tới đúng mục |

### TSK-025

**Bộ nối Claude: cấu hình kết nối, kiểm tra kết nối, danh sách mô hình (API-01)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M0.4. Tài liệu trên web và kết nối Claude; CMP-07 Bộ nối Claude |
| FR | FR-AIC-01 đến 03, FR-AIC-10 |
| Mục thiết kế phải hiện thực | Thực thể: `ClaudeConnection`, `ModelPrice`, `ConnectionTestResult`; Tích hợp: API-01 |
| Phụ thuộc | TSK-003, TSK-013, TSK-014 |
| Căn cứ thiết kế | Mục 5.7 của DDD-00; hợp đồng API-01 trong integrations.yaml; ADR-006. Pha 0 làm `testConnection` và `runSession` ở mức đủ cho kiểm tra kết nối; điều phối tác tử thuộc Pha 1. |
| Điều kiện hoàn thành | Tiêu chí chấp nhận 7 của SRS-00: kiểm tra kết nối đạt bằng thuê bao và bằng khóa API trên máy chủ sản phẩm; khóa API chỉ nằm ở kho bí mật. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-025` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo `ClaudeConnection`, `ModelPrice`, `ConnectionTestResult`; viết `saveConnection` (khóa API vào `SecretStore`, `config.yaml` chỉ giữ 4 ký tự cuối; thuê bao chỉ lưu `mode`) và `getConnection` | `packages/core/claude/model.ts`<br>`packages/core/claude/connection.ts`<br>`packages/core/claude/connection.test.ts` | Không | Test: sau khi lưu, `config.yaml` không chứa khóa; `getConnection` chỉ trả `last4` |
| 2 | Viết `cli-flags.ts` (bảng tham số theo phiên bản Claude Code, lấy từ báo cáo TSK-003) và `runSession` chạy `claude` bằng execa với biến môi trường theo danh sách cho phép, chuẩn hóa từng dòng JSON thành `StepEvent` | `packages/core/claude/cli-flags.ts`<br>`packages/core/claude/session.ts`<br>`packages/core/claude/normalize.ts`<br>`packages/core/claude/normalize.test.ts` | Không | Test phát lại 3 tệp dữ liệu của TSK-003 cho đúng chuỗi sự kiện `step`, `file_written`, `usage`, `ended` |
| 3 | Viết kiểm danh sách mô hình trước khi tạo tiến trình (ERR-AIC-04), ghi `ModelCallLog` cho mỗi lần tạo tiến trình, ánh xạ lỗi sang ERR-AIC-01, 02, 03, 05 và gọi lại 3 lần cách 5, 15, 45 giây | `packages/core/claude/guard.ts`<br>`packages/core/claude/errors.ts`<br>`packages/core/claude/guard.test.ts` | Không | Test: mô hình ngoài danh sách không tạo tiến trình nào; mỗi lần tạo tiến trình có đúng 1 dòng nhật ký; test tĩnh xác nhận chỉ một nơi gọi `claude` |
| 4 | Viết `testConnection`: một phiên một lượt, không công cụ, thời gian chờ 30 giây, ghi `ConnectionTestResult`; kèm bản giả phát lại để kiểm thử | `packages/core/claude/test-connection.ts`<br>`packages/core/claude/fake.ts`<br>`packages/core/claude/test-connection.test.ts` | Không | Test bằng bản giả cho đủ 5 giá trị `outcome`; chạy thật trên máy chủ sản phẩm cho `ok` ở cả hai cách kết nối |

### TSK-026

**Điểm cuối kết nối Claude**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M0.4. Tài liệu trên web và kết nối Claude; CMP-07 Bộ nối Claude |
| FR | FR-AIC-01 đến 03, FR-AIC-10 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getConnection`, `saveConnection`, `testConnection` |
| Phụ thuộc | TSK-017, TSK-025 |
| Căn cứ thiết kế | Bảng điểm cuối mục 6 của DDD-00; sơ đồ tuần tự UC-7.1. |
| Điều kiện hoàn thành | Ba điểm cuối qua test hợp đồng; không phản hồi nào chứa khóa API. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-026` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Nối `getConnection`, `saveConnection`, `testConnection` tới bộ nối Claude; đổi kết nối ghi lưu vết vào `logs/audit.jsonl` của bản cài đặt | `packages/server/src/routes/connection.ts`<br>`packages/server/src/routes/connection.test.ts` | Không | Test hợp đồng; test quét phản hồi và nhật ký không có chuỗi khóa đã nhập |

### TSK-027

**SCR-20 Kết nối Claude**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M0.4. Tài liệu trên web và kết nối Claude; CMP-16 Giao diện web |
| FR | FR-AIC-01 đến 03 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-20 |
| Phụ thuộc | TSK-019, TSK-026 |
| Căn cứ thiết kế | Bảng trường mục 7.2 của SRS-00; prototype SCR-20. Phần chọn mô hình cho từng tác tử (FR-AIC-04) và bảng đơn giá dùng cho báo cáo thuộc Pha 1 và Pha 3. |
| Điều kiện hoàn thành | Lưu và kiểm tra kết nối bằng cả hai cách trên web; ô khóa API sau khi lưu chỉ hiện 4 ký tự cuối. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-027` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Làm biểu mẫu SCR-20: chọn cách kết nối, ô khóa API (chỉ nhập, không hiện lại), danh sách mô hình, nút 'Kiểm tra', hướng dẫn tự đăng nhập thuê bao bằng Claude Code | `packages/web/src/screens/ClaudeConnection.tsx`<br>`packages/web/src/screens/ClaudeConnection.test.tsx` | Không | Test: sau khi lưu, ô khóa hiện `••••` kèm 4 ký tự cuối; kết quả kiểm tra hiện đúng thông báo của ERR-AIC-01, 02, 03, 05 |

### TSK-028

**Bộ đề đánh giá bản đầu: định dạng, dự án mẫu có lỗi cài sẵn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M0.5. Bộ đề, hiệu năng, đóng Pha 0; CMP-12 Bộ đề đánh giá |
| FR | FR-EVL-01, FR-EVL-04 |
| Mục thiết kế phải hiện thực | Thực thể: `EvalRun`, `EvalStageResult` |
| Phụ thuộc | TSK-010 |
| Căn cứ thiết kế | Mục 5.12 của DDD-00; NFR-02 (chỉ dữ liệu mẫu). |
| Điều kiện hoàn thành | `evals/` có một dự án mẫu với `expected.yaml` ghi 3 lỗi truy vết cài sẵn; mọi dữ liệu là dữ liệu mẫu. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-028` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Khai báo `EvalRun`, `EvalStageResult` và lược đồ của `suite.yaml`, `expected.yaml`; viết bộ nạp bộ đề | `packages/core/eval/model.ts`<br>`packages/core/eval/suite.ts`<br>`packages/core/eval/suite.test.ts` | Không | Test: bộ đề thiếu `expected.yaml` bị từ chối kèm tên dự án mẫu |
| 2 | Soạn dự án mẫu 'thư viện sách' gồm BRD và SRS rút gọn theo định dạng tệp nguồn, cài 1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không tồn tại, ghi đáp án | `evals/suite.yaml`<br>`evals/library/expected.yaml`<br>`evals/library/repo/docs/BRD/brd-library.vi.md`<br>`evals/library/repo/docs/SRS/srs-library.vi.md` | Không | `sdlc check evals/library/repo` báo đúng 3 vi phạm trùng đáp án; quét bí mật trên `evals/` cho 0 phát hiện |

### TSK-029

**Lệnh `sdlc eval` phần lỗi truy vết (API-05) và điểm cuối `listEvalRuns`**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M0.5. Bộ đề, hiệu năng, đóng Pha 0; CMP-12 Bộ đề đánh giá |
| FR | FR-EVL-01, FR-EVL-04 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listEvalRuns`; Tích hợp: API-05 |
| Phụ thuộc | TSK-028, TSK-011, TSK-017 |
| Căn cứ thiết kế | Phần Pha 0 của FR-EVL-02: chỉ chấm lỗi truy vết; chấm theo cổng và CR mẫu thuộc Pha 1. SCR-23 thuộc Pha 1. |
| Điều kiện hoàn thành | `sdlc eval evals` in tỷ lệ lỗi cài sẵn được phát hiện là 100,0 % cho phần truy vết và lưu `results/<runId>.yaml`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-029` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết `runEval(suitePath)` cho phần truy vết: chép `repo/` vào thư mục tạm, chạy `checkTrace`, tính lỗi cài sẵn là phát hiện khi trùng loại, tài liệu và dòng lệch không quá 2 | `packages/core/eval/run.ts`<br>`packages/core/eval/run.test.ts` | Không | Test: xóa một lỗi cài sẵn khỏi dự án mẫu làm tỷ lệ còn 66,6 % |
| 2 | Viết lệnh `sdlc eval <bộ đề>` với mã thoát theo integrations.yaml và lưu kết quả kèm phiên bản bản cài đặt | `packages/cli/src/commands/eval.ts`<br>`packages/cli/src/commands/eval.test.ts` | Không | Chạy trên `evals`: mã thoát 0, có tệp kết quả mới |
| 3 | Nối điểm cuối `listEvalRuns` đọc thư mục `results/` | `packages/server/src/routes/eval.ts`<br>`packages/server/src/routes/eval.test.ts` | Không | Test hợp đồng đạt |

### TSK-030

**Đưa bộ skill SRS vào repo và template BRD, SRS của gói miền mặc định**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.5. Bộ đề, hiệu năng, đóng Pha 0; CMP-22 Gói giai đoạn 2 |
| FR | FR-S2-14 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-001 |
| Căn cứ thiết kế | TR-03; Open item 56 (tập lệnh Python là phụ thuộc tùy chọn); NFR-08 (0 tài liệu nội bộ của tổ chức). Chủ sản phẩm cung cấp bộ skill và xác nhận phần nào được công bố. |
| Điều kiện hoàn thành | Thư mục skill của giai đoạn 2 có trong repo, không còn template ngân hàng nội bộ; test quét tên mô hình và tài liệu nội bộ đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-030` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Chép bộ skill SRS của chủ sản phẩm vào `packages/stages/s2/skills/`, thay template ngân hàng nội bộ bằng template tự xây, bỏ mọi tên tổ chức | `packages/stages/s2/skills/compose/SKILL.md`<br>`packages/stages/s2/skills/review/SKILL.md`<br>`packages/stages/s2/skills/README.md` | Không | Chủ sản phẩm rà danh sách tệp và xác nhận không còn nội dung nội bộ |
| 2 | Soạn template BRD (14 mục) và SRS của gói miền mặc định theo định dạng tệp nguồn, kèm `pack.yaml` | `packs/default/pack.yaml`<br>`packs/default/templates/brd.vi.md`<br>`packs/default/templates/srs.vi.md` | Không | `parseDocument` đọc được hai template; `sdlc check` trên template báo 0 vi phạm |
| 3 | Viết unit test quét thư mục skill: không có chuỗi `claude-`, `api key`, và không có từ trong danh sách tên tổ chức bị cấm | `packages/stages/s2/skills/skills.test.ts` | Không | Test đạt; thêm thử chuỗi `claude-` vào một skill làm test đỏ |

### TSK-031

**Đo hiệu năng kiểm tra truy vết trên bộ dữ liệu 5.000 mã**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.5. Bộ đề, hiệu năng, đóng Pha 0; CMP-03 Chỉ mục và kiểm tra truy vết |
| FR | FR-TRC-01, FR-TRC-05 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-010 |
| Căn cứ thiết kế | NFR-10 và rủi ro 4 ở mục 13 của TSD: không đạt thì mở ADR thay ADR-004. |
| Điều kiện hoàn thành | Trên máy chủ sản phẩm: dựng lại toàn bộ chỉ mục 5.000 mã, 20.000 liên kết trong tối đa 10 giây; sau một lần lưu trong tối đa 2 giây; `sdlc check` trong tối đa 30 giây. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-031` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết bộ sinh dự án có 5.000 mã và 20.000 liên kết chia trong khoảng 60 tệp nguồn | `tools/dev/gen-perf-repo.mjs` | Không | Chạy xong, `sdlc check` trên repo sinh ra báo đúng 5.000 mã |
| 2 | Viết tập lệnh đo 3 con số (dựng lại toàn bộ, sau một lần lưu, cả lệnh) lặp 10 lần và ghi vào báo cáo hiệu năng của Pha 0 | `tools/dev/bench-trace.mjs`<br>`tools/dev/perf-report-p0.md` | Không | Báo cáo có 3 con số P95 so với ngưỡng; không đạt thì có mục đề xuất mở ADR |

### TSK-032

**Kiểm thử giao diện của Pha 0 bằng Playwright và axe-core**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.5. Bộ đề, hiệu năng, đóng Pha 0; CMP-16 Giao diện web |
| FR | FR-AIC-02, FR-DOC-03, FR-PRJ-01, FR-TRC-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-021, TSK-024, TSK-027 |
| Căn cứ thiết kế | Mục 10 của DDD tổng quan; NFR-17, NFR-18. Luồng theo `docs/UIUX/flows.yaml` của UC-1.1 đến 1.4, 2.1, 2.2, 2.4, 3.1, 7.1. |
| Điều kiện hoàn thành | 9 luồng UC của Pha 0 chạy xanh trên Chromium, Firefox, Edge; 0 vi phạm axe mức nghiêm trọng trên 8 SCR của Pha 0 (SCR-01 đến 05, 07, 19, 20). Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-032` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Dựng Playwright khởi động `sdlc serve` với `SDLC_HOME` tạm, repo mẫu và bộ nối Claude giả; viết luồng UC-1.1 đến UC-1.4 | `packages/web/e2e/playwright.config.ts`<br>`packages/web/e2e/fixtures.ts`<br>`packages/web/e2e/project.spec.ts` | Không | 4 luồng xanh trên Chromium |
| 2 | Viết luồng UC-2.1, UC-2.2, UC-2.4, UC-3.1, UC-7.1 và phép kiểm axe-core trên từng SCR tìm theo `data-scr` | `packages/web/e2e/document.spec.ts`<br>`packages/web/e2e/connection.spec.ts`<br>`packages/web/e2e/a11y.spec.ts` | Không | Cả 9 luồng xanh trên 3 trình duyệt; axe báo 0 vi phạm critical và serious |
| 3 | Thêm bước kiểm thử giao diện vào CI trên Ubuntu và Windows | `.github/workflows/ci.yml` | Không | CI xanh có báo cáo Playwright đính kèm |

### TSK-033

**Đóng Pha 0: đóng gói, cài trên máy chủ sản phẩm, chạy trên dự án SDLC-Studio**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M0.5. Bộ đề, hiệu năng, đóng Pha 0; CMP-17 Giao diện dòng lệnh |
| FR | FR-PRJ-01, FR-TRC-04 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-032, TSK-029, TSK-031, TSK-030, TSK-012 |
| Căn cứ thiết kế | Điều kiện kết thúc Pha 0 ở mục 5.3 của BRD tổng quan; tiêu chí chấp nhận 1, 2, 7 của SRS-00; NFR-16; Open item 55 (tên gói npm). |
| Điều kiện hoàn thành | Chủ sản phẩm cài bản đóng gói trên máy mình trong tối đa 10 lệnh, tạo dự án SDLC-Studio trên web, `sdlc check` và `sdlc eval` cho kết quả đúng; biên bản đóng pha ghi kết quả 3 tiêu chí chấp nhận. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-033` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Viết tập lệnh đóng gói một gói npm chứa lõi, máy chủ, dòng lệnh, giao diện đã build, gói miền mặc định, bộ đề; chạy `npm pack` | `tools/dev/pack.mjs`<br>`package.json` | Không | Cài tệp `.tgz` vào một thư mục trống rồi `sdlc doctor` và `sdlc serve` chạy được |
| 2 | Viết hướng dẫn cài đặt ngắn theo bảng 9.2 của TSD ở tệp README của repo | `README.md` | Không | Chủ sản phẩm cài theo README trên máy mình, đếm số lệnh tối đa 10 |
| 3 | Chạy 3 tiêu chí chấp nhận của Pha 0 trên máy chủ sản phẩm với dự án SDLC-Studio và dự án mẫu của bộ đề; ghi biên bản đóng pha | `tools/dev/p0-acceptance.md` | Không | Biên bản có kết quả đạt hoặc không đạt cho tiêu chí 1, 2, 7 kèm bằng chứng (lệnh, ảnh chụp) |

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 64 mục, được phủ 64 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại | Có TSK ở đợt sau |
|---|---|---|---|---|---|
| Thực thể | 27 | 25 | 0 | 2 | 0 |
| Điểm cuối | 25 | 25 | 0 | 0 | 0 |
| Màn hình | 8 | 8 | 0 | 0 | 0 |
| Tích hợp | 4 | 4 | 0 | 0 | 0 |

| Loại | Mục thiết kế | TSK hiện thực | Ghi chú |
|---|---|---|---|
| Thực thể | `AgentModelConfig` (Mô hình của tác tử) | Không | Để lại |
| Thực thể | `AuditRecord` (Bản ghi lưu vết) | TSK-014 |  |
| Thực thể | `ClaudeConnection` (Kết nối Claude) | TSK-025 |  |
| Thực thể | `ConnectionTestResult` (Kết quả kiểm tra kết nối) | TSK-025 |  |
| Thực thể | `CoverageRow` (Tỷ lệ phủ của một cặp tầng) | TSK-009 |  |
| Thực thể | `DoctorCheck` (Mục kiểm tra công cụ) | TSK-013 |  |
| Thực thể | `Document` (Tài liệu) | TSK-007 |  |
| Thực thể | `DocumentView` (Tài liệu để hiển thị) | TSK-022 |  |
| Thực thể | `EvalRun` (Lần chạy bộ đề) | TSK-028 |  |
| Thực thể | `EvalStageResult` (Kết quả bộ đề của một giai đoạn) | TSK-028 |  |
| Thực thể | `GateConfig` (Cấu hình cổng) | TSK-015 |  |
| Thực thể | `GateState` (Trạng thái cổng) | Không | Để lại |
| Thực thể | `InstallConfig` (Cấu hình bản cài đặt) | TSK-013 |  |
| Thực thể | `Link` (Liên kết) | TSK-009 |  |
| Thực thể | `ModelCallLog` (Dòng nhật ký gọi mô hình) | TSK-014 |  |
| Thực thể | `ModelPrice` (Đơn giá mô hình) | TSK-025 |  |
| Thực thể | `Project` (Dự án) | TSK-015 |  |
| Thực thể | `ProjectOverview` (Tổng quan dự án) | TSK-018 |  |
| Thực thể | `ProjectParams` (Tham số dự án) | TSK-015 |  |
| Thực thể | `ProjectRef` (Đăng ký dự án) | TSK-013 |  |
| Thực thể | `ProjectSummary` (Dòng danh sách dự án) | TSK-015 |  |
| Thực thể | `RoleAssignment` (Phân vai) | TSK-015 |  |
| Thực thể | `Section` (Mục của tài liệu) | TSK-007 |  |
| Thực thể | `TraceReport` (Kết quả kiểm tra truy vết) | TSK-009 |  |
| Thực thể | `User` (Người dùng) | TSK-015 |  |
| Thực thể | `Viewport` (Kích thước màn hình) | TSK-015 |  |
| Thực thể | `Violation` (Vi phạm) | TSK-009 |  |
| Điểm cuối | `getSession` | TSK-017 |  |
| Điểm cuối | `exchangeToken` | TSK-017 |  |
| Điểm cuối | `completeSetup` | TSK-017 |  |
| Điểm cuối | `runDoctor` | TSK-017 |  |
| Điểm cuối | `getConnection` | TSK-026 |  |
| Điểm cuối | `saveConnection` | TSK-026 |  |
| Điểm cuối | `testConnection` | TSK-026 |  |
| Điểm cuối | `listProjects` | TSK-018 |  |
| Điểm cuối | `createProject` | TSK-018 |  |
| Điểm cuối | `getProject` | TSK-018 |  |
| Điểm cuối | `updateProject` | TSK-018 |  |
| Điểm cuối | `getProjectOverview` | TSK-018 |  |
| Điểm cuối | `saveGateConfig` | TSK-018 |  |
| Điểm cuối | `listUsers` | TSK-018 |  |
| Điểm cuối | `addUser` | TSK-018 |  |
| Điểm cuối | `assignRoles` | TSK-018 |  |
| Điểm cuối | `listAudit` | TSK-018 |  |
| Điểm cuối | `listDocuments` | TSK-022 |  |
| Điểm cuối | `getDocument` | TSK-022 |  |
| Điểm cuối | `saveSection` | TSK-022 |  |
| Điểm cuối | `allocateCode` | TSK-022 |  |
| Điểm cuối | `retireItem` | TSK-022 |  |
| Điểm cuối | `checkTrace` | TSK-022 |  |
| Điểm cuối | `getTraceReport` | TSK-022 |  |
| Điểm cuối | `listEvalRuns` | TSK-029 |  |
| Màn hình | SCR-01 Thiết lập lần đầu | TSK-020 |  |
| Màn hình | SCR-02 Danh sách dự án | TSK-020 |  |
| Màn hình | SCR-03 Tạo dự án | TSK-021 |  |
| Màn hình | SCR-04 Tổng quan dự án | TSK-021 |  |
| Màn hình | SCR-05 Cấu hình dự án | TSK-021 |  |
| Màn hình | SCR-07 Xem và sửa tài liệu | TSK-023 |  |
| Màn hình | SCR-19 Người dùng và vai trò | TSK-021 |  |
| Màn hình | SCR-20 Kết nối Claude | TSK-027 |  |
| Tích hợp | API-01 Claude (thuê bao hoặc API) | TSK-003, TSK-025 |  |
| Tích hợp | API-02 Repo git cục bộ của dự án | TSK-004, TSK-006 |  |
| Tích hợp | API-03 Lệnh kiểm tra truy vết | TSK-011 |  |
| Tích hợp | API-05 Lệnh chạy bộ đề đánh giá | TSK-029 |  |

## 7. Mục thiết kế để lại

| Mục thiết kế | Lý do để lại |
|---|---|
| `GateState` | Pha 0 chỉ khai báo kiểu và trả trạng thái Chưa mở cho 8 cổng trên SCR-04; quy tắc tính trạng thái cổng thuộc FR-GAT-01 của Pha 1 |
| `AgentModelConfig` | Nằm trong Project nhưng chỉ được ghi qua saveAgentModels (FR-AIC-04) của Pha 1; Pha 0 lưu danh sách rỗng |

## 8. Rủi ro và giả định

(1) Claude Code đổi tham số hoặc định dạng luồng JSON: cô lập ở `packages/core/claude/cli-flags.ts`, TSK-003 ghi lại luồng thật làm dữ liệu phát lại. (2) Điều khoản thuê bao: chỉ chạy tệp `claude` nguyên bản do chủ sản phẩm tự đăng nhập (ADR-006); nếu phép thử TSK-003 không chạy được bằng thuê bao thì Pha 0 tiếp tục bằng khóa API và mở CR. (3) Đường dẫn dài và hoa thường trên Windows: TSK-004 thử trước; CI chạy trên Windows. (4) Ước lượng 56,5 điểm, 6 tuần là phỏng đoán khi chưa có số đo; sau M0.2 tính lại theo tốc độ thực và mở bản sửa đổi kế hoạch nếu lệch hơn 1 tuần. Giả định: chủ sản phẩm làm toàn thời gian (khoảng 10 điểm mỗi tuần, 1 điểm là nửa ngày giao việc cho Claude Code, rà và nhận); làm bán thời gian thì số tuần gấp đôi; máy có Node.js 24, git 2.40 trở lên, Claude Code 2 trở lên; giấy phép Apache-2.0 và tên gói npm (Open item 16, 55) chốt trước M0.1.

## 9. Lịch sử bản sửa đổi

| Số bản | Ngày | Lý do | Người duyệt | TSK thay đổi |
|---|---|---|---|---|
| 1 | 29/11/2026 | Lập lần đầu | Huy, 29/11/2026 | TSK-001 đến TSK-033 |
