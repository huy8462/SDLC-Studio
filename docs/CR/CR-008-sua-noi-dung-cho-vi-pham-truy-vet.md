# Yêu cầu thay đổi số 8. Sửa nội dung BRD, SRS, TSD cho 142 vi phạm truy vết còn lại

| Thuộc tính | Giá trị |
|---|---|
| Mã | CR số 8 |
| Ngày | 29/11/2026 |
| Người đề xuất | Claude, sau khi chạy thử lại `sdlc check` theo yêu cầu thay đổi số 7 |
| Trạng thái | Chờ chủ sản phẩm duyệt. Chưa sửa tài liệu nào; mục 5 là kết quả chạy thử trên bản sao |
| Người soạn | Claude |
| Căn cứ | [Báo cáo chạy thử](../../tools/dev/self-migrate-report.md) mục 4 và 5; [CR số 7](CR-007-ket-qua-chay-thu-m02-kho-tai-lieu-truy-vet.md) mục 3 |

## 1. Tóm tắt

Sau yêu cầu thay đổi số 7, `sdlc check` trên bộ tài liệu đã ký còn 142 vi phạm: 114 mã mồ côi, 10 mã trùng, 18 tham chiếu tới mã không tồn tại. Đây là thiếu sót của nội dung (thiếu dòng nối hai tầng, khai báo lặp, mã ví dụ), không phải lỗi công cụ.

CR này thêm các dòng nối còn thiếu và sửa cách viết; không đổi ý nghĩa của yêu cầu nào, không thêm hay bỏ mã nào. Chạy thử trên một bản sao: áp các sửa đổi dưới đây rồi chạy `sdlc migrate`, `sdlc check` cho **0 vi phạm**.

## 2. Điểm cần chủ sản phẩm quyết định

| STT | Điểm | Đề xuất | Phương án khác |
|---|---|---|---|
| 1 | Nối BR và API về FR ở đâu | Thêm mã BR, API vào cuối câu phát biểu của FR, trong ngoặc, ví dụ "… cho người ký (BR-S1-05)". Đây là cách các FR hiện có đang làm (FR-S1-09 dẫn BR-S1-02, FR-S1-16 dẫn BR-S1-21). BRD không phải sửa | Thêm cột "FR" vào mọi bảng BR. BRD-01 đến BRD-08 phải dẫn tới mã FR của SRS (tài liệu trước dẫn tới tài liệu sau) và phải ký lại BRD |
| 2 | FR chọn cho từng BR (mục 3.1) | Theo bảng ở mục 3.1: một FR thực hiện hoặc kiểm tra quy tắc đó | Ca ca đổi từng dòng nếu thấy FR khác hợp hơn |
| 3 | Nguồn của 20 NFR (mục 3.3) | Theo bảng ở mục 3.3; NFR-07, NFR-08 (giấy phép) không có BRQ tương ứng nên dẫn về BO-07 | Thêm BRQ mới cho giấy phép mã nguồn mở (phải sửa BRD tổng quan nhiều hơn) |
| 4 | Nối CMP về FR | Thêm cột "FR được gán" vào bảng thành phần ở mục 6 của TSD, chép đúng cột FR ở mục 4 của bảng gán yêu cầu | Đổi thiết kế để bảng gán yêu cầu tạo liên kết (phải mở thêm CR trên DDD) |
| 5 | Nơi khai báo NFR-01 đến 08, BR-COR-01, BR-COR-04 | Giữ ở BRD (theo quy tắc của CR số 7); bảng ở SRS tách làm hai: phần nêu lại thành bảng tra, phần SRS bổ sung giữ khai báo. Câu chữ không đổi | Bỏ các dòng nêu lại ở SRS |

## 3. Nội dung thay đổi

### 3.1. 61 BR mồ côi: FR dẫn tới BR (SRS-00 đến SRS-08)

Cách sửa: thêm mã BR vào cuối câu phát biểu của FR ở cột "Yêu cầu" (điểm 1). Một FR có thể nhận nhiều BR; một BR có thể được hai FR dẫn tới.

| STT | BR | Tên quy tắc | FR sẽ dẫn tới BR |
|---|---|---|---|
| 1 | BR-COR-08 | Đồng bộ hai ngôn ngữ | FR-PUB-07 |
| 2 | BR-COR-26 | Đủ chữ ký | FR-GAT-13 |
| 3 | BR-COR-27 | Một tác tử soạn trên một giai đoạn | FR-AIC-05 |
| 4 | BR-S1-01 | Số liệu phải có nguồn | FR-S1-04 |
| 5 | BR-S1-03 | Điểm mở chặn | FR-S1-12 |
| 6 | BR-S1-04 | Quyết định sau thay quyết định trước | FR-S1-12 |
| 7 | BR-S1-05 | Tuổi của số liệu | FR-S1-16 |
| 8 | BR-S1-22 | Nguồn không phải đường dẫn | FR-S1-04 |
| 9 | BR-S1-23 | Hiệu lực của kết quả kiểm tra đường dẫn | FR-S1-06 |
| 10 | BR-S2-01 | Phủ BRQ | FR-S2-04 |
| 11 | BR-S2-02 | Ví dụ số | FR-S2-06 |
| 12 | BR-S2-03 | NFR đo được | FR-S2-07 |
| 13 | BR-S2-04 | Màn hình và API nối về FR | FR-S2-08, FR-S2-09 |
| 14 | BR-S2-05 | Sửa BRD từ giai đoạn 2 | FR-S2-02 |
| 15 | BR-S2-23 | Vị trí quét từ mơ hồ | FR-S2-13 |
| 16 | BR-S3-01 | Phủ yêu cầu | FR-S3-06 |
| 17 | BR-S3-02 | Thành phần có lý do tồn tại | FR-S3-06 |
| 18 | BR-S3-03 | Khớp API | FR-S3-09 |
| 19 | BR-S3-04 | Quyết định có ghi nhận | FR-S3-05 |
| 20 | BR-S3-05 | NFR có phương án | FR-S3-03 |
| 21 | BR-S3-06 | Ràng buộc kỹ thuật | FR-S3-01 |
| 22 | BR-S3-22 | Vòng đời ADR | FR-S3-03 |
| 23 | BR-S3-24 | Phạm vi theo pha | FR-S3-06 |
| 24 | BR-S4-01 | Phủ màn hình | FR-S4-06 |
| 25 | BR-S4-02 | Không thêm màn hình ngoài SRS | FR-S4-06 |
| 26 | BR-S4-03 | Khớp bảng trường | FR-S4-04 |
| 27 | BR-S4-04 | Dùng bộ quy chuẩn | FR-S4-01 |
| 28 | BR-S4-05 | Nhận xét đổi yêu cầu | FR-S4-09 |
| 29 | BR-S4-06 | Đóng nhận xét | FR-S4-09 |
| 30 | BR-S4-23 | Lý do không sửa | FR-S4-09 |
| 31 | BR-S4-24 | Mức nghiêm trọng của vi phạm khả năng truy cập | FR-S4-08 |
| 32 | BR-S5-01 | Thay đổi phải có nguồn | FR-S5-06 |
| 33 | BR-S5-02 | Phủ yêu cầu bằng công việc | FR-S5-17 |
| 34 | BR-S5-03 | Không tự đổi hợp đồng | FR-S5-08 |
| 35 | BR-S5-04 | Không tự đổi mô hình dữ liệu | FR-S5-09 |
| 36 | BR-S5-05 | Người nhận là con người | FR-S5-15 |
| 37 | BR-S5-06 | Không tắt kiểm tra | FR-S5-07 |
| 38 | BR-S5-09 | Kế hoạch phủ thiết kế | FR-S5-20 |
| 39 | BR-S5-21 | Commit được miễn ghi mã | FR-S5-06 |
| 40 | BR-S5-22 | Thứ tự phụ thuộc | FR-S5-01 |
| 41 | BR-S5-23 | Điều kiện nhận TSK | FR-S5-15 |
| 42 | BR-S5-24 | Ngưỡng phát hiện bảo mật | FR-S5-10 |
| 43 | BR-S5-27 | Cảnh báo cỡ TSK | FR-S5-19 |
| 44 | BR-S6-01 | Phủ yêu cầu | FR-S6-06 |
| 45 | BR-S6-02 | Lỗi có nguồn | FR-S6-10 |
| 46 | BR-S6-06 | Hoãn lỗi | FR-S6-11 |
| 47 | BR-S6-07 | Đóng lỗi | FR-S6-12 |
| 48 | BR-S6-24 | Tỷ lệ đạt | FR-S6-08 |
| 49 | BR-S6-25 | Mức nghiêm trọng mặc định của DEF | FR-S6-10 |
| 50 | BR-S7-04 | Đạt hiệu năng | FR-S7-05 |
| 51 | BR-S7-07 | Diễn tập rollback | FR-S7-11 |
| 52 | BR-S7-21 | Hiệu lực của văn bản cho phép | FR-S7-07 |
| 53 | BR-S7-22 | Địa chỉ nằm trong phạm vi | FR-S7-07 |
| 54 | BR-S8-01 | Phủ màn hình | FR-S8-16 |
| 55 | BR-S8-02 | Phủ cảnh báo | FR-S8-03 |
| 56 | BR-S8-03 | Ảnh đúng bản build | FR-S8-08 |
| 57 | BR-S8-05 | Runbook đã chạy thử | FR-S8-04 |
| 58 | BR-S8-06 | Hướng dẫn khớp yêu cầu | FR-S8-06 |
| 59 | BR-S8-24 | Mục dành cho người dùng cuối | FR-S8-16, FR-S8-05 |
| 60 | BR-S8-25 | Độ phủ của release notes | FR-S8-10 |
| 61 | BR-S8-26 | Số ảnh theo ngôn ngữ | FR-S8-12 |

### 3.2. 5 API mồ côi: FR dẫn tới API (SRS-00, SRS-05, SRS-07)

Cùng cách với mục 3.1.

| API | Tên | FR sẽ dẫn tới API |
|---|---|---|
| API-01 | Kết nối Claude | FR-AIC-01 |
| API-02 | Repo git của dự án | FR-PRJ-02 |
| API-09 | Công cụ kiểm tra của dự án | FR-S5-08, FR-S5-10 |
| API-11 | Công cụ kiểm thử tải | FR-S7-04 |
| API-12 | Công cụ quét bảo mật chủ động | FR-S7-07 |

### 3.3. 20 NFR mồ côi: thêm cột "Nguồn"

Thêm cột "Nguồn" vào bảng NFR của BRD tổng quan (NFR-01 đến 08) và của SRS tổng quan (NFR-01 đến 20).

| NFR | Nguồn đề xuất | Lý do |
|---|---|---|
| NFR-01 | BRQ-COR-12 | Chỉ dùng mô hình Claude |
| NFR-02 | BRQ-COR-14 | Bộ đề đánh giá dùng dự án mẫu |
| NFR-03 | BRQ-COR-15 | Nền tảng web tự cài |
| NFR-04 | BRQ-COR-05 | Cổng do máy kiểm, chạy trong CI |
| NFR-05 | BRQ-COR-16 | Song ngữ |
| NFR-06 | BRQ-COR-06 | Hồ sơ ký duyệt |
| NFR-07 | BO-07 | Mã nguồn mở, công bố kèm repo |
| NFR-08 | BO-07 | Mã nguồn mở, công bố kèm repo |
| NFR-09 | BRQ-COR-15 | Nền tảng web |
| NFR-10 | BRQ-COR-03 | Lệnh kiểm tra truy vết |
| NFR-11 | BRQ-COR-31 | Web và dòng lệnh cho cùng kết quả |
| NFR-12 | BRQ-COR-26 | Mỗi lần lưu là một commit |
| NFR-13 | BRQ-COR-53 | Khóa API lưu ngoài repo |
| NFR-14 | BRQ-COR-15 | Nền tảng web tự cài |
| NFR-15 | BO-04 | Bằng chứng kiểm toán được |
| NFR-16 | BRQ-COR-15 | Nền tảng web tự cài |
| NFR-17 | BRQ-COR-15 | Nền tảng web |
| NFR-18 | BRQ-COR-15 | Nền tảng web |
| NFR-19 | BRQ-COR-31 | Kiểm tra chạy từ dòng lệnh |
| NFR-20 | BRQ-COR-02 | Repo là nơi lưu nội dung |

### 3.4. 28 CMP mồ côi: cột "FR được gán" ở TSD

Bảng thành phần ở mục 6 của TSD thêm cột cuối "FR được gán", chép từ cột FR ở mục 4 của bảng gán yêu cầu, ví dụ CMP-01 là "FR-DOC-01 đến 09, FR-CHG-07". Bộ sinh kế hoạch (`tools/plan/design.py`) đọc bảng này nên biểu thức đọc dòng được nới cho phép cột thêm; kế hoạch sinh ra không đổi.

### 3.5. 10 mã trùng: tách bảng

- SRS tổng quan, bảng NFR: tách sau dòng NFR-08. Phần NFR-01 đến 08 thành bảng tra (không còn là nơi khai báo); thêm câu "NFR do SRS bổ sung:" trước phần NFR-09 đến 20.
- SRS-00, bảng BR: tách sau dòng BR-COR-04. Phần BR-COR-01, BR-COR-04 (làm rõ quy tắc của BRD-00) thành bảng tra; thêm câu "Quy tắc bổ sung của SRS-00:" trước BR-COR-21 đến 27.

### 3.6. 18 tham chiếu tới mã không tồn tại

- 17 mã ví dụ đặt trong dấu huyền để không bị đọc là tham chiếu: FR-BAL-03 (BRD-00 mục 3.2); FR-BAL-03, FR-BAL-04, BR-BAL-02 (SRS-02, dòng BR-S2-22); OPS-05, OPS-06, UG-03, UG-05, UG-07, FR-ORD-03, REL-1.1 (SRS-08, các dòng BR-S8-21 đến 26); UG-03 (DDD-08 mục 5.4).
- "CR-004" ở mục 11 của TSD viết thành "yêu cầu thay đổi số 4", như các tài liệu khác đang viết.

## 4. Phân tích tác động

| Lớp | Kết quả |
|---|---|
| Phạm vi, nghiệp vụ, chức năng, giao diện, cổng | Không đổi ý nghĩa. Chỉ thêm mã dẫn, cột nguồn, cột FR được gán; tách hai bảng; đổi cách viết mã ví dụ |
| BRD | BRD tổng quan (thêm cột Nguồn cho NFR-01 đến 08), BRD-00 (một mã ví dụ). Bản 1.0 đã ký lên 1.1 |
| SRS | SRS tổng quan 0.7 lên 0.8; SRS-00 0.4 lên 0.5; SRS-01 0.2 lên 0.3; SRS-02, SRS-03 0.1 lên 0.2; SRS-04 đến SRS-08 0.3 lên 0.4 |
| TSD | TSD 0.6 lên 0.7 (cột FR được gán, cách viết CR số 4); bảng gán yêu cầu 0.2 lên 0.3 (sinh lại vì câu phát biểu FR có thêm mã) |
| DDD | DDD-08 0.1 lên 0.2 (một mã ví dụ) |
| Kế hoạch triển khai | Không đổi TSK. `tools/plan/gen.py --check` đạt; `tools/tsd-ddd/verify.py` đạt |
| Mã nguồn | Chỉ `tools/plan/design.py` (một biểu thức đọc dòng) |
| Tỷ lệ phủ | BRQ tới FR, NFR từ 79,3 % lên 83,5 %; FR tới BR từ 18,7 % lên 38,3 %; FR tới API từ 4,1 % lên 6,8 %. Hai tỷ lệ sau thấp vì nhiều FR không có quy tắc hay API riêng, không phải vi phạm |

## 5. Chạy thử trên bản sao

Trên một bản sao của repo tại commit của CR số 7: chạy `python3 tools/dev/cr-008-apply.py .`, sinh lại bảng gán yêu cầu bằng `python3 tools/tsd-ddd/gen.py`, rồi `sdlc migrate .` và `sdlc check .`.

| Chỉ số | Trước | Sau |
|---|---|---|
| Vi phạm | 142 | 0 |
| Liên kết | 1.781 | 2.158 |
| Tệp thay đổi | | 18 (17 tài liệu và `tools/plan/design.py`), 142 dòng thêm, 132 dòng bỏ |

## 6. Cách áp dụng sau khi duyệt

1. Chạy `tools/dev/cr-008-apply.py` trên repo, sinh lại bảng gán yêu cầu, tăng phiên bản và thêm dòng bảng ghi nhận thay đổi cho từng tài liệu ở mục 4, cập nhật mục lục README.
2. Chạy `tools/tsd-ddd/verify.py`, `tools/plan/gen.py --check` và bộ test; commit cục bộ (cuối pha mới đẩy).
3. Sau đó chủ sản phẩm chạy `sdlc migrate` trên repo thật trong commit riêng (TSK-012); `sdlc check` phải cho 0 vi phạm. Khi chuyển, các bộ sinh trong `tools/tsd-ddd` và `tools/plan` cần sửa tên tệp sang `.vi.md` trong cùng đợt.
