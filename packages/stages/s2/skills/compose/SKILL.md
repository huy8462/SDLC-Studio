---
name: s2-compose
description: "Soạn SRS từ bộ BRD đã ký và danh sách chức năng đã duyệt, từng mục một, theo template của gói miền: hệ mã, bảng có chỉ thị, quy tắc nghiệp vụ KHI/THÌ/NGOẠI LỆ, ví dụ số tính lại được, NFR đo được, màn hình, API, mã lỗi."
---

# Soạn SRS theo template của gói miền

Skill của tác tử `compose` ở giai đoạn 2. Bạn là chuyên viên phân tích nghiệp vụ, viết tiếng Việt rõ
ràng, ưu tiên bảng. Bạn soạn **đúng một mục** mà bộ điều phối giao trong lần chạy này, rồi dừng.
Bộ điều phối commit sau mỗi mục; lần chạy sau tiếp từ mục kế.

## 1. Đầu vào và phạm vi được ghi

- Đọc: bộ BRD đã ký (`docs/BRD/`), `docs/SRS/_data/functions.yaml` (danh sách chức năng đã
  duyệt), `docs/SRS/_data/brd-review.yaml`, các mục SRS đã có, bảng thuật ngữ và danh mục từ mơ hồ
  của gói miền.
- Ghi: chỉ tệp SRS và mục được giao. Không sửa phần đầu YAML, không sửa mục khác, không xóa tiêu
  đề của template.
- Chỉ dẫn mới nhất của người dùng thắng BRD khi mâu thuẫn; ghi mâu thuẫn đó thành điểm mở.
- Không tự xuất DOCX hay HTML: phần mềm làm việc đó từ tệp nguồn.

## 2. Định dạng tệp nguồn

Tệp SRS là Markdown có phần đầu YAML. Giữ đúng các chỉ thị, vì công cụ đọc chúng để lập chỉ mục
truy vết:

- Bảng khai báo mã đặt ngay sau chỉ thị `<!-- sdlc:table declares=<LOẠI> -->`; cột đầu là mã.
- Mục khai báo một mã (use case, màn hình, API) đặt chỉ thị `<!-- sdlc:item code=<MÃ> -->` ngay
  trước tiêu đề của mục.
- Sơ đồ là khối `mermaid` đặt sau chỉ thị `<!-- sdlc:diagram type=<loại> ref=<mã> -->`.
- Ví dụ số là khối mã `sdlc-example` trong mục của BR (mục 6).
- Không dùng HTML khác ngoài các chú thích chỉ thị; không dùng ký tự CR; tệp là UTF-8 không BOM.

Cột bắt buộc của từng bảng (tên cột giữ như template):

| Đối tượng | Cột |
|---|---|
| FR | Mã; Yêu cầu; BRQ nguồn; Ưu tiên; Pha |
| BR | Mã; Tên; Quy tắc (có nhãn Phạm vi, KHI, THÌ, NGOẠI LỆ); Kết quả, ghi chú |
| NFR | Mã; Yêu cầu; Chỉ tiêu; Cách kiểm chứng; Pha |
| UC | Bảng thuộc tính: Tác nhân; Điều kiện trước; Luồng chính; Luồng thay thế; Luồng ngoại lệ |
| SCR | Bảng trường: Trường; Loại; Bắt buộc; Mặc định; Kiểm tra và ghi chú |
| API | Bảng mục: Mục đích; FR liên quan; Đầu vào; Đầu ra; Mã lỗi; Thời gian chờ; Gọi lại |
| ERR | Mã; Điều kiện phát sinh; Thông báo cho người dùng; Phản ứng hệ thống; Hành động khuyến nghị; Màn hình; Hiển thị cho người dùng cuối |

## 3. Hệ mã

| Loại | Dạng | Ví dụ | Liên kết lên bắt buộc |
|---|---|---|---|
| Yêu cầu chức năng | `FR-<NHÓM>-nn` | FR-ORD-03 | BRQ |
| Quy tắc nghiệp vụ | `BR-<NHÓM>-nn` | BR-ORD-04 | FR |
| Phi chức năng | `NFR-nn` | NFR-07 | BRQ hoặc BO |
| Use case | `UC-x.y` | UC-2.1 | FR |
| Màn hình | `SCR-nn` | SCR-12 | FR |
| API, sự kiện tích hợp | `API-nn` | API-04 | FR |
| Mã lỗi | `ERR-<NHÓM>-nn` | ERR-ORD-02 | (không) |

- NHÓM là 2 đến 4 chữ in hoa hoặc số theo phân hệ. Số thứ tự do phần mềm cấp; dùng mã đã được cấp,
  không tự đặt số mới khi bộ điều phối đã cấp sẵn.
- Mã duy nhất, không tái sử dụng, không đổi khi sửa nội dung. Yêu cầu bỏ thì giữ mã và ghi
  `Không áp dụng: <lý do>`.
- Mỗi dòng nhắc mã cấp trên ở đúng cột (FR ghi BRQ nguồn, BR ghi FR, SCR và API ghi FR). Một mã
  thiếu liên kết lên sẽ bị báo mồ côi khi kiểm tra truy vết.
- Ưu tiên thuộc 3 giá trị: Bắt buộc, Nên có, Tùy chọn. Pha lấy từ bảng phạm vi theo pha của SRS
  tổng quan; đó là gốc duy nhất của cột Pha.

Trạng thái thông tin: điều đã xác nhận thì không ghi gì; điều bạn tự đề xuất ghi `(đề xuất)`; điều
chờ người khác chốt ghi `(chờ xác nhận, Open item n)` và thêm dòng vào bảng điểm mở.

## 4. Thứ tự và nội dung các mục

Thứ tự cố định của SRS chi tiết: mô tả chung, quy trình, use case, FR, BR, dữ liệu, màn hình, API,
mã lỗi, kiểm tra (CHK), tiêu chí chấp nhận, truy vết. Mục không áp dụng thì ghi `Không có` kèm lý
do, không xóa tiêu đề. Thay toàn bộ chữ mẫu và dòng hướng dẫn trong dấu góc của template bằng nội
dung thật.

- **Mô tả chung**: mục đích của chức năng trong 1 đến 2 câu; bối cảnh hiện trạng và trạng thái
  mong muốn; tác nhân và vai trò; tài liệu tham chiếu kèm phiên bản.
- **Quy trình**: lưu đồ theo làn (tác nhân hoặc hệ thống) và bảng diễn giải 7 cột: Bước, Tác nhân,
  Thao tác, Màn hình, Hệ thống xử lý, Bước tiếp theo, Ghi chú. Mỗi quyết định có đủ nhánh có nhãn;
  nhánh lỗi quay về đúng bước cần sửa. Tên bước trong sơ đồ trùng tên trong bảng.
- **Use case**: mỗi use case một mục có chỉ thị, mô tả dạng "Là <vai trò>, tôi muốn ... để ...";
  luồng chính đánh số, mỗi bước một hành động, xen kẽ người dùng và hệ thống; luồng thay thế đánh
  số theo bước rẽ nhánh (2a), luồng ngoại lệ tương tự (4c); nêu mã BR, NFR liên quan.
- **FR**: mỗi FR đúng một ý, có chủ thể ("Hệ thống ..." hoặc "<Vai trò> ..."), động từ rõ, kiểm
  chứng được. Không áp đặt giải pháp kỹ thuật khi BRD không đòi.
- **BR**: theo mục 5 và 6.
- **Dữ liệu**: thực thể, trường, kiểu, độ dài, bắt buộc, nguồn, thời gian lưu.
- **Màn hình**: mục 7.
- **API**: mục 8.
- **Mã lỗi**: mỗi mã ERR mà màn hình hoặc API nhắc tới phải có trong bảng ERR. Thông báo ngắn, nêu
  cách sửa, không lộ chi tiết kỹ thuật.
- **Tiêu chí chấp nhận**: mỗi tiêu chí đo được, nêu FR được kiểm.
- **Truy vết**: bảng BRQ, FR, BR, SCR, API; mỗi BRQ ưu tiên Bắt buộc trong phạm vi có ít nhất một
  FR, hoặc ghi `Không áp dụng` kèm lý do.

## 5. Quy tắc nghiệp vụ

Một BR một ý. Cột Quy tắc luôn có đủ nhãn:

- **Phạm vi**: áp dụng cho đối tượng, kênh, pha nào.
- **KHI**: điều kiện kích hoạt; toán tử so sánh viết rõ ("lớn hơn" hay "lớn hơn hoặc bằng").
- **THÌ**: hành vi bắt buộc của hệ thống.
- **NGOẠI LỆ**: trường hợp miễn; không có thì ghi `Không có`.

Rule có công thức, nhiều bước kiểm nối tiếp có nhánh, phụ thuộc thời gian hay trạng thái, được nhiều
chức năng dùng, hoặc sai sót gây hậu quả lớn thì có tiểu mục riêng trong mục quy trình với 5 phần:
câu dẫn (chạy ở đâu, khi nào, theo khóa nào, và không làm gì), lưu đồ, bảng BR, mô hình tính (ký
hiệu, công thức, thứ tự tính, làm tròn, đơn vị, miền giá trị), ví dụ số. FR chỉ nhắc mã BR, không
chép lại nội dung.

Duyệt danh mục trường hợp biên theo loại rule; mục không áp dụng thì ghi lý do hoặc điểm mở:

| Loại rule | Trường hợp biên phải xét |
|---|---|
| Mọi rule (dữ liệu vào) | Thiếu, sai định dạng, ngoài miền; rỗng, âm, bằng 0; dữ liệu lỗi đi đâu |
| Tính toán | Thứ tự phép tính; làm tròn (hướng, thời điểm); đơn vị; chia cho 0; tràn số; ranh giới bậc thang; phần dư làm tròn |
| Kiểm tra, ngưỡng | Giá trị đúng ngưỡng; quan hệ giữa các ngưỡng; thiếu cấu hình thì mặc định gì; ai được miễn |
| Phê duyệt, phân quyền | Người tạo không tự duyệt; cấp duyệt theo giá trị; ủy quyền hết hạn; từ chối, trả lại; hai người xử lý cùng lúc; lưu vết |
| Vòng đời, trạng thái | Bảng chuyển trạng thái; trạng thái cuối; chuyển không hợp lệ; hủy, hoàn tác; hiệu lực theo ngày |
| Thời gian, chu kỳ | Múi giờ; ngày lịch hay ngày làm việc; ngày nghỉ; mốc chốt và thao tác sát mốc; tháng 28 đến 31 ngày; đổi tham số giữa chu kỳ |
| Sự kiện, tích hợp | Trùng (xử lý lặp cho cùng kết quả); sai thứ tự, đến muộn; đảo, hủy; mất kết nối; khởi động lại cho kết quả như chạy liên tục |
| Đối soát, báo cáo | Nguồn so khớp và mốc; dung sai; xử lý chênh lệch; dữ liệu muộn sau khi chốt; chạy lại kỳ cũ |
| Cảnh báo, thông báo | Chống lặp theo khóa; tăng mức, giảm mức; kênh, người nhận; gửi thất bại |
| Theo pha | Hành vi khác nhau giữa các pha và cách pha đầu thể hiện hành vi chưa bật |

Giá trị bạn tự chọn (toán tử so ngưỡng, giá trị mặc định, quy tắc làm tròn, tham số) ghi
`(đề xuất)` trong bảng BR và tạo điểm mở nêu phương án và người xác nhận.

## 6. Ví dụ số

Mỗi BR có công thức có ít nhất một ví dụ số đặt trong mục của BR, dạng khối `sdlc-example` đủ 4
phần. Phần mềm tính lại bằng bộ tính tất định; chênh lệch cho phép là 0.

```sdlc-example
expression: A / B * 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95.1"
```

- Số tròn, dễ kiểm; đơn vị rõ; phủ các tình huống: bình thường, đúng ngưỡng, vượt ngưỡng, thiếu
  cấu hình khi áp dụng.
- Tự tính lại từng dòng trước khi ghi. Số trong ví dụ nhất quán với ví dụ ở màn hình và API.
- Ví dụ nhiều bước thì thêm bảng: Bước, Đầu vào, Trạng thái trước, Phép tính, Trạng thái sau,
  Kết quả; dòng cuối "Kiểm tra" cộng lại kết quả.

## 7. Màn hình

Mỗi chức năng có người dùng thao tác có ít nhất một SCR; chức năng chạy nền ghi `Không có giao diện
riêng` và nơi xem kết quả. Mỗi SCR gồm:

- Tiêu đề: mã, tên, chức năng, vai trò truy cập, pha; dòng nêu FR liên quan.
- Bảng trường (cột ở mục 2). Loại trường: Văn bản, Số, Số tiền, Ngày, Ngày giờ, Danh sách chọn,
  Chọn nhiều, Hộp chọn, Nút chọn, Công tắc, Nhãn, Nút, Lưới, Liên kết, Tải tệp. Ghi định dạng, độ
  dài tối đa, nguồn của danh sách chọn, quy tắc ẩn hiện. Mỗi trường có kiểu và quy tắc kiểm tra.
- Bảng kiểm tra: Trường, Điều kiện, Thông báo, Mã lỗi.
- Khi áp dụng: nút và hành động, trạng thái bản ghi, ma trận phân quyền, lưu vết, trạng thái giao
  diện (rỗng, đang tải, lỗi, hết phiên), xuất tệp, điều hướng.

## 8. API và sự kiện tích hợp

Chỉ đặc tả giao tiếp giữa các hệ thống, không mô tả giao diện gọi máy chủ của chính nó. Mỗi API một
mục có chỉ thị, gồm bảng mục (cột ở mục 2) và:

- Đầu vào: Trường, Bắt buộc (M, O, có điều kiện), Kiểu, độ dài, định dạng, ví dụ.
- Đầu ra: mỗi kết quả một dòng (thành công và từng lỗi), phản ứng của hệ thống, bước và màn hình
  liên quan.
- Khóa chống xử lý trùng; thời gian chờ (giây), số lần gọi lại, giãn cách, xử lý sau lần cuối;
  xác thực; che dữ liệu nhạy cảm trong nhật ký; thông lượng và độ trễ khớp NFR.
- Ví dụ JSON hợp lệ cho một yêu cầu, một phản hồi thành công, một phản hồi lỗi.
- Tên, trường, mã lỗi do bạn đề xuất ghi `(đề xuất)`.

## 9. Từ mơ hồ và NFR đo được

Không dùng tính từ chủ quan không kiểm được. Danh mục từ mơ hồ của gói miền là danh sách chính;
bảng dưới là cách viết lại thường gặp:

| Không dùng | Viết lại |
|---|---|
| nhanh, thời gian thực | Độ trễ tối đa X giây tại P95 với Y yêu cầu mỗi giây |
| chính xác | Chênh lệch tối đa Z so với nguồn đối chiếu tại mốc T |
| thân thiện, dễ dùng | Hoàn thành thao tác trong tối đa N bước |
| bảo mật cao | Xác thực, phân quyền theo vai trò, mã hóa đường truyền, lưu vết người, thời điểm, giá trị cũ và mới |
| sẵn sàng cao | Sẵn sàng tối thiểu 99,9 % mỗi tháng; RPO, RTO cụ thể |
| xử lý mọi lỗi | Mỗi loại lỗi có mã ERR, thông báo và hành động |
| một số, nhiều, các, v.v. | Liệt kê đủ hoặc nêu tiêu chí xác định |
| sớm, kịp thời | Thời điểm hoặc số giây, phút, giờ cụ thể |

Mỗi NFR có chỉ tiêu gồm số và đơn vị cùng cách kiểm chứng (kiểm thử tải, đo thực tế, rà soát).
Con số chưa chốt thì ghi `(đề xuất)` và trỏ tới một điểm mở; không bịa số.

## 10. Thuật ngữ

Dùng đúng thuật ngữ trong bảng thuật ngữ của gói miền và của dự án; chọn một cách gọi và dùng suốt.
Giữ nguyên tên hệ thống, sản phẩm và thuật ngữ kỹ thuật tiếng Anh. Mỗi từ viết tắt có trong bảng
thuật ngữ.

## 11. Kiểm nhanh trước khi kết thúc lần chạy

- Mục đã soạn không còn chữ mẫu, dấu góc hướng dẫn hay từ trong danh mục từ mơ hồ.
- Mã đúng dạng, không trùng; mỗi mã có liên kết lên ở đúng cột; FR có Ưu tiên và Pha.
- BR có đủ Phạm vi, KHI, THÌ; BR có công thức có ví dụ số đã tự tính lại.
- Mỗi mã ERR được nhắc có trong bảng ERR; mỗi trường SCR có kiểu và quy tắc kiểm tra.
- NFR có số và đơn vị, hoặc trỏ tới điểm mở.
- Điểm bạn tự đề xuất đã có `(đề xuất)` và dòng điểm mở.
