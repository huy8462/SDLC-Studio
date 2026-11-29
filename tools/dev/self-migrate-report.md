# Báo cáo chạy thử `sdlc migrate` và `sdlc check` trên repo SDLC Studio (TSK-012, chạy lại sau CR số 7)

| Thuộc tính | Giá trị |
|---|---|
| Ngày chạy | 29/11/2026 |
| Nơi chạy | Một bản sao (`git clone`) của repo tại commit của CR số 7; repo thật chưa bị đổi |
| Lệnh | `sdlc migrate . --dry-run`, `sdlc migrate .`, `sdlc migrate .` (lần hai), `sdlc check . --format json` |
| Lần chạy trước | Tại commit TSK-011 (`5789202`), trước CR số 7: 355 vi phạm. Sáu điểm cần quyết định của lần đó đã được chủ sản phẩm duyệt ngày 29/11/2026 và ghi ở [CR số 7](../../docs/CR/CR-007-ket-qua-chay-thu-m02-kho-tai-lieu-truy-vet.md) |
| Việc còn lại | Xem mục 5. Chủ sản phẩm chạy `sdlc migrate` trên repo thật trong một commit riêng (theo TSK-012) |

## 1. Kết quả chuyển đổi

| Chỉ số | Giá trị |
|---|---|
| Tệp `.md` trong `docs/` | 49 |
| Tệp đã chuyển | 34 (10 BRD, 10 SRS, 3 TSD, 10 DDD, 1 UIUX) |
| Tệp được đổi tên thành `.vi.md` | 33, giữ tên cũ (`docs/UIUX/uiux.vi.md` đã có hậu tố) |
| Tệp bỏ qua | 15: 5 README (không có bảng thuộc tính), 5 tệp `docs/PLAN`, 5 tệp `docs/CR` (thư mục ngoài sổ loại tài liệu) |
| Liên kết được sửa sang tên mới | 135 liên kết ở 37 tệp (33 tệp đã chuyển và 4 README); 111 dòng thay đổi, chỉ ở phần địa chỉ liên kết |
| Dòng chèn thêm | 439 (phần đầu YAML và dòng chỉ thị) |
| Số commit tạo ra | 1, có dòng cuối `Sdlc-Action: migrate.format`, ghi 38 tệp |
| Chạy lần hai | "Không có gì để chuyển", không tạo commit |
| Kiểm nội dung | Bỏ phần đầu YAML và dòng chỉ thị thì 34 tệp trùng bản gốc từng ký tự trước bước sửa liên kết (test `migrate.test.ts`) |

Bảng trong danh sách cần người quyết định (27 dòng):

- 17 bảng tra, không nhận chỉ thị vì mọi mã đã có nơi khai báo ở tài liệu của giai đoạn sớm hơn: bảng CHK ở SRS-00 đến SRS-08 và ở DDD-00, DDD-02 đến DDD-08. Nơi khai báo của 102 mã CHK là bộ BRD.
- 2 bảng lặp một phần, vẫn nhận chỉ thị: bảng BR ở SRS-00 dòng 359 (2 trong 9 mã đã khai báo ở BRD-00) và bảng NFR ở SRS tổng quan dòng 331 (8 trong 20 mã đã khai báo ở BRD tổng quan).
- 8 bảng như lần chạy trước: danh mục loại mã ở BRD-00 dòng 82; các bảng mã VD, GD, RR, SYS, TR (không có trong sổ loại mã) ở BRD tổng quan dòng 78, 362, 388, DDD tổng quan, SRS tổng quan dòng 184, 419; bảng CHK-S1 ở DDD-01 dòng 351 có dòng lệch số cột.

## 2. Chỉ mục sau khi chuyển

Dựng chỉ mục và kiểm tra cho 34 tệp và 111 tệp task mất khoảng 1,8 giây trên máy cloud (chưa dùng bộ đệm).

| Loại mã | Số mã khai báo |
|---|---|
| BO | 8 |
| BRQ | 194 |
| FR | 219 |
| NFR | 20 |
| BR | 105 |
| UC | 68 |
| SCR | 77 |
| API | 13 |
| ERR | 82 |
| CHK | 102 |
| ADR | 23 |
| CMP | 28 |
| TSK | 111 (nạp từ `.sdlc/stages/S5/tasks`) |
| Tổng | 1.050 mã, 1.060 vị trí khai báo |

Tham chiếu: 9.231. Liên kết: 1.781. Mỗi mã có tài liệu hoặc tệp YAML, mục và dòng khai báo.

## 3. Tỷ lệ phủ theo BR-COR-21

| Tầng trên | Tầng dưới | Số mã | Đã phủ | Tỷ lệ |
|---|---|---|---|---|
| BO | BRQ | 8 | 8 | 100,0 % |
| BRQ | FR, NFR | 194 | 154 | 79,3 % |
| FR | BR | 219 | 41 | 18,7 % |
| FR | SCR | 219 | 184 | 84,0 % |
| FR | API | 219 | 9 | 4,1 % |
| BR | TC | 105 | 0 | 0,0 % |
| SCR | TC | 77 | 0 | 0,0 % |
| API | TC | 13 | 0 | 0,0 % |
| SCR | UG | 77 | 0 | 0,0 % |
| TC đến DEF, TC đến REL, REL đến OPS | | 0 | 0 | Không áp dụng |

Các tầng TC, UG chưa có tài liệu nên tỷ lệ bằng 0 là đúng với hiện trạng.

## 4. Vi phạm: 142 (lần trước 355)

| Loại | Kiểm tra | Lần trước | Lần này | Thành phần lần này |
|---|---|---|---|---|
| Mã sai định dạng | CHK-COR-01 | 0 | 0 | |
| Mã trùng | CHK-COR-02 | 204 | 10 | NFR 8, BR 2 |
| Tham chiếu tới mã không tồn tại | CHK-COR-03 | 37 | 18 | UG 7, FR 5, OPS 3, BR 1, REL 1, CR 1 |
| Mã mồ côi | CHK-COR-04 | 114 | 114 | BR 61, CMP 28, NFR 20, API 5 |

Phần đã hết nhờ CR số 7: 194 vị trí trùng của mã CHK (một nơi khai báo cho mỗi mã); 8 tham chiếu tới ba số SCR để dành (khoảng chỉ mở ra mã có khai báo); 11 tham chiếu tới mã TSK (bộ chuyển nạp mã TSK). Cả 111 mã TSK đều có liên kết tới FR và CMP nên không có TSK mồ côi.

### 4.1. Mã trùng (10)

- **NFR-01 đến NFR-08.** Khai báo ở cả BRD tổng quan và SRS tổng quan (dòng 344 đến 351), trong bảng NFR có thêm 12 mã chỉ SRS có.
- **BR-COR-01, BR-COR-04.** Khai báo ở cả BRD-00 và SRS-00 (dòng 381, 382).

### 4.2. Tham chiếu tới mã không tồn tại (18)

- **Mã ví dụ trong văn bản (17 chỗ).** FR-BAL-03, FR-BAL-04, BR-BAL-02 (BRD-00 dòng 67, SRS-02 dòng 171); OPS-05, OPS-06, UG-03, UG-05, UG-07, FR-ORD-03, REL-1.1 (SRS-08 dòng 165 đến 170, DDD-08 dòng 227).
- **CR-004 (1 chỗ, TSD dòng 530).** Mã CR chưa có bộ chuyển: CR hiện nằm ở `docs/CR` chứ chưa ở `.sdlc/cr` (thuộc CMP-10).

### 4.3. Mã mồ côi (114)

- **BR, 61 mã.** Dòng khai báo BR không dẫn FR, và cũng không có FR nào dẫn tới chúng. 40 mã nằm ở bộ BRD (BR mức nghiệp vụ) và 21 mã ở bộ SRS.
- **CMP, 28 mã.** Bảng thành phần ở TSD không có cột FR hoặc NFR; quan hệ CMP với FR nằm ở `TSD-gan-yeu-cau`, trong bảng có cột đầu "CMP" và "FR" nên không phải bảng khai báo và không tạo liên kết. Liên kết từ TSK tới CMP không tính vì CMP cần liên kết lên FR hoặc NFR.
- **NFR, 20 mã.** Dòng khai báo NFR không dẫn BRQ hoặc BO.
- **API, 5 mã.** Dòng khai báo ở SRS tổng quan không dẫn FR.

## 5. Việc còn lại

| STT | Việc | Ghi chú |
|---|---|---|
| 1 | Sửa nội dung cho 142 vi phạm còn lại | Cần quyết định từng mã, làm bằng một yêu cầu thay đổi riêng trên BRD, SRS, TSD (mục 3 của CR số 7): bổ sung mã nguồn cho 114 mã mồ côi; chọn nơi khai báo cho NFR-01 đến 08, BR-COR-01, BR-COR-04; đặt 17 mã ví dụ trong dấu huyền |
| 2 | Chạy `sdlc migrate` trên repo thật | Trong cùng commit hoặc commit kế tiếp phải sửa tên tệp trong `tools/tsd-ddd/gen.py`, `tools/tsd-ddd/verify.py`, `tools/tsd-ddd/spec/`, `tools/plan/gen.py`, `tools/plan/spec/`: các tập lệnh sinh tài liệu này đang ghi và đọc tên tệp cũ (`.md`), `sdlc migrate` không sửa tập lệnh |
| 3 | Bộ chuyển của mã CR, DEF, REL | Làm cùng CMP-10 và gói giai đoạn 6, 7 theo kế hoạch |

## 6. Cách chạy lại

```bash
git clone . ../sdlc-studio-thu && cd ../sdlc-studio-thu
npx --no-install sdlc migrate . --dry-run
npx --no-install sdlc migrate .
npx --no-install sdlc check . --format json
```
