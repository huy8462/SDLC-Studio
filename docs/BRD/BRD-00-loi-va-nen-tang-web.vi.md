---
sdlc: 1
id: BRD-00
type: BRD
stage: 1
title: BRD-00. Lõi dùng chung và nền tảng web
language: vi
version: "1.2"
parent: BRD-SDLC-STUDIO
---
# BRD-00. Lõi dùng chung và nền tảng web

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | BRD-00 |
| Phiên bản | 1.2 |
| Trạng thái | Đã duyệt. Chủ sản phẩm chốt ngày 29/11/2026. Bản 1.1 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) bản 1.0 |
| Yêu cầu nguồn | BRQ-COR-01 đến BRQ-COR-16; NFR-01 đến NFR-08 |
| Mục tiêu liên quan | BO-01 đến BO-08 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chi tiết hóa BRD tổng quan | 0.1 |
| 0.1 | 28/11/2026 | Phần đầu tài liệu, mục 10 | Chuyển hai giả định (dự án mẫu là chính SDLC Studio; nền tảng web tự cài trên máy của chủ sản phẩm) thành quyết định đã chốt | Chủ sản phẩm chốt quyết định 14 và 17 của BRD tổng quan | 0.2 |
| 0.2 | 29/11/2026 | Phần đầu tài liệu | Ghi nhận chủ sản phẩm duyệt tài liệu. Nội dung không đổi so với bản 0.2 | Chủ sản phẩm chốt bộ BRD | 1.0 |
| 1.0 | 29/11/2026 | Mục 3.2 | Đặt mã ví dụ trong dấu huyền để không bị đọc là tham chiếu | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 1.1 |
| 1.1 | 30/11/2026 | Phần đầu tài liệu; BRQ-COR-49 | Thêm tài liệu cha BRD-SDLC-STUDIO; cột Pha của BRQ-COR-49 thành một số (1), ghi chú pha chuyển vào phát biểu | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 1.2 |

## Cách đọc tài liệu

Chủ sản phẩm đã duyệt tài liệu này ở bản 1.0. Các điểm mở riêng ở mục 10 chưa được quyết định từng điểm; khuyến nghị đi kèm là phương án mặc định cho tới khi có quyết định khác. Tài liệu dựa trên hai quyết định của chủ sản phẩm (quyết định 14 và 17 ở BRD tổng quan):

- Dự án mẫu là chính SDLC Studio.
- Nền tảng web do người dùng tự cài, chạy trước hết trên máy của chủ sản phẩm; tài liệu lưu trong repo git của từng dự án.

Mã yêu cầu chi tiết đánh tiếp từ số 21 trong cùng nhóm với yêu cầu cha ở BRD tổng quan. Cột "Cha" ghi mã yêu cầu ở BRD tổng quan.

---

## 1. Mục đích và phạm vi

Tài liệu mô tả các năng lực mà cả 8 giai đoạn dùng chung: dự án, tài liệu, hệ mã, truy vết, cổng, ký duyệt, xuất bản, song ngữ, yêu cầu thay đổi, kết nối mô hình AI và nền tảng web. Tám tài liệu BRD-01 đến BRD-08 chỉ mô tả phần riêng của từng giai đoạn và tham chiếu về tài liệu này.

Ngoài phạm vi: nội dung, template và danh sách kiểm tra riêng của từng giai đoạn.

## 2. Người dùng và vai trò

Người dùng đầu tiên là chủ sản phẩm, một người giữ mọi vai trò. Hệ thống vẫn tách vai trò để mở rộng cho nhiều người mà không đổi dữ liệu.

| Vai trò | Quyền chính |
|---|---|
| Quản trị dự án | Tạo dự án, cấu hình mức rủi ro, gán vai trò, cấu hình kết nối Claude |
| Người soạn | Chạy tác tử, sửa tài liệu, nộp tài liệu vào cổng |
| Người ký | Duyệt hoặc trả lại tài liệu tại cổng thuộc vai trò của mình |
| Người xem | Đọc tài liệu, ma trận truy vết, hồ sơ cổng |

## 3. Khái niệm nghiệp vụ

### 3.1. Dự án

Một dự án là một phần mềm đi qua 8 giai đoạn. Mỗi dự án gắn với đúng một repo git. Dự án có mã, tên, mức rủi ro, gói miền, ngôn ngữ và danh sách người theo vai trò.

### 3.2. Tài liệu và mục

Tài liệu là sản phẩm của một giai đoạn, ví dụ BRD, SRS, TSD. Tài liệu gồm các mục. Mỗi mục có thể khai báo mã định danh (ví dụ `FR-BAL-03`) và tham chiếu tới mã khác.

Trạng thái của tài liệu:

```mermaid
stateDiagram-v2
    [*] --> Nhap
    Nhap --> ChoKy: Máy kiểm đạt và đã có kết quả review
    ChoKy --> Nhap: Người ký trả lại
    ChoKy --> DaKy: Người ký duyệt
    DaKy --> CanCapNhat: Có yêu cầu thay đổi được duyệt
    CanCapNhat --> ChoKy: Đã sửa, máy kiểm đạt, đã review
    DaKy --> HetHieuLuc: Dự án đóng hoặc tài liệu bị thay thế
```

| Trạng thái | Ý nghĩa |
|---|---|
| Nháp | Đang soạn; chưa qua máy kiểm hoặc máy kiểm chưa đạt |
| Chờ ký | Máy kiểm đạt, đã có kết quả review độc lập, đang chờ người ký |
| Đã ký | Có hồ sơ ký duyệt; là đầu vào hợp lệ cho giai đoạn sau |
| Cần cập nhật | Bị một yêu cầu thay đổi đã duyệt tác động; giai đoạn sau bị khóa cho tới khi ký lại |
| Hết hiệu lực | Không còn dùng làm đầu vào |

### 3.3. Hệ mã định danh

| Mã | Đối tượng | Sinh ở giai đoạn | Định dạng |
|---|---|---|---|
| BO | Mục tiêu kinh doanh | 1 | BO-nn |
| BRQ | Yêu cầu nghiệp vụ | 1 | BRQ-<NHÓM>-nn |
| FR | Yêu cầu chức năng | 2 | FR-<NHÓM>-nn |
| BR | Quy tắc nghiệp vụ | 2 | BR-<NHÓM>-nn |
| NFR | Yêu cầu phi chức năng | 2 | NFR-nn |
| UC | Use case | 2 | UC-<chức năng>.<thứ tự> |
| SCR | Màn hình | 2 | SCR-nn |
| API, EVT | API tích hợp, sự kiện | 2 | API-nn, EVT-nn |
| ERR | Mã lỗi | 2 | ERR-<NHÓM>-nn |
| CMP | Thành phần kiến trúc | 3 | CMP-nn |
| ADR | Quyết định kiến trúc | 3 | ADR-nn |
| TSK | Công việc lập trình | 5 | TSK-nn |
| TC | Test case | 6 | TC-<NHÓM>-nn |
| DEF | Lỗi | 6 | DEF-nn |
| REL | Bản phát hành | 7 | REL-<số phiên bản> |
| OPS | Mục tài liệu vận hành | 8 | OPS-nn |
| UG | Mục hướng dẫn sử dụng | 8 | UG-nn |
| CR | Yêu cầu thay đổi | Mọi giai đoạn | CR-nn |
| CHK | Kiểm tra của cổng | Lõi và gói giai đoạn | CHK-<NHÓM>-nn |

Mã CMP, ADR, TSK, OPS, UG là phần bổ sung so với danh sách ở BRQ-COR-01 của BRD tổng quan (đề xuất).

### 3.4. Cổng

Mỗi giai đoạn có một cổng. Cổng gồm danh sách kiểm tra CHK do máy chạy, kết quả review độc lập và hồ sơ ký.

| Trạng thái cổng | Ý nghĩa |
|---|---|
| Chưa mở | Cổng của giai đoạn trước chưa ở trạng thái Đã ký |
| Đang soạn | Giai đoạn đang làm, chưa nộp |
| Máy kiểm không đạt | Có ít nhất một CHK loại chặn không đạt |
| Chờ ký | Mọi CHK loại chặn đạt, đã có kết quả review |
| Đã ký | Đủ chữ ký theo mức rủi ro |
| Mở lại | Một yêu cầu thay đổi đã duyệt tác động tới tài liệu của cổng |

Mỗi CHK thuộc một trong ba loại: Chặn (máy kiểm, tất định), Gắn cờ (review của tác tử hoặc cảnh báo cho người ký), Thống kê (chỉ đếm, đưa vào báo cáo).

## 4. Quy trình nghiệp vụ dùng chung

### 4.1. Soạn và qua cổng

1. Người soạn mở giai đoạn trên web và chạy tác tử soạn với đầu vào là các tài liệu Đã ký của giai đoạn trước.
2. Tác tử ghi tài liệu vào repo dưới dạng tệp nguồn. Người soạn xem và sửa trên web.
3. Người soạn nộp vào cổng. Hệ thống chạy toàn bộ CHK của cổng.
4. Nếu có CHK loại chặn không đạt, hệ thống hiển thị từng vi phạm kèm vị trí. Quay lại bước 2.
5. Nếu đạt, hệ thống chạy tác tử review trong một phiên khác với phiên soạn. Kết quả là danh sách điểm gắn cờ.
6. Người ký xem tài liệu, kết quả máy kiểm và các điểm gắn cờ, rồi duyệt hoặc trả lại kèm lý do.
7. Khi đủ chữ ký, hệ thống ghi hồ sơ ký, chuyển tài liệu sang Đã ký và mở giai đoạn sau.

### 4.2. Yêu cầu thay đổi

1. Người dùng tạo CR, chọn các mã bị thay đổi và mô tả thay đổi.
2. Hệ thống duyệt chuỗi truy vết theo cả hai chiều và lập danh sách tác động: tài liệu, mục, mã, cổng.
3. Người ký của tài liệu gốc duyệt hoặc từ chối CR.
4. Khi CR được duyệt, các tài liệu trong danh sách chuyển sang Cần cập nhật và các cổng liên quan chuyển sang Mở lại.
5. Từng tài liệu đi lại quy trình 4.1. Bảng ghi nhận thay đổi của tài liệu thêm một dòng có mã CR.
6. CR đóng khi mọi cổng bị mở lại đã về Đã ký.

## 5. Yêu cầu nghiệp vụ chi tiết

### 5.1. Dự án và người dùng

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-21 | Người dùng tạo dự án trên web với các thông tin: mã, tên, mô tả, mức rủi ro, gói miền, repo git | BRQ-COR-15 | Bắt buộc | 0 |
| BRQ-COR-22 | Hệ thống gán vai trò ở mục 2 cho từng người theo từng dự án. Một người được giữ nhiều vai trò | BRQ-COR-06 | Bắt buộc | 0 |
| BRQ-COR-23 | Màn hình tổng quan dự án hiển thị 8 giai đoạn, trạng thái cổng của từng giai đoạn, tỷ lệ truy vết và số CR đang mở | BRQ-COR-15 | Bắt buộc | 0 |
| BRQ-COR-24 | Hệ thống hiển thị danh sách dự án của người dùng kèm giai đoạn đang làm | BRQ-COR-15 | Bắt buộc | 0 |

### 5.2. Tài liệu và hệ mã

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-25 | Mỗi tài liệu lưu thành tệp nguồn có cấu trúc trong repo của dự án, theo cấu trúc thư mục cố định cho từng giai đoạn | BRQ-COR-02 | Bắt buộc | 0 |
| BRQ-COR-26 | Người dùng đọc và sửa tài liệu trên web. Mỗi lần lưu tạo một commit ghi người sửa và thời điểm | BRQ-COR-02 | Bắt buộc | 0 |
| BRQ-COR-27 | Hệ thống quản lý trạng thái tài liệu theo mục 3.2 và chỉ cho phép các chuyển trạng thái trong sơ đồ | BRQ-COR-05 | Bắt buộc | 1 |
| BRQ-COR-28 | Hệ thống cấp mã mới theo định dạng ở mục 3.3 và không cấp lại mã đã dùng, kể cả mã của mục đã bỏ | BRQ-COR-01 | Bắt buộc | 0 |
| BRQ-COR-29 | Mỗi tài liệu có số phiên bản dạng M.n và bảng ghi nhận thay đổi. Hệ thống tự thêm dòng vào bảng khi tài liệu được ký lại | BRQ-COR-02 | Bắt buộc | 1 |
| BRQ-COR-30 | Hệ thống hiển thị khác biệt giữa hai phiên bản của một tài liệu theo từng mục | BRQ-COR-02 | Nên có | 1 |

### 5.3. Truy vết

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-31 | Lệnh kiểm tra truy vết chạy được từ web và từ dòng lệnh trong CI, cho cùng một kết quả | BRQ-COR-03 | Bắt buộc | 0 |
| BRQ-COR-32 | Kết quả kiểm tra liệt kê từng vi phạm gồm: loại vi phạm, mã, tài liệu, vị trí | BRQ-COR-03 | Bắt buộc | 0 |
| BRQ-COR-33 | Màn hình ma trận truy vết hiển thị các tầng ở mục 6.2 của BRD tổng quan, lọc theo mã, theo giai đoạn và theo trạng thái thiếu liên kết | BRQ-COR-04 | Bắt buộc | 1 |
| BRQ-COR-34 | Từ một mã bất kỳ, người dùng mở được danh sách mọi mã nối với nó ở tầng trên và tầng dưới | BRQ-COR-04 | Bắt buộc | 1 |

### 5.4. Cổng, review và ký duyệt

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-35 | Hệ thống quản lý trạng thái cổng theo mục 3.4 | BRQ-COR-05 | Bắt buộc | 1 |
| BRQ-COR-36 | Mỗi CHK có mã, mô tả, loại (Chặn, Gắn cờ, Thống kê) và kết quả. CHK loại Chặn chỉ dùng kiểm tra tất định | BRQ-COR-05 | Bắt buộc | 1 |
| BRQ-COR-37 | Tác tử review chạy trong phiên riêng, không nhận lịch sử hội thoại của phiên soạn, chỉ nhận tài liệu và đầu vào của giai đoạn | BRQ-COR-07 | Bắt buộc | 1 |
| BRQ-COR-38 | Người ký duyệt hoặc trả lại trên web. Trả lại bắt buộc có lý do | BRQ-COR-06 | Bắt buộc | 1 |
| BRQ-COR-39 | Hồ sơ ký gồm: người ký, vai trò, thời điểm, mã commit của tài liệu, kết quả từng CHK, danh sách điểm gắn cờ và cách người ký xử lý từng điểm | BRQ-COR-06 | Bắt buộc | 1 |
| BRQ-COR-40 | Hồ sơ ký lưu thành tệp trong repo và không sửa được sau khi ghi. Ký lại tạo hồ sơ mới | BRQ-COR-06 | Bắt buộc | 1 |
| BRQ-COR-41 | Khi người soạn và người ký là cùng một người, hệ thống ghi rõ điều này trong hồ sơ ký | BRQ-COR-06 | Bắt buộc | 1 |
| BRQ-COR-42 | Quản trị dự án cấu hình mức rủi ro Thấp, Trung bình, Cao. Mức rủi ro quyết định cổng nào bắt buộc và mỗi cổng cần vai trò nào ký | BRQ-COR-10 | Nên có | 4 |

### 5.5. Xuất bản và song ngữ

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-43 | Người dùng xuất một tài liệu ra DOCX và HTML; xuất bảng đặc tả và ma trận ra XLSX. Bản xuất ghi số phiên bản, trạng thái và mã commit nguồn | BRQ-COR-08 | Bắt buộc | 1 |
| BRQ-COR-44 | Bản xuất của tài liệu chưa ở trạng thái Đã ký mang nhãn "Bản nháp" trên mọi trang | BRQ-COR-08 | Bắt buộc | 1 |
| BRQ-COR-45 | Mỗi tài liệu có bản tiếng Việt và bản tiếng Anh. Người dùng chọn một bản làm bản gốc; bản còn lại do tác tử dịch và được đánh dấu là bản dịch | BRQ-COR-16 | Bắt buộc | 1 |
| BRQ-COR-46 | Khi bản gốc thay đổi, hệ thống đánh dấu các mục của bản dịch chưa được cập nhật | BRQ-COR-16 | Bắt buộc | 1 |
| BRQ-COR-47 | Gói miền cung cấp template, bảng thuật ngữ có cặp Việt, Anh và danh sách CHK bổ sung. Dự án chọn gói miền khi tạo | BRQ-COR-11 | Bắt buộc | 1 |
| BRQ-COR-48 | Giao diện web hiển thị bằng tiếng Việt hoặc tiếng Anh theo lựa chọn của người dùng | BRQ-COR-16 | Bắt buộc | 1 |

### 5.6. Yêu cầu thay đổi

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-49 | Người dùng tạo CR trên web theo quy trình 4.2; pha 1 cho BRD, SRS, pha 4 đủ 8 giai đoạn | BRQ-COR-09 | Bắt buộc | 1 |
| BRQ-COR-50 | Danh sách tác động của CR hiển thị theo giai đoạn, gồm tài liệu, mục, mã và cổng bị ảnh hưởng. Người dùng thêm hoặc bớt dòng và phải ghi lý do | BRQ-COR-09 | Bắt buộc | 1 |
| BRQ-COR-51 | Hệ thống hiển thị danh sách CR theo trạng thái: Mới, Đã duyệt, Đang thực hiện, Đã đóng, Từ chối | BRQ-COR-09 | Bắt buộc | 1 |

### 5.7. Kết nối mô hình AI và chi phí

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-52 | Quản trị dự án cấu hình kết nối Claude theo một trong hai cách: tài khoản thuê bao hoặc khóa API. Hệ thống kiểm tra kết nối và báo kết quả | BRQ-COR-12 | Bắt buộc | 0 |
| BRQ-COR-53 | Thông tin đăng nhập và khóa API lưu ngoài repo và không hiển thị lại đầy đủ trên web sau khi nhập | BRQ-COR-12 | Bắt buộc | 0 |
| BRQ-COR-54 | Quản trị dự án chọn mô hình Claude dùng cho tác tử soạn và tác tử review của từng giai đoạn | BRQ-COR-12 | Nên có | 1 |
| BRQ-COR-55 | Người dùng theo dõi tiến độ của tác tử đang chạy trên web và dừng được tác tử | BRQ-COR-15 | Bắt buộc | 1 |
| BRQ-COR-56 | Hệ thống ghi cho mỗi lần chạy tác tử: giai đoạn, thời gian chạy, mô hình, lượng sử dụng. Với kết nối API, hệ thống quy ra chi phí theo bảng giá do người dùng cấu hình | BRQ-COR-13 | Nên có | 3 |
| BRQ-COR-57 | Báo cáo dự án tổng hợp thời gian và chi phí theo giai đoạn | BRQ-COR-13 | Nên có | 3 |

### 5.8. Bộ đề đánh giá

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | Cha | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-58 | Bộ đề đánh giá gồm các dự án mẫu, mỗi dự án có đầu vào, đáp án và các lỗi cài sẵn (mã mồ côi, mã trùng, yêu cầu thiếu test case) | BRQ-COR-14 | Bắt buộc | 0 |
| BRQ-COR-59 | Một lệnh chạy toàn bộ bộ đề và báo kết quả theo từng giai đoạn: tỷ lệ lỗi cài sẵn được phát hiện, tỷ lệ tác động của CR được liệt kê đúng | BRQ-COR-14 | Bắt buộc | 1 |

## 6. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-COR-01 | Mở giai đoạn | KHI cổng của mọi giai đoạn đứng ngay trước chưa ở trạng thái Đã ký THÌ giai đoạn ở trạng thái Chưa mở và không chạy được tác tử soạn. NGOẠI LỆ: giai đoạn 1 luôn mở; cổng không bắt buộc theo mức rủi ro được coi là Đã ký | Thứ tự trước sau theo sơ đồ 6.1 của BRD tổng quan: giai đoạn 5 cần cả cổng 3 và cổng 4 |
| BR-COR-02 | Quyền chặn | KHI một CHK loại Chặn không đạt THÌ cổng ở trạng thái Máy kiểm không đạt và không trình ký được | Không có ngoại lệ; không có chức năng bỏ qua |
| BR-COR-03 | Review không chặn | KHI tác tử review gắn cờ THÌ cổng vẫn chuyển sang Chờ ký; người ký phải ghi cách xử lý cho từng điểm gắn cờ trước khi duyệt | Cách xử lý: Đã sửa, Chấp nhận, Không áp dụng |
| BR-COR-04 | Hiệu lực chữ ký | KHI tệp nguồn của tài liệu thay đổi sau thời điểm ký THÌ hồ sơ ký hết hiệu lực, tài liệu về Nháp và cổng về Đang soạn. NGOẠI LỆ: thay đổi qua CR theo BR-COR-06 | So sánh bằng mã commit ghi trong hồ sơ ký |
| BR-COR-05 | Mã không tái sử dụng | KHI một mục có mã bị bỏ THÌ mục được giữ lại với ghi chú "Không áp dụng" và lý do; mã không cấp cho mục khác | Theo quy ước của bộ skill SRS |
| BR-COR-06 | Thay đổi sau khi ký | KHI cần sửa tài liệu Đã ký THÌ phải có CR ở trạng thái Đã duyệt trỏ tới tài liệu đó | Tài liệu chuyển sang Cần cập nhật, không về Nháp |
| BR-COR-07 | Lan truyền mở lại | KHI một CR được duyệt THÌ mọi cổng có tài liệu trong danh sách tác động chuyển sang Mở lại, và các giai đoạn phía sau cổng đó không nộp được vào cổng cho tới khi cổng về Đã ký | Công việc đang soạn ở giai đoạn sau không bị xóa |
| BR-COR-08 | Đồng bộ hai ngôn ngữ | KHI hai bản ngôn ngữ của một tài liệu khác nhau về tập mã định danh hoặc số phiên bản THÌ CHK-COR-06 không đạt | Bản gốc là bản có hiệu lực khi hai bản khác nghĩa |
| BR-COR-09 | Một dự án, một repo | KHI tạo dự án THÌ repo được chọn không thuộc dự án nào khác | Bảo đảm lịch sử commit là lịch sử của một dự án |

## 7. Kiểm tra dùng chung cho mọi cổng

<!-- sdlc:table declares=CHK -->
| Mã | Kiểm tra | Loại |
|---|---|---|
| CHK-COR-01 | Mọi mã đúng định dạng ở mục 3.3 | Chặn |
| CHK-COR-02 | Không có mã trùng trong toàn dự án | Chặn |
| CHK-COR-03 | Mọi mã được tham chiếu đều tồn tại | Chặn |
| CHK-COR-04 | Không có mã mồ côi ở các tầng mà giai đoạn hiện tại chịu trách nhiệm | Chặn |
| CHK-COR-05 | Tài liệu có đủ các mục bắt buộc của template; không còn mục trống hoặc chữ mẫu của template | Chặn |
| CHK-COR-06 | Hai bản ngôn ngữ cùng tập mã định danh và cùng số phiên bản | Chặn |
| CHK-COR-07 | Mọi nội dung "(chờ xác nhận)" trỏ tới một điểm mở tồn tại trong tài liệu | Chặn |
| CHK-COR-08 | Bảng ghi nhận thay đổi có dòng cho phiên bản hiện tại | Chặn |
| CHK-COR-09 | Không có từ thuộc danh mục từ mơ hồ của gói miền | Chặn ở giai đoạn 2; Gắn cờ ở các giai đoạn khác |
| CHK-COR-10 | Thuật ngữ dùng đúng bảng thuật ngữ của gói miền | Gắn cờ |
| CHK-COR-11 | Số điểm mở còn lại trong tài liệu | Thống kê |

## 8. Nhóm màn hình của nền tảng web

Danh sách mức nghiệp vụ; mã SCR và đặc tả chi tiết thuộc SRS.

| Nhóm | Màn hình |
|---|---|
| Dự án | Danh sách dự án; tạo dự án; tổng quan dự án với 8 giai đoạn; cấu hình dự án |
| Giai đoạn | Không gian làm việc của giai đoạn: đầu vào, chạy tác tử, danh sách tài liệu, trạng thái cổng |
| Tài liệu | Xem và sửa tài liệu; so sánh phiên bản; chuyển ngôn ngữ; xuất bản |
| Cổng | Kết quả CHK; điểm gắn cờ của review; ký duyệt; lịch sử hồ sơ ký |
| Truy vết | Ma trận truy vết; tra cứu theo mã |
| Thay đổi | Danh sách CR; tạo CR; danh sách tác động |
| Báo cáo | Thời gian và chi phí theo giai đoạn; tỷ lệ qua cổng lần đầu |
| Quản trị | Người dùng và vai trò; kết nối Claude; gói miền |

## 9. Tiêu chí nghiệm thu

1. Tạo dự án mẫu trên web và gắn với một repo trống trong tối đa 5 bước nhập liệu.
2. Trên dự án mẫu có cài sẵn 1 mã trùng, 1 mã mồ côi và 1 tham chiếu tới mã không tồn tại, lệnh kiểm tra truy vết báo đúng cả 3 vi phạm kèm vị trí, và cho cùng kết quả trên web và trong CI.
3. Một tài liệu có CHK loại Chặn không đạt không trình ký được bằng bất kỳ thao tác nào trên web.
4. Sửa tệp nguồn của một tài liệu Đã ký mà không có CR làm tài liệu về Nháp và cổng về Đang soạn.
5. Một CR trên một BO của dự án mẫu liệt kê đúng danh sách tác động theo đáp án của bộ đề đánh giá, và mở lại đúng các cổng liên quan.
6. Một tài liệu xuất được ra DOCX và HTML ở cả hai ngôn ngữ; bản xuất ghi đúng phiên bản, trạng thái và mã commit.
7. Kết nối Claude chạy được bằng tài khoản thuê bao và bằng khóa API; khóa API không xuất hiện trong repo.

## 10. Giả định, rủi ro và điểm mở riêng

| Loại | Nội dung |
|---|---|
| Quyết định | Dự án mẫu là chính SDLC Studio (quyết định 14 của BRD tổng quan) |
| Quyết định | Nền tảng web tự cài, chạy trên máy của người dùng, đọc và ghi trực tiếp vào repo git cục bộ (quyết định 17 của BRD tổng quan) |
| Giả định | Điều khoản gói thuê bao Claude cho phép chạy tác tử từ ứng dụng web tự cài (GD-06 của BRD tổng quan); chưa kiểm tra |
| Rủi ro | Người soạn và người ký là một người ở các pha đầu, nên chữ ký không có giá trị kiểm soát độc lập. Xử lý: BRQ-COR-41 ghi rõ trong hồ sơ; máy kiểm và review độc lập là lớp kiểm soát chính |
| Rủi ro | Người dùng sửa tệp trực tiếp trong repo, ngoài nền tảng web. Xử lý: BR-COR-04 dựa trên mã commit nên vẫn phát hiện được |
| Điểm mở 00-1 | Định dạng tệp nguồn của tài liệu (Markdown kèm phần đầu có cấu trúc, hay định dạng khác). Quyết định ở TSD |
| Điểm mở 00-2 | Ba mức rủi ro ứng với những cổng và vai trò ký nào. Khuyến nghị: hoãn tới pha 4, các pha đầu dùng một mức với đủ 8 cổng |
| Điểm mở 00-3 | Có cần đăng nhập nhiều người dùng ở pha 0 hay chỉ một người dùng cục bộ. Khuyến nghị: một người dùng cục bộ, giữ mô hình vai trò trong dữ liệu |
