# Yêu cầu thay đổi số 16. Điều chỉnh thiết kế và tài liệu từ TSK-143 đến TSK-177 (Pha 4)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 16 |
| Ngày | 02/12/2026 |
| Người đề xuất | Claude, khi làm trọn Pha 4 theo quy tắc "làm trọn một lần, duyệt một lần cho mỗi pha" |
| Trạng thái | Chủ sản phẩm duyệt ngày 08/12/2026, các điểm còn mở theo khuyến nghị (mục 7); mục 9 ghi buổi test Windows. Đã áp dụng trên nhánh của pha: khối GEN của DDD và `openapi.yaml`, dữ liệu `docs/DDD/_data`, kế hoạch P4. Các thay đổi câu chữ khác trong tài liệu đã ký áp dụng sau khi duyệt |
| Người soạn | Claude |
| Căn cứ | Kế hoạch đợt P4 (`docs/PLAN/PLAN-P4.md`, TSK-143 đến TSK-177, duyệt 02/12/2026, cổng 6 theo phương án B); TSD; DDD-00, DDD-06, DDD-07, DDD-08; SRS-06, SRS-07, SRS-08; prototype giai đoạn 4 |

Các điểm dưới đây là chỗ mã phải đi khác tài liệu đã ký, hoặc chỗ tài liệu chưa đủ rõ để làm. Theo quy tắc của pha, mã làm theo phương án khuyến nghị; chủ sản phẩm duyệt hoặc trả lại cả gói ở cuối pha. Số thứ tự giữ như sổ ghi chú trong pha (`cr016-ghi-chu.md`), mỗi điểm đặt vào mốc chứa TSK của nó. Phần bổ sung của mốc M4.2 trong sổ ghi chú là danh sách không đánh số chung, nên ghi ở mục 2 với số thứ tự M4.2-1 đến M4.2-5. Cột cuối nêu lý do và tài liệu cần cập nhật khi duyệt.

## 1. M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6 (TSK-143 đến 151)

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| 1 | Kế hoạch | PLAN-P4 | Chủ sản phẩm duyệt kế hoạch P4 ngày 02/12/2026, cổng 6 theo phương án B (SIT đầy đủ, UAT 13 UC xương sống, 43 UC để đợt UAT của REL kế tiếp) | Thẻ quyết định |
| 2 | 143 | DDD-00 mục 4.1, 4.4 (`contentCommit`, hiệu lực hồ sơ ký) | Gộp bản sao Pha 3 vào nhánh sản phẩm làm cổng 3 về Đang soạn dù nội dung tài liệu không đổi: `git log -1 -- <thư mục>` đi theo cha thứ nhất của commit gộp khi cả hai cha cùng nội dung, nên commit nội dung là commit phía main, khác commit trong hồ sơ ký | Dự án mẫu để ở nhánh riêng (từ bản sao 3a3e097), chỉ đồng bộ cây mã nguồn tới bản build cần test; tài liệu đã ký giữ nguyên. Đề xuất cho sau: so hiệu lực theo nội dung (cây của thư mục giai đoạn) thay cho mã commit |
| 3 | 143 | `.sdlc/project/project.yaml` của dự án mẫu | `mainBranch` của bản sao là nhánh làm việc của Pha 3; đổi thành `main` | Repo thật của dự án dùng `main` |
| 4 | 143 | Quy trình cổng 5 của dự án mẫu | Chủ sản phẩm chọn (02/12/2026): tài khoản riêng "Tiểu muội (Claude)" giữ vai Trưởng nhóm kỹ thuật, tự ký cổng 5 mỗi khi bản build SIT đổi; cổng 6 và các cổng khác do chủ sản phẩm ký | Mỗi thay đổi mã nguồn làm hồ sơ ký cổng 5 mất hiệu lực và đóng phần thực thi của giai đoạn 6 (BR-COR-25) |
| 5 | 148 | DDD tổng quan, mục cây thư mục (dòng `.gitattributes`) | `.sdlc/.gitattributes` chỉ có `* text eol=lf` làm git đổi byte CR LF trong ảnh PNG của `.sdlc` khi `git add`; thêm dòng `binary` cho ảnh, PDF, DOCX, XLSX, tệp nén; dự án SDLC-STUDIO sửa bằng một commit | Lỗi phát hiện khi đồng bộ nhánh dự án mẫu |
| 6 | 148 | FR-S5-10, L6 | Dự án mới chưa có `.gitleaks.toml` thì sản phẩm tạo tệp mặc định bỏ qua `.sdlc/stages/S4/tokens-approval.yaml` | CR số 15 điểm 107 |
| 7 | 148 | SRS-06 CHK-S6-03 đến 07, 09; DDD-06 mục 8 | Chưa bắt đầu thực thi (chưa có đợt SIT, kết quả UAT, DEF và biên bản chưa ghi bản build) thì các phép kiểm tra phần thực thi không báo; cổng 6 lúc đó chỉ xét phần thiết kế | L17 của test Windows Pha 3 |
| 8 | 148 | Test chuẩn CHK-S4-05 trên repo SDLC Studio | Bộ quy chuẩn đã được duyệt trên SCR-47 ở buổi test Windows Pha 3 (7916e3d9), CHK-S4-05 nay đạt; sửa giá trị chuẩn của test | Không đổi tài liệu |
| 9 | 144 | DDD-07 `Environment`; kế hoạch TSK-144 bước 1 | Không thêm trường `versionUrl` (không có trong lược đồ `Environment` của DDD-07 và openapi.yaml); cột "Bản build đang chạy" của SCR-65 để TSK-162 | Bám thiết kế đã ký |
| 10 | 145 | Kế hoạch TSK-145 (SCR-62 chọn môi trường) | DEF không có trường môi trường (lược đồ `Defect`), nên chỉ SCR-60 đổi sang danh sách chọn | Bám thiết kế đã ký |
| 11 | 144, 145 | DDD-07 mục 5.1; prototype SCR-65 | `saveEnvironments` cần quyền Người soạn (`document.edit`), không xét vai trò Vận hành như ghi chú quyền của prototype | Lõi chưa có vai trò Vận hành; ghi lại để xét ở giai đoạn 8 |
| 12 | 146 | DDD-06 mục 3 (`UatResult`), mục 5, mục 6; `docs/DDD/_data`; openapi.yaml | Thêm `uploadEvidence`, `downloadEvidence` (179 điểm cuối); `evidence:list:path` vào thân `saveManualResult`, `createDefect`, `saveUatResult`; trường `evidence` của `UatResult`; tệp tải lên lưu ở `.sdlc/stages/S6/evidence/files/<sha256>.<đuôi>`; quy tắc tải lên ở mục 5. Phiên bản và bảng ghi nhận thay đổi của DDD-06 cập nhật khi áp dụng CR | CR số 15 điểm 94, 102 |
| 13 | 146 | DDD-06 mục 5 (quyền) | `uploadEvidence` cho Người soạn hoặc người ký giữ vai trò nghiệp vụ của cổng 6 (người ghi UAT cũng đính kèm được) | Người ghi UAT không phải Người soạn |
| 14 | 147 | Kế hoạch TSK-147 ("không ghi thẳng tệp", "ba người dùng") | Repo DA-MAU ở S2 đến S6 dựng bằng git từ lịch sử dự án mẫu (một commit đổi mã dự án, thêm người dùng A); người dùng B, C là bản ghi trong users.yaml, góc nhìn của họ dựng bằng `assignRoles` trên người dùng cục bộ vì mỗi bản cài đặt chỉ có một người dùng cục bộ (DDD-00 mục 5.15) | Dựng cổng 1 đến 5 Đã ký bằng API cần bộ tài liệu thật qua đủ CHK; lịch sử dự án mẫu đã có sẵn |
| 15 | 146 | Kế hoạch P4 (TSK-146), PLAN-P3, PLAN-P4 | `designRefs` của TSK-146 thêm `uploadEvidence`, `downloadEvidence`; P3 có 68 mục (phủ 100 % nhờ TSK đợt sau) | Hai điểm cuối mới thuộc pha của DDD-06 (P3) |
| 16 | 150 | SRS-05 mục 6.2 (sơ đồ trạng thái TSK), FR-S5-15; DDD-05 mục 5.5 | Thêm chuyển Đang làm sang Sẵn sàng: "Trả lại khi đang làm" kèm lý do, dừng tác tử code, review đang chạy trước, giữ nhánh; tăng số lần trả lại | Kế hoạch TSK-150 (trả lại dùng được ở Đang làm và Chờ nhận) |
| 17 | 150 | DDD-05 mục 5.3 (cây làm việc của TSK), ADR-007 | Cây phụ của TSK dựng `node_modules` bằng liên kết tới cây chính (junction trên Windows), gói workspace trỏ vào cây phụ; `npm ci` của kiểm tra chỉ chạy khi cây chính chưa có `node_modules` | Tác tử code chạy được build, test, lint trong cây mà không cài lại |
| 18 | 150 | DDD-05 mục 5.1 (đầu vào tác tử `plan`) | Bảng tính sẵn thêm `defects` (DEF đang mở: khác `closed`, `not_a_defect`); kế hoạch nháp nhận `defCodes` là các DEF đó | Kế hoạch TSK-150 bước 3 |
| 19 | 151 | DDD-05 mục 3.2 (`ToolConfig`, `TaskCheckResult`), mục 8 (`task-checks`) | Thêm `ToolConfig.coverageReport` (tệp json-summary) và `TaskCheckResult.coveragePercent`; CHK-S5-12 ghi tỷ lệ phủ dòng; bước thu thập `task-checks` dùng chung `node_modules` của cây chính khi tệp khóa giống nhau | Kế hoạch TSK-151; CR số 15 điểm 69, 113 |

## 2. M4.2. SIT đầy đủ, UAT và ký cổng 6 (TSK-152 đến 157)

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| 20 | 153 | DDD-00 mục 4.4 (hiệu lực hồ sơ ký) | Hồ sơ ký có `commit` khác `contentCommit` vẫn **hợp lệ** khi giai đoạn có CR đang mở (đã duyệt, đang làm); chỉ mất hiệu lực khi không có CR nào mở | TC-GAT: sửa tài liệu theo CR không được làm cổng đã ký mất hiệu lực trước khi CR đóng (DEF ở defs.md) |
| 21 | 153 | DDD tổng quan, openapi `Submission` | Thêm trường tính `Submission.returned` (`ReturnRecord`) để SCR-06 hiện lý do trả lại; ERR-GAT-01 kèm tham số `missingGates` (chuỗi các cổng còn thiếu) ở lõi, giai đoạn 5, 6 | TC-GAT: người soạn không thấy lý do trả lại và cổng nào còn thiếu |
| 22 | 153 | SCR-12, SCR-05, SCR-56 | SCR-12 thêm lọc "Phiên bản tài liệu"; ô số ở SCR-05 và SCR-56 (cấu hình công cụ) giữ giá trị nhập ngoài khoảng để báo lỗi thay vì tự kẹp | TC-GAT, TC-PRJ-046, 049 |

Phần bổ sung từ thread "Hoàn thành mốc M4.2 Pha 4" (02/12/2026). Chi tiết từng điểm ở mục "Đề xuất cho CR-016" của các tệp `pha4/m42/out/fix-A.md`, `fix-B.md`, `fix-C.md`, `fix-D.md`, `fix-R2.md`, `r3-x.md`, `r3-y.md`; sổ DEF ở `pha4/m42/out/def-register.md`.

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| M4.2-1 | 152 đến 157 | `docs/DDD/_data` (endpoints.yaml, entities.yaml) và các tệp sinh (`docs/DDD/api/openapi.yaml`, khối GEN của DDD-00, 03, 05, 06 bản vi) | Điểm cuối mới `getTraceReport`, `listIntegrationApis`, `saveFrAssignment`; `createExport` thêm commit, layers, phase, status, query; `getTask.pendingRevision`; `createDefect.title` (5 đến 150 ký tự, bắt buộc), `Defect.title`; `TestRun.stoppedBy`; `Submission.returned`; `Task.layer` không bắt buộc khi đọc | Đã áp cục bộ, cần chủ sản phẩm duyệt trong gói cuối pha. Bản DDD `.en.md` cần dịch lại các khối này |
| M4.2-2 | 152 đến 157 | DDD-00 | Quy tắc tăng phiên bản theo FR-DOC-07 (DEF-P4-027); bảng quyền `trace.check` chỉ Quản trị dự án, Người soạn; `project.create` và lưu kết nối Claude cần Quản trị dự án (quyền cấp bản cài đặt là hợp quyền các dự án; chưa có dự án thì đủ quyền) (DEF-P4-011, 012, 065); `ErrorAlert` hiện `details`; quy ước định dạng số `lib/format.ts` (DEF-P4-002, 003); lần chạy đang chạy hiện đơn vị đã commit (DEF-P4-050); tác tử sửa có phần ngoài phạm vi thì hoàn phần ngoài phạm vi, giữ phần hợp lệ kèm cảnh báo (DEF-P4-008) | Sửa DEF của đợt SIT; cập nhật DDD-00 khi duyệt |
| M4.2-3 | 152 đến 157 | Bộ TC của dự án mẫu (CR trên bộ TC) | Sửa TC-S2-032 (mã SCR-MAU-04 sai ngữ pháp mã), TC-S3-009 (chấp nhận 2 commit khi chọn phương án, DEF-P4-040), TC-CHG-022 (nút khóa kèm lý do thay vì không có nút), TC-EVL-007 (`sdlc eval` không cần Claude ở Pha 4, DEF-P4-031). Bộ dữ liệu giai-doan-2-3-4 dùng mã MAU sai ngữ pháp mã, kịch bản đổi sang CMP-95, API-91 và tương tự | TC lệch với sản phẩm đã ký |
| M4.2-4 | 152 đến 157 | SRS-05 (lý do trả lại); DEF-P4-009 | Cần chủ sản phẩm quyết: độ dài lý do trả lại 10 đến 2.000 ký tự (mã) hay 10 đến 5.000 ký tự (SRS-05); DEF-P4-009 (viết lại mục có bước xem khác biệt rồi Nhận hoặc Bỏ, nút Viết lại trên SCR-07) chưa làm, đề xuất Hoãn sang đợt sau | Xem mục 7 |
| M4.2-5 | 152 đến 157 | Bộ khung SIT | Trạng thái chuẩn S2 đến S6 dùng `.sdlc/.gitattributes` nhị phân (lịch sử mẫu trước TSK-148 lưu PNG như văn bản) | Liên quan điểm 5 |

## 3. M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro (TSK-158 đến 162)

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| 23 | 158 | SRS tổng quan Open item 22, FR-PRJ-10; DDD-00 (`Project.gates`) | Bảng mức rủi ro: Thấp bắt buộc cổng 2, 5, 6; Trung bình đủ 8 cổng, cổng 7 chỉ một vai trò ký "Vận hành" (gộp Vận hành và An toàn thông tin); Cao đủ 8 cổng, vai trò mặc định. Bảng nằm ở lõi (`RISK_LEVEL_GATES`), gói miền (`riskLevels` của pack.yaml) và giao diện; test giữ ba nơi khớp nhau. "Bỏ cổng 4 khi không có giao diện" không tự động: quản trị tắt cổng 4 trên SCR-05 | Khuyến nghị của Open item 22 |
| 24 | 158 | FR-PRJ-10; `updateProject`, `saveGateConfig` | Đổi mức rủi ro chỉ áp cho cổng chưa ký và chưa mở lại (cổng đã ký, đã mở lại giữ cấu hình); `saveGateConfig` nhận `required: false` ở mọi pha (bỏ điều kiện `currentPhase < 4`). Kiểm quyền "An toàn thông tin" ở M4.4 phải xét dự án mức Trung bình (cổng 7 chỉ có Vận hành) | Bám bảng mức rủi ro |
| 25 | 161 | DDD-07 mục 5.2, 6; `docs/DDD/_data`; openapi.yaml | `runPerfTest` trả `PerfResult[]` (danh sách vừa ghi); điểm cuối mới `GET /projects/{projectId}/s7/perf/scenarios` (`listPerfScenarios`, 183 điểm cuối) và thực thể `PerfScenario` (112 thực thể) cho SCR-67 hiện NFR chưa đo; kế hoạch P4 thêm hai mục vào TSK-161 | SCR-67 cần ngưỡng của NFR chưa có lần đo |
| 26 | 161 | DDD-07 mục 5.2, 9 | Kịch bản lỗi một phần: kết quả đo được vẫn ghi (một commit), lời gọi trả ERR-S7-06 kèm NFR, công cụ, lý do, số kết quả đã ghi. Tệp tóm tắt thô ở `.sdlc/stages/S7/perf/raw/<build>-<NFR>-<thời điểm>.json`. Tiêu đề xác thực của môi trường (theo `secretRef`) truyền cho kịch bản qua biến `SUT_HEADERS` (JSON). Không kiểm giai đoạn 7 đã mở khi đo (như `saveEnvironments`) | Bám mục 5.2; cần cho môi trường có đăng nhập |
| 27 | 161 | FR-S7-17, DDD-06 (đóng DEF) | DEF nguồn Hiệu năng không có TC; bước UAT đóng được khi lần đo gần nhất của NFR (mã yêu cầu của DEF) trên bản build của DEF đạt | FR-S7-17 |
| 28 | 159 | DDD-07 mục 3.2 | Hồ sơ đánh số ba chữ số (`permits/001.yaml`, `scans/`, `findings/`, `drills/`); `RollbackDrill` không có trường mã, số thứ tự lấy từ tên tệp. Còn lệch: lược đồ `EvidencePack.rel` trong openapi dùng mẫu mã chung, không nhận `REL-0.1.0`; sửa ở M4.4 (đã đóng ở điểm 34) | Phát hiện khi dựng mô hình |
| 29 | 160 | DDD-07 mục 2.1, 2.2 | Tài liệu của tác tử `compose` có mã cố định: mô tả hạ tầng `REL-HT`, CI/CD `REL-CICD`, rollback `REL-RB` (SCR-65, SCR-66 tìm theo mã). Tác tử cần ít nhất một môi trường (SYS-02). Template RELEASE chỉ có bản tiếng Việt như các template khác của gói (gói khai báo `languages: [vi]`), trong khi kế hoạch ghi "template hai ngôn ngữ" | Màn hình cần tìm tài liệu theo mã; bám gói hiện có |
| 30 | 160 | DDD-07 mục 5.1 (`checkInfra`) | Bước 1: bộ mẫu bí mật có sẵn (cặp `password:` hay `token:` kèm giá trị từ 6 ký tự, khóa riêng, mã truy cập có tiền tố quen thuộc, địa chỉ có mật khẩu) luôn chạy; Gitleaks chạy thêm khi dự án cấu hình công cụ `secrets` là Gitleaks (`detect --no-git --source docs/RELEASE`), không chạy được thì chỉ dùng bộ mẫu. ERR-S7-09 kèm `file`, `line`, `locations`, không có giá trị. Bước 2: bảng triển khai nhận theo cột "Triển khai tại"; công nghệ lúc chạy là bảng công nghệ của TSD không nằm dưới tiêu đề "công cụ phát triển"; ô nhiều tên ("A và B") tách từng tên; công nghệ được tìm trong bảng công nghệ của mô tả hoặc `package.json`, tệp Compose dưới `infra/`; công nghệ ngoài TSD chỉ xét ở bảng công nghệ. Khác biệt là `Violation` loại `rule`, `check` CHK-S7-09 | Máy không có Gitleaks vẫn chặn được bí mật; quy tắc đối chiếu cần cụ thể để kiểm được |
| 31 | 162 | Prototype SCR-65, SCR-66, SCR-67 | SCR-65: chưa có nút "Duyệt mô tả hạ tầng" và cột "Bản build đang chạy" (thuộc REL, M4.4); SCR-66 hiện bảng "Các bước" của tài liệu CI/CD thay cho sơ đồ luồng; SCR-67: ô chọn môi trường chỉ có môi trường không phải production và có địa chỉ; thêm "Tạo CR" (đổi ngưỡng) cạnh "Tạo DEF"; liên kết "Sang văn bản cho phép pentest" để M4.4 (SCR-68 chưa có) | Phần thiếu phụ thuộc M4.4 |
| 32 | 162 | Kế hoạch P0, P2 (tệp TSK do sản phẩm ghi) | `TSK-022` thêm `getTraceReport`, `TSK-094` thêm `listIntegrationApis`, `saveFrAssignment` (đã có trong `tools/plan/spec` từ M4.2 nhưng tệp TSK do sản phẩm ghi không được sinh lại); test bảng phủ P0, P2 về 100 % như `gen.py --check` | Test hỏng từ M4.2 |
| 33 | 161, 162 | NFR-09 | Máy đám mây không tải được k6: phép đo thật NFR-09 trên dự án mẫu (kịch bản `tools/dev/perf/NFR-09.js`, `scenarios.yaml`, công cụ k6 trong `tools/dev/tools.sdlc-studio.yaml`) chạy ở phiên Windows | Hạn chế mạng |

## 4. M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7 (TSK-163 đến 168)

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| 34 | 159, 165 | DDD-07 mục 3.2; openapi | `EvidencePack.rel` dùng mẫu mã REL (`REL-x.y.z`); đóng phần còn lệch của điểm 28 | Lược đồ cũ không nhận `REL-0.1.0` |
| 35 | 163 | DDD-07 mục 3.2, 5.3; `docs/DDD/_data` | Thêm `ScanRun.resolvedAddresses` (mọi IP phân giải ở bước 2), `SecurityFinding.rule` (mã quy tắc của công cụ; cùng quy tắc và vị trí là cùng một phát hiện) | Mục 5.3, 5.4 yêu cầu ghi IP và gộp trùng mà lược đồ chưa có trường |
| 36 | 164, 165 | DDD-07 mục 6; openapi; kế hoạch P4 | Thực thể kết quả `PentestImport` (`findings`, `skippedRows`) và điểm cuối mới `getEvidencePack` (SCR-72 đọc gói đã lập): 113 thực thể, 184 điểm cuối; kế hoạch P4 thêm hai mục vào TSK-164, TSK-165 (phủ 78/78) | Màn hình cần số dòng không đọc được và gói đã lập |
| 37 | 164 | DDD-07 mục 5.4; DDD-05 (`tools.yaml`) | Ánh xạ cột CSV ở `tools.yaml`, khóa `pentestReport` (`columns`, `levels`, `delimiter`); bỏ trống thì nhận tên cột thường gặp tiếng Việt, tiếng Anh; dòng thiếu mô tả, mức hoặc vị trí bị bỏ qua và được đếm | Báo cáo của đơn vị ngoài có định dạng khác nhau |
| 38 | 163 | DDD-07 mục 5.3; `core/tools` | `tools.runActiveScan`: cấu hình mặc định ZAP (`zap.sh -cmd -autorun {plan}`, kế hoạch tự động khóa vào một nguồn gốc, `resultMode: exit_code`, báo cáo SARIF trong thư mục tạm riêng); hẹn giờ bằng min(thời gian còn tới `endsAt`, `timeoutSeconds`); lỗi ở bước 5 ghi `ScanRun.outcome = failed` và trả ERR-S7-06 (`refusalCode` chỉ dùng cho ERR-S7-01 đến 04); `targetSystem` khớp mã hoặc tên dự án; địa chỉ coi là production khi khớp môi trường production hoặc không khớp môi trường nào; nhiều văn bản hợp lệ thì chọn văn bản có `endsAt` muộn nhất | Mục 5.3 chưa nói cụ thể |
| 39 | 164 | DDD-07 mục 4, 5.8 | Đổi trạng thái phát hiện khác Chấp nhận rủi ro: Người soạn hoặc vai trò An toàn thông tin; mở lại từ Chấp nhận rủi ro xóa lý do và người chấp nhận | Bảng quyền chỉ nói Chấp nhận rủi ro |
| 40 | 163 đến 166 | DDD-07 mục 5.8; điểm 24 | Kiểm vai trò An toàn thông tin, Vận hành: cổng 7 không có vai trò đó (dự án mức Trung bình) thì mọi vai trò ký của cổng 7 được nhận | Dự án Trung bình gộp hai vai trò |
| 41 | 166 | DDD-07 mục 5.6 | Phạm vi mặc định của REL: mã đã giao (FR của TSK đã nghiệm thu, DEF đã đóng) chưa nằm trong REL trước; trùng mã REL thì SYS-02; `recordDeployment` cần Vận hành, cổng 7 chưa Đã ký thì ERR-S7-08 trước khi xét chuyển trạng thái | Bám BR-S7-24 |
| 42 | 165 | DDD-07 mục 3.2 và 5.5 | Khóa checklist `rollback` (bảng thực thể) thay cho `rollback_plan` (mục 5.5); giao diện nhận cả hai | Hai chỗ của DDD-07 lệch nhau, theo bảng thực thể |
| 43 | 165 | DDD-07 mục 5.5 | Tệp zip gói bằng chứng nằm ngoài repo (`exports/<mã>/evidence/<REL>.zip`, xác định: thời điểm tệp cố định); biên bản nghiệm thu DOCX dựng qua xuất bản dự án (tạo một bản ghi xuất bản), không dựng được thì dùng Markdown; thành phần chữ ký có mặt khi các cổng bắt buộc trong 1 đến 6 và 8 đã ký | Repo không chứa tệp nhị phân lớn |
| 44 | 167 | DDD-07 mục 8 (CHK-S7-01) | NFR hiệu năng là dòng của `scenarios.yaml` cộng NFR mà bảng NFR của SRS ghi cột Loại hoặc Nhóm là hiệu năng (SRS của SDLC Studio chưa có cột này, nên chỉ `scenarios.yaml`); bản build nộp vào cổng là bản build của REL Dự kiến có phiên bản lớn nhất | Cần một nguồn xác định. Bổ sung ở điểm 64 |
| 45 | 163 đến 167 | Kế hoạch P4 (đường dẫn tệp) | Điểm cuối đặt ở `packages/server/src/routes/stages.ts` như các giai đoạn trước, không ở `packages/stages/s7/src/routes.ts`; bộ nạp mã REL ở gói s7 (`loadReleaseCodes`), không ở `core/trace/loaders.ts` | Bám mẫu sẵn có, lõi không phụ thuộc gói giai đoạn |
| 46 | 168 | Prototype SCR-65, SCR-68 đến 73 | SCR-65 chưa có nút "Duyệt mô tả hạ tầng" (duyệt qua cổng 7, không có điểm cuối); SCR-68 nhập thời gian bằng ô ngày giờ của trình duyệt; SCR-69 bỏ thẻ "Biện pháp chưa kiểm chứng" (không có điểm cuối), công cụ chỉ ZAP (bỏ Nuclei), địa chỉ là ô nhập có gợi ý để yêu cầu ngoài phạm vi vẫn có bản ghi từ chối; SCR-71 bỏ ô Ghi chú (không có trường); SCR-73 "Người thực hiện" là người đang đăng nhập, bỏ liên kết release notes (giai đoạn 8 chưa có màn hình); SCR-70 sửa theo vai trò Vận hành (DDD-07 mục 5.8; SRS ghi Người soạn) | Bám hợp đồng API đã có |

## 5. M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng (TSK-169 đến 175)

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| 47 | 169 đến 174 | DDD-08 mục 6; openapi; kế hoạch P4 | Thêm điểm cuối `listOpsItems` (`GET .../s8/ops-items`), `listUgItems` (`GET .../s8/ug-items`) và thực thể `OpsItem`, `OpsStep`, `UgItem`, `UgStep` (117 thực thể, 186 điểm cuối, mọi điểm cuối đã làm); kế hoạch P4 thêm vào TSK-170, TSK-171 (phủ 84/84) | SCR-74, SCR-76, SCR-77 cần danh sách mục, bước, trạng thái chạy thử |
| 48 | 170 đến 173 | DDD-08 mục 3.2, 6 | `TrialRun` ở đầu ra thêm `seq`, `stale` (cờ "đã lệch mã băm"); `UpdateItem` thêm `baseHash` (`updated` chỉ nhận khi mã băm hiện tại khác); `ReleaseNotes` thêm `content`, `missing`; `rel` của `ReleaseNotes`, `UpdateItem` dùng mẫu mã REL; `Screenshot` thêm `rel`, `original` (giai đoạn 8); `getUgCoverage` thêm `itemIssues`; `listGuideScreenshots` trả `{screenshots, failures}` | Màn hình cần các trường này; bám mục 4, 5.6 |
| 49 | 170 | DDD-08 mục 3.1; DDD tổng quan mục 3.4 | Hai chỉ thị mới của lõi `sdlc:steps`, `sdlc:rollback` (không tham số, sau chỉ thị phải là bảng) đánh dấu bảng bước và bước quay lui của mục OPS; DDD tổng quan ghi "Bốn chỉ thị", nay là sáu. Loại bảng không mã mới `UGERR` | Cần phân biệt hai bảng bước trong một mục |
| 50 | 170 | DDD-08 mục 5.1; `saveSection` | Lõi thêm `SaveOptions.guards` (kiểm tra của gói giai đoạn chạy trước commit); máy chủ truyền kiểm tra của gói 8: ERR-S8-06 (bí mật) trước ERR-S8-08 (mục thao tác thiếu bước hoặc bước quay lui). Bước không có lệnh trong mã nội dòng hay tên nút trong ngoặc kép (FR-S8-14) là vi phạm của `checkOpsDocs` nhưng không chặn lưu. Loại mục đọc từ dòng "Loại" của bảng thuộc tính; vắng dòng này thì mục có bảng bước là mục thao tác | Lõi không nhập gói giai đoạn (ADR-011) |
| 51 | 169 đến 174 | ADR-011 (ranh giới gói) | Gói 8 không nhập gói 7: đọc REL (`.sdlc/stages/S7/releases`), bộ mẫu bí mật, bảng CMP của TSD bằng bản chép nhỏ ở `s8/src/s7-data.ts`. `createRelease` của gói 7 nhận hàm móc tùy chọn; máy chủ truyền `releaseUpdatesHook` của gói 8 để tệp `updates/<REL>.yaml` vào cùng commit tạo REL (REL đầu: danh sách rỗng; commit của REL trước là commit đầu tiên của tệp REL đó) | Tránh phụ thuộc vòng, giữ ranh giới |
| 52 | 172 | DDD-08 mục 5.4, TSD (công nghệ) | Đánh dấu vùng bằng `pngjs` (MIT) thay cho `sharp` (kéo theo libvips LGPL, ngoài danh sách giấy phép): khung 3 điểm ảnh nằm ngoài hộp phần tử và ô số bước | Giấy phép. Thêm `pngjs` vào bảng công nghệ của TSD |
| 53 | 172 | DDD-08 mục 5.4, 9; NFR-02 | Tài khoản mẫu của vai trò nằm ở kho bí mật, khóa `sdlc-studio/sample-account/<dự án>.<vai trò bỏ dấu>` (giá trị JSON `{username, password}`; DDD ghi khóa 3 đoạn, không khớp mẫu khóa của kho); kịch bản chụp dùng `{{account.username}}`, `{{account.password}}` ở giá trị `fill`. Ngôn ngữ giao diện của sản phẩm mặc định là vi, en. "Gọi lại 1 lần" là chạy lại cả kịch bản của mục; hai bước kịch bản cùng một bước UG thì ảnh sau thay ảnh trước | Mục 5.4 chưa nói cụ thể |
| 54 | 169 | DDD-08 mục 2.2, 5.8 | Nhóm nghiệp vụ của cổng 8 là các vai trò ký không phải "Vận hành" (mặc định "Đơn vị nghiệp vụ"; DDD ghi Chủ sản phẩm); cổng 8 chỉ có một vai trò thì vai trò đó ký cả hai nhóm. Ghi cảnh báo, chạy thử cần vai trò Vận hành | Bám vai trò mặc định của SCR-05 |
| 55 | 169 | Kế hoạch TSK-169 | Ba template `ops@1`, `release-notes@1`, `ug@1` chỉ có bản tiếng Việt (gói khai báo `languages: [vi]`), như điểm 29 | Bám gói hiện có |
| 56 | 171, 173 | DDD-08 mục 5.3, 5.5; điểm 30 | Mã băm mục bỏ khoảng trắng cuối dòng và dòng trống cuối; đơn vị release notes thiếu mã là SYS-02 kèm `file`, `missing`; release notes phải có phần đầu YAML (`type: OPS`, mã `OPS-RN-...`) để chỉ mục truy vết đọc được | Cần xác định |
| 57 | 171 | DDD-08 mục 5.7; FR-S8-12 | Ảnh trong bản xuất: cú pháp `![..](đường dẫn)` hoặc ô bảng chỉ gồm đường dẫn `.png`; HTML nhúng dữ liệu nội tuyến, DOCX rộng tối đa 600 điểm ảnh; bản xuất en dùng `images/<REL>/en/` khi có, không thì dùng ảnh gốc | Mục 5.7 chưa nói cú pháp |
| 58 | 169 đến 175 | Kế hoạch P4 (đường dẫn tệp) | Điểm cuối ở `packages/server/src/routes/s8.ts` (không ở `packages/stages/s8/src/routes.ts`); kiểm tra runbook ở `ops.ts` (không ở `ops-check.ts`); `sign.ts` không đổi (BR-COR-26 đã có ở `state.ts`, thêm test cổng 8) | Bám mẫu của điểm 45 |
| 59 | 175 | Prototype SCR-74 đến 80, SCR-11 | SCR-74, SCR-77, SCR-79 sửa nội dung qua trình soạn tài liệu (nút "Mở <mã>"), không có trình sửa mục riêng; SCR-75 "CMP liên quan" là một mã (API nhận một chuỗi), thêm ô "Mục OPS xử lý"; SCR-76 người chạy là người đăng nhập, ngày nhập bằng ô ngày của trình duyệt; SCR-77 bảng ảnh từng bước thay bằng số bước có ảnh, hai nút xuất gộp thành liên kết SCR-09; SCR-78 hiện đường dẫn ảnh (chưa có điểm cuối trả tệp ảnh giai đoạn 8), không sửa vùng đánh dấu, ô chụp chỉ có REL, môi trường, mã UG; SCR-79 nội dung chỉ đọc, không có cột trạng thái release notes trong danh sách REL; SCR-80 bỏ bảng "Ảnh cần chụp lại" (liên kết SCR-78), không đặt lại "Cần cập nhật"; SCR-11 ở cổng 8 lọc tài liệu và cờ theo nhóm ký của vai trò đang chọn | Bám hợp đồng API đã có. Phần hiện ảnh của SCR-78 đã làm ở điểm 62 |
| 60 | 172, 175 | Hợp đồng API (đề xuất mốc sau) | Chưa có điểm cuối trả tệp ảnh của `docs/UG/images` cho SCR-78 hiện ảnh; ghi để xét ở M4.6 hoặc Pha 5. Đã đóng bởi điểm 62 (điểm cuối `downloadGuideScreenshot` làm ở M4.6) | Phát hiện khi làm giao diện |

## 6. M4.6. Đóng Pha 4 (TSK-176, 177)

| STT | TSK | Chỗ sửa | Sau | Lý do, đề nghị cập nhật tài liệu |
|---|---|---|---|---|
| 61 | 177 | DDD-00 mục 5 (`approveSubmission` bước 4, ERR-GAT-04); DDD-08 mục 5.8 | Ở cổng 8, cờ chưa xử lý chỉ chặn vai trò ký thuộc nhóm của tài liệu bị gắn cờ (Vận hành: `docs/OPS`; nhóm nghiệp vụ: `docs/UG`); tài liệu ngoài hai nhóm vẫn chặn mọi vai trò. Lõi thêm `SignOptions.flagApplies`, máy chủ truyền `flagBlocks8` của gói 8 cho cổng 8; hồ sơ ký vẫn ghi đủ cờ. Cùng quy tắc lọc của SCR-11 | Trước đây Vận hành bị chặn bởi cờ của hướng dẫn sử dụng mà SCR-11 không hiện (ghi ở bàn giao M4.6) |
| 62 | 175, 177 | DDD-08 mục 6; openapi; `_data/endpoints.yaml` | Thêm `downloadGuideScreenshot` (`GET .../s8/screenshots/file?path=`, trả PNG; chỉ nhận đường dẫn dưới `docs/UG/images/` hoặc `.sdlc/stages/S8/screenshots/`, sai đường dẫn là SYS-02, không có tệp là SYS-03); SCR-78 hiện ảnh thu nhỏ, bấm mở ảnh gốc. 117 thực thể, 187 điểm cuối. Đóng điểm 60 | SCR-78 cần hiện ảnh như prototype |
| 63 | 177 | DDD tổng quan mục 6.2 (bước thu thập); DDD-07, DDD-08 mục 8 | Hàm thu thập nhận thêm `head` (đầu nhánh lúc thu thập). `s7-golive` và `s8-docs` đọc trạng thái (`.sdlc/stages/S7`, `S8`, môi trường, dự án, hồ sơ ký cổng 8, DEF) ở `head`, đọc tài liệu ở commit nội dung. Trước đây đọc hết ở commit nội dung (commit cuối sửa `docs/RELEASE` hoặc `docs/OPS`, `docs/UG`), nên REL, kết quả đo, diễn tập, chữ ký cổng 8 ghi sau lần sửa tài liệu cuối không được thấy (trên dự án mẫu: "chưa có REL ở trạng thái Dự kiến" dù đã có REL) | Lỗi tìm được khi chạy `p4-close.mjs` trên dự án mẫu |
| 64 | 177 | DDD-07 mục 8 (CHK-S7-01); điểm 44 | Bảng NFR không có cột Loại hoặc Nhóm (SRS của SDLC-STUDIO): NFR có lời mô tả về phân vị P90, P95, P99, thời gian phản hồi hoặc thông lượng là NFR hiệu năng. Trên dự án mẫu ra NFR-09; CHK-S7-01 đòi kịch bản tải cho NFR-09 | Không có quy tắc này thì CHK-S7-01 đạt mà không đo NFR nào; điều kiện TSK-177 "k6 đo mọi NFR hiệu năng" |
| 70 | 176 | DDD-00 mục 5 (bộ chạy trình duyệt, `validateBrowserJob`); DDD-08 mục 5.4 | `accountRef` của việc chạy trình duyệt nay được nhận (chuỗi 1 đến 100 ký tự); trước đây mọi `accountRef` bị từ chối SYS-02, nên mục UG có vai trò áp dụng không chụp được ảnh nào (ERR-S8-05) | Lỗi tìm được khi chạy e2e chụp ảnh thật bằng Chromium |
| 71 | 176, 177 | DDD-00 mục 5.15 (máy chủ); DDD-08 mục 5.4 | Mọi phản hồi API (kể cả 401) có tiêu đề `X-Sdlc-Version` mang phiên bản bản build; `fetchRunningVersion` đọc trường `version` của thân, không có thì đọc tiêu đề này. Môi trường SIT là bản cài SDLC Studio (cần phiên) nay đối chiếu được bản build | `getSession` cần cookie phiên nên chụp ảnh trên SIT của dự án mẫu luôn báo ERR-S8-04. Có thể bị quét ZAP ghi là lộ phiên bản (mức Thấp) |
| 72 | 176 | Kỹ năng tác tử `user-guide` (gói 8) | Cột Ảnh ghi dạng `![Bước n](images/<REL>/<ngôn ngữ>/<UG>-<bước>.png)`, không ghi đường dẫn trần | Đường dẫn trần như `images/REL-0.1.0/vi/UG-01-1.png` bị bộ đọc truy vết hiểu thành mã `REL-0.1`, `UG-01-1` (CHK-COR-03 không đạt) |
| 73 | 176 | Kế hoạch TSK-176 ("ảnh chụp ... ở `.sdlc/stages/S4`") | Ảnh prototype của SCR-65 đến SCR-80 đã có từ hồ sơ cổng 4 (77 SCR), không chụp lại; e2e kiểm axe trên cả 16 màn hình thật | Hồ sơ cổng 4 đã ký |

## 7. Điểm còn mở

| STT | Điểm | Đề xuất |
|---|---|---|
| 65 | DEF-P4-009 (viết lại mục có bước xem khác biệt rồi Nhận hoặc Bỏ, nút Viết lại trên SCR-07) chưa làm (điểm M4.2-4) | Đề xuất Hoãn sang đợt sau; chờ chủ sản phẩm quyết |
| 66 | Độ dài lý do trả lại TSK: mã dùng 10 đến 2.000 ký tự (ERR-S5-03, CR số 15 điểm 76), SRS-05 ghi 10 đến 5.000 ký tự (điểm M4.2-4) | Chờ chủ sản phẩm chọn một giá trị; sửa mã hoặc SRS-05 theo giá trị được chọn |
| 67 | Hiệu lực hồ sơ ký so theo mã commit nên gộp nhánh có cùng nội dung vẫn làm cổng về Đang soạn (điểm 2) | Đề xuất cho sau: so hiệu lực theo nội dung (cây của thư mục giai đoạn) thay cho mã commit |
| 68 | `saveEnvironments` cần quyền Người soạn, chưa xét vai trò Vận hành như ghi chú quyền của prototype SCR-65 (điểm 11) | Ghi lại để xét cùng vai trò Vận hành của giai đoạn 8 (điểm 54) |
| 69 | Phép đo thật NFR-09 bằng k6 trên dự án mẫu chưa chạy được trên máy đám mây (điểm 33) | Chạy ở phiên test Windows cuối Pha 4 |
| 74 | Nộp cổng 7 lần đầu tăng phiên bản tài liệu `docs/RELEASE`, làm commit nội dung đổi nên gói bằng chứng lập trước đó lệch (CHK-S7-07) | Hiện tại: nộp, lập lại gói, nộp lại (lần nộp thứ hai không tăng phiên bản; e2e `s8.spec.ts` làm như vậy). Đề xuất cho sau: CHK-S7-07 bỏ qua commit chỉ tăng phiên bản (`gate.bump`) |

Quyết định ngày 08/12/2026 (theo khuyến nghị của gói duyệt): 65 Hoãn DEF-P4-009 sang đợt sau; 66 giữ 2.000 ký tự, sửa SRS-05; 67, 68 để Pha 5; 69 đo trong buổi test Windows; 74 tạm chấp nhận, sửa CHK-S7-07 ở Pha 5.

## 8. Thư viện mới

| Thư viện | Giấy phép | Dùng ở | Ghi chú |
|---|---|---|---|
| `pngjs` | MIT | Đánh dấu vùng trên ảnh chụp hướng dẫn sử dụng (TSK-172, điểm 52) | Chọn thay cho `sharp`, vì `sharp` kéo theo libvips (LGPL), ngoài danh sách giấy phép |

Công cụ ngoài dùng qua bộ chạy công cụ (k6 đo hiệu năng, ZAP quét chủ động, Gitleaks quét bí mật) do người dùng tự cài, không đóng gói cùng sản phẩm.

## 9. Kết quả test trên máy chủ sản phẩm

Buổi test Windows 08/12 đến 10/12/2026 trên máy của chủ sản phẩm (biên bản chi tiết: `tools/dev/p4-windows-ketqua.md`). Bản build 0.1.0-p4.11d0d52. Chủ sản phẩm quyết từng bước trên thẻ quyết định; Tiểu muội thao tác thay dưới tên chủ sản phẩm khi được cho phép.

**Kết quả**

- Bước 1 (build, lint, giấy phép, unit, e2e Chromium và Edge): đạt sau các bản sửa e2e trên Windows (commit 7fce77f đến 11d0d52).
- Dự án mẫu: CR số 17 của dự án mẫu đồng bộ DDD, kế hoạch P4, 37 bản ghi TSK, nhận P4 theo commit gộp (`sdlc plan import --accept P4`). Đồng bộ DDD làm hồ sơ ký cổng 3 hết hiệu lực (BR-COR-04): nộp lại 5 lần, ký lại 09/12 (23 cờ review chấp nhận, xử lý ở Pha 5).
- Cổng 5 dự án mẫu: 11 lần nộp, lần 11 đạt mọi CHK Chặn; review 2 phút 14 giây, 5 cờ chấp nhận; ký 09/12 vai Trưởng nhóm kỹ thuật.
- SIT chính thức (SIT-009 cộng chạy lại SIT-010 đến 013): 352 Đạt, 30 Không đạt, 268 Chưa chạy (37 thủ công, 209 chưa có kịch bản, 22 ghi Loại API nhưng chỉ có kịch bản giao diện). TC-S6-007, 008 viết lại theo điểm kiểm DEF-P4-020, chạy riêng đạt. TC-S6-019 Không đạt (DEF-005).
- Không làm trong Pha 4 (chủ sản phẩm chọn 10/12): 25 TC thủ công, UAT, ký cổng 6, các bước giai đoạn 7, 8 (k6 đo NFR-09, ZAP thật, REL-0.1.0, chụp ảnh UG, ký cổng 8 rồi 7).

**Sửa trong buổi test (đã commit ở nhánh pha)**

| STT | Sửa | Commit |
|---|---|---|
| 75 | Test ERR-S6-05 ghi mã BR-S6-02 (CHK-S5-09) | 4a0dc04 |
| 76 | DDD ghi "CR số 16" dạng văn bản như các CR trước, bỏ mã DEF-P4 chưa khai báo (CHK-COR-03; mã CR chỉ khai báo qua `.sdlc/cr`) | d19471e, 9d3d624 |
| 77 | Bảng phủ kế hoạch P0..P4 của repo tách khỏi `npm test` sang `npm run check:plan` và bước CI riêng (CHK-S5-04 chạy unit ở commit nội dung, bỏ qua `.sdlc/`) | f1be262 |
| 78 | AgentRuns.test chờ nút "Lưu mô hình" tới 10 giây (cả bộ trên Windows chậm hơn 1 giây) | 0df6fb9 |
| 79 | Bộ khung SIT: dự án mẫu mức Cao (từ TSK-158 mức Trung bình gộp vai ký cổng 7), `connection: close`, thêm Origin cho lệnh ghi thiếu tiêu đề, xóa repo và worktrees có thử lại trên Windows | 4cee800, ac714f5, f88da71, 0d38159 |

**Điểm mở sang Pha 5**

| STT | Điểm | Đề xuất |
|---|---|---|
| 80 | DEF-003 (Cao): đợt SIT bỏ tiêu đề Origin khi chạy kịch bản giao diện (`sit.ts`), máy chủ được kiểm thử từ chối lệnh ghi | Giữ Origin cho lệnh ghi của kịch bản giao diện; bỏ phần thêm Origin của bộ khung sau khi sửa |
| 81 | DEF-005 (Cao, bảo mật): tệp kết quả đợt chạy ghi cookie phiên trong "Call log" của Playwright khi TC giao diện quá thời gian chờ | Che tiêu đề phiên trong mọi thông báo lỗi trước khi ghi; thêm TC kiểm |
| 82 | DEF-002 (Trung bình): một ECONNRESET trên kết nối dùng lại làm dừng cả đợt SIT (`callSut`, DEF-P4-019) | Thử lại một lần với kết nối mới |
| 83 | 30 TC Không đạt: 6 chờ quyết định từ M4.2, 11 do môi trường Windows chậm, 12 chưa phân tích, TC-DOC-008 không ổn định | Phân tích lại sau khi sửa 80 đến 82; chạy SIT lại |
| 84 | 22 TC ghi Loại API nhưng chỉ có kịch bản giao diện (đợt chạy ghi Chưa chạy) | Sửa Loại hoặc viết kịch bản API |
| 85 | Cổng cho phép test đọc `.sdlc` chạy ở commit nội dung; đổi DDD làm mất chữ ký cổng 3 nhưng cổng 4 vẫn giữ dù DDD-04 đổi | Xét lại phạm vi tài liệu của cổng 4 |
| 86 | 23 cờ review cổng 3 (mô hình mối đe dọa chưa theo CR số 15, gắn NFR, từ mơ hồ, thuật ngữ) và 5 cờ cổng 5 của dự án mẫu | Sửa TSD và cách đồng bộ dự án mẫu |
| 87 | Mở lần đầu chậm trên Windows (documents khoảng 22 giây, plans khoảng 10 giây) | Đo và tối ưu NFR-09 |
| 88 | UAT, ký cổng 6, giai đoạn 7, 8, ký cổng 8 rồi 7 của dự án mẫu | Làm sau khi sửa 80 đến 82 và nộp lại cổng 5 |
