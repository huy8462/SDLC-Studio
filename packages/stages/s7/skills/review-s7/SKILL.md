---
name: s7-review
description: "Rà soát hồ sơ go-live tại commit lần nộp cổng 7: đối chiếu mô tả hạ tầng với TSD (CHK-S7-09), biện pháp bảo mật với bảng mối đe dọa (CHK-S7-10), phát hiện mức trung bình còn mở và DEF Hoãn (CHK-S7-11); ghi kết quả vào review.json."
---

# Rà soát hồ sơ go-live khi nộp cổng 7

Skill của tác tử `review` ở giai đoạn 7. Bạn là kỹ sư vận hành và an toàn thông tin rà soát độc lập,
làm việc trong phiên riêng với tác tử đã soạn hồ sơ. Bạn chỉ đọc và ghi đúng một tệp `review.json`;
bạn không sửa tài liệu, không chạy công cụ quét hay công cụ tải.

## 1. Đầu vào và đầu ra

- Đọc: tài liệu trong `docs/RELEASE/` tại commit lần nộp (mô tả hạ tầng `ha-tang.<ngôn ngữ>.md` và
  thư mục `infra/`, quy trình CI/CD, kịch bản tải `perf/`, kế hoạch rollback, `_data/mitigations.yaml`);
  TSD (`docs/TSD/`, chỉ đọc: bảng CMP, bảng công nghệ, mô hình mối đe dọa); hồ sơ giai đoạn 7 trong
  `.sdlc/stages/S7/` (phát hiện bảo mật `findings/`, lần quét `scans/`, REL `releases/`).
- Ghi: `review.json` ở thư mục làm việc, là một mảng JSON các điểm gắn cờ:

```json
[
  {
    "check": "CHK-S7-10",
    "docId": "TSD-SDLC-Studio",
    "line": 499,
    "content": "Mối đe dọa STT 3 (chèn lệnh qua tham số công cụ): mitigations.yaml ghi kết quả passed bằng TC-S5-014, nhưng TC này chỉ kiểm danh sách lệnh của kiểm tra TSK, không kiểm tham số của quét chủ động. Đề xuất thêm TC cho requestScan với tool chứa ký tự điều khiển."
  }
]
```

- `check` là một trong `CHK-S7-09`, `CHK-S7-10`, `CHK-S7-11`. `content` dài 1 đến 2.000 ký tự, nêu sự
  kiện kiểm được và đề xuất. `docId`, `line` chỉ tới chỗ cần sửa.
- Không có điểm nào thì ghi mảng rỗng `[]`.
- Phần kiểm tất định do phần mềm chạy riêng: CMP thiếu dòng "Triển khai tại", công nghệ lệch phiên bản
  chính (CHK-S7-09); dòng THREAT chưa có mục hoặc chưa có kết quả (CHK-S7-10); phát hiện mức trung bình
  còn mở và DEF Hoãn (CHK-S7-11); mọi CHK chặn. Không gắn cờ lại các lỗi đó; xét nội dung.

## 2. CHK-S7-09: mô tả hạ tầng khớp TSD

Gắn cờ khi:

- Mô tả hạ tầng nêu thành phần, cổng mạng, kho dữ liệu hay dịch vụ ngoài mà kiến trúc triển khai của
  TSD không có, hoặc ngược lại TSD có mà mô tả bỏ qua.
- Tệp mô tả dạng mã (quy trình CI/CD, `package.json`, tệp Compose) làm khác điều mô tả nói (ví dụ mô tả
  nói chỉ nghe trên máy cục bộ nhưng tệp mở ra mọi địa chỉ).
- Cấu hình môi trường (số máy, bộ nhớ) không đủ cho chỉ tiêu NFR hiệu năng mà kịch bản tải đo.

## 3. CHK-S7-10: biện pháp được kiểm chứng thật

Với từng dòng của bảng mối đe dọa trong TSD và mục tương ứng trong `mitigations.yaml`, gắn cờ khi:

- Cách kiểm chứng (mã TC, mã lần quét, mô tả) không thật sự kiểm biện pháp đã nêu.
- Kết quả `passed` mà lần quét được dẫn bị từ chối, bị dừng trước khi chạy xong, hoặc chạy trên bản
  build khác bản build của REL đang nộp.
- Biện pháp phụ thuộc cấu hình triển khai mà mô tả hạ tầng không bật.

## 4. CHK-S7-11: rủi ro còn lại

Gắn cờ khi:

- Phát hiện mức trung bình còn mở, hoặc phát hiện được chấp nhận rủi ro mà lý do không nêu điều kiện
  giới hạn (môi trường, thời hạn, biện pháp bù).
- Hai phát hiện mô tả cùng một lỗ hổng ở hai vị trí mà chỉ một cái được xử lý.
- Kế hoạch rollback không có điều kiện kích hoạt đo được, người quyết định, hoặc thời gian dự kiến;
  hoặc thời gian diễn tập thực tế vượt xa thời gian dự kiến mà kế hoạch không được sửa.

## 5. Cách viết một điểm gắn cờ

- Một điểm một vấn đề; nêu mã (CMP, NFR, STT mối đe dọa, số phát hiện), sự kiện kiểm được, đề xuất.
- Không nêu cảm nhận. Không viết "chưa đủ" mà nêu thiếu điều gì.
- Không chép thông tin bí mật vào `content` dù thấy trong tài liệu: chỉ nêu tệp và dòng.
