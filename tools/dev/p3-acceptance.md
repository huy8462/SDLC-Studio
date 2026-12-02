# Biên bản đóng Pha 3

TSK-141. Điều kiện kết thúc Pha 3 (mốc M3.5 của [PLAN-P3](../../docs/PLAN/PLAN-P3.md)): cổng 5 và cổng 6 của
SDLC-Studio ký trên sản phẩm; ít nhất một TSK của đợt giao qua sản phẩm và được nhận. Chỗ lệch tài liệu
đã ký ở [CR-015](../../docs/CR/CR-015-ket-qua-pha-3.md).

Mục 1, 2 là phần làm trên máy đám mây của phiên phát triển (02/12/2026). Hai điều kiện kết thúc cần
Claude thật và các công cụ quét chỉ có trên máy chủ sản phẩm, nên làm trong buổi test Windows (mục 3).

## 1. Phần làm trên máy đám mây

### 1.1. Nộp cổng 5 không có tài liệu

Giai đoạn 5 không có loại tài liệu nào (nội dung của cổng là mã nguồn), nên trước TSK-141 cổng 5 không
nộp được (`submitGate` đòi ít nhất một tài liệu). Nay cổng của giai đoạn không có loại tài liệu nộp được
với danh sách rỗng; cổng khác vẫn báo SYS-02. Lược đồ `Submission` và DDD-00 mục 3.2 sửa theo (điểm 97
của CR-015). Kiểm bằng `core/gate/submit.test.ts`, `StageWorkspace.test.tsx` và luồng e2e thứ hai của
`s5.spec.ts` (nộp từ SCR-06, kết quả CHK-S5 trên SCR-10).

### 1.2. Chạy thử cổng 5, cổng 6 trên bản sao của repo

Bản sao của nhánh tại commit bcab3ac, chưa tạo dự án, chưa có `tools.yaml`. Chạy `sdlc collect 5`, rồi
`sdlc gate 5`, `sdlc gate 6`.

| Cổng | Kết quả | Giải thích |
|---|---|---|
| 5 | CHK-COR-01 đến 08, CHK-S5-02, 09, 13 đạt | |
| 5 | CHK-S5-01: 159 vi phạm | Bản sao chưa có commit `project.create` nên CHK-S5-01 xét cả lịch sử. Commit của Pha 0 đến Pha 2 có mã FR ở dòng đầu nhưng chưa có dòng `Refs` (quy ước BR-S5-01 áp dụng từ Pha 3). Trên dự án tạo trong sản phẩm, mốc là commit `project.create` hoặc lần ký cổng 5 gần nhất, nên lịch sử cũ không bị tính |
| 5 | CHK-S5-03 đến 08: chưa chạy | Bản sao chưa có cấu hình công cụ (ERR-S5-05). Chạy riêng trên repo: `api-contract.mjs` 0 khác biệt (34 điểm cuối của đặc tả thuộc Pha 4 trở đi chưa đăng ký), `data-model.mjs` 0 khác biệt; build, lint, unit test đạt (mục 2). Semgrep, Gitleaks, OSV-Scanner không có trên máy đám mây |
| 6 | CHK-COR đạt; CHK-S6-01 đến 07 không đạt | Repo chưa có bộ TC của chính SDLC Studio (`docs/TEST`); bộ TC sinh bằng tác tử `test-design` với Claude thật (mục 3) |

Lỗi tìm được khi chạy thử: quét bí mật chưa cấu hình được báo là "phát hiện thông tin bí mật" (chi tiết
bị che như khi có bí mật thật). Đã sửa: chỉ che khi kết quả là Không đạt; chưa chạy thì báo lý do.

### 1.3. Môi trường SIT

`tools/dev/sit-env.mjs` dựng môi trường SIT cho dự án mẫu: phiên `sdlc serve` thứ hai từ bản build hiện
tại, thư mục dữ liệu tạm riêng, cổng 4690. Có `--repo` thì ghi môi trường `sit-studio` loại `sit` vào
`.sdlc/project/environments.yaml` của repo đó và commit. Luồng e2e `s6-exec.spec.ts` dùng chính máy chủ của
luồng làm môi trường SIT.

## 2. Tiêu chí chấp nhận trên máy đám mây

Máy Linux, Node.js 24. Bộ unit test và bộ test giao diện: số liệu lần chạy cuối ở báo cáo gói duyệt. Bộ test
giao diện (Playwright, Chromium) có thêm `s5.spec.ts` (2 luồng), `s6-exec.spec.ts`, `usage.spec.ts`, kiểm axe
trên SCR-17, 53 đến 64.

| Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|
| SRS-05, 1. Kế hoạch TSK phủ 100 % FR của đợt | Kế hoạch P0 đến P3 nạp vào sản phẩm (`sdlc plan import`), bảng phủ thiết kế 100,0 % (`plan.test.ts`, e2e `s5.spec.ts`) | Đạt |
| SRS-05, 2. Một TSK do tác tử code làm, qua đủ kiểm tra Chặn, không dán tài liệu tay | Gói ngữ cảnh, giao, kiểm tra, nhận có test với phiên giả (`context.test.ts`, `assign.test.ts`, `accept.test.ts`); e2e kiểm Giao việc bị từ chối kèm mã lỗi | Đạt phần tất định; TSK thật ở mục 3 |
| SRS-05, 3. Commit không mã FR, API lệch đặc tả, khóa bí mật: đúng 3 vi phạm | CHK-S5-01 (`checks.test.ts` BR-S5-01), CHK-S5-05 (`api-contract.mjs`), CHK-S5-08 (`checkViolations` với quét bí mật) | Đạt từng phần; cả ba cùng lúc cần Gitleaks (mục 3) |
| SRS-05, 4. Từ FR tới tệp mã và unit test trong tối đa 2 lần bấm | `accept.test.ts` "truy vết FR tới mã nguồn"; SCR-55 trong e2e `s5.spec.ts` | Đạt |
| SRS-05, 5. Unit test không đạt thì nhận bị từ chối ERR-S5-06, nhánh chính không đổi | `accept.test.ts` "Ví dụ SRS-05" | Đạt |
| SRS-05, 6. Commit chỉ đổi `docs` không bị CHK-S5-01 tính | `checks.test.ts` "BR-S5-21" | Đạt |
| SRS-05, 7. TSK sửa DEF thiếu test ghi mã DEF không nhận được | `assign.test.ts` "TSK có DEF cần tệp test đổi chứa mã DEF" | Đạt |
| SRS-05, 8. Kế hoạch thiếu phủ bị từ chối ERR-S5-08 với đúng 2 mục | `plan.test.ts` "duyệt: nhóm 1 (ERR-S5-07) trước nhóm 2 (ERR-S5-08)" | Đạt |
| SRS-05, 9. TSK không có bước không giao được (ERR-S5-09); đầu vào có đủ bước theo thứ tự | `assign.test.ts` "theo thứ tự: … thiếu bước … ERR-S5-09"; `assignInput` ghi các bước theo thứ tự (`assign.test.ts`) | Đạt |
| SRS-05, 10. Bản sửa đổi thêm 1 TSK; CR làm TSK chưa nhận mang dấu cần rà lại | `revision.test.ts`; dấu cần rà lại theo CR và theo thay đổi thiết kế (`drift.test.ts`) | Đạt; mở và duyệt bản sửa đổi trên web ở mục 3 |
| SRS-06, 2. Kịch bản tự động chạy trên bản build, lưu bằng chứng từng TC | `sit.test.ts` "BR-S6-04" (TC API đạt, không đạt có bằng chứng); tác tử `test-script` với phiên giả (`agents.test.ts`) | Đạt phần tất định; kịch bản do Claude viết ở mục 3 |
| SRS-06, 3. Bản build cài sẵn lỗi một BR: SIT phát hiện, DEF ghi đúng mã BR | DEF điền sẵn mã yêu cầu từ TC không đạt (`exec-flow.test.ts`, e2e `s6-exec.spec.ts`) | Đạt từng phần; bản build cài lỗi ở mục 3 |
| SRS-06, 4. FR không TC, DEF không mã yêu cầu, DEF Cao chưa đóng: đúng 3 vi phạm | `exec-checks.test.ts` "tiêu chí chấp nhận 4" | Đạt |
| SRS-06, 5. Biên bản nghiệm thu xuất DOCX hai ngôn ngữ | Biên bản là tài liệu TEST, xuất DOCX theo đường xuất chung (`export.spec.ts`); bản tiếng Anh do tác tử dịch | Chờ mục 3 |
| SRS-06, 6. Ví dụ BR-S6-21, BR-S6-24 | `rules.test.ts`; `outcome.test.ts` "truncate1(188, 200) = 94,0" | Đạt |
| SRS-06, 7. Bắt đầu UAT khi còn DEF Cao Đang sửa: ERR-S6-02 | `exec-flow.test.ts` "tiêu chí chấp nhận 7" | Đạt |
| SRS-06, 8. Đổi bản build sau SIT làm CHK-S6-03 không đạt tới khi chạy lại | `exec-checks.test.ts` "tiêu chí chấp nhận 8" | Đạt |
| SRS-06, 9. Phần SIT bị từ chối ERR-GAT-01 khi cổng 5 chưa mở | `agents.test.ts` "điều kiện trước: cổng 5 Đã ký"; đợt SIT kiểm cổng 5 (`sit.test.ts`) | Đạt |

## 3. Buổi test trên máy chủ sản phẩm (Windows)

Chạy trên bản sao mới trong `%TEMP%` của nhánh, đăng nhập Claude thuê bao. Ghi kết quả vào
`tools/dev/p3-windows-ketqua.md` theo mẫu của Pha 2.

1. **Build và test.** `npm ci`, `npm run build`, `npx vitest run`, `npm run lint`, `npm run licenses`;
   `E2E_BROWSERS=chromium,msedge npx playwright test -c packages/web/e2e/playwright.config.ts --trace off`.
2. **Dự án trên bản sao.** `sdlc serve`, tạo dự án SDLC-STUDIO trên bản sao (commit `project.create` là mốc
   của CHK-S5-01), kết nối Claude. Duyệt bộ quy chuẩn trên SCR-47; nộp, review, ký cổng 1 đến 4 như Pha 2.
   Nộp lại cổng 4 chụp lại ảnh SCR (SCR-51) trên commit nội dung hiện tại.
3. **Công cụ kiểm tra.** Cài Semgrep, Gitleaks, OSV-Scanner nếu chưa có; mở SCR-56, lưu cấu hình theo
   `tools/dev/tools.sdlc-studio.yaml`; "Thử chạy" từng loại.
4. **Một TSK qua sản phẩm (UC-15.2 đến 15.5).** `sdlc plan import` kế hoạch P0 đến P3 nếu bản sao chưa có.
   Trên SCR-53 mở bản sửa đổi của P3, thêm một TSK nhỏ còn mở (đề xuất: trường Tiêu đề của DEF như prototype
   SCR-62, điểm 94 của CR-015), duyệt bản sửa đổi; giao TSK cho tác tử code trên SCR-54; 8 kiểm tra Chặn
   chạy; nhận (hoặc trả lại rồi giao lại). Ghi số lần chạy, thời gian, token.
5. **Cổng 5.** `sdlc collect 5`; nộp cổng 5 từ SCR-06 (không có tài liệu); review; ký. Kiểm tiêu chí 3
   của SRS-05 trên một nhánh thử: 1 commit không mã FR, 1 API lệch, 1 khóa giả, đúng 3 vi phạm.
6. **Thiết kế test và SIT.** Chạy tác tử `test-design` sinh bộ TC của SDLC Studio, duyệt trên SCR-57; tác
   tử `test-script` viết kịch bản cho TC tự động. `node tools/dev/sit-env.mjs --repo <bản sao>` dựng
   môi trường `sit-studio`; trên SCR-60 chạy một đợt SIT trên bản build của bản sao; nhập kết quả thủ công
   (SCR-61), ghi DEF (SCR-62), kiểm thử lại. Tùy chọn: bản build cài sẵn lỗi một BR (tiêu chí 3 SRS-06).
7. **UAT và nghiệm thu.** UAT một UC trên SCR-63; lập biên bản nghiệm thu trên SCR-64; dịch sang tiếng
   Anh; xuất DOCX hai ngôn ngữ (tiêu chí 5 SRS-06).
8. **Cổng 6.** `sdlc collect 6`; nộp cổng 6, review, ký.
9. **Phép thử khóa API** (tiêu chí 7 của SRS-00, TSK-117): chỉ khi chủ sản phẩm đã đặt `ANTHROPIC_API_KEY`;
   chưa đặt thì chuyển tiếp như Pha 2.

Sau buổi test: `sdlc plan import --accept P3=#<số PR>` để P3 Đã nhận.

## 4. Kết quả buổi test Windows (02/12/2026)

Chi tiết ở [`p3-windows-ketqua.md`](p3-windows-ketqua.md) và mục 8 của CR-015.

| Điều kiện kết thúc của M3.5 | Kết quả |
|---|---|
| Ít nhất một TSK của đợt giao qua sản phẩm và được nhận | Đạt: TSK-142 (trường Tiêu đề của DEF), 2 lần giao, 8/8 kiểm tra Chặn, nhận và gộp |
| Cổng 5 ký trên sản phẩm | Đạt: Đã ký ở lần nộp 4 |
| Cổng 6 ký trên sản phẩm | Chưa: CHK-S6-03 (355 TC Bắt buộc chưa chạy), CHK-S6-07 (56 UC chưa có UAT). Chủ sản phẩm chọn đóng Pha 3 và dời cổng 6 sang Pha 4 |

Tiêu chí còn "Chờ mục 3" ở mục 2: SRS-05 tiêu chí 3 đạt (CHK-S5-01, 05, 08 mỗi kiểm tra 1 vi phạm, kèm
CHK-S5-04, điểm 115 của CR-015); SRS-06 tiêu chí 5 đạt (biên bản xuất DOCX vi và en); SRS-06 tiêu chí 2, 3
chuyển Pha 4 cùng cổng 6 (kịch bản chạy được sau khi sửa đăng nhập, L14).
