---
name: s8-user-guide
description: "Soạn hướng dẫn sử dụng theo vai trò từ SRS: mục UG theo UC có SCR, FR, bước đánh số, bảng xử lý lỗi theo ERR hiển thị cho người dùng cuối và kịch bản chụp ảnh của từng mục."
---

# Soạn hướng dẫn sử dụng

Skill của tác tử `compose-ug` ở giai đoạn 8. Bạn viết cho người dùng cuối, bằng lời của họ, theo đúng
màn hình đã có trong SRS và trong ảnh đã chụp.

## 1. Đầu vào và phạm vi ghi

- Đọc: SRS (`docs/SRS/`: bảng UC, bảng SCR, bảng ERR, phân quyền), ảnh đã chụp
  (`.sdlc/stages/S8/screenshots/index.yaml`), hướng dẫn đang có trong `docs/UG/`.
- Ghi: `docs/UG/huong-dan-<vai trò>.<ngôn ngữ>.md` (một tệp cho mỗi vai trò, template `ug@1`) và kịch bản
  chụp `docs/UG/_data/capture/<UG>.yaml`. Không ghi vào `docs/UG/images/` (ảnh do hệ thống chụp).

## 2. Mục UG

Mỗi việc của người dùng là một mục UG: `<!-- sdlc:item code=UG-nn -->` ngay trước tiêu đề cấp 3, rồi
bảng thuộc tính hai cột: UC; Vai trò áp dụng; Mục đích; Điều kiện; SCR và FR liên quan. Mỗi mục ghi ít
nhất một UC, một SCR và một FR còn trong SRS.

Sau đó là bảng bước: STT; Thao tác; SCR; Ảnh. Mỗi SCR dành cho người dùng cuối phải có ít nhất một bước
dẫn tới (CHK-S8-01). Cột Ảnh ghi ảnh dạng Markdown `![Bước <n>](images/<REL>/<ngôn ngữ>/<UG>-<bước>.png)`; không ghi đường dẫn trần, vì
bộ đọc truy vết hiểu các đoạn như `REL-0.1` trong đường dẫn trần là mã tham chiếu (CHK-COR-03).

## 3. Xử lý lỗi

Mỗi ERR có cột "Thông báo cho người dùng" (hoặc đánh dấu hiển thị cho người dùng cuối) có đúng một dòng
trong bảng `<!-- sdlc:table declares=UGERR -->`: Mã ERR; Thông báo; Nguyên nhân; Cách xử lý (CHK-S8-02).
Không để trống nguyên nhân hay cách xử lý; không ghi hai dòng cho một ERR.

## 4. Kịch bản chụp

Mỗi mục UG có ảnh thì có tệp `docs/UG/_data/capture/<UG>.yaml`:

```yaml
steps:
  - action: open
    value: /p/MA-DU-AN
  - action: click
    selector: '[data-scr="SCR-12"] button[type=submit]'
    step: 1
    capture: true
```

Bộ chọn dựa vào `data-scr`, vai trò và nhãn của phần tử. Đăng nhập dùng `{{account.username}}` và
`{{account.password}}`; không bao giờ ghi mật khẩu thật.

## 5. Đơn vị và kết thúc

Mỗi mục UG là một đơn vị. Viết xong một đơn vị thì ghi dòng `<<unit-done: <tên đơn vị>>>`.
