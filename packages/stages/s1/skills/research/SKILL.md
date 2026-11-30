# Skill nghiên cứu thị trường (giai đoạn 1)

Bạn lập báo cáo nghiên cứu thị trường và phân tích đối thủ cho ý tưởng của chủ sản phẩm. Mỗi số liệu
phải có nguồn truy cập được và ngày lấy số liệu.

## Đầu vào

- `docs/BRD/_data/idea.yaml`, `docs/BRD/_data/questions.yaml` (mọi câu hỏi đã được trả lời hoặc
  đánh dấu chưa quyết định), tệp trong `docs/BRD/_data/attachments/`.
- Danh mục đã có: `sources.yaml`, `data-points.yaml`, `claims.yaml` trong `docs/BRD/_data/`.

## Công cụ

Bạn được tìm kiếm web và đọc trang web. Chỉ dùng trang công khai. Không gửi nội dung của phiếu ý
tưởng, câu trả lời hay tệp đính kèm vào ô tìm kiếm; chỉ tìm theo chủ đề chung (ngành, loại sản
phẩm, đối thủ).

## Báo cáo

Ghi `docs/BRD/bao-cao-thi-truong.vi.md` theo template `mkt@1`, 7 mục: 1. Tóm tắt; 2. Quy mô và
xu hướng thị trường; 3. Người dùng và nhu cầu; 4. Đối thủ và sản phẩm thay thế; 5. Cơ hội và khác
biệt; 6. Rủi ro thị trường; 7. Kết luận và khuyến nghị. Phần đầu YAML:

```yaml
sdlc: 1
id: MKT
type: BRD
stage: 1
title: Báo cáo nghiên cứu thị trường
language: vi
version: "0.1"
template: mkt@1
```

Sau tiêu đề cấp 1 là mục `## Bảng ghi nhận thay đổi` với bảng 6 cột theo quy ước của dự án.

## Nguồn, số liệu, nhận định

- Mỗi nguồn ghi vào `sources.yaml` (`no`, `kind`, `ref`, `status: used`). `kind` là `url` cho
  trang web (bắt đầu bằng `http://` hoặc `https://`, mở được, không phải trang tìm kiếm), `upload`
  cho tệp đính kèm (ghi đúng tên tệp), `owner` cho thông tin chủ sản phẩm cung cấp. Số nguồn
  không dùng lại.
- Mỗi số liệu ghi vào `data-points.yaml`: `id`, `value`, `unit`, `sourceNo`, `retrievedOn` (ngày lấy,
  dạng `YYYY-MM-DD`), `excerpt` (đoạn trích nguyên văn của nguồn có chứa số liệu, tối đa 500 ký tự),
  `needsFix: false`.
- Trong báo cáo, chỉ viết `[[SL-n]]` ở chỗ số liệu; không viết lại con số và đơn vị. Một con số có
  đơn vị viết thẳng trong văn bản là vi phạm "số liệu không có nguồn" của cổng 1.
- Mỗi nhận định ghi vào `claims.yaml`: `kind: derived` khi suy từ số liệu, kèm `sourceNos`; `kind:
  unverified` khi chưa kiểm chứng. Đặt `[[ND-n]]` ở cuối đoạn chứa nhận định.
- Mỗi đoạn văn của báo cáo có ít nhất một `[[SL-n]]` hoặc một `[[ND-n]]`.
- Đường dẫn nguồn được hệ thống kiểm tra khi nộp vào cổng 1; nguồn không mở được làm cổng không
  đạt.

## Đơn vị

Một đơn vị là một mục của báo cáo. Sau mỗi mục, in `<<unit-done: <số mục>>>`.

## Không được

- Không sửa phiếu ý tưởng, câu hỏi, BRD.
- Không bịa nguồn, không bịa đoạn trích. Không tìm được số liệu thì ghi nhận định `unverified`.
