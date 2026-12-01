---
sdlc: 1
id: BRD-08
type: BRD
stage: 1
title: "BRD-08. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng"
language: vi
version: "1.1"
parent: BRD-SDLC-STUDIO
---
# BRD-08. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-08 |
| Phiên bản | 1.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-S8-01 đến BRQ-S8-03 |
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

Giai đoạn 8 tạo ra hai bộ tài liệu cho hai nhóm người đọc: tài liệu vận hành cho đội vận hành, và hướng dẫn sử dụng cho người dùng cuối. Khảo sát cho thấy đây là vùng trống lớn nhất của các công cụ hiện có.

Trong phạm vi: runbook, quy trình xử lý sự cố, release notes, hướng dẫn sử dụng theo màn hình và theo công việc, ảnh chụp từ bản build được phát hành, cổng 8.

Ngoài phạm vi: hệ thống giám sát và cảnh báo; công cụ quản lý sự cố; tài liệu đào tạo dạng video; trợ giúp nhúng trong sản phẩm.

Tài liệu của giai đoạn 8 soạn song song với giai đoạn 7 và phải Đã ký trước khi go-live được coi là hoàn tất: mục "tài liệu vận hành" trong checklist go-live (BRQ-S7-20) lấy trạng thái từ cổng 8.

## 2. Người tham gia

| Vai trò | Việc làm trong giai đoạn |
|---|---|
| Vận hành | Rà soát và ký tài liệu vận hành; chạy thử các bước của runbook |
| Đào tạo, đơn vị nghiệp vụ | Rà soát và ký hướng dẫn sử dụng |
| Người soạn tài liệu | Điều khiển tác tử, chỉnh sửa |
| Tác tử soạn tài liệu vận hành | Soạn runbook, quy trình sự cố, release notes |
| Tác tử soạn hướng dẫn sử dụng | Soạn hướng dẫn, chụp ảnh màn hình từ bản build |
| Tác tử review | Rà soát trong phiên riêng |

## 3. Đầu vào và đầu ra

| Loại | Tên | Ghi chú |
|---|---|---|
| Đầu vào | SRS ở trạng thái Đã ký | SCR, UC, ERR, phân quyền |
| Đầu vào | TSD, mô tả hạ tầng | Thành phần, cấu hình, phụ thuộc |
| Đầu vào | Danh sách cảnh báo và chỉ số giám sát | Do vận hành khai báo, hoặc lấy từ cấu hình giám sát trong repo |
| Đầu vào | Bản build của bản phát hành; bản ghi REL | Để chụp ảnh và viết release notes |
| Đầu ra | Tài liệu vận hành | Sinh mã OPS |
| Đầu ra | Hướng dẫn sử dụng | Sinh mã UG; DOCX và HTML |
| Đầu ra | Release notes | Theo từng REL |

## 4. Quy trình nghiệp vụ

1. Tác tử soạn tài liệu vận hành từ TSD và mô tả hạ tầng: tổng quan hệ thống, khởi động và dừng, sao lưu và phục hồi, triển khai và rollback, công việc định kỳ, danh sách cảnh báo kèm bước xử lý.
2. Vận hành chạy thử các bước của từng mục runbook trên môi trường không phải production và ghi kết quả.
3. Tác tử soạn hướng dẫn sử dụng theo từng UC và từng SCR: mục đích, điều kiện, các bước, thông báo lỗi và cách xử lý.
4. Hệ thống mở bản build của bản phát hành, đi qua từng màn hình bằng dữ liệu mẫu và chụp ảnh cho từng bước của hướng dẫn.
5. Tác tử soạn release notes từ danh sách FR và DEF của bản ghi REL, bằng ngôn ngữ của người dùng.
6. Nộp vào cổng 8 theo quy trình 4.1 của BRD-00.
7. Ở các bản phát hành sau, hệ thống xác định mục nào phải cập nhật từ danh sách SCR, FR, CMP đã đổi, và chụp lại ảnh của các màn hình đã đổi.

## 5. Yêu cầu nghiệp vụ chi tiết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-S8-11 | Tài liệu vận hành gồm các mục: tổng quan và sơ đồ triển khai, khởi động và dừng, cấu hình, sao lưu và phục hồi, triển khai và rollback, công việc định kỳ, giám sát và cảnh báo, liên hệ và phân cấp xử lý | BRQ-S8-01 | Bắt buộc | 4 |
| BRQ-S8-12 | Mỗi mục runbook có mã OPS, điều kiện áp dụng, các bước đánh số, kết quả mong đợi của từng bước, và bước quay lui khi thất bại | BRQ-S8-01 | Bắt buộc | 4 |
| BRQ-S8-13 | Mỗi cảnh báo trong danh sách cảnh báo có một mục OPS ghi: ý nghĩa, mức, cách kiểm tra, các bước xử lý, khi nào chuyển cấp | BRQ-S8-01 | Bắt buộc | 4 |
| BRQ-S8-14 | Người dùng ghi kết quả chạy thử từng mục runbook: người chạy, ngày, môi trường, đạt hoặc không đạt | BRQ-S8-03 | Bắt buộc | 4 |
| BRQ-S8-15 | Mỗi mã lỗi ERR hiển thị cho người dùng cuối có mục trong hướng dẫn sử dụng ghi nguyên nhân và cách xử lý | BRQ-S8-02 | Bắt buộc | 4 |
| BRQ-S8-16 | Hướng dẫn sử dụng tổ chức theo công việc của người dùng (theo UC); mỗi mục có mã UG và dẫn về các SCR và FR liên quan | BRQ-S8-02 | Bắt buộc | 4 |
| BRQ-S8-17 | Hướng dẫn sử dụng tách theo vai trò người dùng nêu trong phần phân quyền của SRS | BRQ-S8-02 | Nên có | 4 |
| BRQ-S8-18 | Hệ thống tự chụp ảnh màn hình từ bản build của bản phát hành bằng dữ liệu mẫu; mỗi ảnh ghi mã SCR và mã bản build | BRQ-S8-02 | Bắt buộc | 4 |
| BRQ-S8-19 | Ảnh trong hướng dẫn sử dụng được đánh dấu vùng cần chú ý và đánh số theo bước | BRQ-S8-02 | Nên có | 4 |
| BRQ-S8-20 | Hệ thống soạn release notes cho mỗi REL gồm: tính năng mới theo FR, lỗi đã sửa theo DEF, thay đổi ảnh hưởng tới người dùng, vấn đề đã biết | BRQ-S8-01 | Bắt buộc | 4 |
| BRQ-S8-21 | Khi có bản phát hành mới, hệ thống liệt kê các mục OPS và UG phải cập nhật theo danh sách SCR, FR, CMP đã đổi, và chụp lại ảnh của các SCR đã đổi | BRQ-S8-03 | Bắt buộc | 4 |
| BRQ-S8-22 | Hướng dẫn sử dụng xuất ra HTML để xem trên web và DOCX để in, ở hai ngôn ngữ; ảnh chụp có ở cả hai ngôn ngữ giao diện nếu sản phẩm có hai ngôn ngữ | BRQ-S8-02 | Bắt buộc | 4 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S8-01 | Phủ màn hình | KHI một SCR của bản phát hành không được mục UG nào dẫn tới THÌ CHK-S8-01 không đạt. NGOẠI LỆ: SCR được đánh dấu là màn hình nội bộ không dành cho người dùng cuối | |
| BR-S8-02 | Phủ cảnh báo | KHI một cảnh báo trong danh sách cảnh báo không có mục OPS THÌ CHK-S8-03 không đạt | |
| BR-S8-03 | Ảnh đúng bản build | KHI mã bản build của một ảnh khác mã bản build của bản phát hành, và SCR của ảnh thuộc danh sách SCR đã đổi THÌ CHK-S8-04 không đạt | Ảnh của SCR không đổi được giữ lại |
| BR-S8-04 | Dữ liệu trong ảnh | KHI chụp ảnh màn hình THÌ chỉ dùng dữ liệu mẫu; không chụp từ môi trường có dữ liệu thật | Theo NFR-02 của BRD tổng quan |
| BR-S8-05 | Runbook đã chạy thử | KHI một mục OPS loại thao tác chưa có kết quả chạy thử đạt trên bản phát hành này hoặc bản trước mà mục không đổi THÌ CHK-S8-05 không đạt | |
| BR-S8-06 | Hướng dẫn khớp yêu cầu | KHI một mục UG mô tả hành vi mà không FR nào nêu THÌ mục bị gắn cờ cho người ký | Loại Gắn cờ, do tác tử review đánh giá |

## 7. Cổng 8

Ngoài các kiểm tra dùng chung CHK-COR-01 đến CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-S8-01 | Mọi SCR dành cho người dùng cuối có ít nhất một mục UG | Chặn |
| CHK-S8-02 | Mọi ERR hiển thị cho người dùng cuối có mục trong hướng dẫn sử dụng | Chặn |
| CHK-S8-03 | Mọi cảnh báo có mục OPS với bước xử lý | Chặn |
| CHK-S8-04 | Ảnh của mọi SCR đã đổi được chụp từ bản build của bản phát hành | Chặn |
| CHK-S8-05 | Mọi mục OPS loại thao tác có kết quả chạy thử đạt | Chặn |
| CHK-S8-06 | Release notes liệt kê đủ FR và DEF của bản ghi REL | Chặn |
| CHK-S8-07 | Tài liệu vận hành đủ các mục ở BRQ-S8-11 | Chặn |
| CHK-S8-08 | Mục UG mô tả hành vi không có trong FR (BR-S8-06) | Gắn cờ |
| CHK-S8-09 | Bước trong hướng dẫn không khớp ảnh chụp đi kèm (do tác tử review xem ảnh) | Gắn cờ |
| CHK-S8-10 | Số mục OPS, UG; số ảnh; số mục đã cập nhật so với bản trước | Thống kê |

Người ký: vận hành ký tài liệu vận hành; đào tạo hoặc đơn vị nghiệp vụ ký hướng dẫn sử dụng.

## 8. Màn hình cần có

Mục lục và trình soạn tài liệu vận hành; danh sách cảnh báo và mục xử lý; ghi kết quả chạy thử runbook; mục lục và trình soạn hướng dẫn sử dụng; thư viện ảnh chụp theo SCR và bản build; release notes theo REL; danh sách mục cần cập nhật theo bản phát hành; cổng 8.

## 9. Tiêu chí nghiệm thu

1. Mọi SCR dành cho người dùng cuối của dự án mẫu có mục UG với ảnh chụp từ bản build của bản phát hành.
2. Một người chưa dùng sản phẩm hoàn thành một UC của dự án mẫu khi chỉ đọc hướng dẫn sử dụng.
3. Một người làm theo mục OPS "triển khai và rollback" trên môi trường thử mà không cần hỏi thêm.
4. Với 1 SCR thiếu mục UG, 1 cảnh báo thiếu bước xử lý và 1 ảnh chụp từ bản build cũ của SCR đã đổi, cổng 8 chặn với đúng 3 vi phạm.
5. Sau một bản phát hành đổi 1 SCR, hệ thống liệt kê đúng các mục UG phải cập nhật và chụp lại đúng ảnh của SCR đó.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Giả định | Bản build chạy được trong một môi trường có dữ liệu mẫu để hệ thống tự chụp ảnh |
| Hệ quả của quyết định 14 | Vì dự án mẫu là SDLC Studio, hướng dẫn cài đặt và hướng dẫn sử dụng của chính SDLC Studio là sản phẩm của giai đoạn này, và cũng là tài liệu cho cộng đồng mã nguồn mở |
| Rủi ro | Runbook do tác tử soạn nêu lệnh không đúng với môi trường thật. Xử lý: BR-S8-05 buộc chạy thử trước khi ký |
| Rủi ro | Hướng dẫn sử dụng mô tả hành vi theo SRS trong khi sản phẩm thật khác. Xử lý: ảnh chụp lấy từ bản build; CHK-S8-09 so bước với ảnh |
| Điểm mở 08-1 | Danh sách cảnh báo lấy từ đâu khi dự án chưa có hệ thống giám sát. Khuyến nghị: người dùng khai báo bằng tay trên web |
| Điểm mở 08-2 | Hướng dẫn sử dụng có cần bản trợ giúp nhúng trong sản phẩm hay không. Khuyến nghị: không ở pha 4 |
| Điểm mở 08-3 | Có cần mục "câu hỏi thường gặp" sinh từ sổ lỗi và nhận xét UAT hay không. Khuyến nghị: Tùy chọn |
