---
sdlc: 1
id: BRD-02
type: BRD
stage: 1
title: "BRD-02. Giai đoạn 2: phân tích nghiệp vụ và SRS"
language: vi
version: "1.1"
parent: BRD-SDLC-STUDIO
---
# BRD-02. Giai đoạn 2: phân tích nghiệp vụ và SRS

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-02 |
| Phiên bản | 1.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S2-01, BRQ-S2-02 |
| Mục tiêu liên quan | BO-01, BO-02, BO-03, BO-04 |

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

Giai đoạn 2 chuyển BRD đã ký thành SRS đủ chi tiết để thiết kế, lập trình và kiểm thử. Đây là giai đoạn có tài sản sẵn: bộ skill SRS của chủ sản phẩm (quy ước, viết từng mục, quy tắc nghiệp vụ, màn hình, API, sơ đồ, truy vết, quản lý thay đổi, xuất bản).

Trong phạm vi: phân tích BRD, mô tả quy trình, use case, yêu cầu chức năng, quy tắc nghiệp vụ, yêu cầu phi chức năng, đặc tả màn hình và wireframe, đặc tả API, mã lỗi, ma trận truy vết, cổng 2.

Ngoài phạm vi: thiết kế kiến trúc và dữ liệu (giai đoạn 3); thiết kế giao diện hoàn chỉnh và prototype (giai đoạn 4); bộ test case đầy đủ (giai đoạn 6).

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Chuyên viên phân tích nghiệp vụ (BA) | Điều khiển tác tử, rà soát, sửa SRS |
| Đơn vị nghiệp vụ | Trả lời câu hỏi nghiệp vụ, ký SRS |
| Trưởng nhóm BA | Ký SRS |
| Tác tử phân tích | Đánh giá BRD, soạn SRS theo từng mục |
| Tác tử review | Rà soát SRS trong phiên riêng |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | BRD ở trạng thái Đã ký | Bắt buộc |
| Đầu vào | Tài liệu hiện trạng do người dùng tải lên | Không bắt buộc |
| Đầu ra | Báo cáo đánh giá BRD | Danh sách chỗ thiếu, mâu thuẫn, câu hỏi cho nghiệp vụ |
| Đầu ra | SRS | Sinh mã FR, BR, NFR, UC, SCR, API, EVT, ERR |
| Đầu ra | Tệp đặc tả API | XLSX |
| Đầu ra | Ma trận truy vết BO, BRQ tới FR, BR, SCR, API | XLSX và HTML |

## 4. Quy trình nghiệp vụ

1. Tác tử đánh giá BRD và lập báo cáo: BRQ chưa đủ thông tin để viết FR, chỗ mâu thuẫn, câu hỏi cho nghiệp vụ.
2. BA trả lời câu hỏi hoặc ghi thành điểm mở của SRS. Câu hỏi chỉ ra lỗi của BRD được chuyển thành CR trên BRD.
3. Tác tử lập bảng phạm vi theo giai đoạn và danh sách chức năng. BA duyệt danh sách trước khi viết chi tiết.
4. Tác tử soạn SRS theo từng mục: quy trình và sơ đồ, use case, FR, BR kèm ví dụ số, NFR, màn hình, API, mã lỗi.
5. BA rà soát từng mục trên web. Hệ thống chạy kiểm tra truy vết sau mỗi lần lưu.
6. Nộp vào cổng 2 theo quy trình 4.1 của BRD-00.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S2-11 | Hệ thống lập báo cáo đánh giá BRD trước khi viết SRS, gồm danh sách BRQ thiếu thông tin, mâu thuẫn và câu hỏi cho nghiệp vụ | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-12 | Từ một câu hỏi chỉ ra lỗi của BRD, người dùng tạo CR trên BRD bằng một thao tác | BRQ-S2-01 | Nên có | 1 |
| BRQ-S2-13 | SRS có bảng phạm vi theo giai đoạn triển khai và danh sách chức năng; mọi FR và UC dẫn về bảng này | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-14 | Mỗi FR có: mã, phát biểu một ý với chủ thể và động từ rõ, BRQ nguồn, giai đoạn triển khai, ưu tiên | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-15 | Mỗi BR có đủ: phạm vi áp dụng, điều kiện KHI, hành vi THÌ, NGOẠI LỆ. BR có công thức phải có ví dụ số | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-16 | Hệ thống tính lại ví dụ số của từng BR có công thức và so với kết quả ghi trong SRS | BRQ-S2-02 | Bắt buộc | 1 |
| BRQ-S2-17 | Mỗi NFR có chỉ tiêu đo được và cách kiểm chứng. Con số chưa chốt ghi "(đề xuất)" và nằm trong điểm mở | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-18 | Mỗi màn hình SCR có: mục đích, FR liên quan, wireframe, bảng trường (tên, kiểu, bắt buộc, quy tắc kiểm tra), phân quyền, trạng thái, thông báo | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-19 | Mỗi API có: mục đích, FR liên quan, bảng đầu vào và đầu ra, mã lỗi, quy định gọi lặp, thời gian chờ và gọi lại, ví dụ dữ liệu. Hệ thống xuất tệp đặc tả API ra XLSX | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-20 | Mỗi mã lỗi ERR có: điều kiện phát sinh, thông báo cho người dùng, phản ứng của hệ thống, hành động khuyến nghị | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-21 | Hệ thống vẽ sơ đồ quy trình, tuần tự, trạng thái và use case từ mô tả trong SRS, hiển thị trên web và chèn vào bản xuất | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-22 | Người dùng yêu cầu tác tử viết lại một mục. Tác tử chỉ sửa mục đó và các mục có mã tham chiếu trực tiếp tới nó | BRQ-S2-01 | Bắt buộc | 1 |
| BRQ-S2-23 | Hệ thống quét từ mơ hồ theo danh mục của gói miền và chỉ ra từng vị trí kèm gợi ý viết lại bằng chỉ tiêu đo được | BRQ-S2-02 | Bắt buộc | 1 |
| BRQ-S2-24 | Gói giai đoạn 2 tái sử dụng bộ skill SRS sẵn có, sau khi thay template ngân hàng nội bộ bằng template tự xây | BRQ-S2-01 | Bắt buộc | 0 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S2-01 | Phủ BRQ | KHI một BRQ ở mức Bắt buộc thuộc phạm vi của SRS không có FR nào dẫn về THÌ CHK-S2-01 không đạt. NGOẠI LỆ: BRQ được ghi "Không áp dụng" kèm lý do trong SRS | Qua BRQ, mọi BO có FR |
| BR-S2-02 | Ví dụ số | KHI kết quả tính lại của một ví dụ số khác kết quả ghi trong SRS THÌ CHK-S2-05 không đạt | Chênh lệch cho phép là 0 |
| BR-S2-03 | NFR đo được | KHI một NFR không có chỉ tiêu bằng số và đơn vị, và cũng không nằm trong điểm mở THÌ CHK-S2-04 không đạt | |
| BR-S2-04 | Màn hình và API nối về FR | KHI một SCR, API hoặc EVT không dẫn về FR nào THÌ CHK-S2-03 không đạt | |
| BR-S2-05 | Sửa BRD từ giai đoạn 2 | KHI phân tích phát hiện BRD sai hoặc thiếu THÌ không sửa trực tiếp BRD; tạo CR theo BR-COR-06 | Giữ hiệu lực chữ ký của BRD |
| BR-S2-06 | Phiên bản | KHI thêm, sửa, bỏ nội dung THÌ tăng số thứ hai của phiên bản. KHI đổi kiến trúc hoặc phạm vi lớn đã được duyệt THÌ tăng số đầu | Theo quy ước của bộ skill SRS |

## 7. Cổng 2

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11 (CHK-COR-09 là loại Chặn ở cổng này):

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S2-01 | Mọi BRQ Bắt buộc trong phạm vi có ít nhất một FR | Chặn |
| CHK-S2-02 | Mọi FR có BRQ nguồn, giai đoạn triển khai và ưu tiên | Chặn |
| CHK-S2-03 | Mọi SCR, API, EVT dẫn về ít nhất một FR | Chặn |
| CHK-S2-04 | Mọi NFR có chỉ tiêu đo được hoặc nằm trong điểm mở | Chặn |
| CHK-S2-05 | Mọi ví dụ số tính lại khớp | Chặn |
| CHK-S2-06 | Mọi BR có đủ phạm vi, KHI, THÌ | Chặn |
| CHK-S2-07 | Mọi mã lỗi được SCR hoặc API tham chiếu đều có trong bảng ERR | Chặn |
| CHK-S2-08 | Mọi trường của SCR có kiểu và quy tắc kiểm tra | Chặn |
| CHK-S2-09 | FR có hơn một ý hoặc không kiểm chứng được (do tác tử review đánh giá) | Gắn cờ |
| CHK-S2-10 | Trường hợp biên của BR chưa được mô tả (do tác tử review đánh giá) | Gắn cờ |
| CHK-S2-11 | Số FR, BR, NFR, SCR, API; số điểm mở | Thống kê |

Người ký: trưởng nhóm BA và đơn vị nghiệp vụ.

## 8. Màn hình cần có

Báo cáo đánh giá BRD và hỏi đáp; bảng phạm vi và danh sách chức năng; trình soạn SRS theo mục; bảng FR, BR, NFR; trình xem màn hình và wireframe; bảng API; trình xem sơ đồ; kết quả quét từ mơ hồ và ví dụ số; cổng 2.

## 9. Tiêu chí nghiệm thu

1. Từ BRD đã ký của dự án mẫu, hệ thống tạo SRS có đủ các loại mục ở BRQ-S2-13 đến BRQ-S2-21.
2. Truy vết từ BO qua BRQ tới FR của dự án mẫu đạt 100 %.
3. SRS có cài sẵn 1 BRQ không có FR, 1 NFR không có chỉ tiêu, 1 ví dụ số sai và 1 từ mơ hồ bị cổng 2 chặn với đúng 4 vi phạm.
4. Yêu cầu viết lại một FR không làm đổi nội dung của các mục không tham chiếu tới FR đó.
5. SRS xuất được ra DOCX và HTML ở hai ngôn ngữ; tệp đặc tả API xuất được ra XLSX.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Giả định | Bộ skill SRS sẵn có được phép phát hành mã nguồn mở sau khi thay template (GD-04 của BRD tổng quan) |
| Hệ quả của quyết định 14 | Vì dự án mẫu là SDLC Studio, SRS của chính SDLC Studio là sản phẩm đầu tiên của giai đoạn này |
| Rủi ro | SRS dài vượt giới hạn ngữ cảnh của mô hình, làm tác tử bỏ sót hoặc sinh mâu thuẫn giữa các mục. Xử lý: soạn theo từng mục (bước 4), kiểm tra truy vết sau mỗi lần lưu |
| Rủi ro | Template tự xây lệch khỏi thói quen của tổ chức mục tiêu kế tiếp. Xử lý: template nằm trong gói miền, thay được mà không đổi lõi |
| Điểm mở 02-1 | Wireframe ở giai đoạn 2 dừng ở mức nào để không trùng với giai đoạn 4. Khuyến nghị: giai đoạn 2 chỉ có bố cục và danh sách trường; giai đoạn 4 làm giao diện hoàn chỉnh và prototype |
| Điểm mở 02-2 | Bộ template SRS tự xây giữ cấu trúc mục của template ngân hàng đang dùng hay thiết kế lại. Khuyến nghị: giữ cấu trúc mục, viết lại nội dung mẫu |
