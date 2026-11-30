---
sdlc: 1
id: SRS-02
type: SRS
stage: 2
title: "SRS-02. Giai đoạn 2: phân tích nghiệp vụ và SRS"
language: vi
version: "0.3"
---
# SRS-02. Giai đoạn 2: phân tích nghiệp vụ và SRS

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-02 |
| Phiên bản | 0.3 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026. Bản 0.2 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.1 |
| BRD nguồn | [BRD-02](../BRD/BRD-02-phan-tich-nghiep-vu-va-srs.vi.md) bản 0.2: BRQ-S2-11 đến BRQ-S2-24, BR-S2-01 đến 06, CHK-S2-01 đến 11 |
| Chức năng | 12 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-02 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 29/11/2026 | FR-S2-02, FR-S2-04, FR-S2-06 đến 09, FR-S2-13; BR-S2-22 | FR dẫn tới BR-S2-01 đến 05, BR-S2-23; mã ví dụ ở BR-S2-22 đặt trong dấu huyền | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.2 |
| 0.2 | 30/11/2026 | BR-S2-23 | Thêm nhãn Phạm vi | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.3 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S2-01 đến FR-S2-14 ứng lần lượt với BRQ-S2-11 đến BRQ-S2-24.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp chuyển BRD đã ký thành SRS đủ chi tiết để thiết kế, lập trình và kiểm thử. Gói giai đoạn 2 dùng lại bộ skill SRS sẵn có của chủ sản phẩm: quy ước, viết từng mục, quy tắc nghiệp vụ, màn hình, API, sơ đồ, truy vết, quản lý thay đổi, xuất bản.

### 1.2. Phạm vi

Trong phạm vi: báo cáo đánh giá BRD, bảng phạm vi và danh sách chức năng, quy trình, use case, FR, BR, NFR, đặc tả màn hình và wireframe mức bố cục, đặc tả API, mã lỗi, sơ đồ, quét từ mơ hồ, tính lại ví dụ số, cổng 2. Màn hình SCR-31 đến SCR-37.

Ngoài phạm vi: kiến trúc và mô hình dữ liệu vật lý (giai đoạn 3); giao diện hoàn chỉnh và prototype (giai đoạn 4); bộ test case (giai đoạn 6).

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Chuyên viên phân tích nghiệp vụ (BA) | Người soạn | Điều khiển tác tử, trả lời câu hỏi, rà soát, sửa SRS |
| Đơn vị nghiệp vụ | Người ký | Trả lời câu hỏi nghiệp vụ, ký SRS |
| Trưởng nhóm BA | Người ký | Ký SRS |
| Tác tử phân tích | (tác tử) | Đánh giá BRD, soạn SRS theo từng mục |
| Tác tử review | (tác tử) | Rà soát SRS trong phiên riêng |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | BRD ở trạng thái Đã ký (bắt buộc) | `docs/BRD` |
| Đầu vào | Tài liệu hiện trạng do người dùng tải lên (không bắt buộc) | `docs/SRS` |
| Đầu ra | Báo cáo đánh giá BRD | `docs/SRS` |
| Đầu ra | SRS, sinh mã FR, BR, NFR, UC, SCR, API, EVT, ERR | `docs/SRS` |
| Đầu ra | Tệp đặc tả API (XLSX) và ma trận truy vết BO, BRQ tới FR, BR, SCR, API (XLSX, HTML) | Bản xuất, sinh lại từ nguồn |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[BRD Đã ký] --> B[Tác tử đánh giá BRD: SCR-31]
    B --> C{Loại câu hỏi}
    C -- Câu hỏi nghiệp vụ --> D[BA trả lời hoặc ghi thành điểm mở]
    C -- Lỗi của BRD --> E[Tạo CR trên BRD: FR-S2-02]
    D --> F[Tác tử lập bảng phạm vi và danh sách chức năng: SCR-32]
    F --> G{BA duyệt danh sách?}
    G -- Sửa --> F
    G -- Duyệt --> H[Tác tử soạn SRS theo từng mục]
    H --> I[BA rà soát từng mục: SCR-07, SCR-33 đến SCR-36]
    I -- Yêu cầu viết lại một mục --> H
    I --> J[Quét từ mơ hồ, tính lại ví dụ số: SCR-37]
    J --> K[Nộp vào cổng 2]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | BA | Bấm đánh giá BRD | SCR-06 | Chạy tác tử phân tích ở chế độ đánh giá; lưu báo cáo | 2 | Cổng 1 chưa Đã ký: ERR-GAT-01 |
| 2 | BA | Trả lời từng câu hỏi; ghi thành điểm mở; hoặc tạo CR trên BRD | SCR-31 | Lưu câu trả lời; tạo điểm mở; mở SCR-16 với BRQ liên quan | 3 | BR-S2-05 |
| 3 | BA | Bấm lập phạm vi | SCR-32 | Chạy tác tử; lưu bảng phạm vi theo pha và danh sách chức năng | 4 | FR-S2-03 |
| 4 | BA | Sửa và duyệt danh sách chức năng | SCR-32 | Ghi trạng thái đã duyệt | 5 | FR-S2-16 |
| 5 | BA | Bấm soạn SRS | SCR-06 | Chạy tác tử soạn lần lượt từng mục; cấp mã; commit sau mỗi mục | 6 | Chưa duyệt danh sách: ERR-S2-01 |
| 6 | BA | Rà soát; sửa tay hoặc yêu cầu viết lại một mục | SCR-07, SCR-33 đến 36 | Lưu; chạy kiểm tra truy vết; giới hạn phạm vi sửa theo BR-S2-22 | 7 | FR-S2-12 |
| 7 | BA | Xem kết quả quét từ mơ hồ và ví dụ số | SCR-37 | Quét theo danh mục của gói miền; tính lại từng ví dụ số | 8 | FR-S2-06, FR-S2-13 |
| 8 | BA | Nộp vào cổng 2 | SCR-06 | Theo SRS-00 mục 2.1 | Kết thúc | |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-12.1 | Đánh giá BRD và hỏi đáp | BA, tác tử phân tích | Must Have | FR-S2-01, FR-S2-02 |
| UC-12.2 | Lập và duyệt phạm vi, danh sách chức năng | BA | Must Have | FR-S2-03, FR-S2-16 |
| UC-12.3 | Soạn SRS theo từng mục | BA, tác tử phân tích | Must Have | FR-S2-04, FR-S2-05, FR-S2-07 đến 11, FR-S2-15 |
| UC-12.4 | Viết lại một mục | BA, tác tử phân tích | Must Have | FR-S2-12 |
| UC-12.5 | Quét từ mơ hồ và tính lại ví dụ số | BA | Must Have | FR-S2-06, FR-S2-13 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-12.3 |
| Name | Soạn SRS theo từng mục |
| Description | Là BA, tôi muốn tác tử soạn SRS lần lượt theo từng mục từ BRD đã ký, để mỗi mục đủ ngắn cho tác tử xử lý và tôi rà soát được từng phần |
| Actor(s) | BA; tác tử phân tích |
| Priority | Must Have |
| Trigger | BA bấm "Soạn SRS" trên SCR-06 |
| Pre-Condition(s) | Cổng 1 ở Đã ký; danh sách chức năng đã duyệt; kết nối Claude đã cấu hình |
| Post-Condition(s) | SRS có đủ các mục của template; mỗi FR, BR, NFR, UC, SCR, API, EVT, ERR có mã; SRS ở Nháp |
| Basic Flow | 1. Hệ thống lập thứ tự soạn: mô tả chung và phạm vi; quy trình và sơ đồ; use case; FR và BR của từng chức năng; NFR; màn hình; API; mã lỗi; đánh giá tác động, chuyển đổi, sẵn sàng vận hành. 2. Với mỗi mục, hệ thống chạy tác tử với đầu vào là BRD, câu trả lời của BA, danh sách chức năng và các mục SRS đã soạn có liên quan. 3. Tác tử ghi mục; hệ thống cấp mã và commit. 4. Hệ thống chạy kiểm tra truy vết và hiển thị tiến độ theo mục trên SCR-22. 5. Sau mục cuối, hệ thống mở SRS trên SCR-07 |
| Alternative Flow | 2a. BA chọn soạn một tập chức năng thay vì toàn bộ: hệ thống chỉ soạn các mục của chức năng đó. 4a. BA dừng tác tử: các mục đã commit được giữ; lần chạy sau soạn tiếp từ mục chưa có |
| Exception Flow | 1a. Danh sách chức năng chưa duyệt: ERR-S2-01. 3a. Tác tử ghi một ví dụ số không đủ cấu trúc: mục vẫn được lưu, ERR-S2-02 hiển thị trên SCR-37 |
| Business Rules | BR-S2-01 đến BR-S2-04, BR-S2-06, BR-S2-21 |
| Non-Functional Requirement | NFR-12 |

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-12.4 |
| Name | Viết lại một mục |
| Description | Là BA, tôi muốn yêu cầu tác tử viết lại một mục bằng lời mà không làm đổi phần còn lại của SRS |
| Actor(s) | BA; tác tử phân tích |
| Priority | Must Have |
| Trigger | BA chọn một mục trên SCR-07, nhập yêu cầu và bấm "Viết lại" |
| Pre-Condition(s) | SRS ở Nháp hoặc Cần cập nhật |
| Post-Condition(s) | Chỉ mục được chọn và các mục tham chiếu trực tiếp tới mã của nó có thay đổi; mã của mục không đổi |
| Basic Flow | 1. Hệ thống xác định tập mục được phép sửa theo BR-S2-22. 2. Hệ thống chạy tác tử với mục được chọn, yêu cầu của BA và tập mục được phép sửa. 3. Hệ thống so nội dung trước và sau. 4. Hệ thống hiển thị khác biệt theo mục để BA nhận hoặc bỏ. 5. BA nhận: hệ thống commit |
| Alternative Flow | 4a. BA bỏ: hệ thống không commit, nội dung giữ như trước |
| Exception Flow | 3a. Tác tử sửa mục ngoài tập được phép: hệ thống loại phần sửa đó và báo ERR-S2-03 kèm danh sách mục bị loại |
| Business Rules | BR-S2-22, BR-COR-06 |
| Non-Functional Requirement | NFR-12 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S2-01 | Trước khi soạn SRS, hệ thống lập báo cáo đánh giá BRD gồm: danh sách BRQ thiếu thông tin để viết FR, danh sách chỗ mâu thuẫn, danh sách câu hỏi cho nghiệp vụ; mỗi dòng ghi mã BRQ liên quan | BRQ-S2-11 | Bắt buộc | 1 |
| FR-S2-02 | Từ một câu hỏi chỉ ra lỗi của BRD, người dùng bấm một nút để mở biểu mẫu CR đã điền sẵn mã BRQ liên quan và nội dung câu hỏi (BR-S2-05) | BRQ-S2-12 | Nên có | 1 |
| FR-S2-03 | SRS có bảng phạm vi theo pha và bảng danh sách chức năng. Mỗi FR ghi một pha có trong bảng phạm vi; mỗi UC thuộc đúng một chức năng trong danh sách | BRQ-S2-13 | Bắt buộc | 1 |
| FR-S2-04 | Mỗi FR có: mã, phát biểu một ý với chủ thể và động từ, ít nhất một BRQ nguồn, pha, ưu tiên (BR-S2-01) | BRQ-S2-14 | Bắt buộc | 1 |
| FR-S2-05 | Mỗi BR có: phạm vi áp dụng, điều kiện KHI, hành vi THÌ, và NGOẠI LỆ nếu có. BR có công thức thì có ít nhất một ví dụ số khai báo theo BR-S2-21 | BRQ-S2-15 | Bắt buộc | 1 |
| FR-S2-06 | Hệ thống tính lại từng ví dụ số bằng bộ tính tất định, không gọi mô hình AI, và so kết quả với kết quả ghi trong SRS (BR-S2-02) | BRQ-S2-16 | Bắt buộc | 1 |
| FR-S2-07 | Mỗi NFR có chỉ tiêu bằng số kèm đơn vị và cách kiểm chứng. Con số chưa chốt ghi "(đề xuất)" hoặc "(chờ xác nhận, Open item n)" và có trong danh sách điểm mở (BR-S2-03) | BRQ-S2-17 | Bắt buộc | 1 |
| FR-S2-08 | Mỗi SCR có: mục đích, FR liên quan, wireframe mức bố cục vùng, bảng trường (tên, kiểu, bắt buộc, quy tắc kiểm tra), phân quyền, trạng thái, thông báo (chờ xác nhận, Open item 29) (BR-S2-04) | BRQ-S2-18 | Bắt buộc | 1 |
| FR-S2-09 | Mỗi API có: mục đích, FR liên quan, bảng đầu vào, bảng đầu ra, mã lỗi, quy định gọi lặp, thời gian chờ và gọi lại, ví dụ dữ liệu. Hệ thống xuất tệp đặc tả API ra XLSX (BR-S2-04) | BRQ-S2-19 | Bắt buộc | 1 |
| FR-S2-10 | Mỗi mã lỗi ERR có: điều kiện phát sinh, thông báo cho người dùng, phản ứng của hệ thống, hành động khuyến nghị | BRQ-S2-20 | Bắt buộc | 1 |
| FR-S2-11 | Hệ thống vẽ sơ đồ quy trình, tuần tự, trạng thái và use case từ mô tả dạng văn bản trong SRS, hiển thị trên web và chèn thành hình vào bản xuất DOCX, HTML | BRQ-S2-21 | Bắt buộc | 1 |
| FR-S2-12 | Người dùng yêu cầu tác tử viết lại một mục bằng lời. Hệ thống chỉ nhận thay đổi ở mục đó và ở các mục tham chiếu trực tiếp tới mã của nó (BR-S2-22) | BRQ-S2-22 | Bắt buộc | 1 |
| FR-S2-13 | Hệ thống quét từ mơ hồ theo danh mục của gói miền trong phần phát biểu FR, BR, NFR, và chỉ ra từng vị trí kèm gợi ý viết lại bằng chỉ tiêu đo được (BR-S2-23) | BRQ-S2-23 | Bắt buộc | 1 |
| FR-S2-14 | Gói giai đoạn 2 dùng lại bộ skill SRS sẵn có, sau khi thay template ngân hàng nội bộ bằng template tự xây giữ cấu trúc mục (chờ xác nhận, Open item 30) | BRQ-S2-24 | Bắt buộc | 0 |
| FR-S2-15 | Hệ thống soạn SRS lần lượt theo từng mục, commit sau mỗi mục, và soạn tiếp được từ mục chưa có sau khi bị dừng | BRQ-S2-13 | Bắt buộc | 1 |
| FR-S2-16 | Hệ thống chỉ chạy tác tử soạn mục chi tiết sau khi người dùng duyệt danh sách chức năng | BRQ-S2-13 | Bắt buộc | 1 |

## 5. Quy tắc nghiệp vụ

BR-S2-01 đến BR-S2-06 giữ nguyên mã và nội dung ở mục 6 của BRD-02. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S2-21 | Khai báo và tính lại ví dụ số | Phạm vi: mọi BR có công thức. Mỗi ví dụ số khai báo 4 phần: biểu thức, giá trị của từng biến, quy tắc làm tròn (cắt bỏ hoặc làm tròn tới k chữ số thập phân), kết quả. KHI kết quả tính lại bằng bộ tính tất định khác kết quả khai báo THÌ CHK-S2-05 không đạt; chênh lệch cho phép là 0 | Ví dụ: biểu thức A ÷ B × 100, A = 39, B = 41, cắt bỏ tới 1 chữ số thập phân, kết quả khai báo 95,1. Tính lại: 95,1219 cắt bỏ thành 95,1: khớp. Nếu SRS ghi 95,2 thì không khớp |
| BR-S2-22 | Phạm vi được sửa khi viết lại một mục | Phạm vi: FR-S2-12. Tập mục được phép sửa = mục được chọn + mọi mục có tham chiếu trực tiếp tới một mã khai báo trong mục được chọn. KHI tác tử sửa mục ngoài tập này THÌ hệ thống loại phần sửa đó | Ví dụ: viết lại `FR-BAL-03`; `BR-BAL-02` và SCR-04 tham chiếu `FR-BAL-03` nên thuộc tập; `FR-BAL-04` không tham chiếu nên không thuộc |
| BR-S2-23 | Vị trí quét từ mơ hồ | Phạm vi: CHK-COR-09 trên SRS. KHI một từ của danh mục xuất hiện trong phần phát biểu của FR, BR, NFR THÌ CHK-COR-09 không đạt. NGOẠI LỆ: từ nằm trong phần trích dẫn nguyên văn BRD, trong bảng thuật ngữ, hoặc trong chính bảng danh mục từ mơ hồ | Giảm báo sai ở phần không phải yêu cầu |

## 6. Dữ liệu

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Dòng đánh giá BRD | Loại (thiếu thông tin, mâu thuẫn, câu hỏi nghiệp vụ); BRQ liên quan; nội dung; trạng thái (Mới, Đã trả lời, Thành điểm mở, Thành CR); câu trả lời; CR liên quan | Ít nhất 1 BRQ |
| Chức năng | Số thứ tự; tên; pha; ghi chú; trạng thái duyệt | Số thứ tự duy nhất |
| UC | Mã; tên; mô tả; tác nhân; ưu tiên; điều kiện trước, sau; luồng chính, luồng thay thế, luồng ngoại lệ; BR; NFR | Thuộc đúng 1 chức năng |
| FR | Mã; phát biểu; BRQ nguồn; ưu tiên; pha | Ít nhất 1 BRQ nguồn |
| BR | Mã; tên; phạm vi; KHI; THÌ; NGOẠI LỆ; ví dụ số | Có công thức thì có ví dụ số |
| Ví dụ số | BR; biểu thức; giá trị biến; quy tắc làm tròn; kết quả; kết quả tính lại | Theo BR-S2-21 |
| NFR | Mã; yêu cầu; chỉ tiêu; đơn vị; cách kiểm chứng; pha | Có chỉ tiêu hoặc điểm mở |
| SCR | Mã; tên; mục đích; FR; wireframe; trường; phân quyền; trạng thái; thông báo; đánh dấu "màn hình nội bộ" | Ít nhất 1 FR |
| Trường của SCR | Tên; kiểu; bắt buộc; mặc định; quy tắc kiểm tra | Có kiểu và quy tắc kiểm tra |
| API, EVT | Mã; tên; mục đích; FR; đầu vào; đầu ra; mã lỗi; gọi lặp; thời gian chờ; gọi lại; ví dụ | Ít nhất 1 FR |
| ERR | Mã; điều kiện; thông báo; phản ứng; hành động; đánh dấu "hiển thị cho người dùng cuối" | |
| Sơ đồ | Loại (quy trình, tuần tự, trạng thái, use case); mô tả dạng văn bản; mục chứa | |

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 2 dùng chung SCR-06, SCR-07 (trình soạn SRS theo mục), SCR-10, SCR-11 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-31 | Đánh giá BRD và hỏi đáp | Ba danh sách: thiếu thông tin, mâu thuẫn, câu hỏi; ô trả lời; nút "ghi thành điểm mở"; nút "tạo CR trên BRD" | FR-S2-01, FR-S2-02 | Sửa: Người soạn |
| SCR-32 | Phạm vi và danh sách chức năng | Bảng phạm vi theo pha; bảng chức năng; sửa, thêm, bỏ; nút duyệt | FR-S2-03, FR-S2-16 | Sửa: Người soạn |
| SCR-33 | Bảng FR, BR, NFR | Ba bảng có lọc theo chức năng, pha, ưu tiên; đánh dấu dòng thiếu BRQ nguồn, thiếu chỉ tiêu | FR-S2-04, FR-S2-05, FR-S2-07 | Mọi quyền |
| SCR-34 | Màn hình và wireframe | Danh sách SCR; wireframe; bảng trường; phân quyền; trạng thái; thông báo | FR-S2-08 | Mọi quyền |
| SCR-35 | Bảng API và mã lỗi | Danh sách API, EVT; bảng đầu vào, đầu ra; bảng ERR; nút xuất XLSX | FR-S2-09, FR-S2-10 | Mọi quyền |
| SCR-36 | Sơ đồ | Danh sách sơ đồ theo loại; hình vẽ; mô tả nguồn; lỗi cú pháp nếu có | FR-S2-11 | Mọi quyền |
| SCR-37 | Từ mơ hồ và ví dụ số | Danh sách từ mơ hồ kèm vị trí và gợi ý; bảng ví dụ số với kết quả khai báo, kết quả tính lại, khớp hay không | FR-S2-06, FR-S2-13 | Mọi quyền |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-31 Đánh giá BRD và hỏi đáp:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Câu trả lời | Văn bản nhiều dòng | M khi chọn "Đã trả lời" | (trống) | 1 đến 5.000 ký tự |
| 2 | Cách xử lý | Chọn một | M | (trống) | Đã trả lời; Ghi thành điểm mở; Tạo CR trên BRD |
| 3 | Khuyến nghị cho điểm mở | Văn bản | O | (trống) | Tối đa 500 ký tự; dùng khi chọn "Ghi thành điểm mở" |

SCR-32 Phạm vi và danh sách chức năng:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tên chức năng | Văn bản | M | (trống) | 1 đến 150 ký tự; không trùng trong danh sách |
| 2 | Pha | Danh sách chọn | M | Pha đầu tiên của bảng phạm vi | Chỉ chọn pha có trong bảng phạm vi |
| 3 | Ghi chú | Văn bản | O | (trống) | Tối đa 500 ký tự |

## 8. Tích hợp

Giai đoạn 2 không có giao diện tích hợp riêng. Tác tử phân tích đi qua API-01. Tệp đặc tả API XLSX và ma trận truy vết là bản xuất theo FR-PUB-02.

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S2-01 | Chạy soạn mục chi tiết khi danh sách chức năng chưa duyệt | Cần duyệt danh sách chức năng trước | Không chạy tác tử | Duyệt trên SCR-32 | SCR-06 |
| ERR-S2-02 | Ví dụ số thiếu một trong 4 phần của BR-S2-21 | Ví dụ số chưa đủ thông tin để tính lại, kèm mã BR | Đánh dấu ví dụ là "không tính lại được"; CHK-S2-05 không đạt khi nộp | Bổ sung phần còn thiếu | SCR-37 |
| ERR-S2-03 | Tác tử sửa mục ngoài tập được phép khi viết lại một mục | Một số thay đổi ngoài phạm vi đã bị loại, kèm danh sách mục | Loại phần sửa ngoài tập; giữ phần hợp lệ để người dùng xem | Nếu cần sửa mục đó, yêu cầu viết lại riêng | SCR-07 |
| ERR-S2-04 | Mô tả sơ đồ sai cú pháp | Không vẽ được sơ đồ, kèm vị trí lỗi | Hiển thị mô tả nguồn thay cho hình | Sửa mô tả sơ đồ | SCR-36, SCR-07 |

## 10. Cổng 2

Vai trò ký mặc định: Trưởng nhóm BA, Đơn vị nghiệp vụ. Tầng mà cổng 2 chịu trách nhiệm cho CHK-COR-04: FR (nối lên BRQ); BR, UC, SCR, API, EVT (nối lên FR). CHK-COR-09 là loại Chặn ở cổng này, theo BR-S2-23.

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S2-01 | Chặn | Mọi BRQ ưu tiên Bắt buộc thuộc phạm vi của SRS | Mỗi BRQ có ít nhất một FR ghi nó làm nguồn, hoặc được ghi "Không áp dụng" kèm lý do trong SRS (BR-S2-01) | Mã BRQ |
| CHK-S2-02 | Chặn | Bảng FR | Mỗi FR có ít nhất một BRQ nguồn tồn tại, có pha thuộc bảng phạm vi, có ưu tiên thuộc 3 giá trị | Mã FR, cột còn thiếu |
| CHK-S2-03 | Chặn | Mọi SCR, API, EVT | Mỗi mã ghi ít nhất một FR tồn tại (BR-S2-04) | Mã SCR, API hoặc EVT |
| CHK-S2-04 | Chặn | Bảng NFR | Mỗi NFR có chỉ tiêu gồm số và đơn vị, hoặc có ghi chú trỏ tới một điểm mở tồn tại (BR-S2-03) | Mã NFR |
| CHK-S2-05 | Chặn | Mọi ví dụ số | Mỗi ví dụ đủ 4 phần và kết quả tính lại bằng kết quả khai báo (BR-S2-02, BR-S2-21) | Mã BR, kết quả khai báo, kết quả tính lại |
| CHK-S2-06 | Chặn | Bảng BR | Mỗi BR có phạm vi, KHI, THÌ không trống | Mã BR, phần còn thiếu |
| CHK-S2-07 | Chặn | Mọi mã ERR được SCR hoặc API tham chiếu | Mỗi mã có trong bảng ERR | Mã ERR, vị trí tham chiếu |
| CHK-S2-08 | Chặn | Mọi trường của mọi SCR | Mỗi trường có kiểu và quy tắc kiểm tra không trống | Mã SCR, tên trường |
| CHK-S2-09 | Gắn cờ | Từng FR | Tác tử review đánh giá FR có đúng một ý và kiểm chứng được | Mã FR, lý do |
| CHK-S2-10 | Gắn cờ | Từng BR | Tác tử review đánh giá các trường hợp biên của điều kiện đã được mô tả | Mã BR, trường hợp biên còn thiếu |
| CHK-S2-11 | Thống kê | SRS | (không có điều kiện đạt) | Số FR, BR, NFR, SCR, API; số điểm mở |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Từ BRD đã ký của dự án mẫu, hệ thống tạo SRS có đủ: bảng phạm vi, danh sách chức năng, FR, BR, NFR, SCR, API, ERR, sơ đồ | FR-S2-03 đến 11 |
| 2 | Tỷ lệ phủ từ BO qua BRQ tới FR của dự án mẫu là 100,0 % theo BR-COR-21 | CHK-S2-01, FR-TRC-02 |
| 3 | SRS có cài sẵn 1 BRQ Bắt buộc không có FR, 1 NFR không có chỉ tiêu, 1 ví dụ số sai và 1 từ mơ hồ bị cổng 2 chặn với đúng 4 vi phạm thuộc CHK-S2-01, CHK-S2-04, CHK-S2-05, CHK-COR-09 | Cổng 2 |
| 4 | Yêu cầu viết lại một FR không làm đổi nội dung của các mục không tham chiếu tới FR đó: khác biệt trước và sau chỉ nằm trong tập mục của BR-S2-22 | FR-S2-12 |
| 5 | SRS xuất được ra DOCX và HTML ở hai ngôn ngữ; tệp đặc tả API xuất được ra XLSX | FR-S2-09, FR-PUB-01, FR-PUB-02 |
| 6 | Ví dụ của BR-S2-21 được tính lại là 95,1 và báo khớp; đổi kết quả khai báo thành 95,2 thì báo không khớp | FR-S2-06 |
| 7 | Dừng tác tử sau khi đã soạn 3 mục rồi chạy lại: 3 mục cũ không bị soạn lại, tác tử soạn tiếp từ mục thứ 4 | FR-S2-15 |

Bộ SRS này của chính SDLC Studio là sản phẩm đầu tiên của giai đoạn 2 trên dự án mẫu.

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S2-11 | BRQ-S2-01 | FR-S2-01 |
| BRQ-S2-12 | BRQ-S2-01 | FR-S2-02 |
| BRQ-S2-13 | BRQ-S2-01 | FR-S2-03, FR-S2-15, FR-S2-16 |
| BRQ-S2-14 | BRQ-S2-01 | FR-S2-04 |
| BRQ-S2-15 | BRQ-S2-01 | FR-S2-05 |
| BRQ-S2-16 | BRQ-S2-02 | FR-S2-06 |
| BRQ-S2-17 | BRQ-S2-01 | FR-S2-07 |
| BRQ-S2-18 | BRQ-S2-01 | FR-S2-08 |
| BRQ-S2-19 | BRQ-S2-01 | FR-S2-09 |
| BRQ-S2-20 | BRQ-S2-01 | FR-S2-10 |
| BRQ-S2-21 | BRQ-S2-01 | FR-S2-11 |
| BRQ-S2-22 | BRQ-S2-01 | FR-S2-12 |
| BRQ-S2-23 | BRQ-S2-02 | FR-S2-13 |
| BRQ-S2-24 | BRQ-S2-01 | FR-S2-14 |

14 trên 14 yêu cầu chi tiết của BRD-02 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 29, 30, 48, 49.
