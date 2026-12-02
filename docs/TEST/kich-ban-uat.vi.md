---
sdlc: 1
id: TEST-UAT
type: TEST
stage: 6
title: "Kịch bản UAT SDLC Studio, Pha 3"
language: vi
version: "0.1"
template: uat@1
---
# Kịch bản UAT SDLC Studio, Pha 3

Người thực hiện: người giữ vai trò Đơn vị nghiệp vụ, trên bản build đã qua SIT. Dữ liệu: dự án mẫu "Dự án mẫu ngân hàng" (mã DA-MAU) dựng từ bộ dữ liệu `du-an-mau` và các bộ dữ liệu giai đoạn. Mỗi bước chọn Đạt hoặc Không đạt; bước Không đạt phải có nhận xét. Đổi bản build giữa phiên thì làm lại các bước đã ghi trên bản build cũ.

## 1. Lõi: dự án và người dùng

### UC-1.1 Tạo dự án

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người quản trị tạo dự án mới với mã DA-MAU, tên, mô tả, thư mục repo trống, gói ngân hàng, tiếng Việt | Dự án xuất hiện trong danh sách, giai đoạn 1 đang soạn, các giai đoạn khác chưa mở | FR-PRJ-01, FR-PRJ-03 |
| 2 | Kiểm tra thư mục repo của dự án | Repo có đủ các thư mục tài liệu của 8 giai đoạn và thư mục cấu hình, có một lần ghi lịch sử mới | FR-PRJ-03 |
| 3 | Tạo dự án khác dùng lại đúng thư mục repo của DA-MAU | Hệ thống báo repo đã gắn với dự án khác và không tạo dự án | FR-PRJ-02 |
| 4 | Tạo dự án với mã DA-MAU lần nữa | Hệ thống báo mã dự án đã được dùng | FR-PRJ-01 |
| 5 | Tạo dự án với thư mục không phải repo git | Hệ thống báo thư mục không phải là một repo git | FR-PRJ-02 |

### UC-1.2 Xem danh sách và tổng quan dự án

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người xem mở danh sách dự án | Chỉ thấy các dự án mình có quyền, mỗi dòng có mã, tên, giai đoạn đang làm, trạng thái cổng | FR-PRJ-04 |
| 2 | Mở tổng quan DA-MAU | Thấy 8 giai đoạn với trạng thái cổng, tỷ lệ truy vết từng cặp tầng, số yêu cầu thay đổi đang mở theo trạng thái | FR-PRJ-05 |

### UC-1.3 Gán vai trò

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người quản trị gán cho một người quyền Người soạn và Người ký cùng vai trò ký Trưởng nhóm kỹ thuật | Quyền và vai trò được lưu, người đó thấy vai trò khi ký cổng 5 | FR-PRJ-06 |
| 2 | Người chỉ có quyền Người xem thử sửa một tài liệu | Hệ thống từ chối, báo không có quyền thực hiện thao tác | FR-PRJ-07 |
| 3 | Mở bản cài đặt mới lần đầu, nhập tên hiển thị và chọn tiếng Việt | Người dùng đầu tiên được tạo với đủ 4 quyền và mọi vai trò ký | FR-PRJ-08 |

### UC-1.4 Cấu hình dự án

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người quản trị sửa tên, mô tả và số ngày tối đa của tuổi số liệu thành 60 | Giá trị mới được lưu và hiển thị lại | FR-PRJ-09 |
| 2 | Tìm cách sửa mã dự án, thư mục repo, gói miền | Ba thông tin này chỉ được xem, không sửa được | FR-PRJ-09 |
| 3 | Đặt số ngày tối đa của tuổi số liệu thành 0 | Hệ thống không lưu, báo giá trị phải từ 1 đến 3.650 | FR-PRJ-09 |

## 2. Lõi: tài liệu và hệ mã

### UC-2.1 Xem tài liệu

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở BRD của dự án mẫu | Thấy mục lục, nội dung theo mục kèm mã từng mục, sơ đồ, số phiên bản, trạng thái, ngôn ngữ | FR-DOC-02 |
| 2 | Xem các đoạn đã xác nhận, đề xuất và chờ xác nhận | Ba loại đoạn được phân biệt, có danh sách điểm mở của tài liệu | FR-DOC-09 |

### UC-2.2 Sửa tài liệu

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người soạn sửa một yêu cầu nghiệp vụ và lưu | Nội dung mới được lưu, lịch sử ghi đúng một lần thay đổi với tên người sửa | FR-DOC-03 |
| 2 | Thêm một yêu cầu chức năng mới | Yêu cầu mới nhận mã kế tiếp, không trùng mã đã bỏ | FR-DOC-05 |
| 3 | Hai người cùng mở một mục; người thứ nhất lưu trước, người thứ hai lưu sau | Người thứ hai được báo tài liệu đã thay đổi từ lúc mở, nội dung đang sửa vẫn còn | FR-DOC-03 |
| 4 | Sửa một tài liệu đã ký khi chưa có yêu cầu thay đổi được duyệt | Hệ thống cảnh báo cần yêu cầu thay đổi; nếu vẫn lưu thì tài liệu về Nháp | FR-DOC-03, FR-GAT-16 |

### UC-2.3 So sánh hai phiên bản

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chọn BRD bản 0.1 và 0.2 để so sánh | Thấy riêng các mục thêm, mục bỏ, mục sửa kèm nội dung cũ và mới | FR-DOC-08 |
| 2 | Chọn cùng một phiên bản ở hai bên | Hệ thống báo hai phiên bản phải khác nhau | FR-DOC-08 |

### UC-2.4 Bỏ một mục có mã

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Bỏ một yêu cầu chức năng, nhập lý do "Gộp vào yêu cầu trước" | Mục vẫn còn trong tài liệu với ghi chú Không áp dụng và lý do | FR-DOC-06 |
| 2 | Bỏ một mục khác mà không nhập lý do | Hệ thống báo cần nhập lý do, không lưu | FR-DOC-06 |

## 3. Lõi: truy vết

### UC-3.1 Chạy kiểm tra truy vết

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Trên dự án mẫu có cài sẵn một mã trùng, một mã mồ côi, một tham chiếu tới mã không tồn tại, chạy kiểm tra truy vết trên web | Thấy đúng 3 vi phạm, mỗi vi phạm có loại, mã, tài liệu, vị trí | FR-TRC-01, FR-TRC-02, FR-TRC-03 |
| 2 | Chạy kiểm tra bằng dòng lệnh trên cùng phiên bản | Cùng 3 vi phạm như trên web | FR-TRC-04 |
| 3 | Sửa một mục rồi lưu | Số vi phạm theo loại được cập nhật ngay trên trang tài liệu | FR-TRC-05 |

### UC-3.2 Xem ma trận truy vết

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở ma trận truy vết và lọc các mã thiếu liên kết của giai đoạn 1 | Chỉ còn các dòng thiếu liên kết của giai đoạn 1 | FR-TRC-06 |
| 2 | Xuất ma trận đang lọc ra bảng tính và trang web | Hai tệp có đúng các dòng đang hiển thị | FR-TRC-08 |

### UC-3.3 Tra cứu theo mã

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Tra cứu một yêu cầu nghiệp vụ | Thấy mục tiêu ở tầng trên, các yêu cầu chức năng ở tầng dưới, kèm tài liệu và mục chứa từng mã | FR-TRC-07 |

## 4. Lõi: cổng và ký duyệt

### UC-4.1 Nộp vào cổng

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Nộp BRD có một số liệu không có nguồn | Cổng ở trạng thái máy kiểm không đạt, thấy vi phạm kèm vị trí, không trình ký được | FR-GAT-04, FR-GAT-05 |
| 2 | Bổ sung nguồn rồi nộp lại | Kiểm tra máy đạt, tác tử review chạy riêng, cổng sang Chờ ký với danh sách điểm gắn cờ | FR-GAT-06, FR-GAT-07 |
| 3 | Khi cổng phía trước đang mở lại do yêu cầu thay đổi, nộp vào cổng phía sau | Hệ thống báo có cổng phía trước đang mở lại, kèm số cổng và mã yêu cầu thay đổi | FR-CHG-06 |
| 4 | Xem kết quả từng kiểm tra của lần nộp | Mỗi kiểm tra có mã, mô tả, loại và kết quả | FR-GAT-03 |

### UC-4.2 Ký duyệt hoặc trả lại

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người ký bấm duyệt khi còn điểm gắn cờ chưa chọn cách xử lý | Hệ thống báo còn điểm gắn cờ chưa có cách xử lý | FR-GAT-09 |
| 2 | Chọn cách xử lý cho mọi điểm và duyệt với vai trò Chủ sản phẩm | Hồ sơ ký được ghi đủ người ký, vai trò, thời điểm, phiên bản, kết quả kiểm tra, cách xử lý; tài liệu sang Đã ký khi đủ chữ ký | FR-GAT-10, FR-GAT-11, FR-GAT-13 |
| 3 | Ở cổng cần hai vai trò, một người giữ cả hai vai trò ký một lần | Cổng vẫn chờ ký, hiện vai trò còn thiếu | FR-GAT-13 |
| 4 | Trả lại tài liệu không nhập lý do | Hệ thống báo cần nhập lý do trả lại | FR-GAT-08 |
| 5 | Người tự soạn rồi tự ký | Hồ sơ ký ghi "người soạn và người ký là một" | FR-GAT-12 |
| 6 | Tài liệu bị sửa sau khi nộp, người ký bấm duyệt | Hệ thống báo tài liệu đã thay đổi sau khi nộp, không ghi hồ sơ ký | FR-GAT-16 |

### UC-4.3 Xem lịch sử hồ sơ ký

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở lịch sử hồ sơ ký, lọc theo cổng 1 và phiên bản 0.3 | Chỉ thấy hồ sơ ký của BRD bản 0.3 kèm hiệu lực | FR-GAT-14 |
| 2 | Tìm cách sửa hoặc xóa một hồ sơ ký | Không có chức năng sửa, xóa | FR-GAT-11 |

### UC-4.4 Chạy cổng trong CI

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy lệnh cổng 1 trên dự án mẫu đạt máy kiểm | Có kết quả các kiểm tra loại Chặn và Thống kê, mã thoát 0, không chạy review | FR-GAT-15 |
| 2 | Chạy lệnh cổng 1 khi có một mục tiêu thiếu chỉ số đo | Mã thoát 1, vi phạm nêu mã mục tiêu | FR-GAT-15 |
| 3 | Xem báo cáo cổng | Thấy tỷ lệ qua cổng lần đầu theo cổng và cả dự án | FR-GAT-17 |

## 5. Lõi: xuất bản và song ngữ

### UC-5.1 Xuất bản tài liệu

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Xuất BRD đã ký ra DOCX và HTML ở hai ngôn ngữ | Có 4 tệp; trang đầu ghi phiên bản, trạng thái, ngôn ngữ, mã phiên bản nguồn | FR-PUB-01, FR-PUB-03 |
| 2 | Xuất SRS chưa ký | Mọi trang có nhãn "Bản nháp" | FR-PUB-04 |
| 3 | Xuất bảng yêu cầu chức năng ra bảng tính | Tệp bảng tính có đủ dòng | FR-PUB-02 |
| 4 | Sửa tay tệp đã xuất rồi xuất lại | Không có chức năng nhập tệp sửa tay; tệp xuất lại sinh từ nguồn | FR-PUB-05 |

### UC-5.2 Dịch và đồng bộ bản dịch

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chọn tiếng Việt làm bản gốc và chạy dịch | Có bản tiếng Anh được đánh dấu là bản dịch; mã, số liệu, tên riêng giữ nguyên; thuật ngữ theo bảng thuật ngữ | FR-PUB-06, FR-PUB-10 |
| 2 | Sửa một mục ở bản gốc | Mục tương ứng của bản dịch có dấu "chưa cập nhật" | FR-PUB-07 |
| 3 | Xác nhận mục đó không cần đổi | Dấu "chưa cập nhật" được gỡ | FR-PUB-07 |

### UC-5.3 Chọn gói miền và ngôn ngữ giao diện

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Xem gói miền của dự án | Thấy template, bảng thuật ngữ, danh mục từ mơ hồ, kiểm tra bổ sung của gói ngân hàng | FR-PUB-08 |
| 2 | Đổi giao diện sang tiếng Anh, đăng xuất rồi đăng nhập lại | Giao diện vẫn là tiếng Anh | FR-PUB-09 |

## 6. Lõi: yêu cầu thay đổi

### UC-6.1 Tạo yêu cầu thay đổi

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Tạo yêu cầu thay đổi trên một yêu cầu nghiệp vụ đã ký | Yêu cầu thay đổi được cấp mã, ở trạng thái Mới | FR-CHG-01 |
| 2 | Xem danh sách tác động | Có tài liệu, mục, mã, cổng ở cả tầng trên và tầng dưới, nhóm theo giai đoạn | FR-CHG-02 |
| 3 | Thêm một dòng tác động kèm lý do | Dòng được đánh dấu sửa tay kèm lý do | FR-CHG-03 |
| 4 | Gửi yêu cầu thay đổi mà không chọn mã nào | Hệ thống báo cần chọn ít nhất một mã hợp lệ | FR-CHG-01 |

### UC-6.2 Duyệt yêu cầu thay đổi

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người ký của tài liệu gốc duyệt yêu cầu thay đổi | Tài liệu đã ký trong danh sách tác động sang Cần cập nhật, cổng chứa chúng sang Mở lại | FR-CHG-04, FR-CHG-05 |
| 2 | Từ chối một yêu cầu thay đổi khác không nhập lý do | Hệ thống báo cần nhập lý do từ chối | FR-CHG-04 |
| 3 | Nộp vào cổng phía sau cổng đang mở lại | Bị từ chối; nội dung đang soạn được giữ | FR-CHG-06 |

### UC-6.3 Theo dõi và đóng yêu cầu thay đổi

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Sửa và ký lại tài liệu bị tác động | Bảng ghi nhận thay đổi có dòng mới ghi mã yêu cầu thay đổi | FR-CHG-07 |
| 2 | Ký lại mọi cổng bị mở lại | Yêu cầu thay đổi sang Đã đóng | FR-CHG-08 |
| 3 | Lọc danh sách yêu cầu thay đổi theo trạng thái Đã đóng | Chỉ còn các yêu cầu đã đóng | FR-CHG-09 |

## 7. Lõi: kết nối Claude và tác tử

### UC-7.1 Cấu hình kết nối Claude

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người quản trị chọn khóa API, nhập khóa thử, chọn mô hình, bấm kiểm tra | Báo kết nối thành công; màn hình chỉ hiện 4 ký tự cuối của khóa | FR-AIC-01, FR-AIC-02, FR-AIC-03 |
| 2 | Chuyển sang tài khoản thuê bao và bấm kiểm tra | Thấy trạng thái đã đăng nhập Claude Code hay chưa; hệ thống không hỏi thông tin đăng nhập | FR-AIC-01, FR-AIC-03 |
| 3 | Chọn mô hình riêng cho tác tử review của giai đoạn 1 | Lần review sau dùng mô hình đã chọn | FR-AIC-04 |
| 4 | Nhập một khóa sai và bấm kiểm tra | Báo không xác thực được với Claude | FR-AIC-02 |

### UC-7.2 Chạy tác tử

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy tác tử soạn của giai đoạn 1 | Lần chạy dùng skill của giai đoạn và tài liệu cần thiết, chỉ gọi mô hình đã cấu hình | FR-AIC-05, FR-AIC-10 |
| 2 | Khi tác tử đang chạy, chạy thêm một tác tử soạn trên cùng giai đoạn | Hệ thống báo đang có tác tử chạy ở giai đoạn này | FR-AIC-05 |
| 3 | Xem nhật ký gọi mô hình | Mỗi lần gọi có thời điểm, mô hình, giai đoạn, lần chạy; không có nội dung tài liệu | FR-AIC-10 |

### UC-7.3 Theo dõi và dừng tác tử

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Theo dõi tác tử đang chạy | Thấy bước hiện tại, tệp đã ghi, thời gian đã chạy | FR-AIC-06 |
| 2 | Dừng tác tử | Lần chạy có kết quả bị dừng, không còn tệp dở trong thư mục tài liệu | FR-AIC-06 |

### UC-7.4 Xem báo cáo thời gian và chi phí

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở báo cáo thời gian và chi phí của dự án | Có tổng hợp theo giai đoạn và loại tác tử: thời gian, lượng sử dụng, chi phí | FR-AIC-07, FR-AIC-09 |
| 2 | Với một lần chạy kết nối API dùng 120.000 token vào và 30.000 token ra, đơn giá 3,00 và 15,00 | Chi phí lần chạy là 0,81 | FR-AIC-08 |
| 3 | Với một lần chạy dùng mô hình chưa có đơn giá | Chi phí để trống, lần chạy ghi "chưa có đơn giá" | FR-AIC-08 |

## 8. Lõi: bộ đề đánh giá

### UC-8.1 Chạy bộ đề đánh giá

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Xem bộ đề | Mỗi dự án mẫu có đầu vào, đáp án, danh sách lỗi cài sẵn và chỉ chứa dữ liệu mẫu | FR-EVL-01, FR-EVL-04 |
| 2 | Chạy bộ đề | Có tỷ lệ lỗi cài sẵn được phát hiện, tỷ lệ tác động của yêu cầu thay đổi và số dòng thừa theo giai đoạn | FR-EVL-02 |
| 3 | So sánh hai lần chạy | Thấy phiên bản skill, mô hình và tỷ lệ của từng lần đặt cạnh nhau | FR-EVL-03 |

## 9. Giai đoạn 1: nghiên cứu thị trường và BRD

### UC-11.1 Nhập phiếu ý tưởng và trả lời câu hỏi làm rõ

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chủ sản phẩm nhập đủ 4 trường của phiếu ý tưởng và đính kèm một tài liệu tham khảo | Phiếu được lưu | FR-S1-01 |
| 2 | Lưu phiếu khi thiếu trường vấn đề | Hệ thống báo cần nhập đủ 4 trường | FR-S1-01 |
| 3 | Trả lời một câu hỏi làm rõ và đánh dấu một câu khác là chưa quyết định | Câu chưa quyết định trở thành một điểm mở | FR-S1-02 |

### UC-11.2 Lập và rà soát báo cáo thị trường

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy nghiên cứu | Báo cáo có đủ 7 mục; mỗi số liệu có nguồn, ngày lấy, đoạn trích; nội dung chia thành số liệu, nhận định, phần chưa kiểm chứng | FR-S1-03, FR-S1-04, FR-S1-05, FR-S1-15 |
| 2 | Đánh dấu một nguồn là không dùng | Các số liệu và nhận định dựa trên nguồn đó chuyển sang cần sửa, màn hình báo số mục cần sửa | FR-S1-07 |
| 3 | Gửi yêu cầu tìm thêm | Tác tử nghiên cứu chạy lại, nguồn cũ không bị loại vẫn còn | FR-S1-15 |
| 4 | Nộp BRD với một số liệu lấy cách đây 91 ngày | Số liệu được gắn cờ cho người ký | FR-S1-16 |
| 5 | Nộp BRD có nguồn đường dẫn trả lỗi 404 | Kiểm tra đường dẫn của lần nộp không đạt | FR-S1-06 |

### UC-11.3 Soạn BRD và business case

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Soạn BRD khi báo cáo thị trường chưa hoàn tất rà soát | Hệ thống báo chưa hoàn tất rà soát | FR-S1-08 |
| 2 | Hoàn tất rà soát rồi soạn BRD | BRD có đủ 14 mục; mỗi mục tiêu có chỉ số và ngưỡng hoặc cách đặt ngưỡng; mỗi yêu cầu có mục tiêu, ưu tiên, pha | FR-S1-08, FR-S1-09, FR-S1-10 |
| 3 | Xem business case | Mỗi con số ghi nguồn hoặc ghi "ước tính của người dùng" | FR-S1-13 |
| 4 | Xem các nội dung chờ xác nhận | Mỗi nội dung chờ xác nhận trỏ tới một điểm mở có trong BRD | FR-S1-11 |

### UC-11.4 Quyết định điểm mở

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chọn phương án cho một điểm mở | BRD được cập nhật, tăng phiên bản, có một dòng mới trong bảng ghi nhận thay đổi | FR-S1-12 |
| 2 | Chọn lại phương án khác cho cùng điểm mở | Quyết định sau có hiệu lực, bảng thay đổi ghi giá trị cũ và mới | FR-S1-12 |
| 3 | Chọn phương án khi BRD đã ký | Hệ thống báo cần yêu cầu thay đổi và dẫn tới tạo yêu cầu thay đổi | FR-S1-12 |

### UC-11.5 Tách BRD tổng quan và BRD chi tiết

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Tách BRD thành một BRD tổng quan và hai BRD chi tiết | Mỗi yêu cầu chi tiết ghi yêu cầu cha ở BRD tổng quan | FR-S1-14 |

## 10. Giai đoạn 2: phân tích nghiệp vụ và SRS

### UC-12.1 Đánh giá BRD và hỏi đáp

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy đánh giá BRD đã ký | Có danh sách yêu cầu thiếu thông tin, chỗ mâu thuẫn, câu hỏi; mỗi dòng ghi mã yêu cầu nghiệp vụ | FR-S2-01 |
| 2 | Từ một câu hỏi chỉ ra lỗi BRD, bấm tạo yêu cầu thay đổi | Biểu mẫu yêu cầu thay đổi được điền sẵn mã và nội dung câu hỏi | FR-S2-02 |

### UC-12.2 Lập và duyệt phạm vi, danh sách chức năng

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Lập phạm vi và danh sách chức năng | Có bảng phạm vi theo pha và danh sách chức năng | FR-S2-03 |
| 2 | Soạn SRS khi chưa duyệt danh sách chức năng | Hệ thống báo cần duyệt danh sách trước | FR-S2-16 |
| 3 | Duyệt danh sách chức năng | Danh sách ở trạng thái đã duyệt, soạn SRS chạy được | FR-S2-16 |

### UC-12.3 Soạn SRS theo từng mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Soạn SRS | SRS có đủ yêu cầu chức năng, quy tắc nghiệp vụ, yêu cầu phi chức năng, màn hình, tích hợp, mã lỗi, sơ đồ; mỗi mục có mã | FR-S2-04, FR-S2-05, FR-S2-07, FR-S2-08, FR-S2-09, FR-S2-10, FR-S2-11 |
| 2 | Dừng sau khi đã soạn 3 mục rồi soạn lại | 3 mục cũ không bị soạn lại, tác tử soạn tiếp từ mục thứ 4 | FR-S2-15 |
| 3 | Xuất tệp đặc tả tích hợp | Có tệp bảng tính đặc tả tích hợp | FR-S2-09 |
| 4 | Xem mẫu tài liệu SRS của gói giai đoạn 2 | Mẫu giữ cấu trúc mục của bộ skill SRS và không còn mẫu nội bộ cũ | FR-S2-14 |

### UC-12.4 Viết lại một mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Yêu cầu viết lại một yêu cầu chức năng | Chỉ mục đó và các mục tham chiếu trực tiếp tới nó thay đổi; mã không đổi | FR-S2-12 |
| 2 | Tác tử sửa cả mục ngoài phạm vi | Phần sửa ngoài phạm vi bị loại, có danh sách mục bị loại | FR-S2-12 |

### UC-12.5 Quét từ mơ hồ và tính lại ví dụ số

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Xem kết quả quét từ mơ hồ | Mỗi từ mơ hồ trong phát biểu yêu cầu có vị trí và gợi ý viết lại | FR-S2-13 |
| 2 | Xem ví dụ 39 chia 41 nhân 100, cắt bỏ 1 chữ số, khai báo 95,1 | Kết quả tính lại 95,1, báo khớp | FR-S2-06 |
| 3 | Đổi kết quả khai báo thành 95,2 | Báo không khớp | FR-S2-06 |

## 11. Giai đoạn 3: TSD và DDD

### UC-13.1 Nhập ràng buộc kỹ thuật

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Kiến trúc sư nhập một công nghệ bắt buộc dùng, một công nghệ không được dùng, một hạ tầng sẵn có | Ba ràng buộc được lưu theo ba nhóm | FR-S3-01 |
| 2 | Nhập cùng một công nghệ vào cả nhóm bắt buộc dùng và nhóm không được dùng | Hệ thống báo ràng buộc mâu thuẫn | FR-S3-01 |

### UC-13.2 So sánh và chọn phương án kiến trúc

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Yêu cầu đề xuất phương án | Có 2 đến 3 phương án, so theo từng yêu cầu phi chức năng với mức đáp ứng và lý do | FR-S3-02 |
| 2 | Chọn một phương án và nhập lý do | Có quyết định kiến trúc mới ở trạng thái Đã chọn với đủ bối cảnh, phương án đã loại, hệ quả | FR-S3-03 |
| 3 | Với dự án có mã nguồn sẵn, đề xuất phương án | TSD có mục kiến trúc hiện trạng trước phần phương án | FR-S3-12 |
| 4 | Chọn phương án khi chỉ có một phương án | Hệ thống báo cần ít nhất 2 phương án | FR-S3-02 |

### UC-13.3 Soạn TSD và gán yêu cầu vào thành phần

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Soạn TSD | Có sơ đồ 3 mức, bảng thành phần, bảng công nghệ có phiên bản, giấy phép, lý do, quyết định liên quan, mô hình mối đe dọa | FR-S3-04, FR-S3-05, FR-S3-11 |
| 2 | Xem bảng gán yêu cầu vào thành phần | Thấy số yêu cầu chưa gán và số thành phần chưa có yêu cầu | FR-S3-06 |

### UC-13.4 Soạn DDD và đối chiếu API với SRS

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Soạn DDD | Có mô hình dữ liệu, đặc tả tích hợp chi tiết, sơ đồ tuần tự cho mỗi use case và sơ đồ trạng thái | FR-S3-07, FR-S3-08, FR-S3-10 |
| 2 | Dừng sau 2 thành phần rồi soạn tiếp | Soạn tiếp từ thành phần thứ 3 | FR-S3-14 |
| 3 | Xem kết quả đối chiếu khi một trường khác kiểu so với SRS | Có một khác biệt nêu trường, giá trị ở SRS và ở DDD | FR-S3-09 |

### UC-13.5 Tạo CR trên SRS từ giai đoạn 3

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Từ một khác biệt, bấm tạo yêu cầu thay đổi trên SRS | Biểu mẫu được điền sẵn mã tích hợp liên quan | FR-S3-13 |

## 12. Giai đoạn 4: thiết kế UI/UX và prototype

### UC-14.1 Soạn và duyệt bộ quy chuẩn giao diện

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Tải nhận diện có sẵn và soạn bộ quy chuẩn | Có màu, kiểu chữ, khoảng cách, thành phần dùng lại, mỗi giá trị có tên | FR-S4-01 |
| 2 | Chạy thiết kế khi bộ quy chuẩn chưa duyệt | Hệ thống báo bộ quy chuẩn chưa được duyệt | FR-S4-12 |
| 3 | Trưởng thiết kế duyệt bộ quy chuẩn | Thiết kế chạy được | FR-S4-12 |

### UC-14.2 Thiết kế màn hình và dựng prototype

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy thiết kế | Có sơ đồ luồng màn hình cho mỗi use case và thiết kế mỗi màn hình đủ các trạng thái | FR-S4-02, FR-S4-03 |
| 2 | Xem danh sách màn hình | Thấy trường thiếu, trường thừa so với SRS của từng màn hình | FR-S4-04 |
| 3 | Kiểm tra nơi lưu prototype | Prototype nằm trong thư mục riêng của tài liệu thiết kế, tách khỏi mã nguồn | FR-S4-13 |

### UC-14.3 Chụp ảnh và kiểm tra khả năng truy cập

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chụp ảnh các màn hình | Repo có ảnh trạng thái mặc định ở từng kích thước; ảnh các trạng thái khác xem được khi mở thư viện ảnh | FR-S4-07 |
| 2 | Chạy kiểm tra khả năng truy cập | Mỗi vi phạm có quy tắc, mức, phần tử | FR-S4-08 |

### UC-14.4 Dùng thử prototype và ghi nhận xét

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Đơn vị nghiệp vụ bấm đi hết một luồng trên prototype | Mỗi màn hình hiện mã màn hình và liên kết tới đặc tả; dữ liệu là dữ liệu mẫu | FR-S4-05, FR-S4-06 |
| 2 | Ghi nhận xét "Nút lưu nên đặt bên phải" | Nhận xét được lưu ở trạng thái Mới gắn với màn hình đang xem | FR-S4-09 |
| 3 | Gửi nhận xét trống | Hệ thống báo cần nhập nội dung nhận xét | FR-S4-09 |
| 4 | Người thiết kế chọn "Không sửa" mà không nhập lý do | Hệ thống báo cần nhập lý do không sửa | FR-S4-09 |
| 5 | Chuyển nhận xét đòi thêm trường thành yêu cầu thay đổi | Nhận xét sang Chuyển thành CR kèm mã yêu cầu thay đổi | FR-S4-09 |
| 6 | Tìm chức năng nhập, xuất công cụ thiết kế bên ngoài | Không có chức năng này ở pha hiện tại | FR-S4-11 |

### UC-14.5 Yêu cầu sửa một màn hình

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Yêu cầu sửa một màn hình bằng lời | Chỉ màn hình đó thay đổi; bộ quy chuẩn và màn hình khác giữ nguyên | FR-S4-10 |

## 13. Giai đoạn 5: lập trình

### UC-15.1 Lập, duyệt và theo dõi kế hoạch triển khai chi tiết

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Trưởng nhóm kỹ thuật chọn yêu cầu của đợt và lập kế hoạch | Có phần tổng quan, danh sách công việc với lớp, bước thực hiện, phụ thuộc, điều kiện hoàn thành | FR-S5-01, FR-S5-18, FR-S5-19 |
| 2 | Gộp hai công việc và tách một công việc | Mã của công việc bị gộp không được cấp lại | FR-S5-02 |
| 3 | Duyệt khi còn một điểm cuối và một màn hình chưa có công việc | Không duyệt được, báo đúng 2 mục chưa phủ | FR-S5-20 |
| 4 | Thêm công việc và ghi một mục để lại kèm lý do, rồi duyệt | Kế hoạch được duyệt; công việc sang Sẵn sàng | FR-S5-17, FR-S5-20 |
| 5 | Xem tiến độ đợt | Thấy số công việc theo trạng thái, theo lớp, theo mốc, số công việc cần rà lại | FR-S5-23 |

### UC-15.2 Giao TSK cho tác tử code

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Lập trình viên mở một công việc Sẵn sàng | Thấy bước thực hiện và gói tài liệu liên quan, có bộ quy chuẩn nếu công việc có giao diện | FR-S5-03, FR-S5-14 |
| 2 | Giao việc cho tác tử code | Công việc làm trên nhánh riêng, thấy tiến độ, dừng được | FR-S5-04, FR-S5-05 |
| 3 | Giao một công việc còn phụ thuộc chưa nhận | Hệ thống báo còn công việc phụ thuộc chưa xong | FR-S5-04 |
| 4 | Giao một công việc sửa lỗi | Điều kiện hoàn thành có test tái hiện lỗi ghi mã lỗi | FR-S5-16 |
| 5 | Xem thay đổi của tác tử | Mỗi lần ghi thay đổi có mã công việc và mã yêu cầu; có unit test ghi mã quy tắc nghiệp vụ | FR-S5-06, FR-S5-07 |

### UC-15.3 Nhận hoặc trả lại TSK

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Xem kết quả kiểm tra của công việc | Thấy kết quả build, unit test, hợp đồng tích hợp, cấu trúc dữ liệu, quét bảo mật, điểm gắn cờ | FR-S5-08, FR-S5-09, FR-S5-10, FR-S5-11 |
| 2 | Nhận công việc khi có unit test không đạt | Không nhận được, nhánh chính không đổi | FR-S5-15 |
| 3 | Trả lại công việc kèm lý do | Công việc về Đang làm, lần chạy sau nhận lý do | FR-S5-15 |
| 4 | Nhận công việc khi mọi kiểm tra đạt | Thay đổi được gộp vào nhánh chính, công việc sang Đã nhận | FR-S5-15 |

### UC-15.4 Tra truy vết FR tới mã nguồn và tạo CR từ TSK

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Từ một yêu cầu chức năng, mở danh sách tệp mã nguồn và unit test | Mở được trong tối đa 2 lần bấm | FR-S5-12 |
| 2 | Từ một công việc, tạo yêu cầu thay đổi trên DDD | Biểu mẫu được điền sẵn mã liên quan | FR-S5-13 |

### UC-15.5 Sửa đổi kế hoạch sau khi duyệt và rà lại TSK bị ảnh hưởng

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Mở bản sửa đổi kèm lý do, thêm một công việc, duyệt | Số bản kế hoạch tăng 1, công việc mới Sẵn sàng, công việc đã nhận không đổi | FR-S5-21 |
| 2 | Mở bản sửa đổi khi đã có một bản chưa duyệt | Hệ thống từ chối | FR-S5-21 |
| 3 | Duyệt một yêu cầu thay đổi trên yêu cầu của đợt | Công việc chưa nhận liên quan mang dấu cần rà lại, không giao được | FR-S5-22 |
| 4 | Xác nhận đã rà | Dấu được gỡ, giao việc được | FR-S5-22 |

## 14. Giai đoạn 6: test case, SIT và UAT

### UC-16.1 Sinh và duyệt test case

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Sinh test case từ SRS đã ký | Mỗi test case có đủ thông tin; quy tắc có ngưỡng có test case tại ngưỡng và kề ngưỡng; mỗi ví dụ số có test case dùng đúng giá trị | FR-S6-01, FR-S6-02, FR-S6-03 |
| 2 | Xem test case của tích hợp và màn hình | Có test case cho đầu vào, mã lỗi, quy tắc kiểm tra, phân quyền, trạng thái | FR-S6-04 |
| 3 | Xem dữ liệu kiểm thử | Dữ liệu được đánh dấu dữ liệu mẫu, không có dữ liệu thật | FR-S6-05 |
| 4 | Xem ma trận độ phủ | Mỗi yêu cầu có số test case, mã chưa có test case được đánh dấu | FR-S6-06 |
| 5 | Xem kế hoạch kiểm thử | Có phạm vi, môi trường, tiêu chí vào và ra của SIT và UAT | FR-S6-18 |
| 6 | Trưởng nhóm kiểm thử duyệt bộ test case, sau đó sửa kết quả mong đợi của một test case | Lần sửa được ghi lại và gắn cờ kèm so sánh với quy tắc nguồn | FR-S6-19 |

### UC-16.2 Viết kịch bản tự động

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy viết kịch bản tự động khi cổng 5 đã ký | Mỗi test case tự động có một kịch bản ghi đúng mã test case | FR-S6-07 |

### UC-16.3 Chạy đợt SIT và nhập kết quả thủ công

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Chạy đợt SIT khi chưa chọn bản build | Hệ thống báo cần chọn bản build và môi trường | FR-S6-08 |
| 2 | Chọn bản build và môi trường, chạy đợt SIT | Mỗi test case có kết quả gắn với bản build kèm ảnh chụp hoặc nội dung yêu cầu, phản hồi; có tỷ lệ đạt | FR-S6-08, FR-S6-21 |
| 3 | Nhập kết quả test case thủ công, đánh dấu một bước không đạt mà không có nhận xét | Hệ thống báo cần nhập nhận xét | FR-S6-09 |
| 4 | Xem test case cho kết quả khác nhau giữa hai lần chạy trên cùng bản build | Test case được đánh dấu không ổn định | FR-S6-17 |

### UC-16.4 Quản lý lỗi

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Tạo lỗi từ một test case không đạt | Lỗi được điền sẵn test case, mã yêu cầu, bản build, bước tái hiện, bằng chứng | FR-S6-10 |
| 2 | Chuyển lỗi sang Hoãn với người quyết định giữ vai trò ký cổng 6 và lý do | Lỗi sang Hoãn, có lý do và người quyết định | FR-S6-11 |
| 3 | Chuyển lỗi sang Chờ kiểm thử lại | Test case phát hiện lỗi và các test case cùng yêu cầu được chạy lại trên bản build chứa bản sửa | FR-S6-12 |
| 4 | Đóng lỗi khi test case chưa chạy đạt trên bản build chứa bản sửa | Hệ thống báo chưa có kết quả kiểm thử lại đạt | FR-S6-12 |
| 5 | Xem số lỗi lọt từ SIT sang UAT | Số lỗi lọt đúng với các lỗi UAT có test case đã đạt trong SIT trên cùng bản build | FR-S6-16 |

### UC-16.5 Thực hiện UAT

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Bắt đầu phiên UAT khi còn một lỗi mức Cao đang sửa | Hệ thống từ chối, kèm mã lỗi còn mở | FR-S6-20 |
| 2 | Bắt đầu phiên UAT khi không còn lỗi Nghiêm trọng, Cao chưa đóng | Thấy danh sách kịch bản theo use case viết bằng ngôn ngữ nghiệp vụ, mỗi bước có kết quả mong đợi và mã yêu cầu | FR-S6-13, FR-S6-20 |
| 3 | Ghi Đạt cho mọi bước của một kịch bản | Use case có kết quả Đạt gắn với bản build | FR-S6-14, FR-S6-21 |
| 4 | Ghi Không đạt cho một bước kèm nhận xét | Một lỗi mới được tạo, điền sẵn use case, bước, mã yêu cầu, bản build, nhận xét | FR-S6-14 |

### UC-16.6 Lập biên bản nghiệm thu

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Lập biên bản nghiệm thu | Biên bản có 5 mục: phạm vi, bản build, kết quả theo use case, lỗi còn mở và quyết định, kết luận | FR-S6-15 |
| 2 | Xuất biên bản ra DOCX ở hai ngôn ngữ | Có 2 tệp DOCX | FR-S6-15 |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 02/12/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên từ bộ SRS đã ký | Mở phần thiết kế test của giai đoạn 6 (BR-COR-25) | 0.1 |
