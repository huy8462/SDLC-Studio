# Kết quả test Windows cuối Pha 2 (TSK-111 bước 2)

Ngày chạy: 01/12/2026, 17:57 đến 22:15 giờ máy (UTC+7). Người chạy: Claude trên máy Windows của Huy (Remote Control). Máy: Windows Server 2022 Datacenter 10.0.20348, Node.js 24.21.0, npm 11.19.0, Git 2.55.0.windows.5, Claude Code 2.1.332 đăng nhập thuê bao (claude.ai). `ANTHROPIC_API_KEY` không đặt (cả cấp tiến trình, người dùng và máy).

Mọi việc làm trên bản sao trong `%TEMP%`, không phải hồ sơ thật. Không sửa mã trong `C:\SDLC Studio`, không push.

## Tóm tắt

| Kiểm tra | Cách làm | Kết quả |
|---|---|---|
| Ghép gói | `copy /b part0+part1+part2`, SHA-256 | **Khớp** `d21dcca1…b69f` |
| Clone | `git clone -b claude/project-thread-7bxd57` vào `%TEMP%\sdlc-p2` | **HEAD 87dd8f1** (đúng) |
| `npm ci` | | Đạt, 170 giây |
| `npm run build` | | Đạt, 51 giây |
| `npx vitest run` | | **1.668 đạt, 6 lỗi, 5 bỏ qua** (186 tệp, 1.679 test), 452 giây. Cả 6 lỗi do môi trường Windows hoặc test viết theo đường dẫn Linux (L1) |
| `npm run lint` | tsc, eslint, prettier | Đạt, 120 giây |
| `npm run licenses` | | Đạt: 732 thư viện, 0 vi phạm |
| Test giao diện, Chromium | `npx playwright test … --trace off`, clone sạch riêng | **22/22 đạt** (1 bỏ qua: test hiệu năng) |
| Test giao diện, Edge 158 | như trên | **18/22 đạt**, 4 lỗi: lần mở SRS-00 đầu tiên lâu quá 15 giây (L2). Nới thời gian chờ thì đạt |
| `sdlc gate 3`, `gate 4` trước khi dịch | CLI, `--format json` | **Đúng kỳ vọng**: cổng 3 chỉ có CHK-COR-06 (13 tài liệu TSD, DDD); cổng 4 chỉ có CHK-COR-06 (UIUX) và CHK-S4-05 |
| Dịch 14 tài liệu sang en | Tác tử dịch, thuê bao, `claude-opus-5-5` | **14/14 hoàn tất trong 1 lượt, 0 lỗi, 0 đơn vị bị loại**; sau dịch mọi mục in_sync; 58 phút |
| Duyệt bộ quy chuẩn | Bấm "Duyệt bộ quy chuẩn" trên SCR-47 (Chromium), vai Trưởng thiết kế | Đạt, commit "Duyệt bộ quy chuẩn giao diện" |
| Chụp ảnh và axe 77 SCR | `POST /s4/capture` | **768 ảnh, 77 SCR, 0 vi phạm khả năng truy cập**; khoảng 9 phút |
| `sdlc gate 3`, `gate 4` sau khi dịch | CLI | **Cả hai Đạt, 0 vi phạm** (commit 74e7f90) |
| Cổng 3 trên máy chủ | Nộp, review, xử lý cờ, ký | **Đã ký**; 23 điểm gắn cờ |
| Cổng 4 trên máy chủ | Nộp, review, xử lý cờ, ký | **Đã ký**; 10 điểm gắn cờ. Lần review đầu lỗi ERR-AIC-05 vì dòng lệnh quá dài trên Windows (L3); chạy lại với thư mục dữ liệu ngắn thì qua |
| Tác tử giai đoạn 3, 4, 6 với Claude thật | Dự án thử THU (BRD-01, SRS-01 mẫu) | `options`, `tokens`, `test-design` hoàn tất; `compose-tsd`, `compose`, `compose-ddd` hoàn tất nhưng có đơn vị bị loại ERR-TRC-01 không kèm lý do (L5) |
| Phép thử khóa API (tiêu chí 7 SRS-00) | | **Chưa đặt khóa**, bỏ qua |

Kết luận: điều kiện hoàn thành của TSK-111 đạt trên bản sao: TSD, DDD, UI/UX có 0 vi phạm Chặn ở cổng 3 và 4 (CLI và máy chủ), và cả 4 cổng đầu Đã ký. Còn 3 lỗi sản phẩm cần nhóm mã quyết: L3 (nặng nhất, chặn review cổng 4 trên Windows với cài đặt mặc định), L4, L5.

## Bước 1. Gói và clone

| Việc | Kết quả |
|---|---|
| Ghép `sdlc-studio-pha2.bundle.part0/1/2` | `C:\SDLC Studio\git\sdlc-studio-pha2.bundle`, 56.096.319 byte |
| SHA-256 | `d21dcca1b8096d143b937e6e1fbb507989b542ef4777c7b4c0d14080f838b69f`, khớp |
| Clone | `%TEMP%\sdlc-p2`, HEAD `87dd8f1` "TSK-111 (phần 5): biên bản đóng Pha 2 …" |

## Bước 2. Build và test

| Lệnh | Mã thoát | Thời gian | Kết quả |
|---|---|---|---|
| `npm ci` | 0 | 170 giây | Đạt |
| `npm run build` | 0 | 51 giây | Đạt |
| `npx vitest run` | 1 | 452 giây | 182/186 tệp đạt; 1.668 test đạt, 6 lỗi, 5 bỏ qua |
| `npm run lint` | 0 | 120 giây | Đạt |
| `npm run licenses` | 0 | 2 giây | 732 thư viện, 0 vi phạm |
| Playwright lần 1 (Chromium, Edge) | 1 | 1.552 giây | 23 đạt, 19 lỗi. **Không tính**: tôi tạo dự án SDLC-STUDIO trên chính bản clone trong lúc test chạy, nên repo mà test sao ra đã có `.sdlc/project` và báo ERR-PRJ-03 "Repo này đã gắn với dự án khác". Lỗi do tôi, không do sản phẩm |
| Playwright lần 2, clone sạch riêng `%TEMP%\sdlc-p2-e2e` | 1 | 1.930 giây | **38 đạt, 4 lỗi, 2 bỏ qua** (Chromium 22/22; Edge 18/22) |
| Edge, chạy lại 4 test lỗi khi máy rảnh | 1 | 347 giây | Vẫn 4 lỗi giống nhau |
| Edge, UC-2.1 với thời gian chờ 90 giây (cấu hình tạm, đã xóa) | 0 | 48 giây | **Đạt** (test mất 33 giây) |

Không có commit sửa nào: các lỗi đều không cần sửa mã để chạy tiếp, và lỗi nào ở mã thì để nhóm mã quyết.

### L1. Sáu test lỗi của vitest (môi trường Windows và test)

Nguyên văn lỗi trong `p2-windows\logs\vitest.log`. Phân loại:

1. **4 test do `core.autocrlf=true` của Git cài sẵn trên máy** (`C:/Program Files/Git/etc/gitconfig`):
   - `s3/src/agents.test.ts` › "options: chỉ mục hiện trạng của TSD và options.yaml; …": mong `ERR-PRJ-05: docs/TSD/_data/constraints.yaml`, nhận thêm `docs/TSD/tsd.vi.md (ngoài mục Kiến trúc hiện trạng)`.
   - `s3/src/agents.test.ts` › "compose-tsd: không sửa ràng buộc, phương án; …": mong `/^ERR-TRC-01/`, nhận `ERR-PRJ-05: docs/TSD/_data/options.yaml`.
   - `s4/src/agents.test.ts` › "compose: phạm vi ghi, lược đồ, …": nhận thêm `docs/UIUX/tokens.json`.
   - `s4/src/revise.test.ts` › "checkReviseUnit trên cây làm việc: …": nhận thêm `docs/UIUX/tokens.json`.

   Test ghi tệp LF, commit, rồi `git checkout -- .`; với autocrlf=true Git ghi lại tệp bằng CRLF nên bộ kiểm thấy tệp bị đổi. Chạy lại với `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false`: cả 4 đạt (`vitest-rerun-autocrlf-false.log`).
2. **1 test do `%TEMP%` dạng tên ngắn 8.3** (`C:\Users\ADMINI~1\…`): `s6/src/agents.test.ts` › "tệp test-data có số thẻ thật bị loại, …" nhận `error` thay vì `completed`. Chỉ dẫn gửi tác tử có đường dẫn `ADMINI~1`, còn `--add-dir` có đường dẫn dài `Administrator`, nên `expect` trong phiên giả ném lỗi. Đặt `TEMP`, `TMP` dạng dài thì đạt (`vitest-rerun-longtemp.log`). Ghi chú cho nhóm mã: với Claude thật, đường dẫn trong chỉ dẫn và trong `--add-dir` khác dạng có thể làm Claude Code từ chối đọc tệp; nên chuẩn hóa bằng `realpath` cả hai phía.
3. **1 test viết theo đường dẫn Linux**: `s4/src/agents.test.ts` › "trước khi chạy, chụp lại ảnh các trạng thái khác vào thư mục đệm …". Test mong đường dẫn `path.join` (dấu `\`), còn `cachePath` (`packages/stages/s4/src/store.ts:155`) ghép bằng `/`, nên chỉ dẫn có dạng trộn `C:\…\sdlc đệm review xxx/cache/S4-THU/s4/…`. Đường dẫn trộn vẫn dùng được trên Windows, nên chỉ test lỗi. Vẫn lỗi khi tắt autocrlf và đặt TEMP dài. Hướng sửa: `cachePath` dùng `path.join`, hoặc test so sánh sau khi chuẩn hóa dấu gạch.

### L2. Edge: lần mở SRS-00 đầu tiên lâu quá 15 giây

4 test Edge lỗi ở lần chạy đầy đủ và cả hai lần chạy lại: `document.spec.ts` UC-2.1, UC-2.3, "bảng 6 cột ở 390 × 844", `export.spec.ts` UC-5.1 HTML/XLSX. Cả 4 lỗi cùng một cách: SCR-07 hoặc SCR-09 của SRS-00 còn `data-state="loading"` sau 15 giây (`expect` mặc định). Chromium qua cả 4 test này. Nới thời gian chờ lên 90 giây thì UC-2.1 trên Edge đạt (33 giây cho cả test). Đo tay trên máy chủ đang chạy: SCR-07 của SRS-00 sang `default` sau 19,0 giây (Chromium, lần đầu), 2,9 giây (Chromium, lần 2), 11,5 giây (Edge, lần đầu), 4,0 giây (Edge, lần 2) (`edge-srs00-thoigian.log`). Đây là chuyện hiệu năng lần mở đầu trên máy này, không phải lỗi chức năng của Edge. Đề xuất: đo lại NFR-09 trên máy tham chiếu; nếu lần mở đầu là bình thường thì tăng thời gian chờ của 4 test này.

Firefox không chạy (giống Pha 1, bản Firefox của Playwright không khởi động trên Windows Server 2022).

## Bước 3. `sdlc gate 3`, `gate 4` trước khi dịch

| Lệnh | Mã thoát | Thời gian | Vi phạm Chặn |
|---|---|---|---|
| `sdlc gate 3 --format json` | 1 | 20 giây | CHK-COR-06: 13 tài liệu (DDD-00 … DDD-08, DDD-SDLC-STUDIO, TSD-ADR, TSD-GAN-YEU-CAU, TSD-SDLC-STUDIO) thiếu bản en |
| `sdlc gate 4 --format json` | 1 | 19 giây | CHK-COR-06: UIUX thiếu bản en; CHK-S4-05: "Bộ quy chuẩn giao diện chưa được Trưởng thiết kế duyệt" |

Đúng kỳ vọng (tổng 14 tài liệu thiếu bản en).

## Bước 4. Máy chủ và bản tiếng Anh

### Chuẩn bị

| Việc | Kết quả |
|---|---|
| `sdlc serve --no-open --port 4690`, chạy bằng bản sao `node.exe` đổi tên `sdlcnode.exe` (bài học S1 của Pha 1), `SDLC_HOME=%TEMP%\sdlc-p2-home` | Chạy được, khởi động dưới 10 giây |
| Thiết lập lần đầu (tên Huy, email giả `huy@example.invalid`) | 201 |
| Dự án SDLC-STUDIO trỏ tới bản clone, rủi ro cao, gói miền default | 201. Cổng 3 ký bởi Kiến trúc sư trưởng; cổng 4 bởi Đơn vị nghiệp vụ và Trưởng thiết kế. Người tạo có mọi vai trò ký |
| Kết nối thuê bao, mô hình `claude-opus-5-5` | 200; kiểm tra kết nối khi lưu: ok, 7,5 giây |

### Điều kiện trước: ký cổng 1, 2 trên bản sao

Cổng 3, 4 chỉ nộp được khi cổng 2 Đã ký (`STAGE_PREREQUISITES`). Hồ sơ ký nằm trong repo (`.sdlc/signoffs`), bản clone chưa có, và cổng trước Pha 4 luôn bắt buộc. Nên tôi nộp và ký cổng 1, 2 trên bản sao trước, theo cách của Pha 1: cờ xử lý `accepted`, ghi chú ký "Test Pha 2 trên bản sao, chủ sản phẩm xem lại trong gói duyệt".

| Cổng | Nộp | Review (UTC) | Token vào / ra | Cờ | Ký |
|---|---|---|---|---|---|
| 1 | 201, 22 giây, đạt, commit 247db23 | R20261201-111837-6h4w, 84 giây, hoàn tất | 255.601 / 7.294 | 6 | Chủ sản phẩm 201 |
| 2 | 201, 46 giây, đạt, commit ea1cd4d | R20261201-112134-bijd, 628 giây, hoàn tất | 3.004.604 / 69.898 | 81 | Đơn vị nghiệp vụ 201, Trưởng nhóm BA 201 |

Review cổng 2 hoàn tất ngay lần đầu (lỗi L2-1 của Pha 1 đã hết).

### Dịch sang en (`translateDocument`, lần lượt, đợi lần chạy xong)

| # | Tài liệu | Lần chạy | Bắt đầu (UTC) | Thời gian | Kết quả | Token vào | Token ra | Đơn vị commit | Mục sau dịch |
|---|---|---|---|---|---|---|---|---|---|
| 1 | TSD-ADR | R20261201-111901-67np | 11:19:04 | 256 giây | Hoàn tất | 1.399.602 | 24.669 | 18 | 26 in_sync |
| 2 | TSD-GAN-YEU-CAU | R20261201-112335-eqeq | 11:23:39 | 210 giây | Hoàn tất | 476.580 | 23.746 | 4 | 5 in_sync |
| 3 | TSD-SDLC-STUDIO | R20261201-112732-22nd | 11:27:36 | 271 giây | Hoàn tất | 1.113.484 | 28.078 | 13 | 16 in_sync |
| 4 | DDD-00 | R20261201-113219-lkl8 | 11:32:23 | 490 giây | Hoàn tất | 1.852.415 | 64.685 | 8 | 10 in_sync |
| 5 | DDD-01 | R20261201-114042-37yq | 11:40:46 | 198 giây | Hoàn tất | 326.411 | 14.003 | 1 | 10 in_sync |
| 6 | DDD-02 | R20261201-114420-bhj0 | 11:44:24 | 154 giây | Hoàn tất | 666.786 | 15.622 | 7 | 9 in_sync |
| 7 | DDD-03 | R20261201-114706-jzgn | 11:47:10 | 186 giây | Hoàn tất | 298.851 | 12.250 | 1 | 9 in_sync |
| 8 | DDD-04 | R20261201-115026-5tv0 | 11:50:30 | 210 giây | Hoàn tất | 205.309 | 13.914 | 1 | 10 in_sync |
| 9 | DDD-05 | R20261201-115410-56fm | 11:54:14 | 284 giây | Hoàn tất | 338.145 | 20.375 | 1 | 10 in_sync |
| 10 | DDD-06 | R20261201-115919-ydlb | 11:59:24 | 248 giây | Hoàn tất | 175.856 | 14.136 | 1 | 10 in_sync |
| 11 | DDD-07 | R20261201-120355-7vyk | 12:04:01 | 225 giây | Hoàn tất | 222.741 | 15.634 | 1 | 10 in_sync |
| 12 | DDD-08 | R20261201-120804-cqcq | 12:08:08 | 223 giây | Hoàn tất | 138.329 | 12.885 | 1 | 10 in_sync |
| 13 | DDD-SDLC-STUDIO | R20261201-121214-qcp1 | 12:12:19 | 348 giây | Hoàn tất | 197.885 | 22.866 | 1 | 14 in_sync |
| 14 | UIUX | R20261201-121826-hyrf | 12:18:31 | 175 giây | Hoàn tất | 380.852 | 11.338 | 8 | 12 in_sync |

Tổng: 14 lần chạy, 1 lượt, 14 hoàn tất, 0 lỗi, 0 đơn vị bị loại; 3.478 giây (58 phút); token vào 7.793.246, ra 294.201. Trước dịch mọi mục là "missing"; sau dịch mọi mục của 14 tài liệu in_sync. Số dòng bản en so với bản vi: nhiều hơn 7 đến 28 dòng mỗi tài liệu (ví dụ DDD-00 1.987 → 1.998), không tài liệu nào bị cắt cụt. Bản en ở `C:\SDLC Studio\git\p2-en\docs\{TSD,DDD,UIUX}\` (14 tệp).

Bốn lần dịch đầu chạy song song với review cổng 1, 2 và với tác tử của dự án thử: không có xung đột.

## Bước 5. Quy chuẩn, ảnh chụp, cổng 3 và 4

| # | Việc | Thời điểm (UTC) | Kết quả |
|---|---|---|---|
| 1 | SCR-47: bấm "Duyệt bộ quy chuẩn" (Chromium điều khiển bằng Playwright, cookie phiên) | 11:37:36 | 201; `approvedBy: huy`, `tokensHash 0432962a…`; ảnh `scr47-truoc.png`, `scr47-sau.png` |
| 2 | `POST /s4/capture` (mọi SCR) | 12:22:02 → 12:31:14 | Commit 74e7f90 "Chụp ảnh màn hình và kiểm tra khả năng truy cập: 77 SCR". **768 ảnh, 77 SCR, 0 vi phạm axe** (`listA11yViolations` rỗng). Khoảng 9 phút (trên máy đám mây 199 giây). Xem L4 |
| 3 | `sdlc gate 3` | | Mã thoát 0, 21 giây, **0 vi phạm** |
| 4 | `sdlc gate 4` | | Mã thoát 0, 21 giây, **0 vi phạm** |
| 5 | Cổng 3: `submitToGate` (13 tài liệu TSD, DDD) | 14:47:52 | 201 sau 44 giây; lần nộp #1, commit 79ead92, đạt |
| 6 | Cổng 3: review R20261201-144828-fijg | 14:48:35 → 14:54:21 | **Hoàn tất, 346 giây**; token vào 2.119.498, ra 31.776; **23 cờ** |
| 7 | Cổng 3: xử lý 23 cờ `accepted`, ký Kiến trúc sư trưởng | 14:57:06 | 201; **cổng 3 Đã ký** |
| 8 | Cổng 4: `submitToGate` (UIUX), nộp song song với cổng 3 | 14:48:13 | 201 sau **500 giây**; lần nộp #1, commit 25d95b6, đạt |
| 9 | Cổng 4: review R20261201-145624-32w4 | 14:56:29 → 14:57:40 | **Lỗi ERR-AIC-05** sau 3 lần gọi (L3) |
| 10 | Dừng máy chủ, chép thư mục dữ liệu sang đường dẫn ngắn `C:\s2h`, chạy lại máy chủ | 14:59 | Dự án, kết nối giữ nguyên |
| 11 | Cổng 4: `runReview` R20261201-150006-afcv | 15:00:12 → 15:03:05 | **Hoàn tất, 173 giây**; token vào 1.974.285, ra 12.713; **10 cờ** |
| 12 | Cổng 4: xử lý 10 cờ `accepted`, ký Đơn vị nghiệp vụ, Trưởng thiết kế | 15:05:44 | 201 cả hai; **cổng 4 Đã ký** |

Trạng thái cuối: cổng 1 đến 4 Đã ký; giai đoạn 5 và phần thiết kế của giai đoạn 6 Đang soạn. Tổng quan dự án: "Cổng đã ký 4 / 8" (`p2-tong-quan.png`; SCR-11 `g3-scr11.png`, `g4-scr11.png`; thư viện ảnh `g4-scr51.png`). Như Pha 1, `resolveFlag` không có ô ghi chú, nên ghi chú nằm trong hồ sơ ký.

### Điểm gắn cờ của cổng 3 (23)

Phân bố: CHK-S3-10 (mô hình mối đe dọa) 11, CHK-S3-11 (NFR có cách đáp ứng kiểm được) 10, CHK-COR-09 1, CHK-COR-10 1. 22 điểm ở TSD-SDLC-STUDIO, 1 ở TSD-ADR. Nguyên văn: `p2-windows\g3-flags.json`.

Những điểm nặng nhất:

1. #1 (mục 10, dòng 500): khóa API truyền cho `claude` qua biến môi trường, nên lệnh mà tác tử code chạy (tiến trình con) đọc được khóa bằng `env`. Biện pháp của mối đe dọa 2 không chặn được.
2. #3 (dòng 506): "nhánh chính chỉ do lõi commit" không có cơ chế thực thi. Cây làm việc của TSK dùng chung `.git`, tác tử code có shell nên có thể `git update-ref` hoặc commit tệp hồ sơ ký `.sdlc/signoffs/...`; `fullySigned` chỉ kiểm có tệp.
3. #2 (dòng 505): giới hạn thư mục của Claude Code chỉ áp cho công cụ đọc, ghi tệp, không áp cho lệnh shell; TSD không nêu sandbox.
4. #7 (dòng 510): trên Windows, biện pháp "chạy dạng danh sách tham số, không qua trình thông dịch lệnh" không làm được với `tsc`, `vitest`, `eslint` cài bằng npm (`.cmd`): từ bản vá CVE-2024-27980, Node.js từ chối chạy `.cmd` khi không bật shell.
5. #5 (dòng 507): biện pháp của mối đe dọa 9 dựa vào "CHK-COR đối chiếu lịch sử git của thư mục hồ sơ ký", nhưng không CHK-COR nào làm việc này.
6. #4 (dòng 506): ADR-020 (mã phiên ghi vào tệp) mâu thuẫn với DDD tổng quan (mã khởi động in ra, đổi thành cookie).
7. #8 (dòng 513): `npm install -g` không áp `package-lock.json` của gói đã đăng, nên tệp khóa và OSV-Scanner không bảo vệ máy người dùng.
8. #12, #16, #17 (mục 8): NFR-01, NFR-09, NFR-10 không có cách đo hoặc con số; NFR-09 dùng k6 không đo được thời gian hiển thị màn hình.

### Điểm gắn cờ của cổng 4 (10)

Phân bố: CHK-S4-09 (ảnh các trạng thái) 6, CHK-COR-09 3, CHK-S4-10 1. Nguyên văn: `p2-windows\g4-flags.json`.

1. #1 CHK-S4-10: SCR-56 hiện ERR-S5-05, nhưng cột "Màn hình" của ERR-S5-05 trong SRS-05 chỉ có SCR-54, SCR-10.
2. #2 đến #5 CHK-S4-09: ở cỡ điện thoại, mã lỗi bị ngắt dòng ở dấu gạch nối (`ERR-AIC-` / `06`) trên SCR-06, 07, 11, 56; đề xuất `white-space: nowrap` cho nhãn mã.
3. #6, #7 CHK-S4-09: SCR-53 và SCR-69 ở cỡ điện thoại: cột bị ép còn 1 đến 2 từ mỗi dòng, mã bị cắt ở mép phải.
4. #8 đến #10 CHK-COR-09: "một số" trong UIUX mục 7, mục 8 và phần giới hạn bản en.

## Bước 6. Tác tử giai đoạn 3, 4, 6 với Claude thật (dự án thử THU)

Dự án THU: repo mới `%TEMP%\sdlc-p2-thu` từ dự án mẫu của e2e (`packages/web/e2e/sample`: BRD-01, SRS-01 song ngữ). Cổng 1, 2 ký trước (review 31 giây và 50 giây, mỗi cổng 4 cờ). Ràng buộc kỹ thuật lưu qua `saveConstraints` (bắt buộc Node.js 24, cấm cơ sở dữ liệu có phí bản quyền, có sẵn Git).

| Gđ | Tác tử | Lần chạy | Thời gian | Kết quả | Token vào / ra | Đơn vị commit |
|---|---|---|---|---|---|---|
| 3 | options | R20261201-112319-wloy | 50 giây | Hoàn tất | 80.326 / 4.439 | 1/1: `options.yaml` với 3 quyết định, mỗi quyết định 3 phương án, không tự chọn |
| 4 | tokens | R20261201-112319-xr7r | 119 giây | Hoàn tất | 84.013 / 12.874 | 1/1: `tokens.json`, `tokens.css` |
| 6 | test-design (pha 0) | R20261201-112319-i4pj | 55 giây | Hoàn tất | 78.540 / 5.229 | 1/1: chỉ kế hoạch kiểm thử. Đúng: FR-COR-01 thuộc pha 1, pha của dự án là 0 nên không có yêu cầu để sinh TC |
| 6 | test-design (pha 0, lần 2) | R20261201-112655-q141 | 56 giây | Hoàn tất | 81.995 / 1.842 | 1/1 (như trên) |
| 6 | test-design (sau khi đặt `currentPhase: 1`) | R20261201-113312-c2og | 69 giây | Hoàn tất | 117.491 / 7.053 | 2/2: kế hoạch và `test-case-cor.vi.md` với TC-COR-001 đến 003, kèm tệp dữ liệu kiểm thử |
| 3 | compose-tsd | R20261201-112655-7g11 | 323 giây | Hoàn tất | 1.221.619 / 34.194 | 6/9: mục 1, 4, 5, 7, 8, 9 commit; mục 10 "Mô hình mối đe dọa" bị loại ERR-TRC-01 cả 3 lần |
| 4 | compose (sau khi duyệt quy chuẩn) | R20261201-112655-lq7d | 118 giây | Hoàn tất | 159.210 / 10.095 | 1/2: `flows` commit (6 tệp); `uiux` bị loại ERR-TRC-01 |
| 3 | compose-ddd | R20261201-113440-ws0n | 393 giây | Hoàn tất | 1.044.706 / 47.035 | 1/3: CMP-01 commit; CMP-02 bị loại ERR-TRC-01 hai lần |

Trước `compose-tsd`, chọn phương án (`chooseOption`) báo ERR-TRC-01 "chưa có sổ ADR (bảng sdlc:table declares=ADR trong TSD)" (L6). Tôi tự lập tệp TSD khung có bảng ADR rỗng (thay kiến trúc sư), sau đó chọn 3 phương án được ADR-001 đến 003.

Không lần nào lỗi ERR-PRJ-04 hay lỗi kết nối. Chưa thử `revise` (sửa một màn hình).

## Bước 7. Phép thử khóa API

`ANTHROPIC_API_KEY` chưa đặt ở cấp tiến trình, người dùng và máy: **chưa đặt khóa**, bỏ qua tiêu chí 7 của SRS-00.

## Lỗi và phát hiện

**L3. Review cổng 4 lỗi ERR-AIC-05 trên Windows vì dòng lệnh quá dài (lỗi sản phẩm, nặng, chặn ký cổng 4 với cài đặt mặc định).** Tác tử review cổng 4 nhận ảnh của mọi SCR qua `--add-dir`, mỗi SCR một thư mục (77 thư mục trong thư mục đệm `<SDLC_HOME>\cache\SDLC-STUDIO\s4\screenshots\<commit>\SCR-xx`). Claude Code cài bằng npm trên Windows là `claude.cmd`; execa chạy nó qua `cmd.exe`, mà `cmd.exe` giới hạn dòng lệnh 8.191 ký tự. Với `SDLC_HOME` mặc định trong `%TEMP%`, dòng lệnh dài khoảng 10.900 ký tự. Tôi tái hiện bằng execa: 10 thư mục (1.419 ký tự) chạy được; 77 thư mục (10.866 ký tự) báo "The command line is too long." Sản phẩm coi đó là mất kết nối: gọi lại 3 lần rồi báo ERR-AIC-05 "Mất kết nối tới Claude", và không ghi lý do thật vào nhật ký. Cách tránh (môi trường): đặt `SDLC_HOME` ở đường dẫn ngắn (`C:\s2h`), khi đó review qua. Hướng sửa (để nhóm mã quyết): truyền một thư mục cha (`…\screenshots\<commit>`) thay vì 77 thư mục; hoặc gọi thẳng `node cli.js` của Claude Code thay vì `claude.cmd`; và ghi stderr của tiến trình vào lỗi thay vì báo mất kết nối. Dự án lớn hơn 77 SCR sẽ vượt giới hạn cả khi đường dẫn ngắn.

**L4. Thao tác lâu vượt 5 phút.** `captureScreens` mất khoảng 9 phút; `submitToGate` của cổng 4 mất 500 giây (cổng 3: 44 giây). Lệnh `fetch` của Node.js cắt kết nối sau 300 giây chờ header (`UND_ERR_HEADERS_TIMEOUT`), nên công cụ dùng `fetch` mặc định nhận lỗi dù máy chủ vẫn làm xong; tôi phải đổi sang `node:http`. Nhật ký `app.log` không có dòng nào cho yêu cầu capture đó. Đề xuất: chạy hai việc này như lần chạy nền có `runId` để theo dõi, và xem vì sao lần nộp cổng 4 chậm (nhiều khả năng là chụp lại ảnh hoặc bấm thử 68 luồng).

**L5. Đơn vị bị loại ERR-TRC-01 không kèm lý do.** `compose-tsd` (mục 10, 3 lần), `compose` (đơn vị `uiux`), `compose-ddd` (CMP-02, 2 lần) bị loại với ERR-TRC-01 "Không đọc được tệp nguồn". `getRun` chỉ có `rejectReason: ERR-TRC-01`; sự kiện `unit_rejected` chỉ có tên đơn vị và tệp; `app.log` không có gì. Người dùng và tác tử không biết tệp nào sai lược đồ. Đề xuất: lưu `details` (tệp, lý do) vào đơn vị bị loại, và đưa lý do cho tác tử khi nó thử lại.

**L6. Dự án mới không chọn được phương án kiến trúc khi chưa có TSD.** `chooseOption` cần bảng ADR trong TSD, `compose-tsd` cần phương án đã chọn, còn `options` không được tạo bảng ADR. Dự án mới vì vậy phải có người tự lập TSD khung có bảng ADR rỗng. Đề xuất: `chooseOption` tạo sổ ADR khi chưa có, hoặc `options` được tạo TSD khung có bảng ADR.

**L7. Môi trường Windows (không phải lỗi sản phẩm, để biết):** `core.autocrlf=true` của Git cài sẵn, `%TEMP%` dạng 8.3 (L1); Firefox của Playwright không chạy trên Windows Server 2022 (giống Pha 1). Máy chủ không bị dừng từ ngoài lần nào (chạy bằng `sdlcnode.exe`).

**Phát hiện thêm:**

- Lỗi Pha 1 không lặp lại: không có ERR-PRJ-04 do từ chối shell, review cổng 2 không SYS-01, dịch không có mục stale hay missing sau một lượt.
- Token vào được đếm đầy đủ (hàng triệu cho review lớn). Tổng 19 lần chạy của SDLC-STUDIO: token vào 15.147.234, ra 415.882 (thuê bao, không có chi phí).

## Tệp kết quả

| Tệp | Nội dung |
|---|---|
| `p2-windows\logs\timing.txt` | Mã thoát và thời gian từng lệnh |
| `p2-windows\logs\npm-ci.log`, `build.log`, `vitest.log`, `lint.log`, `licenses.log` | Log bước 2 |
| `p2-windows\logs\vitest-rerun-autocrlf-false.log`, `vitest-rerun-longtemp.log` | Chạy lại test lỗi để phân loại L1 |
| `p2-windows\logs\e2e.log` (lần 2, clone sạch), `e2e-lan1-repo-bi-gan-du-an.log`, `e2e-edge-chaylai.log`, `e2e-edge-chaylai-2.log`, `e2e-edge-timeout90.log`, `edge-srs00-thoigian.log`, `e2e-npm-ci.log`, `e2e-build.log` | Test giao diện |
| `p2-windows\logs\gate3-truoc.json`, `gate4-truoc.json`, `gate3-sau.json`, `gate4-sau.json` | CLI cổng 3, 4 trước và sau |
| `p2-windows\logs\translate.jsonl` | 14 lần dịch |
| `p2-windows\logs\web-gate1.jsonl` … `web-gate4.jsonl`, `web-gate4-review-lai.log` | Nộp, review, xử lý cờ, ký trên máy chủ |
| `p2-windows\logs\thu-gate1.jsonl`, `thu-gate2.jsonl`, `thu-agents.jsonl`, `runs-THU.json` | Dự án thử THU |
| `p2-windows\logs\runs-SDLC-STUDIO.json`, `gates-cuoi.json` | Mọi lần chạy tác tử, trạng thái cổng cuối |
| `p2-windows\logs\serve.log`, `serve-2.log` | Log khởi động máy chủ (đã ẩn mã khởi động) |
| `p2-windows\g3-flags.json`, `g4-flags.json` | Nguyên văn 23 và 10 điểm gắn cờ |
| `p2-windows\scr47-truoc.png`, `scr47-sau.png`, `g3-scr11.png`, `g4-scr11.png`, `g4-scr51.png`, `p2-tong-quan.png` | Ảnh màn hình |
| `p2-en\docs\TSD\*.en.md`, `p2-en\docs\DDD\*.en.md`, `p2-en\docs\UIUX\uiux.en.md` | 14 bản tiếng Anh |
| `p2-windows.bundle` | `87dd8f1..claude/project-thread-7bxd57`: 243 commit, tất cả do sản phẩm tạo (dự án, dịch, duyệt quy chuẩn, ảnh chụp, nộp và ký cổng 1 đến 4). Không có commit sửa mã. HEAD `1a3a0a6`. SHA-256 `14716317226b50f9cbd1f467d3b139676d97b020fc9e776dfe421086d92d2471`, 14.111.579 byte |

Trạng thái sau buổi test: `sdlc serve` đã dừng. Còn lại trên máy: các bản clone `%TEMP%\sdlc-p2`, `%TEMP%\sdlc-p2-e2e`, `%TEMP%\sdlc-p2-thu`, và hai thư mục dữ liệu test `%TEMP%\sdlc-p2-home`, `C:\s2h` (xóa được khi không cần).
