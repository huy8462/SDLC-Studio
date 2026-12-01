---
sdlc: 1
id: BRD-03
type: BRD
stage: 1
title: "BRD-03. Giai đoạn 3: đánh giá kỹ thuật, TSD và DDD"
language: vi
version: "1.1"
parent: BRD-SDLC-STUDIO
---
# BRD-03. Giai đoạn 3: đánh giá kỹ thuật, TSD và DDD

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-03 |
| Phiên bản | 1.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S3-01 đến BRQ-S3-03 |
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

Giai đoạn 3 chuyển SRS đã ký thành hai tài liệu kỹ thuật. TSD (Techspec document) trả lời câu hỏi xây hệ thống bằng kiến trúc và công nghệ nào, vì sao. DDD (Detail design document) mô tả thiết kế đủ chi tiết để lập trình: dữ liệu, API, luồng xử lý, trạng thái.

Trong phạm vi: đánh giá phương án kỹ thuật, kiến trúc, quyết định kiến trúc, lựa chọn công nghệ, mô hình dữ liệu, đặc tả API chi tiết, sơ đồ tuần tự và trạng thái, mô hình mối đe dọa, cổng 3.

Ngoài phạm vi: viết mã nguồn; dựng hạ tầng thật (giai đoạn 7); thiết kế giao diện (giai đoạn 4).

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Kiến trúc sư | Điều khiển tác tử, chọn phương án, ký TSD và DDD |
| An toàn thông tin | Rà soát mô hình mối đe dọa, ký TSD |
| Trưởng nhóm kỹ thuật | Rà soát tính khả thi của DDD |
| Tác tử kiến trúc | Đề xuất phương án, soạn TSD |
| Tác tử thiết kế chi tiết | Soạn DDD |
| Tác tử review | Rà soát trong phiên riêng |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | SRS ở trạng thái Đã ký | Bắt buộc |
| Đầu vào | Ràng buộc kỹ thuật của tổ chức | Do người dùng nhập: công nghệ bắt buộc, công nghệ cấm, hạ tầng sẵn có |
| Đầu vào | Mã nguồn hiện có | Với hệ thống đang chạy; không bắt buộc |
| Đầu ra | TSD | Sinh mã CMP, ADR |
| Đầu ra | DDD | Mô hình dữ liệu, đặc tả API dạng máy đọc được, sơ đồ |
| Đầu ra | Mô hình mối đe dọa | Mục của TSD |
| Đầu ra | Bảng gán FR, NFR vào thành phần | Phần của ma trận truy vết |

## 4. Quy trình nghiệp vụ

1. Người dùng nhập ràng buộc kỹ thuật.
2. Tác tử kiến trúc nêu từ 2 đến 3 phương án kiến trúc, mỗi phương án có ưu điểm, nhược điểm và mức đáp ứng từng NFR.
3. Kiến trúc sư chọn phương án. Mỗi lựa chọn được ghi thành một ADR gồm bối cảnh, quyết định, phương án đã loại, hệ quả.
4. Tác tử soạn TSD: sơ đồ kiến trúc theo các mức ngữ cảnh, khối triển khai và thành phần; danh sách CMP; công nghệ; mô hình mối đe dọa.
5. Tác tử gán từng FR và NFR vào CMP.
6. Tác tử soạn DDD theo từng CMP: mô hình dữ liệu, đặc tả API chi tiết, sơ đồ tuần tự cho từng use case, sơ đồ trạng thái cho từng đối tượng có vòng đời.
7. Nộp TSD và DDD vào cổng 3 theo quy trình 4.1 của BRD-00.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S3-11 | Người dùng nhập ràng buộc kỹ thuật thành danh sách có cấu trúc: bắt buộc dùng, không được dùng, sẵn có | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-12 | Hệ thống nêu tối thiểu 2 phương án kiến trúc và bảng so sánh mức đáp ứng từng NFR của SRS | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-13 | Mỗi quyết định kiến trúc ghi thành một ADR có mã, trạng thái (Đề xuất, Đã chọn, Bị thay thế), bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-14 | TSD có sơ đồ kiến trúc ở 3 mức: ngữ cảnh hệ thống, khối triển khai, thành phần. Mỗi thành phần có mã CMP và trách nhiệm | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-15 | Mỗi công nghệ được chọn ghi: tên, phiên bản, giấy phép, lý do chọn, ADR liên quan | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-16 | Hệ thống lập bảng gán mỗi FR và NFR vào ít nhất một CMP | BRQ-S3-03 | Bắt buộc | 2 |
| BRQ-S3-17 | DDD có mô hình dữ liệu gồm thực thể, thuộc tính, kiểu, ràng buộc, quan hệ, và sơ đồ quan hệ thực thể | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-18 | DDD có đặc tả API chi tiết ở định dạng máy đọc được. Mỗi API của SRS ứng với ít nhất một điểm cuối trong đặc tả | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-19 | Hệ thống đối chiếu đặc tả API chi tiết với đặc tả API của SRS về tên trường, kiểu, tính bắt buộc và mã lỗi | BRQ-S3-03 | Bắt buộc | 2 |
| BRQ-S3-20 | DDD có sơ đồ tuần tự cho mỗi UC và sơ đồ trạng thái cho mỗi đối tượng có trạng thái nêu trong SRS | BRQ-S3-01 | Bắt buộc | 2 |
| BRQ-S3-21 | Mô hình mối đe dọa liệt kê tài sản, ranh giới tin cậy, mối đe dọa và biện pháp. Mỗi biện pháp dẫn về một NFR bảo mật hoặc một CMP | BRQ-S3-02 | Nên có | 2 |
| BRQ-S3-22 | Với hệ thống đang chạy, tác tử đọc mã nguồn hiện có và ghi kiến trúc hiện trạng trước khi đề xuất thay đổi | BRQ-S3-01 | Nên có | 2 |
| BRQ-S3-23 | Khi phát hiện SRS thiếu hoặc không khả thi về kỹ thuật, người dùng tạo CR trên SRS từ màn hình giai đoạn 3 | BRQ-S3-01 | Bắt buộc | 2 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S3-01 | Phủ yêu cầu | KHI một FR hoặc NFR thuộc giai đoạn triển khai hiện tại không được gán vào CMP nào THÌ CHK-S3-01 không đạt | |
| BR-S3-02 | Thành phần có lý do tồn tại | KHI một CMP không có FR hoặc NFR nào gán vào THÌ CHK-S3-02 không đạt. NGOẠI LỆ: CMP hạ tầng dùng chung được đánh dấu rõ và có ADR giải thích | |
| BR-S3-03 | Khớp API | KHI đặc tả API chi tiết khác đặc tả API của SRS về tên trường, kiểu, tính bắt buộc hoặc mã lỗi THÌ CHK-S3-04 không đạt | Muốn khác phải sửa SRS qua CR |
| BR-S3-04 | Quyết định có ghi nhận | KHI TSD nêu một công nghệ mà không có ADR liên quan THÌ CHK-S3-05 không đạt | |
| BR-S3-05 | NFR có phương án | KHI một NFR không được ADR hoặc CMP nào nêu cách đáp ứng THÌ CHK-S3-06 không đạt | |
| BR-S3-06 | Ràng buộc kỹ thuật | KHI TSD dùng một công nghệ thuộc danh sách "không được dùng" THÌ CHK-S3-07 không đạt | |

## 7. Cổng 3

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S3-01 | Mọi FR, NFR của giai đoạn triển khai hiện tại gán vào ít nhất một CMP | Chặn |
| CHK-S3-02 | Mọi CMP có FR hoặc NFR, hoặc là CMP hạ tầng có ADR | Chặn |
| CHK-S3-03 | Đặc tả API chi tiết hợp lệ theo bộ quy tắc kiểm tra định dạng | Chặn |
| CHK-S3-04 | Đặc tả API chi tiết khớp đặc tả API của SRS | Chặn |
| CHK-S3-05 | Mọi công nghệ có ADR, phiên bản và giấy phép | Chặn |
| CHK-S3-06 | Mọi NFR có ADR hoặc CMP nêu cách đáp ứng | Chặn |
| CHK-S3-07 | Không dùng công nghệ thuộc danh sách không được dùng | Chặn |
| CHK-S3-08 | Mọi UC có sơ đồ tuần tự; mọi đối tượng có trạng thái trong SRS có sơ đồ trạng thái | Chặn |
| CHK-S3-09 | Mọi thực thể dữ liệu được ít nhất một API hoặc CMP sử dụng | Chặn |
| CHK-S3-10 | Mối đe dọa chưa có biện pháp | Gắn cờ |
| CHK-S3-11 | Phương án không đáp ứng được ngưỡng NFR theo đánh giá của tác tử review | Gắn cờ |
| CHK-S3-12 | Số CMP, ADR, thực thể, điểm cuối API | Thống kê |

Người ký: kiến trúc sư ký TSD và DDD; an toàn thông tin ký TSD.

## 8. Màn hình cần có

Ràng buộc kỹ thuật; so sánh phương án kiến trúc; danh sách và chi tiết ADR; trình xem sơ đồ kiến trúc; bảng gán FR, NFR vào CMP; trình xem mô hình dữ liệu; trình xem đặc tả API và kết quả đối chiếu với SRS; mô hình mối đe dọa; cổng 3.

## 9. Tiêu chí nghiệm thu

1. Từ SRS đã ký của dự án mẫu, hệ thống tạo TSD và DDD có đủ nội dung ở BRQ-S3-13 đến BRQ-S3-20.
2. 100 % FR và NFR của dự án mẫu được gán vào CMP.
3. DDD có cài sẵn 1 trường API khác kiểu so với SRS, 1 FR chưa gán CMP và 1 công nghệ không có ADR bị cổng 3 chặn với đúng 3 vi phạm.
4. Một CR đổi một API trong SRS mở lại cổng 3 và liệt kê đúng điểm cuối, sơ đồ tuần tự bị ảnh hưởng.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Hệ quả của quyết định 14 | Vì dự án mẫu là SDLC Studio, TSD của SDLC Studio sẽ quyết định các điểm mở kỹ thuật đã nêu ở BRD-00: định dạng tệp nguồn, cách kết nối Claude theo thuê bao và API |
| Rủi ro | Tác tử đề xuất công nghệ theo thói quen của mô hình thay vì theo NFR. Xử lý: BRQ-S3-12 buộc so sánh theo từng NFR; BR-S3-04 buộc có ADR |
| Rủi ro | DDD quá chi tiết, trùng với mã nguồn và lệch khi mã đổi. Xử lý: đặc tả API và mô hình dữ liệu ở định dạng máy đọc được để giai đoạn 5 kiểm tra tự động |
| Điểm mở 03-1 | Giai đoạn 3 và giai đoạn 4 chạy song song sau cổng 2 hay tuần tự. BRD tổng quan vẽ song song. Khuyến nghị: song song, vì đội một người vẫn được lợi khi tác tử chạy đồng thời |
| Điểm mở 03-2 | Mô hình mối đe dọa là Nên có hay Bắt buộc. Khuyến nghị: Bắt buộc với dự án mức rủi ro Cao |
