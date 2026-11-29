---
sdlc: 1
id: TSD-GAN-YEU-CAU
type: TSD
stage: 3
title: TSD. Bảng gán yêu cầu vào thành phần
language: vi
version: "0.3"
---
# TSD. Bảng gán yêu cầu vào thành phần

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | TSD-GAN-YEU-CAU |
| Phiên bản | 0.3 |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026. Bản 0.2 sinh lại theo yêu cầu thay đổi số 3, chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026. Bản 0.3 theo yêu cầu thay đổi số 8 (sửa nội dung cho vi phạm truy vết), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Tài liệu cha | [TSD SDLC Studio](TSD-SDLC-Studio.vi.md) bản 0.2 |
| SRS nguồn | SRS-00 đến SRS-08 (đã ký 28/11/2026) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Sinh bảng gán lần đầu | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 1, 3, 4 | Sinh lại sau khi SRS-05 bản 0.2 thêm FR-S5-18 đến FR-S5-23; các FR này được gán vào CMP-25, riêng FR-S5-20 và FR-S5-22 thêm CMP-03, FR-S5-22 thêm CMP-10 | Yêu cầu thay đổi số 3 | 0.2 |
| 0.2 | 29/11/2026 | Mục 3 | Sinh lại: câu phát biểu của một số FR có thêm mã BR, API dẫn tới | Yêu cầu thay đổi số 8: sửa nội dung cho 142 vi phạm truy vết, chủ sản phẩm duyệt ngày 29/11/2026 | 0.3 |

## 1. Mục đích và cách sinh

Tài liệu thực hiện FR-S3-06: gán mỗi FR vào ít nhất một CMP, và là đầu vào của CHK-S3-01, CHK-S3-02. Bảng do tập lệnh `tools/tsd-ddd/gen.py` sinh từ cột mã của các bảng FR ở mục 4 của SRS-00 đến SRS-08 và bộ quy tắc gán ở mục 2. Sửa FR ở SRS hoặc sửa quy tắc gán thì chạy lại tập lệnh; không sửa tay mục 3 và mục 4.

Bảng gán NFR kèm cách đáp ứng nằm ở mục 8.2 của TSD.

Kết quả: {{N_FR}} trên {{N_FR}} FR được gán vào ít nhất một CMP. {{N_NFR}} trên {{N_NFR}} NFR được gán. Số CMP chưa có FR hoặc NFR: {{EMPTY}} trên {{N_CMP}}. Phân bố theo pha đầu tiên của FR: {{BY_PHASE}}.

Theo BR-S3-24, cổng 3 chỉ tính FR và NFR có pha nhỏ hơn hoặc bằng pha hiện tại của dự án. Bảng này gán trước toàn bộ FR của Pha 0 đến Pha 4 để kiến trúc không đổi khi chuyển pha.

## 2. Quy tắc gán

1. Mỗi nhóm FR có một thành phần chính theo bảng ở mục 8.1 của TSD. "CMP chính" là thành phần chứa quy tắc nghiệp vụ của FR.
2. "CMP cùng tham gia" là thành phần hạ tầng hoặc thành phần lõi mà FR gọi tới để hoàn thành, ghi theo từng FR.
3. CMP-15 (máy chủ web) và CMP-16 (giao diện web) phục vụ mọi FR có màn hình; hai thành phần này chỉ được ghi ở FR mà phần chính nằm ở giao diện hoặc ở kênh đẩy sự kiện.
4. FR thuộc gói giai đoạn được gán vào gói giai đoạn đó; các chức năng dùng chung mà gói giai đoạn gọi (chạy tác tử, nộp vào cổng, tạo CR) đã được gán qua FR của lõi nên không lặp lại.

## 3. Gán FR vào CMP

{{FR_TABLE}}

## 4. Yêu cầu của từng CMP

{{CMP_TABLE}}
