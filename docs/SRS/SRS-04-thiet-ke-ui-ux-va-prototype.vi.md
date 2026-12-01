---
sdlc: 1
id: SRS-04
type: SRS
stage: 2
title: "SRS-04. Giai đoạn 4: thiết kế UI/UX và prototype"
language: vi
version: "0.5"
---
# SRS-04. Giai đoạn 4: thiết kế UI/UX và prototype

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-04 |
| Phiên bản | 0.5 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026; bản 0.2 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.3 ghi nhận chủ sản phẩm chốt ngày 29/11/2026 Open item 33, 34, 35; bản 0.4 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.1 |
| BRD nguồn | [BRD-04](../BRD/BRD-04-thiet-ke-ui-ux-va-prototype.vi.md) bản 0.2: BRQ-S4-11 đến BRQ-S4-21, BR-S4-01 đến 06, CHK-S4-01 đến 11 |
| Chức năng | 14 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-04 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 29/11/2026 | FR-S4-07, BR-S4-22, mục 6, mục 7.2, CHK-S4-08, CHK-S4-10, tiêu chí chấp nhận 5, mục 13 | Ảnh chụp là bằng chứng sinh lại được: repo chỉ lưu chỉ mục ảnh và ảnh của trạng thái mặc định, ảnh của trạng thái khác chụp lại khi cần; CHK-S4-10 so khớp thông báo lỗi sau khi bỏ phần đuôi ", kèm …"; thêm bảng trường của SCR-47 (1 trường); đóng Open item 48 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Mục 1.2, FR-S4-07, FR-S4-08, FR-S4-11, BR-S4-24, mục 13 | Bỏ ghi chú chờ xác nhận: WCAG 2.2 mức AA và hai mức cao nhất là "nghiêm trọng"; kích thước mặc định 1440 × 900 và 390 × 844; không tích hợp công cụ thiết kế bên ngoài ở Pha 2 | Chủ sản phẩm chốt Open item 33, 34, 35 ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S4-01, FR-S4-04, FR-S4-06, FR-S4-08, FR-S4-09 | FR dẫn tới BR-S4-01 đến 06, BR-S4-23, BR-S4-24 | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S4-21 đến 24 | Thêm nhãn Phạm vi, KHI, THÌ; nội dung quy tắc giữ nguyên | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.5 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S4-01 đến FR-S4-11 ứng lần lượt với BRQ-S4-11 đến BRQ-S4-21.

Trong tài liệu này, "SCR" chỉ màn hình của dự án đang được thiết kế, lấy từ SRS của dự án đó. Màn hình của chính SDLC Studio dùng cho giai đoạn 4 là SCR-47 đến SCR-52.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp chuyển các màn hình SCR của SRS thành thiết kế giao diện và prototype bấm được, để nghiệp vụ duyệt trước khi lập trình.

### 1.2. Phạm vi

Trong phạm vi: bộ quy chuẩn giao diện, sơ đồ luồng màn hình, thiết kế từng SCR theo trạng thái, prototype, ảnh chụp, kiểm tra khả năng truy cập, nhận xét của nghiệp vụ, cổng 4. Màn hình SCR-47 đến SCR-52. Tích hợp API-07.

Ngoài phạm vi: mã nguồn giao diện của sản phẩm thật (giai đoạn 5); nghiên cứu người dùng bằng phỏng vấn; thiết kế nhận diện thương hiệu; tích hợp công cụ thiết kế bên ngoài ở Pha 2 (chủ sản phẩm chốt ngày 29/11/2026).

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Thiết kế UI/UX | Người soạn | Điều khiển tác tử, chỉnh thiết kế, xử lý nhận xét |
| Đơn vị nghiệp vụ | Người ký | Dùng thử prototype, ghi nhận xét, ký |
| Trưởng thiết kế | Người ký | Duyệt bộ quy chuẩn, ký thiết kế |
| Tác tử thiết kế | (tác tử) | Soạn bộ quy chuẩn, thiết kế màn hình, dựng prototype |
| Tác tử review | (tác tử) | Rà soát trong phiên riêng, gồm xem ảnh chụp màn hình |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | SRS ở trạng thái Đã ký: đặc tả SCR, UC, ERR, phân quyền | `docs/SRS` |
| Đầu vào | Nhận diện có sẵn của tổ chức: màu, phông chữ, logo (không bắt buộc) | `docs/UIUX` |
| Đầu ra | Bộ quy chuẩn giao diện ở định dạng máy đọc được | `docs/UIUX` |
| Đầu ra | Sơ đồ luồng màn hình theo UC; thiết kế từng SCR theo trạng thái | `docs/UIUX` |
| Đầu ra | Prototype chạy trên trình duyệt | `docs/UIUX`, thư mục riêng tách khỏi mã nguồn sản phẩm |
| Đầu ra | Ảnh chụp; kết quả kiểm tra khả năng truy cập; biên bản nhận xét theo SCR | `docs/UIUX` |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[SRS Đã ký] --> B[Tác tử soạn bộ quy chuẩn: SCR-47]
    B --> C{Trưởng thiết kế duyệt bộ quy chuẩn?}
    C -- Chưa --> B
    C -- Duyệt --> D[Tác tử lập sơ đồ luồng màn hình theo UC: SCR-48]
    D --> E[Tác tử thiết kế từng SCR theo trạng thái: SCR-49]
    E --> F[Tác tử dựng prototype nối theo luồng]
    F --> G[Hệ thống chụp ảnh và kiểm tra khả năng truy cập: SCR-51, SCR-52]
    G --> H[Nghiệp vụ dùng thử, ghi nhận xét: SCR-50]
    H --> I{Loại nhận xét}
    I -- Đổi trường, luồng, quy tắc --> J[Tạo CR trên SRS: BR-S4-05]
    I -- Chỉnh thiết kế --> K[Yêu cầu tác tử sửa một màn hình]
    K --> G
    I -- Không còn nhận xét Mới --> L[Nộp vào cổng 4]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Thiết kế UI/UX | Tải nhận diện có sẵn (nếu có); bấm soạn bộ quy chuẩn | SCR-47 | Chạy tác tử thiết kế; lưu bộ quy chuẩn | 2 | FR-S4-01 |
| 2 | Trưởng thiết kế | Duyệt bộ quy chuẩn | SCR-47 | Ghi trạng thái đã duyệt, người duyệt, thời điểm | 3 | FR-S4-12 |
| 3 | Thiết kế UI/UX | Bấm thiết kế | SCR-06 | Chạy tác tử: sơ đồ luồng, thiết kế từng SCR, prototype | 4 | Quy chuẩn chưa duyệt: ERR-S4-01 |
| 4 | Hệ thống | (không có) | SCR-51, SCR-52 | Chụp ảnh từng màn hình ở từng trạng thái và kích thước; chạy kiểm tra khả năng truy cập (API-07) | 5 | FR-S4-07, FR-S4-08 |
| 5 | Đơn vị nghiệp vụ | Bấm qua prototype; ghi nhận xét trên từng màn hình | SCR-50 | Lưu nhận xét ở trạng thái Mới, gắn mã SCR | 6 | FR-S4-09 |
| 6 | Thiết kế UI/UX | Xử lý từng nhận xét: yêu cầu sửa, chuyển thành CR, hoặc không sửa kèm lý do | SCR-50 | Chạy tác tử sửa một màn hình; hoặc mở SCR-16; cập nhật trạng thái nhận xét | 4 hoặc 7 | FR-S4-10, BR-S4-05 |
| 7 | Thiết kế UI/UX | Nộp vào cổng 4 | SCR-06 | Theo SRS-00 mục 2.1 | Kết thúc | |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-14.1 | Soạn và duyệt bộ quy chuẩn giao diện | Thiết kế UI/UX, Trưởng thiết kế | Must Have | FR-S4-01, FR-S4-12 |
| UC-14.2 | Thiết kế màn hình và dựng prototype | Thiết kế UI/UX, tác tử thiết kế | Must Have | FR-S4-02 đến 06, FR-S4-13 |
| UC-14.3 | Chụp ảnh và kiểm tra khả năng truy cập | Hệ thống | Must Have | FR-S4-07, FR-S4-08 |
| UC-14.4 | Dùng thử prototype và ghi nhận xét | Đơn vị nghiệp vụ | Must Have | FR-S4-09 |
| UC-14.5 | Yêu cầu sửa một màn hình | Thiết kế UI/UX, tác tử thiết kế | Must Have | FR-S4-10 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-14.4 |
| Name | Dùng thử prototype và ghi nhận xét |
| Description | Là đơn vị nghiệp vụ, tôi muốn bấm qua prototype và ghi nhận xét ngay trên từng màn hình để thiết kế được chỉnh trước khi lập trình |
| Actor(s) | Đơn vị nghiệp vụ; Thiết kế UI/UX |
| Priority | Must Have |
| Trigger | Người dùng mở SCR-50 |
| Pre-Condition(s) | Prototype đã được dựng; mỗi màn hình của prototype mang mã SCR |
| Post-Condition(s) | Mỗi nhận xét được lưu với mã SCR, người ghi, thời điểm và trạng thái; không còn nhận xét ở trạng thái Mới khi nộp vào cổng |
| Basic Flow | 1. Hệ thống mở prototype trong SCR-50, hiển thị mã SCR và liên kết tới đặc tả SCR, FR liên quan của màn hình đang xem. 2. Người dùng bấm chuyển màn hình theo luồng. 3. Người dùng nhập nhận xét cho màn hình đang xem và bấm "Gửi". 4. Hệ thống lưu nhận xét ở trạng thái Mới. 5. Thiết kế UI/UX mở danh sách nhận xét và chọn cách xử lý cho từng nhận xét |
| Alternative Flow | 5a. "Yêu cầu sửa": hệ thống chạy UC-14.5; khi người soạn nhận kết quả, nhận xét sang Đã sửa. 5b. "Chuyển thành CR": hệ thống mở SCR-16 đã điền mã SCR và nội dung nhận xét; khi CR được lưu, nhận xét sang Chuyển thành CR và ghi mã CR. 5c. "Không sửa": bắt buộc nhập lý do; nhận xét sang Không sửa |
| Exception Flow | 3a. Nhận xét trống: ERR-S4-02. 5d. "Không sửa" không có lý do: ERR-S4-03. 5e. Nhận xét đòi thêm, bỏ, đổi trường, luồng hoặc quy tắc mà người soạn chọn "Yêu cầu sửa": hệ thống không tự phân loại được; tác tử review gắn cờ khi thiết kế lệch bảng trường, và CHK-S4-03 chặn |
| Business Rules | BR-S4-05, BR-S4-06, BR-S4-23 |
| Non-Functional Requirement | NFR-15 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S4-01 | Bộ quy chuẩn giao diện định nghĩa màu, kiểu chữ, khoảng cách và danh sách thành phần dùng lại; mỗi giá trị có tên; lưu ở định dạng máy đọc được để giai đoạn 5 dùng lại (BR-S4-04) | BRQ-S4-11 | Bắt buộc | 2 |
| FR-S4-02 | Hệ thống lập một sơ đồ luồng màn hình cho mỗi UC; mỗi nút là một SCR, mỗi cạnh là một thao tác chuyển màn hình | BRQ-S4-12 | Bắt buộc | 2 |
| FR-S4-03 | Mỗi SCR có thiết kế cho các trạng thái: mặc định, đang tải, rỗng, lỗi, và một trạng thái cho mỗi mức phân quyền nêu trong SRS (BR-S4-21) | BRQ-S4-13 | Bắt buộc | 2 |
| FR-S4-04 | Hệ thống so tập trường trên thiết kế của từng SCR với bảng trường của SRS theo tên trường và báo trường thiếu, trường thừa (BR-S4-03) | BRQ-S4-14 | Bắt buộc | 2 |
| FR-S4-05 | Prototype chạy trên trình duyệt, mở được từ nền tảng web của SDLC Studio, bấm chuyển màn hình theo sơ đồ luồng, và chỉ dùng dữ liệu mẫu | BRQ-S4-15 | Bắt buộc | 2 |
| FR-S4-06 | Mỗi màn hình trong prototype mang mã SCR; trình xem prototype hiển thị mã đó cùng liên kết tới đặc tả SCR và các FR liên quan (BR-S4-01, BR-S4-02) | BRQ-S4-16 | Bắt buộc | 2 |
| FR-S4-07 | Hệ thống chụp ảnh từng màn hình của prototype ở từng trạng thái và từng kích thước do dự án cấu hình, và ghi mã SCR, trạng thái, kích thước, mã commit của prototype cho từng ảnh. Repo lưu chỉ mục ảnh và ảnh của trạng thái mặc định; ảnh của trạng thái khác là bằng chứng sinh lại được, hệ thống chụp lại từ prototype khi cần xem và khi nộp vào cổng, không lưu vào repo (BR-S4-22) (kích thước mặc định: 1440 × 900 và 390 × 844 điểm ảnh, chủ sản phẩm chốt ngày 29/11/2026) | BRQ-S4-17 | Bắt buộc | 2 |
| FR-S4-08 | Hệ thống chạy kiểm tra khả năng truy cập tự động trên từng màn hình và báo từng vi phạm gồm quy tắc, mức, phần tử (bộ tiêu chí: WCAG 2.2 mức AA, chủ sản phẩm chốt ngày 29/11/2026) (BR-S4-24) | BRQ-S4-18 | Bắt buộc | 2 |
| FR-S4-09 | Người dùng ghi nhận xét trên từng màn hình của prototype. Mỗi nhận xét có trạng thái: Mới, Đã sửa, Chuyển thành CR, Không sửa (BR-S4-05, BR-S4-06, BR-S4-23) | BRQ-S4-19 | Bắt buộc | 2 |
| FR-S4-10 | Người dùng yêu cầu tác tử sửa một màn hình bằng lời. Hệ thống chỉ nhận thay đổi ở màn hình đó và loại mọi thay đổi vào bộ quy chuẩn | BRQ-S4-20 | Bắt buộc | 2 |
| FR-S4-11 | Hệ thống nhập thiết kế từ công cụ thiết kế bên ngoài hoặc xuất sang công cụ đó (không làm ở Pha 2, chủ sản phẩm chốt ngày 29/11/2026) | BRQ-S4-21 | Tùy chọn | 2 |
| FR-S4-12 | Hệ thống chỉ chạy tác tử thiết kế màn hình sau khi Trưởng thiết kế duyệt bộ quy chuẩn; sửa bộ quy chuẩn sau khi duyệt đưa nó về trạng thái chờ duyệt | BRQ-S4-11 | Bắt buộc | 2 |
| FR-S4-13 | Hệ thống lưu prototype ở thư mục riêng trong `docs/UIUX`, tách khỏi thư mục mã nguồn của sản phẩm | BRQ-S4-15 | Bắt buộc | 2 |

## 5. Quy tắc nghiệp vụ

BR-S4-01 đến BR-S4-06 giữ nguyên mã và nội dung ở mục 6 của BRD-04. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S4-21 | Trạng thái bắt buộc của một SCR | Phạm vi: mọi SCR có pha nhỏ hơn hoặc bằng pha hiện tại. KHI kiểm prototype của một SCR THÌ tập trạng thái bắt buộc = 4 trạng thái chung (mặc định, đang tải, rỗng, lỗi) + một trạng thái cho mỗi mức phân quyền của SCR trong SRS. NGOẠI LỆ: SCR được đánh dấu "không tải dữ liệu" kèm lý do thì không cần "đang tải" và "rỗng" | Ví dụ: SCR có 2 mức phân quyền cần 4 + 2 = 6 trạng thái |
| BR-S4-22 | Số ảnh chụp cần có | Phạm vi: mọi SCR có trong prototype. Số ảnh cần có trong repo của một SCR = số kích thước đã cấu hình, là ảnh của trạng thái mặc định ở từng kích thước, kèm dòng tương ứng trong chỉ mục ảnh. KHI một ảnh có mã commit khác mã commit gần nhất chạm tới tệp của màn hình đó THÌ ảnh không được tính. Ảnh của các trạng thái khác (số trạng thái bắt buộc × số kích thước, trừ trạng thái mặc định) là bằng chứng sinh lại được: hệ thống chụp lại từ prototype tại mã commit của lần nộp khi tác tử review cần xem (CHK-S4-09) và khi người dùng mở SCR-51, không lưu vào repo | Ví dụ: SCR có 6 trạng thái, dự án cấu hình 2 kích thước: repo cần 2 ảnh; đủ bộ 12 ảnh được chụp lại khi cần. Thiếu 1 trong 2 ảnh của repo làm CHK-S4-08 không đạt |
| BR-S4-23 | Lý do không sửa | Phạm vi: nhận xét trên prototype. KHI một nhận xét chuyển sang Không sửa THÌ bắt buộc có lý do từ 5 đến 1.000 ký tự | Lý do xuất hiện trong biên bản nhận xét |
| BR-S4-24 | Mức nghiêm trọng của vi phạm khả năng truy cập | Phạm vi: CHK-S4-06. KHI công cụ kiểm tra xếp một vi phạm vào một trong hai mức cao nhất trong thang của nó THÌ vi phạm là "mức nghiêm trọng" và làm CHK-S4-06 không đạt | Chủ sản phẩm chốt ngày 29/11/2026 |

## 6. Dữ liệu

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Bộ quy chuẩn giao diện | Màu (tên, giá trị); kiểu chữ (tên, phông, cỡ, độ đậm); khoảng cách (tên, giá trị); thành phần dùng lại (tên, mô tả); trạng thái duyệt; người duyệt; thời điểm duyệt | Tên duy nhất trong từng nhóm |
| Luồng màn hình | Mã UC; các nút (mã SCR); các cạnh (thao tác, nút đi, nút đến) | Mỗi nút là một SCR tồn tại |
| Thiết kế màn hình | Mã SCR; trạng thái; tập trường hiển thị; tệp thiết kế trong prototype; đánh dấu "không tải dữ liệu" và lý do | Mỗi cặp (SCR, trạng thái) có tối đa 1 thiết kế |
| Ảnh chụp | Mã SCR; trạng thái; kích thước; mã commit của prototype; tệp ảnh; thời điểm chụp | Repo lưu chỉ mục ảnh và tệp ảnh của trạng thái mặc định (BR-S4-22) |
| Vi phạm khả năng truy cập | Mã SCR; trạng thái; quy tắc; mức; phần tử; mã commit | |
| Nhận xét | Mã SCR; nội dung; người ghi; thời điểm; trạng thái; mã CR; lý do không sửa | Trạng thái theo FR-S4-09 |
| Cấu hình kích thước | Tên; chiều rộng; chiều cao (điểm ảnh) | Ít nhất 1 kích thước; chiều rộng từ 320 đến 3.840 |

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 4 dùng chung SCR-06, SCR-10, SCR-11 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-47 | Bộ quy chuẩn giao diện | Bảng màu, kiểu chữ, khoảng cách, thành phần dùng lại kèm hình minh họa; tải nhận diện có sẵn; trạng thái duyệt; nút duyệt | FR-S4-01, FR-S4-12 | Sửa: Người soạn; duyệt: Trưởng thiết kế |
| SCR-48 | Luồng màn hình | Sơ đồ theo từng UC; bấm một nút để mở thiết kế của SCR đó | FR-S4-02 | Mọi quyền |
| SCR-49 | Danh sách SCR và trạng thái thiết kế | Mỗi dòng một SCR: số trạng thái đã có trên số bắt buộc; trường thiếu, trường thừa; số ảnh; số vi phạm khả năng truy cập; số nhận xét Mới | FR-S4-03, FR-S4-04 | Mọi quyền |
| SCR-50 | Prototype và nhận xét | Khung chạy prototype; mã SCR và liên kết tới đặc tả, FR; ô nhận xét; danh sách nhận xét và cách xử lý; ô yêu cầu sửa màn hình | FR-S4-05, FR-S4-06, FR-S4-09, FR-S4-10 | Nhận xét: Người ký, Người soạn; xử lý: Người soạn |
| SCR-51 | Thư viện ảnh chụp | Ảnh theo SCR, trạng thái, kích thước; ảnh của trạng thái khác mặc định được chụp lại khi mở; đánh dấu ảnh không còn hiện tại; nút chụp lại | FR-S4-07 | Chụp lại: Người soạn |
| SCR-52 | Kết quả khả năng truy cập | Vi phạm theo SCR và theo mức; quy tắc; phần tử; nút kiểm tra lại | FR-S4-08 | Kiểm tra lại: Người soạn |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-47 Bộ quy chuẩn giao diện, phần nhận diện có sẵn:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tệp nhận diện | Tệp, chọn nhiều | O | (trống) | Tệp ảnh PNG, JPG, SVG hoặc PDF chứa màu, phông chữ, logo của tổ chức; tối đa 20 MB mỗi tệp; tác tử thiết kế đọc khi soạn bộ quy chuẩn (FR-S4-01) |

SCR-50 Prototype và nhận xét:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Nội dung nhận xét | Văn bản nhiều dòng | M | (trống) | 5 đến 2.000 ký tự: ERR-S4-02; hệ thống tự gắn mã SCR của màn hình đang xem |
| 2 | Cách xử lý | Chọn một | M khi xử lý | (trống) | Yêu cầu sửa; Chuyển thành CR; Không sửa |
| 3 | Lý do không sửa | Văn bản nhiều dòng | M khi chọn "Không sửa" | (trống) | 5 đến 1.000 ký tự: ERR-S4-03 |
| 4 | Yêu cầu sửa màn hình | Văn bản nhiều dòng | M khi chọn "Yêu cầu sửa" | Nội dung nhận xét | 5 đến 2.000 ký tự |

SCR-05 Cấu hình dự án, phần kích thước chụp ảnh:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tên kích thước | Văn bản | M | Máy tính; Điện thoại | 1 đến 30 ký tự; không trùng |
| 2 | Chiều rộng | Số nguyên | M | 1440; 390 | Từ 320 đến 3.840 điểm ảnh |
| 3 | Chiều cao | Số nguyên | M | 900; 844 | Từ 320 đến 2.160 điểm ảnh |

## 8. Tích hợp

### 8.1. API-07 Tự động hóa trình duyệt

| Mục | Nội dung |
|---|---|
| Mục đích | Mở một trang trong trình duyệt do máy điều khiển để chụp ảnh, kiểm tra khả năng truy cập và bấm theo luồng. Dùng ở giai đoạn 4 (prototype), giai đoạn 6 (kịch bản giao diện) và giai đoạn 8 (ảnh hướng dẫn sử dụng) |
| FR liên quan | FR-S4-07, FR-S4-08; FR-S6-07; FR-S8-08 |
| Đầu vào | Địa chỉ trang; kích thước cửa sổ; danh sách bước (mở, bấm, nhập, chờ); loại việc (chụp ảnh, kiểm tra khả năng truy cập, chạy kịch bản) |
| Đầu ra | Tệp ảnh; danh sách vi phạm khả năng truy cập (quy tắc, mức, phần tử); kết quả từng bước (đạt, không đạt, thông báo lỗi) |
| Thời gian chờ | 30 giây cho mỗi lần mở trang; 10 giây cho mỗi bước |
| Gọi lại | Không gọi lại tự động khi một bước không đạt; kết quả ghi là không đạt |
| Ràng buộc | Chỉ mở trang trên máy cài đặt hoặc địa chỉ môi trường do dự án khai báo; trang được mở chỉ có dữ liệu mẫu (NFR-02) |
| Mã lỗi | ERR-S4-04 |

Công cụ cụ thể do TSD chọn.

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S4-01 | Chạy thiết kế màn hình khi bộ quy chuẩn chưa được duyệt | Bộ quy chuẩn giao diện chưa được duyệt | Không chạy tác tử | Trình Trưởng thiết kế duyệt trên SCR-47 | SCR-06 |
| ERR-S4-02 | Nhận xét trống hoặc dưới 5 ký tự | Cần nhập nội dung nhận xét | Không lưu | Nhập nội dung | SCR-50 |
| ERR-S4-03 | Chọn "Không sửa" mà không có lý do | Cần nhập lý do không sửa | Không đổi trạng thái | Nhập lý do | SCR-50 |
| ERR-S4-04 | Không mở được trang prototype trong thời gian chờ | Không mở được màn hình, kèm mã SCR | Bỏ qua màn hình đó; ghi kết quả không đạt; tiếp tục màn hình sau | Kiểm tra prototype, chạy lại | SCR-51, SCR-52 |
| ERR-S4-05 | Tác tử sửa bộ quy chuẩn hoặc màn hình khác khi được yêu cầu sửa một màn hình | Một số thay đổi ngoài phạm vi đã bị loại | Loại phần sửa ngoài phạm vi | Sửa bộ quy chuẩn trên SCR-47 nếu cần | SCR-50 |

## 10. Cổng 4

Vai trò ký mặc định: Đơn vị nghiệp vụ, Trưởng thiết kế. Tầng mà cổng 4 chịu trách nhiệm cho CHK-COR-04: màn hình của prototype (nối lên SCR của SRS).

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S4-01 | Chặn | Mọi SCR có pha nhỏ hơn hoặc bằng pha hiện tại | Mỗi SCR có màn hình trong prototype với đủ tập trạng thái của BR-S4-21 (BR-S4-01) | Mã SCR, trạng thái còn thiếu |
| CHK-S4-02 | Chặn | Mọi màn hình của prototype | Mỗi màn hình mang một mã SCR tồn tại trong SRS, và SCR đó ghi ít nhất một FR (BR-S4-02) | Tên tệp màn hình, mã SCR |
| CHK-S4-03 | Chặn | Tập trường của từng thiết kế ở trạng thái mặc định | Bằng tập trường trong bảng trường của SCR, so theo tên (BR-S4-03) | Mã SCR, trường thiếu, trường thừa |
| CHK-S4-04 | Chặn | Mọi luồng trong sơ đồ luồng màn hình | Trình duyệt do máy điều khiển bấm được từ nút đầu tới nút cuối của mỗi luồng qua API-07 | Mã UC, cạnh không bấm được |
| CHK-S4-05 | Chặn | Mọi giá trị màu, cỡ chữ, khoảng cách dùng trong từng màn hình | Mỗi giá trị có trong bộ quy chuẩn đã duyệt (BR-S4-04) | Mã SCR, giá trị, vị trí |
| CHK-S4-06 | Chặn | Kết quả kiểm tra khả năng truy cập trên commit hiện tại | Không có vi phạm mức nghiêm trọng theo BR-S4-24 | Mã SCR, quy tắc, phần tử |
| CHK-S4-07 | Chặn | Mọi nhận xét | Không có nhận xét ở trạng thái Mới (BR-S4-06) | Mã SCR, nội dung nhận xét |
| CHK-S4-08 | Chặn | Chỉ mục ảnh và tệp ảnh trạng thái mặc định của từng SCR trong repo | Số ảnh trạng thái mặc định được tính bằng số ảnh cần có trong repo theo BR-S4-22 | Mã SCR, kích thước còn thiếu |
| CHK-S4-09 | Gắn cờ | Từng ảnh chụp, gồm ảnh trong repo và ảnh chụp lại của các trạng thái khác tại mã commit của lần nộp | Tác tử review xem ảnh và không thấy chữ tràn, phần tử chồng nhau, nội dung bị cắt | Mã SCR, trạng thái, kích thước, mô tả lỗi |
| CHK-S4-10 | Gắn cờ | Thông báo lỗi trên màn hình ở trạng thái lỗi | Khớp cột thông báo của bảng ERR trong SRS sau khi bỏ phần đuôi bắt đầu bằng ", kèm" (phần đuôi mô tả dữ liệu đi kèm; giao diện hiện dữ liệu đó thành dòng riêng) | Mã SCR, mã ERR, thông báo trên màn hình |
| CHK-S4-11 | Thống kê | Giai đoạn 4 | (không có điều kiện đạt) | Số màn hình, số trạng thái, số nhận xét theo trạng thái |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Mọi SCR của dự án mẫu thuộc pha hiện tại có màn hình trong prototype với đủ tập trạng thái của BR-S4-21 | FR-S4-03, CHK-S4-01 |
| 2 | Prototype có cài sẵn 1 SCR thiếu màn hình, 1 màn hình thừa một trường và 1 màu ngoài bộ quy chuẩn bị cổng 4 chặn với đúng 3 vi phạm thuộc CHK-S4-01, CHK-S4-03, CHK-S4-05 | Cổng 4 |
| 3 | Một người không tham gia thiết kế đi hết một luồng UC trên prototype mà không cần hướng dẫn ngoài màn hình | FR-S4-05 |
| 4 | Nhận xét đòi thêm một trường được chuyển thành CR trên SRS; khi CR được duyệt, cổng 2 chuyển sang Mở lại | FR-S4-09, FR-CHG-05 |
| 5 | SCR có 2 mức phân quyền và 2 kích thước cấu hình cần 2 ảnh trạng thái mặc định trong repo, và hệ thống chụp lại được đủ 12 ảnh từ prototype; xóa 1 ảnh trong repo làm CHK-S4-08 không đạt | BR-S4-21, BR-S4-22 |
| 6 | Yêu cầu sửa một màn hình không làm đổi tệp của bộ quy chuẩn và của màn hình khác | FR-S4-10 |
| 7 | Chạy thiết kế khi bộ quy chuẩn chưa duyệt bị từ chối với ERR-S4-01 | FR-S4-12 |

Prototype của chính nền tảng web SDLC Studio, với 77 màn hình ở mục 8.1 của SRS tổng quan, là sản phẩm của giai đoạn này trên dự án mẫu.

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S4-11 | BRQ-S4-01 | FR-S4-01, FR-S4-12 |
| BRQ-S4-12 | BRQ-S4-01 | FR-S4-02 |
| BRQ-S4-13 | BRQ-S4-01 | FR-S4-03 |
| BRQ-S4-14 | BRQ-S4-02 | FR-S4-04 |
| BRQ-S4-15 | BRQ-S4-01 | FR-S4-05, FR-S4-13 |
| BRQ-S4-16 | BRQ-S4-02 | FR-S4-06 |
| BRQ-S4-17 | BRQ-S4-02 | FR-S4-07 |
| BRQ-S4-18 | BRQ-S4-02 | FR-S4-08 |
| BRQ-S4-19 | BRQ-S4-01 | FR-S4-09 |
| BRQ-S4-20 | BRQ-S4-01 | FR-S4-10 |
| BRQ-S4-21 | BRQ-S4-01 | FR-S4-11 |

11 trên 11 yêu cầu chi tiết của BRD-04 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 31. Open item 48 đã đóng ở bản 0.2; Open item 33, 34, 35 đã chốt ở bản 0.3.
