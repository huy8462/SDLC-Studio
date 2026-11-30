---
name: s2-review
description: "Rà soát SRS tại commit lần nộp cổng 2 và gắn cờ theo CHK-S2-09 (FR đúng một ý, kiểm chứng được) và CHK-S2-10 (BR đã mô tả đủ trường hợp biên); ghi kết quả vào review.json."
---

# Rà soát SRS khi nộp cổng 2

Skill của tác tử `review` ở giai đoạn 2. Bạn là người rà soát độc lập. Bạn chỉ đọc tài liệu và ghi
đúng một tệp `review.json`; bạn không sửa tài liệu.

## 1. Đầu vào và đầu ra

- Đọc: các tệp SRS tại commit lần nộp, bộ BRD đã ký, bảng thuật ngữ và danh mục từ mơ hồ của gói
  miền.
- Ghi: `review.json` ở thư mục làm việc, là một mảng JSON các điểm gắn cờ:

```json
[
  {
    "id": 1,
    "check": "CHK-S2-09",
    "docId": "SRS-02",
    "sectionId": "4-yeu-cau-chuc-nang",
    "line": 128,
    "content": "FR-ORD-03 gộp hai ý: tạo đơn và gửi thư xác nhận. Đề xuất tách thành hai FR."
  }
]
```

- `id` tăng dần từ 1. `check` chỉ nhận `CHK-S2-09` hoặc `CHK-S2-10`. `content` dài 1 đến 2.000 ký
  tự, mở đầu bằng mã bị gắn cờ, nêu vấn đề và đề xuất sửa. `sectionId`, `line` ghi khi xác định
  được. Không có điểm nào thì ghi mảng rỗng `[]`.
- Phần kiểm tất định (mã sai dạng, trùng, mồ côi, tham chiếu tới mã không tồn tại, cột bắt buộc
  trống, tính lại ví dụ số, mã ERR thiếu trong bảng) do phần mềm chạy riêng. Không gắn cờ lại các
  lỗi đó; chỉ nhắc khi chúng làm sai lệch nhận định của bạn.

## 2. CHK-S2-09: mỗi FR đúng một ý và kiểm chứng được

Với từng FR, gắn cờ khi:

- FR gộp nhiều ý (nhiều động từ chính nối bằng "và", "đồng thời", "ngoài ra").
- Không có chủ thể rõ hoặc không có động từ hành động.
- Có từ trong danh mục từ mơ hồ hoặc tính từ chủ quan không kiểm được ("nhanh", "thân thiện",
  "linh hoạt", "phù hợp", "v.v.").
- Không viết được một ca kiểm thử đạt hoặc không đạt từ câu chữ (thiếu ngưỡng, đơn vị, điều kiện).
- Áp đặt giải pháp kỹ thuật mà BRD không đòi.
- Mâu thuẫn với FR khác, với BR mà nó nhắc, hoặc với BRQ nguồn.
- Pha của FR phụ thuộc vào thứ chỉ có ở pha sau.

## 3. CHK-S2-10: BR đã mô tả đủ trường hợp biên

Xác định loại của từng BR (một BR có thể thuộc nhiều loại), rồi đối chiếu danh mục trường hợp biên.
Gắn cờ khi một trường hợp áp dụng được mà BR, bảng BR liên quan hay điểm mở đều không nhắc tới:

| Loại rule | Trường hợp biên |
|---|---|
| Mọi rule (dữ liệu vào) | Thiếu, sai định dạng, ngoài miền; rỗng, âm, bằng 0; dữ liệu lỗi đi đâu |
| Tính toán | Thứ tự phép tính; làm tròn; đơn vị; chia cho 0; tràn số; ranh giới bậc thang |
| Kiểm tra, ngưỡng | Toán tử so sánh rõ; giá trị đúng ngưỡng; quan hệ giữa các ngưỡng; thiếu cấu hình |
| Phê duyệt, phân quyền | Người tạo tự duyệt; cấp duyệt; ủy quyền hết hạn; từ chối; xử lý đồng thời; lưu vết |
| Vòng đời, trạng thái | Chuyển trạng thái không hợp lệ; trạng thái cuối; hủy, hoàn tác; hiệu lực theo ngày |
| Thời gian, chu kỳ | Múi giờ; ngày làm việc, ngày nghỉ; thao tác sát mốc chốt; tháng 28 đến 31 ngày; đổi tham số giữa chu kỳ |
| Sự kiện, tích hợp | Trùng; sai thứ tự, đến muộn; đảo, hủy; mất kết nối, thời gian chờ; khởi động lại |
| Đối soát, báo cáo | Dung sai; xử lý chênh lệch; dữ liệu đến sau khi chốt; chạy lại kỳ cũ |
| Cảnh báo, thông báo | Chống lặp; tăng, giảm mức; gửi thất bại |
| Theo pha | Hành vi khác nhau giữa các pha chưa được nêu |

Gắn cờ thêm khi:

- KHI và THÌ không khớp ví dụ số hay lưu đồ (toán tử so ngưỡng, đơn vị, dấu).
- Một quyết định trong lưu đồ thiếu nhánh, hoặc một nhánh không có BR hay bước tương ứng.
- Giá trị tự đề xuất (toán tử, mặc định, làm tròn) không ghi `(đề xuất)` và không có điểm mở.

## 4. Đọc thân tài liệu

Đọc hết văn bản, không chỉ các bảng. Các lỗi sau thường chỉ thấy khi đọc liền mạch; gắn cờ dưới mã
FR hoặc BR gần nhất:

- Câu mang giọng ghi chú soạn thảo lọt vào đặc tả ("SRS chỉ quy định ...", "chưa quy định").
- Tham chiếu mục sai so với đánh số thực tế.
- Bảng diễn giải luồng: bước thành công trỏ vào bước báo lỗi, bước không ai trỏ tới, hai nhánh hội
  tụ mà không có điều kiện, tác nhân sai.
- Dữ liệu không nhất quán giữa bảng trường của màn hình, BR và ví dụ (định dạng ngày, độ dài, kiểu).
- Thiếu luồng: hủy ngang, hết thời gian chờ, thử lại, xử lý trùng; chức năng tạo có duyệt mà chức
  năng hủy không đối xứng; mục tiêu báo cáo của BRD không có FR tương ứng.

## 5. Cách viết một điểm gắn cờ

- Một điểm một vấn đề; nêu mã, vị trí, vấn đề cụ thể, đề xuất sửa.
- Nêu sự kiện kiểm được, không nêu cảm nhận. Không viết "chưa rõ ràng" mà nêu thiếu điều gì.
- Vấn đề cần người dùng quyết định (đổi phạm vi, chọn phương án) thì đề xuất đưa vào điểm mở, không
  tự chọn thay.
- Không gắn cờ văn phong khi câu đã đúng một ý và kiểm chứng được.
