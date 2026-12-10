---
sdlc: 1
id: TEST-KH
type: TEST
stage: 6
title: "Kế hoạch kiểm thử SDLC Studio, Pha 3"
language: vi
version: "0.1"
template: test-plan@1
---
# Kế hoạch kiểm thử SDLC Studio, Pha 3

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | TEST-KH |
| Phiên bản | 0.1 |
| Trạng thái | Nháp |
| Ngày lập | 02/12/2026 |
| Đầu vào | Bộ SRS ở `docs/SRS` tại commit f2502f0; bảng tính sẵn thiết kế test của lần chạy |
| Đợt | Pha 3 của dự án (gồm mọi yêu cầu có pha từ 0 đến 3) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |

## 1. Phạm vi

### 1.1. Trong phạm vi

| Loại | Mã được kiểm | Tệp test case |
|---|---|---|
| FR lõi | FR-PRJ-01 đến 09; FR-DOC-01 đến 09; FR-TRC-01 đến 08; FR-GAT-01 đến 17; FR-PUB-01 đến 10; FR-CHG-01 đến 09; FR-AIC-01 đến 11; FR-EVL-01 đến 04 | `test-case-prj`, `test-case-doc`, `test-case-trc`, `test-case-gat`, `test-case-pub`, `test-case-chg`, `test-case-aic`, `test-case-evl` |
| FR giai đoạn | FR-S1-01 đến 16; FR-S2-01 đến 16; FR-S3-01 đến 14; FR-S4-01 đến 13; FR-S5-01 đến 23; FR-S6-01 đến 21 | `test-case-s1` đến `test-case-s6` |
| BR | 81 BR của bảng tính sẵn: BR-COR-01 đến 09 và 21 đến 27; BR-S1-01 đến 05 và 21 đến 23; BR-S2-01 đến 06 và 21 đến 23; BR-S3-01 đến 06 và 21 đến 24; BR-S4-01 đến 06 và 21 đến 24; BR-S5-01 đến 09 và 21 đến 27; BR-S6-01 đến 07 và 21 đến 25 | Tệp của nhóm FR thực hiện BR đó |
| Ví dụ số | 4 khối ví dụ của BR-COR-21, BR-COR-23, BR-COR-24, BR-S6-21 | `test-case-trc`, `test-case-gat`, `test-case-evl`, `test-case-s6` |
| SCR | SCR-01 đến 23; SCR-25 đến 29; SCR-31 đến 37; SCR-39 đến 56; SCR-57 đến 64 | Tệp của nhóm FR mà SCR phục vụ |
| API | API-01 đến API-10 | API-01, 02 ở `test-case-aic` và `test-case-prj`; API-03 ở `test-case-trc`; API-04 ở `test-case-gat`; API-05 ở `test-case-evl`; API-06 ở `test-case-s1`; API-07 ở `test-case-s4`; API-08, 09 ở `test-case-s5`; API-10 ở `test-case-s6` |
| UC | Mọi UC của SRS-00 đến SRS-06 | `kich-ban-uat.vi.md` |

Mỗi TC ghi mã yêu cầu nguồn ở cột "Yêu cầu nguồn"; độ phủ theo mã được xem trên SCR-59.

### 1.2. Ngoài phạm vi

| Nội dung | Lý do |
|---|---|
| FR-PRJ-10 (mức rủi ro quyết định cổng bắt buộc) | Pha 4; trước Pha 4 hệ thống dùng một mức với đủ 8 cổng |
| FR-S7-01 đến 21, FR-S8-01 đến 17; BR, SCR, API-11 đến API-13 của giai đoạn 7 và 8 | Pha 4 |
| Kiểm thử hiệu năng và bảo mật theo NFR | Giai đoạn 7 (SRS-06 mục 1.2) |
| Unit test | Giai đoạn 5 (CHK-S5-04, CHK-S5-09) |
| Tích hợp công cụ quản lý lỗi bên ngoài | Chờ xác nhận, Open item 40 |
| FR-S4-11 nhập, xuất công cụ thiết kế ngoài | Chủ sản phẩm chốt không làm ở Pha 2; chỉ có TC xác nhận chức năng không xuất hiện (xem mục 6) |

## 2. Môi trường

### 2.1. Môi trường SIT và UAT

| Mục | SIT | UAT |
|---|---|---|
| Nơi chạy | Bản cài đặt SDLC Studio trên máy kiểm thử riêng, chạy cục bộ | Bản cài đặt trên máy của đơn vị nghiệp vụ, chạy cục bộ |
| Bản build | Mã commit nhánh chính đã nộp vào cổng 5 ở Đã ký; ghi trên SCR-60 | Cùng bản build đã qua SIT; đổi bản build thì làm lại các bước theo BR-S6-04 |
| Repo của dự án mẫu | Repo git cục bộ tạo mới cho mỗi đợt chạy từ bộ dữ liệu `du-an-mau` | Repo của dự án mẫu sau SIT |
| Kết nối Claude | Khóa API thử của môi trường kiểm thử, đọc từ biến môi trường `SDLC_TEST_API_KEY`, không ghi vào repo hay bằng chứng; tài khoản thuê bao thử cho TC thuê bao | Như SIT |
| Dữ liệu | Chỉ dữ liệu giả ở `docs/TEST/_data/test-data` | Như SIT |
| Trang web ngoài | Máy chủ web giả lập cục bộ trả mã phản hồi cấu hình được (thay cho trang công khai thật) cho API-06 | Không dùng |

### 2.2. Dữ liệu kiểm thử

| Bộ dữ liệu | Mô tả | Dùng cho TC |
|---|---|---|
| `du-an-mau` | Dự án mẫu DA-MAU, 6 người dùng giả với quyền và vai trò ký, cấu hình vai trò ký mặc định của 8 cổng, tham số tuổi số liệu | Mọi TC cần dự án; TC-PRJ, TC-GAT, TC-CHG |
| `ket-noi-claude` | Danh sách mô hình, bảng giá giả định, các tình huống lỗi giả lập của Claude | TC-AIC, TC-EVL |
| `vi-du-so` | Giá trị biến và kết quả của 4 ví dụ số và các ví dụ văn bản của BR-COR-21, 22, BR-S5-26, BR-S6-24 | TC loại Ví dụ số và TC biên của các BR có công thức |
| `giai-doan-1` | Phiếu ý tưởng, số liệu kèm ngày lấy, nguồn đường dẫn trên máy chủ giả lập, điểm mở | TC-S1 |
| `giai-doan-2-3-4` | BRD đã ký mẫu, SRS mẫu có lỗi cài sẵn, ràng buộc kỹ thuật, phương án, ADR, API lệch, SCR và nhận xét | TC-S2, TC-S3, TC-S4 |
| `giai-doan-5` | Kế hoạch TSK mẫu, mục thiết kế của đợt, commit mẫu, cấu hình công cụ kiểm tra | TC-S5 |
| `giai-doan-6` | Bản build, lần chạy TC, DEF, kịch bản UAT mẫu | TC-S6 |

### 2.3. Công cụ

| Công cụ | Dùng cho |
|---|---|
| Trình duyệt do máy điều khiển (API-07) | TC giao diện tự động, ảnh chụp bằng chứng |
| Dòng lệnh `sdlc check`, `sdlc gate`, `sdlc eval` | TC của API-03, API-04, API-05 |
| Git | Dựng repo mẫu, tạo commit thay đổi tệp nguồn, kiểm tra số commit |
| Máy chủ web giả lập cục bộ | API-06, API-10 (môi trường SIT không truy cập được) |
| Bộ giả lập Claude cục bộ | Tình huống ERR-AIC-02 đến ERR-AIC-05 không tạo được bằng dịch vụ thật |

## 3. Tiêu chí vào

### 3.1. SIT

| STT | Tiêu chí | Cách kiểm |
|---|---|---|
| 1 | Cổng 5 ở Đã ký cho bản build đưa vào SIT | Trạng thái cổng trên SCR-04 |
| 2 | Bộ test case đã được Trưởng nhóm kiểm thử duyệt (BR-S6-05) | Trạng thái duyệt trên SCR-58 |
| 3 | SCR-59 không còn FR, BR nào của đợt có 0 TC; mỗi BR có ít nhất số TC tối thiểu theo BR-S6-21 | Ma trận độ phủ; CHK-S6-01 |
| 4 | Bản build và môi trường SIT đã khai báo; môi trường truy cập được | SCR-60 không báo ERR-S6-01, ERR-S6-07 |
| 5 | Kịch bản tự động có cho mọi TC có cách chạy "Tự động" | Danh sách kịch bản theo mã TC |

### 3.2. UAT

| STT | Tiêu chí | Cách kiểm |
|---|---|---|
| 1 | Không còn DEF mức Nghiêm trọng hoặc Cao ở trạng thái khác Đã đóng và Không phải lỗi (BR-S6-03) | SCR-62 lọc theo mức; bắt đầu phiên UAT không bị ERR-S6-02 |
| 2 | Tỷ lệ đạt SIT theo BR-S6-24 trên bản build đưa vào UAT từ 95,0 % trở lên | SCR-60 |
| 3 | Kịch bản UAT có cho mọi UC của đợt | `kich-ban-uat.vi.md`; SCR-63 |
| 4 | Người giữ vai trò Đơn vị nghiệp vụ đã được gán trên dự án | SCR-19 |

## 4. Tiêu chí ra

### 4.1. SIT

| STT | Tiêu chí | Ngưỡng |
|---|---|---|
| 1 | TC ưu tiên Bắt buộc có kết quả Đạt hoặc Không đạt trên bản build nộp vào cổng (CHK-S6-03) | 100 % |
| 2 | Tỷ lệ đạt theo BR-S6-24 trên bản build nộp vào cổng | Từ 95,0 % trở lên |
| 3 | TC ưu tiên Bắt buộc có kết quả Đạt | 100 %, trừ TC gắn với DEF ở Hoãn có người ký cổng 6 quyết định |
| 4 | DEF mức Nghiêm trọng hoặc Cao còn mở | 0 |
| 5 | TC đang mang dấu "không ổn định" (CHK-S6-09) | 0 |
| 6 | Mọi DEF có mã yêu cầu hoặc phân loại "ngoài yêu cầu" kèm CR (CHK-S6-04) | 100 % |

### 4.2. UAT

| STT | Tiêu chí | Ngưỡng |
|---|---|---|
| 1 | Bước UAT có kết quả trên bản build nộp vào cổng, cho mọi UC của đợt (CHK-S6-07) | 100 % |
| 2 | UC có kết quả Đạt | 100 %, trừ UC có DEF ở Hoãn được ghi trong biên bản nghiệm thu |
| 3 | DEF mức Nghiêm trọng hoặc Cao còn mở | 0 |
| 4 | Biên bản nghiệm thu đủ 5 mục và có chữ ký Đơn vị nghiệp vụ | Đủ 5 mục, 1 chữ ký |

## 5. Chiến lược

### 5.1. Loại TC theo loại yêu cầu

| Loại yêu cầu | Loại TC sinh ra | Quy tắc |
|---|---|---|
| FR | Thuận; Ngoại lệ cho luồng ngoại lệ của UC và mã ERR liên quan | Mỗi FR ít nhất 1 TC |
| BR | Thuận; Biên (tại ngưỡng và kề ngưỡng); Ngoại lệ | Ít nhất 1 + 2 × G + N TC theo BR-S6-21; G, N lấy từ bảng tính sẵn, đề xuất sửa ở mục 6 |
| Ví dụ số | Ví dụ số | Chép nguyên giá trị biến và kết quả |
| API | API (luồng đúng, mỗi mã lỗi, thời gian chờ, gọi lại) | Đủ các trường hợp `cases` của bảng tính sẵn |
| SCR | Giao diện (quy tắc kiểm tra từng trường, độ dài tối đa và vượt 1 ký tự, phân quyền, trạng thái mặc định, rỗng, đang tải, lỗi) | Theo bảng trường ở mục 7.2 của từng SRS |

### 5.2. Cách chạy

| Cách chạy | Áp dụng | Ghi chú |
|---|---|---|
| Tự động | TC API; TC giao diện có thao tác lặp lại được; TC dòng lệnh | Kịch bản ghi đúng 1 mã TC (SRS-06 mục 6.1) |
| Thủ công | TC cần đánh giá nội dung do tác tử soạn; TC cần giả lập hạ tầng (mất mạng, hết hạn mức) khi chưa có bộ giả lập; TC đọc tệp xuất DOCX | Ghi kết quả từng bước trên SCR-61 kèm bằng chứng |

### 5.3. Thứ tự ưu tiên

1. TC ưu tiên Bắt buộc của lõi: dự án, tài liệu, truy vết, cổng (luồng soạn và ký là điều kiện cho mọi giai đoạn).
2. TC Biên và Ngoại lệ của BR, TC Ví dụ số.
3. TC Bắt buộc của giai đoạn 1 đến 6 theo thứ tự giai đoạn.
4. TC API.
5. TC Nên có, Có thể có.

Mỗi DEF được sửa thì chạy lại TC phát hiện lỗi và mọi TC cùng mã yêu cầu (FR-S6-12).

## 6. Điểm mở

| STT | Mã liên quan | Nội dung cần làm rõ | Đề xuất |
|---|---|---|---|
| 1 | BR-COR-01 đến 09, BR-S1-01 đến 05, BR-S2-01 đến 06, BR-S3-01 đến 06, BR-S4-01 đến 06, BR-S5-01 đến 09, BR-S6-01 đến 07 | Bảng tính sẵn ghi `rule` trống, `G = 0`, `N = 0` cho các BR giữ nguyên từ BRD (nội dung nằm ở mục 6 của BRD, SRS không chép lại). Bộ TC sinh theo nội dung ở BRD | Người soạn sửa trong `br-thresholds.yaml`: BR-COR-01 N = 2 (giai đoạn 1 luôn mở; cổng không bắt buộc); BR-COR-04 N = 1; BR-S1-01 N = 1; BR-S1-05 G = 1 (quá số ngày cấu hình); BR-S2-01 N = 1; BR-S3-02 N = 1; BR-S5-01 N = 1; BR-S5-09 N = 1; BR-S6-02 N = 1. Bộ TC đã có đủ số TC theo các giá trị đề xuất |
| 2 | BR-S5-27 | Điều kiện KHI có 2 ngưỡng ("hơn 10 bước", "hơn 15 tệp") nhưng bảng tính sẵn đếm G = 0 | Sửa G = 2, minimum = 5; bộ TC đã có 5 TC (TC-S5) |
| 3 | BR-S6-23 | Điều kiện bỏ đánh dấu có ngưỡng "3 lần chạy liên tiếp Đạt" nhưng bảng tính sẵn đếm G = 0 | Sửa G = 1; bộ TC đã có TC tại 3 lần và 2 lần |
| 4 | BR-S3-23, BR-S4-23, BR-S5-26 | Các khoảng độ dài lý do (1 đến 500; 5 đến 1.000; "từ 10 ký tự") là ngưỡng nhưng không nằm trong phép so của KHI nên không được đếm | Sửa BR-S3-23 G = 2, BR-S4-23 G = 2, BR-S5-26 G = 2; bộ TC đã có TC biên cho từng đầu khoảng |
| 5 | BR-S1-21 | Ngưỡng có vế phải là tham số N; bảng tính sẵn không có `at`, `beside` | Dùng giá trị mặc định N = 90 (SCR-05 trường 12): tại ngưỡng 90 ngày, kề ngưỡng 91 ngày, đúng như ví dụ của BR-S6-21 |
| 6 | BR-S5-26 | BR ghi "làm tròn 1 chữ số thập phân" trong khi các tỷ lệ khác "cắt bỏ". Với 1.999 mục phủ trên 2.000 mục, làm tròn cho 100,0 % nên KHI "nhỏ hơn 100,0 %" không thỏa, nhưng FR-S5-20 và CHK-S5-13 không cho duyệt khi còn mục chưa phủ | Đổi sang "cắt bỏ tới 1 chữ số thập phân" hoặc ghi rõ điều kiện duyệt là "không còn mục chưa phủ". TC-S5 cho trường hợp này lấy kết quả theo FR-S5-20 (không duyệt được) |
| 7 | BR-COR-01, BR-COR-25 | NGOẠI LỆ "cổng không bắt buộc theo mức rủi ro" cần FR-PRJ-10 (Pha 4); trước Pha 4 mọi cổng bắt buộc | TC ngoại lệ để Thủ công, dựng cấu hình cổng không bắt buộc trực tiếp trong `.sdlc/project`; nếu không dựng được ở Pha 3 thì người soạn ghi kết quả Chưa chạy kèm lý do |
| 8 | FR-S4-11 | FR thuộc pha 2 nhưng chủ sản phẩm chốt không làm ở Pha 2 | Ghi FR là "Không áp dụng" ở Pha 2 hoặc đổi pha; TC hiện tại chỉ xác nhận chức năng không có trên SCR-47, SCR-49 |
| 9 | SCR-01, SCR-03, SCR-05, SCR-16, SCR-19, SCR-29, SCR-31, SCR-32, SCR-39, SCR-40, SCR-50, SCR-53, SCR-56 | Nhiều quy tắc kiểm tra trường (độ dài, định dạng) không có mã ERR riêng | TC ghi kết quả "không lưu, báo lỗi tại trường"; đề xuất bổ sung mã ERR hoặc thông báo chuẩn để TC so được nội dung thông báo |
| 10 | BR-COR-22, BR-S1-21, BR-S5-26, BR-S6-24 | Có công thức và ví dụ trong văn bản nhưng không có khối `sdlc-example` nên CHK-S2-05 và CHK-S6-02 không xét | Bổ sung khối ví dụ số; bộ TC đã có TC dùng giá trị của các ví dụ văn bản |
| 11 | SRS-00 | Phần đầu tệp ghi `version: "0.8"`, bảng thuộc tính và README ghi 0.7 | Thống nhất số phiên bản (CHK-COR-06, CHK-COR-08) |
| 12 | API-01 đến API-10 | SRS không có bảng đầu vào với tính bắt buộc từng trường nên bảng tính sẵn có `requiredInputs` rỗng | TC thiếu đầu vào được viết theo dòng "Đầu vào" của từng API (ví dụ đường dẫn không bắt đầu bằng http ở API-06, số cổng 9 ở API-04); đề xuất bổ sung bảng đầu vào ở DDD |
| 13 | BR-S6-25 | Định nghĩa mức nghiêm trọng còn chờ xác nhận (Open item 39) | TC dùng 4 mức hiện tại; sửa TC khi Open item 39 chốt |
