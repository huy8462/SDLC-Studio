# Số liệu nền Pha 1

TSK-089. BO-02, BO-05, BO-06 của BRD tổng quan ghi "đo ở dự án mẫu trong pha 1 rồi đặt ngưỡng". Bảng
dưới ghi số đo được tới 30/11/2026 và ngưỡng đề xuất. Ngưỡng do chủ sản phẩm chốt khi duyệt gói cuối
Pha 1.

## BO-02. Tài liệu đạt chuẩn ký duyệt

| Số đo | Giá trị | Cách đo |
|---|---|---|
| Loại tài liệu xuất được | BRD, SRS: DOCX, HTML (XLSX cho bảng truy vết) | Tiêu chí 6 của [p1-acceptance.md](p1-acceptance.md) |
| Tỷ lệ qua cổng lần đầu (BR-COR-23), tài liệu của SDLC Studio | Cổng 1: 0 trên 10 BRD, 0,0 %. Cổng 2: 0 trên 10 SRS, 0,0 % | `sdlc gate 1`, `sdlc gate 2` trên commit 958f304; không tài liệu nào qua kể cả khi bỏ CHK-COR-06 |
| Số vi phạm trung bình ở lần chạy đầu | Cổng 1: 2,4 trên một BRD. Cổng 2: 9,3 trên một SRS | 24 ÷ 10 và 93 ÷ 10 |
| Tỷ lệ qua cổng lần đầu, dự án mẫu nhỏ của test giao diện | 2 trên 2, 100,0 % | e2e `gate.spec.ts` |

Ghi chú: bộ BRD, SRS của SDLC Studio được viết trước khi có máy kiểm, nên con số 0,0 % là mức sàn của
cách viết không có công cụ, không phải mức của tác tử soạn. Đề xuất: đo lại ở Pha 2 trên tài liệu do
tác tử soạn; ngưỡng tạm thời 60,0 % qua cổng lần đầu.

## BO-05. Phân tích tác động của thay đổi

| Số đo | Giá trị | Cách đo |
|---|---|---|
| Tỷ lệ tác động được liệt kê đúng (BR-COR-24) | 8 trên 8 dòng, 100,0 %; 0 dòng thừa | `sdlc eval`, bộ đề 0.1.0, đề có CR của giai đoạn 1 |
| Cổng mở lại đúng | Cổng 1 và 2 (đúng đáp án) | e2e `cr.spec.ts` |

Đề xuất ngưỡng: 100,0 % với 0 dòng thừa trên bộ đề (trùng tiêu chí 5 của SRS-00); bộ đề cần thêm đề
có CR lớn hơn ở Pha 2 để con số có ý nghĩa.

## BO-06. Thời gian, chi phí và lỗi lọt

| Số đo | Giá trị | Cách đo |
|---|---|---|
| Thời gian từ bản nháp BRD đầu tiên tới bộ SRS bản 0.2 | 2 giờ 6 phút (28/11/2026, 15:14 đến 17:19 giờ UTC) | Lịch sử git của `docs/BRD`, `docs/SRS` |
| Thời gian từ BRD được duyệt tới SRS được ký | Cùng ngày 29/11/2026 | README của `docs/BRD`, `docs/SRS` |
| Chi phí Claude | Chưa có: bộ tài liệu soạn trong hội thoại theo thuê bao, trước khi sản phẩm ghi lượng sử dụng | Sản phẩm ghi lượng sử dụng từ Pha 1 (FR-AIC-07); đo trong buổi test Windows |
| Lỗi lọt SIT sang UAT, UAT sang production | Chưa đo được | Giai đoạn 6 có ở Pha 3 |

Đề xuất: BO-06 so với "cách làm hiện tại của đội mục tiêu", nên cần chủ sản phẩm cho một con số
thời gian thật của đội từ BRD duyệt tới SRS duyệt trước khi đặt ngưỡng. Ghi vào CR gộp của Pha 1 như
một điểm mở.
