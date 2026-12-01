# Yêu cầu thay đổi số 13. Điều chỉnh thiết kế và tài liệu từ TSK-034 đến TSK-089 (Pha 1)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 13 |
| Ngày | 30/11/2026 |
| Người đề xuất | Claude, khi làm trọn Pha 1 theo quy tắc "làm trọn một lần, duyệt một lần cho mỗi pha" |
| Trạng thái | Đã duyệt: chủ sản phẩm duyệt toàn bộ ngày 01/12/2026, chọn đóng Pha 1 và chuyển phép thử khóa API (tiêu chí 7) sang Pha 2. Đã áp dụng: `openapi.yaml` (mục 1), tài liệu yêu cầu (mục 4), DDD-00 0.9, DDD-01 0.2, DDD-02 0.3 (mục 2) |
| Người soạn | Claude |
| Căn cứ | Kế hoạch đợt P1 (`docs/PLAN/PLAN-P1.md`, TSK-034 đến TSK-089); DDD-00, DDD-01, DDD-02; SRS-00, SRS-01, SRS-02; prototype giai đoạn 4 |

Các điểm dưới đây là chỗ mã phải đi khác tài liệu đã ký, hoặc chỗ tài liệu chưa đủ rõ để làm. Theo quy tắc của pha, mã làm theo phương án khuyến nghị; chủ sản phẩm duyệt hoặc trả lại cả gói ở cuối pha. Số trong cột "Ghi chú" là số mục của sổ ghi chú trong pha (`cr013-ghi-chu.md`).

## 1. Điểm sửa hợp đồng API đã áp dụng vào `openapi.yaml`

| STT | TSK | Chỗ sửa | Sau | Lý do | Ghi chú |
|---|---|---|---|---|---|
| 1 | 046, 048 | `listSignoffs` | Trả `SignoffView[]` (hồ sơ ký kèm `validity`: valid, invalid, superseded) | FR-GAT-14 đòi hiện hiệu lực; lược đồ `Signoff` không có trường này | 17, 18 |
| 2 | 070 | `saveSection` | Thêm `confirmUnsigned` vào thân; `ErrorParams` nhận giá trị boolean | Để `details.confirmable = true` đúng DDD-00 khi sửa tài liệu Đã ký | 39 |
| 3 | 067 | `DomainPackInfo` | Thêm `title`, `languages`, `source`, `templates`, `vagueWords` (tùy chọn) | SCR-21 có bốn thẻ như prototype | 36 |
| 4 | 073, 074 | `getEvalRun`, `EvalStageResult` | `getEvalRun` thêm `suitePath`; `EvalStageResult` thêm `note` | Xem lần chạy của bộ đề khác; lõi đã ghi `note` từ Pha 0 | 42, 43 |
| 5 | 079 | `checkSourceLinks`, `LinkCheck` | Trả mảng `LinkCheck` (một dòng cho mỗi nguồn); `x-store` theo cơ chế thu thập chung của lõi | Một lần kiểm tra cho nhiều nguồn; BR-S1-23 do lõi bảo đảm | 45, 47 |
| 6 | 080 | `listSources` | Trả thêm `report` và `linkChecks` | `Document` không có đường dẫn tệp để SCR-27 tìm báo cáo; chưa có điểm cuối đọc kết quả kiểm tra | 48 |
| 7 | 085 | `answerBrdReviewLine` | `answer` không bắt buộc; thêm `status` (answered, open_item, cr), `crCode` | Sơ đồ trạng thái mục 4 DDD-02 có chuyển sang điểm mở và CR | 51 |
| 8 | 085 | `recomputeExamples` | Trả `ExampleResult[]` (ví dụ, kết quả tính lại, khớp, lý do, phần thiếu) | SCR-37 cần hiện ví dụ lệch | 51 |
| 9 | 085 | `renderDiagram`, `rewriteSection` | `type` một trong flowchart, sequence, state, usecase, mô tả tối đa 20.000 ký tự; chỉ dẫn viết lại 10 đến 2.000 ký tự | Giới hạn chưa ghi trong DDD-02 | 51 |
| 10 | 086 | `answerBrdReviewLine`, `listFunctions` | Thêm `recommendation` (tối đa 500 ký tự), `answer` tối đa 5.000 ký tự; `listFunctions` trả thêm `scope` | Trường "Khuyến nghị cho điểm mở" và bảng phạm vi của SCR-31, SCR-32 | 52 |
| 11 | 087 | `NumericExample.variables` | Giá trị là số hoặc chuỗi (`additionalProperties`) | Kiểu sinh ra trước đó là đối tượng rỗng | 53 |

## 2. Điểm sửa thiết kế ghi vào DDD khi duyệt

| STT | TSK | Tài liệu, mục | Sửa | Ghi chú |
|---|---|---|---|---|
| 12 | Đầu pha | DDD-00, bộ nhớ đệm của CMP-02 | Đọc HEAD từ tệp ref, bộ nhớ LRU cho danh sách tệp, mã băm blob, giới hạn blob 64 MB, `openRepoCached` (giảm thời gian màn hình xem cho NFR-09) | 2 |
| 13 | 034, 035 | DDD-00, phiên bản tài liệu | `bumpVersion` nhận `{docIds, kind, entry}`; so sánh phiên bản gộp vào `versions.ts`; thêm giá trị `draft` cho bản đang soạn; commit của phiên bản v là commit `gate.bump` đặt v | 3, 4 |
| 14 | 043 | DDD-00 mục 4.2 bước 2, mục 4.3 bước 2 | Sửa câu chữ theo sơ đồ trạng thái: nhánh Chờ ký đòi lần nộp chưa đủ chữ ký; cổng không có vai trò ký nào không được coi là "đủ chữ ký" | 12, 13 |
| 15 | 044 | DDD-00, CHK-COR | `CheckContext` thêm `languages`, `layers`; CHK-COR-05 lấy mục cấp 2 của template làm mục bắt buộc; CHK-COR-07 nhận chuỗi tiếng Anh; `glossary.yaml` thêm `avoidEn` | 14 |
| 16 | 045, 046 | DDD-00 mục 4.7, 5.4 | Cổng Mở lại được coi là đã ký khi xét mở giai đoạn sau (để ERR-GAT-06 xảy ra được); quy tắc tăng phiên bản khi nộp; điều kiện và mã lỗi của duyệt, trả lại | 16, 17 |
| 17 | 052 đến 057 | DDD-00, CMP tác tử | `AgentDefinition` thêm `writeFiles`, `keepOut`, `finish`, `beforeUnit`; sự kiện `unitDone`; đóng bản ghi `running` mồ côi khi khởi động; SSE giữ kết nối 15 giây, phát lại theo Last-Event-ID; tác tử review ở `core/gate/review.ts`, `review.json` là mảng Flag, nộp đạt thì tự chạy review | 22 đến 26, 34 |
| 18 | 058 đến 062 | DDD-00, xuất bản | Lệnh `sdlc diagram`; khung HTML theo cú pháp con của Handlebars; lược đồ `template.docx.json`; bộ ghi XLSX tự dựng thay `exceljs` (giấy phép phụ thuộc ngoài ADR-022); kho bản xuất `<thời điểm>-<6 hex>/`; tên tệp `<mã>-<phiên bản>.<ngôn ngữ>[-draft].<đuôi>` | 27 đến 31 |
| 19 | 064, 065 | DDD-00, song ngữ | So sánh bản dịch theo mục cấp 2 (`missing`, `stale`); gói miền kiểm lược đồ khi nạp (sai là ERR-TRC-01); đối tượng lần chạy dịch `<mã>@<ngôn ngữ>[#mục]` | 33, 34 |
| 20 | 068 đến 073 | DDD-00, CR và bộ đề | Trạng thái CR là giá trị tính; mã trong CR là tham chiếu; bước 4 của `crStatus` so theo lịch sử git từ commit `cr.approve`; `submitToGate` tự ghi CR đang mở lại cổng; `expected.yaml` có danh sách `crs`; `startEvalRun` chạy đồng bộ, không đòi kết nối Claude khi không có phần tác tử | 37 đến 39, 42 |
| 21 | 076 đến 079 | DDD-01 mục 3, 5, 8 | `IdeaBrief.attachments` nhận cả xlsx; thêm thực thể `MarketReview`; kết quả kiểm tra đường dẫn lưu ở `.sdlc/stages/S1/collected/link-check.yaml`; `StagePack` định nghĩa trong gói giai đoạn; tầng cổng 1 cho CHK-COR-04 là BRQ; CHK-S1-04 nhận BRQ nối qua cột Cha; skill đặt tên `compose`, `review`; số điểm mở mới lấy lớn nhất cộng 1; quyết định điểm mở dùng quyền `document.edit` | 44 đến 47 |
| 22 | 082 đến 085 | DDD-02 mục 2, 3, 5 | Thư viện `decimal.js`; khối `sdlc-example` gắn với BR theo khóa `br` hoặc BR gần nhất phía trước; cách nhận "BR có công thức"; bảng BR nhận cột "Quy tắc" là tên; CHK-S2-01 nhận BRQ cha qua con cháu; danh mục đơn vị NFR đặt trong gói giai đoạn 2; `scanVagueWords` ở lõi; thêm skill `scope`; kiểm phạm vi viết lại qua `beforeUnit` (ERR-S2-03); quyền của `approveFunctions`, `saveFunctions`, `createCrFromReviewLine` | 49 đến 51 |
| 23 | 040 đến 087 | DDD-00 mục 5.16 (bảng đường dẫn) | Thêm đường dẫn của SCR-08 đến SCR-16, SCR-18, SCR-21 đến SCR-23, SCR-25 đến SCR-29 (`/p/:projectId/stage/1/{idea,clarify,market,objectives,open-items}`), SCR-31 đến SCR-37 (`/p/:projectId/stage/2/{brd-review,functions,spec,screens,api,diagrams,quality}`); nhóm thanh điều hướng "Tác tử và báo cáo", "Giai đoạn" | 21, 25, 32, 41, 43, 48, 52, 53 |

## 3. Cách làm cần chủ sản phẩm xác nhận (giao diện khác prototype)

| STT | Màn hình | Cách mã đang làm | Ghi chú |
|---|---|---|---|
| 24 | SCR-13, SCR-14 | SCR-13 có "Tầng kết thúc" (mặc định BO tới FR, NFR) và "Tỷ lệ theo cặp tầng" thay ô "Lần kiểm tra gần nhất"; tìm mã theo cụm từ, không phân biệt dấu | 8, 10 |
| 25 | SCR-06 | Gộp hai bản ngôn ngữ thành một dòng; "Nộp vào cổng" nộp mọi tài liệu của giai đoạn trừ tài liệu Hết hiệu lực (chưa có hộp chọn tài liệu) | 20 |
| 26 | SCR-11, SCR-12, SCR-18 | SCR-11 chưa báo trước cờ "người soạn là người ký" (SCR-12 hiện cờ); SCR-12 lọc thêm "Bị thay thế"; cột "Qua lần đầu" của SCR-18 là tỷ lệ của cổng | 21 |
| 27 | SCR-22 | Chưa có thanh tiến độ phần trăm (không có số bước dự kiến); bảng chọn mô hình theo tác tử dùng chung trên SCR-05 và SCR-20 | 25 |
| 28 | SCR-09, SCR-07, SCR-21 | Lối vào xuất bản từ SCR-06, SCR-07; nút dịch bằng tác tử trên SCR-07; SCR-21 chỉ đọc, bảng từ mơ hồ thêm cột Ngôn ngữ | 32, 36 |
| 29 | SCR-15, SCR-16 | Thêm thẻ "Đã duyệt"; nhãn "Bị từ chối"; tiêu đề, mô tả chỉ đọc sau khi tạo; còn thay đổi tác động chưa lưu thì khóa Duyệt, Từ chối; thao tác trên CR đã có quyết định trả SYS-02 (SRS-00 không có mã riêng) | 38, 40, 41 |
| 30 | SCR-23 | Hiện số liệu của phần tất định (tỷ lệ phát hiện lỗi, tác động CR theo BR-COR-24); phần chấm có tác tử chưa có đáp án | 43 |
| 31 | SCR-25 đến SCR-29 | Chạy tác tử thì mở SCR-22 thay vì sang màn hình kế tiếp; nhãn ba loại nội dung theo prototype; ghi chú quyết định nối sau quyết định; tách BRD chưa có giao diện (điểm cuối đã có) | 48 |
| 32 | SCR-31, SCR-32 | "Tạo CR trên BRD" mở SCR-16 điền sẵn rồi ghi mã CR vào dòng đánh giá; cột "Số BRQ" đếm mã BRQ trong ghi chú của chức năng | 52 |
| 33 | SCR-33 đến SCR-37 | Đọc bảng khai báo từ SRS bản gốc; lọc theo tài liệu SRS thay cho lọc theo chức năng; SCR-35 chưa có đầu vào, đầu ra từng API; SCR-36 chỉ vẽ lại phía máy chủ cho flowchart, sequence, state | 53 |
| 34 | Bộ đề | Giữ ở `evals/library/` (tên đặt từ Pha 0) thay cho `evals/sdlc-core/sample-project/` | 42 |
| 35 | Cổng 2 | Cấu hình mặc định cần hai vai trò ký (Đơn vị nghiệp vụ, Chủ sản phẩm); một người giữ đủ vai trò ký hai lần | 54 |

## 4. Sửa tài liệu yêu cầu đã áp dụng

| STT | Tài liệu | Sửa | Lý do | Ghi chú |
|---|---|---|---|---|
| 36 | SRS tổng quan 0.9, `docs/SRS/_data/open-items.yaml` | Đóng Open item 25: P95 2 giây, 30 giây cho 5.000 mã, máy tham chiếu là máy Windows của chủ sản phẩm; NFR-09, NFR-10 bỏ chuỗi chờ xác nhận | Chủ sản phẩm chốt ngày 30/11/2026 | 1 |
| 37 | BRD-00 đến BRD-08, BRD tổng quan | Thêm tài liệu cha BRD-SDLC-STUDIO; cột Pha của BRQ-COR-09, 14, 15, 49 thành một số | CHK-S1-05, CHK-S1-07 của cổng 1 | 55 |
| 38 | SRS-00 đến SRS-08, SRS tổng quan | Cột FR cho bảng API; NFR-14 đo được; nhãn Phạm vi, KHI, THÌ cho 38 BR (nội dung giữ nguyên); khối ví dụ số cho BR-COR-21, 23, 24, BR-S6-21; điền 2 ô Kiểm tra; viết lại 2 câu bị đọc nhầm là từ mơ hồ; cột Pha của FR-CHG-01 | 93 vi phạm của cổng 2 | 55 |
| 39 | `docs/BRD/_data/open-items.yaml`, `docs/SRS/_data/open-items.yaml` | Tạo mới từ bảng điểm mở của BRD tổng quan và mục 12 SRS tổng quan | CHK-COR-07 đọc điểm mở từ tệp dữ liệu | 7, 55 |

20 tài liệu tăng phiên bản (BRD thêm 0.1, SRS thêm 0.1), mỗi tài liệu có một dòng bảng ghi nhận thay đổi. Sau khi sửa, cổng 1 và cổng 2 trên tài liệu của SDLC Studio chỉ còn CHK-COR-06 (chưa có bản tiếng Anh); bản tiếng Anh sinh bằng tác tử dịch trong buổi test trên máy chủ sản phẩm. Ngày 01/12/2026 đã đưa 20 bản tiếng Anh do tác tử dịch sinh trên máy Windows (lần chạy thứ hai, 20/20) vào repo; cổng 1 và cổng 2 còn 0 vi phạm.

## 5. Điểm còn mở và đề xuất cho Pha 2

| STT | Điểm | Đề xuất |
|---|---|---|
| 40 | `openapi.yaml` chưa khai báo phản hồi 400 (SYS-02), 404 (SYS-03) cho điểm cuối nào; máy chủ đã trả hai mã này | Thêm phản hồi dùng chung `BadRequest`, `NotFound` và khai báo cho các điểm cuối có trả (danh sách ở ghi chú 9, 18, 24, 31, 35, 40, 42, 47); thêm 200 cho `approveSubmission` khi vai trò đã ký |
| 41 | Đơn vị của tác tử ghi tệp ngoài phạm vi bị loại với ERR-PRJ-05 | Thêm mã lỗi riêng cho trường hợp này vào SRS-00 mục 9 (ghi chú 23) |
| 42 | `RunUnit` chỉ lưu mã lỗi, giao diện không hiện được tên mục bị loại | Thêm `rejectDetail` (ghi chú 50) |
| 43 | `StagePack` khai báo lại trong từng gói giai đoạn | Chuyển kiểu này vào lõi (ghi chú 49) |
| 44 | Chưa cấp trước khoảng 50 mã cho tác tử soạn (bước 4 của `commitUnit`) | Làm cùng tác tử soạn của giai đoạn 3 (ghi chú 23) |
| 45 | FR chưa nối với chức năng của danh sách chức năng | Thêm cột hoặc quy ước nối (ghi chú 53) |
| 46 | Giao diện tiếng Anh dùng "feature list", thông báo lỗi lõi dùng "function list" | Thống nhất một từ (ghi chú 52) |
| 47 | Máy kiểm từ mơ hồ khớp chuỗi con ("một số liệu", "thời gian thực tế") | Xét ranh giới cụm từ (ghi chú 55) |
| 48 | Test "cổng bận thì thử cổng kế tiếp" của `sdlc serve` thỉnh thoảng không đạt khi chạy cả bộ | Theo dõi; chưa thấy lại sau giữa pha (ghi chú 11) |
| 49 | Ngưỡng của BO-02, BO-05, BO-06 | Theo `tools/dev/p1-baseline.md`: BO-02 tạm 60,0 % qua cổng lần đầu, đo lại ở Pha 2; BO-05 100,0 % với 0 dòng thừa; BO-06 cần chủ sản phẩm cho số thời gian thật của đội |
| 50 | So bản xuất DOCX với bản của skill SRS (rủi ro 3) mới kiểm bằng mắt | Kiểm trong buổi test trên máy chủ sản phẩm (ghi chú 29) |
| 51 | Bước `sdlc gate 2` của CI còn `continue-on-error` | Đã bỏ ngày 01/12/2026 sau khi đưa 20 bản tiếng Anh vào repo; CI chặn khi cổng 2 có vi phạm |

## 6. Thư viện mới

| Thư viện | Phiên bản | Giấy phép | Dùng cho |
|---|---|---|---|
| decimal.js | 10.6.0 | MIT | Tính lại ví dụ số tất định (giai đoạn 2) |
| diff | 8.0.4 | BSD-3-Clause | So sánh hai phiên bản tài liệu (SCR-08) |
| docx | 9.15.4 | MIT | Xuất DOCX |
| fflate | 0.8.3 | MIT | Nén bản xuất XLSX |
| nanoid | 6.0.2 | MIT | Phụ thuộc của docx |

Mọi giấy phép nằm trong danh sách của ADR-022; `THIRD-PARTY.md` đã ghi.

## 7. Kết quả test trên máy chủ sản phẩm

Máy Windows Server 2022 của chủ sản phẩm, Node.js 24.22, git hệ thống `core.autocrlf=true`, kết nối Claude bằng thuê bao. Làm trên bản sao của repo, không push. Chi tiết ở mục 3 của `tools/dev/p1-acceptance.md`.

Lần 1 (30/11/2026) đạt: build, lint, giấy phép (732 gói, 0 vi phạm), `sdlc check` 0 vi phạm, `sdlc eval` đúng kỳ vọng, bench P95 1,66; 0,77; 7,51 giây, NFR-09 (301 ms, 861 ms, 1.826 ms), Chromium 17/17, Edge 17/17, DOCX mở đúng trong Word, tác tử dịch sinh bản tiếng Anh cho 20 tài liệu. Lần 1 lộ 6 lỗi, đã sửa ở commit 3a94754:

| # | Lỗi | Cách sửa |
|---|---|---|
| 52 | Claude Code bản mới từ chối công cụ shell khi chỉ truyền `--allowedTools`, lần chạy thành ERR-PRJ-04 nên review không ký được | Truyền cả `--tools` và `--allowedTools`; lần chạy đã hoàn tất thì bỏ qua lời từ chối công cụ shell (`claude/cli-flags.ts`, `claude/errors.ts`) |
| 53 | Git của Windows lấy tệp ra với CRLF nên bước kiểm thay đổi ngoài của `commit` báo ERR-DOC-02 | Tệp chỉ khác đầu nhánh ở CR cuối dòng không tính là thay đổi ngoài; phần ghi thêm (JSONL) đưa về LF (`git/commit.ts`) |
| 54 | Test có hạn giờ riêng 60 giây vượt hạn trên máy chậm | Bỏ hạn giờ riêng, dùng hạn chung của bộ test |
| 55 | CHK-COR-03 báo mã ADR ở bản tiếng Anh là tham chiếu hỏng khi tài liệu khai báo mã chưa có bản tiếng Anh | Mã khai báo ở tài liệu chưa dịch được tra ở bản ngôn ngữ gốc (`trace/check.ts`) |
| 56 | Đồng bộ bản dịch: mục không đánh số không ghép được; xác nhận bản dịch không xóa cờ cũ | Ghép mục không đánh số theo thứ tự; đơn vị cuối của lượt dịch đánh dấu mọi mục được giao là đã đồng bộ (`i18n/`) |
| 57 | Số token vào ghi thiếu phần bộ đệm | Token vào gồm `input_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens` (`claude/normalize.ts`). Lưu ý: số này phản ánh lượng đọc, không phải chi phí; báo cáo chi phí ở Pha 3 cần tách bộ đệm |

Lần 2 (30/11/2026) sau bản sửa: unit test 150 tệp, 1.198 đạt, 3 bỏ qua; dịch lại mục cũ của 20 tài liệu (834 giây, 0 lỗi), mọi mục đồng bộ; `sdlc gate 1`, `sdlc gate 2` 0 vi phạm; cổng 1 nộp, review (96 giây, 4 cờ), xử lý cờ và ký trên web. Review cổng 2 lỗi SYS-01 hai lần vì tác tử ghi thêm trường `id` cho mỗi điểm trong `review.json`; sửa ở commit 5355427:

| # | Lỗi | Cách sửa |
|---|---|---|
| 58 | Lược đồ `review.json` không nhận trường thừa, tác tử chép theo hình dạng `Flag` (có `id`) nên cả lần review bị loại | Bỏ `id`, `resolution`, `resolvedBy` trước khi kiểm lược đồ; skill review ghi rõ không thêm trường (`gate/review.ts`). Đề xuất Pha 2: trả mã lỗi riêng cho review sai lược đồ thay vì SYS-01 |

Lần 3 (30/11/2026) sau bản sửa: review cổng 2 hoàn tất (532 giây, 81 cờ), ký đủ hai vai; cổng 1 và cổng 2 Đã ký trên bản sao.

Giới hạn môi trường, không phải lỗi sản phẩm: Firefox của Playwright không chạy trên Windows Server 2022 (dựa vào CI Linux); `/reports/usage` trả 404 vì báo cáo sử dụng thuộc Pha 3.

Bốn cờ review của cổng 1 cần chủ sản phẩm xem (trên bản sao đã xử lý "Chấp nhận" để thử luồng ký):

1. CHK-COR-09, BRD-01 dòng 113: từ mơ hồ "một số".
2. CHK-COR-10: bảng thuật ngữ ghép "acceptance criteria" với "tiêu chí chấp nhận", nhưng mục 9 của các BRD dùng "tiêu chí nghiệm thu". Cần chọn: đổi tài liệu hoặc đổi bảng thuật ngữ.
3. CHK-COR-10, BRD tổng quan: bản tiếng Việt dùng "Open item n" thay cho "điểm mở".
4. CHK-COR-09, BRD-05 bảng ghi nhận thay đổi: "thêm một số thống kê" chưa nêu thống kê nào.

Đề xuất: sửa cả bốn điểm trong CR đầu tiên của Pha 2 trên sản phẩm (đi qua luồng CR của M1.5), không sửa tay ở cuối Pha 1.

Review cổng 2 nêu 81 cờ trên bộ SRS (39 CHK-S2-09 mâu thuẫn, 41 CHK-S2-10 ví dụ và mã, 1 CHK-COR-10 thuật ngữ); danh sách nguyên văn ở `C:\SDLC Studio\git\p1-windows\g2-flags-lan3.json`. Những cờ nặng nhất:

1. SRS-04 BR-S4-22: quy tắc cho 10 ảnh chụp lại, ví dụ và tiêu chí chấp nhận 5 ghi 12.
2. SRS-05 BR-S5-26: làm tròn 99,95 % thành 100,0 % nên kế hoạch vẫn được duyệt khi còn mục chưa phủ.
3. SRS-01 FR-S1-12: tăng phiên bản mỗi lần chọn phương án, mâu thuẫn FR-DOC-07.
4. SRS-00 SCR-05: vai ký mặc định lệch mục 10 của SRS chi tiết (cổng 1, 3).
5. SRS-08 FR-S8-17: ký theo từng tài liệu với vai "Đào tạo hoặc Đơn vị nghiệp vụ", trái BR-COR-26.
6. SRS-05: cổng 5 ký nhiều lần theo đợt nhưng bảng chuyển trạng thái không có đường từ Đã ký về Đang soạn.
7. SRS-00 FR-CHG-08: không có luồng hủy CR đã duyệt, cổng Mở lại có thể bị chặn mãi.
8. SRS-07 FR-S7-21: nêu 4 điều kiện chặn cổng 7, mục 10 có 8 CHK Chặn.
9. SRS-02, SRS-08: mã trong ví dụ nằm ngoài dấu huyền làm bộ truy vết tạo liên kết sai.
10. SRS tổng quan: dùng lẫn "Open item" và "điểm mở"; dòng 451 dẫn ma trận quyền ở mục 4.1 của SRS-00, đúng là 4.9.

Đề xuất: các cờ thuộc giai đoạn 3 trở đi (cờ 5 đến 8) chưa ảnh hưởng Pha 2; cờ 1 đến 4, 9, 10 và bốn cờ của cổng 1 đưa vào CR đầu tiên của Pha 2 trên sản phẩm. Đề xuất thêm cho Pha 2: cho người ký xử lý cờ hàng loạt (81 cờ hiện là 81 commit, khoảng 4,7 phút qua API, 81 lần bấm trên giao diện).
