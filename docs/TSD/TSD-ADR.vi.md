---
sdlc: 1
id: TSD-ADR
type: TSD
stage: 3
title: TSD. Sổ quyết định kiến trúc (ADR) của SDLC Studio
language: vi
version: "0.6"
---
# TSD. Sổ quyết định kiến trúc (ADR) của SDLC Studio

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | TSD-ADR |
| Phiên bản | 0.6 |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026. Bản 0.2 thêm ADR-023 theo yêu cầu thay đổi số 3, chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026. Bản 0.3 ghi giấy phép Apache-2.0 đã chốt ở ADR-022 theo yêu cầu thay đổi số 5. Bản 0.4 bổ sung ADR-005 và ADR-018 theo yêu cầu thay đổi số 6 (kết quả phép thử rủi ro Pha 0), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.5 sửa câu chữ ADR-013 theo yêu cầu thay đổi số 9, chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.6 thêm giấy phép 0BSD vào ADR-022 theo yêu cầu thay đổi số 11, chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [TSD SDLC Studio](TSD-SDLC-Studio.vi.md) bản 0.2 |
| SRS nguồn | [SRS tổng quan](../SRS/SRS-SDLC-Studio-tong-quan.vi.md) bản 0.2 và SRS-00 đến SRS-08 (đã ký 28/11/2026) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên gồm ADR-001 đến ADR-022 | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Bảng danh sách, ADR-023 | Thêm ADR-023 về kế hoạch triển khai chi tiết của giai đoạn 5. ADR-001 đến ADR-022 không đổi | Yêu cầu thay đổi số 3; SRS-05 bản 0.2 | 0.2 |
| 0.2 | 29/11/2026 | ADR-022 (bối cảnh, quyết định) | Bỏ câu "chờ xác nhận, Open item 16": giấy phép Apache-2.0 đã chốt; tệp LICENSE đã có ở gốc repo | Yêu cầu thay đổi số 5; chủ sản phẩm chốt Apache-2.0 ngày 29/11/2026; TSK-001 | 0.3 |
| 0.3 | 29/11/2026 | ADR-005 (quyết định), ADR-018 (quyết định, hệ quả) | Thêm `core.longpaths=true` vào cấu hình cố định của mọi lệnh git và vào cấu hình cục bộ của repo; ghi độ dài đường dẫn đã đo trên Windows | Yêu cầu thay đổi số 6; phép thử TSK-004 trên máy chủ sản phẩm | 0.4 |
| 0.4 | 29/11/2026 | ADR-013 (quyết định) | Máy không có kho bí mật dùng được thì thao tác ghi bí mật trả SYS-07 kèm hướng dẫn, hệ thống không rơi về lưu tệp; khớp mục 5.13 của DDD-00 | Yêu cầu thay đổi số 9: kết quả làm TSK-013, TSK-014 | 0.5 |
| 0.5 | 29/11/2026 | ADR-022 (quyết định) | Thêm 0BSD vào danh sách giấy phép được phép của thư viện liên kết vào sản phẩm | Yêu cầu thay đổi số 11: Mantine 8 (ADR-010) cần `tslib` mang giấy phép 0BSD, giấy phép còn thoáng hơn MIT và ISC | 0.6 |

## Cách đọc

Mỗi quyết định kiến trúc là một ADR theo FR-S3-03: mã, trạng thái, bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan. Vòng đời theo BR-S3-22: Đề xuất, Đã chọn, Bị thay thế. ADR không bị xóa.

Trong bản 0.1, mọi ADR ở trạng thái Đề xuất. Khi chủ sản phẩm ký TSD ở cổng 3, các ADR chuyển sang Đã chọn. Tên công nghệ, phiên bản và giấy phép của từng lựa chọn nằm ở mục 7 của TSD.

## Danh sách ADR

<!-- sdlc:table declares=ADR -->
| Mã | Tiêu đề | Trạng thái | NFR liên quan | Open item của SRS được trả lời |
|---|---|---|---|---|
| ADR-001 | Kiểu kiến trúc: một khối mô-đun chạy cục bộ, lõi là thư viện, hai lớp vỏ web và dòng lệnh | Đề xuất | NFR-03, NFR-14, NFR-16, NFR-19 | |
| ADR-002 | Ngôn ngữ và môi trường chạy: TypeScript trên Node.js | Đề xuất | NFR-07, NFR-16 | |
| ADR-003 | Định dạng tệp nguồn: Markdown kèm phần đầu YAML và chỉ thị khai báo mã | Đề xuất | NFR-05, NFR-11, NFR-20 | 21 |
| ADR-004 | Lưu trữ: repo git là nguồn duy nhất, chỉ mục dựng lại được, không dùng cơ sở dữ liệu | Đề xuất | NFR-10, NFR-12, NFR-20 | 21 |
| ADR-005 | Truy cập git bằng lệnh git của máy cài đặt | Đề xuất | NFR-12, NFR-20 | |
| ADR-006 | Kết nối Claude qua Claude Code nguyên bản, hai cách xác thực | Đề xuất | NFR-01, NFR-13 | 24 |
| ADR-007 | Tác tử code là Claude Code chạy trên nhánh của TSK | Đề xuất | NFR-01, NFR-12 | 36 |
| ADR-008 | Tác tử ghi trong cây làm việc riêng, lõi kiểm rồi mới commit vào nhánh chính | Đề xuất | NFR-12 | |
| ADR-009 | Giao diện giữa trình duyệt và máy chủ: REST trên HTTP, sự kiện đẩy bằng SSE, chỉ nghe trên máy cài đặt | Đề xuất | NFR-09, NFR-14 | |
| ADR-010 | Giao diện web: ứng dụng một trang bằng React | Đề xuất | NFR-05, NFR-09, NFR-17, NFR-18 | |
| ADR-011 | Máy kiểm tất định: mỗi CHK là một hàm thuần chạy trên ảnh chụp của một commit | Đề xuất | NFR-04, NFR-11, NFR-19 | |
| ADR-012 | Xuất bản DOCX, XLSX, HTML bằng thư viện trong tiến trình, sinh lại từ nguồn | Đề xuất | NFR-05, NFR-06 | |
| ADR-013 | Bí mật lưu ở kho bí mật của hệ điều hành, ngoài repo | Đề xuất | NFR-13 | |
| ADR-014 | Đặc tả API máy đọc được: OpenAPI 3.1 và JSON Schema 2020-12 | Đề xuất | NFR-11 | |
| ADR-015 | Tự động hóa trình duyệt bằng Playwright, kiểm tra khả năng truy cập bằng axe-core | Đề xuất | NFR-02, NFR-17, NFR-18 | 33 |
| ADR-016 | Bộ công cụ kiểm tra mặc định của giai đoạn 5 và ngưỡng mức phát hiện | Đề xuất | NFR-07, NFR-13 | 37 |
| ADR-017 | Hạ tầng của dự án mẫu: phát hành dạng gói cài, CI trên GitHub Actions, không dùng nhà cung cấp hạ tầng | Đề xuất | NFR-03, NFR-04, NFR-09, NFR-10 | 42, 43 |
| ADR-018 | Hệ điều hành và trình duyệt hỗ trợ | Đề xuất | NFR-16, NFR-17 | 26 |
| ADR-019 | Song ngữ: hai tệp cùng tên khác hậu tố, đồng bộ theo mã băm của từng mục | Đề xuất | NFR-05 | |
| ADR-020 | Người dùng cục bộ, phiên làm việc trên máy cài đặt và phân quyền trong lõi | Đề xuất | NFR-14, NFR-15 | 23 |
| ADR-021 | Lưu vết và nhật ký gọi mô hình dạng tệp chỉ ghi thêm | Đề xuất | NFR-01, NFR-06, NFR-15 | |
| ADR-022 | Giấy phép Apache-2.0 và chính sách giấy phép của thành phần bên thứ ba | Đề xuất | NFR-02, NFR-07, NFR-08 | 16 |
| ADR-023 | Kế hoạch triển khai chi tiết: dữ liệu có cấu trúc, lập trước cho cả đợt, bước thực hiện là đầu vào của tác tử code | Đề xuất | NFR-11, NFR-12, NFR-19, NFR-20 | 58 |

---

## ADR-001. Kiểu kiến trúc: một khối mô-đun chạy cục bộ, lõi là thư viện, hai lớp vỏ web và dòng lệnh

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Sản phẩm là nền tảng web tự cài, chạy trước hết trên máy của chủ sản phẩm (quyết định 17). Một người làm (quyết định 6). NFR-19 yêu cầu mọi CHK loại Chặn, lệnh kiểm tra truy vết và bộ đề đánh giá chạy được khi máy chủ web tắt. NFR-03 cấm phụ thuộc dịch vụ do dự án vận hành. NFR-16 giới hạn cài đặt trong 30 phút và 10 lệnh |
| Quyết định | Xây một khối mô-đun (modular monolith) chạy trên máy người dùng. Toàn bộ nghiệp vụ nằm trong một thư viện lõi không phụ thuộc web. Hai lớp vỏ mỏng gọi cùng thư viện đó: máy chủ web (CMP-15) phục vụ giao diện (CMP-16), và giao diện dòng lệnh (CMP-17). Mỗi gói giai đoạn (CMP-21 đến CMP-28) là một mô-đun cắm vào lõi qua một giao diện đăng ký cố định |
| Phương án đã loại | Phương án B: lõi Python và giao diện React, hai ngôn ngữ (xem ADR-002). Phương án C: máy chủ nhiều dịch vụ kèm cơ sở dữ liệu, đóng gói bằng container. Bảng so sánh theo từng NFR ở mục 4 của TSD |
| Hệ quả | Một tiến trình, một lệnh khởi động. Web và dòng lệnh cho cùng kết quả vì gọi cùng mã (NFR-11). Không mở rộng theo chiều ngang được; chấp nhận vì phạm vi Pha 0 đến Pha 4 là một người dùng trên một máy. Khi cần nhiều người dùng trên máy chủ chung, lớp vỏ web được thay mà lõi giữ nguyên |
| NFR liên quan | NFR-03, NFR-14, NFR-16, NFR-19 |

## ADR-002. Ngôn ngữ và môi trường chạy: TypeScript trên Node.js

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Một người phải bảo trì lõi, máy chủ, giao diện và dòng lệnh. Claude Code và Playwright, hai phụ thuộc chính ở ADR-006 và ADR-015, đều phát hành cho Node.js. Máy của chủ sản phẩm chạy Windows |
| Quyết định | Dùng TypeScript cho mọi gói, chạy trên Node.js bản hỗ trợ dài hạn. Mã nguồn tổ chức thành một repo nhiều gói (npm workspaces): `packages/core`, `packages/stages/s1` đến `s8`, `packages/server`, `packages/web`, `packages/cli`, `packs/` (gói miền), `evals/` (bộ đề). Kiểu dữ liệu dùng chung giữa máy chủ và giao diện được sinh từ đặc tả OpenAPI ở ADR-014 |
| Phương án đã loại | Python cho lõi và TypeScript cho giao diện: thư viện sinh DOCX của Python trưởng thành hơn, nhưng phải duy trì hai bộ công cụ build, hai bộ kiểm thử, hai cách đóng gói, và người dùng phải cài cả hai môi trường chạy (ảnh hưởng NFR-16). Go hoặc Rust cho lõi: phân phối một tệp chạy gọn hơn, nhưng thêm ngôn ngữ thứ hai và mất khả năng dùng chung kiểu dữ liệu với giao diện |
| Hệ quả | Một ngôn ngữ, một trình quản lý gói. Bộ skill SRS sẵn có (TR-03) có các tập lệnh Python; các tập lệnh này do tác tử chạy bên trong Claude Code nên Python là phụ thuộc tùy chọn của gói giai đoạn 2, không phải của lõi. Phần xuất DOCX phải tự viết lớp ánh xạ từ mô hình tài liệu sang thư viện `docx` (ADR-012) |
| NFR liên quan | NFR-07, NFR-16 |

## ADR-003. Định dạng tệp nguồn: Markdown kèm phần đầu YAML và chỉ thị khai báo mã

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Open item 21 của SRS giao TSD chốt định dạng tệp nguồn (FR-DOC-01). Bộ BRD và bộ SRS hiện có là Markdown với bảng và sơ đồ Mermaid (TR-01, TR-02). Bộ kiểm tra truy vết phải phân biệt chỗ khai báo mã với chỗ tham chiếu mã một cách tất định (NFR-11). Tác tử trên Claude đọc và ghi Markdown ổn định |
| Quyết định | Mỗi tài liệu là một tệp Markdown theo CommonMark kèm phần mở rộng bảng (GFM), mã hóa UTF-8, xuống dòng LF. Đầu tệp có khối YAML ghi siêu dữ liệu: mã tài liệu, loại, giai đoạn, ngôn ngữ, bản gốc hay bản dịch, phiên bản, tài liệu cha. Trạng thái tài liệu không nằm trong tệp nguồn (xem ADR-004). Mã được coi là khai báo chỉ ở ba chỗ có chỉ thị dạng chú thích HTML: `<!-- sdlc:table declares=<LOẠI> -->` đặt ngay trước một bảng có mã ở cột đầu; `<!-- sdlc:item code=<MÃ> -->` đặt ngay trước một khối đặc tả; `<!-- sdlc:diagram type=<loại> ref=<mã hoặc tên> -->` đặt ngay trước một khối sơ đồ. Mọi lần xuất hiện khác của một chuỗi khớp định dạng mã là tham chiếu. Liên kết truy vết được suy ra: mỗi mã được tham chiếu trong dòng hoặc khối khai báo của mã A tạo một liên kết từ A tới mã đó. Sơ đồ viết bằng Mermaid trong khối mã. Hồ sơ của hệ thống trong thư mục `.sdlc` là YAML, một bản ghi một tệp; nhật ký chỉ ghi thêm là JSON Lines |
| Phương án đã loại | Tệp có cấu trúc thuần (YAML hoặc JSON cho từng mục): máy đọc dễ nhưng người và tác tử khó soạn văn bản dài, và phải viết lại toàn bộ bộ BRD, SRS hiện có. Markdown không có chỉ thị, suy khai báo từ vị trí cột đầu của bảng: bảng truy vết và bảng "làm rõ" trong bộ SRS hiện có cũng có mã ở cột đầu nên sẽ bị báo trùng mã. AsciiDoc hoặc reStructuredText: giàu cú pháp hơn nhưng công cụ hiển thị trên web và trên GitHub kém phổ biến hơn |
| Hệ quả | Chỉ thị không hiện ra khi xem Markdown trên GitHub nên tài liệu vẫn đọc được ngoài SDLC Studio. Chuyển đổi TR-01, TR-02 chỉ cần thêm phần đầu YAML và chỉ thị, không đổi nội dung. Tệp sai chỉ thị hoặc sai phần đầu YAML làm bộ kiểm tra dừng với ERR-TRC-01. Đặc tả đầy đủ của định dạng ở mục 3 của DDD tổng quan |
| NFR liên quan | NFR-05, NFR-11, NFR-20 |

## ADR-004. Lưu trữ: repo git là nguồn duy nhất, chỉ mục dựng lại được, không dùng cơ sở dữ liệu

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | NFR-20 yêu cầu sao chép repo sang bản cài đặt trống là dựng lại được mọi tài liệu, trạng thái cổng, hồ sơ ký, CR. NFR-10 yêu cầu kiểm tra truy vết 5.000 mã và 20.000 liên kết trong 30 giây. BR-COR-04 làm chữ ký mất hiệu lực khi tệp nguồn của tài liệu đổi, nên việc ghi trạng thái không được chạm vào tệp nguồn |
| Quyết định | Mọi dữ liệu của dự án nằm trong repo: tệp nguồn ở `docs/`, bản ghi sự kiện ở `.sdlc/` (lần nộp, kết quả CHK, điểm gắn cờ, hồ sơ ký, CR, lần chạy, bản ghi riêng của giai đoạn, lưu vết). Trạng thái tài liệu, trạng thái cổng và trạng thái CR không được lưu thành trường riêng; chúng là kết quả của một hàm thuần tính từ các bản ghi sự kiện và lịch sử commit. Chỉ mục mã và liên kết được dựng trong bộ nhớ từ cây tệp của một commit; kết quả phân tích từng tệp được lưu đệm ngoài repo theo mã băm nội dung của tệp. Không dùng cơ sở dữ liệu. Dữ liệu ngoài repo chỉ gồm: sổ đăng ký dự án của bản cài đặt, kết nối Claude, bí mật, bộ đệm, nhật ký gọi mô hình |
| Phương án đã loại | SQLite làm nơi lưu chính và xuất ra repo: hai nguồn dữ liệu phải đồng bộ, vi phạm tinh thần NFR-20. SQLite làm chỉ mục bền: thêm một phụ thuộc biên dịch riêng cho từng hệ điều hành trong khi bộ đệm theo mã băm tệp đã đủ đáp ứng NFR-10 |
| Hệ quả | Xóa thư mục bộ đệm không làm mất dữ liệu. Mọi truy vấn danh sách chạy trên chỉ mục trong bộ nhớ, phù hợp quy mô 5.000 mã. Trạng thái luôn khớp lịch sử vì không có bản sao nào khác. Khi quy mô vượt 50.000 mã, cần xét lại quyết định này |
| NFR liên quan | NFR-10, NFR-12, NFR-20 |

## ADR-005. Truy cập git bằng lệnh git của máy cài đặt

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | GD-07 giả định máy cài đặt có git. API-02 cần: kiểm tra repo, đọc tệp tại một commit, ghi tệp và commit, lấy commit gần nhất chạm tới một tập tệp, lấy khác biệt, và cây làm việc phụ (ADR-008) |
| Quyết định | CMP-02 gọi tệp chạy `git` của máy cài đặt qua tiến trình con, dùng các lệnh mức thấp có đầu ra ổn định (`rev-parse`, `ls-tree`, `cat-file --batch`, `log --format`, `diff --name-status`, `commit`, `worktree`, `merge --ff-only`). Mọi lệnh chạy với cấu hình cố định: không dùng trình phân trang, đầu ra UTF-8, `core.longpaths=true`, không chạy hook của người dùng khi commit hồ sơ. Khi tạo dự án và khi tạo cây làm việc phụ, CMP-02 ghi thêm `core.longpaths=true` vào cấu hình cục bộ của repo, vì tác tử code (ADR-007) tự gọi git trong cây làm việc phụ mà không qua CMP-02 (yêu cầu thay đổi số 6). Hệ thống không gọi `push`, `fetch`, `rebase` trên nhánh chính, `reset --hard` hay bất kỳ lệnh nào viết lại lịch sử |
| Phương án đã loại | Thư viện git thuần JavaScript: không cần cài git nhưng thiếu cây làm việc phụ và chậm hơn với repo lớn. Thư viện liên kết libgit2: phải biên dịch riêng cho từng hệ điều hành, ảnh hưởng NFR-16 |
| Hệ quả | Hành vi giống hệt git mà người dùng chạy tay. Phiên bản git tối thiểu được kiểm tra khi khởi động; thiếu git thì báo lỗi kèm hướng dẫn cài |
| NFR liên quan | NFR-12, NFR-20 |

## ADR-006. Kết nối Claude qua Claude Code nguyên bản, hai cách xác thực

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Quyết định 9: chỉ dùng Claude, theo thuê bao hoặc API. Open item 24 hỏi điều khoản gói thuê bao có cho chạy tác tử từ ứng dụng web tự cài không. Trang "Legal and compliance" của tài liệu Claude Code, đọc ngày 29/11/2026, mục "Authentication and credential use" nêu: đăng nhập OAuth dành cho người mua gói thuê bao để dùng Claude Code và ứng dụng gốc của Anthropic; nhà phát triển xây sản phẩm, kể cả bằng Agent SDK, dùng khóa API; Anthropic không cho bên thứ ba đưa đăng nhập Claude.ai vào ứng dụng của họ, không cho thu thập, lưu hay trung chuyển thông tin đăng nhập hoặc mã phiên Claude.ai; và quy định này không ngăn người dùng cuối đăng nhập vào tệp chạy Claude Code chưa bị sửa đổi bằng gói thuê bao của chính họ. Mục "Can customers offer Claude Code in their products?" yêu cầu: không sửa tệp chạy Claude Code, không gỡ hay hạn chế cách xác thực nào của nó, mỗi người dùng cuối tự xác thực bằng thông tin của mình |
| Quyết định | CMP-07 không gọi trực tiếp giao diện lập trình của Claude và không tự làm luồng đăng nhập. CMP-07 chạy tệp `claude` (Claude Code) do người dùng tự cài, không sửa đổi, ở chế độ không tương tác, đọc diễn biến dạng luồng JSON. Hai cách kết nối của FR-AIC-01: (1) Thuê bao: người dùng tự đăng nhập trong Claude Code bằng luồng của Anthropic; SDLC Studio chỉ kiểm tra trạng thái và không đọc, không lưu thông tin đăng nhập hay mã phiên. (2) Khóa API: người dùng nhập khóa trên SCR-20; khóa lưu theo ADR-013 và được truyền cho tiến trình `claude` qua biến môi trường của riêng tiến trình đó. Mô hình được chọn từ danh sách đã cấu hình và truyền qua tham số dòng lệnh (FR-AIC-10, FR-AIC-11). Kết luận cho Open item 24: hỗ trợ được cả hai cách, với điều kiện giữ đúng cách làm trên |
| Phương án đã loại | Gọi giao diện lập trình của Claude trực tiếp và tự viết vòng lặp tác tử: chỉ dùng được khóa API, mất cách kết nối thuê bao mà chủ sản phẩm đã chốt, và phải tự xây công cụ đọc ghi tệp. Tự làm đăng nhập Claude.ai trong SDLC Studio hoặc dùng mã phiên của gói thuê bao: trái điều khoản nêu ở phần bối cảnh. Dùng Agent SDK với thông tin đăng nhập thuê bao: tài liệu nêu Agent SDK dùng khóa API |
| Hệ quả | Thêm một điều kiện cài đặt: máy phải có Claude Code. Với cách thuê bao, SDLC Studio không giữ thông tin đăng nhập nên FR-AIC-03 và trường 3 của SCR-20 cần chỉnh câu chữ (mục 11 của TSD, đề xuất CR). Tham số dòng lệnh và định dạng luồng JSON của Claude Code có thể đổi giữa các phiên bản; CMP-07 cô lập phần này sau một giao diện và kiểm tra phiên bản khi khởi động. Rủi ro còn lại: điều khoản có thể đổi; việc phân phối rộng SDLC Studio như một sản phẩm chạy Claude Code thuộc mục "Can customers offer Claude Code in their products?" và cần chủ sản phẩm xác nhận với Anthropic trước khi công bố (Open item 53 ở mục 12 của TSD) |
| NFR liên quan | NFR-01, NFR-13 |

## ADR-007. Tác tử code là Claude Code chạy trên nhánh của TSK

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Open item 36 giao TSD chọn công cụ tác tử code cho API-08. BRD đã chốt không tự xây tác tử lập trình. BR-S5-05: tác tử không có quyền gộp vào nhánh chính |
| Quyết định | API-08 dùng cùng bộ nối ở ADR-006. Mỗi TSK có một nhánh `tsk/<mã TSK>` và một cây làm việc phụ. Tác tử code chạy trong cây làm việc đó với quyền ghi tệp và chạy lệnh trong phạm vi thư mục của cây làm việc. Việc gộp nhánh do CMP-25 thực hiện khi lập trình viên bấm nhận TSK |
| Phương án đã loại | Công cụ tác tử code khác: trái quyết định 9. Cho tác tử làm trực tiếp trên nhánh chính: trái BR-S5-05 |
| Hệ quả | Một bộ nối cho mọi loại tác tử. Tác tử code không nhận biến môi trường chứa bí mật của môi trường triển khai (API-08) |
| NFR liên quan | NFR-01, NFR-12 |

## ADR-008. Tác tử ghi trong cây làm việc riêng, lõi kiểm rồi mới commit vào nhánh chính

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | NFR-12: mỗi lần lưu là đúng 1 commit; sau khi dừng tác tử, số tệp dở chưa commit trong thư mục tài liệu là 0. BR-S2-22 và FR-S4-10 chỉ nhận thay đổi trong một phạm vi cho trước. BR-COR-27: một tác tử soạn trên một giai đoạn |
| Quyết định | Mỗi lần chạy tác tử soạn, dịch hoặc sửa tài liệu dùng một cây làm việc phụ của git đặt trong thư mục dữ liệu của bản cài đặt, trên nhánh tạm `sdlc/run/<mã lần chạy>`. Tác tử chỉ ghi trong cây làm việc đó. Khi tác tử báo xong một đơn vị (một mục của SRS theo FR-S2-15, một CMP của DDD theo FR-S3-14, hoặc cả lần chạy), CMP-06 so khác biệt với phạm vi được phép ghi; ngoài phạm vi thì loại cả đơn vị và báo lỗi tương ứng. Trong phạm vi thì CMP-06 tạo đúng một commit trên nhánh chính cho đơn vị đó. Khi người soạn dừng, tiến trình bị kết thúc và cây làm việc phụ bị gỡ; nhánh chính không có tệp dở. Tác tử review chạy với quyền chỉ đọc và không có cây làm việc ghi |
| Phương án đã loại | Cho tác tử ghi thẳng vào thư mục làm việc chính rồi dọn khi dừng: không bảo đảm được 0 tệp dở khi tiến trình bị kết thúc đột ngột. Chặn ghi bằng danh sách công cụ của tác tử: không kiểm chứng được sau khi chạy |
| Hệ quả | Thêm dung lượng đĩa cho cây làm việc phụ trong lúc chạy. Mọi thay đổi của tác tử đi qua một điểm kiểm duy nhất trước khi vào nhánh chính |
| NFR liên quan | NFR-12 |

## ADR-009. Giao diện giữa trình duyệt và máy chủ: REST trên HTTP, sự kiện đẩy bằng SSE, chỉ nghe trên máy cài đặt

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | SRS giao DDD đặc tả giao diện giữa trình duyệt và máy chủ. SCR-22 cần hiển thị diễn biến tác tử theo thời gian. NFR-14: mặc định chỉ nhận kết nối từ chính máy cài đặt. NFR-09: P95 tối đa 2 giây cho các màn hình xem |
| Quyết định | CMP-15 là máy chủ HTTP dùng Fastify, cung cấp giao diện kiểu REST với dữ liệu JSON dưới tiền tố `/api/v1`, đặc tả bằng OpenAPI 3.1 (ADR-014). Sự kiện tiến độ tác tử và tiến độ các lần chạy dài được đẩy bằng Server-Sent Events. Máy chủ mặc định chỉ nghe ở địa chỉ `127.0.0.1`; đổi địa chỉ nghe phải sửa tệp cấu hình của bản cài đặt và máy chủ ghi cảnh báo khi khởi động. Máy chủ từ chối yêu cầu có tiêu đề `Host` không thuộc danh sách tên của máy cài đặt và từ chối yêu cầu ghi có `Origin` khác |
| Phương án đã loại | GraphQL: thêm lớp lược đồ và công cụ mà một người phải bảo trì, trong khi 77 màn hình chủ yếu là danh sách và biểu mẫu. WebSocket: hai chiều nhưng không cần; SSE đủ cho luồng một chiều và tự nối lại |
| Hệ quả | Giao diện máy chủ được kiểm bằng CHK-S3-03 và bằng kiểm tra hợp đồng của giai đoạn 5 (FR-S5-08) |
| NFR liên quan | NFR-09, NFR-14 |

## ADR-010. Giao diện web: ứng dụng một trang bằng React

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | 77 màn hình, hai ngôn ngữ giao diện (FR-PUB-09), khả năng truy cập theo WCAG 2.2 mức AA (NFR-18), ba trình duyệt (NFR-17) |
| Quyết định | CMP-16 là ứng dụng một trang viết bằng React và TypeScript, build bằng Vite thành tệp tĩnh do CMP-15 phục vụ. Thư viện thành phần giao diện là Mantine (giai đoạn 4 xác nhận lại khi lập bộ quy chuẩn giao diện). Chuỗi giao diện tách thành tệp theo ngôn ngữ, quản lý bằng i18next. Markdown hiển thị bằng bộ phân tích dùng chung với lõi (unified, remark); sơ đồ vẽ bằng Mermaid ngay trên trình duyệt. Giao diện không chứa nghiệp vụ: mọi kiểm tra quyền và quy tắc nằm ở lõi |
| Phương án đã loại | Trang dựng ở máy chủ với mẫu HTML: ít mã phía trình duyệt hơn nhưng khó làm trình soạn theo mục, ma trận truy vết có lọc và luồng tiến độ. Khung giao diện khác (Vue, Svelte): tương đương về kỹ thuật; React có số thư viện thành phần đạt chuẩn truy cập nhiều hơn |
| Hệ quả | Cần một bước build giao diện khi phát hành; gói cài chứa sẵn tệp đã build nên người dùng không phải build |
| NFR liên quan | NFR-05, NFR-09, NFR-17, NFR-18 |

## ADR-011. Máy kiểm tất định: mỗi CHK là một hàm thuần chạy trên ảnh chụp của một commit

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | FR-GAT-03: CHK loại Chặn chỉ dùng kiểm tra tất định, không gọi mô hình AI. NFR-11: hai lần chạy trên cùng một commit cho 0 khác biệt; web và dòng lệnh cho 0 khác biệt. NFR-04: chạy được trong CI với mã thoát quy định |
| Quyết định | Mỗi CHK loại Chặn hoặc Thống kê là một hàm có chữ ký cố định: nhận ảnh chụp chỉ đọc của dự án tại một commit (cây tệp, chỉ mục mã và liên kết, bản ghi `.sdlc`, cấu hình) và trả danh sách vi phạm đã sắp theo một thứ tự cố định. Hàm không đọc đồng hồ, không gọi mạng, không đọc thư mục làm việc. Các CHK cần dữ liệu từ bên ngoài (kết quả kiểm tra đường dẫn, kết quả công cụ, kết quả đo) đọc bản ghi đã lưu trong `.sdlc` tại commit đó; việc thu thập dữ liệu là một bước riêng trước khi chạy CHK. CHK loại Gắn cờ do tác tử review tạo trong phiên riêng (FR-GAT-06), trừ các CHK Gắn cờ tất định như CHK-COR-10. CHK được đăng ký vào một sổ đăng ký theo mã; lõi, gói giai đoạn và gói miền cùng đăng ký vào đó |
| Phương án đã loại | Cho CHK gọi mạng hoặc công cụ ngoài khi đang chạy: kết quả phụ thuộc thời điểm, vi phạm NFR-11. Viết CHK bằng ngôn ngữ quy tắc riêng: thêm một ngôn ngữ phải bảo trì, chưa cần ở quy mô 100 CHK |
| Hệ quả | Lệnh `sdlc gate` chạy trong CI không cần mạng và không cần máy chủ web. Bước thu thập dữ liệu ngoài (API-06, API-09, API-11) không chạy trong CI của lệnh `sdlc gate`; CI muốn có dữ liệu mới thì chạy lệnh thu thập trước |
| NFR liên quan | NFR-04, NFR-11, NFR-19 |

## ADR-012. Xuất bản DOCX, XLSX, HTML bằng thư viện trong tiến trình, sinh lại từ nguồn

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | FR-PUB-01 đến 05: xuất theo template của gói miền từ tệp nguồn tại một commit xác định; mỗi lần xuất sinh lại toàn bộ; bản chưa ký mang nhãn "Bản nháp". FR-S2-11: sơ đồ chèn thành hình vào DOCX, HTML |
| Quyết định | CMP-08 phân tích tệp nguồn thành mô hình tài liệu trung gian (mục, đoạn, bảng, danh sách, sơ đồ, hình) rồi ánh xạ sang từng định dạng: DOCX bằng thư viện `docx`, XLSX bằng `exceljs`, HTML bằng bộ sinh của `unified`. Template của gói miền cho DOCX là một tệp mô tả kiểu (phông, cỡ chữ, lề, trang bìa, đầu trang, chân trang) dạng YAML kèm tệp hình; cho XLSX là mô tả cột và kiểu ô; cho HTML là tệp CSS và khung trang. Sơ đồ Mermaid được vẽ thành hình PNG và SVG bằng trình duyệt do máy điều khiển (CMP-19). Trang đầu ghi phiên bản, trạng thái, ngôn ngữ, mã commit nguồn |
| Phương án đã loại | Pandoc với tệp tham chiếu DOCX: chất lượng tốt nhưng là tệp chạy ngoài phải cài thêm, và khó chèn nhãn "Bản nháp" trên mọi trang cùng trang bìa theo template. Điền vào tệp DOCX mẫu bằng thư viện thay thẻ: hợp với biểu mẫu ngắn, không hợp với tài liệu dài có bảng và sơ đồ sinh từ nguồn |
| Hệ quả | Không cần cài công cụ ngoài để xuất bản. Lần xuất đầu tiên có sơ đồ cần trình duyệt của Playwright đã cài; hình đã vẽ được lưu đệm theo mã băm của mô tả sơ đồ |
| NFR liên quan | NFR-05, NFR-06 |

## ADR-013. Bí mật lưu ở kho bí mật của hệ điều hành, ngoài repo

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | NFR-13: 0 khóa API hoặc thông tin đăng nhập trong repo, nhật ký, bản xuất; màn hình chỉ hiện 4 ký tự cuối. FR-AIC-03. API-10 và giai đoạn 8 cần lưu thông tin xác thực của môi trường và tài khoản mẫu ngoài repo |
| Quyết định | CMP-13 lưu mọi bí mật (khóa API của Claude, thông tin xác thực môi trường SIT, tài khoản mẫu) trong kho bí mật của hệ điều hành: Windows Credential Manager, macOS Keychain, Secret Service trên Linux, qua thư viện `@napi-rs/keyring`. Tệp cấu hình của bản cài đặt chỉ giữ tên tham chiếu và 4 ký tự cuối. Khi hệ điều hành không có kho bí mật dùng được (ví dụ máy Linux không giao diện), thao tác ghi bí mật trả SYS-07 kèm hướng dẫn; CMP-13 không rơi về lưu bí mật ra tệp (yêu cầu thay đổi số 9). Bộ ghi nhật ký che mọi giá trị đã đăng ký là bí mật trước khi ghi |
| Phương án đã loại | Tệp `.env` trong repo có khai báo bỏ qua: dễ lọt vào commit. Mã hóa bằng mật khẩu chính do người dùng nhập mỗi lần khởi động: thêm thao tác cho một người dùng trên máy cá nhân |
| Hệ quả | Sao chép repo sang máy khác phải nhập lại kết nối Claude, đúng NFR-20 |
| NFR liên quan | NFR-13 |

## ADR-014. Đặc tả API máy đọc được: OpenAPI 3.1 và JSON Schema 2020-12

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | FR-S3-08 yêu cầu đặc tả API chi tiết ở định dạng máy đọc được; SRS-03 mục 8 giao TSD chọn định dạng và bộ quy tắc kiểm tra định dạng cho CHK-S3-03. Trong 13 API của SRS, chỉ API-06 và API-10 là HTTP; các API còn lại là lệnh, tiến trình con hoặc nhập tệp |
| Quyết định | Giao diện HTTP giữa trình duyệt và máy chủ đặc tả bằng OpenAPI 3.1 trong `docs/DDD/api/openapi.yaml`. Hợp đồng của 13 tích hợp API-01 đến API-13 đặc tả trong `docs/DDD/api/integrations.yaml`: mỗi tích hợp là một hoặc nhiều thao tác, mỗi thao tác có lược đồ đầu vào, đầu ra theo JSON Schema 2020-12 và danh sách mã lỗi. Mỗi thao tác ghi mã API của SRS ở khóa `x-srs-api`; mỗi trường ghi tên trường tương ứng ở SRS ở khóa `x-srs-field`; trường không có ở SRS mang `x-technical: true` kèm `x-adr`. Bộ quy tắc kiểm tra định dạng của CHK-S3-03: tệp đọc được theo lược đồ gốc của OpenAPI 3.1; bộ quy tắc `spectral:oas` không có lỗi mức error; và 5 quy tắc riêng nêu ở mục 6 của DDD tổng quan |
| Phương án đã loại | Chỉ dùng bảng Markdown: không máy đọc được, không dùng được cho FR-S5-08. AsyncAPI cho các tích hợp không phải HTTP: thêm một định dạng thứ hai trong khi JSON Schema đã đủ mô tả đầu vào, đầu ra |
| Hệ quả | Kiểu TypeScript của máy chủ và giao diện được sinh từ `openapi.yaml`. BR-S3-21 đối chiếu được bằng máy nhờ `x-srs-api` và `x-srs-field` |
| NFR liên quan | NFR-11 |

## ADR-015. Tự động hóa trình duyệt bằng Playwright, kiểm tra khả năng truy cập bằng axe-core

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | API-07 dùng ở giai đoạn 4 (chụp ảnh prototype, kiểm tra khả năng truy cập), giai đoạn 6 (kịch bản giao diện), giai đoạn 8 (ảnh hướng dẫn sử dụng). Open item 33 cần định nghĩa mức "nghiêm trọng" |
| Quyết định | CMP-19 dùng Playwright với trình duyệt Chromium cho việc chụp ảnh và vẽ sơ đồ; bộ kịch bản giao diện của chính SDLC Studio chạy trên Chromium, Firefox và Edge (NFR-17). Kiểm tra khả năng truy cập dùng axe-core với các thẻ quy tắc WCAG 2.0, 2.1, 2.2 mức A và AA. Hai mức "critical" và "serious" của axe-core là mức "nghiêm trọng" của BR-S4-24 và NFR-18. CMP-19 chỉ mở địa chỉ trên máy cài đặt hoặc địa chỉ môi trường do dự án khai báo |
| Phương án đã loại | Puppeteer: chỉ điều khiển Chromium, không đáp ứng NFR-17. Selenium: cần máy chủ điều khiển riêng, cài đặt nặng hơn |
| Hệ quả | Lần cài đầu phải tải trình duyệt của Playwright; bước này tính vào giới hạn của NFR-16 và chỉ bắt buộc từ Pha 2 |
| NFR liên quan | NFR-02, NFR-17, NFR-18 |

## ADR-016. Bộ công cụ kiểm tra mặc định của giai đoạn 5 và ngưỡng mức phát hiện

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Open item 37: công cụ quét bảo mật và ngưỡng "mức cao". API-09 chạy công cụ do dự án cấu hình trên SCR-56; SRS không buộc công cụ cụ thể |
| Quyết định | CMP-18 chạy bất kỳ công cụ nào khai báo được bằng lệnh, thư mục chạy, thời gian chờ và cách đọc kết quả (mã thoát hoặc tệp báo cáo SARIF 2.1.0 hoặc JSON có ánh xạ). Cấu hình mặc định cho dự án mẫu: build bằng `tsc`; unit test bằng Vitest; quy chuẩn mã bằng ESLint; quét mã tĩnh về bảo mật bằng Semgrep; quét bí mật bằng Gitleaks; quét thư viện phụ thuộc bằng OSV-Scanner. Ngưỡng "cao" của BR-S5-24: mức `error` của SARIF, tương ứng High và Critical của công cụ. Quét bí mật: mọi phát hiện đều chặn |
| Phương án đã loại | Buộc một bộ công cụ cố định trong lõi: dự án viết bằng ngôn ngữ khác không dùng được. Dịch vụ quét trên đám mây: trái NFR-03 và gửi mã nguồn ra ngoài |
| Hệ quả | Dự án khác chỉ cần đổi cấu hình trên SCR-56. Công cụ là tệp chạy ngoài, không đóng gói cùng SDLC Studio; giấy phép của chúng không ràng buộc mã nguồn của SDLC Studio (ADR-022) |
| NFR liên quan | NFR-07, NFR-13 |

## ADR-017. Hạ tầng của dự án mẫu: phát hành dạng gói cài, CI trên GitHub Actions, không dùng nhà cung cấp hạ tầng

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Open item 42: nhà cung cấp hạ tầng và công cụ mô tả hạ tầng đầu tiên. Open item 43: điều khiển công cụ quét hay chỉ tổng hợp. Trên dự án mẫu, "production" là bản cài đặt mà chủ sản phẩm dùng hằng ngày (SRS-07 mục 10). NFR-03 cấm phụ thuộc dịch vụ do dự án vận hành |
| Quyết định | SDLC Studio không có máy chủ dùng chung. Bản phát hành là một gói npm kèm bản phát hành trên GitHub; "triển khai production" là cài bản phát hành đó lên máy người dùng. Môi trường của dự án mẫu: phát triển (mã nguồn chạy tại chỗ), SIT (bản build cài vào thư mục tạm với repo mẫu), hiệu năng (như SIT, với bộ dữ liệu 5.000 mã), diễn tập (bản cài thứ hai trên cùng máy), production (bản cài chính). Mô tả hạ tầng dạng mã của dự án mẫu gồm: tệp quy trình GitHub Actions, tệp `package.json`, và một tệp Compose mô tả môi trường SIT trong container cho CI. Kiểm thử tải (API-11) dùng k6 cho các điểm cuối HTTP và một bộ đo trong mã cho lệnh `sdlc check` (NFR-10). Quét bảo mật chủ động (API-12) dùng OWASP ZAP trên bản cài ở môi trường SIT; API-13 nhập báo cáo ngoài ở định dạng SARIF hoặc JSON có ánh xạ. Với dự án khác, công cụ mô tả hạ tầng là tham số của gói giai đoạn 7; bản đầu hỗ trợ soạn Dockerfile, Compose và quy trình GitHub Actions |
| Phương án đã loại | Dịch vụ lưu trữ do dự án vận hành: trái NFR-03 và quyết định không vận hành SaaS. Terraform cho một nhà cung cấp đám mây cụ thể làm mặc định: dự án mẫu không có tài nguyên đám mây để mô tả |
| Hệ quả | Giai đoạn 7 của dự án mẫu kiểm chứng được quy trình go-live, rollback (cài lại phiên bản trước) và gói bằng chứng mà không tốn chi phí hạ tầng. Hỗ trợ Terraform và Kubernetes để sau Pha 4 |
| NFR liên quan | NFR-03, NFR-04, NFR-09, NFR-10 |

## ADR-018. Hệ điều hành và trình duyệt hỗ trợ

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Open item 26. NFR-16: Windows 10 trở lên, macOS, Linux. NFR-17: hai phiên bản mới nhất của Chrome, Edge, Firefox |
| Quyết định | Giữ danh sách của SRS. Hệ điều hành được kiểm trong CI: Windows Server bản mới nhất của GitHub Actions (đại diện Windows 10 và 11), macOS bản mới nhất, Ubuntu LTS bản mới nhất. Quy ước để chạy được trên cả ba: đường dẫn trong repo luôn dùng dấu `/` và lưu dạng tương đối; tên tệp chỉ gồm chữ không dấu, chữ số, gạch nối, dấu chấm; so sánh tên tệp không phân biệt hoa thường khi kiểm tra trùng; xuống dòng LF được ép bằng tệp `.gitattributes` do hệ thống tạo khi tạo dự án; đường dẫn cây làm việc phụ ngắn để tránh giới hạn 260 ký tự trên Windows; mọi lệnh git chạy với `core.longpaths=true` (ADR-005). Phép thử TSK-004 trên Windows Server 2022, chưa bật `LongPathsEnabled`: Node.js ghi được tới 400 ký tự; `git add` mặc định lỗi từ 240 ký tự, mốc an toàn đã đo là 200; với `core.longpaths=true` chạy đúng tới 400 ký tự. Safari không thuộc danh sách hỗ trợ ở Pha 0 đến Pha 4 |
| Phương án đã loại | Chỉ hỗ trợ Windows ở Pha 0: nhanh hơn nhưng trái mục tiêu mã nguồn mở cho cộng đồng; chi phí giữ ba hệ điều hành chủ yếu là CI |
| Hệ quả | Mọi kiểm thử tự động chạy trên ma trận ba hệ điều hành; kịch bản giao diện chạy trên ba trình duyệt |
| NFR liên quan | NFR-16, NFR-17 |

## ADR-019. Song ngữ: hai tệp cùng tên khác hậu tố, đồng bộ theo mã băm của từng mục

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Quyết định 11: song ngữ từ đầu. FR-PUB-06, FR-PUB-07, FR-PUB-10; BR-COR-08; CHK-COR-06: hai bản cùng tập mã và cùng số phiên bản |
| Quyết định | Hai bản ngôn ngữ của một tài liệu là hai tệp cùng thư mục: `<tên>.vi.md` và `<tên>.en.md`. Phần đầu YAML của bản dịch ghi `translationOf` và, cho từng mục, mã băm nội dung của mục tương ứng ở bản gốc tại lần dịch gần nhất (`sourceHashes`). Một mục của bản dịch là "chưa cập nhật" khi mã băm hiện tại của mục gốc khác giá trị đã ghi. Người soạn xác nhận "không cần đổi" thì hệ thống ghi mã băm mới mà không đổi nội dung. Mục được nhận diện bằng mã của mục nếu có, nếu không thì bằng đường dẫn tiêu đề. Tác tử dịch nhận bảng thuật ngữ của gói miền; lõi kiểm sau khi dịch rằng tập mã, các số và các chỉ thị ở hai bản giống nhau |
| Phương án đã loại | Một tệp chứa cả hai ngôn ngữ xen kẽ: tài liệu dài gấp đôi, khó xuất bản từng ngôn ngữ. Lưu bản dịch ngoài repo: trái NFR-20 |
| Hệ quả | Bộ BRD và SRS hiện có chưa có bản tiếng Anh; chuyển đổi TR-01, TR-02 đổi tên tệp thêm hậu tố `.vi` và tạo bản `.en` bằng tác tử dịch |
| NFR liên quan | NFR-05 |

## ADR-020. Người dùng cục bộ, phiên làm việc trên máy cài đặt và phân quyền trong lõi

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Open item 23: Pha 0 chạy một người dùng cục bộ; dữ liệu vẫn có người dùng và vai trò (FR-PRJ-06 đến 08). NFR-14, NFR-15 |
| Quyết định | Pha 0 đến Pha 4 không có màn hình đăng nhập. Lần chạy đầu tạo một người dùng cục bộ trên SCR-01. Khi khởi động, máy chủ sinh một mã phiên ngẫu nhiên 256 bit, ghi vào tệp chỉ chủ sở hữu đọc được, và mở trình duyệt với đường dẫn chứa mã dùng một lần để đổi lấy cookie phiên có thuộc tính HttpOnly và SameSite=Strict. Giao diện dòng lệnh đọc người dùng từ cấu hình của bản cài đặt. Mọi thao tác đi qua một hàm kiểm quyền trong lõi (CMP-05) theo ma trận quyền ở mục 4.9 của SRS-00; lớp vỏ web và dòng lệnh không tự kiểm quyền. Người dùng, quyền hệ thống và vai trò ký lưu trong repo ở `.sdlc/project` |
| Phương án đã loại | Đăng nhập bằng mật khẩu ngay từ Pha 0: thêm quản lý mật khẩu cho một người dùng trên máy của chính họ. Không có mã phiên: trang web khác mở trên cùng trình duyệt gọi được vào máy chủ cục bộ |
| Hệ quả | Khi mở cho nhiều người dùng, chỉ cần thêm cách xác thực ở lớp vỏ web; mô hình quyền và dữ liệu không đổi |
| NFR liên quan | NFR-14, NFR-15 |

## ADR-021. Lưu vết và nhật ký gọi mô hình dạng tệp chỉ ghi thêm

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | NFR-15: 100 % thao tác ký, trả lại, duyệt và từ chối CR, đổi cấu hình dự án, đổi kết nối Claude có bản ghi người, thời điểm, giá trị cũ, giá trị mới. NFR-01 và FR-AIC-10: mỗi lần gọi mô hình có một dòng nhật ký không chứa nội dung tài liệu. NFR-06: hồ sơ ký truy xuất được từ lịch sử repo |
| Quyết định | CMP-14 ghi lưu vết của dự án vào `.sdlc/audit/<năm>-<tháng>.jsonl` trong repo, mỗi thao tác một dòng, trong cùng commit với thay đổi mà nó mô tả. Lưu vết của bản cài đặt (đổi kết nối Claude) và nhật ký gọi mô hình ghi vào thư mục dữ liệu của bản cài đặt, vì kết nối Claude nằm ngoài repo. Giá trị bí mật được thay bằng 4 ký tự cuối. Hồ sơ ký là tệp riêng, tên tệp chứa cổng, số lần nộp, vai trò ký; hệ thống không có thao tác sửa hay xóa tệp này, và CHK-COR đối chiếu lịch sử git để phát hiện tệp hồ sơ ký bị sửa tay |
| Phương án đã loại | Lưu vết trong cơ sở dữ liệu: trái ADR-004. Ghi nhật ký gọi mô hình vào repo: làm repo phình và lộ thói quen sử dụng khi repo được công bố |
| Hệ quả | Bản ghi lần chạy trong `.sdlc/runs` đủ cho báo cáo thời gian và chi phí (FR-AIC-07 đến 09); nhật ký gọi mô hình ngoài repo dùng để kiểm chứng NFR-01 |
| NFR liên quan | NFR-01, NFR-06, NFR-15 |

## ADR-022. Giấy phép Apache-2.0 và chính sách giấy phép của thành phần bên thứ ba

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Quyết định 5: mã nguồn mở toàn bộ. Open item 16: giấy phép cụ thể; chủ sản phẩm chốt Apache-2.0 ngày 29/11/2026 (Open item đã đóng). NFR-07: thành phần bên thứ ba chỉ dùng khi giấy phép cho phép. NFR-08: có tệp LICENSE. NFR-02: chỉ dữ liệu mẫu trong repo |
| Quyết định | Phát hành mã nguồn, skill, template và bộ đề đánh giá theo Apache-2.0 (tệp LICENSE ở gốc repo). Thư viện liên kết vào sản phẩm chỉ được mang một trong các giấy phép: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MPL-2.0 (chỉ dùng nguyên bản, không sửa tệp nguồn của thư viện), CC0-1.0, Unlicense, BlueOak-1.0.0, 0BSD. Công cụ chạy như tiến trình ngoài và không đóng gói cùng sản phẩm (git, Claude Code, Semgrep, Gitleaks, k6, OWASP ZAP) được phép mang giấy phép khác, kể cả GPL, LGPL, AGPL và giấy phép thương mại; chúng được liệt kê riêng trong danh mục thành phần. Danh mục thành phần (tên, phiên bản, giấy phép) được sinh tự động từ tệp khóa phụ thuộc ở mỗi lần build; CI dừng khi có giấy phép ngoài danh sách. Trước mỗi bản phát hành, một bước CI quét repo tìm dữ liệu không phải dữ liệu mẫu theo danh sách mẫu nhận diện (NFR-02) |
| Phương án đã loại | MIT: ngắn hơn nhưng không có điều khoản cấp quyền sáng chế. AGPL-3.0: ngăn bên khác đóng mã khi cung cấp dịch vụ, nhưng cản trở việc dùng trong ngân hàng, là nhóm người dùng kế tiếp |
| Hệ quả | Tệp NOTICE liệt kê thành phần Apache-2.0 và MPL-2.0. Claude Code không được đóng gói cùng; tài liệu cài đặt hướng dẫn người dùng tự cài |
| NFR liên quan | NFR-02, NFR-07, NFR-08 |

## ADR-023. Kế hoạch triển khai chi tiết: dữ liệu có cấu trúc, lập trước cho cả đợt, bước thực hiện là đầu vào của tác tử code

| Mục | Nội dung |
|---|---|
| Trạng thái | Đề xuất |
| Bối cảnh | Yêu cầu thay đổi số 3: FR-S5-18 đến FR-S5-23. Ở bản 0.1, kế hoạch công việc chỉ có danh sách FR và các TSK; cách làm từng TSK do tác tử code tự quyết trong phiên (ADR-007). Kế hoạch phải kiểm được bằng máy (bảng phủ thiết kế, CHK-S5-13, CHK-S5-14), sửa được sau khi duyệt, và dựng lại được từ repo (NFR-20) |
| Quyết định | Kế hoạch triển khai chi tiết là dữ liệu có cấu trúc trong `.sdlc/stages/S5/`: tệp kế hoạch của đợt giữ phần tổng quan, mã commit cơ sở, mục để lại và các bản sửa đổi; mỗi tệp TSK giữ lớp, mục thiết kế phải hiện thực và các bước thực hiện. Tác tử `plan` soạn toàn bộ trong một lần chạy cho cả đợt, trước khi giao TSK đầu tiên; con người sửa và duyệt. Bảng phủ thiết kế, tiến độ và bản đọc Markdown được tính từ dữ liệu này, không lưu thành nguồn thứ hai. Các bước thực hiện của TSK được đưa vào đầu vào của tác tử `code` cùng gói ngữ cảnh; chúng là hướng dẫn, còn điều kiện nhận TSK vẫn là các kiểm tra của BR-S5-23. Bản sửa đổi được soạn trong một tệp nháp và chỉ ghi vào tệp kế hoạch, tệp TSK khi được duyệt, trong một commit (NFR-12) |
| Phương án đã loại | Giữ như bản 0.1, để tác tử code tự lập kế hoạch trong phiên: người duyệt không thấy cách làm trước khi mã được viết, và không có dữ liệu để kiểm kế hoạch có phủ đủ màn hình, điểm cuối, thực thể hay không. Kế hoạch là một tệp Markdown tự do do tác tử viết: dễ đọc nhưng máy kiểm không tính được độ phủ một cách tất định (NFR-11). Lập bước thực hiện ngay trước khi giao từng TSK: bước sát với mã hiện có hơn, nhưng không duyệt được cả đợt một lần và không tính được độ phủ trước khi bắt đầu; nhu cầu này được đáp ứng bằng bản sửa đổi |
| Hệ quả | Lược đồ của `plan.json`, `WorkPlan` và `Task` lớn hơn; tác tử `plan` chạy lâu hơn và dùng nhiều lượng sử dụng hơn. Bước thực hiện lập sớm có thể lỗi thời: xử lý bằng bản sửa đổi (FR-S5-21) và dấu cần rà lại (FR-S5-22). Kế hoạch triển khai chi tiết của Pha 0 đến Pha 2 của chính SDLC Studio được lập ngoài sản phẩm theo đúng lược đồ này, để nạp lại được khi giai đoạn 5 dùng được |
| NFR liên quan | NFR-11, NFR-12, NFR-19, NFR-20 |
