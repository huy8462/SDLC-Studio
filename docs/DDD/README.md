# Bộ tài liệu DDD của SDLC Studio

Thư mục này chứa tài liệu thiết kế chi tiết (DDD, Detail Design Document) của dự án SDLC Studio, viết từ bộ SRS đã ký ở [docs/SRS](../SRS/README.md) và từ TSD ở [docs/TSD](../TSD/README.md). Đọc TSD trước, sau đó DDD tổng quan, DDD-00, rồi tới các giai đoạn.

| Tài liệu | Nội dung | SRS nguồn | Phiên bản | Trạng thái |
|---|---|---|---|---|
| [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md) | Bố cục repo và thư mục `.sdlc`, định dạng tệp, bố cục mã nguồn, giao diện gói giai đoạn, khung kiểm tra CHK, quy ước HTTP, song ngữ, nhật ký, kiểm thử, danh mục sơ đồ trạng thái | SRS tổng quan 0.4 | 0.5 | Bản 0.1 đã ký 29/11/2026; bản 0.2 đã ký 29/11/2026; bản 0.3 theo yêu cầu thay đổi số 4 và các điểm chủ sản phẩm chốt ngày 29/11/2026; bản 0.4 theo yêu cầu thay đổi số 6; bản 0.5 theo yêu cầu thay đổi số 7, chủ sản phẩm duyệt 29/11/2026 |
| [DDD-00](DDD-00-loi-va-nen-tang-web.vi.md) | Lõi và nền tảng web: CMP-01 đến CMP-20, 26 sơ đồ tuần tự, 5 sơ đồ trạng thái, CHK-COR-01 đến 11 | SRS-00 | 0.7 | Đã ký 29/11/2026; bản 0.2 theo yêu cầu thay đổi số 4 và các điểm chủ sản phẩm chốt ngày 29/11/2026; bản 0.3 theo yêu cầu thay đổi số 6; bản 0.4 theo yêu cầu thay đổi số 7; bản 0.5, 0.6, 0.7 theo yêu cầu thay đổi số 9, 10, 11, chủ sản phẩm duyệt 29/11/2026 |
| [DDD-01](DDD-01-nghien-cuu-thi-truong-va-brd.vi.md) | Gói giai đoạn 1: nghiên cứu, làm rõ và BRD; cổng 1 | SRS-01 | 0.1 | Đã ký 29/11/2026 |
| [DDD-02](DDD-02-phan-tich-nghiep-vu-va-srs.vi.md) | Gói giai đoạn 2: đánh giá BRD, danh sách chức năng và SRS; cổng 2 | SRS-02 | 0.1 | Đã ký 29/11/2026 |
| [DDD-03](DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md) | Gói giai đoạn 3: TSD, ADR, DDD và đối chiếu API; cổng 3 | SRS-03 | 0.1 | Đã ký 29/11/2026 |
| [DDD-04](DDD-04-thiet-ke-ui-ux-va-prototype.vi.md) | Gói giai đoạn 4: bộ quy chuẩn giao diện, thiết kế màn hình, prototype; cổng 4 | SRS-04 | 0.3 | Đã ký 29/11/2026; bản 0.3 theo yêu cầu thay đổi số 4 và các điểm chủ sản phẩm chốt ngày 29/11/2026 |
| [DDD-05](DDD-05-lap-trinh.vi.md) | Gói giai đoạn 5: kế hoạch triển khai chi tiết, TSK và bước thực hiện, tác tử code, kiểm tra và review; cổng 5 | SRS-05 | 0.2 | Bản 0.1 đã ký 29/11/2026; bản 0.2 đã ký 29/11/2026 (yêu cầu thay đổi số 3) |
| [DDD-06](DDD-06-kiem-thu-sit-uat.vi.md) | Gói giai đoạn 6: test case, SIT, UAT và lỗi; cổng 6 | SRS-06 | 0.1 | Đã ký 29/11/2026 |
| [DDD-07](DDD-07-ha-tang-performance-pentest-go-live.vi.md) | Gói giai đoạn 7: hạ tầng, performance test, pentest, go-live; cổng 7 | SRS-07 | 0.1 | Đã ký 29/11/2026 |
| [DDD-08](DDD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) | Gói giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; cổng 8 | SRS-08 | 0.2 | Đã ký 29/11/2026; bản 0.2 theo yêu cầu thay đổi số 8, chủ sản phẩm duyệt 29/11/2026 |
| [api/openapi.yaml](api/openapi.yaml) | Hợp đồng HTTP của máy chủ: 175 điểm cuối, 104 thực thể (OpenAPI 3.1) | Toàn bộ | 0.2.0 | Bản 0.1.0 đã ký 29/11/2026; bản 0.2.0 đã ký 29/11/2026 |
| [api/integrations.yaml](api/integrations.yaml) | Hợp đồng của 13 tích hợp API-01 đến API-13 | Toàn bộ | 0.2.0 | Bản 0.1.0 đã ký 29/11/2026; bản 0.2.0 đã ký 29/11/2026 |

## Cấu trúc chung của một DDD chi tiết

1. Phạm vi
2. Đăng ký với lõi (thành phần, loại tài liệu, tác tử, kiểm tra, màn hình)
3. Mô hình dữ liệu (sơ đồ ER và bảng thực thể, sinh tự động)
4. Trạng thái (sơ đồ trạng thái và quy tắc tính)
5. Quy tắc và thuật toán
6. Điểm cuối (bảng sinh tự động, khớp `api/openapi.yaml`)
7. Sơ đồ tuần tự, mỗi use case của SRS một sơ đồ
8. Hiện thực các kiểm tra CHK của cổng
9. Tích hợp và đối chiếu tiêu chí chấp nhận

## Mức chi tiết theo pha

Bộ DDD thiết kế đủ cả tám giai đoạn để kiến trúc không phải đổi về sau, nhưng mức chi tiết khác nhau theo pha của SRS.

| Pha bắt đầu | Phần của DDD | Mức chi tiết ở bản 0.1 |
|---|---|---|
| 0 và 1 | DDD tổng quan, DDD-00 (CMP-01 đến CMP-17), DDD-01 | Đủ để lập trình: thực thể, điểm cuối, thuật toán, sơ đồ tuần tự và trạng thái, cách thực hiện từng CHK |
| 2 | DDD-00 (CMP-18 đến CMP-20), DDD-02, DDD-03, DDD-04 | Như trên; thuật toán của tác tử mô tả ở mức đầu vào, đầu ra và phạm vi ghi |
| 3 và 4 | DDD-05 đến DDD-08 | Thực thể, điểm cuối, sơ đồ, quy tắc trạng thái đủ; chi tiết gọi công cụ ngoài (k6, ZAP, GitHub Actions) được rà lại bằng CR khi tới pha |

Chi tiết ở mục 1.4 của [DDD tổng quan](DDD-SDLC-Studio-tong-quan.vi.md).

## Phần sinh tự động

Bảng thực thể, sơ đồ ER, bảng điểm cuối, `api/openapi.yaml` và [bảng gán yêu cầu](../TSD/TSD-gan-yeu-cau.vi.md) được sinh từ hai tệp nguồn `tools/tsd-ddd/spec/entities.txt` và `tools/tsd-ddd/spec/endpoints.txt`. Không sửa tay nội dung nằm giữa hai dòng `GEN:...:BEGIN` và `GEN:...:END`.

```
python3 tools/tsd-ddd/gen.py      # sinh lại các phần tự động
python3 tools/tsd-ddd/verify.py   # rà soát theo các kiểm tra của cổng 3
```

Kết quả rà soát ngày 29/11/2026, sau yêu cầu thay đổi số 3 và số 4: đạt tất cả. 68 use case có đủ 68 sơ đồ tuần tự; 219 FR và 20 NFR đều được gán thành phần; 102 CHK và 82 ERR của SRS đều có trong DDD; 13 API đều có hợp đồng.
