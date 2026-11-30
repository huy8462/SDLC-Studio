---
sdlc: 1
id: SRS-01
type: SRS
stage: 2
title: "SRS-01. Giai đoạn 1: nghiên cứu thị trường, sản phẩm và BRD"
language: vi
version: "0.4"
---
# SRS-01. Giai đoạn 1: nghiên cứu thị trường, sản phẩm và BRD

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-01 |
| Phiên bản | 0.4 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026; bản 0.2 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.3 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.1 |
| BRD nguồn | [BRD-01](../BRD/BRD-01-nghien-cuu-thi-truong-va-brd.vi.md) bản 0.2: BRQ-S1-11 đến BRQ-S1-24, BR-S1-01 đến 05, CHK-S1-01 đến 10 |
| Chức năng | 11 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-01 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 29/11/2026 | Mục 7.2, mục 13 | Thêm bảng trường của SCR-26 và SCR-27 (2 trường); đóng Open item 48 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | FR-S1-04, FR-S1-06, FR-S1-12, FR-S1-16 | FR dẫn tới BR-S1-01, BR-S1-03 đến 05, BR-S1-22, BR-S1-23 | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.3 |
| 0.3 | 30/11/2026 | BR-S1-22, BR-S1-23 | Bỏ từ mơ hồ "một số" ở BR-S1-22; thêm nhãn Phạm vi | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.4 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Dự án, tài liệu, cổng, ký duyệt, xuất bản, song ngữ, yêu cầu thay đổi và chạy tác tử theo SRS-00. Mã FR-S1-01 đến FR-S1-14 ứng lần lượt với BRQ-S1-11 đến BRQ-S1-24.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng giúp biến một ý tưởng sản phẩm thành BRD được ký, trong đó mỗi số liệu có nguồn kiểm chứng được.

### 1.2. Phạm vi

Trong phạm vi: phiếu ý tưởng, hỏi đáp làm rõ, báo cáo nghiên cứu thị trường, danh mục nguồn, business case, BRD, điểm mở và quyết định, cổng 1. Màn hình SCR-25 đến SCR-29. Tích hợp API-06.

Ngoài phạm vi: khảo sát người dùng bằng phỏng vấn hoặc bảng hỏi do hệ thống gửi; mua dữ liệu thị trường trả phí; yêu cầu chức năng chi tiết (giai đoạn 2).

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Chủ sản phẩm | Người soạn, Người ký | Nhập phiếu ý tưởng, trả lời câu hỏi, rà soát nguồn, quyết định điểm mở, ký BRD |
| Đơn vị nghiệp vụ | Người ký | Xác nhận vấn đề nghiệp vụ, ký BRD |
| Tác tử nghiên cứu | (tác tử) | Tìm và đọc nguồn công khai, lập báo cáo thị trường |
| Tác tử soạn BRD | (tác tử) | Nêu câu hỏi làm rõ; soạn BRD và business case |
| Tác tử review | (tác tử) | Rà soát BRD trong phiên riêng |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | Phiếu ý tưởng | `docs/BRD` |
| Đầu vào | Tài liệu tham khảo do người dùng tải lên (không bắt buộc) | `docs/BRD` |
| Đầu ra | Báo cáo nghiên cứu thị trường kèm danh mục nguồn | `docs/BRD` |
| Đầu ra | Business case (không bắt buộc) | `docs/BRD` |
| Đầu ra | BRD, sinh mã BO và BRQ; danh sách điểm mở nằm trong BRD | `docs/BRD` |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[Nhập phiếu ý tưởng: SCR-25] --> B[Tác tử nêu câu hỏi làm rõ]
    B --> C[Trả lời hoặc đánh dấu chưa quyết định: SCR-26]
    C --> D[Tác tử nghiên cứu lập báo cáo thị trường]
    D --> E[Rà soát nguồn, đánh dấu nguồn không dùng: SCR-27]
    E -- Yêu cầu tìm thêm --> D
    E --> F[Tác tử soạn BRD và business case]
    F --> G[Xem bảng BO, BRQ: SCR-28; sửa trên SCR-07]
    G --> H[Quyết định điểm mở: SCR-29]
    H --> I[Nộp vào cổng 1: kiểm tra đường dẫn nguồn, chạy CHK]
    I -- Không đạt hoặc trả lại --> G
    I -- Đã ký --> K[Mở giai đoạn 2]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Chủ sản phẩm | Nhập 4 trường của phiếu ý tưởng, lưu | SCR-25 | Kiểm tra bắt buộc; lưu phiếu vào repo | 2 | ERR-S1-01 |
| 2 | Hệ thống | (không có) | SCR-26 | Chạy tác tử soạn BRD ở chế độ hỏi làm rõ; lưu danh sách câu hỏi | 3 | FR-S1-02 |
| 3 | Chủ sản phẩm | Trả lời từng câu hoặc đánh dấu "chưa quyết định" | SCR-26 | Câu "chưa quyết định" được ghi thành điểm mở | 4 | ERR-S1-02 nếu còn câu chưa xử lý |
| 4 | Chủ sản phẩm | Bấm chạy nghiên cứu | SCR-06 | Chạy tác tử nghiên cứu; lưu báo cáo và danh mục nguồn | 5 | FR-S1-15 |
| 5 | Chủ sản phẩm | Rà soát nguồn; đánh dấu "không dùng"; yêu cầu tìm thêm | SCR-27 | Đánh dấu số liệu, nhận định dựa trên nguồn bị loại là "cần sửa" | 4 hoặc 6 | FR-S1-07 |
| 6 | Chủ sản phẩm | Bấm soạn BRD | SCR-06 | Chạy tác tử soạn BRD; cấp mã BO, BRQ | 7 | FR-S1-08 |
| 7 | Chủ sản phẩm | Rà soát, sửa BRD | SCR-07, SCR-28 | Lưu, chạy kiểm tra truy vết | 8 | |
| 8 | Chủ sản phẩm | Chọn phương án cho từng điểm mở | SCR-29 | Cập nhật BRD, tăng phiên bản, thêm dòng vào bảng thay đổi | 9 | FR-S1-12 |
| 9 | Chủ sản phẩm | Nộp vào cổng 1 | SCR-06 | Kiểm tra từng đường dẫn nguồn (API-06); chạy CHK | Theo SRS-00 mục 2.1 | FR-S1-06 |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-11.1 | Nhập phiếu ý tưởng và trả lời câu hỏi làm rõ | Chủ sản phẩm | Must Have | FR-S1-01, FR-S1-02 |
| UC-11.2 | Lập và rà soát báo cáo thị trường | Chủ sản phẩm, tác tử nghiên cứu | Must Have | FR-S1-03 đến 07, FR-S1-15, FR-S1-16 |
| UC-11.3 | Soạn BRD và business case | Chủ sản phẩm, tác tử soạn BRD | Must Have | FR-S1-08 đến 11, FR-S1-13 |
| UC-11.4 | Quyết định điểm mở | Chủ sản phẩm | Must Have | FR-S1-12 |
| UC-11.5 | Tách BRD tổng quan và BRD chi tiết | Chủ sản phẩm | Should Have | FR-S1-14 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-11.2 |
| Name | Lập và rà soát báo cáo thị trường |
| Description | Là chủ sản phẩm, tôi muốn có báo cáo thị trường mà mỗi số liệu có nguồn và ngày lấy, để BRD có căn cứ kiểm chứng được |
| Actor(s) | Chủ sản phẩm; tác tử nghiên cứu |
| Priority | Must Have |
| Trigger | Người dùng bấm "Chạy nghiên cứu" trên SCR-06 |
| Pre-Condition(s) | Phiếu ý tưởng đã lưu; mọi câu hỏi làm rõ đã trả lời hoặc đánh dấu "chưa quyết định"; kết nối Claude đã cấu hình |
| Post-Condition(s) | Báo cáo thị trường đủ 7 mục ở FR-S1-03; mỗi số liệu có nguồn và ngày lấy; mỗi nguồn có trạng thái |
| Basic Flow | 1. Hệ thống chạy tác tử nghiên cứu với phiếu ý tưởng, câu trả lời và tài liệu tham khảo. 2. Tác tử ghi báo cáo và danh mục nguồn vào repo. 3. Hệ thống hiển thị báo cáo và danh mục nguồn trên SCR-27. 4. Người dùng mở từng nguồn, đối chiếu đoạn trích với số liệu. 5. Người dùng bấm "Hoàn tất rà soát" |
| Alternative Flow | 4a. Người dùng đánh dấu một nguồn là "không dùng": hệ thống đánh dấu mọi số liệu và nhận định dựa trên nguồn đó là "cần sửa" (FR-S1-07). 4b. Người dùng nhập yêu cầu tìm thêm và bấm "Tìm thêm": hệ thống chạy lại tác tử nghiên cứu với yêu cầu đó, giữ các nguồn không bị loại |
| Exception Flow | 1a. Chưa cấu hình kết nối: ERR-AIC-01. 2a. Tác tử ghi một số liệu không có nguồn: số liệu vẫn được lưu và CHK-S1-01 sẽ không đạt khi nộp |
| Business Rules | BR-S1-01, BR-S1-05, BR-S1-21 |
| Non-Functional Requirement | NFR-01, NFR-02 |

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-11.4 |
| Name | Quyết định điểm mở |
| Description | Là chủ sản phẩm, tôi muốn chọn phương án cho từng điểm mở ngay trên web để BRD được cập nhật và có lịch sử quyết định |
| Actor(s) | Chủ sản phẩm |
| Priority | Must Have |
| Trigger | Người dùng mở SCR-29 |
| Pre-Condition(s) | BRD có ít nhất một điểm mở; BRD ở Nháp hoặc Cần cập nhật |
| Post-Condition(s) | Điểm mở có quyết định và ngày quyết định; BRD tăng số thứ hai của phiên bản và có dòng mới trong bảng ghi nhận thay đổi |
| Basic Flow | 1. Hệ thống liệt kê từng điểm mở với phương án, khuyến nghị, mức chặn. 2. Người dùng chọn một phương án hoặc nhập quyết định khác. 3. Người dùng bấm "Lưu quyết định". 4. Hệ thống chạy tác tử soạn BRD để cập nhật các mục có ghi "(chờ xác nhận, Open item n)" của điểm mở đó. 5. Hệ thống tăng phiên bản, thêm dòng vào bảng thay đổi, commit |
| Alternative Flow | 2a. Người dùng trả lời lại một điểm đã quyết định: hệ thống ghi cả giá trị cũ và mới vào bảng thay đổi (BR-S1-04) |
| Exception Flow | 1a. BRD đang ở Đã ký: ERR-S1-03, người dùng được dẫn tới tạo CR (BR-COR-06). 4a. Tác tử lỗi: quyết định vẫn được lưu; các mục chưa cập nhật được đánh dấu để người dùng sửa tay |
| Business Rules | BR-S1-03, BR-S1-04, BR-COR-06 |
| Non-Functional Requirement | NFR-15 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S1-01 | Hệ thống cho người dùng nhập phiếu ý tưởng với 4 trường bắt buộc: vấn đề, người dùng dự kiến, kết quả mong muốn, ràng buộc đã biết; và đính kèm tài liệu tham khảo | BRQ-S1-11 | Bắt buộc | 1 |
| FR-S1-02 | Hệ thống chạy tác tử để nêu câu hỏi làm rõ từ phiếu ý tưởng. Người dùng trả lời từng câu hoặc đánh dấu "chưa quyết định"; hệ thống ghi mỗi câu "chưa quyết định" thành một điểm mở | BRQ-S1-12 | Bắt buộc | 1 |
| FR-S1-03 | Báo cáo thị trường gồm 7 mục: phạm vi khảo sát, phương pháp, nhóm đối thủ, bảng so sánh, khoảng trống, giới hạn của khảo sát, danh mục nguồn | BRQ-S1-13 | Bắt buộc | 1 |
| FR-S1-04 | Mỗi số liệu trong báo cáo và trong BRD được ghi cùng: giá trị, nguồn (đường dẫn hoặc tên tài liệu), ngày lấy số liệu, và đoạn trích tối đa 500 ký tự của nguồn có chứa số liệu (chờ xác nhận, Open item 27) (BR-S1-01, BR-S1-22) | BRQ-S1-14 | Bắt buộc | 1 |
| FR-S1-05 | Báo cáo đánh dấu mỗi đoạn nội dung là một trong ba loại: số liệu từ nguồn, nhận định của tác tử suy từ nguồn, phần chưa kiểm chứng. Mỗi nhận định ghi số thứ tự của các nguồn làm căn cứ | BRQ-S1-15 | Bắt buộc | 1 |
| FR-S1-06 | Khi nộp vào cổng 1, hệ thống kiểm tra từng đường dẫn nguồn qua API-06 và lưu kết quả gồm thời điểm kiểm tra và mã phản hồi (BR-S1-23) | BRQ-S1-16 | Bắt buộc | 1 |
| FR-S1-07 | Người dùng đánh dấu một nguồn là "không dùng". Hệ thống đánh dấu mọi số liệu và nhận định dựa trên nguồn đó là "cần sửa" và hiển thị số mục cần sửa | BRQ-S1-17 | Nên có | 1 |
| FR-S1-08 | Hệ thống soạn BRD theo template của gói miền với 14 mục: tóm tắt điều hành, bối cảnh và vấn đề, tầm nhìn và mục tiêu BO, bên liên quan, phạm vi trong và ngoài, quy trình tổng quan, yêu cầu nghiệp vụ BRQ, ràng buộc, giả định, rủi ro, tiêu chí thành công, thuật ngữ, điểm mở, phê duyệt | BRQ-S1-18 | Bắt buộc | 1 |
| FR-S1-09 | Mỗi BO trong BRD có chỉ số đo, và có ngưỡng bằng số hoặc ghi cách và thời điểm đặt ngưỡng (BR-S1-02) | BRQ-S1-19 | Bắt buộc | 1 |
| FR-S1-10 | Mỗi BRQ trong BRD ghi ít nhất một mã BO, một mức ưu tiên (Bắt buộc, Nên có, Tùy chọn) và một pha | BRQ-S1-20 | Bắt buộc | 1 |
| FR-S1-11 | Mỗi nội dung trong BRD mang một trong ba trạng thái: đã xác nhận, "(đề xuất)", "(chờ xác nhận, Open item n)" với n là số của một điểm mở có trong BRD | BRQ-S1-21 | Bắt buộc | 1 |
| FR-S1-12 | Màn hình điểm mở liệt kê từng điểm với phương án, khuyến nghị và mức chặn. Khi người dùng chọn phương án, hệ thống cập nhật BRD, tăng phiên bản và thêm dòng vào bảng ghi nhận thay đổi (BR-S1-03, BR-S1-04) | BRQ-S1-22 | Bắt buộc | 1 |
| FR-S1-13 | Hệ thống soạn business case gồm chi phí dự kiến, lợi ích dự kiến, giả định tính toán. Mỗi con số ghi nguồn hoặc ghi là "ước tính của người dùng". Business case không bắt buộc (chờ xác nhận, Open item 28) | BRQ-S1-23 | Nên có | 1 |
| FR-S1-14 | Hệ thống cho tách BRD thành một BRD tổng quan và nhiều BRD chi tiết. Mỗi BRQ chi tiết ghi mã BRQ cha ở BRD tổng quan | BRQ-S1-24 | Nên có | 1 |
| FR-S1-15 | Hệ thống chạy tác tử nghiên cứu có công cụ tìm kiếm và đọc trang web công khai qua kết nối Claude; tác tử chỉ ghi số liệu mà nó đã đọc được trong nguồn | BRQ-S1-13 | Bắt buộc | 1 |
| FR-S1-16 | Hệ thống tính tuổi của từng số liệu theo BR-S1-21 và gắn cờ số liệu quá tuổi cho người ký (BR-S1-05) | BRQ-S1-14 | Bắt buộc | 1 |

## 5. Quy tắc nghiệp vụ

BR-S1-01 đến BR-S1-05 giữ nguyên mã và nội dung ở mục 6 của BRD-01. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S1-21 | Tuổi của số liệu | Phạm vi: mọi số liệu có ngày lấy. Tuổi = số ngày lịch từ ngày lấy số liệu tới ngày nộp vào cổng. KHI tuổi lớn hơn N THÌ số liệu bị gắn cờ (CHK-S1-08), với N là tham số của dự án, mặc định 90 | Ví dụ với N = 90: số liệu lấy ngày 28/11/2026, nộp ngày 26/02/2027 có tuổi 30 + 31 + 29 = 90 ngày, không gắn cờ; nộp ngày 27/02/2027 có tuổi 91 ngày, gắn cờ |
| BR-S1-22 | Nguồn không phải đường dẫn | Phạm vi: nguồn của số liệu trong tài liệu giai đoạn 1. KHI nguồn của số liệu là tên tài liệu THÌ tài liệu đó phải có trong tài liệu tham khảo do người dùng tải lên; nguồn loại này không qua API-06. NGOẠI LỆ: nguồn ghi "chủ sản phẩm" kèm ngày (BR-S1-01) | Nguồn là tên tài liệu không có tệp tương ứng làm CHK-S1-01 không đạt |
| BR-S1-23 | Hiệu lực của kết quả kiểm tra đường dẫn | Phạm vi: CHK-S1-02 ở cổng 1. KHI nộp vào cổng THÌ CHK-S1-02 dùng kết quả kiểm tra của chính lần nộp đó, không dùng kết quả của lần nộp trước | |

## 6. Dữ liệu

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Phiếu ý tưởng | Vấn đề; người dùng dự kiến; kết quả mong muốn; ràng buộc đã biết; tài liệu tham khảo | 4 trường đầu bắt buộc, mỗi trường 10 đến 5.000 ký tự |
| Câu hỏi làm rõ | Nội dung; trạng thái (chưa trả lời, đã trả lời, chưa quyết định); câu trả lời; điểm mở liên quan | |
| Nguồn | Số thứ tự; loại (đường dẫn, tài liệu tải lên, chủ sản phẩm); đường dẫn hoặc tên; trạng thái (dùng, không dùng); kết quả kiểm tra gần nhất (thời điểm, mã phản hồi, đạt hay không) | Số thứ tự duy nhất trong báo cáo |
| Số liệu | Giá trị; đơn vị; nguồn; ngày lấy; đoạn trích; trạng thái (bình thường, cần sửa) | Ngày lấy không sau ngày hiện tại |
| Nhận định | Nội dung; loại (suy từ nguồn, chưa kiểm chứng); các nguồn căn cứ; trạng thái (bình thường, cần sửa) | Loại "suy từ nguồn" có ít nhất 1 nguồn |
| Điểm mở | Số; nội dung; phương án; khuyến nghị; mức (Chặn SRS, trước một mốc, không chặn); quyết định; ngày quyết định; quyết định trước đó | Số không tái sử dụng |
| BO | Mã; mục tiêu; chỉ số đo; ngưỡng hoặc cách đặt ngưỡng | |
| BRQ | Mã; yêu cầu; BO liên quan; BRQ cha; ưu tiên; pha | Ít nhất 1 BO |

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 1 dùng chung SCR-06, SCR-07 (trình soạn BRD và business case), SCR-10, SCR-11 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-25 | Phiếu ý tưởng | Biểu mẫu ở mục 7.2 | FR-S1-01 | Người soạn |
| SCR-26 | Hỏi đáp làm rõ | Danh sách câu hỏi; ô trả lời; nút "chưa quyết định" | FR-S1-02 | Người soạn |
| SCR-27 | Báo cáo thị trường và nguồn | Báo cáo với ba loại nội dung được tô phân biệt; danh mục nguồn kèm trạng thái và kết quả kiểm tra; nút "không dùng"; ô yêu cầu tìm thêm; số mục cần sửa | FR-S1-03 đến 07, FR-S1-15, FR-S1-16 | Sửa: Người soạn |
| SCR-28 | Bảng BO và BRQ | Bảng BO với chỉ số, ngưỡng; bảng BRQ với BO, ưu tiên, pha, BRQ cha; đánh dấu dòng thiếu thông tin | FR-S1-09, FR-S1-10, FR-S1-14 | Mọi quyền |
| SCR-29 | Điểm mở và quyết định | Bảng điểm mở; chọn phương án; lịch sử quyết định | FR-S1-11, FR-S1-12 | Quyết định: Người soạn |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-25 Phiếu ý tưởng:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Vấn đề | Văn bản nhiều dòng | M | (trống) | 10 đến 5.000 ký tự: ERR-S1-01 |
| 2 | Người dùng dự kiến | Văn bản nhiều dòng | M | (trống) | 10 đến 5.000 ký tự: ERR-S1-01 |
| 3 | Kết quả mong muốn | Văn bản nhiều dòng | M | (trống) | 10 đến 5.000 ký tự: ERR-S1-01 |
| 4 | Ràng buộc đã biết | Văn bản nhiều dòng | M | (trống) | 10 đến 5.000 ký tự; không có ràng buộc thì ghi "Không có": ERR-S1-01 |
| 5 | Tài liệu tham khảo | Tệp đính kèm, nhiều tệp | O | (trống) | Mỗi tệp tối đa 20 MB; định dạng PDF, DOCX, XLSX, MD, TXT: ERR-S1-04 |

SCR-29 Điểm mở và quyết định:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Phương án được chọn | Chọn một | M | Phương án được khuyến nghị | Gồm các phương án của điểm mở và "Quyết định khác" |
| 2 | Nội dung quyết định khác | Văn bản nhiều dòng | M khi chọn "Quyết định khác" | (trống) | 5 đến 2.000 ký tự |
| 3 | Ghi chú | Văn bản | O | (trống) | Tối đa 500 ký tự |

SCR-26 Hỏi đáp làm rõ (lặp cho từng câu hỏi):

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Câu trả lời | Văn bản nhiều dòng | M, trừ khi đánh dấu "chưa quyết định" | (trống) | 1 đến 5.000 ký tự; câu đánh dấu "chưa quyết định" được ghi thành một điểm mở (FR-S1-02) |

SCR-27 Báo cáo thị trường và nguồn, phần yêu cầu tìm thêm:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Nội dung cần tìm thêm | Văn bản nhiều dòng | M khi gửi yêu cầu | (trống) | 10 đến 2.000 ký tự; gửi cho tác tử nghiên cứu (FR-S1-15) |

## 8. Tích hợp

### 8.1. API-06 Kiểm tra đường dẫn nguồn

| Mục | Nội dung |
|---|---|
| Mục đích | Xác định một đường dẫn nguồn còn truy cập được tại thời điểm nộp vào cổng |
| FR liên quan | FR-S1-06 |
| Đầu vào | Đường dẫn (bắt đầu bằng http hoặc https) |
| Đầu ra | Thời điểm kiểm tra; mã phản hồi cuối cùng; kết quả đạt hoặc không đạt |
| Điều kiện đạt | Mã phản hồi cuối cùng từ 200 đến 299, sau tối đa 5 lần chuyển hướng |
| Thời gian chờ | 15 giây cho mỗi lần gọi |
| Gọi lại | Tối đa 2 lần gọi lại khi quá thời gian chờ hoặc mã phản hồi từ 500 đến 599, cách nhau 5 giây |
| Ràng buộc | Yêu cầu gửi đi không chứa nội dung của dự án. Kết quả chỉ xác nhận truy cập được, không xác nhận nguồn có chứa số liệu; việc đó thuộc CHK-S1-09 và người ký |

Công cụ tìm kiếm và đọc trang web của tác tử nghiên cứu đi qua API-01.

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S1-01 | Phiếu ý tưởng thiếu trường bắt buộc hoặc sai độ dài | Cần nhập đủ 4 trường của phiếu ý tưởng | Không lưu | Nhập trường còn thiếu | SCR-25 |
| ERR-S1-02 | Chạy nghiên cứu hoặc soạn BRD khi còn câu hỏi làm rõ ở trạng thái chưa trả lời | Còn câu hỏi chưa trả lời, kèm số câu | Không chạy tác tử | Trả lời hoặc đánh dấu "chưa quyết định" | SCR-06, SCR-26 |
| ERR-S1-03 | Chọn phương án cho điểm mở khi BRD ở Đã ký | BRD đã ký; cần có yêu cầu thay đổi | Không lưu quyết định; mở SCR-16 với mã liên quan | Tạo CR | SCR-29 |
| ERR-S1-04 | Tệp đính kèm quá 20 MB hoặc sai định dạng | Tệp không hợp lệ, kèm giới hạn | Không nhận tệp | Chọn tệp khác | SCR-25 |
| ERR-S1-05 | Soạn BRD khi chưa có báo cáo thị trường đã hoàn tất rà soát | Chưa hoàn tất rà soát báo cáo thị trường | Không chạy tác tử | Hoàn tất rà soát trên SCR-27 | SCR-06 |

## 10. Cổng 1

Vai trò ký mặc định: Chủ sản phẩm, Đơn vị nghiệp vụ. Tầng mà cổng 1 chịu trách nhiệm cho CHK-COR-04: BRQ (mỗi BRQ nối lên BO).

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S1-01 | Chặn | Mọi số liệu trong báo cáo thị trường, business case và BRD | Mỗi số liệu có nguồn và ngày lấy; nguồn là tên tài liệu thì có tệp tương ứng (BR-S1-01, BR-S1-22) | Số liệu, vị trí, phần còn thiếu |
| CHK-S1-02 | Chặn | Mọi nguồn loại đường dẫn ở trạng thái "dùng" | Kết quả API-06 của lần nộp này là đạt (BR-S1-23) | Đường dẫn, mã phản hồi |
| CHK-S1-03 | Chặn | Bảng BO | Mỗi BO có chỉ số đo, và có ngưỡng hoặc cách đặt ngưỡng | Mã BO, phần còn thiếu |
| CHK-S1-04 | Chặn | Bảng BO và bảng BRQ | Mỗi BRQ ghi ít nhất một BO tồn tại; mỗi BO được ít nhất một BRQ ghi | Mã BRQ hoặc mã BO |
| CHK-S1-05 | Chặn | Bảng BRQ | Mỗi BRQ có ưu tiên thuộc 3 giá trị và có pha | Mã BRQ, cột còn thiếu |
| CHK-S1-06 | Chặn | Danh sách điểm mở | Không có điểm mở mức "Chặn SRS" mà chưa có quyết định (BR-S1-03) | Số điểm mở |
| CHK-S1-07 | Chặn | Mục phạm vi của BRD | Có cả phần trong phạm vi và phần ngoài phạm vi, mỗi phần có ít nhất 1 dòng | Phần còn thiếu |
| CHK-S1-08 | Gắn cờ | Mọi số liệu | Tuổi không lớn hơn N theo BR-S1-21 | Số liệu, ngày lấy, tuổi |
| CHK-S1-09 | Gắn cờ | Từng nhận định của BRD và số liệu được dẫn | Tác tử review đánh giá nhận định khớp số liệu | Nhận định, số liệu, lý do không khớp |
| CHK-S1-10 | Thống kê | Báo cáo và BRD | (không có điều kiện đạt) | Số nguồn, số nhận định, số điểm mở còn lại |

Người ký kiểm tra nguồn của các số liệu làm căn cứ cho BO; SCR-11 hiển thị danh sách các số liệu này kèm đường dẫn và đoạn trích.

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Từ một phiếu ý tưởng của dự án mẫu, hệ thống tạo báo cáo thị trường đủ 7 mục và BRD đủ 14 mục | FR-S1-03, FR-S1-08 |
| 2 | BRD có cài sẵn 1 số liệu không nguồn, 1 BO không có chỉ số đo và 1 BRQ không ghi BO bị cổng 1 chặn với đúng 3 vi phạm thuộc CHK-S1-01, CHK-S1-03, CHK-S1-04 | CHK-S1-01, 03, 04 |
| 3 | Một đường dẫn nguồn trả mã phản hồi 404 làm CHK-S1-02 không đạt | FR-S1-06, CHK-S1-02 |
| 4 | Chọn phương án cho một điểm mở trên web làm BRD tăng số thứ hai của phiên bản lên 1 và có đúng 1 dòng mới trong bảng ghi nhận thay đổi | FR-S1-12 |
| 5 | Đánh dấu "không dùng" một nguồn có 2 số liệu và 1 nhận định dựa vào làm màn hình báo 3 mục cần sửa | FR-S1-07 |
| 6 | Hai ví dụ của BR-S1-21 cho đúng kết quả: 90 ngày không gắn cờ, 91 ngày gắn cờ | BR-S1-21, CHK-S1-08 |
| 7 | BRD xuất được ra DOCX và HTML ở hai ngôn ngữ | FR-PUB-01, FR-PUB-06 |

Đáp án tham chiếu của dự án mẫu cho giai đoạn này là tài liệu nghiên cứu ngày 28/11/2026 và bộ BRD hiện có của SDLC Studio.

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S1-11 | BRQ-S1-02 | FR-S1-01 |
| BRQ-S1-12 | BRQ-S1-02 | FR-S1-02 |
| BRQ-S1-13 | BRQ-S1-01 | FR-S1-03, FR-S1-15 |
| BRQ-S1-14 | BRQ-S1-01 | FR-S1-04, FR-S1-16 |
| BRQ-S1-15 | BRQ-S1-01 | FR-S1-05 |
| BRQ-S1-16 | BRQ-S1-03 | FR-S1-06 |
| BRQ-S1-17 | BRQ-S1-01 | FR-S1-07 |
| BRQ-S1-18 | BRQ-S1-02 | FR-S1-08 |
| BRQ-S1-19 | BRQ-S1-02 | FR-S1-09 |
| BRQ-S1-20 | BRQ-S1-02 | FR-S1-10 |
| BRQ-S1-21 | BRQ-S1-03 | FR-S1-11 |
| BRQ-S1-22 | BRQ-S1-03 | FR-S1-12 |
| BRQ-S1-23 | BRQ-S1-01 | FR-S1-13 |
| BRQ-S1-24 | BRQ-S1-02 | FR-S1-14 |

14 trên 14 yêu cầu chi tiết của BRD-01 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 27, 28, 49. Open item 48 đã đóng ở bản 0.2.
