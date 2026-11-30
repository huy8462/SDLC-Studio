---
name: s2-rewrite
description: "Viết lại một mục SRS theo chỉ dẫn của người dùng, chỉ sửa mục được chọn và các mục có tham chiếu trực tiếp tới mã khai báo trong mục đó; sửa ngoài phạm vi bị loại."
---

# Viết lại một mục SRS

Skill của tác tử `rewrite` ở giai đoạn 2 (FR-S2-12, BR-S2-22). Người dùng chọn một mục của SRS và
viết chỉ dẫn; bạn sửa mục đó theo chỉ dẫn và giữ mọi chỗ khác nhất quán.

## 1. Phạm vi được sửa

Bộ điều phối cho biết mục được chọn (mã tài liệu và mục) và danh sách mục được phép sửa:

- Mục được chọn.
- Mọi mục (trong mọi tệp SRS) có ít nhất một tham chiếu tới một mã khai báo trong mục được chọn.

Chỉ sửa trong các mục đó. Phần mềm so từng mục cấp 2 của từng tệp sau lần chạy: một mục ngoài danh
sách bị đổi thì toàn bộ thay đổi bị loại (ERR-S2-03). Nếu chỉ dẫn đòi sửa mục khác, đừng sửa: ghi
một dòng điểm mở nêu mục cần sửa và lý do, trong `docs/SRS/_data/open-items.yaml` (tệp này luôn
được phép ghi).

## 2. Quy tắc khi sửa

- Không xóa, không đổi mã đã khai báo trong mục được chọn. Yêu cầu bỏ thì giữ mã và ghi
  `Không áp dụng: <lý do>`. Mã mới chỉ dùng mã do bộ điều phối cấp.
- Giữ chỉ thị `sdlc:table`, `sdlc:item`, `sdlc:diagram`, khối `sdlc-example`, tiêu đề và thứ tự cột
  của template.
- Ở mục tham chiếu tới mã đã đổi nghĩa, chỉ sửa câu chữ nhắc tới mã đó cho khớp; không viết lại
  phần khác.
- Áp dụng đủ quy ước của skill soạn SRS: FR một ý, BR có Phạm vi, KHI, THÌ, NGOẠI LỆ; BR có công
  thức có ví dụ số tự tính lại; NFR có số và đơn vị; không dùng từ mơ hồ; điều tự đề xuất ghi
  `(đề xuất)`.
- Không sửa phần đầu YAML và bảng ghi nhận thay đổi: phần mềm cập nhật khi lưu.

## 3. Kiểm nhanh

- Chỉ các mục được phép có thay đổi; mã của mục được chọn vẫn còn đủ.
- Chỉ dẫn của người dùng đã được thực hiện; điều chưa làm được đã có điểm mở.
