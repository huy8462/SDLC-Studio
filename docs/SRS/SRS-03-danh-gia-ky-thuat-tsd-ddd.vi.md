---
sdlc: 1
id: SRS-03
type: SRS
stage: 2
title: "SRS-03. Giai đoạn 3: đánh giá kỹ thuật, TSD và DDD"
language: vi
version: "0.3"
---
# SRS-03. Giai đoạn 3: đánh giá kỹ thuật, TSD và DDD

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-03 |
| Phiên bản | 0.3 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026. Bản 0.2 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.1 |
| BRD nguồn | [BRD-03](../BRD/BRD-03-danh-gia-ky-thuat-tsd-ddd.vi.md) bản 0.2: BRQ-S3-11 đến BRQ-S3-23, BR-S3-01 đến 06, CHK-S3-01 đến 12 |
| Chức năng | 13 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-03 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 29/11/2026 | FR-S3-01, FR-S3-03, FR-S3-05, FR-S3-06, FR-S3-09 | FR dẫn tới BR-S3-01 đến 06, BR-S3-22, BR-S3-24 | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.2 |
| 0.2 | 30/11/2026 | BR-S3-22 đến 24 | Thêm nhãn Phạm vi, KHI, THÌ; nội dung quy tắc giữ nguyên | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.3 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S3-01 đến FR-S3-13 ứng lần lượt với BRQ-S3-11 đến BRQ-S3-23.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp chuyển SRS đã ký thành hai tài liệu kỹ thuật: TSD nêu kiến trúc, công nghệ và lý do chọn; DDD nêu thiết kế đủ chi tiết để lập trình gồm dữ liệu, API, luồng xử lý, trạng thái.

### 1.2. Phạm vi

Trong phạm vi: ràng buộc kỹ thuật, phương án kiến trúc và bảng so sánh, ADR, sơ đồ kiến trúc 3 mức, danh sách CMP, công nghệ, bảng gán FR và NFR vào CMP, mô hình dữ liệu, đặc tả API chi tiết và đối chiếu với SRS, sơ đồ tuần tự và trạng thái, mô hình mối đe dọa, cổng 3. Màn hình SCR-39 đến SCR-46.

Ngoài phạm vi: viết mã nguồn (giai đoạn 5); dựng hạ tầng thật (giai đoạn 7); thiết kế giao diện (giai đoạn 4).

Giai đoạn 3 và giai đoạn 4 cùng mở khi cổng 2 Đã ký (chờ xác nhận, Open item 31).

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Kiến trúc sư | Người soạn, Người ký | Nhập ràng buộc, điều khiển tác tử, chọn phương án, ký TSD và DDD |
| An toàn thông tin | Người ký | Rà soát mô hình mối đe dọa, ký TSD |
| Trưởng nhóm kỹ thuật | Người xem | Rà soát tính khả thi của DDD |
| Tác tử kiến trúc | (tác tử) | Đề xuất phương án, soạn TSD |
| Tác tử thiết kế chi tiết | (tác tử) | Soạn DDD theo từng CMP |
| Tác tử review | (tác tử) | Rà soát trong phiên riêng |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | SRS ở trạng thái Đã ký (bắt buộc) | `docs/SRS` |
| Đầu vào | Ràng buộc kỹ thuật do người dùng nhập | `docs/TSD` |
| Đầu vào | Mã nguồn hiện có của hệ thống đang chạy (không bắt buộc) | Repo của dự án |
| Đầu ra | TSD, sinh mã CMP và ADR; gồm mô hình mối đe dọa | `docs/TSD` |
| Đầu ra | DDD: mô hình dữ liệu, đặc tả API ở định dạng máy đọc được, sơ đồ | `docs/DDD` |
| Đầu ra | Bảng gán FR, NFR vào CMP | `docs/TSD`; là một phần của ma trận truy vết |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[SRS Đã ký] --> B[Nhập ràng buộc kỹ thuật: SCR-39]
    B --> C[Tác tử nêu 2 đến 3 phương án, so theo từng NFR: SCR-40]
    C --> D[Kiến trúc sư chọn phương án; ghi ADR: SCR-41]
    D --> E[Tác tử soạn TSD: sơ đồ 3 mức, CMP, công nghệ, mối đe dọa]
    E --> F[Tác tử gán FR, NFR vào CMP: SCR-43]
    F --> G[Tác tử soạn DDD theo từng CMP]
    G --> H[Hệ thống đối chiếu API của DDD với SRS: SCR-45]
    H -- Lệch do SRS thiếu hoặc không khả thi --> I[Tạo CR trên SRS: FR-S3-13]
    H -- Lệch do DDD --> G
    H -- Khớp --> J[Nộp TSD và DDD vào cổng 3]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Kiến trúc sư | Nhập danh sách ràng buộc kỹ thuật | SCR-39 | Kiểm tra trùng và mâu thuẫn; lưu | 2 | ERR-S3-02 |
| 2 | Kiến trúc sư | Bấm đề xuất phương án | SCR-06 | Chạy tác tử kiến trúc; với hệ thống đang chạy, tác tử đọc mã nguồn và ghi kiến trúc hiện trạng trước | 3 | FR-S3-02, FR-S3-12 |
| 3 | Kiến trúc sư | Xem bảng so sánh; chọn một phương án cho từng quyết định | SCR-40, SCR-41 | Ghi ADR ở trạng thái Đã chọn; các phương án khác ghi vào phần phương án đã loại | 4 | ERR-S3-01 |
| 4 | Kiến trúc sư | Bấm soạn TSD | SCR-06 | Chạy tác tử; cấp mã CMP; lưu sơ đồ, công nghệ, mô hình mối đe dọa | 5 | FR-S3-04, FR-S3-05, FR-S3-11 |
| 5 | Kiến trúc sư | Rà bảng gán; sửa | SCR-43 | Tính số FR, NFR chưa gán và số CMP chưa có yêu cầu | 6 | FR-S3-06 |
| 6 | Kiến trúc sư | Bấm soạn DDD | SCR-06 | Chạy tác tử lần lượt theo từng CMP; commit sau mỗi CMP | 7 | FR-S3-07 đến 10, FR-S3-14 |
| 7 | Kiến trúc sư | Xem kết quả đối chiếu API | SCR-45 | So từng API của SRS với điểm cuối trong DDD theo BR-S3-21 | 6, 8 hoặc tạo CR | FR-S3-09 |
| 8 | Kiến trúc sư | Nộp vào cổng 3 | SCR-06 | Theo SRS-00 mục 2.1 | Kết thúc | |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-13.1 | Nhập ràng buộc kỹ thuật | Kiến trúc sư | Must Have | FR-S3-01 |
| UC-13.2 | So sánh và chọn phương án kiến trúc | Kiến trúc sư, tác tử kiến trúc | Must Have | FR-S3-02, FR-S3-03, FR-S3-12 |
| UC-13.3 | Soạn TSD và gán yêu cầu vào thành phần | Kiến trúc sư, tác tử kiến trúc | Must Have | FR-S3-04 đến 06, FR-S3-11 |
| UC-13.4 | Soạn DDD và đối chiếu API với SRS | Kiến trúc sư, tác tử thiết kế chi tiết | Must Have | FR-S3-07 đến 10, FR-S3-14 |
| UC-13.5 | Tạo CR trên SRS từ giai đoạn 3 | Kiến trúc sư | Must Have | FR-S3-13 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-13.2 |
| Name | So sánh và chọn phương án kiến trúc |
| Description | Là kiến trúc sư, tôi muốn thấy ít nhất 2 phương án kiến trúc được so theo từng NFR của SRS để chọn có căn cứ và có ghi nhận |
| Actor(s) | Kiến trúc sư; tác tử kiến trúc |
| Priority | Must Have |
| Trigger | Kiến trúc sư bấm "Đề xuất phương án" trên SCR-06 |
| Pre-Condition(s) | Cổng 2 ở Đã ký; ràng buộc kỹ thuật đã lưu (danh sách rỗng là hợp lệ) |
| Post-Condition(s) | Mỗi quyết định kiến trúc có một ADR ở trạng thái Đã chọn, ghi bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan |
| Basic Flow | 1. Hệ thống chạy tác tử kiến trúc với SRS và ràng buộc kỹ thuật. 2. Tác tử ghi từ 2 đến 3 phương án, mỗi phương án có ưu điểm, nhược điểm và mức đáp ứng từng NFR theo BR-S3-23. 3. Hệ thống hiển thị bảng so sánh trên SCR-40, mỗi dòng là một NFR, mỗi cột là một phương án. 4. Kiến trúc sư chọn một phương án và nhập lý do. 5. Hệ thống tạo ADR ở trạng thái Đã chọn, cấp mã ADR, commit |
| Alternative Flow | 1a. Dự án có mã nguồn hiện có: tác tử ghi mục "kiến trúc hiện trạng" trước khi nêu phương án (FR-S3-12). 4a. Kiến trúc sư yêu cầu tác tử nêu thêm một phương án: hệ thống chạy lại bước 1 và giữ các phương án đã có |
| Exception Flow | 4b. Chỉ có 1 phương án: ERR-S3-01. 4c. Phương án được chọn dùng công nghệ thuộc danh sách "không được dùng": hệ thống cảnh báo trên SCR-40; nếu vẫn chọn thì CHK-S3-07 sẽ không đạt khi nộp |
| Business Rules | BR-S3-04, BR-S3-05, BR-S3-06, BR-S3-22, BR-S3-23 |
| Non-Functional Requirement | NFR-07, NFR-15 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S3-01 | Người dùng nhập ràng buộc kỹ thuật thành danh sách có cấu trúc, mỗi dòng thuộc một trong ba loại: bắt buộc dùng, không được dùng, sẵn có (BR-S3-06) | BRQ-S3-11 | Bắt buộc | 2 |
| FR-S3-02 | Hệ thống nêu tối thiểu 2 và tối đa 3 phương án kiến trúc, kèm bảng so sánh mức đáp ứng từng NFR của SRS theo BR-S3-23 | BRQ-S3-12 | Bắt buộc | 2 |
| FR-S3-03 | Mỗi quyết định kiến trúc được ghi thành một ADR có: mã, trạng thái (Đề xuất, Đã chọn, Bị thay thế), bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan (BR-S3-05, BR-S3-22) | BRQ-S3-13 | Bắt buộc | 2 |
| FR-S3-04 | TSD có sơ đồ kiến trúc ở 3 mức: ngữ cảnh hệ thống, khối triển khai, thành phần. Mỗi thành phần có mã CMP, tên và trách nhiệm | BRQ-S3-14 | Bắt buộc | 2 |
| FR-S3-05 | Mỗi công nghệ được chọn ghi: tên, phiên bản, giấy phép, lý do chọn, mã ADR liên quan (BR-S3-04) | BRQ-S3-15 | Bắt buộc | 2 |
| FR-S3-06 | Hệ thống lập bảng gán mỗi FR và mỗi NFR của pha hiện tại vào ít nhất một CMP, và hiển thị số FR, NFR chưa gán cùng số CMP chưa có yêu cầu (BR-S3-01, BR-S3-02, BR-S3-24) | BRQ-S3-16 | Bắt buộc | 2 |
| FR-S3-07 | DDD có mô hình dữ liệu gồm thực thể, thuộc tính, kiểu, ràng buộc, quan hệ, và sơ đồ quan hệ thực thể | BRQ-S3-17 | Bắt buộc | 2 |
| FR-S3-08 | DDD có đặc tả API chi tiết ở định dạng máy đọc được. Mỗi API của SRS ứng với ít nhất một điểm cuối trong đặc tả, và điểm cuối đó ghi mã API của SRS | BRQ-S3-18 | Bắt buộc | 2 |
| FR-S3-09 | Hệ thống đối chiếu đặc tả API chi tiết với đặc tả API của SRS về tên trường, kiểu, tính bắt buộc và mã lỗi theo BR-S3-21, và hiển thị từng khác biệt (BR-S3-03) | BRQ-S3-19 | Bắt buộc | 2 |
| FR-S3-10 | DDD có một sơ đồ tuần tự cho mỗi UC và một sơ đồ trạng thái cho mỗi đối tượng có trạng thái nêu trong SRS; mỗi sơ đồ ghi mã UC hoặc tên đối tượng | BRQ-S3-20 | Bắt buộc | 2 |
| FR-S3-11 | Mô hình mối đe dọa liệt kê tài sản, ranh giới tin cậy, mối đe dọa và biện pháp. Mỗi biện pháp ghi mã của một NFR bảo mật hoặc một CMP (chờ xác nhận, Open item 32) | BRQ-S3-21 | Nên có | 2 |
| FR-S3-12 | Với hệ thống đang chạy, tác tử đọc mã nguồn hiện có trong repo và ghi mục "kiến trúc hiện trạng" vào TSD trước khi đề xuất thay đổi | BRQ-S3-22 | Nên có | 2 |
| FR-S3-13 | Từ màn hình của giai đoạn 3, người dùng mở biểu mẫu CR trên SRS đã điền sẵn mã FR, NFR hoặc API liên quan | BRQ-S3-23 | Bắt buộc | 2 |
| FR-S3-14 | Hệ thống soạn DDD lần lượt theo từng CMP, commit sau mỗi CMP, và soạn tiếp được từ CMP chưa có sau khi bị dừng | BRQ-S3-17 | Bắt buộc | 2 |

## 5. Quy tắc nghiệp vụ

BR-S3-01 đến BR-S3-06 giữ nguyên mã và nội dung ở mục 6 của BRD-03. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S3-21 | Cách đối chiếu API | Phạm vi: mọi API và EVT của SRS thuộc pha hiện tại. Với mỗi API của SRS, hệ thống tìm các điểm cuối trong DDD ghi mã API đó, rồi so 4 thuộc tính: tên trường, kiểu, tính bắt buộc, mã lỗi. KHI một trường của SRS không có trong DDD, hoặc khác kiểu, hoặc khác tính bắt buộc, hoặc một mã lỗi của SRS không có trong DDD, hoặc DDD có trường hay mã lỗi mà SRS không có THÌ ghi một khác biệt. NGOẠI LỆ: trường của DDD được đánh dấu "kỹ thuật" và có ghi mã ADR | Số khác biệt lớn hơn 0 làm CHK-S3-04 không đạt (BR-S3-03) |
| BR-S3-22 | Vòng đời ADR | Phạm vi: mọi ADR của dự án. KHI một ADR mới thay một ADR ở trạng thái Đã chọn THÌ ADR cũ chuyển sang Bị thay thế và ghi mã ADR thay nó. ADR không bị xóa | Chuyển trạng thái hợp lệ: Đề xuất sang Đã chọn; Đã chọn sang Bị thay thế |
| BR-S3-23 | Mức đáp ứng NFR của một phương án | Phạm vi: bảng so sánh phương án của giai đoạn 3. KHI ghi một ô của bảng so sánh THÌ ô nhận một trong 3 giá trị: Đáp ứng, Đáp ứng một phần, Không đáp ứng, kèm lý do từ 1 đến 500 ký tự | Ô trống làm phương án không chọn được |
| BR-S3-24 | Phạm vi theo pha | Phạm vi: CHK của giai đoạn 3. KHI kiểm tra phủ yêu cầu (BR-S3-01) THÌ chỉ tính FR, NFR có pha nhỏ hơn hoặc bằng pha hiện tại của dự án | FR của pha sau chưa gán không làm cổng bị chặn |

## 6. Dữ liệu

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Ràng buộc kỹ thuật | Loại (bắt buộc dùng, không được dùng, sẵn có); tên công nghệ hoặc hạ tầng; phiên bản; ghi chú | Một tên không thuộc cùng lúc "bắt buộc dùng" và "không được dùng" |
| Phương án kiến trúc | Tên; mô tả; ưu điểm; nhược điểm; mức đáp ứng từng NFR | Mỗi quyết định có 2 đến 3 phương án |
| ADR | Mã; tiêu đề; trạng thái; bối cảnh; quyết định; phương án đã loại; hệ quả; NFR liên quan; ADR thay thế | Theo BR-S3-22 |
| CMP | Mã; tên; trách nhiệm; mức sơ đồ; loại (nghiệp vụ, hạ tầng dùng chung); ADR giải thích (với loại hạ tầng) | |
| Công nghệ | Tên; phiên bản; giấy phép; lý do chọn; ADR | Có ADR, phiên bản, giấy phép |
| Gán yêu cầu | Mã FR hoặc NFR; mã CMP; cách đáp ứng (với NFR) | |
| Thực thể dữ liệu | Tên; thuộc tính (tên, kiểu, ràng buộc); quan hệ; CMP hoặc API sử dụng | Được ít nhất 1 API hoặc CMP sử dụng |
| Điểm cuối API | Mã API của SRS; đường dẫn và phương thức, hoặc tên sự kiện; trường vào, trường ra (tên, kiểu, bắt buộc, đánh dấu kỹ thuật); mã lỗi | Ghi ít nhất 1 mã API của SRS |
| Sơ đồ | Loại (ngữ cảnh, khối triển khai, thành phần, quan hệ thực thể, tuần tự, trạng thái); mã UC hoặc tên đối tượng; mô tả dạng văn bản | |
| Mối đe dọa | Tài sản; ranh giới tin cậy; mối đe dọa; biện pháp; NFR hoặc CMP của biện pháp | |

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 3 dùng chung SCR-06, SCR-07 (trình soạn TSD, DDD), SCR-10, SCR-11 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-39 | Ràng buộc kỹ thuật | Biểu mẫu ở mục 7.2; bảng ràng buộc theo 3 loại | FR-S3-01 | Sửa: Người soạn |
| SCR-40 | So sánh phương án kiến trúc | Bảng NFR × phương án với mức đáp ứng và lý do; ưu, nhược điểm; cảnh báo công nghệ bị cấm; nút chọn | FR-S3-02 | Chọn: Người soạn |
| SCR-41 | ADR | Danh sách ADR theo trạng thái; chi tiết từng ADR; liên kết tới ADR thay thế | FR-S3-03 | Mọi quyền |
| SCR-42 | Sơ đồ kiến trúc và CMP | Ba sơ đồ theo mức; bảng CMP với trách nhiệm; bảng công nghệ | FR-S3-04, FR-S3-05, FR-S3-12 | Mọi quyền |
| SCR-43 | Bảng gán FR, NFR vào CMP | Ma trận yêu cầu × CMP; số yêu cầu chưa gán; số CMP chưa có yêu cầu; sửa gán | FR-S3-06 | Sửa: Người soạn |
| SCR-44 | Mô hình dữ liệu | Sơ đồ quan hệ thực thể; bảng thuộc tính; nơi sử dụng | FR-S3-07 | Mọi quyền |
| SCR-45 | Đặc tả API và đối chiếu | Danh sách điểm cuối theo mã API; bảng khác biệt với SRS; nút tạo CR trên SRS | FR-S3-08, FR-S3-09, FR-S3-10, FR-S3-13 | Tạo CR: Người soạn |
| SCR-46 | Mô hình mối đe dọa | Bảng tài sản, ranh giới, mối đe dọa, biện pháp; đánh dấu mối đe dọa chưa có biện pháp | FR-S3-11 | Mọi quyền |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-39 Ràng buộc kỹ thuật:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Loại | Chọn một | M | Bắt buộc dùng | Bắt buộc dùng; Không được dùng; Sẵn có |
| 2 | Tên công nghệ hoặc hạ tầng | Văn bản | M | (trống) | 1 đến 100 ký tự; trùng tên khác loại mâu thuẫn: ERR-S3-02 |
| 3 | Phiên bản | Văn bản | O | (trống) | Tối đa 50 ký tự |
| 4 | Ghi chú | Văn bản | O | (trống) | Tối đa 500 ký tự |

SCR-40 Chọn phương án:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Phương án được chọn | Chọn một | M | (trống) | Phải có ít nhất 2 phương án: ERR-S3-01; phương án còn ô trống trong bảng so sánh: ERR-S3-04 |
| 2 | Lý do chọn | Văn bản nhiều dòng | M | (trống) | 10 đến 2.000 ký tự; ghi vào phần "quyết định" của ADR |

## 8. Tích hợp

Giai đoạn 3 không có giao diện tích hợp riêng. Tác tử đi qua API-01; đọc mã nguồn hiện có qua API-02. Định dạng máy đọc được của đặc tả API và bộ quy tắc kiểm tra định dạng (CHK-S3-03) do TSD của SDLC Studio chọn.

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S3-01 | Chọn phương án khi quyết định có dưới 2 phương án | Cần ít nhất 2 phương án để chọn | Không tạo ADR | Yêu cầu tác tử nêu thêm phương án | SCR-40 |
| ERR-S3-02 | Một tên vừa thuộc "bắt buộc dùng" vừa thuộc "không được dùng" | Ràng buộc mâu thuẫn, kèm tên | Không lưu dòng mới | Sửa một trong hai dòng | SCR-39 |
| ERR-S3-03 | Đặc tả API chi tiết không đọc được theo định dạng đã chọn | Đặc tả API không hợp lệ, kèm vị trí | Không chạy đối chiếu; CHK-S3-03 không đạt khi nộp | Sửa đặc tả | SCR-45 |
| ERR-S3-04 | Phương án được chọn còn ô trống trong bảng so sánh | Phương án chưa được đánh giá đủ theo NFR | Không tạo ADR | Bổ sung mức đáp ứng và lý do | SCR-40 |

## 10. Cổng 3

Vai trò ký mặc định: Kiến trúc sư ký TSD và DDD; An toàn thông tin ký TSD. Tầng mà cổng 3 chịu trách nhiệm cho CHK-COR-04: CMP (nối lên FR hoặc NFR) và ADR (nối lên NFR hoặc CMP).

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S3-01 | Chặn | Mọi FR, NFR có pha nhỏ hơn hoặc bằng pha hiện tại | Mỗi mã được gán vào ít nhất một CMP (BR-S3-01, BR-S3-24) | Mã FR hoặc NFR |
| CHK-S3-02 | Chặn | Mọi CMP | Mỗi CMP có ít nhất một FR hoặc NFR; hoặc thuộc loại hạ tầng dùng chung và có ADR (BR-S3-02) | Mã CMP |
| CHK-S3-03 | Chặn | Đặc tả API chi tiết | Đọc được và không vi phạm bộ quy tắc kiểm tra định dạng | Vị trí, quy tắc bị vi phạm |
| CHK-S3-04 | Chặn | Kết quả đối chiếu theo BR-S3-21 | Số khác biệt bằng 0 | Mã API, trường hoặc mã lỗi, giá trị ở SRS, giá trị ở DDD |
| CHK-S3-05 | Chặn | Bảng công nghệ | Mỗi công nghệ có ADR tồn tại, có phiên bản và giấy phép (BR-S3-04) | Tên công nghệ, phần còn thiếu |
| CHK-S3-06 | Chặn | Mọi NFR | Mỗi NFR được ít nhất một ADR ghi là liên quan, hoặc có cách đáp ứng trong bảng gán (BR-S3-05) | Mã NFR |
| CHK-S3-07 | Chặn | Bảng công nghệ và ràng buộc kỹ thuật | Không công nghệ nào trùng tên với một dòng "không được dùng" (BR-S3-06) | Tên công nghệ |
| CHK-S3-08 | Chặn | Mọi UC và mọi đối tượng có trạng thái trong SRS, thuộc pha hiện tại | Mỗi UC có một sơ đồ tuần tự ghi mã UC; mỗi đối tượng có một sơ đồ trạng thái ghi tên đối tượng | Mã UC hoặc tên đối tượng |
| CHK-S3-09 | Chặn | Mọi thực thể dữ liệu | Mỗi thực thể được ít nhất một điểm cuối API hoặc một CMP sử dụng | Tên thực thể |
| CHK-S3-10 | Gắn cờ | Mô hình mối đe dọa | Mỗi mối đe dọa có ít nhất một biện pháp | Mối đe dọa |
| CHK-S3-11 | Gắn cờ | Từng NFR và phương án đã chọn | Tác tử review đánh giá phương án đáp ứng được ngưỡng của NFR | Mã NFR, lý do |
| CHK-S3-12 | Thống kê | TSD, DDD | (không có điều kiện đạt) | Số CMP, ADR, thực thể, điểm cuối API |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Từ SRS đã ký của dự án mẫu, hệ thống tạo TSD và DDD có đủ ADR, sơ đồ 3 mức, bảng công nghệ, bảng gán, mô hình dữ liệu, đặc tả API, sơ đồ tuần tự và trạng thái | FR-S3-03 đến 10 |
| 2 | Tỷ lệ FR và NFR của pha hiện tại được gán vào CMP là 100,0 % | FR-S3-06, CHK-S3-01 |
| 3 | DDD có cài sẵn 1 trường API khác kiểu so với SRS, 1 FR chưa gán CMP và 1 công nghệ không có ADR bị cổng 3 chặn với đúng 3 vi phạm thuộc CHK-S3-04, CHK-S3-01, CHK-S3-05 | Cổng 3 |
| 4 | Một CR đổi một API trong SRS mở lại cổng 3, và danh sách tác động có đúng các điểm cuối và sơ đồ tuần tự trong đáp án | FR-CHG-02, FR-CHG-05 |
| 5 | Chọn phương án khi chỉ có 1 phương án bị từ chối với ERR-S3-01 | FR-S3-02 |
| 6 | Một trường DDD đánh dấu "kỹ thuật" có ADR không bị tính là khác biệt; bỏ ADR thì bị tính | BR-S3-21 |

TSD của chính SDLC Studio trên dự án mẫu sẽ quyết định Open item 21, 24, 26, 36, 37, 42.

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S3-11 | BRQ-S3-01 | FR-S3-01 |
| BRQ-S3-12 | BRQ-S3-01 | FR-S3-02 |
| BRQ-S3-13 | BRQ-S3-01 | FR-S3-03 |
| BRQ-S3-14 | BRQ-S3-01 | FR-S3-04 |
| BRQ-S3-15 | BRQ-S3-01 | FR-S3-05 |
| BRQ-S3-16 | BRQ-S3-03 | FR-S3-06 |
| BRQ-S3-17 | BRQ-S3-01 | FR-S3-07, FR-S3-14 |
| BRQ-S3-18 | BRQ-S3-01 | FR-S3-08 |
| BRQ-S3-19 | BRQ-S3-03 | FR-S3-09 |
| BRQ-S3-20 | BRQ-S3-01 | FR-S3-10 |
| BRQ-S3-21 | BRQ-S3-02 | FR-S3-11 |
| BRQ-S3-22 | BRQ-S3-01 | FR-S3-12 |
| BRQ-S3-23 | BRQ-S3-01 | FR-S3-13 |

13 trên 13 yêu cầu chi tiết của BRD-03 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 21, 24, 26, 31, 32, 36, 37, 42, 48.
