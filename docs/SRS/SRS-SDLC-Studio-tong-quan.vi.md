---
sdlc: 1
id: SRS-SDLC-STUDIO
type: SRS
stage: 2
title: SRS tổng quan dự án SDLC Studio
language: vi
version: "0.9"
---
# SRS tổng quan dự án SDLC Studio

Tài liệu đặc tả yêu cầu phần mềm (Software Requirement Specification)

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-SDLC-STUDIO |
| Phiên bản | 0.9 |
| Trạng thái | Đã ký: chủ sản phẩm ký chốt ngày 28/11/2026; bản 0.3 theo hai yêu cầu thay đổi chủ sản phẩm duyệt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 3 (kế hoạch triển khai chi tiết ở giai đoạn 5), chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026; bản 0.5 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026; bản 0.6 ghi nhận chủ sản phẩm chốt ngày 29/11/2026 Open item 33, 34, 35; bản 0.7 ghi giấy phép Apache-2.0 đã chốt theo yêu cầu thay đổi số 5 (đóng Open item 16); bản 0.8 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 28/11/2026 |
| Chủ sản phẩm | Huy |
| Người soạn | Claude, theo yêu cầu của chủ sản phẩm |
| Tài liệu đầu vào | [BRD tổng quan](../BRD/BRD-SDLC-Studio-tong-quan.vi.md) bản 0.4; [BRD-00](../BRD/BRD-00-loi-va-nen-tang-web.vi.md) đến [BRD-08](../BRD/BRD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) bản 0.2 |
| Tài liệu con | SRS-00 đến SRS-08, mục lục ở [README](README.md) |
| Tài liệu kế tiếp | TSD và DDD của SDLC Studio (chưa lập; bộ SRS đã được ký nên được phép lập) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ BRD | Chủ sản phẩm yêu cầu viết SRS tổng quan và các SRS chi tiết | 0.1 |
| 0.1 | 28/11/2026 | Mục 2, 3.1, 12, Phụ lục A | Chuyển Open item 50, 51, 52 thành quyết định đã chốt; ghi nhận bộ BRD đã được ký và quy tắc ký tài liệu trước khi lập tài liệu giai đoạn kế tiếp (Open item 49); ghi nhận FR-S7-21 dẫn thẳng về BRQ-S7-05 đã được chốt | Chủ sản phẩm chốt ngày 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Mục 12 (Open item 24) | Đóng Open item 24: gói thuê bao dùng được khi hệ thống chạy Claude Code nguyên bản và không lưu thông tin đăng nhập thuê bao; SRS-00 lên bản 0.3 (FR-AIC-01, FR-AIC-03, SCR-20, API-01, FR-DOC-07) | Hai đề xuất ở mục 11 của TSD, chủ sản phẩm duyệt ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Mục 1.1, 4.1, 5.1, 8.1, 12, 13, Phụ lục A | Yêu cầu thay đổi số 3: SRS-05 lên bản 0.2 (thêm FR-S5-18 đến FR-S5-23, UC-15.5, BR-S5-25 đến 27, ERR-S5-08 đến 10; BRD-05 bản 1.1 thêm BRQ-S5-25 đến 29, BR-S5-08, BR-S5-09, CHK-S5-13, CHK-S5-14). Cập nhật số lượng, dòng truy vết của BRQ-S5-01, tên SCR-53; thêm Open item 58 | Chủ sản phẩm yêu cầu bổ sung kế hoạch triển khai chi tiết ở giai đoạn 5 | 0.4 |
| 0.4 | 29/11/2026 | Mục 8.1, mục 12 (Open item 48) | Yêu cầu thay đổi số 4: đóng Open item 48 (thêm bảng trường cho 16 màn hình, 40 dòng trường, ứng với 48 ô nhập trên prototype); SRS-00 lên bản 0.4 (thêm ERR-PRJ-06), SRS-04 lên bản 0.2 (ảnh chụp sinh lại được, CHK-S4-10), SRS-01 lên bản 0.2, SRS-05, SRS-06, SRS-07, SRS-08 lên bản 0.3. Tổng số mã lỗi: 82 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.5 |
| 0.5 | 29/11/2026 | NFR-18, mục 11.2, mục 12 (Open item 33, 34, 35) | Chốt Open item 33, 34, 35 theo giá trị đề xuất; SRS-04 lên bản 0.3 | Chủ sản phẩm chốt Open item 33, 34, 35 ngày 29/11/2026 | 0.6 |
| 0.6 | 29/11/2026 | NFR-08, mục 12 (Open item 16) | Ghi giấy phép Apache-2.0 đã chốt vào NFR-08 và đóng Open item 16; tệp LICENSE đã có ở gốc repo | Yêu cầu thay đổi số 5; chủ sản phẩm chốt Apache-2.0 ngày 29/11/2026; TSK-001 thêm tệp LICENSE | 0.7 |
| 0.7 | 29/11/2026 | Bảng NFR | Tách bảng: NFR-01 đến 08 nêu lại từ BRD tổng quan thành bảng tra, NFR-09 đến 20 giữ khai báo; thêm cột "Nguồn" dẫn mỗi NFR về BRQ hoặc BO | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.8 |
| 0.8 | 30/11/2026 | NFR-09, NFR-10, NFR-14, bảng API mục 8, mục 12 | Chỉ tiêu NFR-14 nêu số đo (0 kết nối từ máy khác); thêm cột FR cho API-01 đến API-13; đóng Open item 25 theo quyết định của chủ sản phẩm ngày 30/11/2026 (NFR-09, NFR-10 bỏ chuỗi chờ xác nhận) | Yêu cầu thay đổi số 13: kết quả TSK-089, chạy cổng 1, 2 trên tài liệu của chính SDLC Studio | 0.9 |

## Cách đọc tài liệu

Bộ SRS gồm tài liệu này và 9 tài liệu chi tiết. Tài liệu này là nơi gốc của: phạm vi theo pha, hệ mã, danh sách chức năng, mô hình dữ liệu logic, yêu cầu phi chức năng (NFR), danh mục màn hình và tích hợp, danh sách Open item. Chín tài liệu chi tiết chỉ tham chiếu về đây, không lặp lại.

Trạng thái thông tin theo quy ước của bộ skill SRS, giống bộ BRD:

- Không ghi chú: nội dung lấy từ quyết định của chủ sản phẩm (mục 13.1 của BRD tổng quan), coi là đã xác nhận.
- "(đề xuất)": do người soạn đề xuất, chủ sản phẩm chưa xác nhận.
- "(chờ xác nhận, Open item n)": phụ thuộc một điểm mở ở mục 12.

Chủ sản phẩm đã ký chốt bộ BRD đầu vào (BRD tổng quan bản 0.4, BRD-00 đến BRD-08 bản 0.2) và bộ SRS này ngày 28/11/2026 (mục 14). Chủ sản phẩm cũng chốt quy tắc: tài liệu của một giai đoạn phải được chủ sản phẩm ký trước khi lập tài liệu của giai đoạn kế tiếp. Các nội dung còn ghi "(chờ xác nhận, Open item n)" dùng giá trị đề xuất ở mục 12 cho tới khi chủ sản phẩm chốt riêng từng điểm.

Trong bộ SRS, chữ "giai đoạn" luôn chỉ 8 giai đoạn SDLC mà sản phẩm hỗ trợ. Thứ tự triển khai sản phẩm gọi là "pha" (Pha 0 đến Pha 4), theo mục 5.3 của BRD tổng quan. Cột "Pha" trong mọi bảng yêu cầu thay cho cột "Giai đoạn" (GĐ1, GĐ2) của template SRS.

---

## 1. Mô tả chung

### 1.1. Mục đích

Tài liệu đặc tả những gì phần mềm SDLC Studio phải làm để đáp ứng 41 yêu cầu nghiệp vụ mức cao và 153 yêu cầu nghiệp vụ chi tiết của bộ BRD. Người đọc: chủ sản phẩm (duyệt), người lập TSD và DDD (giai đoạn 3), người thiết kế giao diện (giai đoạn 4), người lập trình và kiểm thử (giai đoạn 5, 6). Vì dự án mẫu là chính SDLC Studio (quyết định 14), bộ SRS này cũng là sản phẩm đầu tiên của giai đoạn 2 và là đầu vào của bộ đề đánh giá.

### 1.2. Bối cảnh nghiệp vụ

| Phần | Nội dung |
|---|---|
| Hiện trạng (As-Is) | Mỗi giai đoạn SDLC dùng một công cụ và một định dạng riêng (VD-01). Không có chuỗi mã nối mục tiêu kinh doanh tới bản phát hành (VD-02). Khi yêu cầu đổi, không xác định được tài liệu nào phải sửa theo (VD-03). Công cụ AI hiện có sinh Markdown cho tác tử đọc, không sinh tài liệu để con người ký (VD-04), thiếu cổng kiểm soát ngoài giai đoạn lập trình (VD-05), bỏ trống hai đầu vòng đời (VD-06). Trong 11 dự án tham chiếu được chấm ngày 28/11/2026, chỉ giai đoạn 5 được phủ đầy đủ |
| Việc phần mềm xử lý | Một nền tảng web tự cài, đọc và ghi vào repo git của từng dự án, gồm: lõi dùng chung (hệ mã, tài liệu, truy vết, cổng, ký duyệt, xuất bản, song ngữ, yêu cầu thay đổi, kết nối Claude) và 8 gói giai đoạn |
| Tương lai (To-Be) | Một dự án đi qua 8 giai đoạn trên cùng một nền tảng. Mỗi giai đoạn theo ba bước: tác tử soạn, máy kiểm, người ký. Mọi mã nối với nhau từ BO tới REL và mục hướng dẫn sử dụng. Mỗi lần chuyển giai đoạn có hồ sơ ký lưu trong repo. Một yêu cầu thay đổi liệt kê được mọi tài liệu bị ảnh hưởng |

```mermaid
flowchart LR
    subgraph AsIs[Hiện trạng]
        A1[Mỗi giai đoạn một công cụ] --> A2[Nhập lại bằng tay]
        A2 --> A3[Tài liệu lệch nhau, không truy vết]
    end
    subgraph IT[Phần mềm xử lý]
        B1[Lõi: mã, tài liệu, truy vết, cổng, ký, xuất bản, CR]
        B2[8 gói giai đoạn chạy tác tử trên Claude]
    end
    subgraph ToBe[Tương lai]
        C1[Một nguồn nội dung trong repo git]
        C2[Chuỗi mã BO tới REL, UG]
        C3[8 cổng có máy kiểm và hồ sơ ký]
    end
    AsIs --> IT --> ToBe
```

### 1.3. Mục tiêu

Mục tiêu kinh doanh BO-01 đến BO-08 giữ nguyên theo mục 3.2 của BRD tổng quan. SRS không đặt thêm mục tiêu. Các ngưỡng của BO-02, BO-05, BO-06 được đo ở dự án mẫu trong Pha 1 rồi mới đặt (quyết định 10), nên SRS chỉ đặc tả cách đo: FR-GAT-17 (tỷ lệ qua cổng lần đầu), FR-EVL-02 (tỷ lệ tác động của CR được liệt kê đúng), FR-AIC-07 đến FR-AIC-09 (thời gian và chi phí).

### 1.4. Giải pháp tổng quát

1. Nội dung tài liệu là tệp nguồn có cấu trúc trong repo git của dự án. Lịch sử commit là lịch sử thay đổi. Định dạng tệp cụ thể chốt ở TSD (chờ xác nhận, Open item 21).
2. Nền tảng web do người dùng tự cài, chạy trước hết trên máy của chủ sản phẩm, đọc và ghi trực tiếp vào repo git cục bộ (quyết định 17).
3. Lõi tách khỏi giao diện: mọi kiểm tra truy vết, cổng và bộ đề đánh giá chạy được từ dòng lệnh, không cần web (NFR-19).
4. Chỉ dùng mô hình AI Claude, kết nối bằng tài khoản thuê bao hoặc khóa API (quyết định 9). Mô hình và cách kết nối là tham số cấu hình.
5. Mỗi tài liệu có hai bản ngôn ngữ, tiếng Việt và tiếng Anh, dùng chung mã định danh và số phiên bản (quyết định 11).
6. Template, bảng thuật ngữ, danh mục từ mơ hồ và kiểm tra bổ sung của từng ngành nằm trong gói miền cài thêm. Gói đầu tiên là gói ngân hàng với bộ template do dự án tự xây (quyết định 8).
7. Hệ thống không tự xây tác tử lập trình và không tự ký duyệt thay con người.

### 1.5. Bộ tài liệu SRS

| Tài liệu | Nội dung | BRD nguồn |
|---|---|---|
| SRS tổng quan (tài liệu này) | Phạm vi, hệ mã, danh sách chức năng, dữ liệu logic, NFR, danh mục màn hình và tích hợp, Open item, truy vết BRQ mức cao | BRD tổng quan |
| [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) | Lõi dùng chung và nền tảng web: chức năng 1 đến 8 | BRD-00 |
| [SRS-01](SRS-01-nghien-cuu-thi-truong-va-brd.vi.md) | Giai đoạn 1: nghiên cứu thị trường và BRD; cổng 1 | BRD-01 |
| [SRS-02](SRS-02-phan-tich-nghiep-vu-va-srs.vi.md) | Giai đoạn 2: phân tích nghiệp vụ và SRS; cổng 2 | BRD-02 |
| [SRS-03](SRS-03-danh-gia-ky-thuat-tsd-ddd.vi.md) | Giai đoạn 3: TSD và DDD; cổng 3 | BRD-03 |
| [SRS-04](SRS-04-thiet-ke-ui-ux-va-prototype.vi.md) | Giai đoạn 4: UI/UX và prototype; cổng 4 | BRD-04 |
| [SRS-05](SRS-05-lap-trinh.vi.md) | Giai đoạn 5: lập trình; cổng 5 | BRD-05 |
| [SRS-06](SRS-06-kiem-thu-sit-uat.vi.md) | Giai đoạn 6: test case, SIT, UAT; cổng 6 | BRD-06 |
| [SRS-07](SRS-07-ha-tang-performance-pentest-go-live.vi.md) | Giai đoạn 7: hạ tầng, hiệu năng, bảo mật, go-live; cổng 7 | BRD-07 |
| [SRS-08](SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) | Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; cổng 8 | BRD-08 |

Cấu trúc chung của một SRS chi tiết: mô tả chung; quy trình; use case; yêu cầu chức năng (FR); quy tắc nghiệp vụ (BR); dữ liệu; màn hình (SCR); tích hợp (API); mã lỗi (ERR); đặc tả kiểm tra của cổng (CHK); tiêu chí chấp nhận; truy vết BRQ tới FR; Open item liên quan.

### 1.6. Thuật ngữ và từ viết tắt

Dùng bảng thuật ngữ ở mục 12 của BRD tổng quan. Bổ sung cho SRS:

| Thuật ngữ | Giải thích |
|---|---|
| FR, BR, NFR, UC, SCR, API, EVT, ERR | Yêu cầu chức năng, quy tắc nghiệp vụ, yêu cầu phi chức năng, use case, màn hình, giao diện tích hợp, sự kiện, mã lỗi |
| CHK | Một kiểm tra của cổng, thuộc loại Chặn, Gắn cờ hoặc Thống kê |
| CMP, ADR, TSK, TC, DEF, REL, OPS, UG, CR | Thành phần kiến trúc, quyết định kiến trúc, công việc lập trình, test case, lỗi, bản phát hành, mục tài liệu vận hành, mục hướng dẫn sử dụng, yêu cầu thay đổi |
| Pha | Đợt triển khai của sản phẩm SDLC Studio, từ Pha 0 đến Pha 4 |
| Tệp nguồn | Tệp văn bản có cấu trúc trong repo, là nơi gốc duy nhất của nội dung một tài liệu |
| Hồ sơ ký | Tệp trong repo ghi một lần ký duyệt tại cổng |
| Lần nộp | Một lần người soạn nộp tài liệu vào cổng; mỗi lần nộp có một bộ kết quả CHK |
| Phiên tác tử | Một lần chạy tác tử trên Claude với một bộ đầu vào xác định |
| Bản gốc, bản dịch | Trong hai bản ngôn ngữ của một tài liệu, bản do người dùng chọn làm chuẩn và bản còn lại |
| Quyền hệ thống | Một trong 4 quyền: Quản trị dự án, Người soạn, Người ký, Người xem |
| Vai trò ký | Vai trò nghiệp vụ được yêu cầu ký tại một cổng, ví dụ Chủ sản phẩm, Kiến trúc sư |
| P95 | Giá trị mà 95 % số lần đo không vượt quá |
| WCAG | Web Content Accessibility Guidelines, bộ tiêu chí khả năng truy cập nội dung web |

## 2. Phạm vi

### 2.1. Phạm vi tổ chức và người dùng

| Loại | Nội dung |
|---|---|
| Tổ chức | Pha 0 đến Pha 4: một người dùng là chủ sản phẩm, cài trên máy cá nhân. Đội dự án trong ngân hàng và cộng đồng mã nguồn mở là nhóm kế tiếp (đề xuất, theo mục 4.2 của BRD tổng quan) |
| Quyền hệ thống | Quản trị dự án, Người soạn, Người ký, Người xem. Một người giữ được nhiều quyền |
| Vai trò ký | Chủ sản phẩm, Đơn vị nghiệp vụ, Trưởng nhóm BA, Kiến trúc sư, An toàn thông tin, Trưởng thiết kế, Trưởng nhóm kỹ thuật, Trưởng nhóm kiểm thử, Vận hành, Hội đồng thay đổi, Đào tạo. Danh sách là mặc định, cấu hình được (quyết định 13). Ở các pha đầu, chủ sản phẩm giữ mọi vai trò ký |
| Tác tử | Tác tử soạn và tác tử review của từng giai đoạn, chạy trên Claude. Tác tử không có quyền hệ thống, không ký được, không triển khai production được |

### 2.2. Phạm vi tích hợp

| Hệ thống ngoài | Hướng | Mục đích | Mã | Pha |
|---|---|---|---|---|
| Claude (thuê bao hoặc API) | SDLC Studio gọi ra | Kiểm tra kết nối, chạy phiên tác tử soạn và review | API-01 | 0 |
| Repo git cục bộ của dự án | Hai chiều | Đọc, ghi tệp nguồn; tạo commit; đọc lịch sử | API-02 | 0 |
| CI của dự án | CI gọi vào qua dòng lệnh | Kiểm tra truy vết, chạy cổng, chạy bộ đề đánh giá | API-03, API-04, API-05 | 0, 1 |
| Trang web công khai | SDLC Studio gọi ra | Kiểm tra đường dẫn nguồn còn truy cập được | API-06 | 1 |
| Công cụ tự động hóa trình duyệt | SDLC Studio gọi ra | Chụp ảnh màn hình, kiểm tra khả năng truy cập, chạy kịch bản giao diện | API-07 | 2 |
| Tác tử code trên Claude | SDLC Studio gọi ra | Thực hiện TSK | API-08 | 3 |
| Công cụ kiểm tra của dự án | SDLC Studio gọi ra | Build, unit test, quy chuẩn mã, quét mã tĩnh, quét bí mật, quét thư viện phụ thuộc | API-09 | 3 |
| Hệ thống được kiểm thử ở môi trường SIT | SDLC Studio gọi ra | Chạy kịch bản tự động cho API | API-10 | 3 |
| Công cụ kiểm thử tải | SDLC Studio gọi ra | Chạy kịch bản tải, nhận kết quả đo | API-11 | 4 |
| Công cụ quét bảo mật chủ động | SDLC Studio gọi ra | Quét trong phạm vi của văn bản cho phép | API-12 | 4 |
| Báo cáo pentest của đơn vị ngoài | Nhập vào | Nhập phát hiện bảo mật từ tệp | API-13 | 4 |

Tên công cụ cụ thể của từng dòng do TSD chọn (Open item 36, 37, 42, 43). SRS chỉ đặc tả dữ liệu trao đổi ở mức logic.

### 2.3. Phạm vi theo pha

Bảng này là gốc duy nhất cho cột "Pha" của mọi FR. Điều kiện kết thúc từng pha theo mục 5.3 của BRD tổng quan.

| Pha | Chức năng của lõi (SRS-00) | Giai đoạn SDLC được giao |
|---|---|---|
| 0. Nền móng | Dự án và người dùng (trừ mức rủi ro); tệp nguồn, xem và sửa tài liệu, cấp mã; kiểm tra truy vết từ web và dòng lệnh; kết nối Claude; bộ đề đánh giá bản đầu | Chưa có giai đoạn nào; đưa bộ skill SRS vào repo (FR-S2-14) |
| 1. Yêu cầu | Trạng thái tài liệu, phiên bản; cổng, review, ký duyệt; ma trận truy vết; xuất bản DOCX, XLSX, HTML; song ngữ; gói miền; CR cho BRD và SRS; theo dõi tác tử; ghi thời gian và lượng sử dụng của từng lần chạy | Giai đoạn 1 và 2 |
| 2. Thiết kế | Không thêm chức năng lõi | Giai đoạn 3, 4; phần thiết kế test của giai đoạn 6 |
| 3. Xây dựng và kiểm thử | Quy chi phí và báo cáo thời gian, chi phí | Giai đoạn 5; phần SIT và UAT của giai đoạn 6 |
| 4. Phát hành và vận hành | CR cho đủ 8 giai đoạn; mức rủi ro quyết định cổng và vai trò ký | Giai đoạn 7 và 8 |

Hạng mục của một pha không phụ thuộc vào hạng mục chỉ có ở pha sau. Hai chỗ BRD chưa bảo đảm điều này đã được chủ sản phẩm chốt cách xử lý ngày 28/11/2026 (Open item 51 và 52).

### 2.4. Ngoài phạm vi

Giữ nguyên mục 5.2 của BRD tổng quan: không tự xây tác tử lập trình hay mô hình AI; không thay công cụ quản lý dự án, quản lý mã nguồn, CI/CD, thiết kế, kiểm thử tải, quét bảo mật; không pentest khi chưa có văn bản cho phép; không vận hành dịch vụ SaaS; không tự động ký duyệt. SRS bổ sung (đề xuất):

- Không có chức năng sửa trực tiếp bản xuất DOCX, XLSX, HTML rồi nhập ngược vào nguồn.
- Không có chức năng bỏ qua một CHK loại Chặn.
- Không đồng bộ repo lên máy chủ git từ xa; việc đẩy lên GitHub do người dùng tự làm bằng git (Open item 38).
- Không có nhiều người cùng sửa một tài liệu tại cùng thời điểm ở Pha 0 đến Pha 4.

### 2.5. Giả định và phụ thuộc

Giữ GD-02 đến GD-06 và mục 9.3 của BRD tổng quan. Bổ sung:

| Mã | Giả định | Trạng thái |
|---|---|---|
| GD-07 | Máy cài đặt có git và có quyền ghi vào thư mục repo của dự án | (đề xuất) |
| GD-08 | Máy cài đặt có kết nối internet tới dịch vụ Claude khi chạy tác tử; các chức năng xem, sửa, kiểm tra truy vết, chạy CHK tất định và xuất bản không cần internet | (đề xuất) |
| GD-09 | Người dùng không sửa tệp trong thư mục hồ sơ của SDLC Studio trong repo bằng tay; nếu sửa, hệ thống phát hiện qua mã commit (BR-COR-04) nhưng không khôi phục thay người dùng | (đề xuất) |

## 3. Quy trình và thành phần

### 3.1. Luồng 8 giai đoạn

Theo sơ đồ 6.1 của BRD tổng quan, với hai điều chỉnh (đề xuất) để gỡ mâu thuẫn nêu ở Phụ lục A:

```mermaid
flowchart LR
    G1[GĐ1 BRD] --> C1{Cổng 1} --> G2[GĐ2 SRS] --> C2{Cổng 2}
    C2 --> G3[GĐ3 TSD, DDD] --> C3{Cổng 3}
    C2 --> G4[GĐ4 UI/UX] --> C4{Cổng 4}
    C2 --> G6a[GĐ6 phần thiết kế test]
    C3 --> G5[GĐ5 Lập trình]
    C4 --> G5
    G5 --> C5{Cổng 5} --> G6b[GĐ6 phần SIT, UAT]
    G6a --> G6b --> C6{Cổng 6}
    C6 --> G7[GĐ7 Hạ tầng, hiệu năng, bảo mật]
    C6 --> G8[GĐ8 Vận hành, HDSD] --> C8{Cổng 8}
    G7 --> C7{Cổng 7}
    C8 --> C7
    C7 --> P[Con người triển khai production, ghi REL]
```

- Giai đoạn 6 có hai phần. Phần thiết kế test mở khi cổng 2 Đã ký; phần SIT và UAT mở khi cổng 5 Đã ký (chủ sản phẩm đã chốt ngày 28/11/2026).
- Giai đoạn 8 mở khi cổng 6 Đã ký, chạy song song với giai đoạn 7. Cổng 8 phải Đã ký trước khi nộp vào cổng 7, vì mục "tài liệu vận hành" của checklist go-live lấy trạng thái từ cổng 8 (chủ sản phẩm đã chốt ngày 28/11/2026).

Quy tắc mở giai đoạn sau điều chỉnh là BR-COR-01 và BR-COR-25 ở SRS-00.

### 3.2. Ba bước trong mỗi cổng

```mermaid
flowchart LR
    A[Tác tử soạn, người soạn sửa] --> B[Nộp: máy chạy CHK]
    B -- Có CHK Chặn không đạt --> A
    B -- Đạt --> C[Tác tử review trong phiên riêng gắn cờ]
    C --> D[Người ký xử lý từng điểm gắn cờ]
    D -- Trả lại kèm lý do --> A
    D -- Duyệt, đủ chữ ký --> E[Ghi hồ sơ ký, mở giai đoạn sau]
```

### 3.3. Thành phần logic

Bảng dưới là phân rã logic để gán yêu cầu, không phải kiến trúc. Kiến trúc và mã CMP do TSD quyết định. Mọi thành phần đều là [Xây mới].

| STT | Thành phần logic | Chức năng | Pha |
|---|---|---|---|
| 1 | Giao diện web | Màn hình SCR-01 đến SCR-80, hai ngôn ngữ | 0 trở đi |
| 2 | Kho tài liệu | Đọc, ghi tệp nguồn; commit; lịch sử; cấp mã | 0 |
| 3 | Bộ kiểm tra truy vết | Lập chỉ mục mã và liên kết; báo vi phạm; tính tỷ lệ phủ | 0 |
| 4 | Bộ máy cổng | Chạy CHK, quản lý trạng thái cổng và tài liệu, hồ sơ ký | 1 |
| 5 | Bộ điều phối tác tử | Lập đầu vào, chạy phiên tác tử trên Claude, theo dõi, dừng, ghi lượng sử dụng | 0 trở đi |
| 6 | Trình xuất bản | Sinh DOCX, XLSX, HTML từ tệp nguồn theo template của gói miền | 1 |
| 7 | Bộ quản lý thay đổi | CR, phân tích tác động, mở lại cổng | 1 |
| 8 | Gói miền | Template, bảng thuật ngữ, danh mục từ mơ hồ, CHK bổ sung | 1 |
| 9 | Gói giai đoạn 1 đến 8 | Skill, template, danh sách CHK, màn hình riêng của từng giai đoạn | 1 đến 4 |
| 10 | Giao diện dòng lệnh | Lệnh kiểm tra truy vết, chạy cổng, chạy bộ đề đánh giá | 0, 1 |
| 11 | Bộ đề đánh giá | Dự án mẫu có đáp án và lỗi cài sẵn | 0 trở đi |

## 4. Hệ mã định danh

Theo mục 3.3 của BRD-00 và quy ước của bộ skill SRS. Quy định riêng cho bộ SRS này (đề xuất):

| Loại | Định dạng | Nhóm dùng trong bộ SRS |
|---|---|---|
| FR | FR-<NHÓM>-nn | Lõi: PRJ (dự án, người dùng), DOC (tài liệu, hệ mã), TRC (truy vết), GAT (cổng, review, ký), PUB (xuất bản, song ngữ, gói miền), CHG (yêu cầu thay đổi), AIC (kết nối Claude, tác tử, chi phí), EVL (bộ đề đánh giá). Giai đoạn: S1 đến S8, cùng tên nhóm với BRQ |
| BR | BR-<NHÓM>-nn | Giữ nguyên mã và nội dung 61 quy tắc của bộ BRD (BR-COR-01 đến 09, BR-S1 đến BR-S8). Quy tắc SRS bổ sung đánh từ 21 trong cùng nhóm |
| CHK | CHK-<NHÓM>-nn | Giữ nguyên 102 kiểm tra của bộ BRD. SRS đặc tả dữ liệu vào và điều kiện đạt của từng kiểm tra, không đổi mã |
| NFR | NFR-nn | NFR-01 đến NFR-08 giữ mã của BRD tổng quan, bổ sung chỉ tiêu đo. NFR mới đánh từ NFR-09 |
| UC | UC-<chức năng>.<thứ tự> | Số chức năng theo mục 5: 1 đến 8 là lõi; 11 đến 18 là giai đoạn 1 đến 8; số 9 và 10 để dành |
| SCR | SCR-nn | Đánh liên tục trong cả bộ: SCR-01 đến SCR-23 lõi; SCR-25 đến SCR-80 các giai đoạn (mục 8.1). Số 24, 30, 38 để dành |
| API | API-nn | Chỉ giao diện giữa SDLC Studio và hệ thống ngoài (mục 2.2). Giao diện giữa trình duyệt và máy chủ của chính SDLC Studio thuộc DDD |
| ERR | ERR-<NHÓM>-nn | Cùng nhóm với FR |
| Open item | Số thứ tự | 15 và 16 giữ số của BRD tổng quan; Open item của SRS đánh từ 21 |

Mã là duy nhất trong cả bộ, không tái sử dụng, không đổi khi sửa nội dung. Yêu cầu bị bỏ giữ mã, ghi "Không áp dụng" và lý do.

## 5. Use case và danh sách chức năng

### 5.1. Sơ đồ use case tổng thể

```mermaid
flowchart LR
    QT((Quản trị dự án)) --- U1[Tạo và cấu hình dự án]
    QT --- U7[Cấu hình kết nối Claude]
    NS((Người soạn)) --- U2[Chạy tác tử, sửa tài liệu]
    NS --- U4a[Nộp vào cổng]
    NS --- U6[Tạo yêu cầu thay đổi]
    NK((Người ký)) --- U4b[Duyệt hoặc trả lại tại cổng]
    NK --- U6b[Duyệt yêu cầu thay đổi]
    NX((Người xem)) --- U3[Xem tài liệu, ma trận truy vết, hồ sơ cổng]
    NX --- U5[Xuất bản]
    CI((CI của dự án)) --- U3b[Kiểm tra truy vết và chạy cổng bằng dòng lệnh]
    U2 -.dùng.-> CL[(Claude)]
    U4a -.dùng.-> CL
```

### 5.2. Bảng danh sách chức năng

| STT | Chức năng | Use case | Tài liệu | Pha |
|---|---|---|---|---|
| 1 | Quản lý dự án và người dùng | UC-1.1 đến UC-1.4 | SRS-00 | 0 (mức rủi ro: 4) |
| 2 | Quản lý tài liệu và hệ mã | UC-2.1 đến UC-2.4 | SRS-00 | 0, 1 |
| 3 | Truy vết | UC-3.1 đến UC-3.3 | SRS-00 | 0, 1 |
| 4 | Cổng, review và ký duyệt | UC-4.1 đến UC-4.4 | SRS-00 | 1 |
| 5 | Xuất bản, song ngữ và gói miền | UC-5.1 đến UC-5.3 | SRS-00 | 1 |
| 6 | Yêu cầu thay đổi | UC-6.1 đến UC-6.3 | SRS-00 | 1, 4 |
| 7 | Kết nối Claude, tác tử và chi phí | UC-7.1 đến UC-7.4 | SRS-00 | 0, 1, 3 |
| 8 | Bộ đề đánh giá | UC-8.1 | SRS-00 | 0, 1 |
| 11 | Giai đoạn 1: nghiên cứu thị trường và BRD | UC-11.1 đến UC-11.5 | SRS-01 | 1 |
| 12 | Giai đoạn 2: phân tích nghiệp vụ và SRS | UC-12.1 đến UC-12.5 | SRS-02 | 1 |
| 13 | Giai đoạn 3: TSD và DDD | UC-13.1 đến UC-13.5 | SRS-03 | 2 |
| 14 | Giai đoạn 4: UI/UX và prototype | UC-14.1 đến UC-14.5 | SRS-04 | 2 |
| 15 | Giai đoạn 5: kế hoạch triển khai chi tiết và lập trình | UC-15.1 đến UC-15.5 | SRS-05 | 3 |
| 16 | Giai đoạn 6: test case, SIT, UAT | UC-16.1 đến UC-16.6 | SRS-06 | 2, 3 |
| 17 | Giai đoạn 7: hạ tầng, hiệu năng, bảo mật, go-live | UC-17.1 đến UC-17.6 | SRS-07 | 4 |
| 18 | Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng | UC-18.1 đến UC-18.5 | SRS-08 | 4 |

## 6. Mô hình dữ liệu logic

Mô hình ở mức nghiệp vụ. Thuộc tính, kiểu và nơi lưu vật lý do DDD quyết định. Cột "Nơi lưu" theo quyết định 17 và BRQ-COR-53.

| Đối tượng | Thuộc tính chính | Nơi lưu | Đặc tả ở |
|---|---|---|---|
| Dự án | Mã, tên, mô tả, mức rủi ro, gói miền, ngôn ngữ gốc, đường dẫn repo | Trong repo, trừ đường dẫn repo | SRS-00 mục 6 |
| Người dùng, phân vai | Tên, quyền hệ thống, vai trò ký theo dự án | Trong repo | SRS-00 mục 6 |
| Tài liệu | Loại, giai đoạn, ngôn ngữ, bản gốc hay bản dịch, phiên bản, trạng thái, bảng ghi nhận thay đổi | Trong repo | SRS-00 mục 6 |
| Mục, mã định danh, liên kết | Mã, loại mã, tài liệu, vị trí, trạng thái (hiệu lực, không áp dụng), mã được tham chiếu | Trong repo (suy ra từ tệp nguồn) | SRS-00 mục 6 |
| Cổng, lần nộp, kết quả CHK, điểm gắn cờ | Trạng thái cổng; mã commit; kết quả từng CHK; vi phạm; cách xử lý điểm gắn cờ | Trong repo | SRS-00 mục 6 |
| Hồ sơ ký | Người ký, vai trò ký, thời điểm, mã commit, kết quả CHK, điểm gắn cờ | Trong repo, không sửa được | SRS-00 mục 6 |
| CR, dòng tác động | Mã, mã bị thay đổi, mô tả, trạng thái, danh sách tác động | Trong repo | SRS-00 mục 6 |
| Lần chạy tác tử | Giai đoạn, loại tác tử, mô hình, thời gian, lượng sử dụng, kết quả | Trong repo, không gồm nội dung hội thoại | SRS-00 mục 6 |
| Kết nối Claude | Cách kết nối, thông tin đăng nhập hoặc khóa API, bảng giá | Ngoài repo | SRS-00 mục 6 |
| Gói miền | Template, bảng thuật ngữ, danh mục từ mơ hồ, CHK bổ sung | Trong bản cài đặt; dự án ghi tên và phiên bản gói | SRS-00 mục 6 |
| Đối tượng riêng của giai đoạn | Nguồn, điểm mở, ADR, CMP, nhận xét, TSK, TC, DEF, văn bản cho phép, REL, cảnh báo, ảnh chụp | Trong repo | SRS-01 đến SRS-08, mục 6 |

Toàn bộ trạng thái của một dự án dựng lại được từ repo (NFR-20).

## 7. Yêu cầu phi chức năng

NFR-01 đến NFR-08 lấy từ mục 8 của BRD tổng quan, bổ sung chỉ tiêu đo. NFR-09 trở đi là bổ sung của SRS. Mọi con số ở trạng thái (đề xuất); con số gắn với một Open item thì ghi rõ.

| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha | Nguồn |
|---|---|---|---|---|---|
| NFR-01 | Dữ liệu của dự án chỉ được gửi tới mô hình Claude có trong danh sách mô hình đã cấu hình | 0 lần gọi tới mô hình ngoài danh sách trong nhật ký gọi mô hình; 100 % lần gọi có bản ghi | Rà nhật ký gọi mô hình trên dự án mẫu | 0 | BRQ-COR-12 |
| NFR-02 | Bộ đề đánh giá, ví dụ, tài liệu hướng dẫn và ảnh chụp chỉ dùng dữ liệu mẫu | 0 bản ghi dữ liệu thật trong repo tại mỗi bản phát hành | Rà soát repo trước mỗi bản phát hành | 0 | BRQ-COR-14 |
| NFR-03 | Nền tảng cài được trong hạ tầng của người dùng, không phụ thuộc dịch vụ do dự án SDLC Studio vận hành | 0 lần gọi mạng tới máy chủ của dự án SDLC Studio khi chạy dự án mẫu | Cài trên môi trường trống, chạy dự án mẫu, ghi lại kết nối mạng ra ngoài | 0 | BRQ-COR-15 |
| NFR-04 | Mọi cổng và lệnh kiểm tra truy vết chạy được trong CI | Mã thoát 0 khi đạt; khác 0 khi có ít nhất một vi phạm loại Chặn | Chạy trong CI trên dự án mẫu ở hai tình huống đạt và không đạt | 0, 1 | BRQ-COR-05 |
| NFR-05 | Tài liệu và giao diện có hai ngôn ngữ Việt, Anh; thuật ngữ theo bảng thuật ngữ của gói miền | 100 % tài liệu qua cổng có hai bản cùng tập mã và cùng số phiên bản; 100 % chuỗi giao diện có ở hai ngôn ngữ | CHK-COR-06; quét tệp chuỗi giao diện | 1 | BRQ-COR-16 |
| NFR-06 | Hồ sơ ký và kết quả cổng truy xuất được từ lịch sử repo | Truy xuất theo mã dự án, mã cổng, phiên bản tài liệu trả đúng 1 hồ sơ cho mỗi lần ký | Truy xuất thử trên dự án mẫu | 1 | BRQ-COR-06 |
| NFR-07 | Thành phần của bên thứ ba chỉ dùng khi giấy phép cho phép | 100 % thành phần có tên, phiên bản, giấy phép trong danh mục thành phần | Rà danh mục thành phần trong repo | 0 | BO-07 |
| NFR-08 | Mã nguồn, skill, template, bộ đề đánh giá phát hành theo giấy phép mã nguồn mở Apache-2.0 (chủ sản phẩm chốt ngày 29/11/2026, Open item 16 đã đóng) | Có tệp LICENSE ở gốc repo; 0 tài liệu nội bộ của tổ chức khác trong repo | Rà soát repo | 0 | BO-07 |

NFR do SRS bổ sung:

<!-- sdlc:table declares=NFR -->
| Mã | Yêu cầu | Chỉ tiêu đo | Cách kiểm chứng | Pha | Nguồn |
|---|---|---|---|---|---|
| NFR-09 | Thời gian phản hồi của màn hình xem | P95 tối đa 2 giây cho: danh sách dự án, tổng quan dự án, mở một tài liệu có tối đa 300 mục, trên máy tham chiếu là máy Windows của chủ sản phẩm (Open item 25 đã đóng) | Đo trên dự án mẫu, 100 lần mỗi thao tác | 0 | BRQ-COR-15 |
| NFR-10 | Thời gian chạy kiểm tra truy vết | Tối đa 30 giây với dự án có 5.000 mã và 20.000 liên kết, trên máy tham chiếu là máy Windows của chủ sản phẩm (Open item 25 đã đóng) | Đo trên bộ dữ liệu sinh sẵn | 0 | BRQ-COR-03 |
| NFR-11 | Tính tất định của máy kiểm | Hai lần chạy trên cùng một commit cho 0 khác biệt về danh sách vi phạm; web và dòng lệnh cho 0 khác biệt | So kết quả hai lần chạy và hai kênh chạy | 0 | BRQ-COR-31 |
| NFR-12 | Toàn vẹn khi ghi | Mỗi lần lưu là đúng 1 commit; sau khi dừng một tác tử, số tệp dở chưa commit trong thư mục tài liệu là 0 | Dừng tác tử ở 10 thời điểm khác nhau trên dự án mẫu | 0 | BRQ-COR-26 |
| NFR-13 | Bảo vệ thông tin bí mật | 0 khóa API hoặc thông tin đăng nhập trong repo, nhật ký, bản xuất; màn hình chỉ hiển thị 4 ký tự cuối | Quét bí mật trên repo và thư mục nhật ký | 0 | BRQ-COR-53 |
| NFR-14 | Giới hạn truy cập mạng của bản cài đặt | Ở Pha 0 đến Pha 4, với cấu hình mặc định: 0 kết nối từ máy khác được chấp nhận; máy chủ web chỉ nhận kết nối từ chính máy cài đặt | Thử kết nối từ máy khác trong cùng mạng: bị từ chối | 0 | BRQ-COR-15 |
| NFR-15 | Lưu vết | 100 % thao tác ký, trả lại, duyệt và từ chối CR, đổi cấu hình dự án, đổi kết nối Claude có bản ghi gồm người, thời điểm, giá trị cũ, giá trị mới | Đối chiếu bản ghi với 20 thao tác thử | 1 | BO-04 |
| NFR-16 | Khả năng cài đặt | Cài trên môi trường trống theo tài liệu trong tối đa 30 phút và tối đa 10 lệnh; chạy trên Windows 10 trở lên, macOS, Linux (chờ xác nhận, Open item 26) | Một người chưa cài lần nào làm theo tài liệu | 0 | BRQ-COR-15 |
| NFR-17 | Trình duyệt hỗ trợ | Hai phiên bản mới nhất của Chrome, Edge, Firefox (chờ xác nhận, Open item 26) | Chạy bộ kịch bản giao diện trên từng trình duyệt | 0 | BRQ-COR-15 |
| NFR-18 | Khả năng truy cập của giao diện SDLC Studio | 0 vi phạm mức nghiêm trọng theo WCAG 2.2 mức AA trên mọi SCR (chủ sản phẩm chốt ngày 29/11/2026) | Công cụ kiểm tra tự động trên từng SCR (API-07) | 2 | BRQ-COR-15 |
| NFR-19 | Lõi tách khỏi giao diện | 100 % CHK loại Chặn, lệnh kiểm tra truy vết và bộ đề đánh giá chạy được từ dòng lệnh khi máy chủ web tắt | Tắt máy chủ web, chạy từng lệnh | 0 | BRQ-COR-31 |
| NFR-20 | Dựng lại trạng thái từ repo | Sao chép repo sang một bản cài đặt trống rồi mở dự án: 100 % tài liệu, trạng thái cổng, hồ sơ ký, CR hiển thị giống bản cũ; chỉ phải nhập lại kết nối Claude | Thử trên dự án mẫu | 1 | BRQ-COR-02 |

## 8. Danh mục màn hình và tích hợp

### 8.1. Danh mục màn hình

Đặc tả từng màn hình nằm ở mục 7 của SRS chi tiết tương ứng. Mỗi giai đoạn dùng chung các màn hình của lõi: không gian làm việc của giai đoạn (SCR-06), xem và sửa tài liệu (SCR-07), cổng (SCR-10, SCR-11).

| Tài liệu | Dải mã | Số màn hình | Màn hình |
|---|---|---|---|
| SRS-00 | SCR-01 đến SCR-23 | 23 | Thiết lập lần đầu; danh sách dự án; tạo dự án; tổng quan dự án; cấu hình dự án; không gian giai đoạn; xem và sửa tài liệu; so sánh phiên bản; xuất bản; kết quả CHK; ký duyệt; lịch sử hồ sơ ký; ma trận truy vết; tra cứu theo mã; danh sách CR; chi tiết CR; báo cáo thời gian và chi phí; báo cáo cổng; người dùng và vai trò; kết nối Claude; gói miền; tiến độ tác tử; bộ đề đánh giá |
| SRS-01 | SCR-25 đến SCR-29 | 5 | Phiếu ý tưởng; hỏi đáp làm rõ; báo cáo thị trường và nguồn; bảng BO và BRQ; điểm mở và quyết định |
| SRS-02 | SCR-31 đến SCR-37 | 7 | Đánh giá BRD và hỏi đáp; phạm vi và danh sách chức năng; bảng FR, BR, NFR; màn hình và wireframe; bảng API và mã lỗi; sơ đồ; từ mơ hồ và ví dụ số |
| SRS-03 | SCR-39 đến SCR-46 | 8 | Ràng buộc kỹ thuật; so sánh phương án; ADR; sơ đồ kiến trúc và CMP; bảng gán FR, NFR vào CMP; mô hình dữ liệu; đặc tả API và đối chiếu; mô hình mối đe dọa |
| SRS-04 | SCR-47 đến SCR-52 | 6 | Bộ quy chuẩn giao diện; luồng màn hình; danh sách SCR và trạng thái thiết kế; prototype và nhận xét; thư viện ảnh chụp; kết quả khả năng truy cập |
| SRS-05 | SCR-53 đến SCR-56 | 4 | Kế hoạch triển khai chi tiết và bảng TSK; chi tiết TSK; truy vết FR tới mã nguồn; cấu hình công cụ kiểm tra |
| SRS-06 | SCR-57 đến SCR-64 | 8 | Kế hoạch kiểm thử; bảng test case; ma trận độ phủ; đợt chạy SIT; nhập kết quả thủ công; sổ lỗi và DEF; phiên UAT; biên bản nghiệm thu |
| SRS-07 | SCR-65 đến SCR-73 | 9 | Môi trường và hạ tầng; quy trình triển khai; hiệu năng theo NFR; văn bản cho phép pentest; phát hiện bảo mật; checklist go-live; rollback; gói bằng chứng; bản phát hành |
| SRS-08 | SCR-74 đến SCR-80 | 7 | Tài liệu vận hành; cảnh báo và mục xử lý; chạy thử runbook; hướng dẫn sử dụng; thư viện ảnh theo bản build; release notes; mục cần cập nhật |

Tổng cộng 77 màn hình. Bản 0.1 đặc tả bảng trường và kiểm tra dữ liệu cho các màn hình có nhập liệu; bản 0.5 bổ sung bảng trường cho 16 màn hình còn thiếu theo thiết kế giai đoạn 4 và đóng Open item 48; prototype ở `docs/UIUX/prototype` thay cho wireframe.

### 8.2. Danh mục tích hợp

Tất cả là giao diện mới. Chưa có giao diện nào sẵn có để dùng lại.

<!-- sdlc:table declares=API -->
| Mã | Tên | Bên gọi | Bên cung cấp | Đặc tả ở | FR | Pha |
|---|---|---|---|---|---|---|
| API-01 | Kết nối Claude | SDLC Studio | Claude | SRS-00 mục 8 | FR-AIC-01 | 0 |
| API-02 | Repo git của dự án | SDLC Studio | git cục bộ | SRS-00 mục 8 | FR-PRJ-02 | 0 |
| API-03 | Lệnh kiểm tra truy vết | CI, người dùng | SDLC Studio | SRS-00 mục 8 | FR-TRC-04 | 0 |
| API-04 | Lệnh chạy cổng | CI, người dùng | SDLC Studio | SRS-00 mục 8 | FR-GAT-15 | 1 |
| API-05 | Lệnh chạy bộ đề đánh giá | CI, người dùng | SDLC Studio | SRS-00 mục 8 | FR-EVL-02 | 0 |
| API-06 | Kiểm tra đường dẫn nguồn | SDLC Studio | Trang web công khai | SRS-01 mục 8 | FR-S1-06 | 1 |
| API-07 | Tự động hóa trình duyệt | SDLC Studio | Công cụ của dự án | SRS-04 mục 8 | FR-S6-07, FR-S8-08 | 2 |
| API-08 | Tác tử code | SDLC Studio | Tác tử code trên Claude | SRS-05 mục 8 | FR-S5-04, FR-S5-19 | 3 |
| API-09 | Công cụ kiểm tra của dự án | SDLC Studio | Công cụ của dự án | SRS-05 mục 8 | FR-S5-08, FR-S5-10 | 3 |
| API-10 | Hệ thống được kiểm thử | SDLC Studio | Môi trường SIT | SRS-06 mục 8 | FR-S6-07 | 3 |
| API-11 | Công cụ kiểm thử tải | SDLC Studio | Công cụ của dự án | SRS-07 mục 8 | FR-S7-04 | 4 |
| API-12 | Công cụ quét bảo mật chủ động | SDLC Studio | Công cụ của dự án | SRS-07 mục 8 | FR-S7-07 | 4 |
| API-13 | Nhập báo cáo pentest | Người dùng | SDLC Studio | SRS-07 mục 8 | FR-S7-20 | 4 |

## 9. Đánh giá tác động

Template SRS ngân hàng có các tiêu chí về Core T24, COB, kênh giao dịch. SDLC Studio là sản phẩm mới, không chạm hệ thống ngân hàng lõi, nên các tiêu chí đó ghi "Không ảnh hưởng". Toàn bảng ở trạng thái (đề xuất, chờ xác nhận).

| Nhóm | Tiêu chí | Mô tả tác động | BA | DEV | TEST | SA |
|---|---|---|---|---|---|---|
| Nghiệp vụ | Thay đổi luồng nghiệp vụ | Xây mới toàn bộ luồng 8 giai đoạn, 8 cổng | ☑ | ☑ | ☑ | ☑ |
| Nghiệp vụ | Tác động tới khách hàng | Không ảnh hưởng: chưa có người dùng ngoài chủ sản phẩm | ☑ | | | |
| Nghiệp vụ | Phạm vi sản phẩm | Sản phẩm mới, 16 chức năng, 77 màn hình, 13 tích hợp | ☑ | ☑ | ☑ | ☑ |
| Kiến trúc | Tác động kiến trúc | Xây mới; lõi tách giao diện (NFR-19); lưu trong repo git (NFR-20) | | ☑ | | ☑ |
| Core T24 | Module, Function, COB | Không ảnh hưởng: không tích hợp hệ thống lõi ngân hàng | | | | |
| Dữ liệu | Mô hình dữ liệu | Mới hoàn toàn, mục 6; định dạng tệp nguồn chờ TSD (Open item 21) | ☑ | ☑ | | ☑ |
| Dữ liệu | Dữ liệu lịch sử | Bộ BRD và bộ SRS hiện có của SDLC Studio cần đưa vào dự án mẫu (mục 10) | ☑ | ☑ | | |
| Dữ liệu | Báo cáo | Báo cáo thời gian, chi phí; báo cáo cổng; ma trận truy vết | ☑ | ☑ | ☑ | |
| Tích hợp | Loại kênh | Web tự cài và dòng lệnh | | ☑ | ☑ | ☑ |
| Tích hợp | Cách tích hợp | 13 giao diện ở mục 8.2 | | ☑ | ☑ | ☑ |
| Tích hợp | Khối lượng | Một người dùng; không có yêu cầu TPS. Khối lượng dữ liệu theo NFR-10 | | ☑ | ☑ | |
| Tích hợp | Thời gian chờ, gọi lại | Áp dụng cho API-01, API-06 (SRS-00, SRS-01) | | ☑ | ☑ | |
| Rủi ro | Bảo mật | Khóa API và thông tin đăng nhập (NFR-13); dữ liệu gửi tới mô hình (NFR-01); quét bảo mật chủ động (BR-S7-01 đến 03) | ☑ | ☑ | ☑ | ☑ |
| Rủi ro | Hiệu năng | NFR-09, NFR-10 | | ☑ | ☑ | ☑ |
| Vận hành | Tham số | Mục 11.2 | ☑ | ☑ | | |
| Vận hành | Quy trình và công cụ vận hành | Người dùng tự cài và tự vận hành; hướng dẫn cài đặt là sản phẩm của giai đoạn 8 | ☑ | | | ☑ |

## 10. Yêu cầu chuyển đổi

| Mã | Yêu cầu | Pha |
|---|---|---|
| TR-01 | Đưa bộ BRD hiện có (BRD tổng quan và BRD-00 đến BRD-08, đang ở dạng Markdown trong `docs/BRD`) vào dự án mẫu thành tài liệu giai đoạn 1 theo định dạng tệp nguồn đã chốt, giữ nguyên mọi mã BO, BRQ, BR, CHK | 1 |
| TR-02 | Đưa bộ SRS này (`docs/SRS`) vào dự án mẫu thành tài liệu giai đoạn 2, giữ nguyên mọi mã FR, BR, NFR, UC, SCR, API, ERR | 1 |
| TR-03 | Đưa bộ skill SRS sẵn có vào repo sau khi thay template ngân hàng nội bộ bằng template tự xây (FR-S2-14, GD-04) | 0 |
| TR-04 | Sau khi chuyển đổi, lệnh kiểm tra truy vết trên dự án mẫu báo 0 mã trùng và 0 tham chiếu tới mã không tồn tại | 1 |

Không có dữ liệu người dùng hay dữ liệu giao dịch cần chuyển đổi.

## 11. Danh sách kiểm tra sẵn sàng vận hành và quản trị

### 11.1. Quản trị hệ thống

Có. Quản trị người dùng, quyền hệ thống và vai trò ký ở SCR-19 (FR-PRJ-06, FR-PRJ-07). Ma trận quyền ở mục 4.1 của SRS-00. Quản trị gói miền ở SCR-21.

### 11.2. Tham số hệ thống qua giao diện

Có. Mọi tham số dưới đây sửa được trên web, không cần sửa tệp hay khởi động lại:

| Tham số | Mặc định (đề xuất) | Màn hình | Yêu cầu |
|---|---|---|---|
| Mức rủi ro của dự án | Một mức với đủ 8 cổng (Pha 0 đến 3) | SCR-05 | FR-PRJ-10 |
| Vai trò ký của từng cổng | Theo bảng ở mục 10 của từng SRS chi tiết | SCR-05 | FR-PRJ-10 |
| Cách kết nối Claude, mô hình cho từng loại tác tử | Không có mặc định, phải cấu hình | SCR-20 | FR-AIC-01, FR-AIC-04 |
| Bảng giá của kết nối API | Không có mặc định | SCR-20 | FR-AIC-08 |
| Số ngày tối đa của tuổi số liệu | 90 | SCR-05 | BR-S1-05 |
| Kích thước màn hình để chụp ảnh | 1440 × 900 và 390 × 844 điểm ảnh | SCR-05 | FR-S4-07 |
| Công cụ kiểm tra và ngưỡng mức phát hiện bảo mật | Thang mức của chính công cụ (Open item 37) | SCR-56 | FR-S5-10 |
| Ngôn ngữ giao diện | Tiếng Việt | Mọi màn hình | FR-PUB-09 |

### 11.3. Báo cáo và đối soát sau go-live

Có: báo cáo thời gian và chi phí theo giai đoạn (SCR-17), báo cáo cổng (SCR-18), ma trận truy vết (SCR-13), kết quả bộ đề đánh giá (SCR-23). Không có đối soát với hệ thống khác.

### 11.4. Không cập nhật dữ liệu thủ công

Mọi thay đổi trạng thái tài liệu, cổng, hồ sơ ký và CR đều qua chức năng của hệ thống và có lưu vết (NFR-15). Tệp nguồn trong repo sửa được bằng công cụ khác; hệ thống không ngăn mà phát hiện qua mã commit và làm mất hiệu lực chữ ký (BR-COR-04, FR-GAT-16).

## 12. Open item

Open item 15 và 16 giữ số của BRD tổng quan. Từ 21 trở đi là của bộ SRS. Cột "Từ" ghi điểm mở tương ứng trong bộ BRD nếu có. Giá trị ở cột "Đề xuất đang dùng trong SRS" là mặc định mà bộ SRS đã viết theo; nếu chủ sản phẩm chọn khác thì sửa các mục ở cột "Ảnh hưởng".

| Số | Nội dung | Từ | Đề xuất đang dùng trong SRS | Ảnh hưởng | Chốt trước |
|---|---|---|---|---|---|
| 15 | Mốc thời gian và ngân sách | BRD | Chưa có | Kế hoạch Pha 0, Pha 1 | Lập kế hoạch Pha 1 |
| 16 | Giấy phép mã nguồn mở cụ thể | BRD | Đã đóng ngày 29/11/2026: Apache-2.0; tệp LICENSE ở gốc repo (TSK-001) | NFR-08 | Công bố mã nguồn |
| 21 | Định dạng tệp nguồn của tài liệu | 00-1 | Markdown kèm phần đầu có cấu trúc; chốt ở TSD | FR-DOC-01, TR-01, TR-02 | TSD |
| 22 | Ba mức rủi ro ứng với cổng và vai trò ký nào | 00-2 | Hoãn tới Pha 4; trước đó một mức, đủ 8 cổng | FR-PRJ-10 | Pha 4 |
| 23 | Đăng nhập nhiều người dùng ở Pha 0 | 00-3 | Một người dùng cục bộ; dữ liệu vẫn có người dùng và vai trò | FR-PRJ-08, SCR-01, NFR-14 | Pha 0 |
| 24 | Điều khoản gói thuê bao Claude có cho chạy tác tử từ ứng dụng web tự cài không | GD-06 | Đã đóng ngày 29/11/2026: hỗ trợ cả hai cách kết nối; hệ thống chạy Claude Code nguyên bản, không tự làm đăng nhập và không lưu thông tin đăng nhập thuê bao (ADR-006 của TSD) | FR-AIC-01, FR-AIC-03, API-01 | Đã chốt |
| 25 | Ngưỡng hiệu năng và cấu hình máy tham chiếu | Mới | Đã đóng ngày 30/11/2026: 2 giây P95; 30 giây cho 5.000 mã; máy tham chiếu là máy Windows của chủ sản phẩm | NFR-09, NFR-10 | Pha 0 |
| 26 | Hệ điều hành và trình duyệt hỗ trợ | Mới | Windows 10 trở lên, macOS, Linux; Chrome, Edge, Firefox | NFR-16, NFR-17 | TSD |
| 27 | Có lưu nội dung nguồn vào repo không | 01-1 | Chỉ lưu đoạn trích tối đa 500 ký tự chứa số liệu | FR-S1-04 | Pha 1 |
| 28 | Business case có bắt buộc không | 01-2 | Không bắt buộc | FR-S1-13 | Pha 1 |
| 29 | Wireframe ở giai đoạn 2 dừng ở mức nào | 02-1 | Bố cục vùng và danh sách trường; giao diện hoàn chỉnh thuộc giai đoạn 4 | FR-S2-08 | Pha 1 |
| 30 | Template SRS tự xây giữ cấu trúc mục của template ngân hàng hay thiết kế lại | 02-2 | Giữ cấu trúc mục, viết lại nội dung mẫu | FR-S2-14 | Pha 0 |
| 31 | Giai đoạn 3 và 4 chạy song song hay tuần tự | 03-1 | Song song sau cổng 2 | BR-COR-01 | Pha 2 |
| 32 | Mô hình mối đe dọa là Nên có hay Bắt buộc | 03-2 | Nên có; Bắt buộc với mức rủi ro Cao | FR-S3-11 | Pha 2 |
| 33 | Bộ tiêu chí khả năng truy cập và mức "nghiêm trọng" | 04-1 | Đã chốt ngày 29/11/2026: WCAG 2.2 mức AA; "nghiêm trọng" là hai mức cao nhất của công cụ kiểm tra | NFR-18, FR-S4-08, CHK-S4-06 | Đã chốt |
| 34 | Kích thước màn hình mặc định | 04-2 | Đã chốt ngày 29/11/2026: 1440 × 900 và 390 × 844 điểm ảnh | FR-S4-07 | Đã chốt |
| 35 | Tích hợp công cụ thiết kế bên ngoài | 04-3 | Đã chốt ngày 29/11/2026: không làm ở Pha 2 | FR-S4-11 | Đã chốt |
| 36 | Công cụ tác tử code cụ thể trên Claude | 05-1 | Chốt ở TSD | API-08 | TSD |
| 37 | Công cụ quét bảo mật và ngưỡng "mức cao" | 05-2 | Công cụ mã nguồn mở; lấy thang mức của công cụ | FR-S5-10, API-09 | TSD |
| 38 | Hỗ trợ yêu cầu gộp nhánh trên GitHub hay chỉ git cục bộ | 05-3 | Git cục bộ ở Pha 3 | FR-S5-05, FR-S5-06 | Pha 3 |
| 39 | Định nghĩa bốn mức nghiêm trọng của DEF | 06-1 | Định nghĩa ở gói miền; mặc định ở SRS-06 mục 6 | FR-S6-10 | Pha 3 |
| 40 | Tích hợp công cụ quản lý lỗi bên ngoài | 06-2 | Không ở Pha 3; sổ lỗi trong repo | FR-S6-10 | Pha 3 |
| 41 | Cổng 6 là một cổng hay tách hai | 06-3 | Một cổng, hai chữ ký | SRS-06 mục 10 | Pha 3 |
| 42 | Nhà cung cấp hạ tầng và công cụ mô tả hạ tầng đầu tiên | 07-1 | Theo TSD của dự án mẫu | FR-S7-01 | TSD |
| 43 | Điều khiển công cụ quét hay chỉ tổng hợp kết quả | 07-2 | Điều khiển công cụ mã nguồn mở và nhập được báo cáo ngoài | API-12, API-13 | Pha 4 |
| 44 | Ai ký thay khi dự án không có hội đồng thay đổi | 07-3 | Cấu hình theo mức rủi ro; ở dự án mẫu là chủ sản phẩm | SRS-07 mục 10 | Pha 4 |
| 45 | Nguồn của danh sách cảnh báo | 08-1 | Người dùng khai báo trên web | FR-S8-03 | Pha 4 |
| 46 | Trợ giúp nhúng trong sản phẩm | 08-2 | Không ở Pha 4 | SRS-08 mục 1 | Pha 4 |
| 47 | Mục "câu hỏi thường gặp" sinh từ sổ lỗi và nhận xét UAT | 08-3 | Tùy chọn, chưa đặc tả | SRS-08 mục 1 | Pha 4 |
| 48 | Wireframe và bảng trường của các màn hình chỉ xem | Mới | Đã đóng ngày 29/11/2026: thêm bảng trường cho 16 màn hình (SCR-01, 05, 07, 08, 09, 19, 26, 27, 47, 53, 60, 69, 74, 77, 79, 80) theo thiết kế giai đoạn 4; prototype của giai đoạn 4 thay cho wireframe | Mục 7 của SRS-00, 01, 04, 05, 06, 07, 08 | Đã chốt |
| 49 | Chữ ký cho bộ BRD và bộ SRS trước khi lập TSD | Mới | Đã chốt ngày 28/11/2026: chủ sản phẩm ký chốt bộ BRD và bộ SRS, và đặt quy tắc phải xin chủ sản phẩm ký tài liệu của giai đoạn hiện tại trước khi lập tài liệu giai đoạn kế tiếp (đúng BR-COR-01) | TSD được phép lập | Đã chốt |
| 50 | Thứ tự giữa cổng 7, cổng 8 và thời điểm tạo REL (mâu thuẫn trong BRD, Phụ lục A dòng 3) | Mới | Đã chốt ngày 28/11/2026: giai đoạn 8 mở sau cổng 6; cổng 8 ký trước cổng 7; REL tạo ở trạng thái Dự kiến khi mở giai đoạn 7 | BR-COR-25, FR-S7-13, SRS-08 | Đã chốt |
| 51 | Phần thiết kế test của giai đoạn 6 mở trước cổng 5 (lệch với BR-COR-01, Phụ lục A dòng 2) | Mới | Đã chốt ngày 28/11/2026: mở khi cổng 2 Đã ký | BR-COR-25, SRS-06 | Đã chốt |
| 52 | Ghi thời gian và lượng sử dụng từ Pha 1 thay vì Pha 3 (Phụ lục A dòng 4) | Mới | Đã chốt ngày 28/11/2026: ghi từ Pha 1; quy chi phí và báo cáo vẫn ở Pha 3 (chủ sản phẩm xác nhận lại cùng ngày) | FR-AIC-07 | Đã chốt |
| 58 | Ngưỡng cảnh báo cỡ TSK (số bước thực hiện, số tệp dự kiến) và việc chỉ cảnh báo hay chặn duyệt kế hoạch. Số 53 đến 57 là Open item của TSD, ở mục 12.2 của TSD | 05-4 | Chỉ cảnh báo; ngưỡng hơn 10 bước hoặc hơn 15 tệp; đo lại ở dự án mẫu | BR-S5-27, SCR-53 | Pha 3 |

## 13. Truy vết BRQ mức cao tới FR

Bảng do script sinh từ cột "BRQ nguồn" của các bảng FR trong SRS-00 đến SRS-08. Mỗi BRQ mức cao được phủ qua các BRQ chi tiết của nó.

<!-- TRACE-HIGH:BEGIN -->
| BRQ mức cao | BRQ chi tiết | Số FR | FR đáp ứng |
|---|---|---|---|
| BRQ-COR-01 | BRQ-COR-28 | 2 | FR-DOC-05, FR-DOC-06 |
| BRQ-COR-02 | BRQ-COR-25, BRQ-COR-26, BRQ-COR-29, BRQ-COR-30 | 6 | FR-PRJ-03, FR-DOC-01 đến 03, FR-DOC-07, FR-DOC-08 |
| BRQ-COR-03 | BRQ-COR-31, BRQ-COR-32 | 5 | FR-TRC-01 đến 05 |
| BRQ-COR-04 | BRQ-COR-33, BRQ-COR-34 | 3 | FR-TRC-06 đến 08 |
| BRQ-COR-05 | BRQ-COR-27, BRQ-COR-35, BRQ-COR-36 | 11 | FR-DOC-04, FR-DOC-09, FR-GAT-01 đến 05, FR-GAT-13, FR-GAT-15 đến 17 |
| BRQ-COR-06 | BRQ-COR-22, BRQ-COR-38 đến 41 | 11 | FR-PRJ-06 đến 08, FR-GAT-08 đến 14, FR-GAT-16 |
| BRQ-COR-07 | BRQ-COR-37 | 2 | FR-GAT-06, FR-GAT-07 |
| BRQ-COR-08 | BRQ-COR-43, BRQ-COR-44 | 5 | FR-PUB-01 đến 05 |
| BRQ-COR-09 | BRQ-COR-49 đến 51 | 9 | FR-CHG-01 đến 09 |
| BRQ-COR-10 | BRQ-COR-42 | 1 | FR-PRJ-10 |
| BRQ-COR-11 | BRQ-COR-47 | 1 | FR-PUB-08 |
| BRQ-COR-12 | BRQ-COR-52 đến 54 | 6 | FR-AIC-01 đến 04, FR-AIC-10, FR-AIC-11 |
| BRQ-COR-13 | BRQ-COR-56, BRQ-COR-57 | 3 | FR-AIC-07 đến 09 |
| BRQ-COR-14 | BRQ-COR-58, BRQ-COR-59 | 4 | FR-EVL-01 đến 04 |
| BRQ-COR-15 | BRQ-COR-21, BRQ-COR-23, BRQ-COR-24, BRQ-COR-55 | 7 | FR-PRJ-01, FR-PRJ-02, FR-PRJ-04, FR-PRJ-05, FR-PRJ-09, FR-AIC-05, FR-AIC-06 |
| BRQ-COR-16 | BRQ-COR-45, BRQ-COR-46, BRQ-COR-48 | 4 | FR-PUB-06, FR-PUB-07, FR-PUB-09, FR-PUB-10 |
| BRQ-S1-01 | BRQ-S1-13 đến 15, BRQ-S1-17, BRQ-S1-23 | 7 | FR-S1-03 đến 05, FR-S1-07, FR-S1-13, FR-S1-15, FR-S1-16 |
| BRQ-S1-02 | BRQ-S1-11, BRQ-S1-12, BRQ-S1-18 đến 20, BRQ-S1-24 | 6 | FR-S1-01, FR-S1-02, FR-S1-08 đến 10, FR-S1-14 |
| BRQ-S1-03 | BRQ-S1-16, BRQ-S1-21, BRQ-S1-22 | 3 | FR-S1-06, FR-S1-11, FR-S1-12 |
| BRQ-S2-01 | BRQ-S2-11 đến 15, BRQ-S2-17 đến 22, BRQ-S2-24 | 14 | FR-S2-01 đến 05, FR-S2-07 đến 12, FR-S2-14 đến 16 |
| BRQ-S2-02 | BRQ-S2-16, BRQ-S2-23 | 2 | FR-S2-06, FR-S2-13 |
| BRQ-S3-01 | BRQ-S3-11 đến 15, BRQ-S3-17, BRQ-S3-18, BRQ-S3-20, BRQ-S3-22, BRQ-S3-23 | 11 | FR-S3-01 đến 05, FR-S3-07, FR-S3-08, FR-S3-10, FR-S3-12 đến 14 |
| BRQ-S3-02 | BRQ-S3-21 | 1 | FR-S3-11 |
| BRQ-S3-03 | BRQ-S3-16, BRQ-S3-19 | 2 | FR-S3-06, FR-S3-09 |
| BRQ-S4-01 | BRQ-S4-11 đến 13, BRQ-S4-15, BRQ-S4-19 đến 21 | 9 | FR-S4-01 đến 03, FR-S4-05, FR-S4-09 đến 13 |
| BRQ-S4-02 | BRQ-S4-14, BRQ-S4-16 đến 18 | 4 | FR-S4-04, FR-S4-06 đến 08 |
| BRQ-S5-01 | BRQ-S5-11 đến 14, BRQ-S5-21, BRQ-S5-23 đến 29 | 14 | FR-S5-01 đến 04, FR-S5-11, FR-S5-13, FR-S5-14, FR-S5-17 đến 23 |
| BRQ-S5-02 | BRQ-S5-15 đến 17, BRQ-S5-22 | 6 | FR-S5-05 đến 07, FR-S5-12, FR-S5-15, FR-S5-16 |
| BRQ-S5-03 | BRQ-S5-18 đến 20 | 3 | FR-S5-08 đến 10 |
| BRQ-S6-01 | BRQ-S6-11 đến 15 | 7 | FR-S6-01 đến 05, FR-S6-18, FR-S6-19 |
| BRQ-S6-02 | BRQ-S6-17 đến 19, BRQ-S6-22, BRQ-S6-27 | 6 | FR-S6-07 đến 09, FR-S6-12, FR-S6-17, FR-S6-21 |
| BRQ-S6-03 | BRQ-S6-20, BRQ-S6-21, BRQ-S6-23 đến 25 | 6 | FR-S6-10, FR-S6-11, FR-S6-13 đến 15, FR-S6-20 |
| BRQ-S6-04 | BRQ-S6-16, BRQ-S6-26 | 2 | FR-S6-06, FR-S6-16 |
| BRQ-S7-01 | BRQ-S7-11 đến 13, BRQ-S7-24 | 5 | FR-S7-01 đến 03, FR-S7-14, FR-S7-19 |
| BRQ-S7-02 | BRQ-S7-14, BRQ-S7-15 | 3 | FR-S7-04, FR-S7-05, FR-S7-18 |
| BRQ-S7-03 | BRQ-S7-16 đến 19 | 8 | FR-S7-06 đến 09, FR-S7-15 đến 17, FR-S7-20 |
| BRQ-S7-04 | BRQ-S7-20 đến 23 | 4 | FR-S7-10 đến 13 |
| BRQ-S7-05 | (không có, FR dẫn thẳng) | 1 | FR-S7-21 |
| BRQ-S8-01 | BRQ-S8-11 đến 13, BRQ-S8-20 | 6 | FR-S8-01 đến 03, FR-S8-10, FR-S8-14, FR-S8-17 |
| BRQ-S8-02 | BRQ-S8-15 đến 19, BRQ-S8-22 | 9 | FR-S8-05 đến 09, FR-S8-12, FR-S8-13, FR-S8-16, FR-S8-17 |
| BRQ-S8-03 | BRQ-S8-14, BRQ-S8-21 | 3 | FR-S8-04, FR-S8-11, FR-S8-15 |

41 yêu cầu mức cao, 153 yêu cầu chi tiết, 219 FR. Mọi yêu cầu mức cao và mọi yêu cầu chi tiết đều có ít nhất một FR.
<!-- TRACE-HIGH:END -->

NFR-01 đến NFR-08 của BRD tổng quan giữ nguyên mã ở mục 7.

## 14. Phê duyệt

| Vai trò | Họ tên | Ngày | Kết quả |
|---|---|---|---|
| Chủ sản phẩm | Huy | 28/11/2026 | Ký chốt cả bộ SRS (SRS tổng quan, SRS-00 đến SRS-08). Các Open item còn mở ở mục 12 dùng giá trị đề xuất cho tới khi chốt riêng |

## Phụ lục A. Đánh giá bộ BRD đầu vào

Kết luận: bộ BRD đủ để viết SRS. Không có điểm nào chặn. Bốn điểm lệch ở dòng 1 đến 4 đã được chủ sản phẩm chốt ngày 28/11/2026; cần sửa lại BRD cho khớp ở lần cập nhật BRD kế tiếp. Chỗ thiếu truy vết ở dòng 6 được xử lý bằng FR-S7-21; chủ sản phẩm đã chốt hướng này ngày 28/11/2026.

| STT | Tiêu chí | Kết quả | Bằng chứng | Cách SRS xử lý |
|---|---|---|---|---|
| 1 | Trạng thái đầu vào | Thiếu | BRD tổng quan bản 0.4 và BRD-00 đến 08 bản 0.2 đều là bản nháp, mục 14 chưa duyệt. Quy trình của chính sản phẩm yêu cầu BRD Đã ký trước khi viết SRS | Viết SRS ở dạng bản nháp; Open item 49. Chủ sản phẩm đã ký chốt bộ BRD ngày 28/11/2026 và chốt quy tắc xin ký trước khi lập tài liệu giai đoạn kế tiếp |
| 2 | Thứ tự giai đoạn 6 | Mâu thuẫn | BRD-06 mục 1: sinh test case chạy ngay sau khi SRS được ký. BR-COR-01: giai đoạn chỉ mở khi cổng của mọi giai đoạn đứng ngay trước Đã ký, tức cổng 5 | Tách giai đoạn 6 thành hai phần, thêm BR-COR-25; Open item 51. Chủ sản phẩm đã chốt hướng này ngày 28/11/2026 |
| 3 | Thứ tự cổng 7, cổng 8 và REL | Mâu thuẫn | Sơ đồ 6.1 của BRD tổng quan: cổng 7 rồi mới tới giai đoạn 8. BRD-08 mục 1: tài liệu giai đoạn 8 phải Đã ký trước khi go-live, checklist go-live lấy trạng thái từ cổng 8. BRD-07 bước 9: REL tạo sau khi cổng 7 Đã ký. CHK-S8-04 và CHK-S8-06 lại cần REL | Giai đoạn 8 song song giai đoạn 7; cổng 8 trước cổng 7; REL có trạng thái Dự kiến; Open item 50. Chủ sản phẩm đã chốt hướng này ngày 28/11/2026 |
| 4 | Pha của việc ghi thời gian, chi phí | Mâu thuẫn | BRQ-COR-13 và BRQ-COR-56 ở Pha 3. Mục 5.3 của BRD tổng quan: Pha 1 đo số liệu nền cho BO-06 (thời gian, chi phí) | Ghi dữ liệu từ Pha 1, báo cáo ở Pha 3; Open item 52. Chủ sản phẩm đã chốt hướng này ngày 28/11/2026 |
| 5 | Phiên bản tham chiếu | Lệch nhỏ | BRD-01 mục 10 ghi BRD tổng quan bản 0.3 là đáp án tham chiếu; bản hiện hành là 0.4 | Không ảnh hưởng SRS; nên sửa BRD-01 |
| 6 | Truy vết yêu cầu mức cao | Thiếu | BRQ-S7-05 (điều kiện chặn của cổng 7) không có yêu cầu chi tiết nào ở BRD-07 ghi nó ở cột "Cha"; nội dung nằm ở CHK-S7-02, 04, 05, 07 | FR-S7-21 dẫn thẳng về BRQ-S7-05; nên thêm một BRQ chi tiết vào BRD-07 |
| 7 | Mục tiêu đo được | Đạt | BO-01 đến BO-08 có chỉ số; ngưỡng chưa có thì ghi cách đặt | Giữ nguyên |
| 8 | Phạm vi trong và ngoài | Đạt | Mục 5 của BRD tổng quan; mục 1 của từng BRD chi tiết | Mục 2 |
| 9 | Yêu cầu có mã, ưu tiên, pha | Đạt | 41 BRQ mức cao, 153 BRQ chi tiết, mỗi BRQ có cha, ưu tiên, pha | Mỗi FR ghi BRQ nguồn |
| 10 | Quy tắc nghiệp vụ | Đạt | 61 BR theo dạng KHI, THÌ, NGOẠI LỆ | Giữ mã, bổ sung công thức và ví dụ số (BR-COR-21 đến 24) |
| 11 | Phi chức năng | Thiếu con số | Mục 8 của BRD tổng quan ghi con số sẽ chốt ở SRS | Mục 7; Open item 25, 26, 33 |
| 12 | Dữ liệu | Thiếu | BRD nêu khái niệm, chưa nêu thuộc tính | Mục 6 và mục 6 của từng SRS chi tiết |
| 13 | Tiêu chí chấp nhận | Đạt | Mục 9 của từng BRD chi tiết, dạng lỗi cài sẵn và số vi phạm mong đợi | Chuyển thành tiêu chí chấp nhận có mã FR, CHK |
