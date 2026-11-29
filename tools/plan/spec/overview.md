# Kế hoạch triển khai chi tiết SDLC Studio (giai đoạn 5)

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-TONG-QUAN |
| Phiên bản | {{VERSION}} |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026: chủ sản phẩm chọn "Ký, đồng ý đề xuất mục 12". Kế hoạch đợt P0 ở Đã duyệt; kế hoạch đợt P1, P2 chờ soạn bước thực hiện rồi duyệt khi mở đợt |
| Ngày lập | {{DATE}} |
| Người soạn | Claude |
| Người duyệt | Chủ sản phẩm (Huy), giữ vai trò trưởng nhóm kỹ thuật theo FR-S5-17 |
| Căn cứ | BRD 1.0 (BRD-05 bản 1.1), SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, UI/UX và prototype 0.2, CR số 3 và số 4; mã commit cơ sở `{{BASELINE}}` |
| Tài liệu con | [PLAN-P0](PLAN-P0.md), [PLAN-P1](PLAN-P1.md), [PLAN-P2](PLAN-P2.md) |

## Bảng ghi nhận thay đổi

| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | {{DATE}} | Toàn bộ tài liệu | Lập lần đầu | Chủ sản phẩm yêu cầu lập kế hoạch triển khai chi tiết sau khi giai đoạn 1 đến 4 đã ký | {{VERSION}} |

## 1. Mục đích, phạm vi và cách đọc

### 1.1. Mục đích

Tài liệu này là kế hoạch hiện thực bộ thiết kế đã ký thành mã nguồn của chính SDLC Studio: làm gì, theo thứ tự nào, ở lớp nào, mỗi việc qua những bước nào, và làm sao biết một việc đã xong. Đây là tài liệu của giai đoạn 5. Theo quy tắc của chủ sản phẩm, việc lập trình chỉ bắt đầu sau khi kế hoạch này được ký.

### 1.2. Vì sao lập ngoài sản phẩm

Chức năng lập kế hoạch triển khai (FR-S5-18 đến FR-S5-23, màn hình SCR-53 và SCR-54) thuộc Pha 3, nên khi xây Pha 0 đến Pha 2 sản phẩm chưa tự lập được kế hoạch cho mình. BRD-05 và ADR-023 đã ghi cách xử lý: kế hoạch của Pha 0 đến Pha 2 lập ngoài sản phẩm, theo đúng cấu trúc của BRQ-S5-25, BRQ-S5-26 và đúng lược đồ `WorkPlan`, `Task`, `TaskStep` của DDD-05, để nạp lại được khi giai đoạn 5 chạy được.

Vì vậy bộ kế hoạch có hai dạng của cùng một nội dung:

| Dạng | Nơi lưu | Dùng để |
|---|---|---|
| Bản đọc | `docs/PLAN/*.md` | Chủ sản phẩm rà và ký |
| Bản máy đọc | `.sdlc/stages/S5/plans/<đợt>.yaml`, `.sdlc/stages/S5/tasks/TSK-nnn.yaml` | Giao việc cho Claude Code; nạp vào sản phẩm ở Pha 3 |

Cả hai sinh từ `tools/plan/spec/` bằng `python3 tools/plan/gen.py`. Tập lệnh này cũng chạy các kiểm tra mà sản phẩm sẽ chạy khi duyệt kế hoạch (`approveWorkPlan` ở mục 5.1 của DDD-05).

### 1.3. Phạm vi và mức chi tiết

Mức chi tiết giảm dần theo độ xa, vì bước thực hiện lập quá sớm sẽ lỗi thời (điều đã cân nhắc ở mục 2.3 của CR số 3):

| Phần | Mức chi tiết | Lý do |
|---|---|---|
| Pha 0 | Đủ để giao việc: TSK có lớp, mốc, mục thiết kế, phụ thuộc, bước thực hiện (việc làm, tệp, mã BR của test, cách kiểm tra), điều kiện hoàn thành | Bắt đầu ngay sau khi ký |
| Pha 1, Pha 2 | TSK có lớp, mốc, mục thiết kế, phụ thuộc, điểm ước lượng; bảng phủ thiết kế đạt 100,0 %. Chưa có bước thực hiện | Bước thực hiện phụ thuộc mã nguồn thực tế của pha trước; soạn khi mở đợt rồi trình chủ sản phẩm duyệt |
| Pha 3, Pha 4 | Lộ trình theo gói việc của từng thành phần, có số FR, điểm cuối, màn hình | Từ Pha 3, kế hoạch được lập bằng chính sản phẩm trên SCR-53 |

Ngoài phạm vi: kế hoạch kiểm thử của giai đoạn 6 và kế hoạch phát hành của giai đoạn 7 cho chính SDLC Studio (lập ở các giai đoạn đó); nội dung chi tiết của skill và template từng giai đoạn (soạn trong TSK tương ứng).

### 1.4. Thuật ngữ

| Thuật ngữ | Nghĩa trong tài liệu này |
|---|---|
| Pha | Một trong 5 pha của lộ trình sản phẩm (0 đến 4) ở mục 2.3 của SRS tổng quan |
| Đợt | Một đợt lập trình có một kế hoạch riêng. Mỗi pha là một đợt: P0, P1, P2 |
| TSK | Một công việc lập trình, có mã `TSK-nnn` không cấp lại, làm trên một nhánh riêng |
| Lớp | Một trong 6 lớp của BR-S5-25: cơ sở dữ liệu, backend, API, frontend, tích hợp, khác. SDLC Studio không dùng cơ sở dữ liệu (ADR-004), nên lớp "cơ sở dữ liệu" ở đây là mô hình thực thể và tệp lưu trong `.sdlc` và `docs` |
| Mục thiết kế | Một thực thể, một điểm cuối, một màn hình (SCR) hoặc một tích hợp (API-nn) của DDD và SRS |
| Mốc | Điểm kết thúc một nhóm TSK, có một bản chạy được trên máy chủ sản phẩm |
| Điểm | Đơn vị ước lượng: 1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code (giao việc, rà, chạy thử, nhận) |

## 2. Nguyên tắc triển khai

1. Lõi trước, giai đoạn sau. Kho tài liệu, cổng git, truy vết, dự án, kết nối Claude (Pha 0), rồi cổng, tác tử, xuất bản, thay đổi (Pha 1), rồi mới tới 8 gói giai đoạn. Các gói giai đoạn chỉ đăng ký vào lõi qua giao diện `StagePack` ở mục 5 của DDD tổng quan.
2. Dòng lệnh trước web. Mỗi quy tắc nghiệp vụ nằm ở `packages/core` và chạy được khi máy chủ web tắt (NFR-19); máy chủ và giao diện chỉ là lớp vỏ.
3. Lát cắt dọc mỏng. Trong một mốc, đi đủ các lớp cho một nhóm chức năng (thực thể, quy tắc, điểm cuối, màn hình) thay vì làm xong cả một lớp cho mọi chức năng.
4. Mỗi mốc ra một bản chạy được trên máy Windows của chủ sản phẩm, có nội dung trình diễn ghi sẵn ở bảng mốc.
5. Thử rủi ro kỹ thuật trong tuần đầu, trước khi viết mã phụ thuộc vào chúng (mục 7).
6. Tự dùng sản phẩm sớm. Repo SDLC-Studio là dự án mẫu (quyết định 14): từ M0.2 chạy `sdlc check` trên chính bộ tài liệu này; từ M1.2 nộp tài liệu vào cổng trên sản phẩm; từ M1.5 thay đổi tài liệu đã ký đi qua CR trên sản phẩm; từ Pha 3 lập kế hoạch và giao TSK bằng sản phẩm.
7. Thiết kế là nguồn. Khi mã cần khác thiết kế, mở CR trên SRS hoặc DDD trước rồi mới sửa mã; không sửa lặng lẽ. `openapi.yaml` là nguồn của kiểu dữ liệu phía máy chủ và giao diện.
8. Kiểm tra tất định mới có quyền chặn. Một TSK được nhận khi các kiểm tra ở mục 6 đạt, không phải khi tác tử báo xong (BR-S5-23).

## 3. Lộ trình

### 3.1. Ba đợt có kế hoạch chi tiết

{{SUMMARY}}

Tổng cộng {{TASKS_P02}} TSK cho {{FRS_P02}} FR của Pha 0 đến Pha 2, dự kiến {{WEEKS_P02}} tuần.

### 3.2. Mốc theo tuần

Tuần đánh số từ tuần đầu tiên sau khi kế hoạch được ký. Cột "Hết tuần" là tuần mà mốc dự kiến đạt.

{{MILESTONES}}

### 3.3. Pha 3 và Pha 4

Pha 3 có {{FR_P3}} FR, {{OPS_P3}} điểm cuối, {{SCR_P3}} màn hình; Pha 4 có {{FR_P4}} FR, {{OPS_P4}} điểm cuối, {{SCR_P4}} màn hình. Bảng dưới là gói việc theo thành phần; số liệu đếm từ bảng gán yêu cầu của TSD và `openapi.yaml`.

{{LATER}}

Thứ tự dự kiến trong Pha 3: bộ chạy công cụ ngoài (CMP-18) và cấu hình công cụ; kế hoạch triển khai và TSK (nạp lại ba tệp kế hoạch của tài liệu này để thử); gói ngữ cảnh và giao TSK cho tác tử code; kiểm tra của TSK và nhận; đợt SIT, sổ lỗi, UAT, biên bản nghiệm thu; báo cáo thời gian và chi phí. Trong Pha 4: giai đoạn 8 làm song song giai đoạn 7 và cổng 8 ký trước cổng 7 (Open item 50). Ước lượng sơ bộ mỗi pha 7 tuần; con số này là phỏng đoán theo số FR, sẽ được thay bằng kế hoạch lập trên sản phẩm.

### 3.4. Ước lượng thời gian

| Pha | Tuần | Số tuần | Nếu bắt đầu thứ Hai 30/11/2026 thì kết thúc |
|---|---|---|---|
| Pha 0 | 1 đến 6 | 6 | 10/01/2027 |
| Pha 1 | 7 đến 18 | 12 | 04/04/2027 |
| Pha 2 | 19 đến 25 | 7 | 23/05/2027 |
| Pha 3 | 26 đến 32 | 7 (phỏng đoán) | 11/07/2027 |
| Pha 4 | 33 đến 39 | 7 (phỏng đoán) | 29/08/2027 |

Cách tính: mỗi TSK được cho điểm theo khối lượng; một tuần toàn thời gian tính 10 điểm; mỗi pha cộng thêm phần dự phòng làm tròn lên tuần. Toàn bộ là ước lượng của người soạn khi chưa có số đo tốc độ thực tế, chưa trừ ngày nghỉ (Tết Nguyên đán 2027 rơi vào Pha 1). Nếu chủ sản phẩm làm bán thời gian thì số tuần gấp đôi. Sau mốc M0.2 sẽ có số đo đầu tiên (điểm hoàn thành mỗi tuần) và bảng này được tính lại qua một bản sửa đổi kế hoạch.

## 4. Thứ tự xây theo lớp

Thứ tự mặc định của BR-S5-25 là cơ sở dữ liệu, backend, API, frontend, tích hợp. Kế hoạch này đổi vị trí của lớp tích hợp và lớp khác:

| Thứ tự | Lớp | Nội dung trong SDLC Studio | Lý do về vị trí |
|---|---|---|---|
| 1 | Khác | Khung repo, CI, kiểu dùng chung của lõi, công cụ đo | Mọi TSK khác cần |
| 2 | Tích hợp | Cổng git (API-02), bộ nối Claude (API-01), các lệnh `sdlc` (API-03 đến 05), trình duyệt, HTTP ra ngoài | Lõi ghi mọi thứ qua git; rủi ro lớn nhất nằm ở Claude Code và git trên Windows nên phải thử trước |
| 3 | Cơ sở dữ liệu | Kiểu thực thể, lược đồ, đọc và ghi tệp trong `.sdlc` và `docs` | |
| 4 | Backend | Quy tắc nghiệp vụ, hàm tính trạng thái, kiểm tra CHK | |
| 5 | API | Điểm cuối HTTP theo `openapi.yaml`, kèm test hợp đồng | |
| 6 | Frontend | Màn hình theo prototype của giai đoạn 4 | |

Trong từng mốc, thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22); bảng TSK của mỗi đợt đã xếp theo thứ tự đó.

## 5. Cách làm một TSK

Cho tới khi giai đoạn 5 của sản phẩm chạy được (Pha 3), quy trình dưới đây làm bằng tay với Claude Code, giữ đúng các quy tắc mà sản phẩm sẽ tự kiểm sau này.

| Bước | Ai làm | Việc |
|---|---|---|
| 1 | Chủ sản phẩm | Chọn TSK có mọi TSK phụ thuộc đã nhận. Tạo nhánh `tsk/<mã TSK>` từ nhánh chính |
| 2 | Chủ sản phẩm | Giao cho Claude Code tệp `.sdlc/stages/S5/tasks/<mã>.yaml` kèm gói ngữ cảnh: các mục của SRS, DDD, prototype ghi ở dòng "Căn cứ thiết kế" và "Mục thiết kế phải hiện thực" của TSK |
| 3 | Claude Code | Làm lần lượt từng bước; sau mỗi bước chạy cách kiểm tra của bước đó. Viết test trước cho bước có mã BR; tên hoặc chú thích của test ghi mã BR (FR-S5-07) |
| 4 | Claude Code | Commit theo quy ước ở dưới; chạy toàn bộ kiểm tra của mục 6; báo kết quả từng kiểm tra |
| 5 | Chủ sản phẩm | Rà thay đổi theo tệp, chạy thử nội dung của điều kiện hoàn thành. Nhận: gộp nhánh vào nhánh chính. Trả lại: ghi lý do, quay về bước 3 |
| 6 | Chủ sản phẩm | Ghi trạng thái của TSK vào tệp TSK (`status`, `mergeCommit`, `returnCount`) trong một commit chỉ đổi `.sdlc` |

Quy ước commit (BR-S5-01, BR-S5-21): dòng đầu của mỗi commit có mã TSK và ít nhất một mã FR, ví dụ `TSK-007 FR-DOC-01: đọc phần đầu YAML và cây mục`. Commit chỉ đổi tệp trong `docs` và `.sdlc` được miễn. Tác tử không tự gộp nhánh (FR-S5-15).

Khi Claude Code chạm tệp ngoài danh sách tệp dự kiến của TSK, việc này được nêu trong báo cáo ở bước 4 để chủ sản phẩm xem (tương ứng CHK-S5-14, loại Gắn cờ, không chặn).

## 6. Điều kiện hoàn thành chung của mọi TSK

Một TSK được nhận khi đạt điều kiện riêng ghi ở TSK và mọi dòng áp dụng được dưới đây. Các dòng 1 đến 8 ứng với kiểm tra loại Chặn của BR-S5-23.

| STT | Điều kiện | Cách kiểm | Áp dụng |
|---|---|---|---|
| 1 | Build đạt | `npm run build` | Mọi TSK |
| 2 | Unit test và test tích hợp đạt, kể cả test cũ | `npm test` | Mọi TSK |
| 3 | Quy chuẩn mã và ranh giới mô-đun đạt | `npm run lint` | Mọi TSK |
| 4 | Hợp đồng API: mọi điểm cuối đã đăng ký khớp `openapi.yaml` về tên trường, kiểu, tính bắt buộc, mã lỗi | Test hợp đồng của `packages/server` | TSK lớp API |
| 5 | Mô hình dữ liệu khớp DDD: tên thuộc tính của kiểu thực thể trùng lược đồ trong `openapi.yaml` và bảng thực thể của DDD | Test so lược đồ | TSK lớp cơ sở dữ liệu |
| 6 | Quét bảo mật và quét thư viện phụ thuộc không có phát hiện mức cao trở lên | Semgrep, OSV-Scanner trong CI (từ M0.1 chạy Gitleaks; hai công cụ còn lại thêm ở M0.5) | Mọi TSK |
| 7 | Quét bí mật cho 0 phát hiện | Gitleaks trong CI | Mọi TSK |
| 8 | Commit đúng quy ước ở mục 5 | Tập lệnh kiểm thông điệp commit trong CI | Mọi TSK |
| 9 | Mỗi BR mà TSK thực hiện có ít nhất một test ghi mã BR; mỗi ví dụ số của SRS là một test | Tìm mã BR trong tệp test | TSK có BR |
| 10 | Màn hình khớp prototype của giai đoạn 4 ở 1440 × 900 và 390 × 844; đủ bốn trạng thái dữ liệu; chuỗi có ở cả hai ngôn ngữ; 0 vi phạm WCAG 2.2 AA mức nghiêm trọng | So ảnh chụp bằng mắt; axe-core; test so khóa hai tệp ngôn ngữ | TSK lớp frontend |
| 11 | Thông báo lỗi dùng đúng mã ERR và câu chữ của SRS | Test bảng thông báo | TSK có mã lỗi |
| 12 | Truy vết được cập nhật: tệp TSK ghi trạng thái và commit gộp; `sdlc check` trên repo không có vi phạm mới (từ M0.2) | `sdlc check` | Mọi TSK |
| 13 | Không lệch thiết kế mà không có CR | Chủ sản phẩm rà; mục "điểm lệch" trong báo cáo của tác tử trống hoặc có mã CR | Mọi TSK |
| 14 | CI đạt trên Windows, macOS, Ubuntu | GitHub Actions | Mọi TSK |

Điều kiện kết thúc một pha là điều kiện ở mục 5.3 của BRD tổng quan cùng các tiêu chí chấp nhận có cột Pha tương ứng ở mục 11 của SRS-00 đến SRS-08. TSK cuối của mỗi đợt ("Đóng Pha") chạy các tiêu chí đó và lập biên bản.

## 7. Thử sớm rủi ro kỹ thuật

Ba phép thử làm trong tuần 1 (mốc M0.1), mỗi phép thử ra một báo cáo có kết luận. Phép thử không đạt thì dừng các TSK phụ thuộc và mở CR trên TSD trước khi viết tiếp.

| Phép thử | Câu hỏi cần trả lời | Cách thử | Đạt khi | Nếu không đạt |
|---|---|---|---|---|
| 1. Claude Code theo thuê bao từ tiến trình Node (TSK-003) | Tiến trình Node của máy chủ web tự cài có chạy được `claude -p --output-format stream-json` bằng phiên đăng nhập thuê bao của chủ sản phẩm, nhận luồng sự kiện, ghi tệp trong thư mục chỉ định, dừng được giữa chừng không? Tham số ở mục 5.7 của DDD-00 còn đúng với phiên bản Claude Code hiện tại không? | Tập lệnh `tools/spikes/claude/` chạy trên máy chủ sản phẩm với thuê bao rồi với khóa API; ghi lại luồng JSON thật làm dữ liệu phát lại cho kiểm thử | Phiên tối thiểu và phiên ghi tệp chạy xong bằng thuê bao; nhận biết được ba tình huống lỗi; có bảng đối chiếu tham số | Pha 0 tiếp tục bằng khóa API; mở CR trên ADR-006, ADR-007 và mục 5.7 của DDD-00 |
| 2. Git và cây làm việc phụ trên Windows (TSK-004) | Thư mục có dấu tiếng Việt và khoảng trắng (`C:\SDLC Studio`), đường dẫn dài dưới `%APPDATA%`, khóa ghi bằng tệp, ghi nguyên tử bằng đổi tên đè có chạy ổn không? | Tập lệnh `tools/spikes/windows/` tạo 20 cây làm việc phụ, hai tiến trình tranh khóa | Không lỗi, không còn thư mục rác, đúng một tiến trình lấy được khóa | Đổi vị trí thư mục cây làm việc phụ hoặc cách khóa; cập nhật ADR-005, ADR-018 |
| 3. Kho bí mật của hệ điều hành (TSK-004) | `@napi-rs/keyring` có ghi, đọc, xóa được trong Windows Credential Manager trên máy chủ sản phẩm không? | Tập lệnh ba thao tác | Cả ba thao tác đạt | Mở CR trên ADR-013 để chọn thư viện khác; không rơi về lưu tệp thường |

Các rủi ro được thử ở mốc sau: hiệu năng kiểm tra truy vết với 5.000 mã ở M0.5 (rủi ro 4 của TSD); chất lượng DOCX ở M1.4 (rủi ro 3); lượng sử dụng gói thuê bao khi soạn SRS theo từng mục ở M1.7.

## 8. Truy vết và phủ thiết kế

### 8.1. Chuỗi truy vết

Mỗi TSK ghi FR mà nó phục vụ và mục thiết kế mà nó hiện thực; mỗi bước ghi tệp dự kiến và mã BR của test. Chuỗi đầy đủ là: BRQ tới FR (SRS), FR tới CMP (bảng gán của TSD), FR tới điểm cuối, màn hình, thực thể (DDD, `x-fr` trong `openapi.yaml`), mục thiết kế tới TSK (kế hoạch này), TSK tới commit và test (quy ước commit ở mục 5).

### 8.2. Thiết kế phân theo pha

{{DESIGN}}

Pha của một FR lấy từ bảng gán yêu cầu của TSD. Pha của một điểm cuối là pha nhỏ nhất của các FR ghi ở điểm cuối đó; riêng `startRun` tính vào Pha 1 vì việc chạy tác tử (FR-AIC-05) thuộc Pha 1. Pha của một SCR lấy từ cột Pha ở SRS-00, hoặc pha nhỏ nhất của các FR của SCR ở SRS-01 đến SRS-08. Thực thể của một đợt là các thực thể mà điểm cuối của đợt tham chiếu ở đầu vào, đầu ra, đi theo tham chiếu một mức (BR-S5-26).

### 8.3. Kết quả kiểm tra kế hoạch

`python3 tools/plan/gen.py --check` chạy các kiểm tra của `approveWorkPlan` cho từng đợt. Kết quả lần chạy sinh ra tài liệu này: {{CHECK_COUNT}} kiểm tra đạt.

{{CHECKS}}

Ghi chú của lần chạy:

{{NOTES}}

Giới hạn của kiểm tra: mã BR ở từng bước được kiểm là có tồn tại trong bộ BRD, SRS, chưa kiểm rằng BR đó được một FR của TSK tham chiếu (cần chỉ mục của CMP-03, có từ M0.2).

## 9. Repo mã nguồn, nhánh và CI

Mã nguồn nằm cùng repo `huy8462/SDLC-Studio` với tài liệu, theo bố cục ở mục 4.1 của DDD tổng quan: `packages/core`, `packages/stages/s1` đến `s8`, `packages/server`, `packages/web`, `packages/cli`, `packs/default`, `evals`. Tập lệnh Python hiện có ở `tools/tsd-ddd`, `tools/uiux`, `tools/plan` giữ nguyên cho tới khi phần tương ứng của sản phẩm thay được (Pha 2 và Pha 3).

Repo hiện chưa có nhánh chính. Đề xuất: khi kế hoạch được ký, tạo nhánh `main` từ nhánh tài liệu đầy đủ nhất; mọi TSK tạo nhánh `tsk/<mã>` từ `main` và gộp về `main` bằng pull request để CI chạy trước khi nhận.

CI theo ADR-017 và ADR-018: GitHub Actions trên Windows, macOS, Ubuntu; chạy build, lint, test, kiểm giấy phép, quét bí mật ở mỗi pull request; kiểm thử giao diện từ M0.5; kiểm thử hợp đồng với Claude Code thật chạy hằng tuần bằng khóa API của chủ sản phẩm (từ Pha 1, cần chủ sản phẩm đặt khóa vào bí mật của repo).

## 10. Thay đổi kế hoạch

Sau khi kế hoạch của một đợt được ký, thay đổi đi theo FR-S5-21 và FR-S5-22:

| Tình huống | Cách xử lý |
|---|---|
| Thêm TSK; sửa, gộp, tách, bỏ TSK chưa làm; sửa bước của TSK đang làm; sửa phần tổng quan | Sửa `tools/plan/spec/<đợt>.yaml`, ghi lý do vào mục 9 của kế hoạch đợt, chạy lại `gen.py`, số bản của kế hoạch tăng 1, chủ sản phẩm duyệt. TSK đã nhận không sửa |
| Một CR được duyệt chạm tới mã hoặc mục thiết kế mà TSK chưa nhận tham chiếu | Đặt `needsReview` cho các TSK đó kèm mã CR; không giao các TSK này cho tới khi rà xong; cập nhật mã commit cơ sở của kế hoạch |
| Tốc độ thực tế lệch ước lượng hơn 1 tuần trong một pha | Tính lại mục 3.4 và bảng mốc qua một bản sửa đổi |
| Mở đợt P1, P2 | Soạn bước thực hiện cho các TSK của đợt, chạy `gen.py --check` tới khi mọi TSK có bước, trình chủ sản phẩm duyệt kế hoạch của đợt |

## 11. Rủi ro và giả định

| STT | Rủi ro | Khả năng | Tác động | Biện pháp |
|---|---|---|---|---|
| 1 | Claude Code đổi tham số hoặc định dạng luồng JSON | Trung bình | Bộ nối Claude không chạy | Phép thử 1; cô lập ở `cli-flags.ts`; dữ liệu phát lại; kiểm thử hợp đồng hằng tuần |
| 2 | Điều khoản thuê bao của Anthropic đổi, hoặc phép thử 1 cho thấy không chạy được bằng thuê bao | Trung bình | Mất cách kết nối thuê bao | Cách kết nối là tham số; khóa API luôn dùng được |
| 3 | Một người bảo trì 28 thành phần; ước lượng chưa có số đo | Cao | Chậm tiến độ | Đo tốc độ từ M0.2; mỗi pha có điều kiện kết thúc rõ để dừng được ở cuối pha bất kỳ với một sản phẩm dùng được |
| 4 | Bước thực hiện lập trước bị lỗi thời | Trung bình | Tác tử làm theo hướng dẫn sai | Chỉ lập bước cho Pha 0; bước là hướng dẫn, thước đo nhận TSK là các kiểm tra ở mục 6; bản sửa đổi |
| 5 | Tác tử code viết ngoài phạm vi TSK hoặc sửa thiết kế | Cao | Tốn lượng sử dụng, lệch thiết kế | Danh sách tệp dự kiến; nhánh riêng cho mỗi TSK; điều kiện 13 ở mục 6 |
| 6 | Đường dẫn dài, hoa thường, ký tự xuống dòng trên Windows | Trung bình | Lỗi chỉ thấy trên máy chủ sản phẩm | Phép thử 2; CI trên Windows; `.gitattributes` cho `.sdlc` |
| 7 | Chuyển định dạng bộ tài liệu hiện có (`sdlc migrate`) làm lộ vi phạm truy vết trong tài liệu đã ký | Trung bình | Phải sửa tài liệu đã ký | Chạy thử trên bản sao; sửa nội dung qua CR; đổi tên tệp và thêm phần đầu YAML không tính là đổi nội dung |

Giả định: chủ sản phẩm là người duy nhất nhận TSK; máy chủ sản phẩm chạy Windows 10 trở lên, đã cài Node.js 24, git 2.40 trở lên, Claude Code 2 trở lên và đã đăng nhập thuê bao; chủ sản phẩm cung cấp bộ skill SRS trước M0.5.

## 12. Điểm chờ chủ sản phẩm

Chủ sản phẩm đồng ý cột "Đề xuất" của cả bảng khi ký ngày 29/11/2026. Dòng 2 và dòng 6 đã đưa vào TSD bản 0.5 (yêu cầu thay đổi số 5); dòng 5 đã thực hiện. Dòng 3 (tên gói), dòng 7 và dòng 8 được chốt theo hướng đề xuất, giá trị cụ thể của tên gói còn chọn trước khi đóng Pha 0.

| STT | Nội dung | Đề xuất | Cần trước |
|---|---|---|---|
| 1 | Ký kế hoạch này và kế hoạch đợt P0 để bắt đầu lập trình | Ký | Bắt đầu Pha 0 |
| 2 | Giấy phép mã nguồn mở (Open item 16) | Apache-2.0 theo ADR-022 | TSK-001 |
| 3 | Tên gói npm (Open item 55) | Lệnh `sdlc`; tên gói chọn sau khi kiểm tra còn trống trên kho npm | Đóng Pha 0 |
| 4 | Ngày bắt đầu và mức thời gian mỗi tuần (Open item 15) | Bắt đầu tuần kế tiếp sau khi ký; toàn thời gian | Bắt đầu Pha 0 |
| 5 | Nhánh chính của repo | Tạo `main` từ nhánh tài liệu đầy đủ nhất khi ký | TSK-001 |
| 6 | Tên thư mục gói lệch giữa TSD và DDD: TSD mục 6 ghi `packages/core/docs`, `packages/core/locale`; DDD tổng quan mục 4.1 ghi `docstore`, `i18n` | Dùng tên của DDD (kế hoạch này đã dùng); sửa hai ô ở TSD bằng một CR nhỏ | TSK-007 |
| 7 | Mô hình Claude mặc định cho từng loại tác tử (Open item 57) | Theo đề xuất của TSD | M1.3 |
| 8 | Ngưỡng cảnh báo cỡ TSK (Open item 58) | Hơn 10 bước hoặc hơn 15 tệp, chỉ cảnh báo (kế hoạch này đã dùng) | Pha 3 |

## 13. Phê duyệt

| Vai trò | Người | Ngày | Kết quả |
|---|---|---|---|
| Chủ sản phẩm, trưởng nhóm kỹ thuật | Huy | 29/11/2026 | Ký kế hoạch tổng quan và kế hoạch đợt P0; đồng ý các đề xuất ở mục 12 |
