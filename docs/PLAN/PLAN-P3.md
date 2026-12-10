# Kế hoạch triển khai chi tiết đợt P3: Pha 3. Xây dựng và kiểm thử

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P3 |
| Phiên bản | 0.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm ký ngày 02/12/2026; mọi TSK ở Sẵn sàng |
| Ngày lập | 02/12/2026 |
| Đợt | P3, số bản 1 |
| Mã commit cơ sở của thiết kế | `78a9e1a` (nhánh `main` sau PR số 6: SRS-00 0.8, DDD-00 0.10, kết quả Pha 2 và CR số 14) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P3.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P3.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

38 FR có cột Pha bằng 3 trong bảng gán yêu cầu của TSD: FR-AIC-08, FR-AIC-09, FR-S5-01 đến 23, FR-S6-07 đến 17, FR-S6-20, FR-S6-21.

Đợt có 30 TSK, tổng 77 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 7 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 68 mục; tỷ lệ phủ 100,0 %.

## 2. Cách tiếp cận

Đầu đợt (mốc M3.1) xử lý các điểm mở mà Pha 2 chuyển sang, trước mọi chức năng mới, vì tác tử code của giai đoạn 5 sẽ chạy lệnh tùy ý trên máy người dùng: ba cờ bảo mật của review cổng 3 (khóa API lộ cho lệnh con qua biến môi trường; tác tử có shell ghi được nhánh chính và hồ sơ ký qua `.git` dùng chung; tệp `.cmd` trên Windows), thao tác lâu quá 300 giây và lần mở SRS-00 đầu tiên chậm trên Edge, phép thử khóa API (tiêu chí 7 của SRS-00, chờ chủ sản phẩm đặt khóa), các điểm 40 đến 43 của CR số 14, và báo cáo thời gian, chi phí (SCR-17) vì số liệu chi phí cần cho chính Pha 3. Sau đó làm bộ chạy công cụ ngoài (CMP-18) và cấu hình công cụ, rồi phần kế hoạch triển khai của giai đoạn 5; khi phần này chạy được thì nạp kế hoạch P0 đến P3 đang có ở `.sdlc/stages/S5` vào sản phẩm (P0 đến P2 nhận trạng thái Đã nhận theo commit gộp của PR số 4, 5, 6). Tiếp theo là gói ngữ cảnh, giao TSK cho tác tử code, kiểm tra của TSK, nhận và trả lại. Từ mốc M3.4, ít nhất một TSK của đợt được giao qua chính sản phẩm (dự án mẫu là SDLC-Studio). Cuối đợt là phần thực thi của giai đoạn 6 (đợt SIT, sổ lỗi, UAT, biên bản nghiệm thu) và đóng đợt: cổng 5, cổng 6 của dự án mẫu ký trên sản phẩm. Môi trường kiểm thử của giai đoạn 6 (`environments.yaml`) thuộc CMP-27 ở Pha 4; đợt này chỉ đọc tệp do người dùng viết tay, chưa có SCR-65.

## 3. Thứ tự xây theo lớp và các mốc

Thứ tự xây theo lớp: Tích hợp, Cơ sở dữ liệu, Backend, API, Frontend, Khác. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22).

| Mốc | Hết tuần | Bản chạy được trên máy chủ sản phẩm | Số TSK | Điểm |
|---|---|---|---|---|
| M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí | 27 | Tác tử chạy `env` không thấy khóa API; tác tử không đổi được nhánh chính và hồ sơ ký; chụp ảnh 77 SCR chạy nền có tiến độ; SCR-17 hiện thời gian, token, chi phí theo giai đoạn | 6 | 13 |
| M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm | 29 | SCR-56 cấu hình 8 loại kiểm tra cho SDLC-Studio; SCR-53 mở kế hoạch P0 đến P3 đã nạp, bảng phủ 100,0 %, mở và duyệt một bản sửa đổi | 8 | 21,5 |
| M3.3. Giao TSK cho tác tử code, kiểm tra và nhận | 30 | Giao một TSK thử trên repo mẫu: tác tử commit trên nhánh `tsk/`, 8 kiểm tra chạy, nhận thì gộp vào nhánh chính; SCR-55 hiện FR tới tệp và test | 7 | 19,5 |
| M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu | 31 | Chạy đợt SIT trên bản build của dự án mẫu, tạo DEF từ TC không đạt, kiểm thử lại, chạy UAT một UC, sinh biên bản nghiệm thu | 7 | 18 |
| M3.5. Đóng Pha 3 | 32 | Cổng 5 và cổng 6 của SDLC-Studio ký trên sản phẩm; ít nhất một TSK của đợt giao qua sản phẩm và được nhận | 2 | 5 |

Số TSK theo lớp: Cơ sở dữ liệu 2; Backend 13; API 3; Frontend 4; Tích hợp 4; Khác 4.

## 4. Bảng TSK theo thứ tự thực hiện

Thứ tự là một sắp xếp tô-pô của đồ thị phụ thuộc. Cột "Cỡ" ghi số bước và số tệp dự kiến; có chữ "nên tách" khi vượt ngưỡng của BR-S5-27.

| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Cỡ |
|---|---|---|---|---|---|---|---|---|
| [TSK-112](#tsk-112) | Khóa API không lộ cho lệnh con của tác tử (cờ bảo mật 1 của review cổng 3) | Tích hợp | M3.1 | CMP-07 | FR-AIC-01, FR-AIC-03 | Không | 2 | 3 bước, 8 tệp |
| [TSK-113](#tsk-113) | Tác tử không ghi được nhánh chính, nhánh khác và hồ sơ ký (cờ bảo mật 2, 3, 5 của review cổng 3) | Backend | M3.1 | CMP-06 | FR-AIC-05, FR-GAT-08 | Không | 3 | 3 bước, 11 tệp |
| [TSK-114](#tsk-114) | Thao tác lâu chạy nền có runId; lần mở tài liệu đầu tiên nhanh hơn (L2, L4 của Pha 2) | Backend | M3.1 | CMP-15 | FR-AIC-06, FR-GAT-04, FR-S4-07 | Không | 2,5 | 2 bước, 9 tệp |
| [TSK-115](#tsk-115) | Điểm mở 40 đến 43 của CR số 14: phản hồi và thuộc tính còn thiếu trong openapi.yaml, loại không mã, cấu hình bộ sinh | Backend | M3.1 | CMP-23 | FR-S3-09, FR-S3-10 | Không | 2 | 3 bước, 7 tệp |
| [TSK-116](#tsk-116) | Báo cáo thời gian và chi phí theo giai đoạn và loại tác tử (SCR-17) | Backend | M3.1 | CMP-11 | FR-AIC-08, FR-AIC-09 | Không | 2,5 | 3 bước, 12 tệp |
| [TSK-117](#tsk-117) | Phép thử khóa API (tiêu chí 7 của SRS-00, chuyển từ Pha 1) | Tích hợp | M3.1 | CMP-07 | FR-AIC-01, FR-AIC-02, FR-AIC-08 | TSK-112, TSK-116 | 1 | 1 bước, 2 tệp |
| [TSK-118](#tsk-118) | Bộ chạy công cụ ngoài `tools.run` (API-09), chạy được `.cmd` trên Windows (cờ bảo mật 4 của review cổng 3) | Tích hợp | M3.2 | CMP-18 | FR-S5-10 | TSK-113 | 3 | 3 bước, 12 tệp |
| [TSK-119](#tsk-119) | Giai đoạn 5: kế hoạch, mục để lại, bản sửa đổi, TSK, bước thực hiện, cấu hình công cụ, kết quả kiểm tra | Cơ sở dữ liệu | M3.2 | CMP-25 | FR-S5-18, FR-S5-19 | Không | 2 | 2 bước, 7 tệp |
| [TSK-120](#tsk-120) | Cấu hình công cụ kiểm tra của dự án (SCR-56) | Frontend | M3.2 | CMP-25 | FR-S5-10 | TSK-118, TSK-119 | 2 | 2 bước, 7 tệp |
| [TSK-121](#tsk-121) | Giai đoạn 5: bảng phủ thiết kế, duyệt kế hoạch, sửa, gộp, tách TSK, tiến độ | Backend | M3.2 | CMP-25 | FR-S5-01, FR-S5-02, FR-S5-17 đến 20, FR-S5-23 | TSK-119 | 4 | 3 bước, 7 tệp |
| [TSK-122](#tsk-122) | Giai đoạn 5: bản sửa đổi kế hoạch, dấu cần rà lại theo CR và theo thay đổi thiết kế | Backend | M3.2 | CMP-25 | FR-S5-21, FR-S5-22 | TSK-121 | 3 | 2 bước, 5 tệp |
| [TSK-123](#tsk-123) | Tác tử lập kế hoạch (skill work-plan) và nạp kế hoạch P0 đến P3 của SDLC-Studio | Khác | M3.2 | CMP-25 | FR-S5-01 | TSK-121 | 2,5 | 2 bước, 7 tệp |
| [TSK-124](#tsk-124) | Điểm cuối kế hoạch triển khai của giai đoạn 5 | API | M3.2 | CMP-25 | FR-S5-01, FR-S5-02, FR-S5-15, FR-S5-17 đến 21, FR-S5-23 | TSK-122 | 1,5 | 1 bước, 3 tệp |
| [TSK-125](#tsk-125) | SCR-53: kế hoạch triển khai chi tiết và bảng TSK | Frontend | M3.2 | CMP-25 | FR-S5-02, FR-S5-23 | TSK-124 | 3,5 | 2 bước, 9 tệp |
| [TSK-126](#tsk-126) | Giai đoạn 5: gói ngữ cảnh của TSK | Backend | M3.3 | CMP-25 | FR-S5-03, FR-S5-14 | TSK-119 | 2 | 1 bước, 2 tệp |
| [TSK-127](#tsk-127) | Giai đoạn 5: giao TSK cho tác tử code (API-08), nhánh và cây làm việc riêng, quy ước commit | Backend | M3.3 | CMP-25 | FR-S5-04 đến 07, FR-S5-16 | TSK-126, TSK-122, TSK-118, TSK-112, TSK-113 | 4 | 3 bước, 9 tệp |
| [TSK-128](#tsk-128) | Giai đoạn 5: 8 loại kiểm tra của TSK, kiểm thử hợp đồng API và đối chiếu mô hình dữ liệu | Backend | M3.3 | CMP-25 | FR-S5-08 đến 10 | TSK-118, TSK-119 | 3 | 2 bước, 5 tệp |
| [TSK-129](#tsk-129) | Giai đoạn 5: tác tử review TSK, nhận và gộp, trả lại, truy vết FR tới mã nguồn | Backend | M3.3 | CMP-25 | FR-S5-05, FR-S5-06, FR-S5-12, FR-S5-15 | TSK-127, TSK-128 | 3 | 3 bước, 8 tệp |
| [TSK-130](#tsk-130) | Giai đoạn 5: 14 kiểm tra CHK-S5 và StagePack của cổng 5 | Backend | M3.3 | CMP-25 | FR-S5-06, FR-S5-07, FR-S5-17 | TSK-129 | 2,5 | 1 bước, 4 tệp |
| [TSK-131](#tsk-131) | Điểm cuối TSK và truy vết mã nguồn của giai đoạn 5 | API | M3.3 | CMP-25 | FR-S5-03 đến 12, FR-S5-14 đến 16, FR-S5-19, FR-S5-22 | TSK-129 | 1,5 | 1 bước, 2 tệp |
| [TSK-132](#tsk-132) | SCR-54 chi tiết TSK và SCR-55 truy vết FR tới mã nguồn | Frontend | M3.3 | CMP-25 | FR-S5-11 đến 13 | TSK-131 | 3,5 | 2 bước, 8 tệp |
| [TSK-133](#tsk-133) | Bộ gọi hệ thống được kiểm thử `http.callSut` (API-10) và đọc môi trường kiểm thử | Tích hợp | M3.4 | CMP-20 | FR-S6-08 | Không | 2 | 2 bước, 5 tệp |
| [TSK-134](#tsk-134) | Giai đoạn 6 phần thực thi: đợt SIT, kết quả TC, kết quả bước, DEF, lịch sử trạng thái, kết quả UAT | Cơ sở dữ liệu | M3.4 | CMP-26 | FR-S6-10, FR-S6-21 | Không | 1,5 | 1 bước, 5 tệp |
| [TSK-135](#tsk-135) | Giai đoạn 6: chạy đợt SIT, nhập kết quả thủ công, TC không ổn định, tỷ lệ đạt | Backend | M3.4 | CMP-26 | FR-S6-08, FR-S6-09, FR-S6-17, FR-S6-21 | TSK-134, TSK-133 | 3,5 | 2 bước, 6 tệp |
| [TSK-136](#tsk-136) | Giai đoạn 6: tác tử viết kịch bản tự động (skill test-script) | Khác | M3.4 | CMP-26 | FR-S6-07 | TSK-135 | 2 | 1 bước, 4 tệp |
| [TSK-137](#tsk-137) | Giai đoạn 6: sổ lỗi, kiểm thử lại, UAT, biên bản nghiệm thu, lỗi lọt, CHK-S6 phần thực thi | Backend | M3.4 | CMP-26 | FR-S6-10 đến 16, FR-S6-20 | TSK-135 | 3,5 | 3 bước, 8 tệp |
| [TSK-138](#tsk-138) | Điểm cuối thực thi của giai đoạn 6 | API | M3.4 | CMP-26 | FR-S6-08 đến 17, FR-S6-20, FR-S6-21 | TSK-137 | 1,5 | 1 bước, 3 tệp |
| [TSK-139](#tsk-139) | SCR-60 đến SCR-64: đợt SIT, nhập kết quả thủ công, sổ lỗi, phiên UAT, biên bản nghiệm thu | Frontend | M3.4 | CMP-26 | FR-S6-08 đến 10, FR-S6-14, FR-S6-15 | TSK-138 | 4 | 2 bước, 11 tệp |
| [TSK-140](#tsk-140) | Test giao diện đầu cuối của giai đoạn 5, 6 và báo cáo chi phí; chụp lại prototype của màn hình mới | Khác | M3.5 | CMP-16 | FR-AIC-09, FR-S5-11, FR-S6-08 | TSK-125, TSK-132, TSK-139, TSK-120 | 2 | 1 bước, 4 tệp |
| [TSK-141](#tsk-141) | Đóng Pha 3: dự án mẫu chạy giai đoạn 5, 6 trên sản phẩm, cổng 5 và 6, dọn tập lệnh cũ | Khác | M3.5 | CMP-25 | FR-S5-04, FR-S5-17, FR-S6-15 | TSK-140, TSK-130, TSK-136 | 3 | 2 bước, 4 tệp |

## 5. Chi tiết từng TSK

### TSK-112

**Khóa API không lộ cho lệnh con của tác tử (cờ bảo mật 1 của review cổng 3)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí; CMP-07 Bộ nối Claude |
| FR | FR-AIC-01, FR-AIC-03 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Căn cứ thiết kế | Mục 5.7 của DDD-00 (biến môi trường được truyền); mối đe dọa 2 ở mục 10 của TSD |
| Điều kiện hoàn thành | Phiên Claude Code chạy bằng khóa API thật hoặc khóa giả trong test: lệnh `env` (Linux) và `set` (Windows) do tác tử chạy không chứa khóa; `testConnection` với khóa API vẫn đạt; khóa không nằm trong tệp nào của repo hay thư mục làm việc sau khi phiên kết thúc. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-112` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Phép thử hai cách giấu khóa với Claude Code đang cài: (a) biến tẩy môi trường của lệnh con nếu phiên bản hỗ trợ; (b) `apiKeyHelper` trong tệp cấu hình tạm ngoài repo, quyền chỉ chủ sở hữu, xóa khi phiên kết thúc. Ghi kết quả từng cách | `tools/spikes/claude/apikey-env.mjs`<br>`tools/spikes/claude/REPORT.md` | Không | Báo cáo ghi rõ cách nào làm `env` của lệnh con không còn khóa, trên Linux và trên Windows |
| 2 | Sửa `sessionEnv` và cách khởi chạy phiên theo cách đạt: khóa không còn trong `env` của tiến trình `claude` khi cách (b) được chọn; dọn tệp tạm cả khi phiên lỗi hoặc bị dừng | `packages/core/claude/session.ts`<br>`packages/core/claude/cli-flags.ts`<br>`packages/core/claude/connection.ts`<br>`packages/core/claude/guard.ts` | BR-COR-22 | Unit test: môi trường truyền cho `claude` không có `ANTHROPIC_API_KEY` khi kết nối là khóa API; tệp tạm bị xóa sau khi phiên kết thúc hoặc bị dừng |
| 3 | Test tích hợp với bộ nối giả: tác tử chạy lệnh in môi trường, kết quả không chứa khóa | `packages/core/claude/session.test.ts`<br>`packages/core/claude/fake.ts` | Không | Test đạt trên Linux; trên Windows chạy trong buổi test cuối đợt |

### TSK-113

**Tác tử không ghi được nhánh chính, nhánh khác và hồ sơ ký (cờ bảo mật 2, 3, 5 của review cổng 3)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí; CMP-06 Bộ điều phối tác tử |
| FR | FR-AIC-05, FR-GAT-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Căn cứ thiết kế | Mối đe dọa 2, 9 ở mục 10 của TSD; BR-S5-05 (chỉ lõi gộp vào nhánh chính); ADR-007 |
| Điều kiện hoàn thành | Một lần chạy tác tử có shell thử `git update-ref`, `git commit` lên nhánh chính và tạo tệp ở `.sdlc/signoffs`: lần chạy bị đánh lỗi, mọi ref trở về như trước, hồ sơ ký giả không làm cổng thành Đã ký; tác tử soạn tài liệu của Pha 1, Pha 2 vẫn chạy như cũ. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-113` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Chụp mọi ref (trừ nhánh của chính lần chạy hoặc `tsk/<mã>`) trước khi chạy tác tử; sau khi phiên kết thúc so lại, ref bị đổi hoặc thêm thì khôi phục, ghi sự kiện lưu vết và đánh lần chạy lỗi | `packages/core/agent/start.ts`<br>`packages/core/agent/ref-guard.ts`<br>`packages/core/agent/ref-guard.test.ts`<br>`packages/core/git/refs.ts` | BR-S5-05 | Test: phiên giả đổi `refs/heads/main` thì lần chạy lỗi và ref trở về commit cũ |
| 2 | Danh sách lệnh shell được phép của tác tử theo loại (quy tắc quyền của Claude Code): tác tử soạn tài liệu không có shell; tác tử code chỉ có lệnh build, test, lint của `tools.yaml` và `git status`, `git diff`, `git add`, `git commit` trong cây làm việc của TSK; cấm `git push`, `update-ref`, `checkout`, `reset` sang nhánh khác | `packages/core/agent/definition.ts`<br>`packages/core/claude/cli-flags.ts`<br>`packages/core/claude/cli-flags.test.ts` | Không | Test: cờ dòng lệnh của tác tử code có danh sách cho phép, không có quyền shell tự do |
| 3 | Hồ sơ ký chỉ có hiệu lực khi commit đưa tệp vào là commit của lõi (dòng `Sdlc-Signoff` và tác giả là danh tính của lõi), kiểm cả lịch sử của thư mục hồ sơ ký; `fullySigned` bỏ qua hồ sơ không đạt và báo CHK-COR tương ứng | `packages/core/gate/sign.ts`<br>`packages/core/gate/state.ts`<br>`packages/core/gate/sign.test.ts`<br>`packages/core/git/read.ts` | BR-COR-04 | Test: tệp hồ sơ ký do commit không phải của lõi thêm vào không làm cổng Đã ký |

### TSK-114

**Thao tác lâu chạy nền có runId; lần mở tài liệu đầu tiên nhanh hơn (L2, L4 của Pha 2)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí; CMP-15 Máy chủ web |
| FR | FR-AIC-06, FR-GAT-04, FR-S4-07 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Căn cứ thiết kế | NFR-09 (P95 2 giây, máy tham chiếu là máy Windows của chủ sản phẩm); `tools/dev/p2-windows-ketqua.md` mục L2, L4 |
| Điều kiện hoàn thành | `captureScreens` và `submitToGate` trả ngay `runId` khi việc dự kiến lâu, tiến độ qua kênh sự kiện của lần chạy, kết quả đọc lại được sau khi xong; không yêu cầu nào giữ kết nối quá 60 giây; lần mở SRS-00 đầu tiên trên máy đám mây đo được và nhanh hơn số đo trước khi sửa. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-114` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đo lần mở SRS-00 đầu tiên (chỉ mục nguội, bộ nhớ đệm trống): thêm tiêu đề `Server-Timing` theo từng phần (đọc git, dựng chỉ mục, dựng Markdown), tìm phần chậm và sửa (dựng chỉ mục trước khi trình duyệt cần, đệm theo commit) | `packages/server/src/app.ts`<br>`packages/server/src/routes/documents.ts`<br>`packages/core/trace/cache.ts`<br>`packages/web/e2e/perf.spec.ts` | Không | Số đo trước và sau ghi vào báo cáo của đợt; test hiệu năng của e2e đạt với thời gian chờ mặc định |
| 2 | `captureScreens` và `submitToGate` chạy như việc nền của `RunManager`: trả 202 kèm `runId`, đẩy tiến độ qua SSE, ghi kết quả; giao diện SCR-51 và màn hình nộp cổng theo dõi bằng `runId`; dòng lệnh chờ bằng thăm dò | `packages/core/agent/run.ts`<br>`packages/stages/s4/src/routes.ts`<br>`packages/server/src/routes/gates.ts`<br>`packages/web/src/screens/s4/Screenshots.tsx`<br>`packages/web/src/screens/GateChecks.tsx` | Không | Test: chụp 77 SCR trên máy đám mây không có yêu cầu nào kéo quá 60 giây; nộp cổng 4 hiện tiến độ |

### TSK-115

**Điểm mở 40 đến 43 của CR số 14: phản hồi và thuộc tính còn thiếu trong openapi.yaml, loại không mã, cấu hình bộ sinh**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí; CMP-23 Gói giai đoạn 3 |
| FR | FR-S3-09, FR-S3-10 |
| Mục thiết kế phải hiện thực | Thực thể: `ExampleResult`, `SignoffView`, `ScreenDesignView`, `ScreenshotView` |
| Phụ thuộc | Không |
| Căn cứ thiết kế | CR số 14 mục 5 (điểm 40 đến 43); CR số 13 điểm 40. Sửa câu chữ ở DDD tổng quan mục 6.4, mục 7 và SRS-03 SCR-40 (điểm 41) ghi vào CR gộp của đợt |
| Điều kiện hoàn thành | `openapi.yaml` sinh lại có phản hồi 400, 404 dùng chung và các thuộc tính của điểm 9, 10 CR số 14; test hợp đồng vẫn đạt và không còn thao tác gửi JSON tuần tự sẵn để né lược đồ; `THREAT`, `TECH` là loại không mã trong sổ loại mã của lõi; thông tin riêng của SDLC Studio trong bộ sinh đọc từ cấu hình dự án; CHK-S3-03 còn 0 vi phạm. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-115` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm `BadRequest`, `NotFound` dùng chung và các phản hồi, tham số, thuộc tính còn thiếu (điểm 9, 10, 11 của CR số 14) vào nguồn sinh `_data`, sinh lại `openapi.yaml`, bỏ đường né tuần tự hóa của `listScreenDesigns`, `listScreenshots` | `packages/stages/s3/src/generate.ts`<br>`packages/server/src/contract.test.ts`<br>`packages/stages/s4/src/routes.ts` | Không | `sdlc gate 3` trên SDLC-Studio: CHK-S3-03 0 vi phạm; test hợp đồng đạt |
| 2 | Loại không mã (`THREAT`, `TECH`) trong sổ loại mã của lõi: chỉ thị `declares` nhận loại này, không cấp mã, không vào chỉ mục truy vết | `packages/core/docstore/code-kinds.ts`<br>`packages/core/docstore/code-kinds.test.ts`<br>`packages/stages/s3/src/tsd.ts` | Không | Test: TSD có chỉ thị `declares=THREAT` không báo lỗi |
| 3 | Bộ sinh đọc phần `info`, địa chỉ máy chủ, tên cookie, CMP của `Error` từ cấu hình dự án (`.sdlc/project/generator.yaml`), mặc định bằng giá trị hiện tại của SDLC Studio | `packages/stages/s3/src/generate.ts`<br>`packages/stages/s3/src/generate.test.ts` | Không | Sinh với cấu hình mặc định ra đúng byte như trước; cấu hình khác đổi phần `info` |

### TSK-116

**Báo cáo thời gian và chi phí theo giai đoạn và loại tác tử (SCR-17)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí; CMP-11 Báo cáo |
| FR | FR-AIC-08, FR-AIC-09 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getUsageReport`; Màn hình: SCR-17 |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | SCR-17 của SDLC-Studio hiện thời gian chạy, token vào, ra, chi phí theo giai đoạn và theo loại tác tử trong khoảng ngày chọn; lần chạy bằng thuê bao ghi "Thuê bao", mô hình chưa có đơn giá được đếm vào `unpricedRuns`; tổng khớp với tổng của các lần chạy. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-116` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `usageReport(project, from, to)`: gom các lần chạy tác tử (`AgentRun`, `RunUnit`) theo giai đoạn và loại tác tử; tổng thời gian, token, chi phí bằng số nguyên như `runCost`; đếm lần chạy chưa có đơn giá | `packages/core/report/usage.ts`<br>`packages/core/report/usage.test.ts`<br>`packages/core/report/index.ts` | BR-COR-22 | Ví dụ: 2 lần chạy 1.000.000 token vào, giá 3, thì chi phí 6.00; lần chạy thuê bao không cộng chi phí |
| 2 | Điểm cuối `getUsageReport` (quyền `project.read`, SYS-02 khi `from` sau `to`) và dòng lệnh `sdlc report usage` | `packages/server/src/routes/reports.ts`<br>`packages/server/src/routes/reports.test.ts`<br>`packages/server/src/routes/index.ts`<br>`packages/cli/src/commands/report.ts` | Không | Test hợp đồng đạt với `openapi.yaml` |
| 3 | SCR-17 theo prototype: bộ lọc khoảng ngày, bảng theo giai đoạn và loại tác tử, dòng tổng, ghi chú lần chạy chưa có đơn giá; chuỗi hai ngôn ngữ | `packages/web/src/screens/UsageReport.tsx`<br>`packages/web/src/screens/UsageReport.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt; axe 0 vi phạm |

### TSK-117

**Phép thử khóa API (tiêu chí 7 của SRS-00, chuyển từ Pha 1)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M3.1. Nền an toàn, tồn đọng Pha 2 và báo cáo chi phí; CMP-07 Bộ nối Claude |
| FR | FR-AIC-01, FR-AIC-02, FR-AIC-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-112, TSK-116 |
| Căn cứ thiết kế | Chờ chủ sản phẩm đặt `ANTHROPIC_API_KEY` trên máy Windows; chưa đặt thì chuyển tiếp và không chặn đóng đợt |
| Điều kiện hoàn thành | Trên máy Windows: lưu kết nối bằng khóa API, `testConnection` đạt, chạy một tác tử ngắn; SCR-17 hiện chi phí khác 0 theo bảng giá đã cấu hình; lệnh con của tác tử không thấy khóa. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-117` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tập lệnh phép thử: đọc khóa từ biến môi trường của máy, lưu kết nối qua API, kiểm tra kết nối, chạy tác tử review của một tài liệu nhỏ, đọc `getUsageReport`, chạy lệnh in môi trường trong phiên tác tử; ghi kết quả | `tools/dev/apikey-check.mjs`<br>`tools/dev/apikey-check.md` | Không | Chạy trên máy Windows có khóa: 4 bước đạt; không có khóa: tập lệnh dừng ở bước 1 với thông báo rõ |

### TSK-118

**Bộ chạy công cụ ngoài `tools.run` (API-09), chạy được `.cmd` trên Windows (cờ bảo mật 4 của review cổng 3)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-18 Bộ chạy công cụ ngoài |
| FR | FR-S5-10 |
| Mục thiết kế phải hiện thực | Thực thể: `ToolFinding`; Tích hợp: API-09 |
| Phụ thuộc | TSK-113 |
| Căn cứ thiết kế | Mục 9 của DDD-05 (API-09); DDD tổng quan mục 6 (bộ nối chỉ chạy lệnh có trong `tools.yaml`) |
| Điều kiện hoàn thành | `tools.run` chạy lệnh dạng danh sách tham số, thay `{ref}`, `{report}`, có thời gian chờ và dừng cả cây tiến trình; đọc kết quả theo mã thoát, SARIF, JUnit, JSON có ánh xạ ra `ToolFinding`; trên Windows chạy được `npm`, `npx`, `tsc`, `vitest`, `eslint` cài bằng npm mà không mở shell với chuỗi lệnh ghép; `cwd` thoát khỏi repo bị từ chối. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-118` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Gói `packages/core/tools`: `runTool(config, ref, reportPath)` với execa, danh sách tham số, thời gian chờ, dừng cả cây (như `guard.ts`), biến môi trường theo danh sách cho phép; trên Windows phân giải tệp `.cmd` của npm thành `node <tệp js>` đọc từ lớp vỏ, không phân giải được thì chạy qua `cmd.exe /d /s /c` với từng tham số được thoát theo quy tắc của cmd | `packages/core/tools/run.ts`<br>`packages/core/tools/run.test.ts`<br>`packages/core/tools/win-shim.ts`<br>`packages/core/tools/win-shim.test.ts`<br>`packages/core/tools/index.ts`<br>`packages/core/package.json` | BR-S5-23 | Test: tham số có dấu cách, dấu nháy, `&`, `|` truyền nguyên vẹn; quá thời gian chờ thì cả cây dừng và kết quả `not_run` |
| 2 | Bộ đọc kết quả: mã thoát; SARIF 2.1 (mức, tệp, dòng, quy tắc) với ngưỡng `highLevel`; JUnit (số test không đạt); JSON có ánh xạ (số khác biệt) | `packages/core/tools/results.ts`<br>`packages/core/tools/results.test.ts`<br>`packages/core/tools/__fixtures__/eslint.sarif`<br>`packages/core/tools/__fixtures__/vitest.junit.xml` | BR-S5-24 | Ví dụ SARIF có 1 phát hiện `warning`, `highLevel` = error thì đạt; đổi thành `error` thì không đạt |
| 3 | `sdlc doctor` kiểm các công cụ khai báo trong `tools.yaml` của dự án (có lệnh, phiên bản) | `packages/core/install/doctor.ts`<br>`packages/core/install/doctor.test.ts` | Không | Thiếu Semgrep thì doctor báo tên công cụ và loại kiểm tra bị ảnh hưởng |

### TSK-119

**Giai đoạn 5: kế hoạch, mục để lại, bản sửa đổi, TSK, bước thực hiện, cấu hình công cụ, kết quả kiểm tra**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-18, FR-S5-19 |
| Mục thiết kế phải hiện thực | Thực thể: `WorkPlan`, `DeferredItem`, `PlanRevision`, `Task`, `TaskStep`, `ToolConfig`, `TaskCheckResult` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đọc, ghi `plans/<đợt>.yaml`, `tasks/TSK-nnn.yaml`, `plans/<đợt>.revision.yaml`, `.sdlc/project/tools.yaml`, `checks/` đúng lược đồ DDD-05; đọc được nguyên trạng 111 TSK và 3 kế hoạch P0 đến P2 đang có trong repo; tệp sai lược đồ báo ERR-TRC-01 kèm tên tệp. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-119` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ của 7 thực thể theo mục 3.2 DDD-05 (độ dài, enum, `order` liên tục, `cwd` tương đối không thoát repo) | `packages/stages/s5/src/model.ts`<br>`packages/stages/s5/src/model.test.ts` | BR-S5-25 | Lược đồ nhận 111 tệp TSK hiện có, từ chối lớp sai và bước thiếu cách kiểm tra |
| 2 | `readS5Data` tại một commit, ghi với thứ tự khóa cố định; bộ nạp mã TSK hiện có (`task-codes.ts`) đọc thêm `frCodes`, `defCodes`, `cmp` từ lược đồ mới | `packages/stages/s5/src/store.ts`<br>`packages/stages/s5/src/store.test.ts`<br>`packages/stages/s5/src/task-codes.ts`<br>`packages/stages/s5/src/index.ts`<br>`packages/stages/s5/package.json` | Không | Đọc ghi khứ hồi giữ nguyên nội dung các tệp do `tools/plan/gen.py` sinh |

### TSK-120

**Cấu hình công cụ kiểm tra của dự án (SCR-56)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-10 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getToolConfig`, `saveToolConfig`, `testToolConfig`; Màn hình: SCR-56 |
| Phụ thuộc | TSK-118, TSK-119 |
| Điều kiện hoàn thành | SCR-56 lưu cấu hình 8 loại kiểm tra của SDLC-Studio (build, unit_test, lint, api_contract, migration, sast, secrets, dependencies) vào `tools.yaml` trong một commit; `cwd` thoát repo, lệnh rỗng bị từ chối; nút chạy thử một loại hiện kết quả. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-120` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Điểm cuối `getToolConfig`, `saveToolConfig` (quyền Người soạn, một commit, kiểm lược đồ); cấu hình mặc định cho dự án Node.js theo ADR-016 | `packages/stages/s5/src/tools-config.ts`<br>`packages/stages/s5/src/tools-config.test.ts`<br>`packages/stages/s5/src/routes.ts`<br>`packages/server/src/routes/stages.ts` | BR-S5-23 | Test hợp đồng đạt; lưu cấu hình thiếu loại Chặn thì cảnh báo |
| 2 | SCR-56: bảng loại kiểm tra, lệnh dạng danh sách tham số, cách đọc kết quả, tệp báo cáo, ngưỡng; chạy thử một loại | `packages/web/src/screens/s5/ToolConfig.tsx`<br>`packages/web/src/screens/s5/s5.test.tsx`<br>`packages/web/src/routes.tsx` | Không | Test giao diện đạt; axe 0 vi phạm |

### TSK-121

**Giai đoạn 5: bảng phủ thiết kế, duyệt kế hoạch, sửa, gộp, tách TSK, tiến độ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-01, FR-S5-02, FR-S5-17 đến 20, FR-S5-23 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-119 |
| Căn cứ thiết kế | Mục 5.1, 5.9 của DDD-05; `tools/plan/gen.py` là đáp án so sánh |
| Điều kiện hoàn thành | `planCoverage` trên kế hoạch P0 đến P3 cho cùng số mục, cùng tỷ lệ phủ như `tools/plan/gen.py`; duyệt kế hoạch thiếu TSK cho một FR trả ERR-S5-07, còn mục chưa phủ trả ERR-S5-08; gộp, tách TSK giữ quy tắc không cấp lại mã; `planProgress` đếm đúng theo lớp và mốc. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-121` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `planCoverage` theo BR-S5-26 dùng chỉ mục của CMP-03, `entities.yaml`, `openapi.yaml`; cảnh báo cỡ TSK theo BR-S5-27 | `packages/stages/s5/src/coverage.ts`<br>`packages/stages/s5/src/coverage.test.ts` | BR-S5-09, BR-S5-26, BR-S5-27 | Kết quả trên 4 đợt của SDLC-Studio bằng bảng phủ trong `docs/PLAN/PLAN-P*.md` |
| 2 | `approveWorkPlan` (hai nhóm kiểm tra, Kahn, một commit: người duyệt, trạng thái, TSK `new` sang `ready`, sinh lại `plans/<đợt>.md`); `saveWorkPlan`, `saveTasks` với gộp, tách, bỏ, cấp mã qua `allocateCode` | `packages/stages/s5/src/plan.ts`<br>`packages/stages/s5/src/plan.test.ts`<br>`packages/stages/s5/src/render.ts` | BR-S5-02, BR-S5-08, BR-S5-22, BR-S5-25 | Ví dụ của SRS-05: phụ thuộc vòng thì ERR-S5-07; mục chưa phủ thì ERR-S5-08 |
| 3 | `planProgress` theo lớp và theo mốc; TSK Sẵn sàng còn chờ phụ thuộc; số TSK cần rà lại | `packages/stages/s5/src/progress.ts`<br>`packages/stages/s5/src/progress.test.ts` | Không | Test với kế hoạch mẫu 6 TSK, 3 lớp, 2 mốc |

### TSK-122

**Giai đoạn 5: bản sửa đổi kế hoạch, dấu cần rà lại theo CR và theo thay đổi thiết kế**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-21, FR-S5-22 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-121 |
| Căn cứ thiết kế | Mục 5.8 của DDD-05 |
| Điều kiện hoàn thành | Mở bản sửa đổi không lý do trả ERR-S5-10; sửa trong bản sửa đổi chỉ ghi tệp nháp; duyệt tăng `version`, cấp mã TSK mới, gỡ dấu; hủy giữ `version`; CR được duyệt có mã trùng `frCodes` của TSK chưa nhận thì TSK mang dấu cần rà lại; đổi một mục thiết kế không qua CR cũng gắn dấu. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-122` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `openPlanRevision`, `cancelPlanRevision`, ghi nháp theo bảng quyền theo trạng thái TSK, duyệt bản sửa đổi qua `approveWorkPlan` | `packages/stages/s5/src/revision.ts`<br>`packages/stages/s5/src/revision.test.ts` | BR-S5-08 | TSK `accepted` sửa trong bản sửa đổi thì ERR-S5-10 |
| 2 | Lắng nghe `cr.approved` của CMP-10 để gắn `needsReview`; `checkDesignDrift` theo mã băm mục của CMP-03 và khối của `entities.yaml`, `openapi.yaml`; `confirmTaskReview` | `packages/stages/s5/src/drift.ts`<br>`packages/stages/s5/src/drift.test.ts`<br>`packages/core/change/events.ts` | Không | Test: CR có FR-S5-03 trong tác động gắn dấu cho TSK có FR-S5-03; đổi bảng thực thể `Task` gắn dấu cho TSK khai báo `Task` |

### TSK-123

**Tác tử lập kế hoạch (skill work-plan) và nạp kế hoạch P0 đến P3 của SDLC-Studio**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-01 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-121 |
| Điều kiện hoàn thành | Skill `work-plan` không chứa tên mô hình; tác tử ghi `plan.json`, CMP-25 kiểm lược đồ và mã rồi tạo kế hoạch Chưa duyệt; `sdlc plan import` đưa P0 đến P2 về trạng thái Đã nhận theo commit gộp của PR số 4, 5, 6 và P3 giữ trạng thái đã duyệt; SCR-53 mở được cả 4 đợt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-123` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `work-plan` và `AgentDefinition` loại `plan` (đầu vào, điều kiện trước cổng 3, 4 Đã ký, chỉ ghi `plan.json`); bộ chuyển `plan.json` thành tệp kế hoạch, cấp mã qua `counters.yaml` | `packages/stages/s5/skills/work-plan/SKILL.md`<br>`packages/stages/s5/src/agents.ts`<br>`packages/stages/s5/src/agents.test.ts`<br>`packages/server/src/agents.ts` | BR-S5-08, BR-S5-25 | Test với bộ nối giả: `plan.json` sai lược đồ thì lần chạy lỗi và không tạo tệp |
| 2 | Lệnh `sdlc plan import`: đặt `status = accepted`, `mergeCommit` cho TSK của P0, P1, P2 theo commit gộp của PR số 4, 5, 6 (đọc từ lịch sử git), sinh lại bản đọc; không đổi mã TSK | `packages/cli/src/commands/plan.ts`<br>`packages/stages/s5/src/import.ts`<br>`packages/stages/s5/src/import.test.ts` | Không | Chạy trên SDLC-Studio: 111 TSK Đã nhận, P3 Đã duyệt, `planCoverage` cả 4 đợt 100,0 % |

### TSK-124

**Điểm cuối kế hoạch triển khai của giai đoạn 5**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-01, FR-S5-02, FR-S5-15, FR-S5-17 đến 21, FR-S5-23 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listWorkPlans`, `getWorkPlan`, `saveWorkPlan`, `approveWorkPlan`, `openPlanRevision`, `cancelPlanRevision`, `listTasks`, `saveTasks` |
| Phụ thuộc | TSK-122 |
| Điều kiện hoàn thành | 8 điểm cuối đúng `openapi.yaml`, quyền theo mục 5.7 của DDD-05 (duyệt cần vai trò ký Trưởng nhóm kỹ thuật của cổng 5); test hợp đồng đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-124` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đăng ký 8 thao tác vào bảng đường của giai đoạn 5, kiểm quyền, trả mã lỗi theo mục 7 DDD tổng quan | `packages/stages/s5/src/routes.ts`<br>`packages/stages/s5/src/routes.test.ts`<br>`packages/server/src/routes/stages.ts` | Không | Test hợp đồng và test quyền đạt |

### TSK-125

**SCR-53: kế hoạch triển khai chi tiết và bảng TSK**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M3.2. Bộ chạy công cụ và kế hoạch triển khai trên sản phẩm; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-02, FR-S5-23 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-53 |
| Phụ thuộc | TSK-124 |
| Điều kiện hoàn thành | SCR-53 theo prototype: phần tổng quan, mốc, bảng TSK theo thứ tự tô-pô, sửa, gộp, tách khi Chưa duyệt, bảng phủ, tiến độ theo lớp và mốc, mở và duyệt bản sửa đổi; mở được kế hoạch P0 đến P3 của SDLC-Studio. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-125` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Phần tổng quan, mốc, bảng TSK (lọc theo trạng thái, lớp, mốc), bảng phủ và cảnh báo cỡ | `packages/web/src/screens/s5/WorkPlan.tsx`<br>`packages/web/src/screens/s5/s5.css`<br>`packages/web/src/api/s5.ts`<br>`packages/web/src/routes.tsx` | Không | Test giao diện với kế hoạch mẫu; axe 0 vi phạm |
| 2 | Sửa, gộp, tách, sắp lại TSK; bản sửa đổi (mở kèm lý do, hủy, duyệt); tiến độ theo lớp và mốc | `packages/web/src/screens/s5/TaskEditor.tsx`<br>`packages/web/src/screens/s5/PlanRevision.tsx`<br>`packages/web/src/screens/s5/s5.test.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test: gộp 2 TSK thì TSK bị gộp hiện Không áp dụng |

### TSK-126

**Giai đoạn 5: gói ngữ cảnh của TSK**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-03, FR-S5-14 |
| Mục thiết kế phải hiện thực | Thực thể: `ContextPack`, `ContextItem` |
| Phụ thuộc | TSK-119 |
| Căn cứ thiết kế | Mục 5.2 của DDD-05 |
| Điều kiện hoàn thành | Gói ngữ cảnh của một TSK SDLC-Studio có mục SRS của từng FR, BR, SCR, API, ERR liên kết, mục DDD của CMP, thực thể, điểm cuối, ADR; TSK có SCR có `tokens.json`, dòng `screens.yaml`, ảnh mặc định; không mục nào chứa bí mật; gói đóng băng khi giao. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-126` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `buildContextPack(task)` theo 5 bước của mục 5.2 qua chỉ mục CMP-03; thêm, bớt mục bằng tay ghi `source`; đóng băng khi giao, lập lại khi người dùng bấm | `packages/stages/s5/src/context.ts`<br>`packages/stages/s5/src/context.test.ts` | Không | Test trên TSK mẫu có FR, CMP, SCR: đủ 5 nhóm mục |

### TSK-127

**Giai đoạn 5: giao TSK cho tác tử code (API-08), nhánh và cây làm việc riêng, quy ước commit**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-04 đến 07, FR-S5-16 |
| Mục thiết kế phải hiện thực | Tích hợp: API-08 |
| Phụ thuộc | TSK-126, TSK-122, TSK-118, TSK-112, TSK-113 |
| Căn cứ thiết kế | Mục 5.3, 9 của DDD-05; skill `code-task` làm lần lượt từng bước và ghi bước làm khác kế hoạch |
| Điều kiện hoàn thành | Giao TSK kiểm đủ 5 điều kiện (ERR-S5-01, 02, 09, 05, ERR-AIC-01, 04); tạo `tsk/<mã>` và cây làm việc phụ; tác tử commit trên nhánh đó; commit sai quy ước hoặc chạm `docs/`, `.sdlc/` bị báo và TSK không sang Chờ nhận; nhiều TSK không phụ thuộc nhau chạy song song; lần giao lại đưa lý do trả lại vào đầu vào. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-127` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `code-task` (theo bước, unit test ghi mã BR, test ghi mã DEF, quy ước commit) và `AgentDefinition` loại `code`: phạm vi ghi là cây làm việc trừ `docs/`, `.sdlc/`; danh sách lệnh shell được phép của `p3-sec-git` | `packages/stages/s5/skills/code-task/SKILL.md`<br>`packages/stages/s5/src/agents.ts`<br>`packages/stages/s5/src/agents.test.ts` | BR-S5-01, BR-S5-03, BR-S5-04, BR-S5-06, BR-S5-07 | Skill không chứa tên mô hình; test với bộ nối giả đạt |
| 2 | `assignTask`: điều kiện trước theo thứ tự, nhánh và cây làm việc (dùng lại khi giao lại), chạy qua bộ điều phối không khóa một tác tử soạn, chuyển `in_progress` | `packages/stages/s5/src/assign.ts`<br>`packages/stages/s5/src/assign.test.ts`<br>`packages/core/agent/start.ts`<br>`packages/core/git/worktree.ts` | BR-S5-02, BR-S5-08, BR-S5-22, BR-S5-23 | Ví dụ SRS-05: giao khi phụ thuộc chưa nhận thì ERR-S5-02 |
| 3 | Sau phiên: kiểm commit theo quy ước (dòng đầu `<TSK>: `, dòng `Refs`), không chạm `docs/`, `.sdlc/`; TSK có DEF phải có tệp test chứa mã DEF; chạy kiểm tra và review rồi chuyển `awaiting_accept` | `packages/stages/s5/src/commit-rules.ts`<br>`packages/stages/s5/src/commit-rules.test.ts`<br>`packages/stages/s5/src/assign.ts` | BR-S5-01, BR-S5-07, BR-S5-21 | Test: commit thiếu `Refs` bị báo kèm mã commit |

### TSK-128

**Giai đoạn 5: 8 loại kiểm tra của TSK, kiểm thử hợp đồng API và đối chiếu mô hình dữ liệu**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-08 đến 10 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-118, TSK-119 |
| Căn cứ thiết kế | Mục 5.4 của DDD-05; ADR-016 (công cụ mặc định của dự án mẫu) |
| Điều kiện hoàn thành | `runTaskChecks` ghi một `TaskCheckResult` cho mỗi loại trên commit đầu nhánh TSK; trên SDLC-Studio: build, unit_test, lint, secrets đạt; api_contract so điểm cuối đăng ký với `openapi.yaml`; migration so lược đồ tệp YAML với `entities.yaml`; công cụ thiếu thì `not_run` và ERR-S5-05. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-128` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `runTaskChecks` qua `tools.run` trong cây làm việc của TSK, ghi `checks/<TSK>/<commit>.yaml` | `packages/stages/s5/src/checks-run.ts`<br>`packages/stages/s5/src/checks-run.test.ts` | BR-S5-23, BR-S5-24 | Ví dụ: lint có 1 phát hiện mức error thì `fail`; công cụ quá thời gian chờ thì `not_run` |
| 2 | Kiểm thử hợp đồng của dự án mẫu (`tools/checks/api-contract.mjs`: điểm cuối đăng ký trong máy chủ so với `openapi.yaml`, ra JSON có ánh xạ) và đối chiếu lược đồ tệp (`tools/checks/data-model.mjs`: lược đồ kiểm của lõi so với `entities.yaml`) | `tools/checks/api-contract.mjs`<br>`tools/checks/data-model.mjs`<br>`tools/checks/checks.test.ts` | BR-S5-03, BR-S5-04 | Trên SDLC-Studio cả hai ra 0 khác biệt; thêm một điểm cuối không có trong `openapi.yaml` thì ra 1 |

### TSK-129

**Giai đoạn 5: tác tử review TSK, nhận và gộp, trả lại, truy vết FR tới mã nguồn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-05, FR-S5-06, FR-S5-12, FR-S5-15 |
| Mục thiết kế phải hiện thực | Thực thể: `TaskReview`, `TaskFlag` |
| Phụ thuộc | TSK-127, TSK-128 |
| Căn cứ thiết kế | Mục 5.5, 5.6 của DDD-05 |
| Điều kiện hoàn thành | Nhận khi mọi loại Chặn `pass` trên đúng commit đầu nhánh, gộp bằng `git.mergeTask` với thông điệp `<TSK>: merge` và dòng `Refs` gom lại; xung đột thì hủy gộp và ERR-S5-04; trả lại không lý do là ERR-S5-03; `getCodeTrace` liệt kê TSK, tệp, test của mỗi FR từ lịch sử git. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-129` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `review-task` và tác tử `review` ghi `review.json` (điểm gắn cờ theo TSK, không commit) | `packages/stages/s5/skills/review-task/SKILL.md`<br>`packages/stages/s5/src/agents.ts` | BR-S5-06 | Test với bộ nối giả: điểm gắn cờ ghi vào kết quả của TSK |
| 2 | `git.mergeTask` (không chuyển nhánh của cây làm việc chính, hủy khi xung đột); `acceptTask`, `returnTask`; gỡ cây làm việc phụ và xóa nhánh khi nhận | `packages/core/git/merge.ts`<br>`packages/core/git/merge.test.ts`<br>`packages/stages/s5/src/accept.ts`<br>`packages/stages/s5/src/accept.test.ts` | BR-S5-05, BR-S5-23 | Ví dụ SRS-05: nhận khi còn kiểm tra Chặn không đạt thì ERR-S5-06; xung đột thì ERR-S5-04 và nhánh chính không đổi |
| 3 | `getCodeTrace(phase)` theo dòng `Sdlc-Task`, `Refs` và mã trong tệp test | `packages/stages/s5/src/code-trace.ts`<br>`packages/stages/s5/src/code-trace.test.ts` | Không | Repo thử có 2 TSK đã nhận: mỗi FR có đúng tệp và test |

### TSK-130

**Giai đoạn 5: 14 kiểm tra CHK-S5 và StagePack của cổng 5**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-06, FR-S5-07, FR-S5-17 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-129 |
| Căn cứ thiết kế | Mục 8 của DDD-05 |
| Điều kiện hoàn thành | 14 CHK-S5 đăng ký vào cổng 5 (máy chủ và dòng lệnh); bước thu thập chạy lại 8 loại kiểm tra trên commit đầu nhánh chính; tầng TSK trong CHK-COR-04. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-130` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | CHK-S5-01 đến 14 (bỏ commit chỉ đổi `docs/`, `.sdlc/` theo BR-S5-21; CHK-S5-13 dùng `planCoverage` chặt; CHK-S5-14 so tệp đã đổi với `steps[].files`) và bộ thu thập `task-checks` | `packages/stages/s5/src/checks.ts`<br>`packages/stages/s5/src/checks.test.ts`<br>`packages/stages/s5/src/pack.ts`<br>`packages/server/src/gate-engine.ts` | BR-S5-01, BR-S5-02, BR-S5-06, BR-S5-21, BR-S5-26 | Test: commit không có mã TSK bị CHK-S5-01 báo; test có `.skip(` bị CHK-S5-10 gắn cờ |

### TSK-131

**Điểm cuối TSK và truy vết mã nguồn của giai đoạn 5**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-03 đến 12, FR-S5-14 đến 16, FR-S5-19, FR-S5-22 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getTask`, `editContextPack`, `assignTask`, `runTaskChecks`, `acceptTask`, `returnTask`, `confirmTaskReview`, `getCodeTrace` |
| Phụ thuộc | TSK-129 |
| Điều kiện hoàn thành | 7 điểm cuối đúng `openapi.yaml`; giao và chạy kiểm tra là việc nền trả `runId`; quyền nhận, trả lại theo vai trò ký Lập trình viên hoặc Trưởng nhóm kỹ thuật của cổng 5. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-131` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đăng ký 7 thao tác, kiểm quyền, việc nền qua `RunManager` | `packages/stages/s5/src/routes.ts`<br>`packages/stages/s5/src/routes.test.ts` | Không | Test hợp đồng và test quyền đạt |

### TSK-132

**SCR-54 chi tiết TSK và SCR-55 truy vết FR tới mã nguồn**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M3.3. Giao TSK cho tác tử code, kiểm tra và nhận; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-11 đến 13 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-54, SCR-55 |
| Phụ thuộc | TSK-131 |
| Điều kiện hoàn thành | SCR-54 hiện trạng thái, bước, gói ngữ cảnh (thêm, bớt mục), tiến độ tác tử, thay đổi theo tệp, kết quả 8 kiểm tra, review, nút giao, nhận, trả lại, xác nhận đã rà, mở CR điền sẵn mã; SCR-55 mở được từ một FR và từ ma trận truy vết. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-132` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-54: phần đầu, bước, gói ngữ cảnh, tiến độ qua SSE, khác biệt theo tệp, kiểm tra, review, các nút theo trạng thái và quyền; mở SCR-16 với mã của TSK | `packages/web/src/screens/s5/TaskDetail.tsx`<br>`packages/web/src/screens/s5/s5b.test.tsx`<br>`packages/web/src/api/s5.ts` | Không | Test giao diện; axe 0 vi phạm |
| 2 | SCR-55 và liên kết từ SCR-11 (ma trận truy vết) | `packages/web/src/screens/s5/CodeTrace.tsx`<br>`packages/web/src/screens/TraceMatrix.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện; mở từ FR-S5-01 hiện đúng TSK |

### TSK-133

**Bộ gọi hệ thống được kiểm thử `http.callSut` (API-10) và đọc môi trường kiểm thử**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-20 Bộ gọi HTTP ra ngoài |
| FR | FR-S6-08 |
| Mục thiết kế phải hiện thực | Thực thể: `Environment`; Tích hợp: API-10 |
| Phụ thuộc | Không |
| Căn cứ thiết kế | Mục 9 của DDD-06; `environments.yaml` thuộc CMP-27 (Pha 4): đợt này chỉ đọc tệp viết tay, không có điểm cuối và SCR-65 |
| Điều kiện hoàn thành | `http.callSut` chỉ gọi địa chỉ gốc của môi trường đã chọn, thời gian chờ 30 giây, không gọi lại, lấy thông tin xác thực từ kho bí mật theo `secretRef` lúc gọi và che tiêu đề xác thực trong bằng chứng; đọc `environments.yaml` đúng lược đồ `Environment` của DDD-07. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-133` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `callSut(environment, request)` trong `packages/core/http`: kiểm nguồn gốc, thời gian chờ, che tiêu đề, bằng chứng yêu cầu và phản hồi | `packages/core/http/call-sut.ts`<br>`packages/core/http/call-sut.test.ts`<br>`packages/core/http/index.ts` | BR-S6-04 | Test: địa chỉ tuyệt đối khác nguồn gốc bị từ chối; tiêu đề `Authorization` không có trong bằng chứng |
| 2 | Bộ đọc `.sdlc/project/environments.yaml` (chỉ đọc) theo lược đồ `Environment` | `packages/core/project/environments.ts`<br>`packages/core/project/environments.test.ts` | Không | Tệp sai lược đồ báo ERR-TRC-01 |

### TSK-134

**Giai đoạn 6 phần thực thi: đợt SIT, kết quả TC, kết quả bước, DEF, lịch sử trạng thái, kết quả UAT**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-10, FR-S6-21 |
| Mục thiết kế phải hiện thực | Thực thể: `TestRun`, `TcResult`, `StepResult`, `Defect`, `StatusChange`, `UatResult` |
| Phụ thuộc | Không |
| Điều kiện hoàn thành | Đọc, ghi `runs/`, `defects/DEF-nnn.yaml`, `uat/`, `evidence/` đúng lược đồ DDD-06; DEF là một tầng của chỉ mục truy vết (liên kết lên TC và yêu cầu). Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-134` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu và lược đồ 6 thực thể; ghi với thứ tự khóa cố định; bộ nạp mã DEF cho chỉ mục | `packages/stages/s6/src/exec-model.ts`<br>`packages/stages/s6/src/exec-store.ts`<br>`packages/stages/s6/src/exec-store.test.ts`<br>`packages/stages/s6/src/defect-codes.ts`<br>`packages/stages/s6/src/index.ts` | BR-S6-02, BR-S6-04 | Đọc ghi khứ hồi; DEF thiếu `requirement` và không `outOfScope` bị lược đồ từ chối |

### TSK-135

**Giai đoạn 6: chạy đợt SIT, nhập kết quả thủ công, TC không ổn định, tỷ lệ đạt**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-08, FR-S6-09, FR-S6-17, FR-S6-21 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-134, TSK-133 |
| Căn cứ thiết kế | Mục 5.3, 5.4 của DDD-06 |
| Điều kiện hoàn thành | `startTestRun` kiểm bản build, môi trường (ERR-S6-01), kết nối 30 giây (ERR-S6-07), chạy nền: TC API diễn giải `scripts/api`, TC giao diện chạy Playwright qua CMP-19, TC thủ công `not_run`; `tcOutcome`, cờ không ổn định, tỷ lệ đạt đúng ví dụ của SRS-06. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-135` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `startTestRun` chạy nền qua `RunManager`, bằng chứng ở `evidence/SIT-nnn/<TC>/`; trình diễn giải `scripts/api/<TC>.yaml`; chạy `scripts/ui/<TC>.spec.ts` với `BASE_URL` | `packages/stages/s6/src/sit.ts`<br>`packages/stages/s6/src/sit.test.ts`<br>`packages/stages/s6/src/api-script.ts`<br>`packages/core/browser/run.ts` | BR-S6-04, BR-S6-24 | Test với máy chủ thử cục bộ: 1 TC API đạt, 1 TC API không đạt có bằng chứng |
| 2 | `tcOutcome`, TC không ổn định, `truncate1` cho tỷ lệ đạt; `saveManualResult` (ERR-S6-06) | `packages/stages/s6/src/outcome.ts`<br>`packages/stages/s6/src/outcome.test.ts` | BR-S6-23, BR-S6-24 | Ví dụ: truncate1(188, 200) = 94,0; pass, fail, pass, pass, pass trên cùng build thì pass |

### TSK-136

**Giai đoạn 6: tác tử viết kịch bản tự động (skill test-script)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-07 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-135 |
| Điều kiện hoàn thành | Tác tử `test-script` viết `scripts/ui/<TC>.spec.ts` và `scripts/api/<TC>.yaml` cho TC tự động của bộ đã duyệt, mỗi tệp ghi mã TC, commit theo TC; tệp giao diện nhập module khác `@playwright/test` bị loại. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-136` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Skill `test-script`, `AgentDefinition` (phạm vi ghi `docs/TEST/scripts`), quét câu lệnh `import`, `require` khi commit đơn vị | `packages/stages/s6/skills/test-script/SKILL.md`<br>`packages/stages/s6/src/agents.ts`<br>`packages/stages/s6/src/agents.test.ts`<br>`packages/stages/s6/src/script-scan.ts` | Không | Test với bộ nối giả: tệp nhập `fs` bị loại |

### TSK-137

**Giai đoạn 6: sổ lỗi, kiểm thử lại, UAT, biên bản nghiệm thu, lỗi lọt, CHK-S6 phần thực thi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-10 đến 16, FR-S6-20 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-135 |
| Căn cứ thiết kế | Mục 5.5, 5.6, 8 của DDD-06 |
| Điều kiện hoàn thành | DEF theo sơ đồ trạng thái (ERR-DOC-01, ERR-S6-03, 04, 05); sang Chờ kiểm thử lại thì tự chạy đợt SIT trên `fixBuild`; UAT chặn khi còn DEF Nghiêm trọng, Cao (ERR-S6-02); biên bản 5 mục sinh không qua tác tử; CHK-S6-03 đến 07, 09, 11 chạy trên dữ liệu thật. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-137` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `createDefect` (mức gợi ý theo BR-S6-25), `changeDefectStatus`, kiểm thử lại tự động, lỗi lọt theo BR-S6-22 | `packages/stages/s6/src/defects.ts`<br>`packages/stages/s6/src/defects.test.ts` | BR-S6-02, BR-S6-06, BR-S6-07, BR-S6-22, BR-S6-25 | Ví dụ SRS-06: đóng DEF khi TC chưa đạt trên `fixBuild` thì ERR-S6-04 |
| 2 | Kịch bản UAT theo UC từ `kich-ban-uat`; `startUat`, `saveUatResult`; `composeAcceptanceReport` 5 mục, một commit, xuất DOCX qua trình xuất bản | `packages/stages/s6/src/uat.ts`<br>`packages/stages/s6/src/uat.test.ts`<br>`packages/stages/s6/src/acceptance.ts`<br>`packages/stages/s6/src/acceptance.test.ts` | BR-S6-03 | Còn 1 DEF Cao chưa đóng thì ERR-S6-02 |
| 3 | Phần thực thi của CHK-S6 (03 đến 07, 09, 11) và bộ thu thập kết quả theo bản build ghi ở biên bản | `packages/stages/s6/src/checks.ts`<br>`packages/stages/s6/src/checks.test.ts` | BR-S6-03, BR-S6-23 | Test: TC Bắt buộc `not_run` trên bản build nộp cổng bị CHK-S6-03 báo |

### TSK-138

**Điểm cuối thực thi của giai đoạn 6**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | API; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-08 đến 17, FR-S6-20, FR-S6-21 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listTestRuns`, `startTestRun`, `getTestRun`, `saveManualResult`, `listDefects`, `createDefect`, `changeDefectStatus`, `listUatResults`, `startUat`, `saveUatResult`, `composeAcceptanceReport` |
| Phụ thuộc | TSK-137 |
| Điều kiện hoàn thành | 11 điểm cuối đúng `openapi.yaml`; quyền theo mục 5.7 DDD-06 (Hoãn cần vai trò ký Trưởng nhóm kiểm thử, ghi UAT cần vai trò Người dùng nghiệp vụ); test hợp đồng đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-138` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đăng ký 11 thao tác vào bảng đường của giai đoạn 6, kiểm quyền | `packages/stages/s6/src/routes.ts`<br>`packages/stages/s6/src/routes.test.ts`<br>`packages/server/src/routes/stages.ts` | Không | Test hợp đồng và test quyền đạt |

### TSK-139

**SCR-60 đến SCR-64: đợt SIT, nhập kết quả thủ công, sổ lỗi, phiên UAT, biên bản nghiệm thu**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M3.4. Đợt SIT, sổ lỗi, UAT và biên bản nghiệm thu; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-08 đến 10, FR-S6-14, FR-S6-15 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-60, SCR-61, SCR-62, SCR-63, SCR-64 |
| Phụ thuộc | TSK-138 |
| Điều kiện hoàn thành | 5 màn hình theo prototype; từ bước UAT Không đạt mở biểu mẫu DEF đã điền `uatStep`; SCR-59 thêm lại liên kết "Mở đợt chạy SIT" (CR số 14 điểm 32). Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-139` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-60, SCR-61: chọn bản build, môi trường, tiến độ qua SSE, kết quả theo TC và FR, bằng chứng, TC không ổn định, tỷ lệ đạt; nhập kết quả từng bước | `packages/web/src/screens/s6/TestRun.tsx`<br>`packages/web/src/screens/s6/ManualResult.tsx`<br>`packages/web/src/screens/s6/s6b.test.tsx`<br>`packages/web/src/api/s6.ts` | Không | Test giao diện; axe 0 vi phạm |
| 2 | SCR-62, SCR-63, SCR-64: sổ lỗi và chi tiết DEF, phiên UAT, biên bản; liên kết từ SCR-59 | `packages/web/src/screens/s6/Defects.tsx`<br>`packages/web/src/screens/s6/Uat.tsx`<br>`packages/web/src/screens/s6/Acceptance.tsx`<br>`packages/web/src/screens/s6/Coverage.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện; axe 0 vi phạm |

### TSK-140

**Test giao diện đầu cuối của giai đoạn 5, 6 và báo cáo chi phí; chụp lại prototype của màn hình mới**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M3.5. Đóng Pha 3; CMP-16 Giao diện web |
| FR | FR-AIC-09, FR-S5-11, FR-S6-08 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-125, TSK-132, TSK-139, TSK-120 |
| Điều kiện hoàn thành | Playwright (Chromium, Edge) có luồng UC-15.1 đến 15.5, UC-16.2 đến 16.5 và SCR-17 trên dự án thử; Edge đạt với thời gian chờ mặc định. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-140` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `s5.spec.ts`, `s6-exec.spec.ts`, `usage.spec.ts` với dự án thử và bộ nối Claude giả | `packages/web/e2e/s5.spec.ts`<br>`packages/web/e2e/s6-exec.spec.ts`<br>`packages/web/e2e/usage.spec.ts`<br>`packages/web/e2e/fixtures.ts` | Không | Chromium và Edge đạt trên máy đám mây và máy Windows |

### TSK-141

**Đóng Pha 3: dự án mẫu chạy giai đoạn 5, 6 trên sản phẩm, cổng 5 và 6, dọn tập lệnh cũ**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M3.5. Đóng Pha 3; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-04, FR-S5-17, FR-S6-15 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-140, TSK-130, TSK-136 |
| Căn cứ thiết kế | CR số 14 điểm 44 (bỏ `tools/tsd-ddd/gen.py`, `spec/*.txt`); `tools/plan/design.py` chuyển sang đọc `docs/DDD/_data` |
| Điều kiện hoàn thành | Trên SDLC-Studio: ít nhất một TSK của P3 giao qua sản phẩm, qua 8 kiểm tra và được nhận; một đợt SIT trên bản build của Studio (môi trường SIT là phiên `sdlc serve` thứ hai), UAT một UC, biên bản nghiệm thu; cổng 5 và cổng 6 nộp, review, ký trên sản phẩm; `tools/plan` đọc `_data` và `tools/tsd-ddd` cũ được bỏ; biên bản `tools/dev/p3-acceptance.md`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-141` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `tools/plan/design.py` đọc `docs/DDD/_data/entities.yaml`, `endpoints.yaml`; bỏ `tools/tsd-ddd/gen.py`, `spec/*.txt`; `gen.py --check` vẫn đạt | `tools/plan/design.py`<br>`tools/tsd-ddd/README.md` | Không | `python3 tools/plan/gen.py --check` đạt mọi kiểm tra |
| 2 | Chạy giai đoạn 5, 6 của SDLC-Studio trên sản phẩm theo kịch bản và ghi biên bản (số TSK giao qua sản phẩm, kết quả kiểm tra, chi phí theo SCR-17, số cờ review của cổng 5, 6) | `tools/dev/p3-acceptance.md`<br>`tools/dev/sit-env.mjs` | Không | Cổng 5 và cổng 6 ở Đã ký trên bản sao; biên bản đủ số liệu |

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 68 mục, được phủ 68 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại | Có TSK ở đợt sau |
|---|---|---|---|---|---|
| Thực thể | 22 | 18 | 4 | 0 | 0 |
| Điểm cuối | 33 | 31 | 0 | 0 | 2 |
| Màn hình | 10 | 10 | 0 | 0 | 0 |
| Tích hợp | 3 | 3 | 0 | 0 | 0 |

| Loại | Mục thiết kế | TSK hiện thực | Ghi chú |
|---|---|---|---|
| Thực thể | `AgentRun` (Lần chạy tác tử) | Không | Đã có TSK ở đợt trước: TSK-052 |
| Thực thể | `ContextItem` (Mục của gói ngữ cảnh) | TSK-126 |  |
| Thực thể | `ContextPack` (Gói ngữ cảnh) | TSK-126 |  |
| Thực thể | `Defect` (DEF) | TSK-134 |  |
| Thực thể | `DeferredItem` (Mục thiết kế để lại) | TSK-119 |  |
| Thực thể | `Document` (Tài liệu) | Không | Đã có TSK ở đợt trước: TSK-007 |
| Thực thể | `PlanRevision` (Bản sửa đổi kế hoạch) | TSK-119 |  |
| Thực thể | `RunUnit` (Đơn vị của lần chạy) | Không | Đã có TSK ở đợt trước: TSK-052 |
| Thực thể | `StatusChange` (Thay đổi trạng thái) | TSK-134 |  |
| Thực thể | `StepResult` (Kết quả một bước) | TSK-134 |  |
| Thực thể | `Task` (TSK) | TSK-119 |  |
| Thực thể | `TaskCheckResult` (Kết quả kiểm tra của TSK) | TSK-119 |  |
| Thực thể | `TaskFlag` (Điểm gắn cờ của review TSK) | TSK-129 |  |
| Thực thể | `TaskReview` (Kết quả review của TSK) | TSK-129 |  |
| Thực thể | `TaskStep` (Bước thực hiện) | TSK-119 |  |
| Thực thể | `TcResult` (Kết quả TC) | TSK-134 |  |
| Thực thể | `TestRun` (Đợt chạy SIT) | TSK-134 |  |
| Thực thể | `ToolConfig` (Cấu hình công cụ kiểm tra) | TSK-119 |  |
| Thực thể | `ToolFinding` (Phát hiện của công cụ) | TSK-118 |  |
| Thực thể | `UatResult` (Kết quả UAT) | TSK-134 |  |
| Thực thể | `User` (Người dùng) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Thực thể | `WorkPlan` (Kế hoạch công việc) | TSK-119 |  |
| Điểm cuối | `getUsageReport` | TSK-116 |  |
| Điểm cuối | `listWorkPlans` | TSK-124 |  |
| Điểm cuối | `getWorkPlan` | TSK-124 |  |
| Điểm cuối | `saveWorkPlan` | TSK-124 |  |
| Điểm cuối | `approveWorkPlan` | TSK-124 |  |
| Điểm cuối | `openPlanRevision` | TSK-124 |  |
| Điểm cuối | `cancelPlanRevision` | TSK-124 |  |
| Điểm cuối | `listTasks` | TSK-124 |  |
| Điểm cuối | `saveTasks` | TSK-124 |  |
| Điểm cuối | `getTask` | TSK-131 |  |
| Điểm cuối | `editContextPack` | TSK-131 |  |
| Điểm cuối | `assignTask` | TSK-131 |  |
| Điểm cuối | `runTaskChecks` | TSK-131 |  |
| Điểm cuối | `acceptTask` | TSK-131 |  |
| Điểm cuối | `returnTask` | TSK-131 |  |
| Điểm cuối | `confirmTaskReview` | TSK-131 |  |
| Điểm cuối | `getCodeTrace` | TSK-131 |  |
| Điểm cuối | `getToolConfig` | TSK-120 |  |
| Điểm cuối | `saveToolConfig` | TSK-120 |  |
| Điểm cuối | `testToolConfig` | TSK-120 |  |
| Điểm cuối | `listTestRuns` | TSK-138 |  |
| Điểm cuối | `startTestRun` | TSK-138 |  |
| Điểm cuối | `getTestRun` | TSK-138 |  |
| Điểm cuối | `saveManualResult` | TSK-138 |  |
| Điểm cuối | `listDefects` | TSK-138 |  |
| Điểm cuối | `createDefect` | TSK-138 |  |
| Điểm cuối | `changeDefectStatus` | TSK-138 |  |
| Điểm cuối | `listUatResults` | TSK-138 |  |
| Điểm cuối | `startUat` | TSK-138 |  |
| Điểm cuối | `saveUatResult` | TSK-138 |  |
| Điểm cuối | `composeAcceptanceReport` | TSK-138 |  |
| Điểm cuối | `uploadEvidence` | Không | Có TSK ở đợt sau: TSK-146 |
| Điểm cuối | `downloadEvidence` | Không | Có TSK ở đợt sau: TSK-146 |
| Màn hình | SCR-17 Báo cáo thời gian và chi phí | TSK-116 |  |
| Màn hình | SCR-53 Kế hoạch triển khai chi tiết và bảng TSK | TSK-125 |  |
| Màn hình | SCR-54 Chi tiết TSK | TSK-132 |  |
| Màn hình | SCR-55 Truy vết FR tới mã nguồn | TSK-132 |  |
| Màn hình | SCR-56 Cấu hình công cụ kiểm tra | TSK-120 |  |
| Màn hình | SCR-60 Đợt chạy SIT | TSK-139 |  |
| Màn hình | SCR-61 Nhập kết quả thủ công | TSK-139 |  |
| Màn hình | SCR-62 Sổ lỗi và chi tiết DEF | TSK-139 |  |
| Màn hình | SCR-63 Phiên UAT | TSK-139 |  |
| Màn hình | SCR-64 Biên bản nghiệm thu | TSK-139 |  |
| Tích hợp | API-08 Tác tử code trên Claude | TSK-127 |  |
| Tích hợp | API-09 Công cụ kiểm tra của dự án | TSK-118 |  |
| Tích hợp | API-10 Hệ thống được kiểm thử ở môi trường SIT | TSK-133 |  |

## 7. Mục thiết kế để lại

Không có.

## 8. Rủi ro và giả định

(1) Cách giấu khóa API khỏi lệnh con phụ thuộc tính năng của Claude Code (biến tẩy môi trường hoặc `apiKeyHelper`): chọn bằng phép thử, không theo tài liệu; không cách nào đạt thì chặn chạy tác tử code với khóa API và ghi vào CR. (2) Công cụ mặc định của dự án mẫu (Semgrep, OSV-Scanner, Gitleaks) chưa có trên máy Windows của chủ sản phẩm: `sdlc doctor` báo thiếu, cấu hình mặc định cho phép tắt từng loại kèm lý do; kiểm tra loại Chặn bị tắt thì TSK không nhận được (BR-S5-23). (3) Tác tử code chạy lâu và tốn token: giao TSK thử nhỏ trước; báo cáo chi phí (M3.1) có trước khi giao TSK thật. (4) Phép thử khóa API phụ thuộc chủ sản phẩm đặt `ANTHROPIC_API_KEY`; chưa đặt thì chuyển tiếp như Pha 1, Pha 2 và không chặn đóng đợt. Giả định: Pha 2 đã đóng (PR số 6 gộp ngày 01/12/2026); số điểm ước lượng theo cách của P0 đến P2.

## 9. Lịch sử bản sửa đổi

| Số bản | Ngày | Lý do | Người duyệt | TSK thay đổi |
|---|---|---|---|---|
| 1 | 02/12/2026 | Lập lần đầu | Huy, 02/12/2026 | TSK-112 đến TSK-141 |
