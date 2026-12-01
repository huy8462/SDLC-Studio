---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: "BRD-01. Giai đoạn 1: nghiên cứu thị trường, sản phẩm và BRD"
language: vi
version: "1.1"
parent: BRD-SDLC-STUDIO
---
# BRD-01. Giai đoạn 1: nghiên cứu thị trường, sản phẩm và BRD

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-01 |
| Phiên bản | 1.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S1-01 đến BRQ-S1-03 |
| Mục tiêu liên quan | BO-01, BO-02, BO-03, BO-04 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chi tiết hóa BRD tổng quan | 0.1 |
| 0.1 | 28/11/2026 | Phần đầu tài liệu, mục 10 | Chuyển hai giả định (dự án mẫu là chính SDLC Studio; nền tảng web tự cài trên máy của chủ sản phẩm) thành quyết định đã chốt | Chủ sản phẩm chốt quyết định 14 và 17 của BRD tổng quan | 0.2 |
| 0.2 | 29/11/2026 | Phần đầu tài liệu | Ghi nhận chủ sản phẩm duyệt tài liệu. Nội dung không đổi so với bản 0.2 | Chủ sản phẩm chốt bộ BRD | 1.0 |
| 1.0 | 30/11/2026 | Phần đầu tài liệu | Thêm tài liệu cha BRD-SDLC-STUDIO để CHK-S1-07 đọc phạm vi từ BRD tổng quan | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 1.1 |

Chủ sản phẩm đã duyệt tài liệu này ở bản 1.0. Các điểm mở riêng ở mục 10 chưa được quyết định từng điểm; khuyến nghị đi kèm là phương án mặc định cho tới khi có quyết định khác. Dự án, tài liệu, cổng, ký duyệt, xuất bản, song ngữ và yêu cầu thay đổi theo BRD-00, không nhắc lại ở đây. Mã yêu cầu chi tiết đánh từ số 11; cột "Cha" ghi mã ở BRD tổng quan.

---

## 1. Mục đích và phạm vi

Giai đoạn 1 biến một ý tưởng sản phẩm thành BRD được ký, có căn cứ thị trường kiểm chứng được. Đây là giai đoạn mà khảo sát cho thấy các công cụ hiện có gần như bỏ trống.

Trong phạm vi: tiếp nhận ý tưởng, nghiên cứu thị trường, phân tích đối thủ, business case, soạn BRD, cổng 1.

Ngoài phạm vi: khảo sát người dùng bằng phỏng vấn hoặc bảng hỏi do hệ thống tự gửi; mua dữ liệu thị trường trả phí; yêu cầu chức năng chi tiết (thuộc giai đoạn 2).

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Chủ sản phẩm | Nêu ý tưởng, trả lời câu hỏi làm rõ, quyết định điểm mở, ký BRD |
| Đơn vị nghiệp vụ | Xác nhận vấn đề nghiệp vụ, ký BRD |
| Tác tử nghiên cứu | Tìm và đọc nguồn công khai, lập báo cáo thị trường |
| Tác tử soạn BRD | Soạn BRD từ ý tưởng và báo cáo thị trường |
| Tác tử review | Rà soát BRD trong phiên riêng |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | Phiếu ý tưởng | Do chủ sản phẩm nhập: vấn đề, người dùng dự kiến, kết quả mong muốn, ràng buộc đã biết |
| Đầu vào | Tài liệu tham khảo do người dùng tải lên | Không bắt buộc |
| Đầu ra | Báo cáo nghiên cứu thị trường | Có danh mục nguồn |
| Đầu ra | Business case | Không bắt buộc với dự án mức rủi ro Thấp |
| Đầu ra | BRD | Sinh mã BO, BRQ |
| Đầu ra | Danh sách điểm mở | Nằm trong BRD |

## 4. Quy trình nghiệp vụ

```mermaid
flowchart LR
    A[Nhập phiếu ý tưởng] --> B[Tác tử hỏi làm rõ]
    B --> C[Nghiên cứu thị trường và đối thủ]
    C --> D[Người dùng rà soát nguồn]
    D --> E[Soạn BRD và business case]
    E --> F[Người dùng trả lời điểm mở]
    F --> G{Cổng 1}
    G -- Không đạt hoặc trả lại --> E
    G -- Đã ký --> H[Mở giai đoạn 2]
```

1. Chủ sản phẩm nhập phiếu ý tưởng.
2. Tác tử nêu các câu hỏi làm rõ. Câu chưa trả lời trở thành điểm mở.
3. Tác tử nghiên cứu lập báo cáo thị trường: quy mô và xu hướng, nhóm đối thủ, so sánh tính năng, khoảng trống.
4. Người dùng rà soát danh mục nguồn, loại nguồn không tin cậy và yêu cầu tìm thêm.
5. Tác tử soạn BRD theo template. Mỗi nhận định dẫn về số liệu trong báo cáo thị trường hoặc về lời của chủ sản phẩm.
6. Chủ sản phẩm trả lời các điểm mở. Mỗi lần trả lời tạo một phiên bản BRD mới và ghi vào bảng thay đổi.
7. Nộp vào cổng 1 theo quy trình 4.1 của BRD-00.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S1-11 | Người dùng nhập phiếu ý tưởng trên web với 4 trường bắt buộc: vấn đề, người dùng dự kiến, kết quả mong muốn, ràng buộc | BRQ-S1-02 | Bắt buộc | 1 |
| BRQ-S1-12 | Tác tử nêu câu hỏi làm rõ; người dùng trả lời hoặc đánh dấu "chưa quyết định". Câu "chưa quyết định" được ghi thành điểm mở | BRQ-S1-02 | Bắt buộc | 1 |
| BRQ-S1-13 | Báo cáo thị trường gồm các mục: phạm vi khảo sát, phương pháp, nhóm đối thủ, bảng so sánh, khoảng trống, giới hạn của khảo sát, danh mục nguồn | BRQ-S1-01 | Bắt buộc | 1 |
| BRQ-S1-14 | Mỗi số liệu trong báo cáo ghi: giá trị, nguồn (đường dẫn hoặc tên tài liệu), ngày lấy số liệu | BRQ-S1-01 | Bắt buộc | 1 |
| BRQ-S1-15 | Báo cáo phân biệt ba loại nội dung: số liệu từ nguồn, nhận định của tác tử suy từ nguồn, và phần chưa kiểm chứng. Mỗi nhận định ghi các nguồn làm căn cứ | BRQ-S1-01 | Bắt buộc | 1 |
| BRQ-S1-16 | Hệ thống kiểm tra từng đường dẫn nguồn còn truy cập được tại thời điểm nộp vào cổng và lưu kết quả kiểm tra | BRQ-S1-03 | Bắt buộc | 1 |
| BRQ-S1-17 | Người dùng đánh dấu một nguồn là "không dùng". Mọi số liệu và nhận định dựa trên nguồn đó được đánh dấu cần sửa | BRQ-S1-01 | Nên có | 1 |
| BRQ-S1-18 | BRD gồm các mục: tóm tắt điều hành, bối cảnh và vấn đề, tầm nhìn và mục tiêu BO, bên liên quan, phạm vi trong và ngoài, quy trình tổng quan, yêu cầu nghiệp vụ BRQ, ràng buộc, giả định, rủi ro, tiêu chí thành công, thuật ngữ, điểm mở, phê duyệt | BRQ-S1-02 | Bắt buộc | 1 |
| BRQ-S1-19 | Mỗi BO có chỉ số đo và ngưỡng, hoặc ghi rõ cách và thời điểm đặt ngưỡng | BRQ-S1-02 | Bắt buộc | 1 |
| BRQ-S1-20 | Mỗi BRQ dẫn về ít nhất một BO, có ưu tiên và pha | BRQ-S1-02 | Bắt buộc | 1 |
| BRQ-S1-21 | Mỗi nội dung trong BRD mang một trong ba trạng thái: đã xác nhận, đề xuất, chờ xác nhận kèm số điểm mở | BRQ-S1-03 | Bắt buộc | 1 |
| BRQ-S1-22 | Màn hình điểm mở liệt kê từng điểm với phương án, khuyến nghị và mức chặn. Chủ sản phẩm chọn phương án trên màn hình; hệ thống cập nhật BRD và bảng thay đổi | BRQ-S1-03 | Bắt buộc | 1 |
| BRQ-S1-23 | Business case gồm: chi phí dự kiến, lợi ích dự kiến, giả định tính toán. Mỗi con số ghi nguồn hoặc ghi là ước tính của người dùng | BRQ-S1-01 | Nên có | 1 |
| BRQ-S1-24 | Với BRD lớn, hệ thống cho tách thành BRD tổng quan và các BRD chi tiết; mã BRQ chi tiết dẫn về BRQ cha | BRQ-S1-02 | Nên có | 1 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S1-01 | Số liệu phải có nguồn | KHI một số liệu trong báo cáo thị trường hoặc BRD không có nguồn và ngày lấy THÌ CHK-S1-01 không đạt. NGOẠI LỆ: con số do chủ sản phẩm nêu, được ghi nguồn là "chủ sản phẩm" kèm ngày | Tác tử không được tự đặt con số |
| BR-S1-02 | Không tự đặt ngưỡng | KHI chưa có số liệu nền cho một chỉ số THÌ ngưỡng ghi cách và thời điểm đặt, không ghi con số | Áp dụng cho bảng BO |
| BR-S1-03 | Điểm mở chặn | KHI còn điểm mở ở mức "Chặn SRS" chưa có quyết định THÌ CHK-S1-06 không đạt | Điểm mở mức khác không chặn cổng 1 |
| BR-S1-04 | Quyết định sau thay quyết định trước | KHI chủ sản phẩm trả lời lại một điểm đã quyết định THÌ câu trả lời sau có hiệu lực, và bảng thay đổi ghi cả giá trị cũ và mới | Nếu BRD đã ký thì phải qua CR theo BR-COR-06 |
| BR-S1-05 | Tuổi của số liệu | KHI ngày lấy số liệu cách ngày nộp vào cổng quá số ngày cấu hình THÌ số liệu bị gắn cờ cho người ký | Số ngày mặc định 90 (đề xuất); loại Gắn cờ, không chặn |

## 7. Cổng 1

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S1-01 | Mọi số liệu có nguồn và ngày lấy | Chặn |
| CHK-S1-02 | Mọi đường dẫn nguồn truy cập được tại lần kiểm tra gần nhất | Chặn |
| CHK-S1-03 | Mọi BO có chỉ số đo, và có ngưỡng hoặc cách đặt ngưỡng | Chặn |
| CHK-S1-04 | Mọi BRQ dẫn về ít nhất một BO; mọi BO có ít nhất một BRQ | Chặn |
| CHK-S1-05 | Mọi BRQ có ưu tiên và pha | Chặn |
| CHK-S1-06 | Không còn điểm mở mức "Chặn SRS" chưa quyết định | Chặn |
| CHK-S1-07 | Mục phạm vi có cả phần trong phạm vi và ngoài phạm vi | Chặn |
| CHK-S1-08 | Số liệu quá tuổi theo BR-S1-05 | Gắn cờ |
| CHK-S1-09 | Nhận định trong BRD không khớp với số liệu được dẫn (do tác tử review đánh giá) | Gắn cờ |
| CHK-S1-10 | Số nguồn, số nhận định, số điểm mở còn lại | Thống kê |

Người ký: chủ sản phẩm và đơn vị nghiệp vụ. Người ký kiểm tra nguồn của các số liệu làm căn cứ cho BO.

## 8. Màn hình cần có

Phiếu ý tưởng; hỏi đáp làm rõ; báo cáo thị trường kèm danh mục nguồn và trạng thái từng nguồn; trình soạn BRD; bảng BO và BRQ; danh sách điểm mở và quyết định; cổng 1.

## 9. Tiêu chí nghiệm thu

1. Từ một phiếu ý tưởng của dự án mẫu, hệ thống tạo được báo cáo thị trường và BRD đủ các mục ở BRQ-S1-13 và BRQ-S1-18.
2. BRD có cài sẵn 1 số liệu không nguồn, 1 BO không có chỉ số đo và 1 BRQ không dẫn về BO bị cổng 1 chặn với đúng 3 vi phạm.
3. Một đường dẫn nguồn không truy cập được làm CHK-S1-02 không đạt.
4. Chọn phương án cho một điểm mở trên web làm BRD tăng phiên bản và có dòng mới trong bảng thay đổi.
5. BRD xuất được ra DOCX và HTML ở hai ngôn ngữ theo BRD-00.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Giả định | Tác tử có công cụ tìm kiếm và đọc trang web công khai thông qua kết nối Claude |
| Hệ quả của quyết định 14 | Vì dự án mẫu là SDLC Studio, bản nghiên cứu ngày 28/11/2026 và BRD tổng quan bản 0.3 là đáp án tham chiếu của giai đoạn 1 |
| Rủi ro | Mô hình bịa nguồn hoặc dẫn nguồn không chứa số liệu được nêu. Xử lý: CHK-S1-02 kiểm tra đường dẫn; CHK-S1-09 gắn cờ; người ký kiểm tra nguồn của các BO |
| Rủi ro | Nguồn truy cập được nhưng nội dung đã đổi sau ngày lấy. Xử lý: lưu bản chụp nội dung nguồn tại ngày lấy (Điểm mở 01-1) |
| Điểm mở 01-1 | Có lưu bản chụp nội dung nguồn vào repo hay không. Cần xem xét bản quyền nội dung của nguồn. Khuyến nghị: chỉ lưu đoạn trích ngắn chứa số liệu |
| Điểm mở 01-2 | Business case có bắt buộc hay không. Khuyến nghị: không bắt buộc ở pha 1 |
