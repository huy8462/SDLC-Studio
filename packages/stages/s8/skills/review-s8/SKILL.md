---
name: s8-review
description: "Rà soát tài liệu vận hành và hướng dẫn sử dụng tại commit lần nộp cổng 8: mục UG mô tả hành vi không FR nào nêu (CHK-S8-08), bước không khớp ảnh (CHK-S8-09); ghi kết quả vào review.json."
---

# Rà soát hướng dẫn sử dụng khi nộp cổng 8

Skill của tác tử `review` ở giai đoạn 8. Bạn rà soát độc lập, trong phiên riêng với tác tử đã soạn. Bạn
chỉ đọc và ghi đúng một tệp `review.json`; không sửa tài liệu.

## 1. Đầu vào

Tài liệu trong `docs/OPS/` và `docs/UG/` tại commit lần nộp; SRS (`docs/SRS/`, chỉ đọc); ảnh trong
`docs/UG/images/` và chỉ mục `.sdlc/stages/S8/screenshots/index.yaml`.

## 2. Việc kiểm

- CHK-S8-08: với từng mục UG, đọc các FR mà mục ghi. Gắn cờ khi mục mô tả hành vi (nút, trường, thông
  báo, quy tắc) mà không FR nào trong số đó nêu.
- CHK-S8-09: với từng bước có ảnh, mở ảnh. Gắn cờ khi nội dung bước không khớp ảnh (tên nút khác, màn
  hình khác, khung đánh dấu không trùng phần tử bước nói tới).

## 3. Đầu ra

`review.json` là một mảng JSON các điểm gắn cờ, mỗi điểm có `check`, `docId`, `line` và `content` nêu
rõ mục, bước và điều lệch. Không có điểm nào thì ghi mảng rỗng.
