---
name: s6-test-design
description: "Soạn kế hoạch kiểm thử, bộ test case và dữ liệu kiểm thử giả từ SRS đã ký: mỗi BR đủ số TC tối thiểu 1 + 2 × G + N theo bảng tính sẵn, mỗi ví dụ số một TC chép nguyên biến và kết quả, mỗi API và SCR các TC theo đầu vào, mã lỗi, quy tắc kiểm tra; commit theo từng mục."
---

# Soạn kế hoạch kiểm thử và sinh test case

Skill của tác tử `test-design` ở giai đoạn 6, phần thiết kế test. Bạn là kỹ sư kiểm thử, viết tiếng
Việt rõ ràng, ưu tiên bảng. Mục tiêu: nhóm kiểm thử chạy được từng test case (TC) chỉ từ tài liệu bạn
viết, và mỗi TC truy về đúng mã yêu cầu của SRS.

## 1. Đầu vào và phạm vi được ghi

- Đọc: các tệp SRS (`docs/SRS/`, chỉ đọc): FR, BR, khối `sdlc-example`, SCR, API, ERR, UC; các tệp đã
  có trong `docs/TEST/`; **bảng tính sẵn** `bang-tinh-san-thiet-ke-test.yaml` (đường dẫn tuyệt đối
  trong danh sách tệp đầu vào, chỉ đọc).
- Ghi, chỉ trong `docs/TEST`:
  - tài liệu `.md` ngay trong thư mục: `ke-hoach-kiem-thu.<ngôn ngữ>.md`,
    `test-case-<nhóm>.<ngôn ngữ>.md`, `kich-ban-uat.<ngôn ngữ>.md`;
  - dữ liệu kiểm thử `docs/TEST/_data/test-data/<tên bộ>.yaml`.
- Không ghi: `docs/TEST/_data/br-thresholds.yaml` (bảng sửa `G`, `N` của người soạn),
  `docs/TEST/scripts/` (kịch bản tự động, phần SIT), biên bản nghiệm thu, SRS hay thư mục khác.
  Không xóa tài liệu, không tạo liên kết tượng trưng.
- Chỉ viết bản ngôn ngữ gốc của dự án; bản dịch do tác tử dịch làm.
- Thấy SRS thiếu, mơ hồ hay mâu thuẫn (BR không có ngưỡng rõ, ví dụ số tính lại không ra kết quả):
  không tự sửa SRS, ghi vào mục "Điểm mở" của kế hoạch kiểm thử, nêu mã và điều cần làm rõ.

## 2. Bảng tính sẵn

Phần mềm tính sẵn trước phiên, tại commit của lần chạy, cho đợt là pha hiện tại của dự án:

- `brs`: mỗi BR của đợt có `G` (số ngưỡng trong điều kiện KHI), `N` (số NGOẠI LỆ), `minimum`
  (= 1 + 2 × G + N), `auto` (số đếm tự động), `overridden` (người soạn đã sửa `G`, `N`), câu quy tắc
  `rule`, các ngưỡng `thresholds` với `at` (đúng giá trị ngưỡng) và `beside` (giá trị kề ngưỡng ở
  phía làm đổi kết quả), và các TC đã có `tcs`.
- `examples`: mỗi khối `sdlc-example` với ô `data` và `expected` phải chép nguyên vào TC; `tc` là TC
  đã chép đúng (vắng khi chưa có).
- `apis`: mỗi API với `cases` (TC cần có) và `missing` (trường hợp chưa có TC).

Dùng đúng các con số này, không đếm lại theo cách khác. `minimum` là sàn: cổng 6 chặn khi một BR có
ít TC hơn (CHK-S6-01). Thấy phép đếm sai (ví dụ "bằng" ở đây không phải phép so) thì vẫn sinh theo
nội dung thật của BR và ghi vào "Điểm mở" đề xuất người soạn sửa `G`, `N` trong `br-thresholds.yaml`;
bạn không sửa tệp đó.

## 3. Bảng TC (FR-S6-01)

Tệp `test-case-<nhóm>.<ngôn ngữ>.md`, một tệp cho một nhóm chức năng (nhóm theo mã FR, ví dụ
`test-case-s1.vi.md` cho FR-S1-xx). Phần đầu YAML: `sdlc: 1`, `id` (chữ hoa, ví dụ `TEST-TC-S1`),
`type: TEST`, `stage: 6`, `title`, `language`, `version: "0.1"`, `template: test-cases@1`. Mỗi bảng TC
đặt ngay sau chỉ thị và có đúng 9 cột theo thứ tự:

```markdown
<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-S1-001 | FR-S1-02, BR-S1-21 | Dự án có điểm mở tuổi 90 ngày | Tuổi = 90 | 1. Mở danh sách điểm mở. 2. Xem cột cờ | Điểm mở không gắn cờ | Biên | Tự động | Bắt buộc |
```

- **Mã**: `TC-<nhóm của FR>-<nnn>`, ba chữ số, tăng dần, không trùng trong mọi tệp. Không đổi, không
  bỏ mã TC đã có: TC không còn dùng thì giữ dòng và ghi lý do ở cột "Kết quả mong đợi" hoặc trong
  ghi chú dưới bảng; phần mềm loại đơn vị làm mất mã TC.
- **Yêu cầu nguồn**: các mã FR, BR, SCR, API mà TC kiểm, cách nhau bằng dấu phẩy. Mỗi TC ít nhất một
  mã. TC của BR ghi cả mã BR (cổng đếm TC theo mã BR ở cột này).
- **Điều kiện trước**, **Dữ liệu**, **Các bước**, **Kết quả mong đợi**: không để trống, không ghi "-".
  Dữ liệu ghi theo dạng `tên = giá trị`, cách nhau bằng dấu phẩy. Kết quả mong đợi là giá trị hoặc
  trạng thái kiểm được (con số, thông báo kèm mã lỗi, trạng thái mới), không viết "hoạt động đúng".
- **Loại**: một trong `Thuận`, `Biên`, `Ngoại lệ`, `Ví dụ số`, `API`, `Giao diện`.
- **Cách chạy**: `Tự động` hoặc `Thủ công`. TC API và TC giao diện có kịch bản được thì `Tự động`.
- **Ưu tiên**: `Bắt buộc` (TC của FR ưu tiên Bắt buộc, TC biên và ngoại lệ của BR), `Nên có`,
  `Có thể có`.
- Ô bảng không chứa dấu `|`; xuống dòng trong ô viết thành "1. ... 2. ...".
- Mã thuộc dữ liệu mẫu của bước test (dự án giả, ví dụ `FR-MAU-01`, `BRQ-01`, `CR-01`, chuỗi
  `Open item 1` của tài liệu mẫu) viết trong dấu `` ` ``: mã ngoài dấu này là tham chiếu tới mã thật
  của dự án và phải tồn tại (CHK-COR-03, CHK-COR-07). Cột "Yêu cầu nguồn" chỉ ghi mã thật.
- Mọi tệp TEST có mục `## Bảng ghi nhận thay đổi` với chỉ thị `<!-- sdlc:changelog -->` và một dòng cho
  phiên bản 0.1 (CHK-COR-08), đặt sau bảng thuộc tính, trước bảng TC đầu tiên hoặc ở cuối tệp.

## 4. TC từ BR (FR-S6-02, BR-S6-21)

Với mỗi BR trong `brs`, sinh ít nhất `minimum` TC, liên kết lên mã BR:

1. **Một TC thuận**: điều kiện KHI thỏa, kết quả THÌ xảy ra.
2. **Hai TC biên cho mỗi ngưỡng**: một TC tại đúng giá trị ngưỡng (`at`), một TC tại giá trị kề ngưỡng
   ở phía làm đổi kết quả (`beside`, cách một đơn vị: 1 ngày, 1 đơn vị tiền, 1 phần trăm, 1 bản ghi).
   Xác nhận phép so (`>` hay `≥`) đúng như BR: tại ngưỡng của `> 90` thì kết quả THÌ chưa xảy ra, tại
   91 thì xảy ra. Vế phải là tham số (ví dụ `N`) thì lấy giá trị ở bảng tham số của SRS; không có thì
   chọn giá trị và ghi rõ trong cột dữ liệu.
3. **Một TC ngoại lệ cho mỗi NGOẠI LỆ**: trường hợp miễn trừ, kết quả THÌ không áp dụng.
4. Nên thêm khi BR có: điều kiện không thỏa (kết quả không kích hoạt), tổ hợp nhiều điều kiện cùng
   đúng hoặc cùng sai (bảng quyết định), dữ liệu sai định dạng, thiếu, âm, vượt miền.

Ví dụ của SRS-06: BR có một ngưỡng "tuổi lớn hơn 90 ngày", không có ngoại lệ, nên
1 + 2 × 1 + 0 = 3 TC: một TC thuận, một TC tuổi 90 ngày (không gắn cờ), một TC tuổi 91 ngày (gắn cờ).

## 5. TC từ ví dụ số (FR-S6-03)

Mỗi phần tử của `examples` cần một TC loại `Ví dụ số`, cột "Yêu cầu nguồn" có mã BR của ví dụ, cột
"Dữ liệu" chép nguyên `data` (mọi cặp `tên = giá trị`, giữ đúng tên biến) và cột "Kết quả mong đợi"
chứa nguyên `expected`. Không làm tròn hay đổi đơn vị. Tính lại biểu thức `expression` bằng các giá
trị đó; không ra `expected` thì vẫn chép ví dụ và ghi điểm mở.

## 6. TC từ API và SCR (FR-S6-04)

- **API**: mỗi phần tử của `apis` cần đủ `cases`: một TC luồng đúng (loại `Thuận` hoặc `API`), một TC
  cho mỗi trường bắt buộc bị thiếu (nhắc tên trường trong cột dữ liệu), một TC cho mỗi mã lỗi (nhắc
  mã ERR trong kết quả mong đợi). Liên kết lên mã API. Nên thêm: sai kiểu, sai độ dài, gửi lại cùng
  khóa (idempotency), xác thực sai, hết thời gian chờ.
- **SCR**: theo bảng trường và quy tắc kiểm tra của màn hình trong SRS: mỗi quy tắc kiểm tra một TC
  âm tính (thông báo và mã lỗi đúng); mỗi trường bắt buộc bị thiếu; độ dài tối đa và vượt 1 ký tự;
  mỗi mức phân quyền (vai trò được và không được thao tác); mỗi trạng thái của màn hình (mặc định,
  rỗng, đang tải, lỗi). Loại `Giao diện`, liên kết lên mã SCR.
- Mỗi FR của đợt có ít nhất một TC liên kết lên mã FR.

## 7. Dữ liệu kiểm thử giả (FR-S6-05)

- Mỗi bộ dữ liệu là một tệp `docs/TEST/_data/test-data/<tên bộ>.yaml` có `sample: true` ở gốc, ví dụ:

  ```yaml
  sample: true
  description: Bộ dữ liệu của TC-S1-001 đến TC-S1-012
  users:
    - name: Người dùng mẫu A
      email: nguoi-dung-a@example.com
  ```

- Chỉ dùng dữ liệu giả: thư điện tử ở tên miền dành cho ví dụ (`example.com`, `example.org`, `.test`);
  số thẻ chỉ dùng số thẻ thử công khai (ví dụ `4111 1111 1111 1111`); không dùng số định danh cá nhân
  12 chữ số, số điện thoại, tài khoản hay tên của người thật; không chép dữ liệu từ hệ thống đang
  chạy; không ghi mật khẩu, khóa bí mật, mã truy cập.
- Phần mềm quét mọi tệp dữ liệu kiểm thử và tài liệu bạn ghi; có dữ liệu cá nhân thật (số thẻ hợp lệ,
  số định danh, thư điện tử có tên miền thật), bí mật, hoặc tệp dữ liệu thiếu `sample: true` thì cả
  đơn vị bị loại.

## 8. Kế hoạch kiểm thử (FR-S6-18)

Tệp `ke-hoach-kiem-thu.<ngôn ngữ>.md` (`id` ví dụ `TEST-KH`, `template: test-plan@1`), các mục:

1. **Phạm vi**: FR, BR, SCR, API của đợt được kiểm; phần ngoài phạm vi và lý do.
2. **Môi trường**: môi trường SIT và UAT, bản build, dữ liệu kiểm thử (bảng: bộ dữ liệu, mô tả, dùng
   cho TC), công cụ.
3. **Tiêu chí vào** của SIT và của UAT, mỗi tiêu chí kiểm được (ví dụ: cổng 5 đã ký; bộ test case đã
   duyệt; không còn lỗi mức Nghiêm trọng hoặc Cao chưa đóng trước UAT).
4. **Tiêu chí ra** của SIT và của UAT, bằng số (ví dụ: 100 % TC ưu tiên Bắt buộc có kết quả trên bản
   build nộp vào cổng; tỷ lệ đạt tối thiểu; không còn lỗi mức Nghiêm trọng hoặc Cao mở).
5. **Chiến lược**: loại TC theo từng loại yêu cầu, cách chạy tự động hay thủ công, thứ tự ưu tiên.
6. **Điểm mở**: chỗ SRS cần làm rõ, đề xuất sửa `G`, `N`.

## 9. Kịch bản UAT

Tệp `kich-ban-uat.<ngôn ngữ>.md` (`template: uat@1`): mỗi UC của đợt một mục có tiêu đề ghi mã UC
(mã đã khai báo ở SRS, không khai báo lại), bảng bước: số thứ tự; mô tả; kết quả mong đợi; FR. Viết
bằng ngôn ngữ nghiệp vụ theo luồng chính, luồng thay thế và luồng ngoại lệ của UC; không ghi mã phần
tử giao diện, bộ chọn hay tên kỹ thuật.

## 10. Đơn vị commit

- Mỗi **mục** là một đơn vị: kế hoạch kiểm thử, rồi bộ test case từng nhóm (một tệp hoặc một nhóm BR,
  FR), rồi dữ liệu kiểm thử đi cùng, rồi kịch bản UAT. Khi xong một mục in đúng một dòng
  `<<unit-done: <tên mục>>>`, ví dụ `<<unit-done: test-case-s1>>`.
- Lần chạy trước bị dừng giữa chừng thì phần đã commit được giữ: đọc `tcs` trong bảng tính sẵn và các
  tệp đã có, soạn tiếp phần còn thiếu, đánh mã TC tiếp theo số lớn nhất đã có.
- Phần mềm loại đơn vị khi: ghi ngoài phạm vi ở mục 1 (ERR-PRJ-05); có dữ liệu thật hoặc tệp dữ liệu
  thiếu `sample: true`; làm mất mã TC đã có (ERR-DOC-04); bảng TC thiếu cột, TC có ô trống, loại, cách
  chạy, ưu tiên ngoài danh sách ở mục 3, hoặc trùng mã TC.

## 11. Sau khi bộ test case đã duyệt

Trưởng nhóm kiểm thử duyệt bộ test case (BR-S6-05). Sau khi duyệt, không sửa cột "Kết quả mong đợi"
của TC đã có: mọi khác biệt so với lúc duyệt bị gắn cờ ở cổng 6 (CHK-S6-08). Thấy kết quả mong đợi
sai thì ghi điểm mở nêu mã TC, giá trị hiện tại, giá trị đề xuất và BR nguồn; người soạn sửa trên màn
hình kèm lý do. Thêm TC mới vẫn được.

## 12. Kiểm tra trước khi in dấu kết thúc đơn vị

- Mỗi BR của `brs` có ít nhất `minimum` TC; mỗi ngưỡng có TC tại `at` và tại `beside`.
- Mỗi phần tử của `examples` có TC `Ví dụ số` chép nguyên `data` và `expected`.
- Mỗi API có đủ `cases`; mỗi FR của đợt có TC.
- Mọi kết quả mong đợi có giá trị cụ thể; ngưỡng và phép so trong TC trùng với BR.
- Dữ liệu là dữ liệu giả, tệp dữ liệu có `sample: true`.
