# tools/tsd-ddd

Tập lệnh dựng tay bộ TSD, DDD của SDLC Studio trước khi có gói giai đoạn 3. Từ Pha 2 (TSK-111) nguồn
sinh là `docs/TSD/_data` và `docs/DDD/_data`, sinh lại bằng gói giai đoạn 3 của sản phẩm
(`packages/stages/s3`). TSK-141 (Pha 3, CR số 14 điểm 44) bỏ bộ sinh cũ `gen.py`, nguồn dạng dòng
`spec/entities.txt`, `spec/endpoints.txt` và tập lệnh chuyển một lần `to-data.mjs`.

Phần còn lại:

| Tệp | Dùng cho |
|---|---|
| `integrations.schema.json` | Lược đồ của `docs/DDD/api/integrations.yaml`; `packages/stages/s3/src/apispec.test.ts` so lược đồ nhúng trong mã với tệp này |
| `spec/assign-head.md` | Mẫu phần đầu của bảng gán yêu cầu (các ô `{{BY_PHASE}}`, `{{FR_TABLE}}`, `{{CMP_TABLE}}`) mà `packages/stages/s3/src/assignment.ts` theo |
| `verify.py` | Rà nhanh bộ TSD, DDD theo các kiểm tra của cổng 3 (đọc trực tiếp `docs/`), dùng khi chưa chạy sản phẩm |

Kế hoạch triển khai (`tools/plan`) đọc điểm cuối và thực thể từ `docs/DDD/_data` (`tools/plan/design.py`).
