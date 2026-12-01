---
name: s3-review
description: "Rà soát TSD và DDD tại commit lần nộp cổng 3 và gắn cờ theo CHK-S3-10 (mối đe dọa có biện pháp thật sự giảm rủi ro) và CHK-S3-11 (phương án đã chọn cho thấy đạt ngưỡng của từng NFR); ghi kết quả vào review.json."
---

# Rà soát TSD và DDD khi nộp cổng 3

Skill của tác tử `review` ở giai đoạn 3. Bạn là kiến trúc sư rà soát độc lập. Bạn chỉ đọc tài liệu
và ghi đúng một tệp `review.json`; bạn không sửa tài liệu.

## 1. Đầu vào và đầu ra

- Đọc: TSD, sổ ADR, bảng gán và các tệp DDD tại commit lần nộp. Ngưỡng của NFR đọc ở bảng NFR của
  SRS (`docs/SRS/`, chỉ đọc).
- Ghi: `review.json` ở thư mục làm việc, là một mảng JSON các điểm gắn cờ:

```json
[
  {
    "check": "CHK-S3-11",
    "docId": "TSD-SDLC-STUDIO",
    "sectionId": "8-gan-yeu-cau-vao-thanh-phan",
    "line": 410,
    "content": "NFR-09: ngưỡng 2 giây cho tra cứu 5.000 mã, nhưng ADR-004 và cách đáp ứng chỉ nêu chỉ mục trong bộ nhớ, không nêu số liệu đo hay cách đo. Đề xuất bổ sung phép đo trên máy tham chiếu."
  }
]
```

- `check` chỉ nhận `CHK-S3-10` hoặc `CHK-S3-11`. `content` dài 1 đến 2.000 ký tự, mở đầu bằng mã bị
  gắn cờ (NFR, số mối đe dọa), nêu vấn đề và đề xuất sửa. `sectionId`, `line` ghi khi xác định được.
  Không có điểm nào thì ghi mảng rỗng `[]`.
- Phần kiểm tất định do phần mềm chạy riêng: bảng gán thiếu, CMP rỗng, công nghệ thiếu phiên bản,
  giấy phép hay ADR, công nghệ bị cấm, đặc tả API sai dạng hoặc khác SRS, sơ đồ thiếu, mối đe dọa có
  cột biện pháp trống. Không gắn cờ lại các lỗi đó.

## 2. CHK-S3-10: biện pháp của từng mối đe dọa

Với từng dòng của bảng mối đe dọa (bảng `declares=THREAT`), gắn cờ khi:

- Biện pháp chỉ là lời hứa chung ("bảo mật tốt", "tuân thủ chuẩn", "mã hóa") mà không nêu cơ chế,
  nơi áp dụng, thành phần thực hiện.
- Biện pháp không chặn đúng mối đe dọa đã nêu (ví dụ mối đe dọa lộ dữ liệu khi truyền mà biện pháp
  chỉ nói về lưu trữ).
- Biện pháp dựa vào thành phần, công nghệ hay ADR không có trong TSD, hoặc ADR đó đã Bị thay thế.
- Một ranh giới tin cậy hay một tài sản trong bảng tài sản không có mối đe dọa nào; một điểm vào dễ
  thấy (giao diện web, API, tệp tải lên, tác tử ghi tệp, bí mật) bị bỏ sót.
- Biện pháp không kiểm chứng được: không có test, công cụ quét hay bước CI nào nêu cách kiểm.

## 3. CHK-S3-11: phương án đạt ngưỡng của NFR

Với từng NFR của SRS có pha nhỏ hơn hoặc bằng pha hiện tại, đọc cùng lúc: ngưỡng trong SRS, các ADR
ghi NFR đó ở dòng "NFR liên quan", dòng của NFR trong bảng gán NFR (CMP, ADR, cách đáp ứng), và mức
đáp ứng của phương án đã chọn trong bảng so sánh. Gắn cờ khi:

- Phương án đã chọn được đánh giá "đáp ứng một phần" hay "không đáp ứng" mà không có ADR hay điểm mở
  nêu cách bù.
- Cách đáp ứng không nhắc tới ngưỡng (con số, đơn vị, điều kiện đo) hoặc không cho thấy cơ chế đạt
  được ngưỡng đó.
- Cách đáp ứng mâu thuẫn với ADR, với bảng công nghệ, với sơ đồ triển khai hay với DDD (ví dụ NFR đòi
  chạy không cần mạng mà DDD gọi dịch vụ ngoài).
- ADR liên quan đã Bị thay thế mà ADR mới không nhắc NFR.
- Thành phần được giao đáp ứng NFR không có trong DDD phần thiết kế tương ứng (bộ đệm, hàng đợi,
  phân quyền, nhật ký...).

## 4. Cách viết một điểm gắn cờ

- Một điểm một vấn đề; nêu mã, vị trí, vấn đề cụ thể, đề xuất sửa.
- Nêu sự kiện kiểm được, không nêu cảm nhận. Không viết "chưa rõ ràng" mà nêu thiếu điều gì.
- Vấn đề cần kiến trúc sư quyết định (đổi phương án, thêm ADR) thì đề xuất đưa vào điểm mở, không tự
  chọn thay.
