---
sdlc: 1
id: TSD-SDLC-STUDIO
type: TSD
stage: 3
title: TSD dự án SDLC Studio
language: vi
version: "0.8"
---
# TSD dự án SDLC Studio

Tài liệu đặc tả kỹ thuật (Technical Specification Document)

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | TSD-SDLC-STUDIO |
| Phiên bản | 0.8 |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026. Bản 0.2 theo yêu cầu thay đổi số 3 (kế hoạch triển khai chi tiết ở giai đoạn 5), chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026. Bản 0.3 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.4 ghi nhận chủ sản phẩm chốt ngày 29/11/2026 Open item 33. Bản 0.5 theo yêu cầu thay đổi số 5 (giấy phép, tên gói mã nguồn), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.6 theo yêu cầu thay đổi số 7 (lệnh git chạy bằng `child_process.execFile`), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.7 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Chủ sản phẩm | Huy |
| Người soạn | Claude, theo yêu cầu của chủ sản phẩm |
| Tài liệu đầu vào | [SRS tổng quan](../SRS/SRS-SDLC-Studio-tong-quan.vi.md) bản 0.2; [SRS-00](../SRS/SRS-00-loi-va-nen-tang-web.vi.md) đến [SRS-08](../SRS/SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md), đã ký 28/11/2026 |
| Tài liệu con | [Sổ ADR](TSD-ADR.vi.md); [Bảng gán yêu cầu vào thành phần](TSD-gan-yeu-cau.vi.md) |
| Tài liệu kế tiếp | Bộ DDD ở [docs/DDD](../DDD/README.md), lập cùng đợt; thiết kế UI/UX (giai đoạn 4, chưa lập) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 6 (CMP-25), 8.1, 11, 12.2, 14; sổ ADR (ADR-023); bảng gán yêu cầu | Yêu cầu thay đổi số 3: CMP-25 nhận thêm kế hoạch triển khai chi tiết, bảng phủ thiết kế, bản sửa đổi kế hoạch; thêm ADR-023; gán FR-S5-18 đến FR-S5-23 vào CMP-25; số FR từ 213 lên 219; ghi Open item 58. Kiến trúc và 28 thành phần không đổi | SRS-05 bản 0.2 | 0.2 |
| 0.2 | 29/11/2026 | Mục 8 (Mantine), mục 11, mục 12.2 (Open item 54) | Đóng Open item 54: chủ sản phẩm xác nhận Mantine; ghi nhận yêu cầu thay đổi số 4 trên SRS và DDD | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Mục 12.1 | Open item 33 đã được chủ sản phẩm chốt | Chủ sản phẩm chốt Open item 33, 34, 35 ngày 29/11/2026 | 0.4 |
| 0.4 | 29/11/2026 | Mục 2 (dòng 4), mục 6 (CMP-01, CMP-09) | Yêu cầu thay đổi số 5: chốt giấy phép Apache-2.0 (đóng Open item 16); đổi tên gói mã nguồn của CMP-01 thành `packages/core/docstore` và của CMP-09 thành `packages/core/i18n` cho khớp mục 4.1 của DDD tổng quan | Chủ sản phẩm đồng ý các đề xuất ở mục 12 của kế hoạch triển khai khi ký ngày 29/11/2026 | 0.5 |
| 0.5 | 29/11/2026 | Mục 7.1, bảng thư viện (dòng execa) | Ghi rõ lệnh git chạy bằng `child_process.execFile` như mục 5.2 của DDD-00 đã quy định; execa dùng cho Claude Code và công cụ | Yêu cầu thay đổi số 7, chủ sản phẩm duyệt ngày 29/11/2026 | 0.6 |
| 0.6 | 29/11/2026 | Mục 6 (bảng thành phần); mục 11 | Thêm cột "FR được gán" chép từ mục 4 của bảng gán yêu cầu; viết "yêu cầu thay đổi số 4" thay cho mã CR | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.7 |
| 0.7 | 29/11/2026 | Mục 7.1; mục 9.2; Open item 55 | Thêm react-markdown; bước cài dùng gói `sdlc-studio`; đề xuất đóng Open item 55 | Yêu cầu thay đổi số 12: kết quả làm TSK-022 đến TSK-033 (Pha 0) | 0.8 |

## Cách đọc tài liệu

TSD nêu kiến trúc, công nghệ và lý do chọn. DDD nêu thiết kế đủ chi tiết để lập trình. Cấu trúc TSD theo SRS-03: ràng buộc kỹ thuật, phương án và bảng so sánh theo NFR, ADR, sơ đồ kiến trúc 3 mức, danh sách CMP, bảng công nghệ, bảng gán FR và NFR vào CMP, mô hình mối đe dọa.

Trạng thái thông tin theo quy ước của bộ BRD và bộ SRS:

- Không ghi chú: lấy từ quyết định của chủ sản phẩm hoặc từ bộ SRS đã ký.
- "(đề xuất)": do người soạn đề xuất, chủ sản phẩm chưa xác nhận. Toàn bộ lựa chọn kỹ thuật trong bản 0.1 ở trạng thái này cho tới khi chủ sản phẩm ký.
- "(chờ xác nhận, Open item n)": phụ thuộc một điểm mở ở mục 12.

TSD thiết kế kiến trúc cho cả Pha 0 đến Pha 4 và gán toàn bộ 219 FR, 20 NFR vào thành phần, để kiến trúc không phải đổi khi sang pha sau. Mức chi tiết của DDD theo pha nêu ở [README của bộ DDD](../DDD/README.md).

---

## 1. Mô tả chung

### 1.1. Mục đích

Chốt cách xây SDLC Studio: kiểu kiến trúc, các thành phần và trách nhiệm, công nghệ kèm phiên bản và giấy phép, cách từng yêu cầu phi chức năng được đáp ứng, và các mối đe dọa cùng biện pháp. Tài liệu trả lời 7 điểm mở mà bộ SRS giao cho TSD: Open item 21, 24, 26, 36, 37, 42, 43.

### 1.2. Phạm vi

Trong phạm vi: kiến trúc của nền tảng web tự cài, giao diện dòng lệnh, lõi dùng chung, 8 gói giai đoạn, gói miền, bộ đề đánh giá; kiến trúc triển khai trên máy người dùng; công cụ ngoài mà hệ thống gọi.

Ngoài phạm vi: thiết kế giao diện (giai đoạn 4); mã nguồn (giai đoạn 5); nội dung skill và template của từng giai đoạn (soạn ở Pha tương ứng); hạ tầng của các dự án khác dùng SDLC Studio.

### 1.3. Kết luận chính

| Câu hỏi | Kết luận (đề xuất) | ADR |
|---|---|---|
| Kiểu kiến trúc | Một khối mô-đun chạy trên máy người dùng; lõi là thư viện; web và dòng lệnh là hai lớp vỏ | ADR-001 |
| Ngôn ngữ | TypeScript trên Node.js, một repo nhiều gói | ADR-002 |
| Định dạng tệp nguồn (Open item 21) | Markdown kèm phần đầu YAML và chỉ thị khai báo mã; hồ sơ hệ thống là YAML trong `.sdlc` | ADR-003 |
| Nơi lưu | Repo git là nguồn duy nhất; trạng thái tính từ bản ghi sự kiện; không dùng cơ sở dữ liệu | ADR-004 |
| Kết nối Claude theo thuê bao (Open item 24) | Dùng được, với điều kiện chạy Claude Code nguyên bản do người dùng tự đăng nhập; SDLC Studio không tự làm đăng nhập và không giữ thông tin đăng nhập thuê bao | ADR-006 |
| Tác tử code (Open item 36) | Claude Code trên nhánh riêng của từng TSK | ADR-007 |
| Hệ điều hành, trình duyệt (Open item 26) | Windows 10 trở lên, macOS, Linux; Chrome, Edge, Firefox | ADR-018 |
| Công cụ quét bảo mật (Open item 37) | Semgrep, Gitleaks, OSV-Scanner làm mặc định; ngưỡng "cao" là mức error của SARIF | ADR-016 |
| Hạ tầng của dự án mẫu (Open item 42, 43) | Gói cài và GitHub Actions, không có nhà cung cấp hạ tầng; k6 và OWASP ZAP; nhập báo cáo ngoài dạng SARIF | ADR-017 |

## 2. Ràng buộc kỹ thuật

Theo FR-S3-01, mỗi ràng buộc thuộc một trong ba loại. Nguồn là quyết định của chủ sản phẩm ở mục 13.1 của BRD tổng quan và các NFR.

| STT | Loại | Tên công nghệ hoặc hạ tầng | Phiên bản | Ghi chú |
|---|---|---|---|---|
| 1 | Bắt buộc dùng | Mô hình AI Claude | Các mô hình trong danh sách do người dùng cấu hình | Quyết định 9; NFR-01 |
| 2 | Bắt buộc dùng | Git cục bộ | 2.40 trở lên | Quyết định 17; GD-07; API-02 |
| 3 | Bắt buộc dùng | Giao diện web chạy trên trình duyệt | Chrome, Edge, Firefox, hai phiên bản mới nhất | Quyết định 2; NFR-17 |
| 4 | Bắt buộc dùng | Giấy phép mã nguồn mở cho toàn bộ sản phẩm | Apache-2.0 (chủ sản phẩm chốt ngày 29/11/2026, Open item 16 đã đóng) | Quyết định 5; NFR-08 |
| 5 | Không được dùng | Mô hình AI của nhà cung cấp khác Anthropic | | Quyết định 9 |
| 6 | Không được dùng | Dịch vụ do dự án SDLC Studio vận hành mà bản cài đặt phải gọi tới | | NFR-03; không vận hành SaaS |
| 7 | Không được dùng | Thư viện liên kết có giấy phép ngoài danh sách ở ADR-022 | | NFR-07 |
| 8 | Không được dùng | Đăng nhập Claude.ai do SDLC Studio tự thực hiện, hoặc lưu thông tin đăng nhập, mã phiên của gói thuê bao | | Điều khoản của Anthropic, xem ADR-006 |
| 9 | Không được dùng | Dữ liệu thật trong bộ đề, ví dụ, tài liệu và ảnh chụp | | NFR-02 |
| 10 | Sẵn có | Máy cá nhân của chủ sản phẩm chạy Windows | Windows 10 trở lên | Quyết định 17; máy tham chiếu của NFR-09, NFR-10 (Open item 25) |
| 11 | Sẵn có | Repo GitHub `huy8462/SDLC-Studio` chứa bộ BRD và bộ SRS dạng Markdown | | TR-01, TR-02 |
| 12 | Sẵn có | Bộ skill SRS của chủ sản phẩm | | TR-03; FR-S2-14 |
| 13 | Sẵn có | Gói thuê bao Claude hoặc khóa API của chủ sản phẩm | | Quyết định 9 |

Không có tên nào thuộc cùng lúc "bắt buộc dùng" và "không được dùng".

## 3. Kiến trúc hiện trạng

Repo của dự án hiện chỉ có tài liệu ở `docs/BRD` và `docs/SRS`, chưa có mã nguồn. Không có hệ thống đang chạy nên không có kiến trúc hiện trạng để ghi (FR-S3-12). Thư mục `tools/brd-artifact` trong thư mục dùng chung của dự án là tập lệnh dựng trang đọc BRD, không thuộc sản phẩm.

## 4. Phương án kiến trúc và bảng so sánh

### 4.1. Ba phương án

| Phương án | Mô tả | Ưu điểm | Nhược điểm |
|---|---|---|---|
| A. Một khối mô-đun TypeScript, lưu trong git | Lõi là thư viện TypeScript; máy chủ web Fastify và dòng lệnh gọi cùng lõi; giao diện React; dữ liệu là tệp Markdown và YAML trong repo git; tác tử chạy qua Claude Code | Một ngôn ngữ, một tiến trình, một lệnh cài; web và dòng lệnh dùng chung mã; không có cơ sở dữ liệu phải sao lưu | Thư viện sinh DOCX trên Node.js ít tính năng hơn Python; truy vấn chạy trên chỉ mục trong bộ nhớ nên có giới hạn quy mô |
| B. Lõi Python và giao diện React, lưu trong git | Lõi và máy chủ bằng Python (FastAPI); giao diện React; dữ liệu như phương án A | Thư viện DOCX, XLSX của Python trưởng thành; dùng lại trực tiếp tập lệnh Python của bộ skill SRS | Hai ngôn ngữ, hai bộ công cụ, hai môi trường chạy phải cài; kiểu dữ liệu giữa máy chủ và giao diện phải sinh qua bước trung gian; Playwright và Claude Code vẫn cần Node.js |
| C. Nhiều dịch vụ kèm cơ sở dữ liệu, đóng gói bằng container | Dịch vụ giao diện, dịch vụ nghiệp vụ, hàng đợi tác tử, PostgreSQL; repo git chỉ là nơi xuất bản | Sẵn sàng cho nhiều người dùng và mở rộng theo chiều ngang | Người dùng phải cài và chạy container; trạng thái nằm trong cơ sở dữ liệu nên không dựng lại được từ repo; lõi khó chạy khi máy chủ tắt; vượt nhu cầu của một người dùng |

### 4.2. Mức đáp ứng từng NFR

Theo BR-S3-23, mỗi ô nhận một trong ba giá trị: Đáp ứng, Đáp ứng một phần, Không đáp ứng, kèm lý do.

| NFR | Phương án A | Phương án B | Phương án C |
|---|---|---|---|
| NFR-01 | Đáp ứng: mọi lần gọi mô hình đi qua một bộ nối, có danh sách mô hình cho phép và nhật ký | Đáp ứng: như A | Đáp ứng: như A, đặt ở dịch vụ tác tử |
| NFR-02 | Đáp ứng: bước CI quét dữ liệu không phải dữ liệu mẫu | Đáp ứng: như A | Đáp ứng: như A |
| NFR-03 | Đáp ứng: không có thành phần nào gọi về máy chủ của dự án | Đáp ứng: như A | Đáp ứng một phần: tự cài được nhưng cần kéo ảnh container từ kho của dự án |
| NFR-04 | Đáp ứng: dòng lệnh gọi lõi trực tiếp, trả mã thoát | Đáp ứng: như A | Đáp ứng một phần: CI phải dựng cơ sở dữ liệu và nạp dữ liệu trước khi chạy cổng |
| NFR-05 | Đáp ứng: hai tệp theo ngôn ngữ, tệp chuỗi giao diện | Đáp ứng: như A | Đáp ứng: như A |
| NFR-06 | Đáp ứng: hồ sơ ký là tệp trong repo | Đáp ứng: như A | Đáp ứng một phần: hồ sơ ký nằm trong cơ sở dữ liệu, phải xuất ra repo |
| NFR-07 | Đáp ứng: danh mục thành phần sinh từ một tệp khóa phụ thuộc | Đáp ứng một phần: hai tệp khóa của hai hệ sinh thái phải gộp | Đáp ứng một phần: thêm giấy phép của ảnh container và cơ sở dữ liệu |
| NFR-08 | Đáp ứng: một tệp LICENSE | Đáp ứng: như A | Đáp ứng: như A |
| NFR-09 | Đáp ứng: đọc từ chỉ mục trong bộ nhớ, không qua mạng | Đáp ứng: như A | Đáp ứng: truy vấn cơ sở dữ liệu có chỉ mục |
| NFR-10 | Đáp ứng: phân tích theo dòng, lưu đệm theo mã băm tệp | Đáp ứng một phần: phân tích Markdown bằng Python chậm hơn, cần đo | Đáp ứng: chỉ mục trong cơ sở dữ liệu |
| NFR-11 | Đáp ứng: web và dòng lệnh gọi cùng hàm trên cùng commit | Đáp ứng: như A | Đáp ứng một phần: kết quả phụ thuộc trạng thái cơ sở dữ liệu tại lúc chạy |
| NFR-12 | Đáp ứng: tác tử ghi trong cây làm việc riêng, lõi commit từng đơn vị | Đáp ứng: như A | Đáp ứng một phần: phải đồng bộ giao dịch cơ sở dữ liệu với commit |
| NFR-13 | Đáp ứng: kho bí mật của hệ điều hành | Đáp ứng: như A | Đáp ứng một phần: bí mật truyền qua biến môi trường của container |
| NFR-14 | Đáp ứng: mặc định nghe ở 127.0.0.1 | Đáp ứng: như A | Đáp ứng một phần: cổng của nhiều container phải cấu hình riêng |
| NFR-15 | Đáp ứng: lưu vết chỉ ghi thêm, cùng commit với thay đổi | Đáp ứng: như A | Đáp ứng: bảng lưu vết trong cơ sở dữ liệu |
| NFR-16 | Đáp ứng: cài Node.js, git, Claude Code và một gói npm | Đáp ứng một phần: phải cài thêm Python và môi trường ảo, tăng số lệnh | Không đáp ứng: cài phần mềm container trên Windows và kéo ảnh vượt 30 phút trên máy chưa có sẵn |
| NFR-17 | Đáp ứng: giao diện React, kiểm trên ba trình duyệt | Đáp ứng: như A | Đáp ứng: như A |
| NFR-18 | Đáp ứng: thư viện thành phần đạt chuẩn truy cập, kiểm bằng axe-core | Đáp ứng: như A | Đáp ứng: như A |
| NFR-19 | Đáp ứng: lõi là thư viện, dòng lệnh không cần máy chủ | Đáp ứng: như A | Không đáp ứng: CHK cần cơ sở dữ liệu và dịch vụ nghiệp vụ đang chạy |
| NFR-20 | Đáp ứng: mọi trạng thái tính từ repo | Đáp ứng: như A | Không đáp ứng: trạng thái nằm trong cơ sở dữ liệu |

### 4.3. Phương án được đề xuất

Phương án A. Lý do: là phương án duy nhất đáp ứng cả 20 NFR; phương án C không đáp ứng NFR-16, NFR-19, NFR-20; phương án B đáp ứng một phần NFR-07, NFR-10, NFR-16 và buộc một người bảo trì hai ngôn ngữ. Nhược điểm của A về thư viện DOCX được xử lý ở ADR-012. Các quyết định chi tiết ghi ở ADR-001 đến ADR-022.

## 5. Sơ đồ kiến trúc

### 5.1. Mức 1: ngữ cảnh hệ thống

<!-- sdlc:diagram type=context ref=SDLC-Studio -->
```mermaid
flowchart LR
    U((Người dùng: quản trị, người soạn, người ký, người xem))
    CI((CI của dự án))
    S[SDLC Studio trên máy cài đặt]
    R[(Repo git của dự án)]
    CC[Claude Code]
    CL[(Dịch vụ Claude)]
    W[(Trang web công khai)]
    T[Công cụ của dự án: build, test, quét, kiểm thử tải]
    E[(Môi trường SIT của hệ thống được kiểm thử)]
    P[/Tệp báo cáo pentest/]
    U -- trình duyệt, HTTP trên máy cài đặt --> S
    CI -- lệnh sdlc: API-03, 04, 05 --> S
    S -- đọc, ghi, commit: API-02 --> R
    S -- chạy phiên tác tử: API-01, API-08 --> CC
    CC -- HTTPS --> CL
    S -- kiểm tra đường dẫn: API-06 --> W
    S -- chạy lệnh, đọc kết quả: API-09, 11, 12 --> T
    S -- trình duyệt do máy điều khiển, gọi API: API-07, API-10 --> E
    P -- nhập tệp: API-13 --> S
```

### 5.2. Mức 2: khối triển khai

<!-- sdlc:diagram type=container ref=SDLC-Studio -->
```mermaid
flowchart TB
    subgraph May[Máy cài đặt của người dùng]
        B[K1 Trình duyệt: giao diện web CMP-16]
        subgraph Node[K2 Tiến trình máy chủ SDLC Studio, Node.js]
            SV[Máy chủ web CMP-15]
            CO[Thư viện lõi CMP-01 đến CMP-14, CMP-18 đến CMP-20]
            ST[Gói giai đoạn CMP-21 đến CMP-28]
        end
        CLI[K3 Lệnh sdlc CMP-17, cùng thư viện lõi]
        REPO[(K4 Repo git của dự án: docs, .sdlc)]
        DATA[(K5 Thư mục dữ liệu của bản cài đặt: cấu hình, bộ đệm, nhật ký, cây làm việc phụ)]
        KEY[(Kho bí mật của hệ điều hành)]
        CC[K6 Claude Code, tiến trình con]
        PW[K7 Trình duyệt của Playwright và công cụ của dự án, tiến trình con]
    end
    CL[(Dịch vụ Claude)]
    B -- HTTP và SSE, 127.0.0.1 --> SV
    SV --> CO
    ST --> CO
    CLI --> CO
    CO -- lệnh git --> REPO
    CO --> DATA
    CO --> KEY
    CO -- luồng JSON --> CC
    CO --> PW
    CC -- HTTPS --> CL
```

| Khối | Nội dung | Công nghệ | Ghi chú |
|---|---|---|---|
| K1 | Giao diện web chạy trong trình duyệt của người dùng | React, TypeScript | Tệp tĩnh do K2 phục vụ |
| K2 | Một tiến trình Node.js chứa máy chủ web, lõi và các gói giai đoạn | Node.js, Fastify | Khởi động bằng `sdlc serve` |
| K3 | Lệnh `sdlc` chạy độc lập với K2 | Node.js | Dùng trong CI; không cần K2 (NFR-19) |
| K4 | Repo git của từng dự án | git | Nguồn dữ liệu duy nhất của dự án |
| K5 | Thư mục dữ liệu của bản cài đặt, ngoài repo | Tệp YAML, JSON Lines | Xóa bộ đệm không mất dữ liệu |
| K6 | Claude Code do người dùng tự cài | Tệp chạy `claude` | Không sửa đổi, không đóng gói cùng |
| K7 | Trình duyệt do máy điều khiển và công cụ của dự án | Playwright và các công cụ ở mục 7.3 | Chỉ chạy khi có thao tác cần |

### 5.3. Mức 3: thành phần

<!-- sdlc:diagram type=component ref=SDLC-Studio -->
```mermaid
flowchart TB
    subgraph Vo[Lớp vỏ]
        C16[CMP-16 Giao diện web]
        C15[CMP-15 Máy chủ web]
        C17[CMP-17 Giao diện dòng lệnh]
    end
    subgraph GD[Gói giai đoạn]
        C21[CMP-21 đến CMP-28: giai đoạn 1 đến 8]
    end
    subgraph Loi[Lõi nghiệp vụ]
        C05[CMP-05 Dự án và phân quyền]
        C01[CMP-01 Kho tài liệu]
        C03[CMP-03 Chỉ mục và kiểm tra truy vết]
        C04[CMP-04 Bộ máy cổng]
        C10[CMP-10 Quản lý thay đổi]
        C06[CMP-06 Bộ điều phối tác tử]
        C08[CMP-08 Trình xuất bản]
        C09[CMP-09 Song ngữ và gói miền]
        C11[CMP-11 Báo cáo]
        C12[CMP-12 Bộ đề đánh giá]
    end
    subgraph HT[Hạ tầng dùng chung]
        C02[CMP-02 Cổng git]
        C07[CMP-07 Bộ nối Claude]
        C13[CMP-13 Kho bí mật và cấu hình bản cài đặt]
        C14[CMP-14 Lưu vết và nhật ký]
        C18[CMP-18 Bộ chạy công cụ ngoài]
        C19[CMP-19 Tự động hóa trình duyệt]
        C20[CMP-20 Bộ gọi HTTP ra ngoài]
    end
    C16 --> C15
    C15 --> Loi
    C15 --> GD
    C17 --> Loi
    GD --> Loi
    GD --> C18
    GD --> C19
    GD --> C20
    C01 --> C02
    C03 --> C01
    C04 --> C03
    C04 --> C06
    C10 --> C03
    C10 --> C04
    C06 --> C07
    C06 --> C02
    C08 --> C01
    C08 --> C19
    C09 --> C06
    C11 --> C04
    C12 --> C03
    C12 --> C04
    C07 --> C13
    Loi --> C14
    C05 --> C13
```

Quy tắc phụ thuộc: lớp vỏ gọi lõi và gói giai đoạn; gói giai đoạn gọi lõi và hạ tầng; lõi gọi hạ tầng; hạ tầng không gọi ngược lên. Gói giai đoạn không gọi lẫn nhau: dữ liệu của giai đoạn khác được đọc qua CMP-01 và CMP-03. Quy tắc này được kiểm bằng một luật ESLint về ranh giới nhập mô-đun.

## 6. Danh sách thành phần

Loại theo SRS-03 mục 6: nghiệp vụ, hoặc hạ tầng dùng chung (có ADR giải thích). Cột "Gói mã nguồn" theo ADR-002.

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm | Loại | Gói mã nguồn | ADR | Pha đầu tiên | FR được gán |
|---|---|---|---|---|---|---|---|
| CMP-01 | Kho tài liệu | Đọc, phân tích và ghi tệp nguồn; mô hình tài liệu theo mục; cấp mã; phiên bản và bảng ghi nhận thay đổi; so sánh phiên bản; nhận biết trạng thái thông tin và điểm mở | Nghiệp vụ | `packages/core/docstore` | ADR-003, ADR-004 | 0 | FR-DOC-01 đến 09, FR-CHG-07 |
| CMP-02 | Cổng git | Mọi lệnh git: kiểm tra repo, đọc tệp tại commit, commit, lịch sử, khác biệt, cây làm việc phụ, khóa ghi theo repo | Hạ tầng dùng chung | `packages/core/git` | ADR-005 | 0 | FR-PRJ-03, FR-DOC-03, FR-DOC-08, FR-GAT-16, FR-S5-05, FR-S5-06 |
| CMP-03 | Chỉ mục và kiểm tra truy vết | Lập chỉ mục mã, tham chiếu, liên kết; 4 loại vi phạm; tỷ lệ phủ; ma trận; tra cứu theo mã; duyệt chuỗi truy vết hai chiều | Nghiệp vụ | `packages/core/trace` | ADR-003, ADR-011 | 0 | FR-TRC-01 đến 08, FR-CHG-02, FR-S5-20, FR-S5-22 |
| CMP-04 | Bộ máy cổng | Sổ đăng ký CHK; chạy CHK; lần nộp; trạng thái cổng và tài liệu; điểm gắn cờ; hồ sơ ký; hiệu lực chữ ký; mở giai đoạn | Nghiệp vụ | `packages/core/gate` | ADR-011 | 1 | FR-DOC-04, FR-DOC-07, FR-GAT-01 đến 17, FR-CHG-05, FR-CHG-06 |
| CMP-05 | Dự án và phân quyền | Dự án, người dùng, phân vai, cấu hình dự án, tham số; kiểm quyền cho mọi thao tác | Nghiệp vụ | `packages/core/project` | ADR-020 | 0 | FR-PRJ-01 đến 10, FR-AIC-04 |
| CMP-06 | Bộ điều phối tác tử | Lập đầu vào của phiên; cây làm việc của lần chạy; chạy, theo dõi, dừng; kiểm phạm vi ghi; commit từng đơn vị; bản ghi lần chạy và lượng sử dụng | Nghiệp vụ | `packages/core/agent` | ADR-008 | 0 | FR-GAT-06, FR-GAT-07, FR-PUB-06, FR-PUB-10, FR-AIC-05 đến 07, FR-AIC-11, FR-S2-12, FR-S2-15, FR-S3-12, FR-S3-14, FR-S4-10, FR-S5-04, FR-S5-18 |
| CMP-07 | Bộ nối Claude | Kiểm tra kết nối; danh sách mô hình cho phép; chạy Claude Code; chuẩn hóa luồng diễn biến; gọi lại khi lỗi tạm thời | Hạ tầng dùng chung | `packages/core/claude` | ADR-006, ADR-007 | 0 | FR-AIC-01, FR-AIC-02, FR-AIC-04, FR-AIC-10, FR-S1-15, FR-S5-04 |
| CMP-08 | Trình xuất bản | Mô hình tài liệu trung gian; sinh DOCX, XLSX, HTML; nhãn "Bản nháp"; trang đầu; gói tệp nén | Nghiệp vụ | `packages/core/publish` | ADR-012 | 1 | FR-TRC-08, FR-PUB-01 đến 05, FR-S2-09, FR-S2-11, FR-S6-15, FR-S7-12, FR-S8-12 |
| CMP-09 | Song ngữ và gói miền | Cặp bản gốc, bản dịch; đánh dấu "chưa cập nhật"; nạp gói miền: template, bảng thuật ngữ, danh mục từ mơ hồ, CHK bổ sung | Nghiệp vụ | `packages/core/i18n` | ADR-019 | 1 | FR-PUB-06 đến 08, FR-PUB-10 |
| CMP-10 | Quản lý thay đổi | CR; danh sách tác động; duyệt, từ chối; mở lại cổng; theo dõi và đóng CR | Nghiệp vụ | `packages/core/change` | ADR-004 | 1 | FR-CHG-01 đến 09, FR-S5-22 |
| CMP-11 | Báo cáo | Tổng quan dự án; tỷ lệ qua cổng lần đầu; thời gian, lượng sử dụng, chi phí | Nghiệp vụ | `packages/core/report` | ADR-004 | 0 | FR-PRJ-05, FR-GAT-17, FR-AIC-08, FR-AIC-09 |
| CMP-12 | Bộ đề đánh giá | Nạp dự án mẫu, đáp án, lỗi cài sẵn; chạy; chấm; lưu và so sánh kết quả | Nghiệp vụ | `packages/core/eval` | ADR-011 | 0 | FR-EVL-01 đến 04 |
| CMP-13 | Kho bí mật và cấu hình bản cài đặt | Sổ đăng ký dự án; người dùng cục bộ; kết nối Claude; bí mật; thư mục dữ liệu | Hạ tầng dùng chung | `packages/core/install` | ADR-013 | 0 | FR-PRJ-08, FR-PUB-09, FR-AIC-01, FR-AIC-03 |
| CMP-14 | Lưu vết và nhật ký | Lưu vết thao tác; nhật ký gọi mô hình; nhật ký vận hành; che bí mật | Hạ tầng dùng chung | `packages/core/audit` | ADR-021 | 0 | FR-AIC-10 |
| CMP-15 | Máy chủ web | Điểm cuối HTTP theo OpenAPI; SSE; phiên cục bộ; phục vụ tệp tĩnh; ánh xạ lỗi sang mã ERR | Hạ tầng dùng chung | `packages/server` | ADR-009, ADR-020 | 0 | FR-AIC-06, FR-S4-05 |
| CMP-16 | Giao diện web | SCR-01 đến SCR-80; hai ngôn ngữ giao diện; hiển thị Markdown và sơ đồ | Nghiệp vụ | `packages/web` | ADR-010 | 0 | FR-DOC-02, FR-TRC-06, FR-PUB-09 |
| CMP-17 | Giao diện dòng lệnh | Lệnh `sdlc check`, `sdlc gate`, `sdlc eval`, `sdlc serve`, `sdlc collect`; mã thoát; đầu ra dạng bảng và JSON | Nghiệp vụ | `packages/cli` | ADR-001 | 0 | FR-TRC-04, FR-GAT-15, FR-EVL-02 |
| CMP-18 | Bộ chạy công cụ ngoài | Chạy lệnh có thời gian chờ; đọc mã thoát, SARIF, JSON; chuẩn hóa phát hiện | Hạ tầng dùng chung | `packages/core/tools` | ADR-016, ADR-017 | 3 | FR-S5-08 đến 10, FR-S7-04, FR-S7-05, FR-S7-07, FR-S7-14, FR-S7-16, FR-S7-20, FR-S8-14 |
| CMP-19 | Tự động hóa trình duyệt | Mở trang, chạy bước, chụp ảnh, kiểm tra khả năng truy cập, vẽ sơ đồ thành hình | Hạ tầng dùng chung | `packages/core/browser` | ADR-015 | 1 | FR-S2-11, FR-S4-07, FR-S4-08, FR-S6-07, FR-S6-08, FR-S6-12, FR-S8-08, FR-S8-09, FR-S8-11, FR-S8-13 |
| CMP-20 | Bộ gọi HTTP ra ngoài | Gọi HTTP có danh sách đích cho phép, thời gian chờ, gọi lại; dùng cho kiểm tra đường dẫn và TC API | Hạ tầng dùng chung | `packages/core/http` | ADR-011 | 1 | FR-S1-06, FR-S6-07, FR-S6-08, FR-S6-12 |
| CMP-21 | Gói giai đoạn 1 | Phiếu ý tưởng, hỏi đáp, nguồn và số liệu, BO và BRQ, điểm mở; skill và CHK-S1 | Nghiệp vụ | `packages/stages/s1` | ADR-001 | 1 | FR-S1-01 đến 16 |
| CMP-22 | Gói giai đoạn 2 | Đánh giá BRD, danh sách chức năng, soạn theo mục, viết lại một mục, từ mơ hồ, tính lại ví dụ số; skill và CHK-S2 | Nghiệp vụ | `packages/stages/s2` | ADR-001 | 0 | FR-S2-01 đến 16 |
| CMP-23 | Gói giai đoạn 3 | Ràng buộc kỹ thuật, phương án, ADR, CMP, bảng gán, đối chiếu API; skill và CHK-S3 | Nghiệp vụ | `packages/stages/s3` | ADR-001, ADR-014 | 2 | FR-S3-01 đến 14 |
| CMP-24 | Gói giai đoạn 4 | Bộ quy chuẩn, luồng màn hình, thiết kế và prototype, ảnh chụp, khả năng truy cập, nhận xét; skill và CHK-S4 | Nghiệp vụ | `packages/stages/s4` | ADR-001, ADR-015 | 2 | FR-S4-01 đến 13 |
| CMP-25 | Gói giai đoạn 5 | Kế hoạch triển khai chi tiết và TSK (bước thực hiện, bảng phủ thiết kế, bản sửa đổi, dấu cần rà lại), gói ngữ cảnh, giao việc cho tác tử code, kiểm tra của TSK, nhận và gộp nhánh; skill và CHK-S5 | Nghiệp vụ | `packages/stages/s5` | ADR-001, ADR-007, ADR-023 | 3 | FR-S5-01 đến 23 |
| CMP-26 | Gói giai đoạn 6 | Kế hoạch kiểm thử, TC, kịch bản tự động, đợt SIT, DEF, UAT, biên bản nghiệm thu; skill và CHK-S6 | Nghiệp vụ | `packages/stages/s6` | ADR-001 | 2 | FR-S6-01 đến 21 |
| CMP-27 | Gói giai đoạn 7 | Môi trường, mô tả hạ tầng, hiệu năng, văn bản cho phép và quét bảo mật, checklist, rollback, gói bằng chứng, REL; skill và CHK-S7 | Nghiệp vụ | `packages/stages/s7` | ADR-001, ADR-017 | 4 | FR-S7-01 đến 21 |
| CMP-28 | Gói giai đoạn 8 | Mục OPS, cảnh báo, chạy thử runbook, mục UG, ảnh theo bản build, release notes, mục cần cập nhật; skill và CHK-S8 | Nghiệp vụ | `packages/stages/s8` | ADR-001 | 4 | FR-S8-01 đến 17 |

Đối chiếu với 11 thành phần logic ở mục 3.3 của SRS tổng quan: giao diện web là CMP-16 và CMP-15; kho tài liệu là CMP-01 và CMP-02; bộ kiểm tra truy vết là CMP-03; bộ máy cổng là CMP-04; bộ điều phối tác tử là CMP-06 và CMP-07; trình xuất bản là CMP-08; bộ quản lý thay đổi là CMP-10; gói miền là CMP-09; gói giai đoạn là CMP-21 đến CMP-28; giao diện dòng lệnh là CMP-17; bộ đề đánh giá là CMP-12.

Mỗi gói giai đoạn đăng ký với lõi qua một giao diện cố định gồm 6 phần: danh sách loại tài liệu và thư mục; danh sách skill của tác tử; danh sách CHK; các dịch vụ dữ liệu riêng; các điểm cuối HTTP riêng; các màn hình riêng. Đặc tả ở mục 5 của [DDD tổng quan](../DDD/DDD-SDLC-Studio-tong-quan.vi.md).

## 7. Công nghệ

Theo FR-S3-05 và BR-S3-04, mỗi công nghệ ghi tên, phiên bản, giấy phép, lý do chọn, ADR. Cột "Phiên bản" ghi nhánh phiên bản tối thiểu; số phiên bản chính xác được khóa trong tệp khóa phụ thuộc khi khởi tạo mã nguồn ở Pha 0 và ghi vào danh mục thành phần (NFR-07). Giấy phép được kiểm lại bằng máy ở mỗi lần build (ADR-022).

### 7.1. Môi trường chạy và thư viện liên kết vào sản phẩm

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| Node.js | 24 (bản hỗ trợ dài hạn) trở lên | MIT | Môi trường chạy của Claude Code và Playwright; chạy trên ba hệ điều hành | ADR-002 |
| TypeScript | 5 trở lên | Apache-2.0 | Kiểu tĩnh dùng chung giữa lõi, máy chủ, giao diện | ADR-002 |
| npm workspaces | Theo Node.js | Artistic-2.0 | Quản lý repo nhiều gói mà không cần cài thêm công cụ | ADR-002 |
| Fastify | 5 | MIT | Máy chủ HTTP có kiểm tra lược đồ JSON và nạp được OpenAPI | ADR-009 |
| Ajv | 8 | MIT | Kiểm tra dữ liệu theo JSON Schema 2020-12 ở máy chủ và ở tệp YAML của `.sdlc` | ADR-014 |
| React | 19 | MIT | Khung giao diện có nhiều thư viện thành phần đạt chuẩn truy cập | ADR-010 |
| Vite | 7 trở lên | MIT | Build giao diện thành tệp tĩnh | ADR-010 |
| Mantine | 8 | MIT | Thư viện thành phần giao diện có sẵn bảng, biểu mẫu, hỗ trợ bàn phím và trình đọc màn hình (chủ sản phẩm xác nhận ngày 29/11/2026, Open item 54 đã đóng) | ADR-010 |
| React Router | 7 | MIT | Định tuyến màn hình theo đường dẫn | ADR-010 |
| TanStack Query | 5 | MIT | Lưu đệm và làm mới dữ liệu từ máy chủ | ADR-010 |
| i18next và react-i18next | 25 và 15 trở lên | MIT | Chuỗi giao diện hai ngôn ngữ | ADR-010 |
| unified, remark-parse, remark-gfm | 11, 11, 4 | MIT | Phân tích Markdown ở lõi và ở giao diện bằng cùng một bộ | ADR-003 |
| react-markdown | 10 | MIT | Dựng Markdown của tài liệu ở giao diện bằng remark-gfm, không hiện HTML thô (yêu cầu thay đổi số 12) | ADR-003, ADR-010 |
| Mermaid | 11 | MIT | Vẽ sơ đồ từ mô tả dạng văn bản | ADR-003, ADR-012 |
| yaml | 2 | ISC | Đọc, ghi YAML giữ thứ tự khóa để khác biệt giữa hai commit ổn định | ADR-003 |
| commander | 14 | MIT | Phân tích tham số dòng lệnh | ADR-001 |
| execa | 9 | MIT | Chạy tiến trình con (Claude Code, công cụ) với thời gian chờ. Lệnh git chạy bằng `child_process.execFile` có sẵn của Node.js theo mục 5.2 của DDD-00 | ADR-005 |
| docx | 9 | MIT | Sinh DOCX từ mô hình tài liệu | ADR-012 |
| exceljs | 4 | MIT | Sinh XLSX | ADR-012 |
| yazl | 3 | MIT | Đóng gói bằng chứng thành một tệp nén | ADR-012 |
| diff | 8 | BSD-3-Clause | So sánh nội dung hai phiên bản theo mục | ADR-004 |
| decimal.js | 10 | MIT | Tính lại ví dụ số bằng số thập phân chính xác (FR-S2-06) | ADR-011 |
| @napi-rs/keyring | 1 | MIT | Truy cập kho bí mật của hệ điều hành | ADR-013 |
| pino | 9 trở lên | MIT | Nhật ký vận hành có che trường bí mật | ADR-021 |
| Playwright | 1 | Apache-2.0 | Điều khiển Chromium, Firefox, Edge | ADR-015 |
| axe-core và @axe-core/playwright | 4 | MPL-2.0 | Kiểm tra khả năng truy cập theo WCAG | ADR-015 |

### 7.2. Công cụ phát triển của chính SDLC Studio

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| Vitest | 3 trở lên | MIT | Unit test cho mọi gói | ADR-016 |
| ESLint | 9 trở lên | MIT | Quy chuẩn mã và luật ranh giới mô-đun | ADR-016 |
| Prettier | 3 | MIT | Định dạng mã | ADR-016 |
| Spectral | 6 | Apache-2.0 | Kiểm tra định dạng đặc tả API cho CHK-S3-03 | ADR-014 |
| openapi-typescript | 7 | MIT | Sinh kiểu TypeScript từ OpenAPI | ADR-014 |
| GitHub Actions | Dịch vụ | Điều khoản dịch vụ của GitHub | CI trên ba hệ điều hành cho repo mã nguồn mở | ADR-017 |

### 7.3. Công cụ ngoài chạy như tiến trình riêng, không đóng gói cùng sản phẩm

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| git | 2.40 trở lên | GPL-2.0-only | Ràng buộc bắt buộc dùng; nguồn dữ liệu của dự án | ADR-005 |
| Claude Code | 2 trở lên | Điều khoản thương mại và điều khoản người dùng của Anthropic | Cách duy nhất dùng được cả thuê bao và khóa API đúng điều khoản | ADR-006, ADR-007 |
| Semgrep (bản cộng đồng) | 1 | LGPL-2.1 | Quét mã tĩnh về bảo mật, xuất SARIF | ADR-016 |
| Gitleaks | 8 | MIT | Quét bí mật trong repo, mô tả hạ tầng, tài liệu vận hành | ADR-016 |
| OSV-Scanner | 2 | Apache-2.0 | Quét lỗ hổng của thư viện phụ thuộc | ADR-016 |
| k6 | 1 trở lên | AGPL-3.0 | Kiểm thử tải cho điểm cuối HTTP | ADR-017 |
| OWASP ZAP | 2 | Apache-2.0 | Quét bảo mật chủ động trong phạm vi văn bản cho phép | ADR-017 |

Không công nghệ nào trong ba bảng trùng tên với một dòng "không được dùng" ở mục 2.

## 8. Gán yêu cầu vào thành phần

### 8.1. Yêu cầu chức năng

Bảng gán từng FR vào CMP nằm ở [TSD-gan-yeu-cau.md](TSD-gan-yeu-cau.vi.md), sinh bằng tập lệnh từ bảng FR của SRS-00 đến SRS-08 và bộ quy tắc gán ở mục 2 của tài liệu đó. Kết quả: 219 trên 219 FR được gán vào ít nhất một CMP; 28 trên 28 CMP có ít nhất một FR hoặc NFR.

Quy tắc gán theo nhóm:

| Nhóm FR | Thành phần chính | Thành phần cùng tham gia |
|---|---|---|
| FR-PRJ | CMP-05 | CMP-02 (tạo cấu trúc repo), CMP-11 (tổng quan dự án), CMP-13 (người dùng cục bộ) |
| FR-DOC | CMP-01 | CMP-02 (commit), CMP-04 (trạng thái tài liệu) |
| FR-TRC | CMP-03 | CMP-17 (dòng lệnh), CMP-08 (xuất ma trận) |
| FR-GAT | CMP-04 | CMP-06 (tác tử review), CMP-11 (tỷ lệ qua cổng), CMP-17 (lệnh chạy cổng) |
| FR-PUB | CMP-08 (xuất bản), CMP-09 (song ngữ, gói miền) | CMP-16 (ngôn ngữ giao diện) |
| FR-CHG | CMP-10 | CMP-03 (duyệt chuỗi truy vết), CMP-04 (mở lại cổng) |
| FR-AIC | CMP-06 (lần chạy), CMP-07 (kết nối) | CMP-13 (bí mật), CMP-11 (chi phí), CMP-14 (nhật ký gọi mô hình) |
| FR-EVL | CMP-12 | CMP-17 (lệnh chạy bộ đề) |
| FR-S1 đến FR-S8 | CMP-21 đến CMP-28 | CMP-18, CMP-19, CMP-20 theo tích hợp của từng FR |

Mọi FR có màn hình đều được CMP-16 hiển thị và CMP-15 phục vụ; hai thành phần này không lặp lại ở từng dòng của bảng gán mà được gán qua NFR-09, NFR-14, NFR-17, NFR-18 và các FR về giao diện.

### 8.2. Yêu cầu phi chức năng và cách đáp ứng

| NFR | CMP | ADR | Cách đáp ứng |
|---|---|---|---|
| NFR-01 | CMP-07, CMP-14 | ADR-006, ADR-021 | CMP-07 là điểm duy nhất chạy Claude Code; trước khi chạy đối chiếu mô hình với danh sách cho phép, không khớp thì trả ERR-AIC-04; mỗi lần chạy ghi một dòng nhật ký gọi mô hình |
| NFR-02 | CMP-12, CMP-19 | ADR-015, ADR-022 | Bộ đề chỉ nạp thư mục `evals/`; bước CI quét dữ liệu không phải dữ liệu mẫu trước mỗi bản phát hành; CMP-19 chỉ mở môi trường có đánh dấu dùng dữ liệu mẫu khi chụp ảnh |
| NFR-03 | CMP-13, CMP-15 | ADR-001, ADR-017 | Không có địa chỉ máy chủ của dự án trong mã; không có đo lường từ xa, không tự kiểm tra bản cập nhật; kịch bản kiểm chứng ghi lại kết nối ra ngoài khi chạy dự án mẫu |
| NFR-04 | CMP-17, CMP-04, CMP-03 | ADR-011, ADR-017 | `sdlc check` và `sdlc gate` gọi lõi trực tiếp, trả mã thoát 0, 1, 2 theo API-03, API-04 |
| NFR-05 | CMP-09, CMP-16, CMP-08 | ADR-019, ADR-010, ADR-012 | Hai tệp theo ngôn ngữ; CHK-COR-06 so tập mã và phiên bản; tệp chuỗi giao diện có kiểm tra thiếu khóa trong CI |
| NFR-06 | CMP-04, CMP-14 | ADR-021, ADR-012 | Hồ sơ ký là tệp riêng theo cổng, lần nộp, vai trò ký; truy xuất bằng chỉ mục của CMP-04 theo mã dự án, mã cổng, phiên bản tài liệu |
| NFR-07 | CMP-17 | ADR-022, ADR-016, ADR-002 | Danh mục thành phần sinh từ tệp khóa phụ thuộc ở mỗi lần build; CI dừng khi có giấy phép ngoài danh sách |
| NFR-08 | CMP-17 | ADR-022 | Tệp LICENSE và NOTICE ở gốc repo; gói cài kèm cả hai tệp |
| NFR-09 | CMP-15, CMP-16, CMP-03, CMP-01 | ADR-009, ADR-010, ADR-017 | Màn hình xem đọc từ chỉ mục trong bộ nhớ đã dựng theo commit; tài liệu được phân tích một lần và lưu đệm theo mã băm tệp; giao diện tải nội dung theo mục |
| NFR-10 | CMP-03, CMP-01 | ADR-004, ADR-017 | Bộ phân tích theo dòng chỉ đọc chỉ thị, bảng và phần đầu YAML; chỉ phân tích lại tệp có mã băm đổi; đọc nội dung bằng một tiến trình `git cat-file --batch` |
| NFR-11 | CMP-04, CMP-03, CMP-17 | ADR-011, ADR-003, ADR-014 | CHK là hàm thuần trên ảnh chụp của commit; danh sách vi phạm sắp theo thứ tự cố định; web và dòng lệnh gọi cùng hàm |
| NFR-12 | CMP-02, CMP-06, CMP-01 | ADR-008, ADR-004, ADR-005, ADR-007 | Mỗi thao tác lưu gọi một lần commit với danh sách đường dẫn tường minh; tác tử ghi trong cây làm việc phụ; dừng tác tử gỡ cây làm việc phụ |
| NFR-13 | CMP-13, CMP-14 | ADR-013, ADR-006, ADR-016 | Bí mật ở kho bí mật của hệ điều hành; bộ ghi nhật ký che giá trị đã đăng ký; Gitleaks chạy trên repo trong CI |
| NFR-14 | CMP-15 | ADR-009, ADR-020, ADR-001 | Mặc định nghe ở 127.0.0.1; kiểm tra tiêu đề Host và Origin; cookie phiên |
| NFR-15 | CMP-14, CMP-05, CMP-04, CMP-10 | ADR-021, ADR-020 | Mỗi thao tác thuộc danh sách của NFR-15 gọi CMP-14 trong cùng giao dịch ghi; bản ghi gồm người, thời điểm, giá trị cũ, giá trị mới |
| NFR-16 | CMP-17, CMP-13 | ADR-001, ADR-002, ADR-018 | Cài bằng một gói npm; lệnh `sdlc doctor` kiểm tra git, Node.js, Claude Code và báo phần còn thiếu; xem mục 9.2 |
| NFR-17 | CMP-16 | ADR-010, ADR-015, ADR-018 | Bộ kịch bản giao diện chạy trên Chromium, Firefox, Edge trong CI |
| NFR-18 | CMP-16, CMP-19 | ADR-010, ADR-015 | Thư viện thành phần đạt chuẩn truy cập; axe-core chạy trên từng SCR trong CI; 0 vi phạm mức critical và serious |
| NFR-19 | CMP-17, CMP-03, CMP-04, CMP-12 | ADR-001, ADR-011 | Lõi không nhập mô-đun nào của máy chủ web; luật ESLint về ranh giới mô-đun kiểm điều này |
| NFR-20 | CMP-05, CMP-01, CMP-04, CMP-10 | ADR-004, ADR-003, ADR-005 | Mở dự án từ repo đã có cấu trúc `.sdlc` (UC-1.1 luồng 4a); trạng thái tính lại từ bản ghi sự kiện; chỉ kết nối Claude phải nhập lại |

Mỗi NFR có ít nhất một ADR ghi là liên quan và có cách đáp ứng (CHK-S3-06).

## 9. Kiến trúc triển khai

### 9.1. Bố trí trên máy cài đặt

| Vị trí | Nội dung | Ghi chú |
|---|---|---|
| Thư mục cài của gói npm | Mã đã build của lõi, máy chủ, dòng lệnh, giao diện; gói miền và bộ đề đi kèm | Chỉ đọc khi chạy |
| Repo của dự án (người dùng chọn) | `docs/` và `.sdlc/` theo mục 2 của DDD tổng quan | Người dùng tự đẩy lên máy chủ git từ xa nếu muốn |
| Thư mục dữ liệu của bản cài đặt | `config.yaml` (người dùng cục bộ, sổ đăng ký dự án, kết nối Claude không gồm bí mật), `cache/`, `logs/`, `worktrees/`, `exports/` | Windows: `%APPDATA%\sdlc-studio`; macOS: `~/Library/Application Support/sdlc-studio`; Linux: `~/.config/sdlc-studio` |
| Kho bí mật của hệ điều hành | Khóa API, thông tin xác thực môi trường, tài khoản mẫu | ADR-013 |

Cổng mặc định của máy chủ web là 4680 trên 127.0.0.1; đổi được bằng tham số của `sdlc serve`.

### 9.2. Cài đặt

Trình tự trên máy trống, tính theo NFR-16:

| Bước | Lệnh hoặc thao tác | Số lệnh |
|---|---|---|
| 1 | Cài git theo hướng dẫn của hệ điều hành | 1 |
| 2 | Cài Node.js bản hỗ trợ dài hạn | 1 |
| 3 | Cài Claude Code theo hướng dẫn của Anthropic | 1 |
| 4 | Đăng nhập Claude Code bằng gói thuê bao (bỏ qua nếu dùng khóa API) | 1 |
| 5 | `npm install -g sdlc-studio` (Pha 0 cài từ tệp `sdlc-studio-0.1.0.tgz` do `npm run package` tạo; yêu cầu thay đổi số 12) | 1 |
| 6 | `sdlc doctor` để kiểm tra các điều kiện | 1 |
| 7 | `sdlc serve`, trình duyệt mở SCR-01 | 1 |
| 8 | Từ Pha 2: `sdlc setup browsers` để tải trình duyệt của Playwright | 1 |

Tổng cộng 8 lệnh, dưới giới hạn 10 lệnh.

### 9.3. Môi trường của dự án mẫu

| Môi trường | Loại | Cách dựng | Dùng dữ liệu mẫu | Dùng cho |
|---|---|---|---|---|
| Phát triển | Phát triển | Chạy từ mã nguồn trên máy người lập trình | Có | Giai đoạn 5 |
| SIT | SIT | Bản build cài vào thư mục tạm, repo mẫu của bộ đề; trong CI chạy trong container | Có | Giai đoạn 6; quét bảo mật chủ động |
| Hiệu năng | Hiệu năng | Như SIT, với bộ dữ liệu sinh sẵn 5.000 mã và 20.000 liên kết, trên máy tham chiếu | Có | NFR-09, NFR-10 |
| Diễn tập | Diễn tập | Bản cài thứ hai trên cùng máy, thư mục dữ liệu riêng | Có | Diễn tập rollback; chụp ảnh hướng dẫn sử dụng |
| Production | Production | Bản cài chính của chủ sản phẩm | Không | Dùng hằng ngày |

### 9.4. Phát hành và quay lui

Một bản phát hành là một thẻ git trên repo mã nguồn, một gói npm cùng số phiên bản, và một bản phát hành trên GitHub kèm danh mục thành phần. Con người thực hiện lệnh phát hành sau khi cổng 7 Đã ký (BR-S7-06); quy trình CI có bước chờ phê duyệt trước bước công bố gói. Quay lui là cài lại số phiên bản trước. Định dạng `.sdlc` có số phiên bản lược đồ; bản mới đọc được dữ liệu của bản cũ; bản cũ gặp lược đồ mới hơn thì từ chối ghi và báo lỗi, nên quay lui không làm hỏng repo.

## 10. Mô hình mối đe dọa

Theo FR-S3-11. Mỗi biện pháp ghi mã của một NFR bảo mật hoặc một CMP.

### 10.1. Tài sản và ranh giới tin cậy

| Tài sản | Mô tả |
|---|---|
| TS-1 Khóa API và thông tin xác thực môi trường | Lưu ở kho bí mật của hệ điều hành |
| TS-2 Nội dung tài liệu của dự án | Trong repo; được gửi tới Claude khi chạy tác tử |
| TS-3 Hồ sơ ký và kết quả cổng | Trong repo; là bằng chứng kiểm soát |
| TS-4 Máy của người dùng | Tác tử và công cụ chạy lệnh trên máy này |
| TS-5 Hệ thống đích của quét bảo mật | Môi trường của dự án |

| Ranh giới | Giữa | Và |
|---|---|---|
| RG-1 | Trình duyệt và các trang web khác | Máy chủ web cục bộ |
| RG-2 | Lõi SDLC Studio | Tiến trình Claude Code và nội dung do mô hình sinh ra |
| RG-3 | Máy cài đặt | Dịch vụ Claude và trang web công khai |
| RG-4 | Lõi SDLC Studio | Tệp trong repo do người hoặc công cụ khác sửa |
| RG-5 | Lõi SDLC Studio | Công cụ ngoài và hệ thống đích |

### 10.2. Mối đe dọa và biện pháp

| STT | Tài sản | Ranh giới | Mối đe dọa | Biện pháp | NFR hoặc CMP |
|---|---|---|---|---|---|
| 1 | TS-1 | RG-4 | Khóa API bị ghi vào repo, nhật ký hoặc bản xuất | Bí mật chỉ nằm ở kho bí mật; bộ ghi nhật ký che giá trị; Gitleaks trong CI; màn hình chỉ hiện 4 ký tự cuối | NFR-13, CMP-13, CMP-14 |
| 2 | TS-1 | RG-2 | Tác tử đọc được khóa API hoặc bí mật của môi trường qua biến môi trường | Tiến trình tác tử chỉ nhận biến môi trường trong danh sách cho phép; khóa API chỉ truyền cho tiến trình Claude Code, không ghi vào tệp trong cây làm việc | NFR-13, CMP-07 |
| 3 | TS-2 | RG-3 | Nội dung dự án bị gửi tới mô hình ngoài danh sách cho phép | Đối chiếu mô hình trước khi chạy; nhật ký gọi mô hình; không có bộ nối tới nhà cung cấp khác | NFR-01, CMP-07 |
| 4 | TS-2 | RG-3 | Yêu cầu kiểm tra đường dẫn hoặc tìm kiếm làm lộ nội dung dự án | CMP-20 chỉ gửi yêu cầu không có thân và không có tham số ngoài đường dẫn nguồn; tác tử nghiên cứu chỉ nhận phiếu ý tưởng, không nhận tài liệu khác | NFR-01, CMP-20 |
| 5 | TS-4 | RG-1 | Trang web độc hại trong trình duyệt gọi vào máy chủ cục bộ, hoặc tấn công đổi phân giải tên miền | Chỉ nghe ở 127.0.0.1; kiểm tra tiêu đề Host và Origin; cookie phiên SameSite=Strict; mã phiên ngẫu nhiên | NFR-14, CMP-15 |
| 6 | TS-4 | RG-1 | Máy khác trong cùng mạng truy cập giao diện | Không nghe trên địa chỉ mạng ngoài theo mặc định; đổi địa chỉ nghe ghi cảnh báo | NFR-14, CMP-15 |
| 7 | TS-4 | RG-2 | Nội dung độc hại trong tài liệu tham khảo hoặc trang web chèn chỉ dẫn khiến tác tử chạy lệnh nguy hiểm hoặc ghi ngoài phạm vi | Tác tử soạn tài liệu không có công cụ chạy lệnh; chỉ ghi trong cây làm việc phụ; lõi kiểm khác biệt theo phạm vi cho phép trước khi commit; tác tử code chạy lệnh chỉ trong cây làm việc của TSK | NFR-12, CMP-06 |
| 8 | TS-3 | RG-2 | Tác tử tự ký duyệt hoặc tự gộp vào nhánh chính | Thao tác ký và nhận TSK chỉ có ở điểm cuối cần phiên của người dùng và quyền Người ký hoặc Người soạn; tác tử không có mã phiên; nhánh chính chỉ do lõi commit | NFR-15, CMP-04, CMP-05 |
| 9 | TS-3 | RG-4 | Hồ sơ ký hoặc kết quả CHK bị sửa tay trong repo | Hệ thống không có thao tác sửa, xóa; CHK-COR đối chiếu lịch sử git của thư mục hồ sơ ký và báo tệp bị sửa sau khi tạo; mã commit của tài liệu ghi trong hồ sơ | NFR-06, CMP-04 |
| 10 | TS-3 | RG-4 | Tài liệu đã ký bị sửa mà chữ ký vẫn có hiệu lực | So mã commit gần nhất chạm tới tệp nguồn với mã commit trong hồ sơ ký ở mỗi lần đọc trạng thái | NFR-11, CMP-04 |
| 11 | TS-2 | RG-4 | Tệp Markdown chứa mã HTML hoặc tập lệnh chạy trong giao diện | Bộ hiển thị Markdown không cho HTML thô trừ chú thích chỉ thị; chính sách bảo mật nội dung của trang cấm tập lệnh nội tuyến | NFR-14, CMP-16 |
| 12 | TS-4 | RG-5 | Lệnh công cụ do dự án cấu hình bị chèn tham số độc hại | Lệnh được chạy dạng danh sách tham số, không qua trình thông dịch lệnh; chỉ Quản trị dự án sửa cấu hình; mọi thay đổi có lưu vết | NFR-15, CMP-18 |
| 13 | TS-5 | RG-5 | Quét bảo mật chủ động chạy vào hệ thống không được phép hoặc vào production | Ba kiểm tra của BR-S7-01 đến 03 trước khi phát lệnh; dừng công cụ khi hết thời hạn văn bản; mọi lần chạy và lần từ chối có bản ghi không sửa được | CMP-27, CMP-18 |
| 14 | TS-4 | RG-5 | Trình duyệt do máy điều khiển mở địa chỉ ngoài ý muốn | CMP-19 chỉ mở địa chỉ trên máy cài đặt hoặc trong danh sách môi trường của dự án | NFR-02, CMP-19 |
| 15 | TS-2 | RG-3 | Thư viện phụ thuộc có lỗ hổng hoặc bị chèn mã độc | Tệp khóa phụ thuộc; OSV-Scanner trong CI; danh mục thành phần ở mỗi bản phát hành | NFR-07, CMP-17 |
| 16 | TS-1 | RG-2 | SDLC Studio thu thập hoặc lộ thông tin đăng nhập của gói thuê bao Claude | Không đọc thư mục cấu hình của Claude Code; không có luồng đăng nhập riêng; chỉ gọi lệnh kiểm tra trạng thái | NFR-13, CMP-07 |

Mọi mối đe dọa có ít nhất một biện pháp (CHK-S3-10). Theo Open item 32, mô hình mối đe dọa là mục Nên có; với dự án mẫu, tài liệu này coi là bắt buộc vì sản phẩm chạy lệnh trên máy người dùng.

## 11. Điểm lệch với SRS, đề xuất yêu cầu thay đổi

Trong lúc lập TSD và DDD có 2 chỗ SRS không khả thi nguyên văn. Theo FR-S3-13, mỗi chỗ là một CR trên SRS. Bộ TSD, DDD bản 0.1 viết theo hướng đề xuất ở cột cuối. Chủ sản phẩm đã đồng ý cả hai đề xuất ngày 29/11/2026; SRS-00 và SRS tổng quan đã được cập nhật lên bản 0.3 theo đúng hai đề xuất này.

| STT | Mã bị ảnh hưởng | Nội dung ở SRS | Vấn đề | Đề xuất |
|---|---|---|---|---|
| 1 | FR-AIC-03, SCR-20 trường 3, API-01 dòng "Đầu vào" | Hệ thống lưu thông tin đăng nhập thuê bao ở ngoài repo; SCR-20 có nút "Đăng nhập thuê bao" | Điều khoản của Anthropic không cho ứng dụng bên thứ ba tự làm đăng nhập Claude.ai hay lưu thông tin đăng nhập, mã phiên của gói thuê bao (ADR-006) | Sửa FR-AIC-03: với cách thuê bao, hệ thống không lưu thông tin đăng nhập; việc đăng nhập do người dùng làm trong Claude Code. Sửa trường 3 của SCR-20 thành "Trạng thái đăng nhập Claude Code" kèm nút "Kiểm tra" và hướng dẫn đăng nhập |
| 2 | FR-DOC-07 | Khi tài liệu chuyển sang Đã ký, hệ thống tăng số phiên bản và thêm một dòng vào bảng ghi nhận thay đổi | Ghi vào tệp nguồn sau khi máy kiểm chạy làm mã commit của tài liệu khác mã commit đã kiểm, trái BR-COR-04 và làm CHK-COR-08 không kiểm được trước khi ký | Tăng số phiên bản và thêm dòng vào bảng ở bước nộp vào cổng, trong một commit trước khi chạy CHK; số phiên bản đó có hiệu lực khi đủ chữ ký. Bị trả lại rồi nộp lại thì không tăng thêm |

Yêu cầu thay đổi số 3 không phải điểm lệch do TSD phát hiện mà do chủ sản phẩm yêu cầu ngày 29/11/2026: bổ sung kế hoạch triển khai chi tiết ở giai đoạn 5. Thay đổi đi từ BRD xuống: BRD-05 bản 1.1, SRS-05 bản 0.2, SRS tổng quan bản 0.4, TSD bản 0.2 và DDD-05 bản 0.2; các bản này chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026.

| STT | Mã bị ảnh hưởng | Nội dung trước thay đổi | Vấn đề | Thay đổi |
|---|---|---|---|---|
| 3 | Thêm BRQ-S5-25 đến 29, BR-S5-08, BR-S5-09, CHK-S5-13, CHK-S5-14, FR-S5-18 đến 23, UC-15.5, BR-S5-25 đến 27, ERR-S5-08 đến 10. Sửa UC-15.1, UC-15.2, SCR-53, SCR-54, API-08, CHK-S5-12 | Kế hoạch công việc chỉ là danh sách TSK; mỗi TSK có mô tả và điều kiện hoàn thành dạng văn bản; khi duyệt chỉ kiểm mỗi FR có ít nhất một TSK; sau khi duyệt không sửa được | Không có bước lập kế hoạch triển khai chi tiết trước khi viết mã: cách làm từng TSK do tác tử code tự quyết trong phiên và không được người duyệt trước; một FR có thể có TSK backend mà thiếu TSK cho màn hình hay điểm cuối mà kế hoạch vẫn duyệt được; không có cách sửa kế hoạch đã duyệt; thiết kế đổi qua CR thì TSK chưa làm không được báo | Kế hoạch công việc thành kế hoạch triển khai chi tiết: phần tổng quan, lớp và bước thực hiện của từng TSK, bảng phủ thiết kế phải đạt 100,0 % khi duyệt, bản sửa đổi có duyệt lại, dấu cần rà lại khi thiết kế đổi (ADR-023) |

Yêu cầu thay đổi số 4 đến từ giai đoạn 4: khi dựng thiết kế UI/UX có 5 đề xuất, chủ sản phẩm duyệt cả 5 khi ký giai đoạn 4 ngày 29/11/2026. Thay đổi nằm ở SRS-00 bản 0.4 (ERR-PRJ-06, bảng trường), SRS-04 bản 0.2 (ảnh chụp sinh lại được, CHK-S4-10), bảng trường ở SRS-01, 05, 06, 07, 08, DDD-04 bản 0.2, DDD-00 bản 0.2 và DDD tổng quan bản 0.3. Kiến trúc, danh sách CMP, ADR và hợp đồng API không đổi. Phiếu thay đổi ở [yêu cầu thay đổi số 4](../CR/yêu cầu thay đổi số 4-nam-de-xuat-cua-giai-doan-4.md).

## 12. Open item

### 12.1. Open item của SRS được TSD trả lời

| Số | Nội dung | Kết luận (đề xuất) | Nơi ghi |
|---|---|---|---|
| 21 | Định dạng tệp nguồn | Markdown kèm phần đầu YAML và chỉ thị khai báo mã; thư mục `.sdlc` giữ 5 thư mục con của SRS-00 mục 6.2 và thêm `stages`, `audit` và tệp `counters.yaml`; kết quả bộ đề lưu cạnh bộ đề, ngoài `.sdlc` | ADR-003, ADR-004; DDD tổng quan mục 2, 3 |
| 24 | Điều khoản gói thuê bao Claude | Dùng được cả hai cách kết nối khi chạy Claude Code nguyên bản; CR số 1 ở mục 11 đã được duyệt và đưa vào SRS-00 bản 0.3 | ADR-006 |
| 26 | Hệ điều hành và trình duyệt | Giữ đề xuất của SRS | ADR-018 |
| 36 | Công cụ tác tử code | Claude Code | ADR-007 |
| 37 | Công cụ quét bảo mật và ngưỡng "mức cao" | Semgrep, Gitleaks, OSV-Scanner; mức error của SARIF | ADR-016 |
| 42 | Nhà cung cấp hạ tầng và công cụ mô tả hạ tầng | Dự án mẫu không dùng nhà cung cấp hạ tầng; mô tả bằng GitHub Actions, package.json, Compose | ADR-017 |
| 43 | Điều khiển công cụ quét hay chỉ tổng hợp | Điều khiển OWASP ZAP và nhập báo cáo ngoài dạng SARIF hoặc JSON có ánh xạ | ADR-017 |

Open item 23 (một người dùng cục bộ ở Pha 0), 33 (tiêu chí khả năng truy cập) và 16 (giấy phép) được TSD dùng theo giá trị đề xuất của SRS và ghi cách thực hiện ở ADR-020, ADR-015, ADR-022. Open item 33 chủ sản phẩm đã chốt ngày 29/11/2026 theo giá trị này; hai điểm 23 và 16 vẫn do chủ sản phẩm chốt.

### 12.2. Open item mới của TSD

Đánh số tiếp theo danh sách của SRS.

| Số | Nội dung | Đề xuất đang dùng | Ảnh hưởng | Chốt trước |
|---|---|---|---|---|
| 53 | Việc công bố SDLC Studio như một sản phẩm chạy Claude Code có cần thỏa thuận riêng với Anthropic không | Dùng trên máy của chủ sản phẩm thì theo ADR-006; trước khi công bố rộng, chủ sản phẩm hỏi Anthropic theo đường liên hệ nêu ở trang "Legal and compliance" | ADR-006; tài liệu cài đặt | Công bố mã nguồn |
| 54 | Thư viện thành phần giao diện | Đã đóng ngày 29/11/2026: chủ sản phẩm xác nhận Mantine khi giai đoạn 4 lập bộ quy chuẩn giao diện | CMP-16; ADR-010 | Đã chốt |
| 55 | Tên gói npm và tên lệnh | Lệnh `sdlc`; tên gói `sdlc-studio`, còn trống trên kho npm ngày 29/11/2026 (yêu cầu thay đổi số 12, chủ sản phẩm duyệt ngày 30/11/2026; đã đóng). Chưa đăng lên kho npm | Mục 9.2; tài liệu cài đặt | Pha 0 |
| 56 | Tập lệnh Python của bộ skill SRS | Giữ Python làm phụ thuộc tùy chọn của gói giai đoạn 2; phần lõi cần (tính lại ví dụ số, quét từ mơ hồ, sinh DOCX) viết lại bằng TypeScript | CMP-22; TR-03; NFR-16 | Pha 0 |
| 57 | Mô hình Claude mặc định cho từng loại tác tử | Không đặt mặc định trong mã (FR-AIC-11); tài liệu cài đặt gợi ý: mô hình mạnh nhất của gói cho tác tử soạn và review, mô hình nhỏ hơn cho tác tử dịch | SCR-20 | Pha 1 |
| 58 | Ngưỡng cảnh báo cỡ TSK và việc chỉ cảnh báo hay chặn duyệt kế hoạch (ghi ở mục 12 của SRS tổng quan) | Chỉ cảnh báo; hơn 10 bước hoặc hơn 15 tệp dự kiến | BR-S5-27; CMP-25 | Pha 3 |

## 13. Rủi ro kỹ thuật

| STT | Rủi ro | Khả năng | Tác động | Biện pháp |
|---|---|---|---|---|
| 1 | Tham số dòng lệnh hoặc định dạng luồng JSON của Claude Code đổi giữa các phiên bản | Trung bình | Tác tử không chạy được | Cô lập sau giao diện của CMP-07; kiểm tra phiên bản khi khởi động; bộ kiểm thử hợp đồng chạy với Claude Code thật trong CI hằng tuần |
| 2 | Điều khoản của Anthropic về gói thuê bao đổi | Trung bình | Mất cách kết nối thuê bao | Cách kết nối là tham số; cách khóa API không bị ảnh hưởng; theo dõi trang điều khoản trước mỗi bản phát hành |
| 3 | Chất lượng DOCX không đạt mức template doanh nghiệp | Trung bình | Bản xuất phải chỉnh tay, trái FR-PUB-05 | Làm bản xuất SRS của dự án mẫu ngay ở Pha 1 và so với bản do bộ skill SRS sinh; nếu không đạt thì mở ADR thay ADR-012 |
| 4 | Chỉ mục trong bộ nhớ không đạt NFR-10 trên máy tham chiếu | Thấp | Kiểm tra truy vết chậm | Đo ở Pha 0 trên bộ dữ liệu 5.000 mã; bộ đệm theo mã băm tệp; nếu không đạt thì mở ADR thay ADR-004 |
| 5 | Đường dẫn dài và khác biệt hoa thường trên Windows | Trung bình | Lỗi khi tạo cây làm việc phụ | Quy ước ở ADR-018; CI chạy trên Windows |
| 6 | Tác tử ghi ngoài phạm vi hoặc sinh nội dung sai cấu trúc | Cao | Lần chạy bị loại, tốn lượng sử dụng | Kiểm khác biệt theo đơn vị nhỏ (mục, CMP) để chỉ loại đơn vị lỗi; thông báo lỗi nêu tệp vi phạm để chạy lại |
| 7 | Một người bảo trì 28 thành phần | Cao | Chậm tiến độ | Thứ tự xây theo pha; gói giai đoạn dùng chung khung của lõi nên phần riêng nhỏ; bộ đề đánh giá phát hiện hồi quy |

## 14. Phê duyệt

| Vai trò | Họ tên | Ngày | Kết quả |
|---|---|---|---|
| Chủ sản phẩm (giữ vai trò Kiến trúc sư và An toàn thông tin ở dự án mẫu) | Huy | 29/11/2026 | Đã ký bộ TSD và DDD bản 0.1 |
| Chủ sản phẩm | Huy | 29/11/2026 | Đã ký phần thay đổi của TSD bản 0.2 và DDD-05 bản 0.2 (yêu cầu thay đổi số 3) |
