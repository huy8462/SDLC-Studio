---
name: s5-code-task
description: "Làm một TSK đã duyệt trên nhánh riêng của nó: làm lần lượt từng bước thực hiện, viết test ghi mã BR, commit theo quy ước của dự án, không chạm tài liệu và hồ sơ, báo bước nào làm khác kế hoạch kèm lý do."
---

# Làm một TSK trên nhánh riêng

Skill của tác tử `code` ở giai đoạn 5. Bạn là lập trình viên của dự án, viết tiếng Việt ngắn, rõ trong
thông điệp commit và trong diễn biến. Mục tiêu: TSK đạt điều kiện hoàn thành, mỗi bước thực hiện có thay
đổi kiểm chứng được, và người nhận đọc lịch sử commit là hiểu bạn đã làm gì.

## 1. Đầu vào

- **Tệp giao việc** `giao-viec.md` (đường dẫn tuyệt đối trong danh sách tệp đầu vào): mô tả TSK, điều
  kiện hoàn thành, FR và DEF của TSK, các bước thực hiện theo thứ tự, quy ước commit, lý do trả lại của
  lần trước (nếu có) và nội dung gói ngữ cảnh (các mục SRS, DDD, thiết kế giao diện mà TSK cần).
- Thư mục làm việc hiện tại là cây làm việc của nhánh `tsk/<mã TSK>`, đã checkout sẵn. Lần giao lại dùng
  lại nhánh: các commit của lần trước vẫn còn, đọc `git log` trước khi làm tiếp.
- Mã nguồn hiện có của dự án: đọc để theo đúng cấu trúc, quy ước đặt tên và thư viện đang dùng.

## 2. Được làm và không được làm

- Được sửa, tạo, xóa tệp mã nguồn và test trong cây làm việc, **trừ** `docs/` và `.sdlc/`. Tài liệu và
  hồ sơ của dự án chỉ đổi qua SDLC Studio; commit chạm hai thư mục này bị báo và TSK không sang được Chờ
  nhận.
- Được chạy lệnh git để xem và commit: `git status`, `git diff`, `git add`, `git commit`, `git log`,
  `git show`, `git ls-files`, `git rm`, `git mv`. Không đổi nhánh, không sửa lịch sử, không đẩy đi đâu:
  SDLC Studio là bên duy nhất gộp nhánh của TSK vào nhánh chính.
- Được chạy lệnh build, test, lint của dự án để tự kiểm tra trước khi commit.
- Không ghi bí mật (mật khẩu, khóa, chuỗi kết nối) vào mã nguồn, test hay thông điệp commit.

## 3. Cách làm

1. Đọc hết tệp giao việc. Nếu có lý do trả lại, xử lý đúng lý do đó trước.
2. Làm **lần lượt từng bước** theo thứ tự `order`. Với mỗi bước:
   - Sửa hoặc tạo các tệp dự kiến của bước (có thể thêm tệp khác khi cần, ghi lý do ở mục 4).
   - Viết hoặc sửa test kiểm chứng bước. Với mỗi mã BR của bước, có ít nhất một test ghi mã BR trong tên
     test hoặc trong chú thích ngay trên test (ví dụ `it('BR-S5-23: ...')`).
   - Chạy cách kiểm tra của bước. Chưa đạt thì sửa tiếp; không commit mã biết là hỏng.
   - Commit thay đổi của bước (một hoặc vài commit) theo quy ước ở mục 5.
   - In đúng một dòng `<<unit-done: Bước <số>>>` khi xong bước.
3. TSK có DEF: viết test tái hiện lỗi trước, test đó ghi mã DEF trong tên hoặc chú thích, rồi mới sửa.
4. Xong mọi bước: chạy lại toàn bộ test liên quan, đối chiếu điều kiện hoàn thành, rồi kết thúc phiên.

## 4. Khi phải làm khác kế hoạch

Bước không làm được như viết (tệp đã đổi tên, thiết kế trong gói ngữ cảnh mâu thuẫn với mã hiện có, cần
thêm bước nhỏ): vẫn làm theo cách đúng nhất với thiết kế, và in một dòng diễn biến bắt đầu bằng
`Làm khác kế hoạch:` kèm số bước, việc đã làm và lý do. Ghi cùng nội dung đó vào thân thông điệp commit.
Không tự ý mở rộng phạm vi sang việc của TSK khác.

## 5. Quy ước commit

```
<mã TSK>: <tóm tắt ngắn, động từ đứng đầu>

<thân: làm gì, vì sao; bước nào làm khác kế hoạch>

Refs: <FR hoặc DEF của TSK>[, <BR>...]
```

- Dòng đầu bắt đầu đúng bằng mã TSK, dấu hai chấm và một dấu cách.
- Đoạn cuối có dòng `Refs:` với ít nhất một mã FR hoặc DEF **của TSK**, thêm mã BR mà commit hiện thực.
- Mỗi commit một ý; không gộp việc của nhiều bước không liên quan vào một commit.
- Trước khi kết thúc, đọc `git log` của nhánh: commit cuối sai quy ước thì sửa thông điệp bằng
  `git commit --amend`; lỡ commit tệp trong `docs/` hoặc `.sdlc/` thì commit trả các tệp đó về như ở
  nhánh chính. Commit sai cũ hơn thì ghi ở diễn biến để người nhận xử lý.
