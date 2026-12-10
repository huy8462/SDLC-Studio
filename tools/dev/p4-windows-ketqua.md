# Kết quả test Windows đóng Pha 4 (mục 3 của p4-acceptance.md)

Bản ghi đã đóng ngày 10/12/2026. Người chạy: Claude (Tiểu muội) trên máy Windows Server 2022 của Huy qua Remote Control. Dự án mẫu: `C:\SDLC Studio\git\du-an-mau-p4`, chạy bằng mã `git\pha4` (11d0d52 cộng các sửa ghi ở CR số 17 của dự án mẫu; trên nhánh pha các sửa này là commit 4a0dc04 đến 0d38159). Tóm tắt và điểm mở: mục 9 của `docs/CR/CR-016-ket-qua-pha-4.md`.

## Bước 1 và chuẩn bị (08/12/2026)

- Build, lint, giấy phép, unit đạt; e2e Chromium và Edge đạt sau các bản sửa e2e trên Windows (commit 7fce77f đến 11d0d52: tách đường dẫn trong scan.test, làm nóng tài liệu, k6 giả có `.cmd`, chờ danh sách môi trường trên SCR-78, getTask dùng bộ đệm).
- Cài k6 2.4.0, Java Temurin 21, ZAP 2.17.1 (đã kiểm SHA-256). Dự án mẫu khôi phục từ `du-an-mau-p4.bundle` (da6eaef), mã đồng bộ tới 11d0d52.
- Cổng 5 lần nộp 5 (08/12): 6 CHK Chặn không đạt vì thiết kế, kế hoạch của dự án mẫu cũ hơn mã. Huy chọn "Đồng bộ cả thiết kế và kế hoạch" (CR số 17 của dự án mẫu); việc chép DDD làm hồ sơ ký cổng 3 hết hiệu lực (BR-COR-04). Cổng 3 nộp lại lần 3, 4 không đạt CHK-COR-03 (mã DEF-P4 rồi mã CR-016 chưa khai báo); Huy chọn đổi thành "CR số 16" dạng văn bản; lần 5 đạt.

## Cổng 3: Tiểu muội ký thay Huy

- Lần nộp 5 (commit dự án mẫu `5a3f814`, DDD-00 0.11, DDD-03 0.2, DDD-04 0.4, DDD-08 0.3) nộp dưới tên Huy: **mọi CHK Chặn đạt**.
- Review thật: run `R20261208-175510-0z63`, thuê bao, mô hình `claude-opus-5-5`, 17:55:20 đến 18:00:58 UTC ngày 08/12/2026 (5 phút 38 giây). Token vào 4.390.690, ra 31.542. **23 cờ.**
- **Ký thay.** Huy chọn trên thẻ quyết định lúc 00:40 UTC ngày 09/12/2026: "Tiểu muội ký thay qua API". Tiểu muội đặt cả 23 cờ là `accepted` (PUT `.../gates/3/submissions/5/flags/{1..23}`), rồi ký qua API dưới tên **huy**, vai **Kiến trúc sư trưởng**, lúc 03:24:20 UTC ngày 09/12/2026. Ghi chú chữ ký: "Chấp nhận 23 cờ, xử lý ở Pha 5 (CR-016 mục 9); Tiểu muội ký thay theo lựa chọn của Huy 09/12/2026". Lưu vết dự án ghi Huy là người ký (commit `d1ac468`); **người thao tác thật là Tiểu muội**, không phải Huy.
- Sau ký: cổng 3 Đã ký, cổng 5 chuyển từ "chưa mở" sang "đang soạn".

### 23 cờ được chấp nhận, chuyển sang Pha 5

| Kiểm tra | Số cờ | Tóm tắt |
|---|---|---|
| CHK-S3-10 (mô hình mối đe dọa, TSD-SDLC-STUDIO) | 10 | Mối đe dọa 2 chưa ghi cách truyền khóa qua ống số 3 và rủi ro còn lại (CR số 15 điểm 3, 6), DDD-00 còn ghi ANTHROPIC_API_KEY; mối đe dọa 9 dựa vào CHK-COR không có thật; mối đe dọa 8 thiếu bộ canh ref và unsafeTools; mối đe dọa 12 thiếu ngoại lệ cmd.exe, thiếu rủi ro tools.yaml, .git/config, .git/hooks của repo không tin cậy; mối đe dọa 4 CMP-20 vẫn gửi thân ở API-10, lệch baseUrl và address; thiếu điểm vào tệp tải lên hoặc nhập (SARIF, CSV, prototype HTML); thiếu dòng đe dọa cho gói miền; mối đe dọa 5, 6, 11 chưa có test kiểm; mối đe dọa 15 chưa chặn gói độc và postinstall |
| CHK-S3-11 (gắn NFR, TSD-SDLC-STUDIO) | 10 | NFR-09 (lần mở đầu chưa có bộ đệm vượt 2 giây), NFR-10, NFR-01, NFR-13 (chưa quét logs/, exports/), NFR-07 (exceljs so với fflate), NFR-02 (chưa phân biệt dữ liệu giả), NFR-17, NFR-16, NFR-08, NFR-20 (bí mật SIT phải nhập lại). Nhiều cờ đã có từ lần nộp 2 |
| CHK-COR-09 (từ mơ hồ) | 2 | "phù hợp" ở ADR-004 (TSD-ADR dòng 112); "một số" ở TSD-GAN-YEU-CAU dòng 28 |
| CHK-COR-10 (thuật ngữ) | 1 | "Open item" thay vì "điểm mở" ở TSD, TSD-ADR và DDD |

Ghi nhận thêm: cổng 4 vẫn hiện Đã ký dù DDD-04 đổi sau đó (BR-COR-04 chỉ áp cho tài liệu của chính cổng đã ký); chỉ ghi lại, không xử lý.

## Cổng 5: lần nộp 6 (sau khi cổng 3 ký)

- Nộp dưới tên Huy lúc 03:25:25 UTC ngày 09/12/2026 (bất đồng bộ, run `R20261209-032525-zyku`); có kết quả lúc 03:48:05 (22 phút 40 giây, phần lớn là chạy vitest). Hồ sơ ghi commit `ff29a7f`. **Không đạt CHK Chặn, chưa review, chưa ký.** Cổng 5 ở trạng thái "kiểm tra không đạt".
- So với lần nộp 5: CHK-S5-04 từ 32 còn 1 vi phạm; CHK-S5-05 (10), CHK-S5-06 (13), CHK-S5-08 (3), CHK-S5-09 (1) hết vi phạm. CHK-S5-14 (cờ) vẫn 87.
- Còn lại 7 vi phạm Chặn:
  - CHK-S5-01 (4): mã TSK-143, TSK-152, TSK-177 (hai commit) "không tồn tại". Nguyên nhân: CR số 17 chép `plans/P4.yaml` nhưng không chép 35 bản ghi `.sdlc/stages/S5/tasks/TSK-143..177.yaml`; kho TSK của dự án mẫu chỉ có TSK-001 đến 142.
  - CHK-S5-13 (2): điểm cuối `uploadEvidence`, `downloadEvidence` chưa có TSK Đã nhận khai báo (TSK-146 trong PLAN-P4). Ở cây sản phẩm 35 TSK của P4 đều ở trạng thái `ready`, nên chép sang cũng chưa hết vi phạm này.
  - CHK-S5-04 (1): `packages/stages/s5/src/coverage.test.ts` lệch tỷ lệ phủ P0: mã cho "64 98.4", test chờ "64 100".

## Cổng 5: lần nộp 7

- Trước khi nộp, theo lựa chọn "Cho chép 37 TSK và nhận P4" của Huy (09/12/2026): chép TSK-022, TSK-094, TSK-143 đến 177 từ sản phẩm (commit `abcfb90`, CR số 17 mục 7); `sdlc plan import . --accept P4=a1a16d9` (commit `fdcb2f4`, P0 đến P4 phủ 100 %, 35 TSK Đã nhận).
- Nộp dưới tên Huy lúc 04:56:17 UTC, có kết quả lúc 05:14:14 (18 phút). **Không đạt: còn 1 vi phạm Chặn**; CHK-S5-01 và CHK-S5-13 đã hết. CHK-S5-14 (cờ) 87.
- CHK-S5-04 (1): `coverage.test.ts` vẫn thấy P0 "64 98.4". Nguyên nhân: CHK chạy test ở **commit nội dung** của cổng 5 (`contentCommitOf`: commit gần nhất chạm cây mã ngoài `docs/` và `.sdlc/`), vẫn là `ff29a7f`; hai commit sửa `.sdlc/stages/S5` sau đó không đổi commit nội dung, nên cây làm việc tạm của test vẫn có TSK-022 cũ. Đây là điểm lệch của sản phẩm: test của mã đọc dữ liệu `.sdlc`, mà `.sdlc` bị loại khỏi commit nội dung.

## Cổng 5: lần nộp 8 đến 10

- Theo lựa chọn "Chuyển test sang bước kiểm kế hoạch" của Huy: bảng phủ P0..P4 của repo tách sang `coverage-repo.plan.test.ts`, chạy bằng `npm run check:plan` (dự án mẫu `c268bfc`; sản phẩm f1be262). Commit nội dung của cổng 5 tiến lên `c268bfc`.
- Lần 8 (06:26 đến 06:45 UTC) và lần 9 (06:46 đến 07:06): CHK-S5-04 2 vi phạm. `web-gen.test.ts`: `schema.d.ts` sót các đổi DEF-P4 → mã CR → "CR số 16" ở cây Windows; sinh lại bằng `tools/dev/gen-web-api.mjs` (dự án mẫu `c805812`, `39a552c`).
- Lần 10 (07:09 đến 07:32): CHK-S5-04 còn 1 vi phạm: `AgentRuns.test.tsx` "SCR-05 có bảng mô hình, lưu gọi saveAgentModels" không thấy "Lưu mô hình". Chạy riêng đạt; chạy cả bộ `vitest run` trên dự án mẫu (07:34 đến 07:44, 2.486 test) lặp lại đúng 1 lỗi này (1,77 giây): `waitFor` mặc định chờ 1 giây, màn hình cài đặt dựng chậm hơn khi cả bộ chạy song song trên Windows.

## Cổng 5: lần nộp 11

- Sửa test `AgentRuns.test.tsx` chờ 10 giây theo lựa chọn "Cho sửa timeout test và nộp lại cổng 5" của Huy (dự án mẫu `d833fa6`, CR số 17 mục 10; sản phẩm 0df6fb9).
- Nộp dưới tên Huy lúc 09:55:26 UTC, kết quả lúc 10:15:50 (20 phút 24 giây), commit nội dung `d833fa6`: **đạt mọi CHK Chặn**. CHK-S5-14 (cờ) 87. Dữ liệu thu thập lại ở `d833fa6` (s5-state.yaml dòng 2).
- Review thật: run `R20261209-101553-tcf5`, thuê bao, `claude-opus-5-5`, 10:15:59 đến 10:18:13 UTC (2 phút 14 giây). Token vào 1.281.114, ra 12.977. **5 cờ**: CHK-S5-14 ×2 (mergeCommit 0dbd1e0 chung cho 30 TSK của P3 làm CHK-S5-14 vô nghĩa ở P3; commit TSK-177 sửa tệp ngoài danh sách dự kiến), CHK-S5-11 ×1 (các commit đồng bộ, sửa test ngoài phạm vi TSK-177, nhận P4 không qua quy trình giao TSK; cổng 5 lần này ký cho P3 hay P4), CHK-S5-10 ×2 (nới thời gian chờ của AgentRuns; tách bảng phủ kế hoạch khỏi `npm test`).
- Bằng chứng cho cờ 5: `npm run check:plan` trên dự án mẫu ở HEAD đạt 1/1 (P0 đến P4 phủ 100 %).
- **Ký.** Huy chọn trên thẻ quyết định lúc 11:25 UTC ngày 09/12/2026: "Chấp nhận 5 cờ, Tiểu muội ký". 5 cờ đặt `accepted` dưới tên Huy (commit tới `b15c640`). Máy chủ khởi động lại với người dùng cục bộ "Tiểu muội (Claude)" (`tieu-muoi-claude`); ký lần nộp 11 vai **Trưởng nhóm kỹ thuật** lúc 11:27:53 UTC (commit `b8b9ea8`), ghi chú "Chấp nhận 5 cờ theo CR số 17, xử lý ở Pha 5 (CR-016 mục 9); Huy chọn trên thẻ 09/12/2026". GET /gates: **cổng 5 Đã ký**; cổng 6 sang phần thực thi.

## SIT chính thức (bước 4), bản build 0.1.0-p4.11d0d52, môi trường sit-studio

Các đợt chạy trong repo dự án mẫu (`.sdlc/stages/S6/runs/`), commit tên Huy, email example.invalid:

| Đợt | Thời gian (UTC) | Kết quả | Ghi chú |
|---|---|---|---|
| SIT-005 | 09/12 11:33 | Bỏ | Sai môi trường (sit-env.mjs không có `/__sit/*`), lỗi môi trường; sản phẩm không có chức năng hủy đợt chạy |
| SIT-006, 007 | 09/12 12:07, 12:10 | Dừng sau 8 TC | ERR-S6-07: ECONNRESET trên kết nối keep-alive của cổng trung gian bộ khung (DEF-002) |
| SIT-008 | 09/12 14:06–16:45 | 171 Đạt, 211 Không đạt, 268 Chưa chạy | 168 trượt do thiếu Origin (DEF-003) và khóa thư mục Windows (DEF-004) |
| SIT-009 | 10/12 03:25–07:13 | 330 Đạt, 52 Không đạt, 268 Chưa chạy | Đợt chính thức sau khi sửa bộ khung |
| SIT-010 | 10/12 11:55–12:19 | 5 Đạt, 13 Không đạt | Chạy lại 18 TC (khóa thư mục repo, TC-S6-007/008) |

Sửa bộ khung `tools/dev/sit-harness.mjs`, `sit-seed.mjs` (Huy chọn trên thẻ; sản phẩm 4cee800, ac714f5, f88da71, 0d38159): mức rủi ro Cao cho DA-MAU; `connection: close`; thêm Origin cho yêu cầu ghi khi thiếu; `removeHeld` dừng tiến trình cháu và xóa lại thư mục repo, worktrees khi EPERM. Phiên bộ khung ghi vào kho bí mật khóa `sdlc-studio/environment/sit-studio` bằng `createKeyringStore` (bộ khung chỉ ghi `headers.json`).

Chưa chạy 268 = 37 TC thủ công + 209 TC tự động chưa có kịch bản + 22 TC ghi Loại API mà chỉ có kịch bản giao diện (sản phẩm ghi Chưa chạy).

DEF mới trong sổ DEF dự án mẫu: DEF-002 (Trung bình, callSut dừng cả đợt vì ECONNRESET, Pha 5), DEF-003 (Cao, đợt SIT bỏ Origin của kịch bản giao diện, Pha 5), DEF-004 (Trung bình, bộ khung EPERM trên Windows, đã sửa bộ khung), DEF-005 (Cao, thông báo lỗi kịch bản giao diện trong tệp kết quả đợt chạy chứa phiên `sdlc_session` không che: SIT-008 7 chỗ, SIT-009 6, SIT-010 4; phiên của người dùng mẫu trên máy chủ thử tạm thời, đã hết hiệu lực; repo dự án mẫu chưa đẩy lên).

Kịch bản TC-S6-007, TC-S6-008 (API, DEF-P4-020): commit 63f22cb (Tiểu muội). Đạt khi chạy bằng sit-lab; trong SIT-010 trượt ở bước 1 vì đặt lại trạng thái S6 lâu hơn thời gian chờ 30 giây của bước API.

Chạy lại 5 TC không ổn định (SIT-011, 012, 013, 10/12 12:21–12:38): TC-CHG-025 Đạt 3/3, TC-TRC-008 Đạt 3/3, TC-S5-056 Đạt 1/3 (2 lần lần chạy tác tử còn "running" quá 15 giây), TC-DOC-008 Không đạt 3/3 (hộp thoại không đóng), TC-AIC-001 Chưa chạy 3/3 (Loại API, chỉ có kịch bản giao diện).

Sau SIT-009, 52 TC trượt được chạy lại riêng (sit-lab 19 Đạt, SIT-010 thêm 3 Đạt). Kết quả gộp: 352 Đạt, 30 Không đạt, 268 Chưa chạy. 30 TC vẫn trượt:
- 6 TC chờ quyết định từ M4.2 (DEF-P4-009): TC-S2-032, TC-S3-009, TC-CHG-022, TC-EVL-007, TC-S2-037, TC-S2-038.
- Quá thời gian chờ 30 giây của TC API: TC-CHG-010, 019, 021, 027, TC-S6-005, 010.
- `/__sit/cli` quá 120 giây trên Windows: TC-S5-031, 036, 037, 072, 100.
- TC-PRJ-050: mong đợi mức rủi ro Trung bình, thấy Cao (do bộ khung đổi sang Cao theo lựa chọn của Huy).
- Chưa phân tích: TC-DOC-007, 008, 009, TC-GAT-013, TC-S3-048, TC-S4-022, TC-S5-017, 055, 063, 076, TC-S6-024, 088.

TC-S6-019 (bí mật ngoài repo): Không đạt, kiểm bằng cách tìm giá trị phiên của bộ khung trong cây và lịch sử repo dự án mẫu; bằng chứng `step-n.json` đã che, tệp kết quả đợt chạy thì không (DEF-005).

TC thủ công: chưa chạy cả 25 TC của `p4-sit-thucong.md` (8 TC chạy được trên bộ khung, 17 TC cần Claude thật); dời sang Pha 5.

## Các lựa chọn của Huy trên thẻ quyết định

| Thời gian (UTC) | Lựa chọn | Việc làm theo |
|---|---|---|
| 08/12 | Đồng bộ cả thiết kế và kế hoạch | CR số 17 của dự án mẫu |
| 08/12 17:36 | Nộp cổng 3, Ca ca ký trên giao diện | Nộp lại cổng 3 |
| 08/12 17:42 | Cho sửa và chép CR-016 | Bỏ mã DEF-P4 trong DDD |
| 08/12 17:53 | Cho đổi CR-016 thành CR số 16 | Cổng 3 lần 5 đạt |
| 09/12 00:40 | Tiểu muội ký thay qua API | Chấp nhận 23 cờ, ký cổng 3 dưới tên huy |
| 09/12 04:52 | Cho chép 37 TSK và nhận P4 | `abcfb90`, `fdcb2f4` |
| 09/12 06:19 | Chuyển test sang bước kiểm kế hoạch | `coverage-repo.plan.test.ts`, `npm run check:plan` |
| 09/12 09:54 | Cho sửa timeout test và nộp lại cổng 5 | `AgentRuns.test.tsx` chờ 10 giây |
| 09/12 11:25 | Chấp nhận 5 cờ, Tiểu muội ký | Cổng 5 Đã ký (`b8b9ea8`) |
| 09/12 12:00 | Cho sửa bộ khung, chạy SIT | `riskLevel: 'high'` ở sit-harness.mjs, sit-seed.mjs |
| 09/12 14:02 | Cho sửa bộ khung, chạy lại SIT | `connection: close`; DEF-002 sang Pha 5 |
| 10/12 03:21 | Sửa bộ khung, chạy lại SIT | Thêm Origin khi thiếu, `removeHeld`; DEF-003 sang Pha 5 |
| 10/12 15:47 | Đóng buổi Windows, cổng 6..8 sang Pha 5 | Đóng biên bản này |

## Dời sang Pha 5

- Sửa DEF-003 (Origin của kịch bản giao diện), DEF-005 (che phiên trong tệp kết quả đợt chạy) và DEF-002 (thử lại khi ECONNRESET); rồi SIT lại trên Windows, UAT, ký cổng 6, 7, 8.
- 30 TC còn trượt (mục trên), 22 TC Loại API chỉ có kịch bản giao diện, 209 TC tự động chưa có kịch bản, 25 TC thủ công.
- 28 cờ đã chấp nhận ở cổng 3 (23) và cổng 5 (5).
- Các bước giai đoạn 7, 8 của mục 3 (k6 đo NFR-09, ZAP thật, REL-0.1.0, chụp ảnh UG, ký cổng 8 rồi 7) chưa làm.

## Lưu ý về repo dự án mẫu

- Repo `C:\SDLC Studio\git\du-an-mau-p4` không đẩy lên; giữ thêm bản gói `C:\SDLC Studio\git\du-an-mau-p4-windows.bundle` (83 MB, đã kiểm).
- Commit `1b843e2` (môi trường sit-env) mang email thật của Huy: **không đẩy**.
- Tệp `.sdlc/stages/S6/runs/SIT-008.yaml`, `SIT-009.yaml`, `SIT-010.yaml` chứa phiên của người dùng mẫu (DEF-005).
