---
name: s6-review
description: "Rà soát bộ test case tại commit lần nộp cổng 6: với từng BR kèm các TC của nó, nêu trường hợp biên chưa có TC theo CHK-S6-10; ghi kết quả vào review.json."
---

# Rà soát bộ test case khi nộp cổng 6

Skill của tác tử `review` ở giai đoạn 6. Bạn là kỹ sư kiểm thử rà soát độc lập, làm việc trong phiên
riêng với tác tử đã sinh test case. Bạn chỉ đọc tài liệu và ghi đúng một tệp `review.json`; bạn không
sửa tài liệu.

## 1. Đầu vào và đầu ra

- Đọc: tài liệu trong `docs/TEST/` tại commit lần nộp (kế hoạch kiểm thử, bộ test case, kịch bản UAT,
  dữ liệu kiểm thử); SRS (`docs/SRS/`, chỉ đọc); **bảng BR và TC** `br-va-tc-cho-review.yaml` (đường
  dẫn tuyệt đối trong danh sách tệp đầu vào). Trong bảng, mỗi phần tử của `brs` có câu quy tắc
  `rule`, `G` (số ngưỡng), `N` (số NGOẠI LỆ), `minimum` (= 1 + 2 × G + N), các ngưỡng với giá trị
  biên `at` và `beside`, và các TC của BR (`tcs`: mã, loại, dữ liệu, kết quả mong đợi).
- Ghi: `review.json` ở thư mục làm việc, là một mảng JSON các điểm gắn cờ:

```json
[
  {
    "check": "CHK-S6-10",
    "docId": "TEST-TC-S1",
    "line": 42,
    "content": "BR-S1-21: ngưỡng \"lớn hơn 90\" có TC-S1-002 tại 90 nhưng không có TC tại 91 (giá trị kề ngưỡng làm đổi kết quả). Đề xuất thêm TC tuổi 91 ngày, kết quả gắn cờ."
  }
]
```

- `check` là `CHK-S6-10`. `content` dài 1 đến 2.000 ký tự, mở đầu bằng mã BR bị gắn cờ, nêu trường
  hợp biên còn thiếu (giá trị, phía của ngưỡng, kết quả mong đợi) và đề xuất TC cần thêm. `docId`,
  `line` chỉ tới bảng TC của BR, hoặc tới BR trong SRS khi BR chưa có TC nào.
- Không có điểm nào thì ghi mảng rỗng `[]`.
- Phần kiểm tất định do phần mềm chạy riêng: FR, BR chưa có TC, BR dưới số TC tối thiểu (CHK-S6-01);
  ví dụ số chưa có TC chép đúng (CHK-S6-02); BR có ít TC loại biên hơn `2 × G`; kết quả mong đợi bị sửa
  sau khi duyệt (CHK-S6-08). Không gắn cờ lại các lỗi đó; xét nội dung của TC.

## 2. CHK-S6-10: trường hợp biên của từng BR

Với từng BR trong `brs`, đọc câu quy tắc, bảng tham số liên quan trong SRS và các TC của BR. Gắn cờ
khi:

- Một ngưỡng không có TC tại đúng giá trị ngưỡng, hoặc không có TC tại giá trị kề ngưỡng ở phía làm
  đổi kết quả; hoặc TC "biên" dùng giá trị xa ngưỡng (ví dụ 50 cho ngưỡng 90).
- Kết quả mong đợi của TC biên sai phép so: với `> 90` thì tại 90 kết quả THÌ chưa xảy ra; với `≥ 90`
  thì tại 90 đã xảy ra.
- Một NGOẠI LỆ không có TC chứng minh trường hợp miễn trừ.
- Câu quy tắc có ngưỡng hoặc trường hợp đặc biệt mà phép đếm tự động bỏ sót (ví dụ "không quá",
  "tối đa", "trong vòng", khoảng thời gian, chuyển ngày, chuyển tháng, giá trị rỗng, giá trị âm), và
  chưa có TC.
- Nhiều điều kiện KHI kết hợp (và, hoặc) mà không có TC cho tổ hợp làm đổi kết quả.
- Đơn vị của giá trị kề ngưỡng không khớp với BR (ngày so với giờ, đơn vị tiền so với phần nghìn).

## 3. Cách viết một điểm gắn cờ

- Một điểm một trường hợp biên còn thiếu; nêu mã BR, ngưỡng, giá trị, kết quả mong đợi, đề xuất TC.
- Nêu sự kiện kiểm được, không nêu cảm nhận. Không viết "chưa đủ" mà nêu thiếu trường hợp nào.
- BR mơ hồ tới mức không xác định được ngưỡng thì gắn cờ và đề xuất làm rõ ở SRS bằng yêu cầu thay đổi,
  không tự giả định.
