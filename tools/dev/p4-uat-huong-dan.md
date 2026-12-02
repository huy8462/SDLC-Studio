# Phiếu hướng dẫn UAT Pha 4 (TSK-156, phương án B)

Người thực hiện: chủ sản phẩm (Huy), trên máy Windows, bản build cuối của đợt SIT. Tiểu muội trực để dựng
dữ liệu, tạo DEF khi có bước Không đạt và sửa lỗi chặn. Tiểu muội không ghi kết quả UAT thay chủ sản phẩm.

Phạm vi: kịch bản UAT bản 0.2 của dự án mẫu SDLC-STUDIO (`docs/TEST/kich-ban-uat.vi.md`), 13 UC xương
sống, 56 bước. 44 UC còn lại để đợt UAT của bản phát hành kế tiếp (kế hoạch kiểm thử bản 0.2, mục 1.2).

## 1. Hai cửa sổ làm việc

| Cửa sổ | Địa chỉ | Dùng để |
|---|---|---|
| SDLC Studio của dự án SDLC-STUDIO | `http://127.0.0.1:4680` (`node tools/dev/studio.mjs`) | Mở SCR-63 phiên UAT của bản build, ghi Đạt hoặc Không đạt, nhận xét, ảnh bằng chứng |
| Môi trường UAT (hệ thống được kiểm thử, DA-MAU) | `http://127.0.0.1:4690` (`node tools/dev/sit-harness.mjs --port 4690 --sample <du-an-mau>`) | Thao tác theo từng bước của kịch bản |

Trước mỗi UC (hoặc bước có chuẩn bị riêng), Tiểu muội chạy:
`node tools/dev/uat-state.mjs --url http://127.0.0.1:4690 <UC> [bước]` để đưa DA-MAU về đúng trạng thái.
Môi trường UAT dùng bộ giả lập Claude cho các bước có tác tử (kết quả ổn định, không tốn lượt thuê bao);
chất lượng nội dung do tác tử thật soạn được xem ở các TC thủ công của SIT (TSK-155).

## 2. Từng UC

| UC | Bước | Chuẩn bị (`uat-state.mjs`) | Đường vào | Dữ liệu, thao tác chính | Thời gian dự kiến |
|---|---|---|---|---|---|
| UC-1.1 Tạo dự án | 5 | S0: chưa có DA-MAU, repo trống `repo-da-mau`, `repo-moi-1`, thư mục không phải repo `thu-muc-thuong` | `/projects/new` (SCR-03) | Mã DA-MAU, gói ngân hàng, tiếng Việt; bước 3 dùng lại đường dẫn repo của DA-MAU; bước 5 dùng thư mục không phải repo | 10 phút |
| UC-2.2 Sửa tài liệu | 4 | S1 + `brd-mau`; bước 4: S3 (BRD đã ký) | `/p/DA-MAU/doc/BRD-DA-MAU-01` (SCR-07) | Bước 3 mở hai thẻ trình duyệt cùng một mục | 15 phút |
| UC-3.1 Kiểm tra truy vết | 3 | S1 + `trc-loi` (1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không tồn tại) | `/p/DA-MAU/trace/matrix`; bước 2 chạy `sdlc check` trong repo DA-MAU | So số vi phạm web và dòng lệnh | 10 phút |
| UC-4.1 Nộp vào cổng | 4 | S1 + `brd-mau`, `so-lieu-5` (1 số liệu không nguồn); bước 3: S3 + `cr-so-lieu` | `/p/DA-MAU/stage/1` (SCR-06), `/p/DA-MAU/gate/1/checks` (SCR-10) | Bước 2 bổ sung nguồn trên SCR-07 rồi nộp lại | 15 phút |
| UC-4.2 Ký duyệt hoặc trả lại | 6 | Bước 1: G1-CO-CO; bước 2, 4, 5, 6: G1-CHO-KY; bước 3: G2-CHO-KY (cổng cần 2 vai trò) | `/p/DA-MAU/gate/1/sign` (SCR-11) | Bước 6: Tiểu muội sửa BRD ngoài hệ thống trước khi bấm Duyệt | 20 phút |
| UC-5.1 Xuất bản tài liệu | 4 | S3 | `/p/DA-MAU/export` (SCR-09) | BRD đã ký ra DOCX, HTML hai ngôn ngữ; SRS chưa ký; bảng FR ra bảng tính | 15 phút |
| UC-6.1 Tạo yêu cầu thay đổi | 4 | S3 | `/p/DA-MAU/cr/new` | CR trên BRQ đã ký; thêm dòng tác động kèm lý do; gửi không chọn mã | 15 phút |
| UC-11.3 Soạn BRD và business case | 4 | S1 + `brd-mau` | `/p/DA-MAU/stage/1` (SCR-06) | Bước 1 khi báo cáo thị trường chưa rà xong; bước 2 hoàn tất rà soát rồi soạn | 15 phút |
| UC-12.3 Soạn SRS theo từng mục | 4 | S2 | `/p/DA-MAU/stage/2/spec` (SCR-33) | Bước 2 dừng sau 3 mục rồi soạn lại; bước 3 xuất đặc tả tích hợp | 20 phút |
| UC-13.4 Soạn DDD và đối chiếu API | 3 | S3 + `tsd-mau` | `/p/DA-MAU/stage/3/api-spec` (SCR-45) | Bước 2 dừng sau 2 thành phần; bước 3 một trường khác kiểu so với SRS | 15 phút |
| UC-14.4 Dùng thử prototype | 6 | S4 | `/p/DA-MAU/stage/4/prototype` (SCR-50) | Nhận xét "Nút lưu nên đặt bên phải"; nhận xét trống; "Không sửa" thiếu lý do; chuyển nhận xét thành CR | 20 phút |
| UC-15.3 Nhận hoặc trả lại TSK | 4 | S5 | `/p/DA-MAU/stage/5/tasks/<TSK>` (SCR-54) | Bước 2 TSK có unit test không đạt; bước 4 mọi kiểm tra đạt | 15 phút |
| UC-16.4 Quản lý lỗi | 5 | S6 | `/p/DA-MAU/stage/6/defects` (SCR-62) | Bước 2 người quyết định giữ vai trò ký cổng 6; bước 5 số lỗi lọt | 20 phút |

Tổng 56 bước, khoảng 3,5 giờ; chia hai buổi nếu cần (buổi 1: UC lõi 1.1 đến 6.1; buổi 2: UC giai đoạn).

## 3. Cách ghi kết quả

1. Trên SCR-63 của dự án SDLC-STUDIO chọn bản build cuối của đợt SIT, mở UC.
2. Mỗi bước chọn Đạt hoặc Không đạt; Không đạt phải có nhận xét và nên kèm ảnh màn hình (tải lên ở bước).
3. Bước Không đạt: Tiểu muội tạo DEF nguồn UAT (mức, bước tái hiện, bằng chứng). Lỗi chặn được sửa thì
   bản build đổi, các bước đã ghi trên bản build cũ phải làm lại (BR-S6-04).
4. Xong 13 UC: CHK-S6-07 không còn UC trong phạm vi thiếu kết quả; số lỗi lọt (BR-S6-22) có trong thống kê.
