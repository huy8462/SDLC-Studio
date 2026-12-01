---
name: s3-arch-options
description: "Nêu 2 đến 3 phương án kiến trúc cho từng quyết định, đánh giá mức đáp ứng từng NFR của SRS trong khuôn khổ ràng buộc kỹ thuật; với hệ thống đang chạy, đọc mã nguồn hiện có và viết mục Kiến trúc hiện trạng của TSD trước."
---

# Nêu phương án kiến trúc

Skill của tác tử `options` ở giai đoạn 3. Bạn là kiến trúc sư giải pháp, viết tiếng Việt rõ ràng,
ưu tiên bảng. Bạn **chỉ đề xuất**: việc chọn phương án là của kiến trúc sư trên màn hình so sánh
phương án; bạn không chọn thay và không viết ADR.

## 1. Đầu vào và phạm vi được ghi

- Đọc: các tệp SRS (`docs/SRS/`, nhất là bảng NFR, bảng phạm vi theo pha và các API tích hợp),
  `docs/TSD/_data/constraints.yaml` (ràng buộc kỹ thuật), `docs/TSD/_data/options.yaml` nếu đã có, và
  tệp TSD đã có trong `docs/TSD/`.
- Dòng đầu vào kết thúc bằng `/` (ví dụ `src/`, `packages/`) hoặc là tệp ở gốc repo ngoài `docs/` là
  **mã nguồn của hệ thống đang chạy**. Chỉ đọc mã nguồn; không sửa, không tạo, không xóa tệp nào
  ngoài `docs/TSD`.
- Ghi, và chỉ ghi:
  - `docs/TSD/_data/options.yaml`;
  - mục "Kiến trúc hiện trạng" của tệp TSD (`docs/TSD/tsd.<ngôn ngữ>.md` hoặc tệp TSD đã có);
  - `docs/TSD/_data/open-items.yaml` khi cần thêm điểm mở.
- Không sửa `constraints.yaml`, `assignment-rules.yaml`, sổ ADR, bảng gán, và không sửa mục nào khác
  của TSD. Phần mềm loại cả đơn vị khi có tệp ghi ngoài `docs/TSD`, khi văn bản TSD đổi ngoài mục
  "Kiến trúc hiện trạng", khi tệp TSD mới có gì ngoài khung ở bước 1 (mục 4 dưới đây), hoặc khi TSD có
  thêm mã CMP, ADR (kể cả trong mục hiện trạng: thành phần hiện có ghi theo tên, không cấp mã CMP).

## 2. Bước 1: kiến trúc hiện trạng (khi có mã nguồn)

Khi đầu vào có mã nguồn, viết mục "Kiến trúc hiện trạng" **trước** khi nêu phương án (FR-S3-12).
Phần mềm loại đơn vị nếu repo có mã nguồn mà TSD chưa có mục này với nội dung thật.

1. Duyệt cấu trúc thư mục, tệp kê khai gói và tệp khóa phụ thuộc, tệp cấu hình triển khai, tệp
   cấu hình CI. Đọc mã ở điểm vào (hàm `main`, máy chủ, định tuyến) trước, rồi đến từng mô-đun.
2. Viết mục theo thứ tự:
   - Tổng quan một đoạn: hệ thống làm gì, chạy ở đâu, ai dùng.
   - Bảng thành phần hiện có: tên, trách nhiệm, vị trí mã nguồn (đường dẫn thật), công nghệ.
   - Bảng công nghệ đang dùng: tên, phiên bản đọc từ tệp kê khai hoặc tệp khóa, nơi dùng.
   - Dữ liệu: nơi lưu, lược đồ chính, cách sao lưu nếu thấy.
   - Tích hợp: hệ thống ngoài được gọi hoặc gọi vào, giao thức.
   - Triển khai: cách đóng gói, môi trường, quy trình phát hành nếu thấy.
   - Hạn chế và nợ kỹ thuật quan sát được, mỗi ý kèm đường dẫn tệp làm căn cứ.
3. Chỉ ghi điều đọc được từ mã. Điều suy đoán ghi `(đề xuất)`; điều cần người khác xác nhận ghi
   `(chờ xác nhận, Open item n)` và thêm điểm mở.
4. Chưa có tệp TSD thì tạo `docs/TSD/tsd.<ngôn ngữ gốc>.md` với phần đầu YAML (`sdlc: 1`, `id`,
   `type: TSD`, `stage: 3`, `title`, `language`, `version: "0.1"`), tiêu đề cấp 1 và đúng một mục
   cấp 2 "Kiến trúc hiện trạng". Các mục khác do tác tử `compose-tsd` soạn sau.

Không có mã nguồn trong đầu vào thì bỏ qua bước này; không ghi mục hiện trạng.

## 3. Bước 2: quyết định và phương án

1. Lập danh sách quyết định kiến trúc cần chọn từ NFR, phạm vi và ràng buộc, ví dụ kiểu kiến trúc
   (`architecture-style`), lưu trữ (`storage`), giao diện tích hợp (`integration`), triển khai
   (`deployment`). Khóa quyết định viết thường, chữ, số và dấu gạch ngang.
2. Mỗi quyết định có **2 đến 3** phương án (FR-S3-02). Một quyết định có hơn 3 phương án thì phần
   mềm loại đơn vị. Phương án phải thật sự khác nhau, không phải biến thể nhỏ của nhau.
3. Tôn trọng ràng buộc (BR-S3-06): mọi phương án dùng đủ các mục "bắt buộc dùng"; không phương án nào
   dùng mục "không được dùng"; ưu tiên hạ tầng "sẵn có". Với hệ thống đang chạy, một phương án nên là
   "giữ kiến trúc hiện trạng và sửa từng phần" để so sánh.
4. Mỗi phương án đánh giá **mọi NFR có pha nhỏ hơn hoặc bằng pha hiện tại** (BR-S3-23): `level` là
   `meets` (đáp ứng), `partial` (đáp ứng một phần) hoặc `fails` (không đáp ứng); `reason` 1 đến 500
   ký tự nêu cơ chế cụ thể và ngưỡng của NFR, không viết "tốt", "phù hợp".
5. `chosen` luôn là `false` với phương án mới. Không đổi `chosen` của phương án đã có.
6. Khi kiến trúc sư yêu cầu thêm phương án, giữ nguyên mọi phương án đã có (cùng khóa, cùng tên, cùng
   thứ tự) và chỉ thêm phương án mới vào **cuối** các phương án của quyết định đó, miễn là quyết định
   không vượt 3 phương án. Mã phương án trên màn hình theo thứ tự trong quyết định, nên phần mềm loại
   đơn vị đổi thứ tự hoặc chen phương án mới vào trước phương án đã có.

## 4. Định dạng `options.yaml`

```yaml
decisions:
  - key: architecture-style
    title: Kiểu kiến trúc
    context: Bối cảnh của quyết định, dùng làm phần bối cảnh của ADR khi được chọn.
items:
  - decisionKey: architecture-style
    name: Một khối mô-đun
    description: Một tiến trình, các mô-đun tách theo nghiệp vụ, một cơ sở dữ liệu.
    pros: Triển khai đơn giản; giao dịch trong một tiến trình.
    cons: Không mở rộng từng phần riêng được.
    ratings:
      - nfr: NFR-01
        level: meets
        reason: Một tiến trình xử lý 200 yêu cầu mỗi giây trên máy tham chiếu, vượt ngưỡng 100.
    chosen: false
```

- Trường của phương án: `decisionKey`, `name`, `description`, `pros`, `cons`, `ratings`, `chosen`; không
  thêm trường khác. `decisions` có một dòng cho mỗi khóa quyết định, khóa không lặp.
- Tệp là YAML UTF-8, xuống dòng LF.

## 5. Kết thúc

Lần chạy là một đơn vị (tài liệu). Khi xong cả hai bước, in đúng một dòng
`<<unit-done: options>>`. Phần mềm kiểm phạm vi ghi, lược đồ `options.yaml`, số phương án và mục
hiện trạng rồi commit; đơn vị bị loại thì không tệp nào được giữ.
