# Bộ tài liệu BRD của SDLC Studio

Thư mục này chứa tài liệu yêu cầu nghiệp vụ (BRD) của dự án SDLC Studio. Đọc BRD tổng quan trước, sau đó BRD-00, rồi tới các giai đoạn.

Chủ sản phẩm đã chốt toàn bộ bộ BRD ngày 29/11/2026 ở bản 1.0. BRD-05 lên bản 1.1 theo yêu cầu thay đổi số 3 (bổ sung kế hoạch triển khai chi tiết ở giai đoạn 5), chủ sản phẩm đã duyệt phần thay đổi ngày 29/11/2026.

| Tài liệu | Nội dung | Phiên bản | Trạng thái |
|---|---|---|---|
| [BRD tổng quan](BRD-SDLC-Studio-tong-quan.vi.md) | Tầm nhìn, mục tiêu BO-01 đến BO-08, phạm vi, 41 yêu cầu mức cao, 15 quyết định đã chốt, điểm mở | 1.2 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 8, chủ sản phẩm duyệt 29/11/2026; bản 1.2 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) | Lõi dùng chung và nền tảng web: dự án, tài liệu, hệ mã, truy vết, cổng, ký duyệt, xuất bản, song ngữ, yêu cầu thay đổi, kết nối Claude | 1.2 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 8, chủ sản phẩm duyệt 29/11/2026; bản 1.2 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-01](BRD-01-nghien-cuu-thi-truong-va-brd.vi.md) | Giai đoạn 1: nghiên cứu thị trường, sản phẩm và BRD | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-02](BRD-02-phan-tich-nghiep-vu-va-srs.vi.md) | Giai đoạn 2: phân tích nghiệp vụ và SRS | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-03](BRD-03-danh-gia-ky-thuat-tsd-ddd.vi.md) | Giai đoạn 3: đánh giá kỹ thuật, TSD và DDD | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-04](BRD-04-thiet-ke-ui-ux-va-prototype.vi.md) | Giai đoạn 4: thiết kế UI/UX và prototype | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-05](BRD-05-lap-trinh.vi.md) | Giai đoạn 5: kế hoạch triển khai chi tiết, lập trình backend, frontend, tích hợp, API, database | 1.2 | Bản 1.0 và bản 1.1 đã duyệt 29/11/2026; bản 1.2 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-06](BRD-06-kiem-thu-sit-uat.vi.md) | Giai đoạn 6: test case, SIT và UAT | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-07](BRD-07-ha-tang-performance-pentest-go-live.vi.md) | Giai đoạn 7: hạ tầng, performance test, pentest và go-live | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |
| [BRD-08](BRD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) | Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng | 1.1 | Đã duyệt; bản 1.1 theo yêu cầu thay đổi số 13 (kết quả TSK-089), chờ chủ sản phẩm duyệt cùng gói cuối Pha 1 |

## Cấu trúc chung của một BRD chi tiết

1. Mục đích và phạm vi
2. Người tham gia
3. Đầu vào và đầu ra
4. Quy trình nghiệp vụ
5. Yêu cầu nghiệp vụ chi tiết (mã BRQ, đánh từ 11 ở các giai đoạn và từ 21 ở BRD-00, mỗi yêu cầu dẫn về một BRQ cha ở BRD tổng quan)
6. Quy tắc nghiệp vụ (mã BR, viết theo KHI, THÌ, NGOẠI LỆ)
7. Cổng: danh sách kiểm tra CHK theo ba loại Chặn, Gắn cờ, Thống kê, và người ký
8. Màn hình cần có
9. Tiêu chí nghiệm thu
10. Giả định, rủi ro và điểm mở riêng

## Số lượng yêu cầu

| Tài liệu | Yêu cầu chi tiết (BRQ) | Quy tắc (BR) | Kiểm tra cổng (CHK) | Điểm mở riêng |
|---|---|---|---|---|
| BRD-00 | 39 | 9 | 11 | 3 |
| BRD-01 | 14 | 5 | 10 | 2 |
| BRD-02 | 14 | 6 | 11 | 2 |
| BRD-03 | 13 | 6 | 12 | 2 |
| BRD-04 | 11 | 6 | 11 | 3 |
| BRD-05 | 19 | 9 | 14 | 4 |
| BRD-06 | 17 | 7 | 11 | 3 |
| BRD-07 | 14 | 7 | 12 | 3 |
| BRD-08 | 12 | 6 | 10 | 3 |
| Tổng | 153 | 61 | 102 | 25 |

## Quyết định nền của bộ BRD chi tiết

Chủ sản phẩm đã chốt ngày 28/11/2026 (quyết định 14 và 17 của BRD tổng quan):

- Dự án mẫu là chính SDLC Studio.
- Nền tảng web do người dùng tự cài, chạy trước hết trên máy của chủ sản phẩm; tài liệu lưu trong repo git của từng dự án.
