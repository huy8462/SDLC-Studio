# Báo cáo chạy thử `sdlc migrate` và `sdlc check` trên repo SDLC Studio (TSK-012)

| Thuộc tính | Giá trị |
|---|---|
| Ngày chạy | 29/11/2026 |
| Nơi chạy | Một bản sao (`git clone`) của repo tại commit TSK-011 (`5789202`); repo thật chưa bị đổi |
| Lệnh | `sdlc migrate . --dry-run`, `sdlc migrate .`, `sdlc migrate .` (lần hai), `sdlc check . --format json` |
| Việc còn lại | Chủ sản phẩm xem danh sách ở mục 4 và 5, quyết định bằng yêu cầu thay đổi, rồi chạy `sdlc migrate` trên repo thật trong một commit riêng (theo TSK-012) |

## 1. Kết quả chuyển đổi

| Chỉ số | Giá trị |
|---|---|
| Tệp `.md` trong `docs/` | 48 |
| Tệp đã chuyển | 34 (10 BRD, 10 SRS, 3 TSD, 10 DDD, 1 UIUX) |
| Tệp được đổi tên thành `.vi.md` | 33 (`docs/UIUX/uiux.vi.md` đã có hậu tố) |
| Tệp bỏ qua | 14: 5 README (không có bảng thuộc tính), 5 tệp `docs/PLAN`, 4 tệp `docs/CR` (thư mục không thuộc sổ loại tài liệu) |
| Dòng chèn thêm | 456 (phần đầu YAML và dòng chỉ thị); không có dòng nào bị sửa hoặc xóa |
| Số commit tạo ra | 1, có dòng cuối `Sdlc-Action: migrate.format` |
| Chạy lần hai | "Không có gì để chuyển", không tạo commit |
| Kiểm nội dung | Bỏ phần đầu YAML và dòng chỉ thị thì 34 tệp trùng bản gốc từng ký tự (test `migrate.test.ts`) |

Bảng mà lệnh không chắc, không thêm chỉ thị (8 bảng): danh mục loại mã ở BRD-00 dòng 82; các bảng mã VD, GD, RR, SYS, TR (không có trong sổ loại mã) ở BRD tổng quan dòng 78, 362, 388, DDD tổng quan dòng 272, SRS tổng quan dòng 184, 419; bảng CHK-S1 ở DDD-01 dòng 351 có dòng lệch số cột.

## 2. Chỉ mục sau khi chuyển

Dựng chỉ mục cho 34 tệp mất khoảng 1,6 giây trên máy cloud (chưa dùng bộ đệm).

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
| Tổng | 939 mã, 1.143 vị trí khai báo |

Tham chiếu: 8.535. Liên kết: 1.360. Mỗi mã có tài liệu, mục và dòng khai báo (điều kiện hoàn thành của TSK-009).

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

## 4. Vi phạm: 355

| Loại | Kiểm tra | Số lượng | Thành phần |
|---|---|---|---|
| Mã sai định dạng | CHK-COR-01 | 0 | |
| Mã trùng | CHK-COR-02 | 204 | CHK 194, NFR 8, BR 2 |
| Tham chiếu tới mã không tồn tại | CHK-COR-03 | 37 | TSK 11, SCR 8, UG 7, FR 5, OPS 3, BR 1, REL 1, CR 1 |
| Mã mồ côi | CHK-COR-04 | 114 | BR 61, CMP 28, NFR 20, API 5 |

### 4.1. Mã trùng (204)

- **CHK, 194 vị trí.** Mỗi mã CHK có bảng cột đầu "Mã" ở ba nơi: BRD (danh sách kiểm tra của cổng), SRS (đặc tả đầy đủ) và DDD (cách thực hiện). Theo quy tắc ở mục 3.9 của DDD tổng quan, cả ba bảng đều thành bảng khai báo. Cần quyết định tài liệu nào là nơi khai báo; hai nơi còn lại bỏ chỉ thị (thành bảng tra, vẫn được kiểm tham chiếu).
- **NFR-01 đến NFR-08.** Khai báo ở cả BRD tổng quan (dòng 370 đến 377) và SRS tổng quan (dòng 344 đến 351).
- **BR-COR-01, BR-COR-04.** Khai báo ở cả BRD-00 (dòng 246, 249) và SRS-00 (dòng 381, 382).

### 4.2. Tham chiếu tới mã không tồn tại (37)

- **TSK-001, TSK-003, TSK-004 (11 chỗ) và CR-004 (1 chỗ).** Mã TSK, CR khai báo bằng tệp YAML trong `.sdlc` và nạp qua bộ chuyển của gói giai đoạn (mục 5.3 của DDD-00). Gói giai đoạn 5 chưa có bộ chuyển (thuộc Pha 3), và CR hiện nằm ở `docs/CR` chứ chưa ở `.sdlc/cr`. Đây là thiếu công cụ, không phải lỗi nội dung.
- **Mã ví dụ trong văn bản (18 chỗ).** FR-BAL-03, FR-BAL-04, BR-BAL-02 (BRD-00 dòng 67, SRS-02 dòng 171); OPS-05, OPS-06, UG-03, UG-05, UG-07, FR-ORD-03, REL-1.1 (SRS-08 dòng 165 đến 170, DDD-08 dòng 227). Đây là mã minh họa. Cách xử lý không đổi nội dung: đặt mã ví dụ trong dấu huyền để bộ đọc không coi là tham chiếu.
- **SCR-24, SCR-30, SCR-38 (8 chỗ).** Ba số này được để dành (SRS tổng quan dòng 259), không có màn hình. Vi phạm sinh ra vì văn bản dùng dạng khoảng trùm qua chúng (ví dụ "SCR-25 đến SCR-80") và mục 3.5 của DDD tổng quan quy định mở khoảng thành từng mã. Cần chọn: viết lại các khoảng trong tài liệu, hoặc đổi quy tắc để khoảng chỉ mở ra các mã có khai báo.

### 4.3. Mã mồ côi (114)

- **BR, 61 mã.** Dòng khai báo BR không dẫn FR, và cũng không có FR nào dẫn tới chúng. 40 mã nằm ở bộ BRD (BR mức nghiệp vụ) và 21 mã ở bộ SRS.
- **CMP, 28 mã.** Bảng thành phần ở TSD không có cột FR hoặc NFR; quan hệ CMP với FR nằm ở `TSD-gan-yeu-cau`, trong bảng có cột đầu "CMP" và "FR" nên không phải bảng khai báo và không tạo liên kết.
- **NFR, 20 mã.** Dòng khai báo NFR không dẫn BRQ hoặc BO.
- **API, 5 mã.** Dòng khai báo ở SRS tổng quan không dẫn FR.

## 5. Điểm cần chủ sản phẩm quyết định

| STT | Điểm | Đề xuất |
|---|---|---|
| 1 | Nơi khai báo của CHK, NFR-01 đến 08, BR-COR-01, BR-COR-04 khi một mã có bảng "Mã" ở nhiều tài liệu | Tài liệu của giai đoạn sớm nhất là nơi khai báo; `sdlc migrate` xếp các bảng lặp lại ở tài liệu sau vào danh sách "không chắc" thay vì thêm chỉ thị. Cần yêu cầu thay đổi cho mục 3.9 của DDD tổng quan |
| 2 | `docs/PLAN` và `docs/CR` nằm ngoài sổ loại tài liệu nên không được lập chỉ mục | Giữ ngoài chỉ mục ở Pha 0; khi làm gói giai đoạn 5 và CMP-10 thì quyết định lại |
| 3 | Đổi tên 33 tệp làm khoảng 136 liên kết tương đối giữa các tài liệu trỏ sai tên (`.md` thành `.vi.md`) | Cho `sdlc migrate` sửa đích của liên kết trong cùng commit. Việc này sửa nội dung (chỉ phần địa chỉ liên kết) nên cần yêu cầu thay đổi cho câu "không sửa nội dung" ở mục 3.9 |
| 4 | Tên tệp sau chuyển: giữ tên cũ thêm `.vi.md` (theo bước 1 của TSK-012) hay đổi thành `<mã tài liệu viết thường>.vi.md` (theo mục 2.2 của DDD tổng quan) | Bản chạy thử giữ tên cũ. Hai tài liệu đã ký nói khác nhau, cần chốt một cách |
| 5 | 61 BR, 28 CMP, 20 NFR, 5 API mồ côi; 18 mã ví dụ; 3 số SCR để dành bị khoảng trùm qua | Sửa nội dung bằng yêu cầu thay đổi trên BRD, SRS, TSD sau khi chốt điểm 1; với khoảng, đề xuất đổi quy tắc để khoảng chỉ mở ra các mã có khai báo |
| 6 | Mã TSK, CR chưa nạp được vào chỉ mục | Thêm bộ chuyển đọc `.sdlc/stages/S5/tasks` sớm hơn kế hoạch (hiện ở Pha 3), hoặc chấp nhận 12 vi phạm này tới lúc đó |

## 6. Cách chạy lại

```bash
git clone . ../sdlc-studio-thu && cd ../sdlc-studio-thu
npx --no-install sdlc migrate . --dry-run
npx --no-install sdlc migrate .
npx --no-install sdlc check . --format json
```
