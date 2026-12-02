# Biên bản đóng Pha 4

TSK-177. Điều kiện kết thúc Pha 4 (mốc M4.6 của [PLAN-P4](../../docs/PLAN/PLAN-P4.md)): dự án mẫu SDLC-STUDIO
qua giai đoạn 6, 7, 8 trên sản phẩm; cổng 6 ký (phương án B, chủ sản phẩm duyệt 02/12/2026), cổng 8 ký đủ
hai nhóm rồi cổng 7 ký; REL-0.1.0 ở trạng thái Đã triển khai. Chỗ lệch tài liệu đã ký ghi ở CR số 16.

Mục 1, 2 là phần làm trên máy đám mây (02/12/2026). Các việc cần Claude thật (thuê bao), k6, ZAP, kho bí
mật của hệ điều hành và chữ ký của chủ sản phẩm làm trong buổi test Windows (mục 3), kết quả ghi ở
`tools/dev/p4-windows-ketqua.md`.

## 1. Phần làm trên máy đám mây

### 1.1. Rà cổng 8, 7 trên dự án mẫu

`node tools/dev/p4-close.mjs <repo dự án mẫu>` chạy `sdlc collect` rồi `sdlc gate --format json` cho cổng 8
rồi cổng 7 và in gọn các CHK Chặn không đạt. Chạy trên bản sao dự án mẫu (`du-an-mau-p4.bundle`, đầu
`da6eaef`):

| Cổng | Kết quả | Giải thích |
|---|---|---|
| 8 | CHK-COR đạt; CHK-S8-01 (62 SCR chưa có mục UG), CHK-S8-02 (82 ERR chưa có dòng xử lý lỗi), CHK-S8-07 (chưa có tài liệu vận hành) | Đúng như mong đợi: tài liệu vận hành, hướng dẫn sử dụng do tác tử `compose-ops`, `compose-ug` soạn bằng thuê bao ở mục 3 |
| 7 (sau khi thêm REL thử) | CHK-S7-01 (NFR-09 chưa có kịch bản tải), CHK-S7-05 (chưa diễn tập), CHK-S7-06 (8 mục checklist), CHK-S7-07 (chưa lập gói bằng chứng) | Đúng như mong đợi trước buổi test |

Hai lỗi sản phẩm tìm được khi rà, đã sửa (CR-016 mục 63, 64):

- Hàm thu thập `s7-golive`, `s8-docs` đọc trạng thái (REL, kết quả đo, diễn tập, chữ ký cổng 8, chạy thử,
  ảnh) ở commit nội dung, nên trạng thái ghi sau lần sửa tài liệu cuối không được thấy. Nay đọc trạng thái ở
  đầu nhánh, tài liệu ở commit nội dung.
- SRS của SDLC-STUDIO không có cột Loại trong bảng NFR, nên không NFR nào được xem là hiệu năng và CHK-S7-01
  đạt mà không đo gì. Nay NFR có lời mô tả về phân vị P95 hoặc thời gian phản hồi là NFR hiệu năng (NFR-09).

Hai việc còn ghi từ M4.5 cũng đã làm: cờ chưa xử lý ở cổng 8 chỉ chặn vai trò thuộc nhóm ký của tài liệu
(mục 61); SCR-78 hiện ảnh qua điểm cuối mới `downloadGuideScreenshot` (mục 62).

### 1.2. Test giao diện đầu cuối (TSK-176)

`s7.spec.ts`, `s8.spec.ts`, `a11y.spec.ts`: luồng giai đoạn 8 rồi 7 trên dự án thử với công cụ giả, ký cổng
8 rồi cổng 7, axe trên SCR-65 đến SCR-80. Số liệu lần chạy cuối ở báo cáo gói duyệt. Ảnh prototype của SCR-65
đến SCR-80 đã có ở `.sdlc/stages/S4/screenshots` từ cổng 4 (77 SCR); không chụp lại vì hồ sơ cổng 4 đã ký.

## 2. Tiêu chí chấp nhận của SRS-07, SRS-08 trên máy đám mây

| Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|
| SRS-07, 1. Mỗi NFR hiệu năng có kịch bản tải và kết quả đo, bảng đối chiếu SCR-67 | `perf.test.ts`, `s7b.test.tsx`; CHK-S7-01 chặn NFR thiếu kịch bản (`checks.test.ts`) | Đạt phần tất định; đo NFR-09 bằng k6 ở mục 3 |
| SRS-07, 2. Chưa có văn bản cho phép: ERR-S7-01, có bản ghi lần từ chối | `scan.test.ts` "bước 1" | Đạt |
| SRS-07, 3. Ngoài phạm vi: ERR-S7-02; hai ví dụ BR-S7-22 | `scan.test.ts` "bước 2", `permits.test.ts`, `s7c.test.tsx` | Đạt |
| SRS-07, 4. BR-S7-21: 18:00 chạy, 18:01 ERR-S7-03 | `scan.test.ts` "bước 3" | Đạt |
| SRS-07, 5. Đúng 3 vi phạm CHK-S7-02, 04, 06 | `checks.test.ts` "tiêu chí chấp nhận 5 của SRS-07" | Đạt |
| SRS-07, 6. Gói bằng chứng một tệp đủ 9 thành phần | `evidence-pack.test.ts` "9/9"; e2e `s7.spec.ts`, `s8.spec.ts` | Đạt |
| SRS-07, 7. BR-S7-23: 1,8 và 2,0 đạt; 2,1 không đạt | `model.test.ts` | Đạt |
| SRS-07, 8. Nộp cổng 7 khi cổng 8 chưa Đã ký: ERR-S7-10 | `core/gate/submit.test.ts` "cổng 8 trước cổng 7" | Đạt |
| SRS-07, 9. Ghi triển khai khi cổng 7 chưa ký: ERR-S7-08 | `releases.test.ts`, `s7-golive.test.ts`, e2e `s7.spec.ts` | Đạt |
| SRS-07, 10. Mô tả hạ tầng có khóa bí mật mẫu: ERR-S7-09 | `infra.test.ts`, `s7.test.ts`, `s7b.test.tsx` | Đạt |
| SRS-08, 1. Mọi SCR người dùng cuối có mục UG với ảnh từ bản build của REL | `ug.test.ts`, `capture.test.ts`; CHK-S8-01, 04 | Đạt phần tất định; dự án mẫu ở mục 3 |
| SRS-08, 2. Người mới hoàn thành một UC chỉ đọc UG | Thủ công | Mục 3 |
| SRS-08, 3. Làm theo mục OPS triển khai và rollback không hỏi thêm | Thủ công (chạy thử runbook SCR-76) | Mục 3 |
| SRS-08, 4. Đúng 3 vi phạm CHK-S8-01, 03, 04 | `checks.test.ts` "tiêu chí chấp nhận 4 của SRS-08" | Đạt |
| SRS-08, 5. REL đổi SCR: mục UG cần cập nhật, chụp lại ảnh; BR-S8-22 đúng 2 mục | `releases.test.ts` (REL-0.3.0 ra UG-01, OPS-01), `checks.test.ts` "chỉ bước có SCR đã đổi" | Đạt |
| SRS-08, 6. Sửa mục OPS đã chạy thử Đạt: CHK-S8-05 không đạt cho mục đó | `trials.test.ts` (BR-S8-21), `checks.test.ts` | Đạt |
| SRS-08, 7. Chụp trên production: ERR-S8-03 | `capture.test.ts`, `s8.test.ts` | Đạt |
| SRS-08, 8. Release notes thiếu 1 DEF: CHK-S8-06 đúng 1 vi phạm | `checks.test.ts` "tiêu chí chấp nhận 8 của SRS-08" | Đạt |
| SRS-08, 9. UG xuất HTML, DOCX vi và en, ảnh đúng ngôn ngữ | `publish/html.test.ts`, `publish/images.test.ts` | Đạt phần HTML; DOCX hai ngôn ngữ có ảnh ở mục 3 |
| SRS-08, 10. Cổng 8 Đã ký thì "tài liệu vận hành" trên SCR-70 Hoàn thành | `checklist.test.ts`, `s7c.test.tsx`, e2e `s8.spec.ts` | Đạt |

## 3. Buổi test trên máy chủ sản phẩm (Windows)

Chạy trên `C:\SDLC Studio` sau khi đồng bộ nhánh của pha, đăng nhập Claude thuê bao. Ghi kết quả vào
`tools/dev/p4-windows-ketqua.md` theo mẫu của Pha 3. Thứ tự theo phụ thuộc của cổng.

1. **Build và test.** `npm ci`, `npm run build`, `npx vitest run`, `npm run lint`, `npm run licenses`;
   `E2E_BROWSERS=chromium,msedge npx playwright test -c packages/web/e2e/playwright.config.ts --trace off`.
2. **Dự án mẫu.** Đồng bộ mã nguồn dự án mẫu tới bản build cuối; `node tools/dev/studio.mjs` (cổng 4680).
3. **Cổng 5 (M4.2).** Review thật bằng thuê bao; tài khoản "Tiểu muội (Claude)" ký cổng 5.
4. **SIT chính thức (M4.2).** Viết lại kịch bản TC-S6-007, 008 (DEF-P4-020), chạy lại 5 TC không ổn định 3 lần
   (BR-S6-23); `sit-run` 404 kịch bản trên bản build cuối; 25 TC thủ công theo `p4-sit-thucong.md` và
   TC-S6-019 (kho bí mật); ghi DEF, kiểm thử lại.
5. **UAT và cổng 6 (M4.2, TSK-157).** Ca ca làm UAT 13 UC, 56 bước theo `p4-uat-huong-dan.md`; lập biên bản
   nghiệm thu; nộp, review, ký cổng 6.
6. **Hạ tầng và hiệu năng (M4.3).** Khai báo môi trường SIT và production trên SCR-65; tác tử `compose` giai
   đoạn 7 soạn REL-HT, REL-CICD, REL-RB; cài k6, lưu công cụ tải theo `tools/dev/tools.sdlc-studio.yaml`;
   chạy `tools/dev/perf/NFR-09.js` theo `tools/dev/perf/scenarios.yaml` trên SCR-67 (NFR-09 phải có kết quả
   đo, CR-016 mục 64).
7. **Pentest (M4.4).** Ca ca lập văn bản cho phép cho 127.0.0.1 (SCR-68); cài ZAP; quét bản cài SIT; nhập một
   báo cáo pentest thật; xử lý phát hiện (SCR-69).
8. **Giai đoạn 8 (M4.5).** Tạo REL-0.1.0 trên SCR-73 (bản build SIT cuối). Tác tử `compose-ops`, `compose-ug`;
   khai báo cảnh báo (SCR-75); chạy thử runbook triển khai và rollback (SCR-76, tiêu chí 3 của SRS-08); đặt
   tài khoản mẫu trong kho bí mật (`sdlc-studio/sample-account/SDLC-STUDIO.<vai-tro>`), chụp ảnh hai ngôn ngữ
   trên SIT (SCR-78); tác tử `release-notes` (vi, en, SCR-79); xuất HTML, DOCX hướng dẫn sử dụng hai ngôn ngữ
   có ảnh (tiêu chí 9). Trước khi nộp: `node tools/dev/p4-close.mjs <repo> --gates 8` không còn CHK Chặn.
9. **Cổng 8.** Nộp, review; Vận hành ký phần tài liệu vận hành, Ca ca (Đơn vị nghiệp vụ) ký hướng dẫn sử
   dụng. Kiểm SCR-70: mục "tài liệu vận hành" chuyển Hoàn thành.
10. **Go-live và cổng 7.** Checklist SCR-70, diễn tập rollback SCR-71, gói bằng chứng SCR-72;
    `node tools/dev/p4-close.mjs <repo> --gates 7`; nộp. Lần nộp đầu tăng phiên bản tài liệu nên CHK-S7-07
    báo gói bằng chứng lệch: lập lại gói rồi nộp lại (CR-016 mục 74). Review (tác tử rà soát cổng 7), ký cổng 7.
11. **Triển khai.** Ghi kết quả triển khai REL-0.1.0 (SCR-73, trạng thái Đã triển khai); ít nhất một TSK hoặc
    bản sửa DEF giao qua sản phẩm.
12. **Phép thử khóa API**: chỉ khi Ca ca đã đặt `ANTHROPIC_API_KEY`; chưa đặt thì chuyển tiếp.

Sau buổi test và khi PR của pha gộp: `sdlc plan import --accept P4=#<số PR>` để P4 Đã nhận.
