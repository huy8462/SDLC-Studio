---
sdlc: 1
id: SRS-08
type: SRS
stage: 2
title: "SRS-08. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng"
language: vi
version: "0.5"
---
# SRS-08. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-08 |
| Phiên bản | 0.5 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026; bản 0.3 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Tài liệu cha | [SRS tổng quan](SRS-SDLC-Studio-tong-quan.vi.md) bản 0.2; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) bản 0.2 |
| BRD nguồn | [BRD-08](../BRD/BRD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) bản 0.2: BRQ-S8-11 đến BRQ-S8-22, BR-S8-01 đến 06, CHK-S8-01 đến 10 |
| Chức năng | 18 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ BRD-08 | Chủ sản phẩm yêu cầu viết bộ SRS | 0.1 |
| 0.1 | 28/11/2026 | Mục 1.2 | Bỏ ghi chú chờ xác nhận về việc giai đoạn 8 chạy song song giai đoạn 7 và cổng 8 ký trước cổng 7 | Chủ sản phẩm chốt ngày 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Mục 7.2, mục 13 | Thêm bảng trường của SCR-74, SCR-77, SCR-79, SCR-80 (7 trường); đóng Open item 48 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S8-03 đến 06, FR-S8-08, FR-S8-10, FR-S8-12, FR-S8-16; BR-S8-21 đến 26 | FR dẫn tới BR-S8-01 đến 03, BR-S8-05, BR-S8-06, BR-S8-24 đến 26; mã ví dụ đặt trong dấu huyền | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S8-21 đến 26, bảng trường SCR-76 | Thêm nhãn Phạm vi, KHI, THÌ; điền cột Kiểm tra của trường "Người chạy" | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.5 |

Chủ sản phẩm đã ký chốt tài liệu này ngày 28/11/2026; nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất cho tới khi chốt riêng. Các chức năng dùng chung theo SRS-00. Mã FR-S8-01 đến FR-S8-12 ứng lần lượt với BRQ-S8-11 đến BRQ-S8-22.

---

## 1. Mô tả chung

### 1.1. Mục đích

Đặc tả chức năng tạo ra hai bộ tài liệu cho hai nhóm người đọc: tài liệu vận hành cho đội vận hành, và hướng dẫn sử dụng cho người dùng cuối. Cả hai bám theo bản build của bản phát hành: runbook được chạy thử, ảnh trong hướng dẫn được chụp từ chính bản build đó.

### 1.2. Phạm vi

Trong phạm vi: tài liệu vận hành và các mục OPS, danh sách cảnh báo, kết quả chạy thử runbook, hướng dẫn sử dụng và các mục UG, ảnh chụp tự động từ bản build, release notes theo REL, danh sách mục cần cập nhật theo bản phát hành, cổng 8. Màn hình SCR-74 đến SCR-80. Dùng lại API-07; không có API riêng.

Ngoài phạm vi: hệ thống giám sát và cảnh báo; công cụ quản lý sự cố; tài liệu đào tạo dạng video; trợ giúp nhúng trong sản phẩm (Open item 46); mục "câu hỏi thường gặp" sinh từ sổ lỗi và nhận xét UAT (Open item 47).

Giai đoạn 8 mở cùng giai đoạn 7 khi cổng 6 Đã ký và dùng bản ghi REL ở trạng thái Dự kiến. Cổng 8 phải Đã ký trước khi nộp vào cổng 7 (BR-COR-25; chủ sản phẩm đã chốt ngày 28/11/2026). Trên dự án mẫu, hướng dẫn cài đặt và hướng dẫn sử dụng của chính SDLC Studio là sản phẩm của giai đoạn này.

### 1.3. Tác nhân

| Tác nhân | Quyền hệ thống | Việc làm |
|---|---|---|
| Vận hành | Người soạn, Người ký | Khai báo cảnh báo, chạy thử runbook và ghi kết quả, rà soát và ký tài liệu vận hành |
| Đào tạo, Đơn vị nghiệp vụ | Người ký | Rà soát và ký hướng dẫn sử dụng |
| Người soạn tài liệu | Người soạn | Điều khiển tác tử, chỉnh sửa nội dung, khởi động chụp ảnh |
| Tác tử soạn tài liệu vận hành | (tác tử) | Soạn runbook, mục xử lý cảnh báo, release notes |
| Tác tử soạn hướng dẫn sử dụng | (tác tử) | Soạn mục UG, viết kịch bản chụp ảnh |
| Tác tử review | (tác tử) | Rà soát trong phiên riêng, xem ảnh để so với bước |

### 1.4. Đầu vào và đầu ra

| Loại | Tên | Nơi lưu |
|---|---|---|
| Đầu vào | SRS ở Đã ký: SCR, UC, ERR, phân quyền (bắt buộc) | `docs/SRS` |
| Đầu vào | TSD ở Đã ký; mô tả hạ tầng của giai đoạn 7 | `docs/TSD`, thư mục hạ tầng của repo |
| Đầu vào | Danh sách cảnh báo do vận hành khai báo | `docs/OPS` |
| Đầu vào | Bản build có cổng 6 Đã ký; bản ghi REL ở Dự kiến | `docs/RELEASE` |
| Đầu ra | Tài liệu vận hành, sinh mã OPS (Markdown, DOCX, HTML) | `docs/OPS` |
| Đầu ra | Hướng dẫn sử dụng, sinh mã UG (Markdown, DOCX, HTML; hai ngôn ngữ) | `docs/UG` |
| Đầu ra | Ảnh chụp theo SCR, bản build, ngôn ngữ | `docs/UG/images` |
| Đầu ra | Release notes theo từng REL | `docs/RELEASE` |

## 2. Quy trình nghiệp vụ

```mermaid
flowchart TD
    A[Cổng 6 Đã ký; REL ở Dự kiến] --> B[Tác tử soạn tài liệu vận hành: SCR-74]
    A --> C[Vận hành khai báo cảnh báo: SCR-75]
    C --> D[Tác tử soạn mục OPS cho từng cảnh báo]
    B --> E[Vận hành chạy thử từng mục OPS loại thao tác: SCR-76]
    D --> E
    E --> F{Chạy thử đạt?}
    F -- Không --> G[Sửa mục OPS] --> E
    F -- Có --> K
    A --> H[Tác tử soạn mục UG theo UC và SCR: SCR-77]
    H --> I[Hệ thống chụp ảnh từ bản build bằng dữ liệu mẫu: SCR-78]
    I --> K[Tác tử soạn release notes từ REL: SCR-79]
    K --> L[Nộp vào cổng 8]
    L --> M[Cổng 8 Đã ký: mục tài liệu vận hành của checklist go-live Hoàn thành]
    M --> N[Bản phát hành sau: liệt kê mục cần cập nhật, chụp lại ảnh: SCR-80]
```

| Bước | Tác nhân | Thao tác | Màn hình | Hệ thống xử lý | Bước tiếp | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | Người soạn tài liệu | Bấm soạn tài liệu vận hành | SCR-74 | Chạy tác tử soạn tài liệu vận hành từ TSD và mô tả hạ tầng; tạo 8 mục và các mục OPS | 3 | FR-S8-01, FR-S8-02, FR-S8-14 |
| 2 | Vận hành | Khai báo từng cảnh báo; bấm soạn mục xử lý | SCR-75 | Lưu cảnh báo; chạy tác tử soạn mục OPS cho từng cảnh báo | 3 | FR-S8-03 |
| 3 | Vận hành | Chạy thử từng mục OPS loại thao tác trên môi trường không phải production; ghi kết quả | SCR-76 | Lưu kết quả kèm mã băm nội dung của mục tại lúc chạy | 4 hoặc sửa rồi 3 | FR-S8-04, FR-S8-15 |
| 4 | Người soạn tài liệu | Bấm soạn hướng dẫn sử dụng | SCR-77 | Chạy tác tử: mỗi UC một mục UG; mục riêng cho các ERR hiển thị cho người dùng cuối; tách theo vai trò | 5 | FR-S8-05 đến 07 |
| 5 | Người soạn tài liệu | Chọn bản build và môi trường; bấm chụp ảnh | SCR-78 | Kiểm tra BR-S8-23; chạy kịch bản chụp qua API-07 ở từng ngôn ngữ giao diện; đánh số và đánh dấu vùng theo bước | 6 | FR-S8-08, FR-S8-09, FR-S8-13 |
| 6 | Người soạn tài liệu | Bấm soạn release notes | SCR-79 | Chạy tác tử trên danh sách FR và DEF của REL | 7 | FR-S8-10 |
| 7 | Người soạn tài liệu | Nộp vào cổng 8 | SCR-06 | Theo SRS-00 mục 2.1; hai nhóm ký theo mục 10 | 8 | FR-S8-17 |
| 8 | Hệ thống | (không có) | SCR-80 | Khi có REL mới: tính danh sách mục cần cập nhật theo BR-S8-22; chụp lại ảnh của SCR đã đổi | 1 đến 7 cho các mục đã đổi | FR-S8-11 |

## 3. Use case

### 3.1. Danh sách use case

<!-- sdlc:table declares=UC -->
| Mã | Tên | Tác nhân | Ưu tiên | FR chính |
|---|---|---|---|---|
| UC-18.1 | Soạn tài liệu vận hành và mục xử lý cảnh báo | Vận hành, tác tử soạn tài liệu vận hành | Must Have | FR-S8-01 đến 03, FR-S8-14 |
| UC-18.2 | Chạy thử runbook và ghi kết quả | Vận hành | Must Have | FR-S8-04, FR-S8-15 |
| UC-18.3 | Soạn hướng dẫn sử dụng và chụp ảnh từ bản build | Người soạn tài liệu, tác tử soạn hướng dẫn sử dụng | Must Have | FR-S8-05 đến 09, FR-S8-12, FR-S8-13, FR-S8-16 |
| UC-18.4 | Soạn release notes | Người soạn tài liệu, tác tử soạn tài liệu vận hành | Must Have | FR-S8-10 |
| UC-18.5 | Cập nhật tài liệu theo bản phát hành mới | Người soạn tài liệu | Must Have | FR-S8-11 |

### 3.2. Đặc tả use case chính

| Thuộc tính | Nội dung |
|---|---|
| Use Case ID | UC-18.3 |
| Name | Soạn hướng dẫn sử dụng và chụp ảnh từ bản build |
| Description | Là người soạn tài liệu, tôi muốn hướng dẫn sử dụng được soạn theo công việc của người dùng và có ảnh chụp từ đúng bản build sẽ phát hành, để người đọc thấy đúng những gì họ sẽ gặp |
| Actor(s) | Người soạn tài liệu |
| Priority | Must Have |
| Trigger | Người dùng bấm "Chụp ảnh" trên SCR-78 sau khi các mục UG đã được soạn |
| Pre-Condition(s) | SRS ở Đã ký; cổng 6 Đã ký; có REL ở Dự kiến; có môi trường được đánh dấu dùng dữ liệu mẫu đang chạy bản build của REL |
| Post-Condition(s) | Mỗi bước có ảnh của mỗi mục UG có một ảnh cho mỗi ngôn ngữ giao diện; mỗi ảnh ghi mã SCR, mã bản build, ngôn ngữ |
| Basic Flow | 1. Người dùng chọn bản build và môi trường. 2. Hệ thống kiểm tra môi trường theo BR-S8-23. 3. Hệ thống kiểm tra bản build đang chạy trên môi trường trùng bản build của REL. 4. Với từng mục UG, hệ thống chạy kịch bản chụp qua API-07: đăng nhập bằng tài khoản mẫu của vai trò tương ứng, đi qua từng bước, chụp ảnh. 5. Hệ thống lặp lại bước 4 cho ngôn ngữ giao diện thứ hai nếu sản phẩm có hai ngôn ngữ. 6. Hệ thống đánh dấu vùng cần chú ý và đánh số theo bước trên từng ảnh. 7. Hệ thống gắn ảnh vào bước tương ứng của mục UG và hiển thị trên SCR-78 |
| Alternative Flow | 1a. Người dùng chỉ chọn một số SCR: hệ thống chỉ chạy các bước dẫn tới các SCR đó. 4a. SCR được đánh dấu "màn hình nội bộ": hệ thống bỏ qua. 6a. Người dùng sửa vùng đánh dấu bằng tay trên SCR-78: hệ thống lưu vị trí mới và dùng lại ở lần chụp sau nếu SCR không đổi |
| Exception Flow | 2a. Môi trường là production hoặc không được đánh dấu dùng dữ liệu mẫu: ERR-S8-03, không chụp. 3a. Bản build trên môi trường khác bản build của REL: ERR-S8-04, không chụp. 4b. Một bước không thực hiện được trên bản build: hệ thống ghi bước đó là "không chụp được" kèm lý do, tiếp tục các mục UG khác và báo ERR-S8-05 |
| Business Rules | BR-S8-01, BR-S8-03, BR-S8-04, BR-S8-23, BR-S8-26 |
| Non-Functional Requirement | NFR-02 |

## 4. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-S8-01 | Tài liệu vận hành gồm 8 mục cố định: tổng quan và sơ đồ triển khai; khởi động và dừng; cấu hình; sao lưu và phục hồi; triển khai và rollback (gồm cài đặt lần đầu); công việc định kỳ; giám sát và cảnh báo; liên hệ và phân cấp xử lý | BRQ-S8-11 | Bắt buộc | 4 |
| FR-S8-02 | Mỗi mục runbook có mã OPS, loại (thao tác hoặc tham khảo), điều kiện áp dụng, các bước đánh số, kết quả mong đợi của từng bước, và bước quay lui khi thất bại | BRQ-S8-12 | Bắt buộc | 4 |
| FR-S8-03 | Người giữ vai trò Vận hành khai báo danh sách cảnh báo trên web. Mỗi cảnh báo có một mục OPS ghi: ý nghĩa, mức, cách kiểm tra, các bước xử lý, khi nào chuyển cấp (nguồn danh sách cảnh báo: chờ xác nhận, Open item 45) (BR-S8-02) | BRQ-S8-13 | Bắt buộc | 4 |
| FR-S8-04 | Người dùng ghi kết quả chạy thử từng mục runbook: người chạy, ngày, môi trường, bản build, đạt hoặc không đạt (BR-S8-05) | BRQ-S8-14 | Bắt buộc | 4 |
| FR-S8-05 | Mỗi mã ERR được đánh dấu "hiển thị cho người dùng cuối" trong SRS có một mục trong hướng dẫn sử dụng ghi thông báo, nguyên nhân và cách xử lý (BR-S8-24) | BRQ-S8-15 | Bắt buộc | 4 |
| FR-S8-06 | Hướng dẫn sử dụng tổ chức theo UC; mỗi mục có mã UG, mục đích, điều kiện, các bước đánh số, và dẫn về các SCR và FR liên quan (BR-S8-06) | BRQ-S8-16 | Bắt buộc | 4 |
| FR-S8-07 | Hướng dẫn sử dụng tách thành từng phần theo vai trò người dùng nêu trong phần phân quyền của SRS; mỗi mục UG ghi các vai trò áp dụng | BRQ-S8-17 | Nên có | 4 |
| FR-S8-08 | Hệ thống tự chụp ảnh màn hình từ bản build của bản phát hành bằng dữ liệu mẫu qua API-07; mỗi ảnh ghi mã SCR, mã bản build, ngôn ngữ giao diện (BR-S8-03) | BRQ-S8-18 | Bắt buộc | 4 |
| FR-S8-09 | Ảnh trong hướng dẫn sử dụng được đánh dấu vùng cần chú ý và đánh số theo bước của mục UG | BRQ-S8-19 | Nên có | 4 |
| FR-S8-10 | Hệ thống soạn release notes cho mỗi REL gồm 4 phần: tính năng mới theo FR, lỗi đã sửa theo DEF, thay đổi ảnh hưởng tới người dùng, vấn đề đã biết (các DEF còn mở) (BR-S8-25) | BRQ-S8-20 | Bắt buộc | 4 |
| FR-S8-11 | Khi có REL mới, hệ thống liệt kê các mục OPS và UG phải cập nhật theo BR-S8-22, và chụp lại ảnh của các SCR đã đổi | BRQ-S8-21 | Bắt buộc | 4 |
| FR-S8-12 | Hướng dẫn sử dụng xuất ra HTML và DOCX ở hai ngôn ngữ; ảnh chụp có ở cả hai ngôn ngữ giao diện khi sản phẩm có hai ngôn ngữ giao diện (BR-S8-26) | BRQ-S8-22 | Bắt buộc | 4 |
| FR-S8-13 | Hệ thống chỉ chụp ảnh trên môi trường được đánh dấu dùng dữ liệu mẫu và không được đánh dấu production (BR-S8-04, BR-S8-23) | BRQ-S8-18 | Bắt buộc | 4 |
| FR-S8-14 | Mỗi mục OPS loại thao tác ghi lệnh hoặc thao tác cụ thể của từng bước; mục OPS không chứa thông tin bí mật của môi trường; hệ thống quét bí mật trên tài liệu vận hành mỗi lần lưu | BRQ-S8-12 | Bắt buộc | 4 |
| FR-S8-15 | Hệ thống lưu mã băm nội dung của mục OPS cùng mỗi kết quả chạy thử và xác định kết quả còn hiệu lực theo BR-S8-21 | BRQ-S8-14 | Bắt buộc | 4 |
| FR-S8-16 | Hệ thống báo các SCR dành cho người dùng cuối chưa có mục UG nào dẫn tới, và các mục UG dẫn tới SCR hoặc FR không còn tồn tại (BR-S8-01, BR-S8-24) | BRQ-S8-16 | Bắt buộc | 4 |
| FR-S8-17 | Cổng 8 có hai nhóm ký: người giữ vai trò Vận hành ký tài liệu vận hành và release notes; người giữ vai trò Đào tạo hoặc Đơn vị nghiệp vụ ký hướng dẫn sử dụng. Cổng 8 ở Đã ký khi cả hai nhóm đã ký | BRQ-S8-11, BRQ-S8-16 | Bắt buộc | 4 |

## 5. Quy tắc nghiệp vụ

BR-S8-01 đến BR-S8-06 giữ nguyên mã và nội dung ở mục 6 của BRD-08. Quy tắc bổ sung:

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-S8-21 | Hiệu lực của kết quả chạy thử | Phạm vi: mục OPS loại thao tác. KHI kết quả chạy thử mới nhất của mục là Đạt và mã băm nội dung lưu cùng kết quả đó trùng mã băm nội dung hiện tại của mục THÌ mục có kết quả chạy thử đạt còn hiệu lực. Mục OPS loại tham khảo không cần chạy thử | Ví dụ: `OPS-05` chạy thử Đạt ngày 01/12/2026. Ngày 03/12/2026 sửa bước 4 của `OPS-05`: kết quả hết hiệu lực, CHK-S8-05 không đạt cho tới khi chạy thử lại. `OPS-06` không sửa: kết quả Đạt của bản phát hành trước vẫn dùng được |
| BR-S8-22 | Mục cần cập nhật theo bản phát hành | Phạm vi: mục UG và OPS khi có REL mới. Danh sách đã đổi của một REL gồm: các FR trong REL; các SCR nối với các FR đó hoặc có đặc tả đổi từ REL trước; các CMP nối với các FR đó. KHI một mục UG dẫn tới ít nhất một SCR hoặc FR trong danh sách THÌ mục cần cập nhật. KHI một mục OPS dẫn tới ít nhất một CMP trong danh sách, hoặc cảnh báo của nó đã đổi, THÌ mục cần cập nhật. Ở REL đầu tiên, mọi SCR được coi là đã đổi | Ví dụ: `REL-1.1`.0 có `FR-ORD-03`, nối với SCR-12. `UG-03` và `UG-07` dẫn tới SCR-12, `UG-05` dẫn tới SCR-14: danh sách cần cập nhật gồm 2 mục `UG-03`, `UG-07` và ảnh của SCR-12 được chụp lại |
| BR-S8-23 | Môi trường chụp ảnh | Phạm vi: chụp ảnh cho tài liệu hướng dẫn. KHI môi trường được chọn có đánh dấu production, hoặc không có đánh dấu "dùng dữ liệu mẫu" THÌ hệ thống không chụp (ERR-S8-03). Không có ngoại lệ | Thực hiện BR-S8-04 và NFR-02 |
| BR-S8-24 | Mục dành cho người dùng cuối | Phạm vi: SCR và ERR của bản SRS ở Đã ký. KHI một SCR không có đánh dấu "màn hình nội bộ" trong SRS THÌ SCR dành cho người dùng cuối. KHI một ERR có đánh dấu "hiển thị cho người dùng cuối" trong SRS THÌ ERR hiển thị cho người dùng cuối. Chỉ các SCR và ERR của bản SRS ở Đã ký được tính | Dữ liệu kiểm của CHK-S8-01 và CHK-S8-02 |
| BR-S8-25 | Độ phủ của release notes | Phạm vi: release notes của một REL. KHI mỗi mã FR và mỗi mã DEF trong danh sách của REL xuất hiện ít nhất một lần trong release notes THÌ release notes đủ | Ví dụ: REL có 5 FR và 3 DEF; release notes nêu 5 FR và 2 DEF: CHK-S8-06 không đạt với 1 vi phạm ghi mã DEF còn thiếu |
| BR-S8-26 | Số ảnh theo ngôn ngữ | Phạm vi: các bước có ảnh của mục UG. KHI sản phẩm có n ngôn ngữ giao diện (n bằng 1 hoặc 2) THÌ mỗi bước có ảnh của một mục UG cần đúng n ảnh, mỗi ngôn ngữ một ảnh, cùng mã bản build | Ví dụ: sản phẩm 2 ngôn ngữ, mục `UG-03` có 4 bước có ảnh: cần 8 ảnh; có 7 ảnh thì CHK-S8-04 ghi 1 vi phạm cho SCR của bước thiếu |

## 6. Dữ liệu

| Đối tượng | Thuộc tính | Ràng buộc |
|---|---|---|
| Mục OPS | Mã (OPS-nn); tiêu đề; mục cha (1 trong 8 mục của FR-S8-01); loại (thao tác, tham khảo); điều kiện áp dụng; các bước (số thứ tự, thao tác, kết quả mong đợi); bước quay lui; CMP liên quan; cảnh báo liên quan; mã băm nội dung | Mã duy nhất; loại thao tác có ít nhất 1 bước và có bước quay lui |
| Cảnh báo | Tên; ý nghĩa; mức (thông tin, cảnh báo, nghiêm trọng); nguồn phát; CMP liên quan; mục OPS xử lý | Tên duy nhất trong dự án |
| Kết quả chạy thử | Mục OPS; mã băm nội dung của mục; người chạy; ngày; môi trường; bản build; kết quả (Đạt, Không đạt); ghi chú | Môi trường không phải production; không sửa, không xóa |
| Mục UG | Mã (UG-nn); tiêu đề; UC; vai trò áp dụng; mục đích; điều kiện; các bước (số thứ tự, thao tác, SCR, ảnh); SCR và FR liên quan; ngôn ngữ nội dung | Mã duy nhất; ghi ít nhất 1 SCR và 1 FR |
| Mục xử lý lỗi | Mã ERR; thông báo; nguyên nhân; cách xử lý; mục UG chứa | Mỗi ERR hiển thị cho người dùng cuối đúng 1 mục |
| Ảnh chụp | Mã SCR; mã bản build; ngôn ngữ giao diện; mục UG và bước; tệp ảnh; vùng đánh dấu (tọa độ, số bước); thời điểm chụp; môi trường | Môi trường dùng dữ liệu mẫu |
| Release notes | REL; 4 phần của FR-S8-10; danh sách mã FR và DEF được nêu; ngôn ngữ | Mỗi REL 1 bản cho mỗi ngôn ngữ |
| Mục cần cập nhật | REL; mục OPS hoặc UG; lý do (mã SCR, FR, CMP hoặc cảnh báo đã đổi); trạng thái (Chưa cập nhật, Đã cập nhật, Không cần đổi kèm lý do) | |

Đối tượng Môi trường của SRS-07 mục 6 có thêm thuộc tính "dùng dữ liệu mẫu" (có hoặc không; mặc định không).

## 7. Màn hình

### 7.1. Danh sách màn hình

Giai đoạn 8 dùng chung SCR-06, SCR-07, SCR-09, SCR-10, SCR-11 của SRS-00.

<!-- sdlc:table declares=SCR -->
| Mã | Tên | Mục đích và nội dung chính | FR | Quyền |
|---|---|---|---|---|
| SCR-74 | Tài liệu vận hành | Mục lục 8 mục và các mục OPS; trình soạn từng mục; loại và trạng thái chạy thử của từng mục | FR-S8-01, FR-S8-02, FR-S8-14 | Sửa: Người soạn |
| SCR-75 | Cảnh báo và mục xử lý | Danh sách cảnh báo; biểu mẫu ở mục 7.2; mục OPS xử lý của từng cảnh báo; cảnh báo chưa có bước xử lý | FR-S8-03 | Khai báo: người giữ vai trò Vận hành |
| SCR-76 | Kết quả chạy thử runbook | Danh sách mục OPS loại thao tác và hiệu lực kết quả theo BR-S8-21; biểu mẫu ở mục 7.2; lịch sử chạy thử | FR-S8-04, FR-S8-15 | Ghi kết quả: người giữ vai trò Vận hành |
| SCR-77 | Hướng dẫn sử dụng | Mục lục theo vai trò và UC; trình soạn mục UG; mục xử lý lỗi theo ERR; SCR chưa có mục UG; nút xuất HTML và DOCX | FR-S8-05 đến 07, FR-S8-12, FR-S8-16 | Sửa: Người soạn |
| SCR-78 | Thư viện ảnh chụp | Ảnh theo SCR, bản build, ngôn ngữ; nút chụp; sửa vùng đánh dấu; bước không chụp được | FR-S8-08, FR-S8-09, FR-S8-13 | Chụp, sửa: Người soạn |
| SCR-79 | Release notes | Danh sách REL; release notes của từng REL; FR và DEF chưa được nêu | FR-S8-10 | Sửa: Người soạn |
| SCR-80 | Mục cần cập nhật | Theo REL: danh sách SCR, FR, CMP đã đổi; mục OPS, UG cần cập nhật kèm lý do và trạng thái; ảnh cần chụp lại | FR-S8-11 | Đổi trạng thái: Người soạn |

### 7.2. Bảng trường của màn hình nhập liệu

SCR-74 Tài liệu vận hành, trình soạn một mục OPS:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Loại mục | Chọn một | M | Thao tác | Thao tác, Tham khảo (FR-S8-02); mục loại Tham khảo không cần chạy thử (BR-S8-21) |
| 2 | CMP liên quan | Chọn nhiều, tìm theo mã | O | (trống) | Chỉ mã CMP có trong TSD; dùng cho BR-S8-22 |
| 3 | Các bước | Văn bản nhiều dòng, mỗi dòng một bước đánh số | M với mục loại Thao tác | Do tác tử soạn | Ít nhất 1 bước; sửa nội dung làm kết quả chạy thử hết hiệu lực (BR-S8-21) |
| 4 | Bước quay lui | Văn bản nhiều dòng | M với mục loại Thao tác | Do tác tử soạn | 1 đến 5.000 ký tự (FR-S8-02) |

SCR-77 Hướng dẫn sử dụng, trình soạn một mục UG:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Các bước | Văn bản nhiều dòng, mỗi dòng một bước đánh số | M | Do tác tử soạn | Ít nhất 1 bước; mỗi bước tối đa 1.000 ký tự |

SCR-79 Release notes:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Nội dung | Văn bản nhiều dòng (Markdown) | M | Do tác tử soạn theo 4 phần của FR-S8-10 | Mã FR hoặc DEF của REL chưa được nêu thì bị gắn cờ (BR-S8-25) |

SCR-80 Mục cần cập nhật (lặp cho từng mục OPS, UG):

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Trạng thái | Danh sách chọn | M | Cần cập nhật | Cần cập nhật, Đã cập nhật, Không cần (FR-S8-11) |

SCR-75 Cảnh báo:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Tên cảnh báo | Văn bản | M | (trống) | 3 đến 150 ký tự; duy nhất trong dự án: ERR-S8-01 |
| 2 | Ý nghĩa | Văn bản nhiều dòng | M | (trống) | 10 đến 2.000 ký tự |
| 3 | Mức | Chọn một | M | Cảnh báo | Thông tin; Cảnh báo; Nghiêm trọng |
| 4 | Nguồn phát | Văn bản | O | (trống) | Tên công cụ hoặc thành phần phát cảnh báo; tối đa 150 ký tự |
| 5 | CMP liên quan | Chọn nhiều | O | (trống) | Chỉ chọn CMP của TSD ở Đã ký |

SCR-76 Kết quả chạy thử:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Mục OPS | Danh sách chọn | M | Mục đang mở | Chỉ mục loại thao tác |
| 2 | Người chạy | Chọn một người dùng | M | Người đang đăng nhập | Phải là người dùng đang hoạt động của dự án |
| 3 | Ngày chạy | Ngày | M | Ngày hiện tại | Định dạng dd/mm/yyyy; không sau ngày hiện tại |
| 4 | Môi trường | Danh sách chọn | M | (trống) | Không cho chọn môi trường production: ERR-S8-02 |
| 5 | Bản build | Văn bản | M | Bản build của REL | Mã commit hoặc số bản build tồn tại |
| 6 | Kết quả | Chọn một | M | (trống) | Đạt; Không đạt |
| 7 | Ghi chú | Văn bản nhiều dòng | M khi Không đạt | (trống) | Ghi bước không đạt và hiện tượng; tối đa 5.000 ký tự |

SCR-78 Chụp ảnh:

| STT | Trường | Loại | Bắt buộc | Mặc định | Kiểm tra và ghi chú |
|---|---|---|---|---|---|
| 1 | Bản build | Văn bản | M | Bản build của REL | Phải trùng bản build đang chạy trên môi trường: ERR-S8-04 |
| 2 | Môi trường | Danh sách chọn | M | (trống) | Theo BR-S8-23: ERR-S8-03 |
| 3 | Phạm vi | Chọn một | M | SCR đã đổi | Tất cả SCR; SCR đã đổi; SCR tự chọn |
| 4 | Danh sách SCR | Chọn nhiều | M khi "SCR tự chọn" | (trống) | Chỉ SCR dành cho người dùng cuối |
| 5 | Ngôn ngữ giao diện | Chọn nhiều | M | Mọi ngôn ngữ của sản phẩm | Tiếng Việt; Tiếng Anh |

## 8. Tích hợp

Giai đoạn 8 không có API riêng. Việc chụp ảnh dùng API-07 Tự động hóa trình duyệt (SRS-04 mục 8.1) với các điểm riêng sau:

| Mục | Nội dung |
|---|---|
| Mục đích | Mở bản build của bản phát hành, đi qua từng bước của mục UG và chụp ảnh |
| FR liên quan | FR-S8-08, FR-S8-09, FR-S8-13 |
| Đầu vào | Địa chỉ môi trường dùng dữ liệu mẫu; kịch bản chụp của mục UG; tài khoản mẫu theo vai trò; ngôn ngữ giao diện; kích thước cửa sổ 1440 x 900 điểm ảnh |
| Đầu ra | Tệp ảnh PNG cho từng bước; tọa độ của phần tử được thao tác ở bước đó (dùng làm vùng đánh dấu) |
| Thời gian chờ | 30 giây cho mỗi bước; quá thời gian thì bước ghi "không chụp được" |
| Gọi lại | 1 lần cho mỗi bước không chụp được; vẫn lỗi thì ghi ERR-S8-05 |
| Ràng buộc | Chỉ mở địa chỉ của môi trường đã qua kiểm tra BR-S8-23. Tài khoản mẫu lưu ngoài repo (NFR-13) |
| Mã lỗi | ERR-S8-03, ERR-S8-04, ERR-S8-05 |

## 9. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng | Phản ứng hệ thống | Hành động khuyến nghị | Màn hình |
|---|---|---|---|---|---|
| ERR-S8-01 | Khai báo cảnh báo trùng tên với cảnh báo đã có | Tên cảnh báo đã tồn tại | Không lưu | Đổi tên hoặc sửa cảnh báo đã có | SCR-75 |
| ERR-S8-02 | Ghi kết quả chạy thử trên môi trường production | Không ghi kết quả chạy thử trên production | Không lưu | Chọn môi trường khác | SCR-76 |
| ERR-S8-03 | Chụp ảnh trên môi trường production hoặc môi trường không được đánh dấu dùng dữ liệu mẫu | Chỉ chụp ảnh trên môi trường dùng dữ liệu mẫu | Không chụp | Chọn môi trường dùng dữ liệu mẫu hoặc đánh dấu môi trường trên SCR-65 | SCR-78 |
| ERR-S8-04 | Bản build đang chạy trên môi trường khác bản build được chọn | Môi trường đang chạy bản build khác, kèm hai mã bản build | Không chụp | Triển khai đúng bản build lên môi trường | SCR-78 |
| ERR-S8-05 | Một bước của kịch bản chụp không thực hiện được sau 1 lần gọi lại | Không chụp được, kèm mã UG và số bước | Ghi bước "không chụp được"; tiếp tục các mục khác | Sửa bước của mục UG, hoặc ghi DEF nếu sản phẩm sai | SCR-78 |
| ERR-S8-06 | Tài liệu vận hành có chuỗi khớp mẫu thông tin bí mật | Tài liệu có thể chứa thông tin bí mật, kèm vị trí | Không lưu | Thay bằng tham chiếu tới nơi lưu bí mật | SCR-74 |
| ERR-S8-07 | Soạn release notes khi dự án chưa có REL nào | Chưa có bản phát hành | Không chạy tác tử | Chờ giai đoạn 7 mở và tạo REL | SCR-79 |
| ERR-S8-08 | Lưu mục OPS loại thao tác không có bước nào hoặc không có bước quay lui | Mục thao tác cần có các bước và bước quay lui | Không lưu | Bổ sung phần còn thiếu, hoặc đổi loại thành tham khảo | SCR-74 |

## 10. Cổng 8

Vai trò ký mặc định: Vận hành ký tài liệu vận hành và release notes; Đào tạo hoặc Đơn vị nghiệp vụ ký hướng dẫn sử dụng (FR-S8-17). Trên dự án mẫu, chủ sản phẩm giữ cả hai nhóm vai trò. Tầng mà cổng 8 chịu trách nhiệm cho CHK-COR-04: OPS (nối lên CMP hoặc cảnh báo) và UG (nối lên SCR, FR). Bản build dùng cho mọi kiểm tra là bản build của REL ở Dự kiến.

Ngoài CHK-COR-01 đến CHK-COR-11:

| Mã | Loại | Dữ liệu kiểm | Điều kiện đạt | Nội dung một vi phạm |
|---|---|---|---|---|
| CHK-S8-01 | Chặn | Mọi SCR dành cho người dùng cuối theo BR-S8-24 | Mỗi SCR được ít nhất một mục UG dẫn tới (BR-S8-01) | Mã SCR |
| CHK-S8-02 | Chặn | Mọi ERR hiển thị cho người dùng cuối theo BR-S8-24 | Mỗi ERR có một mục xử lý lỗi ghi nguyên nhân và cách xử lý | Mã ERR |
| CHK-S8-03 | Chặn | Mọi cảnh báo đã khai báo | Mỗi cảnh báo có mục OPS với ít nhất một bước xử lý (BR-S8-02) | Tên cảnh báo |
| CHK-S8-04 | Chặn | Ảnh của mọi SCR thuộc danh sách đã đổi của REL | Mỗi bước có ảnh dẫn tới các SCR đó có đủ ảnh theo BR-S8-26, mang mã bản build của REL (BR-S8-03) | Mã SCR, ngôn ngữ, mã bản build của ảnh hoặc "thiếu ảnh" |
| CHK-S8-05 | Chặn | Mọi mục OPS loại thao tác | Mỗi mục có kết quả chạy thử đạt còn hiệu lực theo BR-S8-21 (BR-S8-05) | Mã OPS, lý do: chưa chạy, không đạt, hoặc đã sửa sau khi chạy |
| CHK-S8-06 | Chặn | Release notes của REL | Đủ theo BR-S8-25 | Mã FR hoặc DEF còn thiếu |
| CHK-S8-07 | Chặn | Tài liệu vận hành | Đủ 8 mục của FR-S8-01, mỗi mục có nội dung | Tên mục còn thiếu hoặc trống |
| CHK-S8-08 | Gắn cờ | Từng mục UG, do tác tử review đánh giá | Không mục nào mô tả hành vi mà không FR nào nêu (BR-S8-06) | Mã UG, đoạn mô tả |
| CHK-S8-09 | Gắn cờ | Từng bước có ảnh, do tác tử review xem ảnh | Nội dung bước khớp ảnh đi kèm | Mã UG, số bước, điểm không khớp |
| CHK-S8-10 | Thống kê | Giai đoạn 8 | (không có điều kiện đạt) | Số mục OPS, UG; số ảnh; số mục đã cập nhật so với bản trước |

## 11. Tiêu chí chấp nhận

| STT | Tiêu chí | Yêu cầu được kiểm |
|---|---|---|
| 1 | Mọi SCR dành cho người dùng cuối của dự án mẫu có mục UG với ảnh chụp từ bản build của bản phát hành | FR-S8-06, FR-S8-08 |
| 2 | Một người chưa dùng sản phẩm hoàn thành một UC của dự án mẫu khi chỉ đọc hướng dẫn sử dụng | FR-S8-06 |
| 3 | Một người làm theo mục OPS "triển khai và rollback" trên môi trường thử mà không cần hỏi thêm | FR-S8-02, FR-S8-14 |
| 4 | Với 1 SCR thiếu mục UG, 1 cảnh báo thiếu bước xử lý và 1 ảnh chụp từ bản build cũ của SCR đã đổi, cổng 8 chặn với đúng 3 vi phạm thuộc CHK-S8-01, CHK-S8-03, CHK-S8-04 | Cổng 8 |
| 5 | Sau một bản phát hành đổi 1 SCR, hệ thống liệt kê đúng các mục UG phải cập nhật và chụp lại đúng ảnh của SCR đó; ví dụ của BR-S8-22 cho đúng 2 mục | FR-S8-11, BR-S8-22 |
| 6 | Sửa một bước của mục OPS đã chạy thử Đạt làm CHK-S8-05 không đạt cho mục đó; mục không sửa vẫn đạt | BR-S8-21 |
| 7 | Yêu cầu chụp ảnh trên môi trường production bị từ chối với ERR-S8-03 | BR-S8-23 |
| 8 | Release notes thiếu 1 DEF của REL làm CHK-S8-06 không đạt với đúng 1 vi phạm | BR-S8-25 |
| 9 | Hướng dẫn sử dụng của dự án mẫu xuất được HTML và DOCX ở tiếng Việt và tiếng Anh, ảnh trong mỗi bản đúng ngôn ngữ giao diện | FR-S8-12, BR-S8-26 |
| 10 | Khi cổng 8 chuyển sang Đã ký, mục "tài liệu vận hành" trên SCR-70 chuyển sang Hoàn thành | BR-S7-25 |

## 12. Truy vết BRQ tới FR

<!-- TRACE:BEGIN -->
| BRQ chi tiết | BRQ cha | FR đáp ứng |
|---|---|---|
| BRQ-S8-11 | BRQ-S8-01 | FR-S8-01, FR-S8-17 |
| BRQ-S8-12 | BRQ-S8-01 | FR-S8-02, FR-S8-14 |
| BRQ-S8-13 | BRQ-S8-01 | FR-S8-03 |
| BRQ-S8-14 | BRQ-S8-03 | FR-S8-04, FR-S8-15 |
| BRQ-S8-15 | BRQ-S8-02 | FR-S8-05 |
| BRQ-S8-16 | BRQ-S8-02 | FR-S8-06, FR-S8-16, FR-S8-17 |
| BRQ-S8-17 | BRQ-S8-02 | FR-S8-07 |
| BRQ-S8-18 | BRQ-S8-02 | FR-S8-08, FR-S8-13 |
| BRQ-S8-19 | BRQ-S8-02 | FR-S8-09 |
| BRQ-S8-20 | BRQ-S8-01 | FR-S8-10 |
| BRQ-S8-21 | BRQ-S8-03 | FR-S8-11 |
| BRQ-S8-22 | BRQ-S8-02 | FR-S8-12 |

12 trên 12 yêu cầu chi tiết của BRD-08 có FR đáp ứng.
<!-- TRACE:END -->

## 13. Open item liên quan

Xem mục 12 của SRS tổng quan: Open item 45, 46, 47, 50. Open item 48 đã đóng ở bản 0.3.
