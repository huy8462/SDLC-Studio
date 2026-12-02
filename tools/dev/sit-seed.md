# Dữ liệu mẫu DA-MAU cho SIT và UAT (TSK-147)

Bộ dựng `tools/dev/sit-seed.mjs` đưa hệ thống được kiểm thử (một phiên `sdlc serve` riêng, xem
`sit-env.mjs`) về một trong 7 trạng thái chuẩn. Điều kiện trước của từng TC Bắt buộc và từng UC trong
phạm vi UAT của Pha 4 được gom về các trạng thái này trong `sit-seed-states.yaml` (sinh bằng
`node tools/dev/sit-seed.mjs --write-map`; quy tắc ở hàm `stateOf`, `ucStateOf`).

| Trạng thái | Nội dung | Cách dựng |
|---|---|---|
| S0 | Bản cài đặt đã thiết lập lần đầu, chưa có DA-MAU; thư mục kiểm thử (`repo-da-mau`, `repo-moi-1` đến `repo-moi-7` là repo trống, `thu-muc-thuong`, `repo-chi-doc` chỉ đọc); dự án DA-KHAC gắn với `repo-da-khac` | API `createProject` |
| S1 | DA-MAU vừa tạo, giai đoạn 1 đang soạn; người dùng mẫu A đến F | API `createProject`, `addUser`, `assignRoles` |
| S2 đến S6 | DA-MAU ở giai đoạn n, cổng 1 đến n-1 Đã ký | Repo lấy từ lịch sử dự án mẫu SDLC-STUDIO (buổi test Windows Pha 3) tại commit ký cổng n-1, một commit đổi mã dự án thành DA-MAU và thêm người dùng A; rồi API `createProject` (đăng ký), `addUser`, `assignRoles` |

Lịch sử dự án mẫu không có commit nào mà cổng 3 Đã ký còn cổng 4 chưa ký (lần ký cổng 3 có hiệu lực là
sau lần ký cổng 4), nên S4 và S5 dùng cùng commit: cổng 4 cũng Đã ký ở S4.

## Người dùng

SDLC Studio chạy với một người dùng cục bộ cho mỗi bản cài đặt; người dùng khác là bản ghi trong
`users.yaml` của dự án. Người dùng cục bộ của hệ thống được kiểm thử là người dùng mẫu A (đủ quyền và mọi
vai trò ký). TC cần góc nhìn của người dùng B, C (thiếu quyền, chỉ một vai trò ký) đổi phân vai của
người dùng cục bộ bằng `assignRoles` ở bước chuẩn bị của kịch bản, rồi trả lại như cũ.

## Chạy

```
node tools/dev/sit-env.mjs --port 4690 --name sit-studio            # cửa sổ 1, giữ chạy
node tools/dev/sit-seed.mjs --url http://127.0.0.1:4690 --stage 6 \
  --sample <du-an-p3.bundle hoặc repo dự án mẫu> [--dir <thư mục kiểm thử>]
```

Phiên đăng nhập đọc từ kho bí mật (`sdlc-studio/environment/sit-studio`, do `sit-env.mjs` ghi) hoặc
biến môi trường `SDLC_STUDIO_COOKIE`. Dựng lại: dừng `sit-env.mjs` (thư mục dữ liệu tạm bị xóa), chạy lại
hai lệnh. Trên máy đám mây ngày 02/12/2026: S6 dựng trong khoảng 8 giây, S1 khoảng 2 giây.
