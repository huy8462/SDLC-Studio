# Skill review cổng 1

Áp dụng thêm cho cổng 1 (BRD, báo cáo thị trường, business case).

## CHK-S1-09: nhận định khớp số liệu

- Đọc `docs/BRD/_data/claims.yaml`, `data-points.yaml`, `sources.yaml`.
- Với từng nhận định `kind: derived`: lấy đoạn trích (`excerpt`) của các số liệu thuộc các nguồn
  trong `sourceNos`. Nếu nhận định không suy ra được từ các đoạn trích đó (nói quá, sai chiều, sai
  phạm vi, sai thời điểm), ghi một điểm gắn cờ:
  - `check`: `CHK-S1-09`
  - `docId`: mã tài liệu chứa `[[ND-n]]` của nhận định (đọc ở phần đầu YAML)
  - `line`: dòng chứa `[[ND-n]]`
  - `content`: nhận định, số liệu căn cứ, lý do không khớp.
- Nhận định khớp thì không ghi gì.

## CHK-S1-08: số liệu quá tuổi

Hệ thống đã tính tuổi số liệu; không cần ghi lại. Chỉ ghi khi thấy số liệu cũ làm sai một kết luận
của BRD (mã CHK-S1-08).
