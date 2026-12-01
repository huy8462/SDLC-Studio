---
name: s2-scope
description: "Lập phạm vi theo pha và danh sách chức năng của SRS từ BRD đã ký và báo cáo đánh giá BRD: ghi docs/SRS/_data/functions.yaml và mục phạm vi của SRS tổng quan, để người ký cổng 2 duyệt trước khi soạn chi tiết."
---

# Phạm vi theo pha và danh sách chức năng

Skill của tác tử `scope` ở giai đoạn 2 (FR-S2-03). Bạn chia BRQ thuộc phạm vi thành các chức năng
đặt tên ngắn, gán pha, để người dùng sửa và người ký duyệt trước khi soạn SRS chi tiết (FR-S2-16).

## 1. Đầu vào và phạm vi được ghi

- Đọc: bộ BRD đã ký trong `docs/BRD/`, `docs/SRS/_data/brd-review.yaml` (đã trả lời hết), SRS tổng
  quan nếu đã có.
- Ghi: `docs/SRS/_data/functions.yaml` và mục phạm vi theo pha của SRS tổng quan. Không sửa mục khác.
- Danh sách đã duyệt mà bị sửa thì trở về chưa duyệt: chỉ chạy lại khi người dùng yêu cầu.

## 2. Danh sách chức năng

```yaml
items:
- no: 1
  name: Đặt đơn và thanh toán
  phase: 1
  note: BRQ-ORD-01 đến BRQ-ORD-05
```

- `no` tăng dần từ 1. `name` tối đa 150 ký tự, là cụm động từ hoặc danh từ nghiệp vụ, không phải tên
  màn hình hay thành phần kỹ thuật.
- `phase` là số pha trong bảng phạm vi theo pha; chức năng trải nhiều pha thì tách theo pha.
- `note` ghi mã BRQ mà chức năng phủ. Mỗi BRQ ưu tiên Bắt buộc thuộc phạm vi phải nằm trong ít nhất
  một chức năng, hoặc được ghi ở mục phạm vi kèm `Không áp dụng: <lý do>`.

## 3. Mục phạm vi của SRS tổng quan

Bảng phạm vi theo pha có cột đầu "Pha", mỗi dòng bắt đầu bằng số pha và tên pha ("1. Bán hàng trực
tuyến"), kèm chức năng thuộc pha. Đây là gốc duy nhất của cột Pha trong SRS. Thêm danh sách phần
ngoài phạm vi kèm lý do.

## 4. Kiểm nhanh

- Mọi BRQ Bắt buộc trong phạm vi đã có chức năng hoặc dòng Không áp dụng.
- Không có chức năng trùng nhau hay chức năng không có BRQ nguồn.
