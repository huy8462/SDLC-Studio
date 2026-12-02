# Kết quả test Windows đóng Pha 3 (TSK-141, mục 3 của p3-acceptance.md)

Ngày chạy: 02/12/2026, 06:58 đến 12:10 giờ Việt Nam (UTC+7). Người chạy: Claude trên máy Windows của Huy (Remote Control). Máy: Windows Server 2022 Datacenter 10.0.20348, 16 lõi, Node.js 24.21.0, Git 2.55.0.windows.5, Claude Code 2.1.332 đăng nhập thuê bao (claude.ai), mô hình `claude-opus-5-5`. `ANTHROPIC_API_KEY` không đặt.

Mọi việc làm trên bản sao trong `%TEMP%`. Không push, không mở PR, không sửa gì trong `C:\SDLC Studio` ngoài `git\pha3`.

## Tóm tắt

| Bước | Kết quả |
|---|---|
| Chuẩn bị | Bundle ghép khớp SHA-256 `708c15a6…2c189f58`; clone nhánh `claude/project-thread-h5deot`, HEAD `0dbd1e0` (đúng) |
| 1. Build và test | `npm ci`, build, lint, licenses **đạt**. vitest **1.966 đạt, 5 lỗi, 6 bỏ qua** (3 lỗi quá giờ do máy bận, 2 test viết theo Linux, L1). Playwright **50 đạt, 4 lỗi, 2 bỏ qua** (L2) |
| 2. Cổng 1 đến 4 | **Cả 4 Đã ký**. Cổng 3 lần nộp 1 bị chặn 3 vi phạm CHK-S3-04 (L3), sửa DDD rồi ký ở lần 2. Cờ review: 4, 84, 17, 4 |
| 3. Công cụ kiểm tra | Cài Semgrep 1.187.0, OSV-Scanner 2.7.1 (Gitleaks 8.30.1 có sẵn). SCR-56 lưu cấu hình theo `tools.sdlc-studio.yaml`; **8/8 loại "Chạy thử" đạt** sau 3 bản sửa (L4, L5, L6) |
| 4. TSK qua sản phẩm | TSK-142 thêm bằng bản sửa đổi 2 của P3 (duyệt trên SCR-53), giao trên SCR-54 **2 lần**, **8/8 kiểm tra Chặn đạt**, nhận và gộp (`42d4839`). 23 phút từ lần giao đầu tới khi nhận; token vào 2.403.723, ra 16.376 (L7, L8) |
| 5. Cổng 5 | **Đã ký** (lần nộp 3, rồi ký lại ở lần nộp 4 vì bản sửa mã của tôi làm hồ sơ hết hiệu lực). Cờ review: 6 (lần 3), 3 (lần 4). Tiêu chí 3 của SRS-05: **CHK-S5-01, 05, 08 mỗi kiểm tra đúng 1 vi phạm**; kèm CHK-S5-04 do unit test hợp đồng API cũng bắt điểm cuối lệch (L11) |
| 6. Test và SIT | test-design: 650 TC, phủ 332/332 mã, duyệt trên SCR-58. test-script: 43 đơn vị, 47 tệp kịch bản. Môi trường `sit-studio` dựng được sau khi sửa `sit-env.mjs` (L13). SIT-001: **76 TC tự động Không đạt** vì kịch bản không đăng nhập được hệ thống được kiểm thử (L14); nhập tay 2 TC trên SCR-61; DEF-001 ghi trên SCR-62, kiểm thử lại, **Đã đóng** |
| 7. UAT, nghiệm thu | UAT UC-16.2 trên SCR-63 (Đạt). Biên bản lập trên SCR-64, dịch en, **xuất DOCX vi và en** sau khi thêm template DOCX cho TEST (L16) |
| 8. Cổng 6 | `sdlc collect 6` đạt. Nộp 2 lần, **Không đạt CHK Chặn, chưa review, chưa ký** (L17): CHK-S6-03 355 TC Bắt buộc chưa chạy, CHK-S6-07 56 UC chưa có kết quả UAT, CHK-COR-05 thiếu template `acceptance@1` (đã thêm vào bản vá) |
| 9. Phép thử khóa API | Bỏ qua theo chỉ dẫn (chưa đặt khóa) |

**Kết luận.** Hai điều kiện kết thúc Pha 3: (a) "ít nhất một TSK của đợt giao qua sản phẩm và được nhận" **đạt** (TSK-142); (b) "cổng 5 và cổng 6 ký trên sản phẩm": **cổng 5 đạt, cổng 6 chưa**. Cổng 6 chặn vì phần thực thi chưa làm đủ (355 TC Bắt buộc, 56 UC), mà nguyên nhân gốc là kịch bản tự động không chạy được trên SDLC Studio làm hệ thống được kiểm thử (L14) và bộ TC rất lớn so với khả năng chạy tay trong một buổi. Tôi đã sửa 13 lỗi trên đường đi (13 bản vá ở `git\pha3\patches`), trong đó 7 là lỗi sản phẩm thật chặn Windows hoặc chặn cổng.

## Bước 1. Build và test

| Lệnh | Mã thoát | Thời gian | Kết quả |
|---|---|---|---|
| `npm ci` | 0 | 67 giây | Đạt |
| `npm run build` | 0 | 36 giây | Đạt |
| `npx vitest run` | 1 | 669 giây | 232 tệp (5 lỗi, 226 đạt, 1 bỏ qua); 1.977 test: 1.966 đạt, 5 lỗi, 6 bỏ qua |
| Chạy lại 5 test lỗi khi máy rảnh | 1 | | 3 đạt (quá giờ do tải), 2 vẫn lỗi (L1) |
| `npm run lint` | 0 | 107 giây | Đạt |
| `npm run licenses` | 0 | 2 giây | 732 thư viện, 0 vi phạm |
| Playwright Chromium + Edge, clone sạch `%TEMP%\sdlc-p3-e2e` | 1 | 2.350 giây | 50 đạt, 4 lỗi, 2 bỏ qua (hiệu năng) |
| Chạy lại `s5.spec.ts`, `a11y.spec.ts` | 1 | 737 giây | 7 đạt, 3 lỗi: cùng nguyên nhân SCR-53 (L2) |

Mọi lệnh chạy với `core.autocrlf=false` (bài học L1 của Pha 2) và `TEMP` dạng dài.

## Bước 2. Dự án và cổng 1 đến 4

Máy chủ: `sdlc serve --no-open --port 4691` chạy bằng bản sao `node.exe` đổi tên `sdlcnode.exe`, `SDLC_HOME=C:\s3h` (đường dẫn ngắn, bài học L3 của Pha 2). Thiết lập lần đầu (Huy, email giả), kết nối thuê bao (kiểm tra khi lưu: ok, 7,2 giây), dự án SDLC-STUDIO trên `%TEMP%\sdlc-p3-duan` (commit `40d2e52` "Tạo dự án SDLC-STUDIO" là mốc của CHK-S5-01), rủi ro cao, gói default. Đặt `currentPhase` = 3 (dự án mới tạo có pha 0). Bộ quy chuẩn duyệt bằng nút trên SCR-47 (Chromium điều khiển bằng Playwright): commit `7916e3d`, `approvedBy: huy · Trưởng thiết kế`.

| Cổng | Nộp | Review | Token vào / ra | Cờ (theo CHK) | Ký |
|---|---|---|---|---|---|
| 1 | lần 1, 26 giây, đạt | 41 giây | 198.204 / 5.421 | 4 (COR-09 2, COR-10 2) | Chủ sản phẩm |
| 2 | lần 1, 25 giây, đạt | 523 giây | 2.923.708 / 57.919 | 84 (S2-09 51, S2-10 32, COR-10 1) | Đơn vị nghiệp vụ, Trưởng nhóm BA |
| 3 | lần 1, 47 giây, **không đạt**: CHK-S3-04 3 vi phạm (L3) | | | | |
| 3 | lần 2, 30 giây, đạt (sau bản vá 0004) | 243 giây | 1.750.832 / 23.197 | 17 (S3-10 8, S3-11 9) | Kiến trúc sư trưởng |
| 4 | lần 1, **757 giây**, đạt | 101 giây | 1.594.123 / 8.208 | 4 (S4-09 2, S4-10 2) | Đơn vị nghiệp vụ, Trưởng thiết kế |

Nộp vào cổng tự chạy review. Cờ xử lý `accepted`, ghi chú ký "Test Windows Pha 3 trên bản sao, chủ sản phẩm xem lại trong gói duyệt". Nguyên văn cờ: `p3-windows\g1-flags.json` … `g5-flags.json`.

Ảnh SCR (SCR-51): lần nộp cổng 4 thu `a11y`, `flows` tại commit nội dung `51dd173`; bản sao đã có ảnh chụp của chính commit này (`.sdlc/stages/S4/a11y/51dd173.yaml`), nên không phải chụp lại. Cổng 4 không phải nộp lại. Lần nộp vẫn mất 757 giây (L4 của Pha 2 còn).

## Bước 3. Công cụ kiểm tra (SCR-56)

Cài: `pip install semgrep` (1.187.0, `C:\Program Files\Python314\Scripts\semgrep.exe`); OSV-Scanner 2.7.1 tải `osv-scanner_windows_amd64.exe` từ GitHub Releases của google/osv-scanner, SHA-256 khớp `osv-scanner_SHA256SUMS` (`7121dcf4…5800`), đặt ở `C:\Tools\osv-scanner-2.7.1\osv-scanner.exe` và thêm vào `PATH` của tiến trình máy chủ. Gitleaks 8.30.1 có sẵn ở `C:\Tools\gitleaks-8.30.1`.

Cấu hình `tools.sdlc-studio.yaml` lưu bằng `saveToolConfig` (commit "Sửa cấu hình công cụ kiểm tra"); "Chạy thử" bấm trên SCR-56:

| Loại | Lần đầu | Sau sửa |
|---|---|---|
| build (`npm run build`) | Đạt, 39 giây | |
| unit_test (vitest, JUnit) | Không đạt, 647 giây: 4 test (L5) | **Đạt**, 452 giây |
| lint | Đạt, 118 giây | |
| api_contract | Không đạt: `ERR_MODULE_NOT_FOUND …server\dist\index.js` (repo dự án chưa build) | Đạt sau khi chạy build, 7 giây |
| migration | như api_contract | Đạt, 5 giây |
| sast (Semgrep `p/default`) | Không đạt, mã thoát 2: `UnicodeEncodeError: 'charmap' codec can't encode character '\U0001f48e'` (L4) | **Đạt**, 112 giây, 21 cảnh báo mức warning |
| secrets (Gitleaks) | Không đạt: 2 `generic-api-key` (L6) | **Đạt**, 4 giây |
| dependencies (OSV-Scanner) | Đạt, 6 giây; 1 cảnh báo CVE-2026-103923 (katex 0.16.47) | |

## Bước 4. Một TSK qua sản phẩm (UC-15.2 đến 15.5)

Kế hoạch P0 đến P3 đã có trong `.sdlc/stages/S5` của bản sao (P3 Đã duyệt, 30 TSK Sẵn sàng), không cần `plan import` lúc này.

| Việc | Thời điểm (giờ VN) | Kết quả |
|---|---|---|
| SCR-53: nhập lý do, bấm "Mở bản sửa đổi" | 07:58 | 201, bản sửa đổi 2 |
| Thêm TSK | 07:59 | SCR-53 **không có nút thêm TSK mới** (chỉ Tách, Gộp; L8). Thêm bằng `saveTasks` (đúng lời gọi của nút "Lưu TSK"): **TSK-142** "SCR-62: cột Tiêu đề của bảng DEF như prototype (dòng đầu của Bước tái hiện, tối đa 80 ký tự); không đổi API và lược đồ", lớp Frontend, CMP-26, FR-S6-10, mục thiết kế SCR-62, 1 bước, 5 tệp |
| SCR-53: "Duyệt bản sửa đổi" | 07:59 | 201, commit "Duyệt bản sửa đổi 2 của kế hoạch P3" |
| SCR-54: "Giao việc" lần 1 | 07:59:41 → 08:03:24 | Tác tử commit `2e9e0a1` đúng việc, nhưng đơn vị bị loại SYS-02 "thiếu dòng Refs ở đoạn cuối" (L7). 223 giây; token 1.939.480 / 12.739 |
| Sửa L7 (bản vá 0005), khởi động lại máy chủ; SCR-54 "Chạy kiểm tra" | 08:30 → 08:43 | 7/8 đạt; **Quy chuẩn mã Không đạt** (Prettier, `exec-text.ts`; tác tử không tự chạy được lint vì cây làm việc chưa có `node_modules`) |
| Trả lại | | `returnTask` từ chối ERR-DOC-01 (chỉ trả lại được ở Chờ nhận; TSK đang ở Đang làm) |
| SCR-54: "Giao việc" lần 2 | 08:44:11 → 08:56:36 | Tác tử đọc kết quả kiểm tra, thêm commit `97cb4b6` "Định dạng defectTitle theo Prettier". **8/8 kiểm tra Chặn đạt** (build, unit_test, lint, api_contract, migration, sast, secrets, dependencies). 745 giây gồm cả kiểm tra; token 423.992 / 2.745. Review TSK tự chạy: 15 giây, 40.251 / 892, 0 cờ |
| SCR-54: "Nhận" | 09:0x | Đã nhận, gộp `42d4839` "TSK-142: merge" |

Tổng: 2 lần giao (cộng 1 lần "Chạy kiểm tra" tay), 23 phút từ lần giao đầu tới Chờ nhận (không tính 27 phút tôi sửa L7), token 2.403.723 vào, 16.376 ra. Mã của tác tử: hàm `defectTitle` + cột Tiêu đề + 2 chuỗi + test, đúng phạm vi, không đổi API. SCR-55 hiện FR tới mã (`anh\scr55.png`).

## Bước 5. Cổng 5

`sdlc collect 5` (máy chủ đang chạy): mã thoát 0, 872 giây, commit `e896aaa`. Nộp từ SCR-06 (bấm "Nộp vào cổng", không có tài liệu):

| Lần | Thời gian | Kết quả |
|---|---|---|
| 1 | 17 phút | Không đạt: CHK-S5-02 37 (FR của P3 chưa có TSK Đã nhận), CHK-S5-13 61 (mục thiết kế chưa có TSK Đã nhận), CHK-S5-09 5 (L9), CHK-S5-04 1 (L10) |
| | | Sửa L9, L10 (bản vá 0006); `sdlc plan import --accept P3=0dbd1e0` (P3 Đã nhận như sau khi gộp PR; L12). Sửa tay mergeCommit của TSK-142 bị ghi đè |
| 2 | 20 phút | Không đạt: CHK-S5-04 3 test quá 120/240 giây (tôi chạy vitest và `sdlc gate 6` cùng lúc) |
| 3 | 14 phút, máy rảnh | **Đạt**. Review 91 giây, 1.375.337 / 9.864, **6 cờ** (S5-14 1, S5-11 2, S5-10 2, COR-09 1). **Ký** (Trưởng nhóm kỹ thuật) 10:11 |
| | | Bản vá sau đó (0007 đến 0011) chép vào repo dự án đổi mã nguồn, nên cổng 5 về Đang soạn (BR-COR-04, đúng) |
| 4 | 19 phút | **Đạt**. Review 71 giây, 1.116.812 / 7.104, **3 cờ** (S5-14, S5-11, S5-10). **Ký** 11:34 |

CHK-S5-14 (Gắn cờ) có 87 vi phạm "tệp không nằm trong tệp dự kiến của các bước" (TSK của P0 đến P3 làm ngoài sản phẩm).

**Tiêu chí 3 của SRS-05** trên bản sao riêng `%TEMP%\sdlc-p3-thu5` (nhánh `thu/tieu-chi-3`, đặt làm nhánh chính của bản sao) sau lần ký cổng 5 thứ nhất; 3 commit: `0da45b9` không có dòng Refs; `0083fdc` đăng ký điểm cuối `listDefectTitles` không có trong openapi.yaml; `0ab7bff` thêm tệp có khóa giả dạng GitHub token. `sdlc collect 5` (817 giây) rồi `sdlc gate 5 --format json`:

| Kiểm tra | Vi phạm |
|---|---|
| CHK-S5-01 | **1**: Commit 0da45b9 "TSK-142: sửa chú thích của defectTitle": thiếu dòng "Refs" có mã FR hoặc DEF (BR-S5-01) |
| CHK-S5-05 | **1**: Điểm cuối listDefectTitles được đăng ký nhưng không có trong openapi.yaml |
| CHK-S5-08 | **1**: `packages/web/src/screens/s6/sit-token.ts:2` phát hiện thông tin bí mật (giá trị không hiện) |
| CHK-S5-04 | 3 test không đạt: `contract.test.ts` và `tools/checks/checks.test.ts` cùng bắt điểm cuối lệch (đúng thiết kế, L11); `model.test.ts` lệ thuộc trạng thái TSK-118 (L10, đã sửa ở bản vá 0010) |

## Bước 6. Thiết kế test và SIT

| Việc | Thời gian | Token vào / ra | Kết quả |
|---|---|---|---|
| Tác tử `test-design` | 29 phút | 11.757.700 / 230.612 | 18 đơn vị (1 bị loại "dữ liệu kiểm thử phải là dữ liệu giả" rồi làm lại được): kế hoạch, 14 tệp TC, kịch bản UAT 57 UC, dữ liệu kiểm thử. **650 TC**, ma trận phủ 332 mã, 0 thiếu |
| Duyệt bộ TC | | | Nút "Duyệt test case" ở **SCR-58** (SCR-57 là kế hoạch kiểm thử, không có nút duyệt); duyệt lại sau khi sửa tài liệu |
| `sdlc gate 6` trên bộ TC | | | 537 CHK-COR-03, 16 CHK-COR-05, 16 CHK-COR-06, 4 CHK-COR-07, 15 CHK-COR-08 (L15) |
| Tác tử `test-script` | 13 phút | 20.216.811 / 87.168 | 43 đơn vị, 47 tệp (16 API, 31 giao diện) |
| Dịch 16 tài liệu TEST sang en | 32 phút | 3.999.024 / 169.993 | 16/16 mọi mục in_sync; TEST-KH ghi lỗi ERR-PRJ-05 nhưng mọi mục vẫn đồng bộ |
| `node tools/dev/sit-env.mjs --repo <bản sao>` | | | Lần 1: "sdlc serve không khởi động" sau 30 giây, tiến trình con mồ côi (L13). Sau bản vá 0009: chạy, ghi `sit-studio` (http://127.0.0.1:4690), commit |
| SCR-60: đợt SIT lần 1 | | | ERR-GAT-01 "Giai đoạn chưa mở" (cổng 5 đã về Đang soạn vì bản vá, xem bước 5) |
| SCR-60: **SIT-001**, bản build `0.1.0-p3.ea1f78b` | 9 phút | | 650 TC: **76 Không đạt** (mọi TC có kịch bản), 37 thủ công chờ nhập, 537 chưa chạy (không có kịch bản). Lỗi: API trả 401/403 thay vì 200/422; giao diện không thấy SCR (trang thiết lập lần đầu) (L14) |
| SCR-61: nhập tay TC-S6-001 | | | Đạt (2/2 bước) |
| SCR-61: nhập tay TC-S6-003 | | | Không đạt ở bước 2 |
| SCR-62: "Ghi DEF" từ bước không đạt | | | **DEF-001**: điền sẵn TC-S6-003, mã yêu cầu BR-S6-21, bản build, bước tái hiện; mức Trung bình |
| Kiểm thử lại | | | Đang sửa → Chờ kiểm thử lại với bản build sửa = bản build phát hiện: SIT-002, SIT-003 chạy lại 3 TC; đóng bị từ chối ERR-S6-04 vì TC-S6-003 "không ổn định" (Không đạt rồi Đạt trên cùng bản build, đúng quy tắc). Làm lại với bản build `0.1.0-p3.fix1`: SIT-004, nhập Đạt, **DEF-001 Đã đóng** |

## Bước 7. UAT và nghiệm thu

| Việc | Kết quả |
|---|---|
| SCR-63: UAT UC-16.2 "Viết kịch bản tự động", bản build `0.1.0-p3.ea1f78b` | Bắt đầu phiên, 1/1 bước Đạt. Mở thẳng `/stage/6/uat/UC-16.2` trả JSON SYS-03 (L18); vào qua danh sách thì được |
| SCR-64: "Lập biên bản" | TEST-NGHIEM-THU 0.1, 5 mục; mục 5 "Kết luận" trống, tôi ghi kết luận "Chưa nghiệm thu…" bằng `saveSection` |
| Dịch en | 121 giây, 194.653 / 8.285, 6/6 mục in_sync |
| SCR-64: "Xuất DOCX" | Lần 1: ERR-PUB-01 "Chưa có template cho định dạng này" (L16). Sau bản vá 0012: **xuất được vi và en** (`xuat\TEST-NGHIEM-THU-0.1.vi-draft.docx`, `…en-draft.docx`, mỗi tệp khoảng 16 KB, nội dung đủ 5 mục) |

## Bước 8. Cổng 6

`sdlc collect 6`: mã thoát 0, 8 giây (`s6-exec`, `tc-approval`).

| Lần | Kết quả |
|---|---|
| 1 (phần thiết kế, trước SIT) | Không đạt: CHK-S6-03, CHK-S6-07 "chưa có biên bản nghiệm thu ghi bản build" (kiểm tra của phần thực thi chạy cả ở phần thiết kế, L17) |
| 2 (sau SIT, UAT, biên bản; 17 tài liệu) | Không đạt: **CHK-S6-03 355** "TC chưa chạy trên bản build", **CHK-S6-07 56** "UC chưa có kết quả UAT cho mọi bước", **CHK-COR-05 1** "Không có template acceptance@1" (đã thêm ở bản vá 0013, chưa nộp lại). Gắn cờ CHK-S6-09: TC-S6-003 không ổn định. Thống kê CHK-S6-11: tỷ lệ đạt 1,2 %, DEF 1 (Đã đóng), lỗi lọt 0 |

Cổng 6 không review, không ký được: còn kiểm tra Chặn chưa đạt (ERR-GAT-02).

## Trạng thái cổng cuối buổi

| Cổng | Trạng thái | Lần nộp cuối |
|---|---|---|
| 1 | Đã ký | 1 |
| 2 | Đã ký | 1 |
| 3 | Đã ký | 2 |
| 4 | Đã ký | 1 |
| 5 | Đã ký | 4 |
| 6 | Kiểm tra không đạt (phần thiết kế) | 2 |

## Lỗi và cách xử lý

| Mã | Mô tả (nguyên văn khi có) | Loại | Xử lý |
|---|---|---|---|
| L1 | vitest: `run.test.ts` "môi trường theo danh sách cho phép" và `doctor.test.ts` "công cụ cài trong node_modules/.bin" viết theo đường dẫn Linux; `run.test.ts`, `cli doctor.test.ts` mong tên tệp chạy là `node` (máy chủ chạy bằng `sdlcnode.exe`). 3 test khác quá 120 giây khi máy bận (`flow.test.ts`, `sign.test.ts`, `crs.test.ts`) | Test | Bản vá 0003. Test quá giờ: chạy khi máy rảnh |
| L2 | Playwright: `main[data-scr="SCR-53"]` còn `data-state="loading"` sau 15 giây trên phiên máy chủ mới (Chromium và Edge; `s5.spec.ts`, `a11y.spec.ts` Pha 3). Trên máy chủ đã chạy, `getWorkPlan` của P3 mất 2,2 đến 3,5 giây | Hiệu năng | Ghi nhận; đề xuất đo NFR-09 cho SCR-53 với 141 TSK |
| L3 | Cổng 3: `API-08: thiếu trường "lý do trả lại của lần trước nếu có" của SRS trong DDD` (và API-09, API-10). Ba khác biệt đã ghi trong `DIFFS_LATER` của `apispec.test.ts`; lộ ra khi dự án ở pha 3 | Tài liệu | Bản vá 0004: sửa `x-srs-field` trong `integrations.yaml` |
| L4 | Semgrep trên Windows: `UnicodeEncodeError: 'charmap' codec can't encode character '\U0001f48e'`; `PYTHONUTF8` không nằm trong danh sách biến môi trường cho công cụ | Sản phẩm | Bản vá 0002: `toolEnv` đặt `PYTHONUTF8=1` |
| L5 | Unit test của dự án chạy qua SCR-56 không đạt (4 test của L1) nên mọi kiểm tra TSK và CHK-S5-04 trên Windows không đạt | Test | Bản vá 0003 |
| L6 | Gitleaks: `generic-api-key` ở `.sdlc/stages/S4/tokens-approval.yaml` (dấu băm do chính sản phẩm ghi khi duyệt bộ quy chuẩn) và khóa giả `k-1234567890` trong `call-sut.test.ts` | Sản phẩm, cấu hình | Bản vá 0001: allowlist trong `.gitleaks.toml`. Dự án khác dùng Gitleaks cũng sẽ gặp tệp `tokens-approval.yaml` |
| L7 | TSK-142 lần giao 1: `rejectReason: SYS-02, rejectDetail: thiếu dòng "Refs: <FR hoặc DEF>" ở đoạn cuối`. Claude Code thêm `Co-Authored-By` ở một đoạn riêng sau `Refs`; `refsOf` chỉ đọc đoạn cuối. Lỗi này chặn mọi TSK giao cho tác tử thật | **Sản phẩm, nặng** | Bản vá 0005: xét mọi đoạn trailer ở cuối thông điệp |
| L8 | SCR-53 không có nút thêm TSK mới trong bản sửa đổi (chỉ Tách, Gộp). Tác tử code không chạy được test, lint trong cây làm việc (chưa có `node_modules`, cài cần duyệt). `returnTask` chỉ dùng được ở Chờ nhận | Sản phẩm, giao diện | Ghi nhận |
| L9 | CHK-S5-09: BR-S5-02, 07, 08, 09, 22 "chưa có unit test nào ghi mã BR" dù có test cho từng quy tắc | Test | Bản vá 0006: ghi mã BR vào các test đó |
| L10 | CHK-S5-04: `checks.test.ts` kiểm không còn thư mục `sdlc-s5-main-` trong thư mục tạm, sai khi chạy bên trong bước thu thập của cổng 5; `model.test.ts` dùng TSK-118 làm mẫu nên sai sau `plan import --accept P3` (sẽ gặp khi đóng Pha 3 thật) | Test | Bản vá 0006, 0010 |
| L11 | Tiêu chí 3 của SRS-05: điểm cuối lệch đặc tả bị cả CHK-S5-05 và CHK-S5-04 (qua `contract.test.ts`) bắt, nên cổng báo nhiều hơn đúng 3 vi phạm | Thiết kế kiểm thử | Đề xuất ghi rõ trong SRS-05 hoặc đổi cách cài lỗi của tiêu chí |
| L12 | `sdlc plan import --accept P3=0dbd1e0` ghi đè `mergeCommit` của TSK-142 (đã nhận trên sản phẩm, `42d4839`) bằng `0dbd1e0` và bỏ trường `branch` | Sản phẩm | Sửa tay tệp TSK-142 trên bản sao. Đề xuất: không đổi TSK đã Đã nhận |
| L13 | `sit-env.mjs`: "sdlc serve không khởi động:" sau 30 giây; tiến trình con vẫn chạy và mở cổng 4690 sau khoảng 70 giây | Công cụ | Bản vá 0009: chờ 180 giây, dừng tiến trình con khi hết giờ. Commit của `sit-env.mjs` không có dòng Refs (sẽ vi phạm CHK-S5-01) |
| L14 | SIT trên SDLC Studio: mọi kịch bản tự động không đạt vì hệ thống được kiểm thử cần thiết lập lần đầu và phiên đăng nhập (mã khởi động một lần), môi trường không có cách cấp | **Sản phẩm, chặn cổng 6** | Ghi nhận. Đề xuất: `sit-env.mjs` hoàn tất thiết lập và cấp cookie phiên làm bí mật của môi trường (`secretRef`), kịch bản dùng nó |
| L15 | Bộ TC của test-design: 537 CHK-COR-03 (mã của dự án mẫu như `FR-MAU-01`, `BRQ-01`, `CR-01` trong bước test), 4 CHK-COR-07 ("Open item n" của tài liệu mẫu), 15 CHK-COR-08 (thiếu bảng ghi nhận thay đổi), 16 CHK-COR-05 (gói miền thiếu template `test-plan@1`, `test-cases@1`, `uat@1`) | Sản phẩm, skill | Bản vá 0007 (template), 0008 (skill). Đầu ra hiện có tôi sửa bằng `p3-windows\fix-test-docs.mjs` (đặt mã mẫu trong dấu `` ` ``, thêm bảng ghi nhận thay đổi) |
| L16 | Bản en của tài liệu TEST giữ trường `template` nên CHK-COR-05 báo 21 vi phạm theo tiêu đề tiếng Việt; xuất DOCX biên bản: `ERR-PUB-01 Chưa có template cho định dạng này` | Sản phẩm | Bản vá 0011 (CHK-COR-05 bỏ qua bản dịch), 0012 (template DOCX, HTML cho TEST) |
| L17 | Cổng 6: phần thiết kế cũng chạy CHK-S6-03, 07 của phần thực thi; biên bản cần template `acceptance@1` không có trong gói miền | Sản phẩm | Bản vá 0013 (template). Phần thiết kế: ghi nhận |
| L18 | Mở thẳng địa chỉ có dấu chấm (`/p/SDLC-STUDIO/stage/6/uat/UC-16.2`) trả `{"code":"SYS-03"}` thay vì trang | Sản phẩm, giao diện | Ghi nhận |
| L19 | Máy: Firefox của Playwright không chạy trên Windows Server 2022 (như các pha trước); thao tác nộp cổng 4, cổng 5 mất 12 đến 20 phút | Môi trường, hiệu năng | Ghi nhận |

## Bản vá

Commit trong `%TEMP%\sdlc-p3` theo quy ước `TSK-141: …` kèm dòng `Refs`; `git format-patch 0dbd1e0 -o "C:\SDLC Studio\git\pha3\patches"`: 13 tệp `0001` đến `0013`. Mỗi bản vá đã chạy test của gói liên quan, eslint, prettier. Bản vá 0001 đến 0011 cũng đã chép vào repo dự án `%TEMP%\sdlc-p3-duan` (bản vá 0012, 0013 chỉ là dữ liệu gói miền, máy chủ đọc từ `sdlc-p3`).

## Số liệu sử dụng (SCR-17, `reports/usage`)

28 lần chạy tác tử của SDLC-STUDIO, mọi lần qua thuê bao: token vào 47.530.927, ra 624.147. Theo loại: review 6 lần (8.959.016 / 111.713), code 2 (2.363.472 / 15.484), task-review 1, test-design 1 (11.757.700 / 230.612), test-script 1 (20.216.811 / 87.168), translate 17 (4.193.677 / 178.278).

## Tệp kết quả

| Tệp | Nội dung |
|---|---|
| `p3-windows\logs\timing.txt`, `npm-ci.log`, `build.log`, `vitest.log`, `vitest-rerun-5.log`, `lint.log`, `licenses.log` | Bước 1 |
| `p3-windows\logs\e2e*.log`, `scr53-thoigian.log` | Test giao diện |
| `p3-windows\logs\web-gate1.jsonl` … `web-gate5.jsonl`, `gate3-lan2.log`, `gate*-submission-*.json`, `g1-flags.json` … `g5-flags.json` | Nộp, review, cờ, ký |
| `p3-windows\logs\scr56-thu.jsonl`, `semgrep-tay*.log`, `tools.jsonl` | Bước 3 |
| `p3-windows\logs\tsk142*.jsonl`, `runs-s5.json`, `collect5.log`, `plan-import.log`, `thu5-*.json` | Bước 4, 5 |
| `p3-windows\logs\s6-*.jsonl`, `translate.jsonl`, `sit-env-raw*.log`, `collect6.log`, `gate6-cli-*.json` | Bước 6 đến 8 |
| `p3-windows\logs\runs-SDLC-STUDIO.json`, `usage.json`, `gates-cuoi.json`, `serve-*.log` (đã ẩn mã khởi động) | Tổng |
| `p3-windows\anh\*.png` | 49 ảnh màn hình: SCR-47, 53, 54, 55, 56, 58, 60 đến 64, 06, 10 |
| `p3-windows\xuat\TEST-NGHIEM-THU-0.1.{vi,en}-draft.docx` | Biên bản nghiệm thu |
| `p3-windows\*.mjs`, `nen.py` | Công cụ gọi API, Playwright, sửa tài liệu TEST |
| `patches\0001` … `0013` | Bản vá |
| `du-an-p3.zip` (24 MB) | `.sdlc` và `docs/TEST` của repo dự án; thư mục `ho-so-cong-5-6` chép riêng hồ sơ ký cổng 5 (lần 3, 4) và hồ sơ nộp cổng 5, 6 |

Trạng thái sau buổi test: `sdlc serve` và môi trường SIT đã dừng. Còn trên máy: `%TEMP%\sdlc-p3` (bản sao sản phẩm, 13 commit vá), `%TEMP%\sdlc-p3-duan` (repo dự án), `%TEMP%\sdlc-p3-e2e`, `%TEMP%\sdlc-p3-thu5`, `%TEMP%\sdlc-p3-thucode`, thư mục dữ liệu `C:\s3h`, `C:\s3h-thu`, `%TEMP%\sdlcnode.exe`; Semgrep (pip) và OSV-Scanner (`C:\Tools\osv-scanner-2.7.1`) giữ lại cho lần sau.

## Xử lý sau buổi test (máy đám mây, 02/12/2026)

- 13 bản vá (L1, L3 đến L7, L9, L10, L13, L15 đến L17) gộp vào nhánh nguyên trạng.
- L14: `sit-env.mjs` đăng nhập hệ thống được kiểm thử và ghi tiêu đề `Cookie`, `Origin` vào kho bí mật
  của môi trường (`secretRef`); kịch bản giao diện của đợt SIT nhận tiêu đề này. Thử trên `sdlc serve`
  thật: có cookie thì `GET /api/v1/projects` trả 200, không có thì 401.
- L18: đường dẫn giao diện có mã chứa dấu chấm trả trang.
- L12: `sdlc plan import --accept` giữ commit gộp và nhánh của TSK đã nhận trên sản phẩm.
- Cổng 6: chủ sản phẩm chọn đóng Pha 3 và dời việc ký cổng 6 sang Pha 4 (02/12/2026).
