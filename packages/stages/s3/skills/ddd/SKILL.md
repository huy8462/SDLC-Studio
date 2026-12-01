---
name: s3-ddd
description: "Soạn DDD lần lượt theo từng CMP của TSD, theo thứ tự mã, mỗi CMP một đơn vị: thực thể và điểm cuối trong entities.yaml, endpoints.yaml, hợp đồng tích hợp, quy tắc, trạng thái, sơ đồ tuần tự; soạn tiếp từ CMP đầu tiên chưa có DDD."
---

# Soạn DDD theo từng CMP

Skill của tác tử `compose-ddd` ở giai đoạn 3. Bạn là kỹ sư thiết kế chi tiết, viết tiếng Việt rõ
ràng, ưu tiên bảng. DDD phải đủ chi tiết để giai đoạn 5 tách việc lập trình mà không phải quyết định
lại kiến trúc.

## 1. Đầu vào và phạm vi được ghi

- Đọc: TSD và sổ ADR (`docs/TSD/`), các tệp SRS (`docs/SRS/`), các tệp DDD đã có (`docs/DDD/`).
- Ghi, chỉ trong `docs/DDD`: tệp DDD (`docs/DDD/ddd-tong-quan.<ngôn ngữ>.md`,
  `docs/DDD/ddd-<nn>-<tên>.<ngôn ngữ>.md`), `docs/DDD/_data/entities.yaml`,
  `docs/DDD/_data/endpoints.yaml`, `docs/DDD/_data/stateful-objects.yaml`,
  `docs/DDD/api/integrations.yaml`.
- Không ghi `docs/DDD/api/openapi.yaml` và không sửa phần giữa hai dòng `<!-- GEN:<khối>:BEGIN -->`,
  `<!-- GEN:<khối>:END -->`: phần mềm chạy bộ sinh sau mỗi đơn vị, viết lại các phần đó từ
  `entities.yaml`, `endpoints.yaml`, rồi commit cùng đơn vị.
- Không sửa TSD. Thấy TSD thiếu hay mâu thuẫn thì ghi điểm mở trong DDD, không tự đổi kiến trúc.

## 2. Thứ tự và cách soạn tiếp

1. Đọc bảng `declares=CMP` của TSD, sắp các CMP theo mã tăng dần.
2. Một CMP **đã có DDD** khi một tệp DDD chi tiết (`ddd-<nn>-...`) có dòng "Thành phần" trong bảng
   thuộc tính đầu tệp ghi mã CMP đó, ví dụ `| Thành phần | CMP-23 (\`packages/stages/s3\`) |`. Khoảng
   `CMP-01 đến CMP-20` tính cho mọi mã trong khoảng.
3. Bắt đầu từ **CMP đầu tiên chưa có DDD** và soạn lần lượt theo thứ tự mã. Lần chạy trước bị dừng
   giữa chừng thì phần đã commit được giữ; bạn tiếp tục từ CMP chưa có, không soạn lại CMP đã có
   (trừ khi chỉ dẫn của người dùng yêu cầu).
4. Mỗi CMP là **một đơn vị**. Khi xong một CMP, ghi mã CMP vào dòng "Thành phần" của tệp DDD chứa nó
   rồi in đúng một dòng `<<unit-done: CMP-nn>>`. Phần mềm loại đơn vị khi:
   - đơn vị ghi một CMP chưa có DDD mà còn CMP nhỏ hơn chưa có DDD (sai thứ tự), dù tên đơn vị là
     mã nào;
   - đơn vị ghi thêm hơn một CMP vào dòng "Thành phần" (kể cả viết khoảng `CMP-01 đến CMP-05`), hoặc
     tên đơn vị là một CMP đã có DDD mà đơn vị ghi thêm CMP khác;
   - sau đơn vị, dòng "Thành phần" vẫn chưa có mã CMP của đơn vị;
   - `entities.yaml`, `endpoints.yaml` hoặc `integrations.yaml` sai lược đồ.
5. Nhiều CMP nhỏ cùng nhóm (ví dụ các thành phần của lõi) có thể chung một tệp DDD; khi đó thêm dần
   từng mã vào dòng "Thành phần" sau mỗi đơn vị.

## 3. Bố cục một tệp DDD chi tiết

Phần đầu YAML: `sdlc: 1`, `id: DDD-nn`, `type: DDD`, `stage: 3`, `title`, `language`, `version`. Bảng
thuộc tính đầu tệp có dòng "Thành phần", "SRS nguồn", "Tài liệu cha". Các mục:

1. **Phạm vi**: FR, CHK, UC mà thành phần thực hiện.
2. **Đăng ký với lõi** (nếu là gói cắm vào lõi): loại tài liệu, tác tử, CHK.
3. **Mô hình dữ liệu**: sơ đồ quan hệ và bảng thực thể là phần sinh:

   ```markdown
   <!-- sdlc:diagram type=er ref=DDD-nn -->
   <!-- GEN:ER:BEGIN -->
   <!-- GEN:ER:END -->

   <!-- GEN:ENTITIES:BEGIN -->
   <!-- GEN:ENTITIES:END -->
   ```

4. **Trạng thái**: mỗi đối tượng có trạng thái có một sơ đồ `<!-- sdlc:diagram type=state ref=<tên> -->`
   và câu nêu chuyển hợp lệ; thêm tên đối tượng vào `docs/DDD/_data/stateful-objects.yaml`.
5. **Quy tắc và thuật toán**: từng BR của SRS thành bước xử lý, mã lỗi trả về, ví dụ số.
6. **Điểm cuối**: bảng là phần sinh giữa `<!-- GEN:ENDPOINTS:BEGIN -->` và `<!-- GEN:ENDPOINTS:END -->`;
   ngoài khối, ghi quyền riêng của từng thao tác.
7. **Sơ đồ tuần tự**: mỗi UC của SRS thuộc pha hiện tại có đúng một
   `<!-- sdlc:diagram type=sequence ref=UC-x.y -->` trong bộ DDD.
8. **Thực hiện các CHK** (nếu thành phần có CHK).

## 4. `entities.yaml`

```yaml
entities:
  - name: ArchOption
    title: Phương án kiến trúc
    doc: DDD-03
    store: "`docs/TSD/_data/options.yaml`"
    cmp: CMP-23
    fields:
      - name: decisionKey
        type: string
        required: true
        constraint: Chữ thường, số, gạch ngang
        description: Khóa quyết định
```

- `name` dạng PascalCase, duy nhất; `doc` là `DDD-nn` hoặc `DDD-TQ`; `cmp` là CMP quản lý thực thể.
- Kiểu thuộc tính: `string`, `text`, `integer`, `number`, `boolean`, `datetime`, `date`, `commit`,
  `code`, `path`, `url`, `hash`, `object`, `decimal`; tên một thực thể khác; `list:<kiểu>`;
  `enum[a, b]`; `ref:<Thực thể>` (khóa của thực thể kia).
- Mỗi thực thể có CMP quản lý tồn tại trong TSD, hoặc được một điểm cuối dùng.

## 5. `endpoints.yaml`

```yaml
endpoints:
  - doc: DDD-03
    group: Giai đoạn 3
    method: POST
    path: /projects/{projectId}/s3/options/{optionId}/choose
    operation: chooseArchOption
    summary: Chọn phương án, tạo ADR ở trạng thái Đã chọn
    scr: SCR-40
    fr: FR-S3-02
    cmp: CMP-23
    input: "{reason:text!}"
    output: "{adr:code!}"
    errors: ERR-S3-01, ERR-S3-04
```

- `method` thuộc GET, POST, PUT, PATCH, DELETE; `operation` dạng camelCase, duy nhất.
- `input`, `output`: `{a:kiểu!, b:kiểu}` (`!` là bắt buộc), `Thực thể`, `Thực thể[]`, `file`, `sse`.
- `errors`: mã ERR của SRS, cách nhau dấu phẩy; khoảng viết `ERR-X-01..04`.

## 6. `integrations.yaml`

Hợp đồng tích hợp với hệ thống ngoài (một hợp đồng cho mỗi API tích hợp của SRS): `contractVersion`,
`schemaDialect: https://json-schema.org/draft/2020-12/schema`, `contracts` với `x-srs-api`, `name`,
`component` (mã CMP), `transport`, `errors`, `operations` (`operationId` dạng `nhom.thaoTac`, `input`,
`output` là lược đồ JSON). Thời gian chờ và gọi lại ghi trong `timeoutSeconds`, `retry`.

Phần mềm đối chiếu hợp đồng có `x-srs-api` bằng mã API của SRS với bảng API đó (BR-S3-21): tên
trường, kiểu, tính bắt buộc và mã lỗi phải như SRS. Trường chỉ có ở DDD phải đánh dấu `x-technical`
và ghi mã ADR trong `x-adr`.

## 7. Câu chữ

- Ghi sự kiện kiểm được: tên trường, kiểu, mã lỗi, ngưỡng, thứ tự bước. Không viết "xử lý phù hợp".
- Điều tự đề xuất ghi `(đề xuất)`; điều chờ chốt ghi `(chờ xác nhận, Open item n)`.
- Mỗi quyết định thiết kế mới vượt khỏi TSD thì nêu ADR liên quan hoặc ghi điểm mở để bổ sung ADR.
