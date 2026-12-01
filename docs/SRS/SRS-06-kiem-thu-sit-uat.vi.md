---
sdlc: 1
id: SRS-06
type: SRS
stage: 2
title: "SRS-06. Giai đoạn 6: test case, SIT và UAT"
language: vi
version: "0.5"
---
# SRS-06. Giai đoạn 6: test case, SIT và UAT

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-06 |
| Phiên bản | 0.5 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026; bản 0.3 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.2; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.2 |
| BRD nguồn | [BRD-06](../BRD/BRD-06-kiem-thu-sit-uat.vi.md) bản 0.2: BRQ-S6-11 đến BRQ-S6-27, BR-S6-01 đến 07, CHK-S6-01 đến 11 |
| Chức năng | 16 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-06 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 28/11/2026 | Mục 1.2 | Bỏ ghi chú chờ xác nhận về việc phần thiết kế test mở sau cổng 2 | Chủ sản phẩm chốt ngày 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Mục 7.2, mục 13 | Thêm bảng trường của SCR-60 (2 trường); đóng Open item 48 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S6-06, FR-S6-08, FR-S6-10 đến 12 | FR dẫn tới BR-S6-01, BR-S6-02, BR-S6-06, BR-S6-07, BR-S6-24, BR-S6-25 | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S6-21 đến 25; sau bảng BR | Thêm nhãn Phạm vi, KHI, THÌ; thêm khối ví dụ số cho BR-S6-21 | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.5 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S6-01 đến FR-S6-17 ứng lần lượt với BRQ-S6-11 đến BRQ-S6-27.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp chứng minh phần mềm đáp ứng yêu cầu qua hai vòng: SIT do nhóm kiểm thử thực hiện và UAT do nghiệp vụ thực hiện, có sổ lỗi và biên bản nghiệm thu.

### 1.2. Phạm vi

Trong phạm vi: kế hoạch kiểm thử, test case, dữ liệu kiểm thử, ma trận độ phủ, kịch bản tự động, đợt chạy SIT, kết quả test thủ công, sổ lỗi, kịch bản và phiên UAT, biên bản nghiệm thu, cổng 6. Màn hình SCR-57 đến SCR-64. Tích hợp API-10; dùng lại API-07.

Ngoài phạm vi: unit test (giai đoạn 5); kiểm thử hiệu năng và bảo mật (giai đoạn 7); tích hợp công cụ quản lý lỗi bên ngoài ở Pha 3 (chờ xác nhận, Open item 40).

Giai đoạn 6 có hai phần (BR-COR-25; chủ sản phẩm đã chốt ngày 28/11/2026):

| Phần | Nội dung | Mở khi | Pha |
|---|---|---|---|
| Thiết kế test | Sinh và duyệt test case, dữ liệu kiểm thử, ma trận độ phủ | Cổng 2 Đã ký | 2 |
| SIT và UAT | Kịch bản tự động, đợt chạy SIT, sổ lỗi, UAT, biên bản nghiệm thu | Cổng 5 Đã ký | 3 |

Cổng 6 là một cổng với hai chữ ký (chờ xác nhận, Open item 41).

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Trưởng nhóm kiểm thử | Người soạn, Người ký | Duyệt kế hoạch và test case, ký kết quả SIT |
| Chuyên viên kiểm thử | Người soạn | Điều khiển tác tử, chạy test thủ công, ghi lỗi |
| Đơn vị nghiệp vụ | Người soạn (ghi kết quả UAT), Người ký | Thực hiện UAT, ký biên bản nghiệm thu |
| Lập trình viên | Người soạn | Sửa lỗi qua giai đoạn 5 |
| Tác tử thiết kế test | (tác tử) | Sinh test case và dữ liệu kiểm thử từ SRS, trong phiên riêng với tác tử code |
| Tác tử tự động hóa | (tác tử) | Viết kịch bản tự động cho giao diện và API |
| Tác tử review | (tác tử) | Rà soát độ phủ trong phiên riêng |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | SRS ở Đã ký: FR, BR, SCR, API, ERR, ví dụ số | `docs/SRS` |
| Đầu vào | DDD ở Đã ký: đặc tả API chi tiết (cho phần SIT) | `docs/DDD` |
| Đầu vào | Bản build đã qua cổng 5 | Mã commit của nhánh chính |
| Đầu ra | Kế hoạch kiểm thử; bộ test case, sinh mã TC | `docs/TEST` |
| Đầu ra | Kịch bản tự động | Thư mục test của repo |
| Đầu ra | Báo cáo SIT; sổ lỗi, sinh mã DEF; bằng chứng | `docs/TEST` |
| Đầu ra | Kịch bản UAT; biên bản nghiệm thu | `docs/TEST` |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[SRS Đã ký] --> B[Tác tử sinh test case và dữ liệu: SCR-58]
    B --> C[Trưởng nhóm kiểm thử duyệt bộ test case; xem ma trận độ phủ: SCR-59]
    C --> D[Tác tử viết kịch bản tự động]
    E[Bản build qua cổng 5] --> F[Chạy đợt SIT: SCR-60, SCR-61]
    D --> F
    F --> G{Có TC không đạt?}
    G -- Có --> H[Ghi DEF: SCR-62; sửa qua giai đoạn 5] --> F
    G -- Không còn DEF Nghiêm trọng, Cao --> I[Phiên UAT: SCR-63]
    I --> J{Có bước Không đạt?}
    J -- Có --> H
    J -- Không --> K[Biên bản nghiệm thu: SCR-64]
    K --> L[Nộp vào cổng 6]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Chuyên viên kiểm thử | Bấm sinh test case | SCR-06 | Chạy tác tử thiết kế test với SRS; cấp mã TC; sinh dữ liệu giả | 2 | Cổng 2 chưa Đã ký: ERR-GAT-01 |
| 2 | Trưởng nhóm kiểm thử | Rà soát, sửa, duyệt bộ test case | SCR-58, SCR-59 | Ghi trạng thái duyệt; tính ma trận độ phủ | 3 | FR-S6-19 |
| 3 | Chuyên viên kiểm thử | Bấm viết kịch bản tự động | SCR-06 | Chạy tác tử tự động hóa cho TC có cách chạy "tự động" | 4 | Cổng 5 chưa Đã ký: ERR-GAT-01 |
| 4 | Chuyên viên kiểm thử | Khai báo bản build và môi trường; bấm chạy đợt SIT | SCR-60 | Chạy kịch bản qua API-07, API-10; lưu kết quả và bằng chứng theo TC | 5 | ERR-S6-01, ERR-S6-07 |
| 5 | Chuyên viên kiểm thử | Chạy TC thủ công, nhập kết quả từng bước, đính kèm bằng chứng | SCR-61 | Lưu kết quả gắn với bản build | 6 | FR-S6-09 |
| 6 | Chuyên viên kiểm thử | Với mỗi TC không đạt: tạo DEF hoặc gắn vào DEF đang mở | SCR-62 | Cấp mã DEF; điền sẵn TC, mã yêu cầu, bản build, bằng chứng | 7 | FR-S6-10 |
| 7 | Lập trình viên | Sửa lỗi qua giai đoạn 5; chuyển DEF sang Chờ kiểm thử lại | SCR-62 | Chạy lại TC phát hiện lỗi và các TC cùng mã yêu cầu | 4 hoặc 8 | FR-S6-12 |
| 8 | Đơn vị nghiệp vụ | Bắt đầu phiên UAT; ghi kết quả từng bước | SCR-63 | Kiểm tra BR-S6-03; bước Không đạt tạo DEF | 7 hoặc 9 | ERR-S6-02 |
| 9 | Chuyên viên kiểm thử | Bấm lập biên bản nghiệm thu | SCR-64 | Tập hợp phạm vi, bản build, kết quả theo UC, DEF còn mở | 10 | FR-S6-15 |
| 10 | Trưởng nhóm kiểm thử | Nộp vào cổng 6 | SCR-06 | Theo SRS-00 mục 2.1 | Kết thúc | |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-16.1 | Sinh và duyệt test case | Chuyên viên kiểm thử, Trưởng nhóm kiểm thử | Must Have | FR-S6-01 đến 06, FR-S6-18, FR-S6-19 |
| UC-16.2 | Viết kịch bản tự động | Chuyên viên kiểm thử, tác tử tự động hóa | Must Have | FR-S6-07 |
| UC-16.3 | Chạy đợt SIT và nhập kết quả thủ công | Chuyên viên kiểm thử | Must Have | FR-S6-08, FR-S6-09, FR-S6-17, FR-S6-21 |
| UC-16.4 | Quản lý lỗi | Chuyên viên kiểm thử, Lập trình viên | Must Have | FR-S6-10 đến 12, FR-S6-16 |
| UC-16.5 | Thực hiện UAT | Đơn vị nghiệp vụ | Must Have | FR-S6-13, FR-S6-14, FR-S6-20 |
| UC-16.6 | Lập biên bản nghiệm thu | Chuyên viên kiểm thử, Đơn vị nghiệp vụ | Must Have | FR-S6-15 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-16.3 |
| Name | Chạy đợt SIT và nhập kết quả thủ công |
| Description | Là chuyên viên kiểm thử, tôi muốn chạy toàn bộ test case trên một bản build xác định và lưu bằng chứng cho từng test case |
| Actor(s) | Chuyên viên kiểm thử |
| Priority | Must Have |
| Trigger | Người dùng bấm "Chạy đợt SIT" trên SCR-60 |
| Pre-Condition(s) | Cổng 5 ở Đã ký; bộ test case đã duyệt; đã khai báo bản build và địa chỉ môi trường SIT |
| Post-Condition(s) | Mỗi TC được chạy có một kết quả gắn với mã bản build, kèm bằng chứng; TC không đạt có DEF |
| Basic Flow | 1. Người dùng chọn bản build và môi trường. 2. Hệ thống chạy lần lượt kịch bản tự động: TC giao diện qua API-07, TC API qua API-10. 3. Hệ thống lưu kết quả từng TC cùng ảnh chụp hoặc nội dung yêu cầu và phản hồi. 4. Người dùng mở từng TC thủ công trên SCR-61, làm theo các bước, chọn Đạt hoặc Không đạt cho từng bước và đính kèm bằng chứng. 5. Hệ thống tính kết quả TC: Đạt khi mọi bước Đạt. 6. Hệ thống hiển thị tổng hợp theo TC và theo FR |
| Alternative Flow | 2a. Người dùng chỉ chạy lại các TC không đạt hoặc các TC của một mã yêu cầu. 3a. Một TC có kết quả khác lần chạy trước trên cùng bản build: hệ thống đánh dấu TC "không ổn định" (BR-S6-23) |
| Exception Flow | 1a. Chưa khai báo bản build hoặc môi trường: ERR-S6-01. 2b. Môi trường SIT không truy cập được: ERR-S6-07; đợt chạy dừng, các kết quả đã có được giữ. 4a. Bước Không đạt không có nhận xét: ERR-S6-06 |
| Business Rules | BR-S6-04, BR-S6-23 |
| Non-Functional Requirement | NFR-02, NFR-13 |

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-16.5 |
| Name | Thực hiện UAT |
| Description | Là đơn vị nghiệp vụ, tôi muốn làm theo kịch bản UAT viết bằng ngôn ngữ nghiệp vụ và ghi kết quả từng bước, để có căn cứ ký biên bản nghiệm thu |
| Actor(s) | Đơn vị nghiệp vụ |
| Priority | Must Have |
| Trigger | Người dùng bấm "Bắt đầu phiên UAT" trên SCR-63 |
| Pre-Condition(s) | Không còn DEF mức Nghiêm trọng hoặc Cao ở trạng thái khác Đã đóng và Không phải lỗi (BR-S6-03); kịch bản UAT đã có cho mọi UC của đợt |
| Post-Condition(s) | Mỗi bước của mỗi kịch bản có kết quả Đạt hoặc Không đạt gắn với bản build; bước Không đạt có DEF |
| Basic Flow | 1. Hệ thống hiển thị danh sách kịch bản theo UC. 2. Người dùng mở một kịch bản; hệ thống hiển thị từng bước kèm kết quả mong đợi và mã FR. 3. Người dùng thực hiện bước trên phần mềm, chọn Đạt hoặc Không đạt, nhập nhận xét. 4. Hệ thống lưu kết quả. 5. Sau bước cuối, hệ thống tính kết quả của UC: Đạt khi mọi bước Đạt |
| Alternative Flow | 3a. Bước Không đạt: hệ thống tạo DEF đã điền sẵn UC, bước, mã FR, bản build, nhận xét; người dùng chọn mức nghiêm trọng |
| Exception Flow | 1a. Còn DEF Nghiêm trọng hoặc Cao chưa đóng: ERR-S6-02. 3b. Bước Không đạt không có nhận xét: ERR-S6-06. 3c. Bản build đổi giữa phiên: kết quả đã ghi trên bản build cũ không được tính (BR-S6-04); hệ thống báo số bước phải làm lại |
| Business Rules | BR-S6-02, BR-S6-03, BR-S6-04 |
| Non-Functional Requirement | NFR-15 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S6-01 | Mỗi TC có: mã, mã yêu cầu nguồn (FR, BR, SCR hoặc API), điều kiện trước, dữ liệu, các bước, kết quả mong đợi, loại (thuận, biên, lỗi), cách chạy (tự động, thủ công), mức ưu tiên | BRQ-S6-11 | Bắt buộc | 2 |
| FR-S6-02 | Hệ thống sinh cho mỗi BR ít nhất số TC theo BR-S6-21: một TC thuận, hai TC cho mỗi ngưỡng của điều kiện, một TC cho mỗi ngoại lệ | BRQ-S6-12 | Bắt buộc | 2 |
| FR-S6-03 | Hệ thống tạo một TC cho mỗi ví dụ số của BR trong SRS, dùng đúng giá trị biến và kết quả của ví dụ | BRQ-S6-13 | Bắt buộc | 2 |
| FR-S6-04 | Hệ thống sinh cho mỗi API các TC theo bảng đầu vào và bảng mã lỗi; cho mỗi SCR các TC theo quy tắc kiểm tra của từng trường, từng mức phân quyền và từng trạng thái | BRQ-S6-14 | Bắt buộc | 2 |
| FR-S6-05 | Hệ thống sinh dữ liệu kiểm thử là dữ liệu giả; dữ liệu được đánh dấu "dữ liệu mẫu" và không lấy từ nguồn dữ liệu thật (NFR-02) | BRQ-S6-15 | Bắt buộc | 2 |
| FR-S6-06 | Hệ thống hiển thị ma trận độ phủ: mỗi FR, BR, SCR, API có bao nhiêu TC và kết quả lần chạy gần nhất trên bản build đang chọn (BR-S6-01) | BRQ-S6-16 | Bắt buộc | 2 |
| FR-S6-07 | Tác tử viết kịch bản tự động điều khiển trình duyệt cho TC giao diện (API-07) và kịch bản gọi API cho TC API (API-10); mỗi kịch bản ghi mã TC | BRQ-S6-17 | Bắt buộc | 3 |
| FR-S6-08 | Hệ thống chạy một đợt SIT trên một bản build xác định và lưu kết quả từng TC kèm bằng chứng: ảnh chụp với TC giao diện, nội dung yêu cầu và phản hồi với TC API (BR-S6-24) | BRQ-S6-18 | Bắt buộc | 3 |
| FR-S6-09 | Người dùng nhập kết quả test thủ công trên web theo từng bước và đính kèm bằng chứng | BRQ-S6-19 | Bắt buộc | 3 |
| FR-S6-10 | Mỗi DEF có: mã, TC phát hiện, mã yêu cầu, bản build, mức nghiêm trọng, bước tái hiện, bằng chứng, trạng thái (định nghĩa mức: chờ xác nhận, Open item 39) (BR-S6-02, BR-S6-25) | BRQ-S6-20 | Bắt buộc | 3 |
| FR-S6-11 | Hệ thống quản lý trạng thái DEF theo mục 6.2: Mới, Đang sửa, Chờ kiểm thử lại, Đã đóng, Không phải lỗi, Hoãn. Chuyển sang Hoãn hoặc Không phải lỗi bắt buộc có lý do và người quyết định (BR-S6-06) | BRQ-S6-21 | Bắt buộc | 3 |
| FR-S6-12 | Khi một DEF chuyển sang Chờ kiểm thử lại, hệ thống chạy lại TC phát hiện lỗi và mọi TC cùng mã yêu cầu trên bản build chứa bản sửa (BR-S6-07) | BRQ-S6-22 | Bắt buộc | 3 |
| FR-S6-13 | Hệ thống lập một kịch bản UAT cho mỗi UC của đợt, viết bằng ngôn ngữ nghiệp vụ; mỗi bước ghi kết quả mong đợi và mã FR | BRQ-S6-23 | Bắt buộc | 3 |
| FR-S6-14 | Người dùng nghiệp vụ ghi kết quả từng bước UAT trên web: Đạt hoặc Không đạt, kèm nhận xét. Bước Không đạt tạo một DEF | BRQ-S6-24 | Bắt buộc | 3 |
| FR-S6-15 | Hệ thống lập biên bản nghiệm thu gồm 5 mục: phạm vi, bản build, kết quả theo UC, danh sách DEF còn mở và quyết định với từng DEF, kết luận; và xuất ra DOCX | BRQ-S6-25 | Bắt buộc | 3 |
| FR-S6-16 | Hệ thống báo số lỗi lọt từ SIT sang UAT theo BR-S6-22 | BRQ-S6-26 | Nên có | 3 |
| FR-S6-17 | Hệ thống phát hiện TC cho kết quả khác nhau giữa các lần chạy trên cùng một bản build và đánh dấu "không ổn định" theo BR-S6-23 | BRQ-S6-27 | Nên có | 3 |
| FR-S6-18 | Hệ thống soạn kế hoạch kiểm thử gồm phạm vi, môi trường, tiêu chí vào và tiêu chí ra của SIT và UAT | BRQ-S6-11 | Bắt buộc | 2 |
| FR-S6-19 | Trưởng nhóm kiểm thử duyệt bộ test case. Sau khi duyệt, mọi lần sửa kết quả mong đợi của một TC được ghi lại và gắn cờ kèm so sánh với BR nguồn (BR-S6-05) | BRQ-S6-11 | Bắt buộc | 2 |
| FR-S6-20 | Hệ thống chỉ cho bắt đầu phiên UAT khi điều kiện của BR-S6-03 thỏa | BRQ-S6-23 | Bắt buộc | 3 |
| FR-S6-21 | Mỗi kết quả TC và mỗi kết quả bước UAT gắn với một mã bản build; khi tính cho cổng 6, hệ thống chỉ dùng kết quả trên bản build nộp vào cổng (BR-S6-04) | BRQ-S6-18 | Bắt buộc | 3 |

## 5. Quy tắc nghiệp vụ

BR-S6-01 đến BR-S6-07 giữ nguyên mã và nội dung ở mục 6 của BRD-06. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S6-21 | Số TC tối thiểu của một BR | Phạm vi: mọi BR của đợt. KHI kiểm độ phủ TC của một BR THÌ số TC tối thiểu = 1 + 2 × G + N, với G là số ngưỡng trong điều kiện KHI của BR, N là số NGOẠI LỆ. Với mỗi ngưỡng có hai TC biên: một TC tại đúng giá trị ngưỡng và một TC tại giá trị kề ngưỡng ở phía làm đổi kết quả | Ví dụ với BR-S1-21 (một ngưỡng N = 90, không có ngoại lệ): 1 + 2 × 1 + 0 = 3 TC, gồm một TC thuận, một TC tuổi 90 ngày (không gắn cờ), một TC tuổi 91 ngày (gắn cờ) |
| BR-S6-22 | Lỗi lọt từ SIT sang UAT | Phạm vi: DEF của giai đoạn 6. KHI một DEF được tạo từ bước UAT và mã yêu cầu của DEF có ít nhất một TC đã chạy Đạt trong SIT trên cùng bản build THÌ DEF được tính là lỗi lọt | Số lỗi lọt là số DEF thỏa điều kiện; đưa vào CHK-S6-11 |
| BR-S6-23 | TC không ổn định | Phạm vi: TC tự động của giai đoạn 6. KHI một TC có hai lần chạy trên cùng một bản build cho hai kết quả khác nhau THÌ TC được đánh dấu "không ổn định" và không được tính là Đạt. KHI TC đó có 3 lần chạy liên tiếp Đạt trên cùng bản build THÌ bỏ đánh dấu | Áp dụng cho TC tự động |
| BR-S6-24 | Tỷ lệ đạt | Phạm vi: một bản build trong SIT hoặc UAT. KHI tính tỷ lệ đạt THÌ tỷ lệ đạt = số TC có kết quả Đạt ÷ số TC đã chạy × 100 trên bản build đang xét, cắt bỏ tới 1 chữ số thập phân | Ví dụ: 188 TC Đạt trên 200 TC đã chạy: 94,0 % |
| BR-S6-25 | Mức nghiêm trọng mặc định của DEF | Phạm vi: DEF mới tạo của giai đoạn 6. KHI tạo DEF THÌ mức nghiêm trọng mặc định theo các mức sau. Nghiêm trọng: một FR ưu tiên Bắt buộc không dùng được và không có cách làm khác, hoặc dữ liệu bị mất hay bị sai. Cao: một FR ưu tiên Bắt buộc cho kết quả sai so với BR nhưng có cách làm khác. Trung bình: một FR ưu tiên Nên có hoặc Tùy chọn cho kết quả sai. Thấp: lỗi trình bày hoặc câu chữ, không đổi kết quả nghiệp vụ | Gói miền được định nghĩa lại (Open item 39) |

Ví dụ số máy kiểm tính lại được cho BR-S6-21 (BR-S2-21):

```sdlc-example
br: BR-S6-21
expression: 1 + 2 × G + N
variables: {G: 1, N: 0}
rounding: none
decimals: 0
result: "3"
```

## 6. Dữ liệu

### 6.1. Đối tượng và thuộc tính

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Kế hoạch kiểm thử | Phạm vi (đợt, FR); môi trường; tiêu chí vào; tiêu chí ra; trạng thái duyệt | |
| TC | Mã; mã yêu cầu nguồn; điều kiện trước; dữ liệu; các bước; kết quả mong đợi; loại; cách chạy; mức ưu tiên; trạng thái duyệt; đánh dấu không ổn định; lịch sử sửa kết quả mong đợi | Ít nhất 1 mã yêu cầu nguồn; ưu tiên thuộc Bắt buộc, Nên có, Tùy chọn |
| Dữ liệu kiểm thử | Tên bộ; nội dung; đánh dấu "dữ liệu mẫu" | |
| Kịch bản tự động | Mã TC; loại (giao diện, API); tệp kịch bản | Ghi đúng 1 mã TC |
| Đợt chạy SIT | Số thứ tự; bản build; môi trường; người chạy; bắt đầu; kết thúc | |
| Kết quả TC | Đợt chạy; mã TC; bản build; kết quả (Đạt, Không đạt, Chưa chạy); kết quả từng bước; bằng chứng; DEF liên quan | |
| DEF | Mã; TC phát hiện hoặc bước UAT; mã yêu cầu hoặc phân loại "ngoài yêu cầu" kèm mã CR; bản build; mức nghiêm trọng; bước tái hiện; bằng chứng; trạng thái; nguồn (SIT, UAT, hiệu năng, bảo mật); lý do và người quyết định (với Hoãn, Không phải lỗi); bản build chứa bản sửa | Theo BR-S6-02 |
| Kịch bản UAT | Mã UC; các bước (mô tả, kết quả mong đợi, mã FR) | Mỗi bước ghi ít nhất 1 FR |
| Kết quả UAT | Kịch bản; bước; bản build; kết quả; nhận xét; người ghi; thời điểm | |
| Biên bản nghiệm thu | Phạm vi; bản build; kết quả theo UC; DEF còn mở và quyết định; kết luận | Đủ 5 mục |

### 6.2. Trạng thái DEF

```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> DangSua: Lập trình viên nhận sửa
    Moi --> KhongPhaiLoi: Có lý do và người quyết định
    Moi --> Hoan: Người ký cổng 6 quyết định, có lý do
    DangSua --> ChoKiemThuLai: Bản sửa đã vào một bản build
    DangSua --> Hoan: Người ký cổng 6 quyết định, có lý do
    ChoKiemThuLai --> DaDong: TC phát hiện lỗi chạy Đạt trên bản build chứa bản sửa
    ChoKiemThuLai --> DangSua: TC phát hiện lỗi vẫn Không đạt
    Hoan --> DangSua: Mở lại
```

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 6 dùng chung SCR-06, SCR-07, SCR-10, SCR-11 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-57 | Kế hoạch kiểm thử | Phạm vi, môi trường, tiêu chí vào và ra; trạng thái duyệt | FR-S6-18 | Sửa: Người soạn |
| SCR-58 | Bảng test case | Bảng TC với mã yêu cầu, loại, cách chạy, ưu tiên; chi tiết bước và kết quả mong đợi; lịch sử sửa kết quả mong đợi; nút duyệt | FR-S6-01 đến 05, FR-S6-19 | Sửa: Người soạn; duyệt: Trưởng nhóm kiểm thử |
| SCR-59 | Ma trận độ phủ | Mỗi FR, BR, SCR, API: số TC, kết quả lần chạy gần nhất; đánh dấu mã chưa có TC | FR-S6-06 | Mọi quyền |
| SCR-60 | Đợt chạy SIT | Chọn bản build và môi trường; tiến độ; kết quả theo TC và theo FR; bằng chứng; TC không ổn định; tỷ lệ đạt | FR-S6-08, FR-S6-17, FR-S6-21 | Chạy: Người soạn |
| SCR-61 | Nhập kết quả thủ công | Các bước của TC; chọn Đạt, Không đạt từng bước; đính kèm bằng chứng | FR-S6-09 | Người soạn |
| SCR-62 | Sổ lỗi và chi tiết DEF | Bảng DEF lọc theo trạng thái, mức, mã yêu cầu; biểu mẫu ở mục 7.2; lịch sử trạng thái; số lỗi lọt | FR-S6-10 đến 12, FR-S6-16 | Sửa: Người soạn; quyết định Hoãn: Người ký |
| SCR-63 | Phiên UAT | Danh sách kịch bản theo UC; từng bước với kết quả mong đợi, mã FR; chọn Đạt, Không đạt; nhận xét | FR-S6-13, FR-S6-14, FR-S6-20 | Ghi kết quả: người giữ vai trò Đơn vị nghiệp vụ |
| SCR-64 | Biên bản nghiệm thu | 5 mục của biên bản; quyết định với từng DEF còn mở; xuất DOCX | FR-S6-15 | Mọi quyền |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-60 Đợt chạy SIT:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Bản build | Danh sách chọn | M | Bản build mới nhất đã khai báo | Chưa chọn khi bấm chạy: ERR-S6-01 (FR-S6-08) |
| 2 | Môi trường | Danh sách chọn | M | Môi trường SIT đã khai báo | Chưa chọn khi bấm chạy: ERR-S6-01; không truy cập được: ERR-S6-07 |

SCR-62 Chi tiết DEF:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tiêu đề | Văn bản | M | (trống) | 5 đến 150 ký tự |
| 2 | TC phát hiện hoặc bước UAT | Chọn một | M | TC hoặc bước đang mở | Phải tồn tại |
| 3 | Mã yêu cầu | Chọn nhiều | M, trừ khi chọn "ngoài yêu cầu" | Mã yêu cầu nguồn của TC | Thiếu: ERR-S6-05 |
| 4 | Ngoài yêu cầu | Hộp chọn | O | Không chọn | Khi chọn, bắt buộc có mã CR đề xuất bổ sung yêu cầu (BR-S6-02) |
| 5 | Bản build | Văn bản | M | Bản build của đợt chạy | Mã commit hoặc số bản build tồn tại |
| 6 | Mức nghiêm trọng | Chọn một | M | (trống) | Nghiêm trọng, Cao, Trung bình, Thấp |
| 7 | Bước tái hiện | Văn bản nhiều dòng | M | Các bước của TC | 10 đến 5.000 ký tự |
| 8 | Bằng chứng | Tệp đính kèm | O | Bằng chứng của kết quả TC | Mỗi tệp tối đa 20 MB |
| 9 | Lý do | Văn bản nhiều dòng | M khi chuyển sang Hoãn hoặc Không phải lỗi | (trống) | 10 đến 2.000 ký tự: ERR-S6-03 |
| 10 | Người quyết định | Chọn một người dùng | M khi chuyển sang Hoãn hoặc Không phải lỗi | (trống) | Với Hoãn: người giữ vai trò ký của cổng 6 (BR-S6-06) |

SCR-61 và SCR-63, kết quả một bước:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Kết quả | Chọn một | M | (trống) | Đạt; Không đạt |
| 2 | Nhận xét | Văn bản nhiều dòng | M khi Không đạt | (trống) | 5 đến 2.000 ký tự: ERR-S6-06 |
| 3 | Bằng chứng | Tệp đính kèm | O | (trống) | Mỗi tệp tối đa 20 MB |

## 8. Tích hợp

### 8.1. API-10 Hệ thống được kiểm thử

| Mục | Nội dung |
|---|---|
| Mục đích | Gửi yêu cầu của TC API tới hệ thống được kiểm thử ở môi trường SIT và nhận phản hồi |
| FR liên quan | FR-S6-07, FR-S6-08 |
| Đầu vào | Địa chỉ môi trường SIT; phương thức; đường dẫn; tiêu đề; thân yêu cầu lấy từ dữ liệu của TC |
| Đầu ra | Mã phản hồi; thân phản hồi; thời gian phản hồi |
| Thời gian chờ | 30 giây cho mỗi yêu cầu; quá thời gian thì TC Không đạt |
| Gọi lại | Không gọi lại; kết quả ghi đúng như lần gọi |
| Ràng buộc | Thông tin xác thực của môi trường lưu ngoài repo và không ghi vào bằng chứng (NFR-13). Chỉ gọi tới địa chỉ môi trường do dự án khai báo |
| Mã lỗi | ERR-S6-07 |

TC giao diện chạy qua API-07 (SRS-04 mục 8.1). Với bản cài đặt trên máy cá nhân, môi trường SIT chạy cục bộ.

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S6-01 | Chạy đợt SIT khi chưa khai báo bản build hoặc môi trường | Cần chọn bản build và môi trường | Không chạy | Khai báo trên SCR-60 | SCR-60 |
| ERR-S6-02 | Bắt đầu UAT khi còn DEF Nghiêm trọng hoặc Cao chưa đóng | Còn lỗi mức Nghiêm trọng hoặc Cao chưa đóng, kèm danh sách mã DEF | Không mở phiên UAT | Đóng các DEF đó | SCR-63 |
| ERR-S6-03 | Chuyển DEF sang Hoãn hoặc Không phải lỗi mà thiếu lý do hoặc người quyết định | Cần nhập lý do và người quyết định | Không đổi trạng thái | Nhập đủ | SCR-62 |
| ERR-S6-04 | Đóng DEF khi TC phát hiện lỗi chưa chạy Đạt trên bản build chứa bản sửa | Chưa có kết quả kiểm thử lại đạt | Không đổi trạng thái | Chạy lại TC | SCR-62 |
| ERR-S6-05 | Lưu DEF không có mã yêu cầu và không chọn "ngoài yêu cầu" kèm CR | Cần ghi mã yêu cầu hoặc tạo CR | Không lưu | Chọn mã yêu cầu hoặc tạo CR | SCR-62 |
| ERR-S6-06 | Ghi bước Không đạt mà không có nhận xét | Cần nhập nhận xét cho bước không đạt | Không lưu | Nhập nhận xét | SCR-61, SCR-63 |
| ERR-S6-07 | Môi trường SIT không truy cập được | Không kết nối được môi trường kiểm thử | Dừng đợt chạy; giữ kết quả đã có | Kiểm tra môi trường, chạy lại | SCR-60 |

## 10. Cổng 6

Vai trò ký mặc định: Trưởng nhóm kiểm thử ký kết quả SIT; Đơn vị nghiệp vụ ký biên bản nghiệm thu. Tầng mà cổng 6 chịu trách nhiệm cho CHK-COR-04: TC (nối lên FR, BR, SCR hoặc API) và DEF (nối lên mã yêu cầu hoặc CR). Mọi kết quả lấy trên bản build nộp vào cổng (BR-S6-04).

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S6-01 | Chặn | Mọi FR, BR của đợt | Mỗi mã có ít nhất một TC (BR-S6-01) | Mã FR hoặc BR |
| CHK-S6-02 | Chặn | Mọi ví dụ số của SRS | Mỗi ví dụ có một TC dùng đúng giá trị biến và kết quả của ví dụ | Mã BR, ví dụ |
| CHK-S6-03 | Chặn | Mọi TC ưu tiên Bắt buộc | Mỗi TC có kết quả Đạt hoặc Không đạt trên bản build nộp vào cổng | Mã TC |
| CHK-S6-04 | Chặn | Mọi DEF | Mỗi DEF ghi ít nhất một mã yêu cầu tồn tại, hoặc được phân loại "ngoài yêu cầu" và ghi một mã CR tồn tại (BR-S6-02) | Mã DEF |
| CHK-S6-05 | Chặn | Mọi DEF mức Nghiêm trọng hoặc Cao | Mỗi DEF ở Đã đóng hoặc Không phải lỗi | Mã DEF, trạng thái |
| CHK-S6-06 | Chặn | Mọi DEF ở Hoãn | Mỗi DEF có lý do và người quyết định giữ vai trò ký của cổng 6 (BR-S6-06) | Mã DEF |
| CHK-S6-07 | Chặn | Mọi UC của đợt và biên bản nghiệm thu | Mỗi UC có kết quả UAT cho mọi bước trên bản build nộp vào cổng; biên bản đủ 5 mục | Mã UC hoặc mục còn thiếu |
| CHK-S6-08 | Gắn cờ | Lịch sử sửa kết quả mong đợi của TC đã duyệt | Không có lần sửa nào sau khi duyệt (BR-S6-05) | Mã TC, giá trị cũ, giá trị mới, BR nguồn |
| CHK-S6-09 | Gắn cờ | Mọi TC | Không có TC đang được đánh dấu "không ổn định" (BR-S6-23) | Mã TC, các kết quả khác nhau |
| CHK-S6-10 | Gắn cờ | Từng BR và các TC của nó | Tác tử review đánh giá các trường hợp biên đã có TC | Mã BR, trường hợp biên còn thiếu |
| CHK-S6-11 | Thống kê | Đợt | (không có điều kiện đạt) | Số TC theo loại và cách chạy; tỷ lệ đạt theo BR-S6-24; số DEF theo mức; số lỗi lọt theo BR-S6-22 |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Từ SRS đã ký của dự án mẫu, hệ thống sinh bộ TC trong đó 100 % FR và BR có TC và mọi ví dụ số có TC | FR-S6-02, FR-S6-03, CHK-S6-01, CHK-S6-02 |
| 2 | Kịch bản tự động chạy trên bản build của dự án mẫu và lưu bằng chứng cho từng TC | FR-S6-07, FR-S6-08 |
| 3 | Với bản build có cài sẵn 1 lỗi vi phạm một BR, SIT phát hiện lỗi và tạo DEF ghi đúng mã BR đó | FR-S6-08, FR-S6-10 |
| 4 | Với 1 FR không có TC, 1 DEF không có mã yêu cầu và 1 DEF mức Cao chưa đóng, cổng 6 chặn với đúng 3 vi phạm thuộc CHK-S6-01, CHK-S6-04, CHK-S6-05 | Cổng 6 |
| 5 | Biên bản nghiệm thu xuất được ra DOCX ở hai ngôn ngữ | FR-S6-15, FR-PUB-06 |
| 6 | BR-S1-21 có đúng 3 TC tối thiểu theo ví dụ của BR-S6-21; ví dụ của BR-S6-24 cho 94,0 % | BR-S6-21, BR-S6-24 |
| 7 | Bắt đầu UAT khi còn 1 DEF mức Cao ở Đang sửa bị từ chối với ERR-S6-02 | FR-S6-20, BR-S6-03 |
| 8 | Đổi bản build sau khi đã chạy SIT làm CHK-S6-03 không đạt cho tới khi chạy lại trên bản build mới | FR-S6-21, BR-S6-04 |
| 9 | Phần thiết kế test chạy được khi cổng 2 Đã ký và cổng 5 chưa mở; phần SIT bị từ chối với ERR-GAT-01 | BR-COR-25 |

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S6-11 | BRQ-S6-01 | FR-S6-01, FR-S6-18, FR-S6-19 |
| BRQ-S6-12 | BRQ-S6-01 | FR-S6-02 |
| BRQ-S6-13 | BRQ-S6-01 | FR-S6-03 |
| BRQ-S6-14 | BRQ-S6-01 | FR-S6-04 |
| BRQ-S6-15 | BRQ-S6-01 | FR-S6-05 |
| BRQ-S6-16 | BRQ-S6-04 | FR-S6-06 |
| BRQ-S6-17 | BRQ-S6-02 | FR-S6-07 |
| BRQ-S6-18 | BRQ-S6-02 | FR-S6-08, FR-S6-21 |
| BRQ-S6-19 | BRQ-S6-02 | FR-S6-09 |
| BRQ-S6-20 | BRQ-S6-03 | FR-S6-10 |
| BRQ-S6-21 | BRQ-S6-03 | FR-S6-11 |
| BRQ-S6-22 | BRQ-S6-02 | FR-S6-12 |
| BRQ-S6-23 | BRQ-S6-03 | FR-S6-13, FR-S6-20 |
| BRQ-S6-24 | BRQ-S6-03 | FR-S6-14 |
| BRQ-S6-25 | BRQ-S6-03 | FR-S6-15 |
| BRQ-S6-26 | BRQ-S6-04 | FR-S6-16 |
| BRQ-S6-27 | BRQ-S6-02 | FR-S6-17 |

17 trên 17 yêu cầu chi tiết của BRD-06 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 39, 40, 41, 51. Open item 48 đã đóng ở bản 0.3.
