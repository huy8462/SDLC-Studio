---
sdlc: 1
id: BRD-05
type: BRD
stage: 1
title: "BRD-05. Giai đoạn 5: lập trình backend, frontend, tích hợp, API, database"
language: vi
version: "1.2"
parent: BRD-SDLC-STUDIO
---
# BRD-05. Giai đoạn 5: lập trình backend, frontend, tích hợp, API, database

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-05 |
| Phiên bản | 1.2 |
| Trạng thái | Bản 1.0 đã duyệt ngày 29/11/2026. Bản 1.1 bổ sung kế hoạch triển khai chi tiết theo yêu cầu thay đổi số 3, chủ sản phẩm đã duyệt phần thay đổi ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S5-01 đến BRQ-S5-03 |
| Mục tiêu liên quan | BO-01, BO-03, BO-04 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chi tiết hóa BRD tổng quan | 0.1 |
| 0.1 | 28/11/2026 | Phần đầu tài liệu, mục 10 | Chuyển hai giả định (dự án mẫu là chính SDLC Studio; nền tảng web tự cài trên máy của chủ sản phẩm) thành quyết định đã chốt | Chủ sản phẩm chốt quyết định 14 và 17 của BRD tổng quan | 0.2 |
| 0.2 | 29/11/2026 | Phần đầu tài liệu | Ghi nhận chủ sản phẩm duyệt tài liệu. Nội dung không đổi so với bản 0.2 | Chủ sản phẩm chốt bộ BRD | 1.0 |
| 1.0 | 29/11/2026 | Mục 1 đến 10 | Yêu cầu thay đổi số 3: nâng kế hoạch công việc của đợt thành kế hoạch triển khai chi tiết. Thêm BRQ-S5-25 đến BRQ-S5-29, BR-S5-08, BR-S5-09, CHK-S5-13, CHK-S5-14, điểm mở 05-4; sửa CHK-S5-12 (thêm một số thống kê), quy trình bước 1 đến 3, đầu ra, màn hình, tiêu chí nghiệm thu 5 và 6. Các mã đã có giữ nguyên nội dung | Chủ sản phẩm yêu cầu bổ sung kế hoạch triển khai chi tiết ở giai đoạn 5 | 1.1 |
| 1.1 | 30/11/2026 | Phần đầu tài liệu | Thêm tài liệu cha BRD-SDLC-STUDIO để CHK-S1-07 đọc phạm vi từ BRD tổng quan | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 1.2 |

Chủ sản phẩm đã duyệt tài liệu này ở bản 1.0; phần bổ sung của bản 1.1 được duyệt ngày 29/11/2026. Các điểm mở riêng ở mục 10 chưa được quyết định từng điểm; khuyến nghị đi kèm là phương án mặc định cho tới khi có quyết định khác. Các năng lực dùng chung theo BRD-00. Mã yêu cầu chi tiết đánh từ số 11; cột "Cha" ghi mã ở BRD tổng quan.

---

## 1. Mục đích và phạm vi

Giai đoạn 5 chuyển thiết kế đã ký thành mã nguồn chạy được. SDLC Studio không tự xây tác tử lập trình. Giai đoạn này điều phối tác tử code chạy trên Claude, cấp cho nó đúng tài liệu, và giữ liên kết giữa mã nguồn với yêu cầu.

Trong phạm vi: lập kế hoạch triển khai chi tiết (kế hoạch công việc của đợt), giao việc cho tác tử code, theo dõi thay đổi mã nguồn theo mã yêu cầu, review mã, kiểm tra tự động, cổng 5.

Ngoài phạm vi: tự xây tác tử lập trình; thay thế công cụ quản lý mã nguồn và CI; kiểm thử tích hợp và chấp nhận (giai đoạn 6); triển khai lên môi trường thật (giai đoạn 7).

Kế hoạch triển khai chi tiết là kế hoạch công việc của một đợt lập trình: nó nêu làm gì, theo thứ tự nào, ở lớp nào (cơ sở dữ liệu, backend, API, frontend, tích hợp) và từng công việc được làm qua những bước nào, trước khi tác tử code viết dòng mã đầu tiên. Trong bộ tài liệu này, "triển khai" trong tên kế hoạch là việc hiện thực thiết kế thành mã nguồn, khác với việc triển khai lên môi trường của giai đoạn 7. "Kế hoạch công việc" và "kế hoạch" ở các mục dưới chỉ cùng một kế hoạch này.

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Trưởng nhóm kỹ thuật | Rà và duyệt kế hoạch triển khai chi tiết và các bản sửa đổi của nó, review thay đổi, ký cổng 5 |
| Lập trình viên | Giao việc cho tác tử, sửa mã, xử lý kiểm tra không đạt |
| Tác tử lập kế hoạch | Soạn kế hoạch triển khai chi tiết: cách tiếp cận, thứ tự xây theo lớp, các TSK và bước thực hiện của từng TSK |
| Tác tử code | Viết mã, migration, unit test theo từng TSK |
| Tác tử review | Rà soát thay đổi mã trong phiên riêng |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | TSD, DDD ở trạng thái Đã ký | Bắt buộc |
| Đầu vào | Thiết kế giao diện và bộ quy chuẩn ở trạng thái Đã ký | Bắt buộc khi dự án có giao diện |
| Đầu vào | SRS ở trạng thái Đã ký | Để tra FR, BR, ERR |
| Đầu vào | Lỗi DEF từ giai đoạn 6 | Khi sửa lỗi |
| Đầu ra | Kế hoạch triển khai chi tiết (kế hoạch công việc của đợt) | Sinh mã TSK. Gồm: phạm vi của đợt, cách tiếp cận, thứ tự xây theo lớp, các mốc, bảng TSK, bước thực hiện của từng TSK, bảng phủ thiết kế, rủi ro và giả định |
| Đầu ra | Mã nguồn, migration cơ sở dữ liệu, unit test | Trong repo của dự án |
| Đầu ra | Bản ghi thay đổi mã nguồn theo TSK | Mỗi thay đổi ghi mã TSK và mã FR hoặc DEF |
| Đầu ra | Báo cáo kiểm tra | Build, unit test, quy chuẩn mã, quét bảo mật, hợp đồng API |

## 4. Quy trình nghiệp vụ

1. Tác tử lập kế hoạch soạn kế hoạch triển khai chi tiết của đợt từ DDD: cách tiếp cận, thứ tự xây theo lớp, các mốc, rủi ro, và các TSK. Mỗi TSK có phạm vi, lớp, CMP, FR liên quan, mục thiết kế phải hiện thực, TSK phụ thuộc, các bước thực hiện và điều kiện hoàn thành.
2. Trưởng nhóm kỹ thuật rà bảng phủ thiết kế, sửa thứ tự, phạm vi và bước thực hiện, rồi duyệt kế hoạch. Sau khi duyệt, muốn đổi kế hoạch thì lập bản sửa đổi có lý do và duyệt lại.
3. Với mỗi TSK, hệ thống giao cho tác tử code các bước thực hiện của TSK và một gói ngữ cảnh gồm đúng các mục liên quan của SRS, DDD và thiết kế giao diện.
4. Tác tử code làm việc trên một nhánh riêng của TSK: viết test trước, viết mã, chạy kiểm tra cục bộ.
5. Hệ thống chạy các kiểm tra của TSK. Tác tử review rà soát thay đổi trong phiên riêng.
6. Lập trình viên xem thay đổi, kết quả kiểm tra, điểm gắn cờ, rồi nhận hoặc trả lại.
7. Khi mọi TSK của đợt đã được nhận, nộp vào cổng 5 theo quy trình 4.1 của BRD-00.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S5-11 | Hệ thống tách DDD thành danh sách TSK. Mỗi TSK có: mã, mô tả, CMP, FR liên quan, TSK phụ thuộc, điều kiện hoàn thành | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-12 | Người dùng sửa, gộp, tách, sắp lại TSK trên web trước khi duyệt kế hoạch | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-13 | Với mỗi TSK, hệ thống lập gói ngữ cảnh gồm các mục của SRS, DDD, thiết kế giao diện mà TSK tham chiếu, và hiển thị gói này cho người dùng | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-14 | Hệ thống giao TSK cho tác tử code chạy trên Claude và hiển thị tiến độ. Người dùng dừng được tác tử | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-15 | Mỗi TSK làm trên một nhánh riêng. Thay đổi của TSK chỉ vào nhánh chính sau khi lập trình viên nhận | BRQ-S5-02 | Bắt buộc | 3 |
| BRQ-S5-16 | Mỗi commit và mỗi yêu cầu gộp nhánh ghi mã TSK và ít nhất một mã FR hoặc DEF | BRQ-S5-02 | Bắt buộc | 3 |
| BRQ-S5-17 | Tác tử code viết unit test cho mỗi BR mà TSK thực hiện; tên hoặc chú thích của test ghi mã BR | BRQ-S5-02 | Bắt buộc | 3 |
| BRQ-S5-18 | Hệ thống chạy kiểm tra hợp đồng API: đối chiếu API thực tế của mã nguồn với đặc tả API trong DDD | BRQ-S5-03 | Bắt buộc | 3 |
| BRQ-S5-19 | Hệ thống đối chiếu migration cơ sở dữ liệu với mô hình dữ liệu trong DDD | BRQ-S5-03 | Bắt buộc | 3 |
| BRQ-S5-20 | Hệ thống chạy quét mã tĩnh về bảo mật, quét thông tin bí mật và quét lỗ hổng của thư viện phụ thuộc bằng công cụ do dự án cấu hình | BRQ-S5-03 | Bắt buộc | 3 |
| BRQ-S5-21 | Màn hình TSK hiển thị: trạng thái, thay đổi mã, kết quả từng kiểm tra, điểm gắn cờ của review | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-22 | Màn hình truy vết hiển thị cho mỗi FR: các TSK, các tệp mã nguồn đã đổi, các unit test | BRQ-S5-02 | Bắt buộc | 3 |
| BRQ-S5-23 | Khi lập trình phát hiện thiết kế sai hoặc thiếu, người dùng tạo CR trên DDD hoặc SRS từ màn hình TSK | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-24 | Giao diện của sản phẩm dùng lại bộ quy chuẩn giao diện của giai đoạn 4 | BRQ-S5-01 | Nên có | 3 |
| BRQ-S5-25 | Kế hoạch công việc của đợt là một kế hoạch triển khai chi tiết. Ngoài danh sách TSK, kế hoạch có: phạm vi của đợt (FR, DEF), cách tiếp cận, thứ tự xây theo lớp (cơ sở dữ liệu, backend, API, frontend, tích hợp), các mốc, rủi ro và giả định, và phiên bản của các tài liệu thiết kế mà kế hoạch dựa vào | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-26 | Mỗi TSK ghi thêm: lớp, mốc, các mục thiết kế phải hiện thực (thực thể dữ liệu, điểm cuối API, màn hình, tích hợp) và các bước thực hiện. Mỗi bước nêu việc làm, tệp dự kiến tạo hoặc sửa, test phải viết và cách kiểm tra bước đó xong. Tác tử code nhận các bước này khi được giao TSK | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-27 | Trước khi duyệt, hệ thống đối chiếu kế hoạch với thiết kế và hiển thị các mục thiết kế của đợt (thực thể dữ liệu, điểm cuối API, màn hình, tích hợp) chưa có TSK nào hiện thực | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-28 | Sau khi kế hoạch được duyệt, người dùng đổi kế hoạch bằng một bản sửa đổi có lý do và được duyệt lại; TSK đã nhận không bị đổi. Khi tài liệu thiết kế mà kế hoạch dựa vào thay đổi qua CR, hệ thống đánh dấu các TSK chưa nhận bị ảnh hưởng để rà lại trước khi giao | BRQ-S5-01 | Bắt buộc | 3 |
| BRQ-S5-29 | Màn hình kế hoạch hiển thị tiến độ của đợt theo lớp và theo mốc: số TSK theo trạng thái, TSK đang chờ TSK phụ thuộc, TSK cần rà lại | BRQ-S5-01 | Nên có | 3 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S5-01 | Thay đổi phải có nguồn | KHI một commit trên nhánh chính không ghi mã TSK và mã FR hoặc DEF THÌ CHK-S5-01 không đạt. NGOẠI LỆ: commit chỉ đổi tài liệu của SDLC Studio trong repo | |
| BR-S5-02 | Phủ yêu cầu bằng công việc | KHI một FR thuộc đợt hiện tại không có TSK nào ở trạng thái đã nhận THÌ CHK-S5-02 không đạt | |
| BR-S5-03 | Không tự đổi hợp đồng | KHI API thực tế khác đặc tả API trong DDD THÌ CHK-S5-05 không đạt | Muốn khác phải sửa DDD qua CR |
| BR-S5-04 | Không tự đổi mô hình dữ liệu | KHI migration tạo ra cấu trúc khác mô hình dữ liệu trong DDD THÌ CHK-S5-06 không đạt | |
| BR-S5-05 | Người nhận là con người | KHI một TSK chưa được lập trình viên nhận THÌ thay đổi của TSK không vào nhánh chính | Tác tử không tự gộp nhánh |
| BR-S5-06 | Không tắt kiểm tra | KHI một thay đổi bỏ qua, vô hiệu hóa hoặc xóa một test đang có để vượt kiểm tra THÌ thay đổi bị gắn cờ cho người nhận | Loại Gắn cờ vì cần con người phán đoán |
| BR-S5-07 | Sửa lỗi | KHI TSK sửa một DEF THÌ thay đổi phải kèm test tái hiện lỗi đó | Test ghi mã DEF |
| BR-S5-08 | Lập kế hoạch chi tiết trước khi viết mã | KHI một TSK chưa có bước thực hiện, hoặc kế hoạch hay bản sửa đổi chứa TSK đó chưa được duyệt THÌ không giao được TSK cho tác tử code | Bước thực hiện là hướng dẫn cho tác tử; thước đo nhận TSK vẫn là điều kiện hoàn thành và các kiểm tra |
| BR-S5-09 | Kế hoạch phủ thiết kế | KHI một mục thiết kế của đợt (thực thể dữ liệu, điểm cuối API, màn hình, tích hợp) không có TSK nào hiện thực THÌ kế hoạch không duyệt được và CHK-S5-13 không đạt. NGOẠI LỆ: mục được trưởng nhóm kỹ thuật ghi là để lại đợt sau kèm lý do | Mục để lại được thống kê ở CHK-S5-12 |

## 7. Cổng 5

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S5-01 | Mọi commit trên nhánh chính ghi mã TSK và mã FR hoặc DEF | Chặn |
| CHK-S5-02 | Mọi FR của đợt có ít nhất một TSK đã nhận | Chặn |
| CHK-S5-03 | Build đạt | Chặn |
| CHK-S5-04 | Toàn bộ unit test đạt; kiểm tra quy chuẩn mã đạt | Chặn |
| CHK-S5-05 | Kiểm tra hợp đồng API khớp đặc tả trong DDD | Chặn |
| CHK-S5-06 | Migration khớp mô hình dữ liệu trong DDD | Chặn |
| CHK-S5-07 | Quét bảo mật không có phát hiện mức cao trở lên | Chặn |
| CHK-S5-08 | Quét thông tin bí mật không có phát hiện | Chặn |
| CHK-S5-09 | Mọi BR của đợt có ít nhất một unit test ghi mã BR | Chặn |
| CHK-S5-10 | Thay đổi bỏ qua hoặc xóa test (BR-S5-06) | Gắn cờ |
| CHK-S5-11 | Thay đổi nằm ngoài phạm vi của TSK (do tác tử review đánh giá) | Gắn cờ |
| CHK-S5-12 | Tỷ lệ phủ mã của unit test; số TSK; số lần trả lại; số bản sửa đổi của kế hoạch; số mục thiết kế để lại đợt sau | Thống kê |
| CHK-S5-13 | Mọi mục thiết kế của đợt có ít nhất một TSK đã nhận hiện thực, trừ mục để lại kèm lý do (BR-S5-09) | Chặn |
| CHK-S5-14 | Thay đổi mã của TSK chạm tệp nằm ngoài danh sách tệp dự kiến trong các bước thực hiện của TSK | Gắn cờ |

Người ký: trưởng nhóm kỹ thuật.

## 8. Màn hình cần có

Kế hoạch triển khai chi tiết với phần tổng quan, bảng TSK, bảng phủ thiết kế, tiến độ và các bản sửa đổi; chi tiết TSK với các bước thực hiện, gói ngữ cảnh, tiến độ tác tử, thay đổi mã, kết quả kiểm tra; truy vết FR tới TSK, mã nguồn, unit test; cấu hình công cụ kiểm tra; cổng 5.

## 9. Tiêu chí nghiệm thu

1. Từ DDD đã ký của dự án mẫu, hệ thống tạo kế hoạch TSK phủ 100 % FR của đợt.
2. Một TSK của dự án mẫu được tác tử code thực hiện và qua đủ kiểm tra, không cần người dùng dán tài liệu bằng tay.
3. Mã nguồn có cài sẵn 1 commit không có mã FR, 1 API lệch đặc tả và 1 khóa bí mật trong mã bị cổng 5 chặn với đúng 3 vi phạm.
4. Từ một FR, người dùng mở được danh sách tệp mã nguồn và unit test liên quan trong tối đa 2 lần bấm.
5. Kế hoạch của dự án mẫu có cài sẵn 1 điểm cuối API và 1 màn hình không có TSK nào hiện thực bị từ chối duyệt, kèm đúng 2 mục chưa phủ.
6. Một TSK không có bước thực hiện không giao được cho tác tử code.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Giả định | Tác tử code chạy trên Claude theo thuê bao hoặc API, theo quyết định 9 của BRD tổng quan |
| Giả định | Dự án dùng git và có một nhánh chính |
| Hệ quả của quyết định 14 | Vì dự án mẫu là SDLC Studio, mã nguồn của chính SDLC Studio được viết qua giai đoạn này từ khi giai đoạn này dùng được |
| Hệ quả của quyết định 14 | Giai đoạn 5 chỉ có ở Pha 3, nên kế hoạch triển khai chi tiết cho Pha 0 đến Pha 2 của chính SDLC Studio được lập ngoài sản phẩm, theo đúng cấu trúc của BRQ-S5-25 và BRQ-S5-26, sau khi cổng 4 được ký |
| Rủi ro | Các bộ công cụ bọc tác tử code không làm tăng tỷ lệ sửa lỗi (phép thử của gstack). Xử lý: giai đoạn 5 không thêm vai diễn cho tác tử, chỉ cấp ngữ cảnh đúng và kiểm tra đầu ra |
| Rủi ro | Hạn mức của gói thuê bao không đủ cho khối lượng lập trình. Xử lý: cho chuyển sang kết nối API theo BRQ-COR-52; ghi lượng sử dụng theo BRQ-COR-56 |
| Rủi ro | Tác tử code sửa cả tài liệu thiết kế để khớp với mã. Xử lý: BR-COR-04 làm mất hiệu lực chữ ký khi tài liệu đã ký bị sửa ngoài CR |
| Rủi ro | Kế hoạch chi tiết lập trước bị lỗi thời khi viết mã, hoặc việc lập kế hoạch tốn công hơn lợi ích. Xử lý: bản sửa đổi theo BRQ-S5-28; bước thực hiện chỉ là hướng dẫn, kiểm tra đầu ra vẫn là thước đo; tác tử soạn, người chỉ rà và duyệt |
| Điểm mở 05-1 | Công cụ tác tử code cụ thể trên Claude. Quyết định ở TSD |
| Điểm mở 05-2 | Công cụ quét bảo mật và ngưỡng "mức cao". Khuyến nghị: dùng công cụ mã nguồn mở, lấy thang mức của chính công cụ |
| Điểm mở 05-3 | Có hỗ trợ nền tảng quản lý mã nguồn cụ thể (yêu cầu gộp nhánh trên GitHub) ở pha 3 hay chỉ git cục bộ. Khuyến nghị: git cục bộ trước, GitHub sau |
| Điểm mở 05-4 | Giới hạn cỡ của một TSK (số bước, số tệp dự kiến). Khuyến nghị: chỉ cảnh báo, không chặn duyệt; ngưỡng đo ở dự án mẫu rồi đặt |
