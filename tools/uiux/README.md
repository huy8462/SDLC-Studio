# tools/uiux: bộ sinh prototype của giai đoạn 4

Công cụ tạm để dựng và kiểm tra sản phẩm của giai đoạn 4 trong `docs/UIUX/` khi SDLC Studio chưa có mã nguồn. Từ giai đoạn 5, thành phần CMP-24 (`packages/stages/s4`) thay thế bộ này.

## Tệp

| Tệp | Việc |
|---|---|
| `srs.py` | Đọc `docs/SRS/*.md`: danh mục SCR, bảng trường, bảng ERR, danh sách UC, mức phân quyền |
| `ui.py` | Hàm dựng HTML cho các thành phần dùng lại; đăng ký chuỗi giao diện |
| `screens/*.py` | Thiết kế của 77 SCR, mỗi SCR một hàm |
| `flows.py` | 67 luồng màn hình, mỗi UC một luồng |
| `gen.py` | Sinh `prototype/`, `tokens.css`, `screens.yaml`, `flows.yaml`, `strings.json`, `strings.en.js`, `proposed-fields.json` |
| `verify.py` | Kiểm tra tĩnh: CHK-S4-01, 02, 03, 05, 10, 11, cấu trúc luồng của CHK-S4-04 và độ phủ tiếng Anh (NFR-05) |
| `capture.js` | Mở từng trang bằng Chromium: chụp ảnh, chạy axe-core (CHK-S4-06), bấm từng luồng (CHK-S4-04) |
| `i18n/` | Bản dịch tiếng Anh theo lô (`en-*.txt`) và `merge.py` để gộp vào `strings.json` |

## Chạy

Cần Python 3.10 trở lên. `capture.js` cần Node, Playwright có Chromium và gói `axe-core`.

```
python3 tools/uiux/gen.py
python3 tools/uiux/verify.py
node tools/uiux/capture.js --axe node_modules/axe-core/axe.min.js --out .sdlc/stages/S4 --shots default --commit <mã commit ngắn>
```

`--shots` nhận `default` (trạng thái mặc định), `all` (mọi trạng thái) hoặc `none`. `capture.js` trả mã thoát 1 khi có vi phạm khả năng truy cập mức critical, serious hoặc có luồng không bấm được.

## Sửa một màn hình

1. Sửa hàm của SCR trong `screens/`.
2. Chuỗi mới: thêm bản tiếng Anh vào `docs/UIUX/strings.json` (khóa là chuỗi tiếng Việt). `gen.py` giữ lại các bản dịch đã có.
3. Chạy `gen.py`, `verify.py`, rồi `capture.js`.

Không sửa tay các tệp trong `docs/UIUX/prototype/`, `screens.yaml`, `flows.yaml`: chúng được sinh lại mỗi lần chạy. `tokens.json` và `strings.json` là tệp nguồn, sửa trực tiếp.
