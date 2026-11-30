---
sdlc: 1
id: BRD-06
type: BRD
stage: 1
title: "BRD-06. Giai đoạn 6: test case, SIT và UAT"
language: vi
version: "1.1"
parent: BRD-SDLC-STUDIO
---
# BRD-06. Giai đoạn 6: test case, SIT và UAT

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-06 |
| Phiên bản | 1.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S6-01 đến BRQ-S6-04 |
| Mục tiêu liên quan | BO-01, BO-02, BO-03, BO-04, BO-06 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chi tiết hóa BRD tổng quan | 0.1 |
| 0.1 | 28/11/2026 | Phần đầu tài liệu, mục 10 | Chuyển hai giả định (dự án mẫu là chính SDLC Studio; nền tảng web tự cài trên máy của chủ sản phẩm) thành quyết định đã chốt | Chủ sản phẩm chốt quyết định 14 và 17 của BRD tổng quan | 0.2 |
| 0.2 | 29/11/2026 | Phần đầu tài liệu | Ghi nhận chủ sản phẩm duyệt tài liệu. Nội dung không đổi so với bản 0.2 | Chủ sản phẩm chốt bộ BRD | 1.0 |
| 1.0 | 30/11/2026 | Phần đầu tài liệu | Thêm tài liệu cha BRD-SDLC-STUDIO để CHK-S1-07 đọc phạm vi từ BRD tổng quan | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 1.1 |

Chủ sản phẩm đã duyệt tài liệu này ở bản 1.0. Các điểm mở riêng ở mục 10 chưa được quyết định từng điểm; khuyến nghị đi kèm là phương án mặc định cho tới khi có quyết định khác. Các năng lực dùng chung theo BRD-00. Mã yêu cầu chi tiết đánh từ số 11; cột "Cha" ghi mã ở BRD tổng quan.

---

## 1. Mục đích và phạm vi

Giai đoạn 6 chứng minh phần mềm đáp ứng yêu cầu, qua hai vòng: SIT do nhóm kiểm thử thực hiện và UAT do nghiệp vụ thực hiện. Khảo sát cho thấy các công cụ hiện có sinh được test nhưng không quản lý SIT và UAT như một quy trình có biên bản nghiệm thu.

Trong phạm vi: kế hoạch kiểm thử, test case, dữ liệu kiểm thử, kịch bản tự động, chạy SIT, kịch bản UAT, sổ lỗi, biên bản nghiệm thu, cổng 6.

Ngoài phạm vi: unit test (giai đoạn 5); kiểm thử hiệu năng và bảo mật (giai đoạn 7).

Phần sinh test case chạy được ngay sau khi SRS được ký (pha 2), không cần chờ mã nguồn. Phần chạy SIT và UAT cần cổng 5 Đã ký.

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Trưởng nhóm kiểm thử | Duyệt kế hoạch và test case, ký kết quả SIT |
| Chuyên viên kiểm thử | Điều khiển tác tử, chạy test thủ công, ghi lỗi |
| Đơn vị nghiệp vụ | Thực hiện UAT, ký biên bản nghiệm thu |
| Lập trình viên | Sửa lỗi qua giai đoạn 5 |
| Tác tử thiết kế test | Sinh test case và dữ liệu kiểm thử |
| Tác tử tự động hóa | Viết và chạy kịch bản tự động cho giao diện và API |
| Tác tử review | Rà soát độ phủ trong phiên riêng |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | SRS ở trạng thái Đã ký | FR, BR, SCR, API, ERR, ví dụ số |
| Đầu vào | DDD ở trạng thái Đã ký | Đặc tả API chi tiết |
| Đầu vào | Bản build đã qua cổng 5 | Cho SIT và UAT |
| Đầu ra | Kế hoạch kiểm thử | Phạm vi, môi trường, tiêu chí vào và ra |
| Đầu ra | Bộ test case | Sinh mã TC; XLSX và HTML |
| Đầu ra | Kịch bản tự động | Trong repo |
| Đầu ra | Báo cáo SIT | Kết quả theo TC và theo FR |
| Đầu ra | Sổ lỗi | Sinh mã DEF |
| Đầu ra | Kịch bản UAT và biên bản nghiệm thu | Để nghiệp vụ ký |

## 4. Quy trình nghiệp vụ

```mermaid
flowchart LR
    A[SRS đã ký] --> B[Sinh test case và dữ liệu]
    B --> C[Duyệt test case]
    C --> D[Viết kịch bản tự động]
    E[Bản build qua cổng 5] --> F[Chạy SIT]
    D --> F
    F --> G{Có lỗi?}
    G -- Có --> H[Ghi DEF, sửa qua giai đoạn 5] --> F
    G -- Không còn lỗi chặn --> I[UAT]
    I --> J{Nghiệp vụ chấp nhận?}
    J -- Chưa --> H
    J -- Rồi --> K[Biên bản nghiệm thu, cổng 6]
```

1. Tác tử sinh test case từ BR, SCR, API của SRS, gồm trường hợp thuận, trường hợp biên và trường hợp lỗi. Ví dụ số của BR trở thành test case có kết quả mong đợi.
2. Trưởng nhóm kiểm thử duyệt bộ test case.
3. Tác tử tự động hóa viết kịch bản cho các TC tự động hóa được. TC còn lại là test thủ công có bước thực hiện.
4. Khi có bản build qua cổng 5, hệ thống chạy kịch bản tự động trên môi trường SIT. Chuyên viên chạy test thủ công và nhập kết quả.
5. Mỗi TC không đạt tạo một DEF, hoặc gắn vào DEF đang mở. Lỗi được sửa qua giai đoạn 5 rồi kiểm thử lại.
6. Khi SIT đạt tiêu chí ra, nghiệp vụ thực hiện UAT theo kịch bản và ghi kết quả từng bước.
7. Nghiệp vụ ký biên bản nghiệm thu. Nộp vào cổng 6 theo quy trình 4.1 của BRD-00.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S6-11 | Mỗi TC có: mã, mã yêu cầu nguồn (FR, BR, SCR hoặc API), điều kiện trước, dữ liệu, các bước, kết quả mong đợi, loại (thuận, biên, lỗi), cách chạy (tự động, thủ công), mức ưu tiên | BRQ-S6-01 | Bắt buộc | 2 |
| BRQ-S6-12 | Hệ thống sinh cho mỗi BR ít nhất: một TC thuận, một TC cho mỗi giá trị biên của điều kiện, một TC cho mỗi ngoại lệ | BRQ-S6-01 | Bắt buộc | 2 |
| BRQ-S6-13 | Mỗi ví dụ số của BR trong SRS trở thành một TC với đúng dữ liệu và kết quả của ví dụ | BRQ-S6-01 | Bắt buộc | 2 |
| BRQ-S6-14 | Hệ thống sinh cho mỗi API các TC theo bảng đầu vào và bảng mã lỗi; cho mỗi SCR các TC theo quy tắc kiểm tra trường, phân quyền và trạng thái | BRQ-S6-01 | Bắt buộc | 2 |
| BRQ-S6-15 | Hệ thống sinh dữ liệu kiểm thử là dữ liệu giả, không lấy từ dữ liệu thật | BRQ-S6-01 | Bắt buộc | 2 |
| BRQ-S6-16 | Hệ thống hiển thị ma trận độ phủ: mỗi FR, BR, SCR, API có bao nhiêu TC và kết quả lần chạy gần nhất | BRQ-S6-04 | Bắt buộc | 2 |
| BRQ-S6-17 | Tác tử viết kịch bản tự động điều khiển trình duyệt cho TC giao diện và kịch bản gọi API cho TC API; mỗi kịch bản ghi mã TC | BRQ-S6-02 | Bắt buộc | 3 |
| BRQ-S6-18 | Hệ thống chạy một đợt SIT trên một bản build xác định và lưu kết quả từng TC kèm bằng chứng: ảnh chụp, nội dung yêu cầu và phản hồi | BRQ-S6-02 | Bắt buộc | 3 |
| BRQ-S6-19 | Người dùng nhập kết quả test thủ công trên web theo từng bước, đính kèm bằng chứng | BRQ-S6-02 | Bắt buộc | 3 |
| BRQ-S6-20 | Mỗi DEF có: mã, TC phát hiện, mã yêu cầu, bản build, mức nghiêm trọng, bước tái hiện, bằng chứng, trạng thái | BRQ-S6-03 | Bắt buộc | 3 |
| BRQ-S6-21 | Trạng thái DEF: Mới, Đang sửa, Chờ kiểm thử lại, Đã đóng, Không phải lỗi, Hoãn. Chuyển sang Hoãn và Không phải lỗi bắt buộc có lý do và người quyết định | BRQ-S6-03 | Bắt buộc | 3 |
| BRQ-S6-22 | Khi một DEF chuyển sang Chờ kiểm thử lại, hệ thống chạy lại TC phát hiện lỗi và các TC cùng mã yêu cầu | BRQ-S6-02 | Bắt buộc | 3 |
| BRQ-S6-23 | Hệ thống lập kịch bản UAT theo UC, viết bằng ngôn ngữ nghiệp vụ, mỗi bước dẫn về FR | BRQ-S6-03 | Bắt buộc | 3 |
| BRQ-S6-24 | Nghiệp vụ ghi kết quả UAT từng bước trên web: Đạt, Không đạt, kèm nhận xét. Bước Không đạt tạo DEF | BRQ-S6-03 | Bắt buộc | 3 |
| BRQ-S6-25 | Hệ thống lập biên bản nghiệm thu gồm: phạm vi, bản build, kết quả theo UC, danh sách DEF còn mở và quyết định với từng DEF, kết luận. Xuất ra DOCX | BRQ-S6-03 | Bắt buộc | 3 |
| BRQ-S6-26 | Hệ thống báo số lỗi lọt: số DEF phát hiện ở UAT mà TC của SIT lẽ ra phải phát hiện | BRQ-S6-04 | Nên có | 3 |
| BRQ-S6-27 | Hệ thống phát hiện TC cho kết quả không ổn định giữa các lần chạy trên cùng một bản build và đánh dấu | BRQ-S6-02 | Nên có | 3 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S6-01 | Phủ yêu cầu | KHI một FR hoặc BR của đợt không có TC nào THÌ CHK-S6-01 không đạt | |
| BR-S6-02 | Lỗi có nguồn | KHI một DEF không ghi mã yêu cầu THÌ CHK-S6-04 không đạt. NGOẠI LỆ: DEF được phân loại "ngoài yêu cầu" phải dẫn tới một CR đề xuất bổ sung yêu cầu | |
| BR-S6-03 | Tiêu chí ra SIT | KHI còn DEF mức Nghiêm trọng hoặc Cao ở trạng thái khác Đã đóng và Không phải lỗi THÌ không bắt đầu được UAT | Thang mức: Nghiêm trọng, Cao, Trung bình, Thấp |
| BR-S6-04 | Kết quả gắn với bản build | KHI bản build đổi THÌ kết quả TC của bản build cũ không được tính cho cổng 6 | Phải chạy lại trên bản build nộp vào cổng |
| BR-S6-05 | Không sửa kết quả mong đợi theo phần mềm | KHI kết quả mong đợi của một TC đã duyệt bị sửa THÌ thay đổi bị gắn cờ cho trưởng nhóm kiểm thử, kèm so sánh với BR nguồn | Tránh sửa test cho khớp lỗi |
| BR-S6-06 | Hoãn lỗi | KHI một DEF chuyển sang Hoãn THÌ phải có người ký cổng 6 quyết định và DEF xuất hiện trong biên bản nghiệm thu | |
| BR-S6-07 | Đóng lỗi | KHI TC phát hiện lỗi chưa chạy đạt trên bản build chứa bản sửa THÌ DEF không chuyển được sang Đã đóng | |

## 7. Cổng 6

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S6-01 | Mọi FR, BR của đợt có ít nhất một TC | Chặn |
| CHK-S6-02 | Mọi ví dụ số của SRS có TC tương ứng | Chặn |
| CHK-S6-03 | Mọi TC ưu tiên Bắt buộc đã chạy trên bản build nộp vào cổng | Chặn |
| CHK-S6-04 | Mọi DEF ghi mã yêu cầu hoặc dẫn tới CR | Chặn |
| CHK-S6-05 | Không còn DEF mức Nghiêm trọng hoặc Cao chưa đóng | Chặn |
| CHK-S6-06 | Mọi DEF ở trạng thái Hoãn có lý do và người quyết định | Chặn |
| CHK-S6-07 | Mọi UC của đợt có kết quả UAT; biên bản nghiệm thu đủ mục | Chặn |
| CHK-S6-08 | Kết quả mong đợi của TC bị sửa sau khi duyệt (BR-S6-05) | Gắn cờ |
| CHK-S6-09 | TC không ổn định | Gắn cờ |
| CHK-S6-10 | Trường hợp biên chưa có TC theo đánh giá của tác tử review | Gắn cờ |
| CHK-S6-11 | Số TC theo loại và cách chạy; tỷ lệ đạt; số DEF theo mức; số lỗi lọt từ SIT sang UAT | Thống kê |

Người ký: trưởng nhóm kiểm thử ký kết quả SIT; đơn vị nghiệp vụ ký biên bản nghiệm thu.

## 8. Màn hình cần có

Kế hoạch kiểm thử; bảng test case; ma trận độ phủ; đợt chạy SIT và kết quả; nhập kết quả test thủ công; sổ lỗi và chi tiết DEF; kịch bản và phiên UAT; biên bản nghiệm thu; cổng 6.

## 9. Tiêu chí nghiệm thu

1. Từ SRS đã ký của dự án mẫu, hệ thống sinh bộ TC phủ 100 % FR và BR, và mọi ví dụ số đều có TC.
2. Kịch bản tự động chạy trên bản build của dự án mẫu và lưu bằng chứng cho từng TC.
3. Với bản build có cài sẵn 1 lỗi vi phạm một BR, SIT phát hiện lỗi và tạo DEF mang đúng mã BR.
4. Với 1 FR không có TC, 1 DEF không có mã yêu cầu và 1 DEF mức Cao chưa đóng, cổng 6 chặn với đúng 3 vi phạm.
5. Biên bản nghiệm thu xuất được ra DOCX ở hai ngôn ngữ.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Giả định | Dự án có môi trường SIT mà hệ thống truy cập được. Với cài đặt trên máy cá nhân, môi trường SIT chạy cục bộ |
| Giả định | Ở các pha đầu, chủ sản phẩm đóng vai nghiệp vụ trong UAT |
| Rủi ro | Test do tác tử sinh chỉ lặp lại cách hiểu của tác tử đã viết mã. Xử lý: TC sinh từ SRS chứ không từ mã nguồn; tác tử thiết kế test chạy trong phiên riêng với tác tử code |
| Rủi ro | Kịch bản tự động giao diện không ổn định. Xử lý: BRQ-S6-27 đánh dấu; TC không ổn định không được tính là đạt cho tới khi ổn định |
| Điểm mở 06-1 | Định nghĩa bốn mức nghiêm trọng của DEF. Khuyến nghị: định nghĩa ở gói miền, mặc định theo ảnh hưởng tới nghiệp vụ |
| Điểm mở 06-2 | Có tích hợp công cụ quản lý lỗi bên ngoài hay không. Khuyến nghị: không ở pha 3; sổ lỗi nằm trong repo |
| Điểm mở 06-3 | Cổng 6 là một cổng hay tách thành cổng SIT và cổng UAT. Khuyến nghị: một cổng với hai chữ ký, BR-S6-03 giữ thứ tự SIT trước UAT |
