# Báo cáo hiệu năng kiểm tra truy vết của Pha 0

TSK-031; NFR-10 (chờ xác nhận, Open item 25); rủi ro 4 ở mục 13 của TSD.

## Cách đo

- Bộ dữ liệu: `node tools/dev/gen-perf-repo.mjs <thư mục>` sinh repo git có đúng 5.000 mã (50 BO,
  450 BRQ, 1.600 FR, 2.000 BR, 500 SCR, 400 UC) và 20.000 liên kết chia trong 60 tệp nguồn; sinh
  tất định, 0 vi phạm.
- Đo: `npm run build`, rồi `node tools/dev/bench-trace.mjs 10`. Mỗi con số đo 10 lần; P95 lấy theo
  hạng gần nhất, với 10 lần là lần chậm nhất.
  1. Dựng lại toàn bộ: `checkTrace` không có bộ đệm (đọc, phân tích 60 tệp, dựng chỉ mục, kiểm).
  2. Sau một lần lưu: sửa một tệp, commit, `checkTrace` với bộ đệm đĩa đã ấm; tập lệnh kiểm chỉ
     đúng 1 tệp được phân tích lại.
  3. Cả lệnh: `node packages/cli/dist/main.js check <repo> --format json`, gồm thời gian khởi động
     Node.js.
- Tập lệnh thoát mã 1 nếu một P95 vượt ngưỡng.

## Kết quả

### Máy đám mây của phiên phát triển (29/11/2026)

Máy: Linux 6.18, 4 nhân Intel Xeon 2,10 GHz, RAM 16 GB, Node.js 22.23 (máy này chưa có Node.js 24;
số đo chỉ để tham khảo).

| Phép đo | P50 | P95 | Ngưỡng | Kết quả |
|---|---|---|---|---|
| Dựng lại toàn bộ chỉ mục và kiểm tra | 0,46 giây | 0,55 giây | 10,00 giây | Đạt |
| Sau một lần lưu (bộ đệm ấm, 1 tệp đổi) | 0,10 giây | 0,12 giây | 2,00 giây | Đạt |
| Cả lệnh `sdlc check` | 0,94 giây | 1,11 giây | 30,00 giây | Đạt |

### Máy chủ sản phẩm (Windows)

Đo trong bước kiểm thử cuối Pha 0 (TSK-033), 29/11/2026. Máy Windows của chủ sản phẩm, Node.js
24.21, git 2.55.

| Phép đo | P50 | P95 | Ngưỡng | Kết quả |
|---|---|---|---|---|
| Dựng lại toàn bộ chỉ mục và kiểm tra | 2,16 giây | 2,69 giây | 10,00 giây | Đạt |
| Sau một lần lưu (bộ đệm ấm, 1 tệp đổi) | 1,10 giây | 1,18 giây | 2,00 giây | Đạt |
| Cả lệnh `sdlc check` | 7,21 giây | 8,89 giây | 30,00 giây | Đạt |

Trên Windows mỗi lệnh git chậm hơn nhiều so với Linux nên số đo cao hơn máy đám mây 5 đến 10 lần,
nhưng vẫn dưới ngưỡng ít nhất 1,7 lần (phép đo sau một lần lưu sát ngưỡng nhất).

## Kết luận

Cả ba P95 đạt trên cả hai máy. Không cần mở ADR thay ADR-004 (repo git là nguồn duy nhất, chỉ mục
dựng lại được, không dùng cơ sở dữ liệu). Phép đo sau một lần lưu trên Windows (P95 1,18 giây, ngưỡng
2 giây) là chỗ cần theo dõi ở Pha 1 khi repo lớn dần.
