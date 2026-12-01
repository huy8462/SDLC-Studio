# Yêu cầu thay đổi số 14. Điều chỉnh thiết kế và tài liệu từ TSK-090 đến TSK-111 (Pha 2)

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 14 |
| Ngày | 01/12/2026 |
| Người đề xuất | Claude, khi làm trọn Pha 2 theo quy tắc "làm trọn một lần, duyệt một lần cho mỗi pha" |
| Trạng thái | Chủ sản phẩm duyệt gói ngày 01/12/2026 ("Duyệt, chạy test Windows"); mục 7 bổ sung sau buổi test. Đã áp dụng trên nhánh của pha: `openapi.yaml` sinh lại (mục 1), SRS-00 0.8, DDD-00 0.10, DDD-01 0.3, DDD-02 0.4, `integrations.yaml`, các tệp `_data` mới (mục 4) |
| Người soạn | Claude |
| Căn cứ | Kế hoạch đợt P2 (`docs/PLAN/PLAN-P2.md`, TSK-090 đến TSK-111, duyệt 01/12/2026 với lựa chọn "Duyệt, sửa bước khi làm"); TSD, DDD-03, DDD-04, DDD-06; SRS-03, SRS-04, SRS-06; prototype giai đoạn 4 |

Các điểm dưới đây là chỗ mã phải đi khác tài liệu đã ký, hoặc chỗ tài liệu chưa đủ rõ để làm. Theo quy tắc của pha, mã làm theo phương án khuyến nghị; chủ sản phẩm duyệt hoặc trả lại cả gói ở cuối pha. Số trong cột "Ghi chú" là số mục của sổ ghi chú trong pha (`cr014-ghi-chu.md`); "R" kèm số là mục của danh sách lệch do tác tử dựng ghi lại (TSK-097 đến TSK-109).

## 1. Hợp đồng API và bộ sinh

| STT | TSK | Chỗ sửa | Sau | Lý do | Ghi chú |
|---|---|---|---|---|---|
| 1 | 092 | Nguồn sinh của DDD | `tools/tsd-ddd/spec/*.txt` chuyển thành `docs/DDD/_data/entities.yaml`, `endpoints.yaml` (bằng `tools/tsd-ddd/to-data.mjs`); bộ sinh là `packages/stages/s3/src/generate.ts`, cho khối GEN của 10 tệp DDD đúng từng byte như gen.py; `openapi.yaml` ghi bằng bộ ghi YAML của lõi và so theo giá trị | Mục 2.1, 5.5 của DDD-03 đặt bộ sinh trong gói giai đoạn 3 | 6 |
| 2 | 092 | Lược đồ của `openapi.yaml` | `Error` có `x-cmp: CMP-15`; thực thể không thao tác nào dùng tới (`InstallConfig`, `ProjectRef`, `ModelCallLog`, `Link`) không ghi vào `components.schemas`, vẫn có bảng trong DDD-00 | Quy tắc `sdlc-schema-ref` ở mục 6.4 của DDD tổng quan | 7 |
| 3 | 111 | Cú pháp dữ liệu của bộ sinh | Thuộc tính và thực thể nhận `schema`, điểm cuối nhận `inputSchema`, `outputSchema` (lược đồ JSON viết sẵn) khi cú pháp kiểu ngắn không diễn tả được (`maxLength`, `allOf`, đối tượng lồng có mô tả, kiểu hợp); cột Đầu vào, Đầu ra của bảng DDD vẫn lấy từ cú pháp ngắn | 28 chỗ `openapi.yaml` bị sửa tay ở Pha 1 (11 điểm của mục 1 CR-013) chưa đưa về nguồn sinh nên CHK-S3-03 báo 37 vi phạm | 12 |
| 4 | 111 | `openapi.yaml` | Sinh lại từ `_data`; CHK-S3-03 còn 0 vi phạm. Nội dung API giữ đúng như CR-013 đã duyệt; thêm hai thực thể vào DDD: `SignoffView` (DDD-00) và `ExampleResult` (DDD-02) | Sau khi đưa sửa tay về nguồn, bảng DDD có đủ thực thể mà API trả về | 12 |
| 5 | 092 | Kiểm `openapi.yaml` | Không dùng Spectral (không thêm phụ thuộc); lược đồ gốc OpenAPI 3.1 và `spectral:oas` thay bằng kiểm cấu trúc tự viết trong `apispec.ts` (oas3-schema, invalid-ref, path-params, operationId duy nhất, tham số, items của mảng). Không kiểm ví dụ và quy tắc mức cảnh báo của Spectral | Giữ ít phụ thuộc; quy tắc cần cho CHK-S3-03 đủ | 8 |
| 6 | 092 | Mâu thuẫn mục 6.4 và mục 7 của DDD tổng quan | Quy tắc `sdlc-errors` (mục 6.4) đòi phản hồi 422 cho mọi thao tác có `x-errors`, còn bảng mã phản hồi mục 7 (CR số 10) cho ERR-PRJ-05 là 403 và ERR-DOC-02, ERR-GAT-07, ERR-AIC-06 là 409. Làm theo mục 7 | Đề nghị sửa câu ở mục 6.4 | 9 |
| 7 | 111 | `integrations.yaml` | API-01 sự kiện có nhãn "Diễn biến từng bước để hiển thị tiến độ"; API-04 số cổng có nhãn "Số cổng từ 1 đến 8"; API-05 kết quả theo giai đoạn có nhãn đủ ba số; API-07 thêm thao tác `browser.captureGuide` (cách gọi `browser.run` của giai đoạn 8 theo SRS-08 mục 8) | CHK-S3-04 báo 13 khác biệt ở Pha 2; nay 0 | 12 |
| 8 | 097 | Hợp đồng API-07 (`browser.run`) | Thêm `ref` ở đầu vào; `url`, `action`, `code`, `timeout` ở kết quả bước; `blocked`, `data` (byte của PNG) ở đầu ra. Địa chỉ ngoài danh sách cho phép và đầu vào sai trả SYS-02; thiếu Chromium trả SYS-07. `accountRef` bị từ chối ở Pha 2 (thuộc giai đoạn 8). Bước click chụp trước khi bấm. Lõi tự đi từng bước chuyển hướng (tối đa 5) để kiểm địa chỉ | SRS không có mã lỗi riêng; mã cần cho CMP-24 | 21, R2 |
| 9 | 094, 108, 102 | Phản hồi chưa khai trong `openapi.yaml` | SYS-02 (400) và SYS-03 (404) ở `chooseArchOption`, `supersedeAdr`, `saveOptionRatings`, `getTestCaseApproval` (chưa duyệt), `editExpectedResult` (trước khi duyệt), bình luận giai đoạn 4; tham số `listScreenshots?capture=false`; đường ảnh `/s4/screenshot-files/{repo,cache}/...`; `exportDesign` | Chưa sửa `openapi.yaml` (đề xuất gộp với điểm 40 của CR-013: phản hồi dùng chung `BadRequest`, `NotFound`) | 16, R7, R11, R15 |
| 10 | 094, 105 | Thuộc tính đề nghị thêm vào `openapi.yaml` và DDD | `ArchOption` thêm `id` (dạng `<khóa quyết định>.<số>`) và `decisionTitle`; `ExpectedEdit` thêm `reason`, `editedBy`, `editedAt` (DDD-06 mục 5.2 đòi lý do; SCR-58 hiện lịch sử). Mã đã ghi ba trường này vào tệp YAML; hợp đồng không cấm thuộc tính thừa nên test hợp đồng vẫn đạt | Chưa sửa `openapi.yaml` | 1, 16, 23, R1 |
| 11 | 102 | Dòng danh sách có thuộc tính thừa | `listScreenDesigns` thêm `designed`, `fileExists`, `name`, `frCodes`, `srsDocId`, `phase`, `designStatus`, `requiredStates`, `missingStates`, `missingFields`, `extraFields`; `listScreenshots` thêm `source`, `current`, `url`. Fastify cắt thuộc tính thừa khi tuần tự hóa, nên ba thao tác này gửi JSON đã tuần tự sẵn | Màn hình SCR-49, SCR-51 cần các trường này | R11 |

## 2. Điểm sửa thiết kế ghi vào DDD khi duyệt

| STT | TSK | Tài liệu, mục | Sửa | Ghi chú |
|---|---|---|---|---|
| 12 | 090, 091 | DDD-03 mục 5.2 | `options.yaml` có thêm danh sách `decisions` (khóa, tiêu đề, bối cảnh) để lập bối cảnh của ADR; mã phương án `<khóa>.<số thứ tự>` giữ ổn định bằng quy tắc chỉ thêm cuối. Chọn phương án là 2 commit (cấp mã ADR qua bộ đếm, rồi `options.yaml` và sổ ADR). `supersedeAdr` tạo ADR mới ở Đã chọn ngay và chuyển ADR cũ sang Bị thay thế trong cùng commit; chọn lại phương án khác cũng vậy (một ADR Đã chọn mỗi quyết định, BR-S3-22); chọn lại đúng phương án đang chọn là SYS-02 | 1, 3, 4, 16 |
| 13 | 091 | DDD tổng quan, lõi | Bộ đọc bảng Markdown dùng chung chuyển vào `packages/core/docstore/tables.ts` cho gói s3, s4, s6; gói s1, s2 giữ bản riêng | 2 |
| 14 | 092 | DDD tổng quan mục 6.1 | Ảnh chụp cổng nạp thêm tệp đặc tả `.yaml`, `.yml`, `.json` ngoài `_data` trong thư mục của giai đoạn (`isSpecFile`) để CHK-S3-03 đọc `openapi.yaml`, `integrations.yaml` | 10 |
| 15 | 092 | DDD-03, cách hiểu CHK-S3 | CHK-S3-08 thiếu `stateful-objects.yaml` là vi phạm Chặn; mỗi đối tượng có trạng thái cần ít nhất một sơ đồ trạng thái. CHK-S3-01, 02 đọc bảng gán trong TSD khi chưa có `assignment-rules.yaml`. NFR-01 đến 08 lấy từ chỉ mục. CHK-S3-05 đạt khi ít nhất một ADR ở cột ADR tồn tại. CHK-S3-09 tính tham chiếu gián tiếp qua thuộc tính của thực thể. CHK-S3-12 đếm sơ đồ ở cả TSD và DDD. CHK-S3-03 chỉ sinh lại tệp DDD ngôn ngữ gốc. `compareApiSpec`: API chỉ có trong danh mục coi như tập mã lỗi rỗng; "Như API-nn" lấy mã của API đó | 11 |
| 16 | 093 | DDD-03 mục 5 | Không có dữ liệu "không có ràng buộc": `constraints.yaml` đã lưu (kể cả danh sách rỗng từ nút "Xác nhận không có ràng buộc" trên SCR-39) là xác nhận. Điều kiện trước, thiếu mục hiện trạng, CMP sai thứ tự dùng SYS-02 kèm lý do; mất mã CMP, ADR là ERR-DOC-04. Tác tử `options` chỉ được viết khung TSD và mục "Kiến trúc hiện trạng"; `compose-ddd` mỗi đơn vị đúng một CMP; bảng gán do `compose-tsd` sinh vào khối `GEN:ASSIGN_FR`, `GEN:ASSIGN_CMP` của TSD; bộ sinh từ chối liên kết tượng trưng | 14, 15 |
| 17 | 094 | DDD-03 mục 3.3, lõi | Lõi từ chối chỉ thị `declares=THREAT` và `declares=TECH` (loại không có mã, không có trong sổ loại mã). Gói giai đoạn 3 đọc hai bảng này theo tên cột. Đề nghị thêm khái niệm "loại không mã" vào sổ loại mã của lõi ở Pha 3 | 17 |
| 18 | 094 | DDD-03 mục 5.7, SRS-03 SCR-40 | Quyền chọn phương án và thay ADR: `gate.approve` với vai trò ký cổng 3 có tên chứa "Kiến trúc sư" hoặc "Architect" (theo DDD). SRS-03 SCR-40 ghi "Chọn: Người soạn", mâu thuẫn; đề nghị sửa SRS-03 | 16 |
| 19 | 092 | Bộ sinh | Bộ sinh cố định thông tin riêng của SDLC Studio (phần `info`, địa chỉ máy chủ, tên cookie, CMP của `Error`); dự án khác cần đưa thành cấu hình (Pha 3) | 13 |
| 20 | 098 | DDD-04 mục 3 | `tokens.json` thật (định dạng W3C, nhóm `color`, thêm radius, shadow, size, thành phần là đối tượng) khác thực thể `DesignTokens` (`colors`, `components: string[]`): lưu nguyên tệp, dựng dạng API bằng `designTokensView`. `ScreenDesign.state` nhận cả `role:<quyền>` (DDD, openapi) và `role-<slug>` (DDD-04 mục 5.1, dữ liệu thật). `commit` của `Screenshot`, `A11yViolation` nhận 7 đến 40 ký tự hex (tệp đặt tên theo mã ngắn). `ScreenFlow` thêm `name`. Tệp kết quả a11y và chạy luồng theo định dạng của `tools/uiux/capture.js`. Bộ đọc thêm kiểm: một luồng mỗi UC, đầu cạnh thuộc nút của luồng, cặp (SCR, trạng thái), tệp ảnh, tên kích thước và mã bình luận duy nhất | 22, R3 |
| 21 | 099 | DDD-04, CHK-S4 | Ảnh chụp cổng không có HTML, CSS của prototype và lịch sử git, nên CHK-S4 đọc đối tượng git tại `snap.commit` (đồng bộ, đệm theo ảnh chụp, qua `gate-input.ts`). Quét CSS theo `verify.py`. Kiểm tài nguyên từ xa thuộc CHK-S4-05. CHK-S4-04 chạy cả kiểm tĩnh luồng; bộ chọn bấm thêm `[href$="<đích>/default.html"]`. Pha của màn hình là pha nhỏ nhất của các FR của nó | R5 |
| 22 | 099, 103 | DDD tổng quan mục 7, DDD-04 mục 5.3, 5.5 | Đường `/prototype`: CSP thêm `style-src 'self' 'unsafe-inline'` (CSS token nội dòng theo DDD-04 5.5), `frame-ancestors 'self'; sandbox allow-scripts`, `X-Frame-Options: SAMEORIGIN`. Đường này cần phiên hoặc mã thông hành trong đường dẫn (HMAC, 12 giờ, hết hiệu lực khi máy chủ khởi động lại) thay cho "không cần phiên", để trang khác không đọc chéo được prototype. Đề nghị DDD tổng quan ghi prototype là ngoại lệ CSP thứ hai | 24, R5, R15 |
| 23 | 100 | DDD-04 mục 5.3 | Lần chụp đủ (mọi SCR, mọi trạng thái) ghi luôn kết quả thu thập `a11y.yaml`, `flows.yaml` của cổng 4 trong cùng commit, nên CHK-S4-04, 06 đọc được mà không cần bước thu thập riêng. Cặp không chụp được ghi vào `failed`, phần chụp được vẫn commit, rồi điểm cuối trả ERR-S4-04 kèm `scr`, `count`, `commit`. Repo chỉ giữ ảnh `default`; ảnh trạng thái khác ở thư mục đệm có `index.yaml` riêng. Luồng chỉ bấm thử khi không lọc SCR. Review cổng 4 cần Chromium (thiếu thì SYS-07) | R8, R11, R15 |
| 24 | 101 | DDD-04 mục 2.2, 5 | Phạm vi ghi của `revise` cố định là cả `docs/UIUX/prototype` và `screens.yaml`; kiểm sau mỗi đơn vị thu hẹp về SCR được chọn (ngoài SCR là ERR-S4-05). `tokens` không có điều kiện trước riêng (cổng 2 đã ký do lõi kiểm, ERR-GAT-01). Lỗi của `compose` dùng SYS-02; ghi ngoài tệp được phép là ERR-PRJ-05. Tệp màn hình cấm script nội dòng, thuộc tính `on*`, địa chỉ `javascript:`, thẻ `iframe`, `object`, `embed`, `base`; ảnh chỉ là `data:` hoặc tệp trong `../assets/`. Nhập thiết kế: mọi lỗi là ERR-PUB-02, SCR nhập thay nguyên SCR cũ, tệp dùng chung phải giống repo; chặn tệp zip bom | R9 |
| 25 | 102 | DDD-04 mục 5.9, 5.10 | Bình luận: thêm cần `project.read` (DDD-04 5.9 "Mọi quyền"; SRS-04 SCR-50 ghi Người ký, Người soạn); nội dung trên 2.000 ký tự là ERR-S4-02; SCR lạ là SYS-03; chỉ bình luận `new` mới đóng được. Duyệt token lại cùng nội dung trả bản ghi cũ, không commit mới; duyệt mà hash không còn khớp thì coi như chờ duyệt | R11 |
| 26 | 105 đến 108 | DDD-06 mục 4, 5 | Định dạng `br-thresholds.yaml` chưa thiết kế: `items: [{br, G, N, note?}]`, dòng ghi đè số đếm tự động. Đếm ngưỡng: "=" trần tính khi theo sau là số hoặc tham số chữ in hoa; "từ A đến B" là hai ngưỡng; N chỉ đếm "NGOẠI LỆ:" có dấu hai chấm. Mẫu dữ liệu cá nhân dùng bộ mặc định cài sẵn (CCCD 12 số, số thẻ qua Luhn trừ thẻ thử công khai, thư điện tử có miền thật, quét bí mật) vì gói miền chưa có mẫu. CHK-S6-08 dùng bộ thu thập `tc-approval`. CHK-S6-10 cờ thêm BR có G ngưỡng mà ít hơn 2×G TC loại biên. CHK-S6-01 chặn khi bảng TC thiếu cột "Yêu cầu nguồn". Skill đặt tên `test-design` (DDD-06 2.2 ghi `srs-test-support`). `editExpectedResult` là 2 commit (sửa ô, rồi ghi `ExpectedEdit` với commit của lần sửa). Duyệt lại bộ TC đặt mốc mới và giữ lịch sử sửa (DDD-06 mục 4 chưa có bước duyệt lại) | 23, R1, R4, R6, R7, R14 |

## 3. Cách làm cần chủ sản phẩm xác nhận (giao diện khác prototype)

| STT | Màn hình | Cách mã đang làm | Ghi chú |
|---|---|---|---|
| 27 | SCR-40, SCR-41 | Không có điểm cuối liệt kê ADR; SCR-41 đọc sổ ADR qua tài liệu. Prototype ghi "Đã chấp nhận", SRS, DDD ghi "Đã chọn": màn hình hiện nhãn prototype, máy chủ ghi "Đã chọn". Cảnh báo công nghệ cấm trên SCR-40 dò theo tên, mô tả phương án. SCR-40 thêm nút "Sửa" mức đáp ứng (theo sơ đồ UC-13.2). Thay ADR là biểu mẫu trong thẻ chi tiết SCR-41. Nút không ẩn theo vai trò (máy chủ kiểm quyền) | 19 |
| 28 | SCR-42 đến SCR-46 | Đường dẫn web giai đoạn 3: architecture, assignment, data-model, api-spec, threats. SCR-43 không sửa bảng gán trực tiếp, nút "Lưu bảng gán" thành liên kết "Sửa bảng gán" tới SCR-06, mỗi dòng có "Tạo CR trên SRS". SCR-44 vẽ sơ đồ quan hệ ở trình duyệt. SCR-45 lấy danh sách điểm cuối từ bảng DDD; không có loại "Lệch hành vi". SCR-46 hiện "Số mối đe dọa" thay mức nhạy cảm | 20 |
| 29 | SCR-47 | Tệp nhận diện có sẵn hiện như prototype nhưng tắt (không có thao tác tải lên trong `openapi.yaml`); bảng thành phần chỉ có cột tên; "Soạn lại bằng tác tử" chạy tác tử `tokens` và hiện liên kết tới lần chạy | R13 |
| 30 | SCR-48, SCR-49 | Cột "Bấm thử" thay bằng "Số cạnh" (chưa có API đọc kết quả bấm thử); Mermaid chạy chế độ strict nên nút không bấm được, có liên kết "Mở thiết kế của SCR-nn". SCR-49 thêm nhãn trạng thái thiết kế, bộ lọc, cột ảnh, khả năng truy cập, bình luận tải riêng | R13 |
| 31 | SCR-50 đến SCR-52 | Trang cha không đọc được trang con trong khung (sandbox), nên bình luận gắn vào SCR đang chọn và có thông báo khi bấm trong khung. "Yêu cầu sửa" là hai bước (gửi tác tử, rồi "Xác nhận đã sửa"). "Chuyển thành CR" mở SCR-16 với mã SCR. SCR-51 mở ở SCR đầu thay vì "Tất cả" (tải mọi SCR làm máy chủ chụp lại mọi ảnh). SCR-52 không có cột "Mô tả" và thời điểm kiểm (API không trả). Kích thước mặc định 1440 x 900 và 390 x 844 | R12 |
| 32 | SCR-57 đến SCR-59 | SCR-57 hiện trạng thái, phiên bản, lần sửa của tài liệu kế hoạch (không có bản ghi duyệt riêng). Cột "Tên" của SCR-58 hiện kết quả mong đợi; loại và mức ưu tiên theo DDD-06. Lịch sử sửa theo TC, không theo bước. SCR-59 bỏ liên kết "Mở đợt chạy SIT" (SCR-60 thuộc Pha 3); "Xuất XLSX" xuất cả ma trận truy vết; dòng dưới mức tối thiểu tô vàng | R10 |

## 4. Sửa tài liệu và dữ liệu đã áp dụng

| STT | Tài liệu, tệp | Sửa | Lý do | Ghi chú |
|---|---|---|---|---|
| 33 | SRS-00 0.8 (hai bản ngôn ngữ) | Mục 8.3: đầu ra của API-03, API-05 viết thành tên trường kèm giải thích trong ngoặc; mã thoát 2 của API-04 nêu ERR-TRC-01, của API-05 nêu ERR-AIC-01 | CHK-S3-04 so tên trường SRS với nhãn của DDD; mã lỗi đã có trong DDD | 12 |
| 34 | DDD-00 0.10, DDD-01 0.3, DDD-02 0.4 | Bảng thực thể, điểm cuối sinh lại từ `_data` (mục 1): `DomainPackInfo`, `EvalStageResult`, `SignoffView`, `LinkCheck`, `NumericExample`, `ExampleResult`, `saveSection`, `listSignoffs`, `getEvalRun`, `listSources`, `checkSourceLinks`, `answerBrdReviewLine`, `listFunctions`, `recomputeExamples`, `renderDiagram` | Đưa sửa tay của CR-013 về nguồn sinh | 12 |
| 35 | `docs/TSD/_data/open-items.yaml`, `docs/DDD/_data/open-items.yaml` | Tạo mới từ mục 12.2 của TSD (điểm mở 53 đến 58) và điểm mở 56 của DDD | CHK-COR-07 đọc điểm mở từ tệp dữ liệu | |
| 36 | `docs/DDD/_data/stateful-objects.yaml` | Tạo mới: 23 đối tượng có trạng thái của mục 11 DDD tổng quan, mỗi đối tượng kèm tài liệu có sơ đồ | CHK-S3-08 | 11 |
| 37 | Prototype SCR-01 (`tools/uiux/screens/core_a.py`, `docs/UIUX/prototype`) | Thêm trường "Thư điện tử" (không bắt buộc) theo SRS-00 0.6; liên kết "Mở đặc tả trong SRS" của mọi màn hình trỏ tới tệp `.vi.md` (tệp `.md` cũ đã đổi tên ở CR số 7) | CHK-S4-03; liên kết hỏng | |
| 38 | `docs/TSD/_data/assignment-rules.yaml`, TSD bảng gán | Quy tắc gán chuyển từ gen.py; bảng gán sinh lại bằng gói giai đoạn 3 (dòng FR-CHG-01 theo cột Pha mới của CR-013) | Bước 1 của TSK-111 | 5 |
| 39 | `.sdlc/stages/S4` | Chụp lại 768 ảnh của 77 SCR (154 ảnh trạng thái mặc định vào repo, commit ee44f61), kiểm tra khả năng truy cập (0 vi phạm) và bấm thử 68 luồng (68 đạt) bằng gói giai đoạn 4 trên máy đám mây | CHK-S4-04, 06, 08 cần kết quả tại commit nội dung hiện tại | |

## 5. Điểm còn mở và đề xuất cho Pha 3

| STT | Điểm | Đề xuất |
|---|---|---|
| 40 | Điểm 9, 10 của mục 1 (phản hồi 400, 404, tham số, thuộc tính đề nghị) chưa vào `openapi.yaml` | Thêm vào `endpoints.yaml`, `entities.yaml` rồi sinh lại, cùng lúc với điểm 40 của CR-013 |
| 41 | Câu ở mục 6.4 của DDD tổng quan mâu thuẫn mục 7 (điểm 6); SRS-03 SCR-40 mâu thuẫn DDD-03 về quyền chọn (điểm 18); DDD tổng quan mục 7 chưa ghi ngoại lệ CSP và mã thông hành của prototype (điểm 22) | Sửa câu chữ trong CR đầu tiên của Pha 3 trên sản phẩm |
| 42 | Loại không mã (`THREAT`, `TECH`) chưa có trong sổ loại mã của lõi (điểm 17) | Thêm vào lõi |
| 43 | Bộ sinh còn thông tin riêng của SDLC Studio (điểm 19) | Đưa thành cấu hình dự án |
| 44 | `tools/tsd-ddd/gen.py`, `spec/*.txt` và `tools/uiux` còn trong repo dù gói giai đoạn 3, 4 đã thay | Giữ tới khi Pha 3 không cần nữa, rồi bỏ; `gen.py` không chạy lại được nguyên trạng vì đọc cả tệp `.en.md` |

## 6. Thư viện mới

| Thư viện | Phiên bản | Giấy phép | Dùng cho |
|---|---|---|---|
| axe-core | 4.11.4 | MPL-2.0 | Kiểm tra khả năng truy cập trong `browser.run` (CMP-19) |
| postcss | 8.5.34 | MIT | Đọc CSS của prototype cho CHK-S4 |
| fflate | 0.8.3 | MIT | Đã có từ Pha 1; nay gói giai đoạn 4 dùng để xuất và nhập thiết kế dạng zip |

Mọi giấy phép nằm trong danh sách của ADR-022; `THIRD-PARTY.md` đã ghi.

## 7. Kết quả test trên máy chủ sản phẩm

Buổi test trên máy Windows của chủ sản phẩm ngày 01/12/2026 (bản sao tại commit 87dd8f1). Chi tiết ở mục 3
của `tools/dev/p2-acceptance.md` và báo cáo `tools/dev/p2-windows-ketqua.md`. Tóm tắt: build, lint, giấy
phép đạt; Chromium 22/22; 14 bản tiếng Anh dịch một lượt, 0 lỗi; 768 ảnh, 0 vi phạm khả năng truy cập; cổng
1 đến 4 Đã ký trên bản sao. Các điểm sau là sửa mã hoặc điểm mở từ buổi test:

| STT | Điểm | Xử lý |
|---|---|---|
| 45 | Review cổng 4 truyền mỗi SCR một `--add-dir`; trên Windows `cmd.exe` giới hạn 8.191 ký tự nên phiên lỗi ERR-AIC-05 | `compactDirs` (`packages/core/claude/cli-flags.ts`) gộp về thư mục cha, tối đa 8 thư mục |
| 46 | Đơn vị bị loại không kèm lý do | Thuộc tính mới `RunUnit.rejectDetail` (DDD-00 mục 3.2, `entities.yaml`, `openapi.yaml`), màn hình lần chạy hiện chi tiết |
| 47 | `chooseOption` cần sổ ADR có sẵn trong TSD | `insertAdr` thêm mục "Sổ ADR" khi chưa có; `adrRegister` dùng TSD tổng quan hoặc TSD đầu tiên |
| 48 | 6 test lỗi do môi trường Windows; đường dẫn thư mục đệm ảnh trộn dấu gạch; thư mục tạm của `test-design` dạng 8.3 | Sửa test và mã (`path.join`, `realpath`) |
| 49 | Bộ sinh DDD ghi đè khối GEN của bản dịch | Bộ sinh chỉ sinh bản gốc; bản dịch do tác tử dịch cập nhật |
| 50 | Bản tiếng Anh của DDD-00 dịch trước khi thêm `rejectDetail` | Sửa tay hai dòng tương ứng, cập nhật `sourceHashes`; 14 bản tiếng Anh đều đồng bộ với bản gốc |
| 51 | Edge mở SRS-00 lần đầu quá 15 giây; thao tác quá 300 giây làm `fetch` mặc định của Node.js cắt kết nối | Điểm mở cho Pha 3: đo lại NFR-09; chạy chụp ảnh và nộp cổng như lần chạy nền có `runId` |
| 52 | Cờ bảo mật của review cổng 3: khóa API lộ cho lệnh con qua biến môi trường; tác tử có shell có thể commit hồ sơ ký qua `.git` dùng chung; tệp `.cmd` không chạy được nếu không qua shell trên Windows | Điểm mở cho Pha 3, xử lý trước khi tác tử code (giai đoạn 5) chạy thật |
| 53 | Bộ quy chuẩn duyệt trên bản sao, chưa có hồ sơ duyệt trong repo; phép thử khóa API chưa chạy | Chủ sản phẩm duyệt lại trên SCR-47 khi dùng repo thật; phép thử khóa API chuyển sang Pha 3 |
