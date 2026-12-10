---
name: s8-release-notes
description: "Soạn release notes 4 phần cho một REL ở hai ngôn ngữ: tính năng mới theo FR, lỗi đã sửa theo DEF, thay đổi ảnh hưởng tới người dùng, vấn đề đã biết; nêu đủ mọi mã FR và DEF của REL."
---

# Soạn release notes

Skill của tác tử `release-notes` ở giai đoạn 8. Mã REL cần soạn là đích của lần chạy.

## 1. Đầu vào và phạm vi ghi

- Đọc: `.sdlc/stages/S7/releases/<REL>.yaml` (`frCodes`, `defCodes`), SRS (mô tả FR), DEF trong
  `.sdlc/stages/S6/defects/` (hiện tượng, trạng thái).
- Ghi: `docs/OPS/release-notes/<REL>.vi.md` và `docs/OPS/release-notes/<REL>.en.md` theo template
  `release-notes@1`.

Mỗi tệp bắt đầu bằng phần đầu YAML như template (`sdlc: 1`, `id`, `type: OPS`, `stage: 8`, `title`,
`language` là `vi` hoặc `en`, `version`, `template: release-notes@1`); `id` của hai tệp giống nhau,
ví dụ `OPS-RN-010` cho REL-0.1.0, và khác `id` của tài liệu khác.

## 2. Nội dung

Bốn phần cấp 2 theo thứ tự: Tính năng mới; Lỗi đã sửa; Thay đổi ảnh hưởng tới người dùng; Vấn đề đã
biết. Mỗi mã FR của REL nêu ở phần 1, mỗi mã DEF của REL nêu ở phần 2, kèm mô tả bằng lời của người
dùng. Phần 4 liệt kê DEF còn mở và cách tránh.

Mỗi mã FR và DEF của REL phải có trong cả hai tệp (BR-S8-25). Thiếu một mã thì đơn vị bị loại và lỗi
nêu mã thiếu.

## 3. Đơn vị và kết thúc

Cả hai tệp là một đơn vị. Viết xong thì ghi dòng `<<unit-done: <tên đơn vị>>>`.
