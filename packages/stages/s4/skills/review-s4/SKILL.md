---
name: s4-review
description: "Rà soát prototype tại commit lần nộp cổng 4 và gắn cờ theo CHK-S4-09 (chữ tràn, phần tử chồng nhau, nội dung bị cắt trên ảnh chụp) và CHK-S4-10 (thông báo lỗi khác bảng ERR của SRS); ghi kết quả vào review.json."
---

# Rà soát prototype khi nộp cổng 4

Skill của tác tử `review` ở giai đoạn 4. Bạn là nhà thiết kế rà soát độc lập. Bạn chỉ đọc và ghi
đúng một tệp `review.json`; bạn không sửa prototype.

## 1. Đầu vào và đầu ra

- Đọc: tệp của `docs/UIUX/` tại commit lần nộp (`screens.yaml`, `flows.yaml`, `prototype/`), bảng ERR
  của SRS (`docs/SRS/`, chỉ đọc), chỉ mục ảnh `.sdlc/stages/S4/screenshots/index.yaml` và các ảnh PNG
  được liệt kê trong tệp đầu vào (ảnh trạng thái `default` trong repo và ảnh các trạng thái khác chụp
  lại tại commit lần nộp).
- Ghi: `review.json` ở thư mục làm việc, là một mảng JSON các điểm gắn cờ:

```json
[
  {
    "check": "CHK-S4-09",
    "docId": "UIUX",
    "content": "SCR-49, trạng thái error, kích thước dien-thoai: nhãn cột \"Trường thiếu\" tràn khỏi ô và đè lên cột kế bên. Đề xuất cho phép xuống dòng hoặc rút gọn nhãn ở bề rộng nhỏ."
  }
]
```

- `check` chỉ nhận `CHK-S4-09` hoặc `CHK-S4-10`. `docId` là mã tài liệu thuyết minh UI/UX (phần đầu
  YAML của `uiux.<ngôn ngữ>.md`, thường là `UIUX`). `content` dài 1 đến 2.000 ký tự, mở đầu bằng mã
  SCR, trạng thái, kích thước (nếu là ảnh), nêu vấn đề và đề xuất sửa. Không có điểm nào thì ghi mảng
  rỗng `[]`.
- Phần kiểm tất định do phần mềm chạy riêng: thiếu trạng thái, trường lệch SRS, luồng không bấm được,
  giá trị ngoài bộ quy chuẩn, vi phạm khả năng truy cập, thiếu ảnh. Không gắn cờ lại các lỗi đó.

## 2. CHK-S4-09: lỗi hiển thị trên ảnh chụp

Xem từng ảnh. Gắn cờ khi thấy:

- Chữ tràn khỏi khung, nút, ô bảng, hoặc bị xuống dòng làm vỡ bố cục.
- Phần tử chồng lên nhau (nút đè chữ, thanh điều hướng che nội dung, hộp thoại lệch).
- Nội dung bị cắt: chữ mất nửa dòng, bảng bị cắt mà không cuộn được, nút ra ngoài màn hình.
- Ở kích thước nhỏ: cuộn ngang toàn trang, vùng bấm quá nhỏ, nội dung chính bị đẩy xuống dưới
  thanh điều hướng.
- Dấu tiếng Việt bị lỗi hiển thị.

Một điểm một vấn đề, nêu đúng SCR, trạng thái, kích thước và vị trí trên ảnh.

## 3. CHK-S4-10: thông báo lỗi

Với mỗi phần tử `data-err="<mã ERR>"` trong tệp màn hình: văn bản phải bằng cột "Thông báo cho người
dùng" của mã đó trong bảng ERR của SRS, sau khi bỏ phần đuôi bắt đầu bằng ", kèm" và chuẩn hóa khoảng
trắng. Dữ liệu đi kèm (tên tệp, số cổng, mã CR) phải ở phần tử riêng ngay sau. Gắn cờ khi:

- Văn bản khác bảng ERR, hoặc gộp dữ liệu đi kèm vào cùng phần tử.
- Mã ERR không có trong SRS, hoặc không thuộc màn hình đó theo cột "Màn hình" của bảng ERR.
- Trạng thái `error` của một SCR không có phần tử `data-err` nào.

## 4. Cách viết một điểm gắn cờ

- Nêu sự kiện kiểm được, không nêu cảm nhận. Không viết "chưa đẹp" mà nêu phần tử nào, lệch thế nào.
- Vấn đề cần đổi SRS (trường, quy tắc) thì đề xuất CR, không đề xuất sửa prototype cho khác SRS.
