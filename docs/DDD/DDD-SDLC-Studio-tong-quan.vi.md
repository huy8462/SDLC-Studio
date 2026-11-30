---
sdlc: 1
id: DDD-SDLC-STUDIO
type: DDD
stage: 3
title: DDD dự án SDLC Studio. Tổng quan
language: vi
version: "0.8"
---
# DDD dự án SDLC Studio. Tổng quan

Tài liệu thiết kế chi tiết (Detail Design Document)

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | DDD-SDLC-STUDIO |
| Phiên bản | 0.8 |
| Trạng thái | Bản 0.1 đã ký ngày 29/11/2026. Bản 0.2 cập nhật số lượng theo yêu cầu thay đổi số 3, chủ sản phẩm đã ký phần thay đổi ngày 29/11/2026. Bản 0.3 theo yêu cầu thay đổi số 4 (năm đề xuất của giai đoạn 4), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.4 theo yêu cầu thay đổi số 6 (kết quả phép thử rủi ro Pha 0), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.5 theo yêu cầu thay đổi số 7 (kết quả chạy thử `sdlc migrate`, `sdlc check` ở mốc M0.2), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.6 theo yêu cầu thay đổi số 9 (kết quả làm TSK-013, TSK-014), chủ sản phẩm duyệt ngày 29/11/2026. Bản 0.7 theo yêu cầu thay đổi số 10 (kết quả làm TSK-015 đến TSK-018), chủ sản phẩm duyệt ngày 29/11/2026 |
| Ngày lập | 29/11/2026 |
| Chủ sản phẩm | Huy |
| Người soạn | Claude, theo yêu cầu của chủ sản phẩm |
| Tài liệu đầu vào | [TSD SDLC Studio](../TSD/TSD-SDLC-Studio.vi.md) bản 0.2; [Sổ ADR](../TSD/TSD-ADR.vi.md); bộ SRS đã ký 28/11/2026 |
| Tài liệu con | [DDD-00](DDD-00-loi-va-nen-tang-web.vi.md) đến [DDD-08](DDD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md); [openapi.yaml](api/openapi.yaml); [integrations.yaml](api/integrations.yaml) |

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 29/11/2026 | Toàn bộ tài liệu | Lập bản nháp đầu tiên | Chủ sản phẩm ký bộ SRS và yêu cầu lập TSD, DDD | 0.1 |
| 0.1 | 29/11/2026 | Mục 1.2 | Yêu cầu thay đổi số 3: DDD-05 lên bản 0.2, thêm sơ đồ tuần tự của UC-15.5; tổng số sơ đồ tuần tự từ 67 lên 68. Các quy ước chung không đổi | SRS-05 bản 0.2 | 0.2 |
| 0.2 | 29/11/2026 | Mục 7 (mã phản hồi, tệp tĩnh), mục 8 | Giao diện web hiện ERR-PRJ-06 khi không tải được dữ liệu; thông báo lỗi so với SRS sau khi bỏ phần đuôi ", kèm …"; khung prototype cho chạy mã cục bộ; DDD-00 và DDD-04 lên bản 0.2 | Yêu cầu thay đổi số 4: năm đề xuất của giai đoạn 4 mà chủ sản phẩm duyệt khi ký giai đoạn 4 ngày 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Mục 4.5 (bước 3); DDD-00 lên bản 0.3 | Ghi nguyên tử bằng đổi tên đè phải thử lại khi hệ điều hành từ chối vì tệp đang mở | Yêu cầu thay đổi số 6; phép thử TSK-004 trên máy chủ sản phẩm | 0.4 |
| 0.4 | 29/11/2026 | Mục 2.2 (đặt tên tệp, thư mục ngoài sổ loại tài liệu); mục 3.5 (khoảng mã); mục 3.9 (`sdlc migrate`); DDD-00 lên bản 0.4 | Tệp sẵn có giữ tên cũ thêm hậu tố ngôn ngữ; `docs/PLAN`, `docs/CR` ở ngoài chỉ mục trong Pha 0; khoảng mã chỉ mở ra các mã có khai báo; `sdlc migrate` chọn tài liệu của giai đoạn sớm nhất làm nơi khai báo và sửa địa chỉ liên kết tới tệp bị đổi tên | Yêu cầu thay đổi số 7; chạy thử TSK-012 trên bản sao repo SDLC Studio | 0.5 |
| 0.5 | 29/11/2026 | Mục 4.5 (`commit` nhận `appends`); DDD-00 lên bản 0.5 | Hàm `commit` nhận thêm phần ghi thêm vào cuối tệp, đọc và ghi khi giữ khóa ghi, dùng cho dòng lưu vết; thao tác không đổi gì thì không có commit | Yêu cầu thay đổi số 9: kết quả làm TSK-013, TSK-014 | 0.6 |
| 0.6 | 29/11/2026 | Mục 4.1 (quy tắc phụ thuộc); mục 4.8; DDD-00 lên bản 0.6 | `cli` được nhập `server` để lệnh `sdlc serve` khởi động CMP-15; `schemaVersion` mới hơn bản cài đặt trả SYS-08 ngay khi đọc, tệp sai lược đồ trả SYS-01 | Yêu cầu thay đổi số 10: kết quả làm TSK-015 đến TSK-018 | 0.7 |
| 0.7 | 29/11/2026 | Mục 7 (dòng tệp tĩnh) | Thêm ngoại lệ CSP cho trang khung vẽ sơ đồ | Yêu cầu thay đổi số 12: kết quả làm TSK-022 đến TSK-033 (Pha 0) | 0.8 |

## 1. Mục đích, phạm vi và cách đọc

### 1.1. Mục đích

Bộ DDD nêu thiết kế đủ chi tiết để giai đoạn 5 tách thành TSK và lập trình mà không phải quyết định lại về kiến trúc. Tài liệu này nêu các quy ước dùng chung cho cả 28 thành phần. DDD-00 thiết kế lõi và nền tảng web (CMP-01 đến CMP-20). DDD-01 đến DDD-08 thiết kế tám gói giai đoạn (CMP-21 đến CMP-28).

### 1.2. Bố cục bộ DDD

| Tài liệu | Thành phần | SRS nguồn | Số UC có sơ đồ tuần tự |
|---|---|---|---|
| DDD tổng quan (tài liệu này) | Quy ước chung của mọi CMP | SRS tổng quan | 0 |
| [DDD-00](DDD-00-loi-va-nen-tang-web.vi.md) | CMP-01 đến CMP-20 | SRS-00 | 26 |
| [DDD-01](DDD-01-nghien-cuu-thi-truong-va-brd.vi.md) | CMP-21 | SRS-01 | 5 |
| [DDD-02](DDD-02-phan-tich-nghiep-vu-va-srs.vi.md) | CMP-22 | SRS-02 | 5 |
| [DDD-03](DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md) | CMP-23 | SRS-03 | 5 |
| [DDD-04](DDD-04-thiet-ke-ui-ux-va-prototype.vi.md) | CMP-24 | SRS-04 | 5 |
| [DDD-05](DDD-05-lap-trinh.vi.md) | CMP-25 | SRS-05 | 5 |
| [DDD-06](DDD-06-kiem-thu-sit-uat.vi.md) | CMP-26 | SRS-06 | 6 |
| [DDD-07](DDD-07-ha-tang-performance-pentest-go-live.vi.md) | CMP-27 | SRS-07 | 6 |
| [DDD-08](DDD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) | CMP-28 | SRS-08 | 5 |
| [api/openapi.yaml](api/openapi.yaml) | Giao diện giữa trình duyệt và máy chủ; lược đồ của mọi thực thể | Mục 7 của các SRS | |
| [api/integrations.yaml](api/integrations.yaml) | Hợp đồng của API-01 đến API-13 | Mục 8 của các SRS | |

Tổng cộng 68 sơ đồ tuần tự cho 68 UC của bộ SRS (CHK-S3-08).

### 1.3. Phần sinh tự động

Ba loại nội dung lặp lại giữa nhiều tệp được sinh từ một nguồn bằng tập lệnh `tools/tsd-ddd/gen.py`, để bảng trong văn bản và tệp máy đọc được không lệch nhau:

| Nguồn | Sinh ra |
|---|---|
| `tools/tsd-ddd/spec/entities.txt` | Bảng thực thể và sơ đồ quan hệ ở mục 3 của DDD-00 đến DDD-08; `components.schemas` của `openapi.yaml` |
| `tools/tsd-ddd/spec/endpoints.txt` | Bảng điểm cuối ở mục 6 của DDD-00 đến DDD-08; `paths` của `openapi.yaml` |
| Bảng FR của bộ SRS và bộ quy tắc gán | [Bảng gán yêu cầu vào thành phần](../TSD/TSD-gan-yeu-cau.vi.md) |

Trong tệp Markdown, phần sinh nằm giữa hai dòng `<!-- GEN:...:BEGIN -->` và `<!-- GEN:...:END -->`. Không sửa tay phần này. Khi SDLC Studio đủ dùng cho chính nó, gói giai đoạn 3 thay tập lệnh này (FR-S3-06, FR-S3-08).

### 1.4. Mức chi tiết theo pha

Kiến trúc và mô hình dữ liệu được thiết kế cho cả Pha 0 đến Pha 4. Mức chi tiết của bản 0.1 khác nhau theo pha mà thành phần bắt đầu được xây:

| Pha bắt đầu | Thành phần | Mức chi tiết ở bản 0.1 |
|---|---|---|
| 0 và 1 | CMP-01 đến CMP-17, CMP-21 | Đủ để lập trình: thực thể, điểm cuối, thuật toán, sơ đồ tuần tự và trạng thái, cách thực hiện từng CHK |
| 2 | CMP-18, CMP-19, CMP-20, CMP-22, CMP-23, CMP-24 | Như trên; thuật toán của tác tử mô tả ở mức đầu vào, đầu ra và phạm vi ghi |
| 3 và 4 | CMP-25 đến CMP-28 | Thực thể, điểm cuối, sơ đồ, quy tắc trạng thái đủ; chi tiết gọi công cụ ngoài được rà lại bằng CR khi tới pha, vì phiên bản công cụ sẽ đổi |

### 1.5. Quy ước trình bày

- Tên thực thể và tên thuộc tính viết bằng tiếng Anh dạng `camelCase`, đúng như trong mã nguồn và trong `openapi.yaml`. Tên tiếng Việt đi kèm lấy từ bảng thuật ngữ của SRS tổng quan.
- Kiểu dữ liệu trong bảng thực thể: `string`, `text` (nhiều dòng), `integer`, `number`, `decimal` (chuỗi số thập phân, không dùng số dấu phẩy động cho tiền), `boolean`, `datetime` (RFC 3339, giờ UTC), `date`, `commit` (40 ký tự hệ 16), `hash` (SHA-256, 64 ký tự hệ 16), `code` (mã theo mục 4 của SRS tổng quan), `path` (đường dẫn tương đối trong repo, dấu `/`), `url`, `enum[...]`, `list:<kiểu>`, `ref:<thực thể>` (khóa của thực thể khác), hoặc tên một thực thể lồng bên trong.
- Cột "Bắt buộc": M là bắt buộc, O là tùy chọn.
- Sơ đồ viết bằng Mermaid. Ngay trước mỗi sơ đồ tuần tự có chỉ thị `<!-- sdlc:diagram type=sequence ref=<mã UC> -->`; trước mỗi sơ đồ trạng thái có `<!-- sdlc:diagram type=state ref=<tên đối tượng> -->`. CHK-S3-08 đếm theo các chỉ thị này.
- Trạng thái thông tin: mọi lựa chọn thiết kế trong bản 0.1 là "(đề xuất)" cho tới khi chủ sản phẩm ký.

## 2. Bố cục repo của dự án và thư mục dữ liệu

### 2.1. Nguyên tắc tách nội dung và bằng chứng

Repo của một dự án có hai vùng:

- `docs/` chứa nội dung được ký: tệp nguồn tài liệu và các tệp dữ liệu có cấu trúc đi kèm (`_data/*.yaml`). Thay đổi ở vùng này làm chữ ký hết hiệu lực theo BR-COR-04.
- `.sdlc/` chứa hồ sơ và bằng chứng do hệ thống ghi: cấu hình dự án, lần nộp, hồ sơ ký, CR, bản ghi lần chạy, kết quả của công cụ, lưu vết. Thay đổi ở vùng này không tính là thay đổi nội dung (BR-COR-04).

Hệ thống là bên duy nhất ghi vào `.sdlc/`. Tác tử không có quyền ghi vào `.sdlc/`; bộ điều phối tác tử loại mọi đơn vị có tệp thuộc `.sdlc/` (mục 5.6 của DDD-00).

### 2.2. Cây thư mục trong repo

```text
<repo>/
  docs/
    BRD/  SRS/  TSD/  DDD/        tài liệu giai đoạn 1, 2, 3
    UIUX/                          giai đoạn 4: tokens.json, flows.yaml, screens.yaml, prototype/
    TEST/                          giai đoạn 6: kế hoạch, test case, kịch bản UAT, biên bản nghiệm thu; scripts/
    RELEASE/                       giai đoạn 7: mô tả hạ tầng, quy trình CI/CD, báo cáo hiệu năng và bảo mật, kế hoạch rollback
    OPS/  UG/                      giai đoạn 8: tài liệu vận hành, hướng dẫn sử dụng, release-notes/
    <LOẠI>/_data/*.yaml            dữ liệu có cấu trúc của giai đoạn, thuộc nội dung được ký
    <LOẠI>/<tên>.vi.md             bản tiếng Việt
    <LOẠI>/<tên>.en.md             bản tiếng Anh
  .sdlc/
    project/
      project.yaml                 dự án, cấu hình cổng, mô hình của tác tử, tham số
      users.yaml                   người dùng và phân vai
      tools.yaml                   cấu hình công cụ kiểm tra (giai đoạn 5, 7)
      environments.yaml            môi trường (giai đoạn 6, 7, 8)
    gates/G<n>/submissions/<seq>.yaml               lần nộp và kết quả CHK
    gates/G<n>/submissions/<seq>.review.yaml        điểm gắn cờ của tác tử review
    gates/G<n>/submissions/<seq>.resolutions.yaml   cách xử lý điểm gắn cờ
    gates/G<n>/returns/<seq>.yaml                   bản ghi trả lại
    signoffs/G<n>/<seq>-<vai trò ký>.yaml           hồ sơ ký
    cr/CR-<nn>.yaml                                 yêu cầu thay đổi
    runs/<năm>/<runId>.yaml                         bản ghi lần chạy tác tử
    stages/S<n>/...                                 hồ sơ riêng của từng giai đoạn (DDD-01 đến DDD-08)
    audit/<năm>-<tháng>.jsonl                       lưu vết, chỉ ghi thêm
    counters.yaml                                   số thứ tự đã cấp cho từng loại mã
    .gitattributes                                  "* text eol=lf" cho thư mục .sdlc
```

`.sdlc` giữ đủ 5 thư mục con của mục 6.2 trong SRS-00 và thêm `stages`, `audit`, `counters.yaml`. Tên thư mục `docs/RELEASE` và `docs/TEST` giữ theo đề xuất của SRS-00.

Quy tắc đặt tên tệp tài liệu: `<tên>.<vi|en>.md`. Tài liệu do SDLC Studio tạo mới lấy `<tên>` là mã tài liệu viết thường, không dấu. Tài liệu sẵn có (TR-01, TR-02) chưa có hậu tố ngôn ngữ: lệnh `sdlc migrate` giữ tên cũ và thêm hậu tố, ví dụ `SRS-00-loi-va-nen-tang-web.md` thành `SRS-00-loi-va-nen-tang-web.vi.md`, thêm phần đầu YAML và chỉ thị, sửa địa chỉ của liên kết tới tệp bị đổi tên; ngoài ra không đổi nội dung (mục 3.9). Mã tài liệu nằm ở trường `id` của phần đầu YAML nên không phụ thuộc tên tệp.

Thư mục `docs/PLAN` và `docs/CR` của repo SDLC Studio nằm ngoài sổ loại tài liệu trong Pha 0: tệp ở đó không được lập chỉ mục và `sdlc migrate` không chuyển định dạng (chỉ sửa địa chỉ liên kết). Việc đưa hai thư mục này vào sổ được quyết định lại khi làm gói giai đoạn 5 và CMP-10.

### 2.3. Thư mục dữ liệu của bản cài đặt

Nằm ngoài mọi repo, theo từng người dùng của hệ điều hành: `%APPDATA%\sdlc-studio` trên Windows, `~/Library/Application Support/sdlc-studio` trên macOS, `$XDG_DATA_HOME/sdlc-studio` hoặc `~/.local/share/sdlc-studio` trên Linux. Biến môi trường `SDLC_HOME` ghi đè vị trí này.

```text
<thư mục dữ liệu>/
  config.yaml          InstallConfig: người dùng cục bộ, ngôn ngữ giao diện, sổ đăng ký dự án, kết nối Claude (không có khóa)
  cache/<projectId>/   chỉ mục đã phân tích, khóa theo mã băm blob của git; xóa được, dựng lại được
  logs/app.log         nhật ký vận hành, xoay vòng 10 tệp x 10 MB
  logs/model-calls.jsonl   nhật ký gọi mô hình (NFR-01)
  logs/audit.jsonl     lưu vết các thao tác không thuộc dự án nào (đổi kết nối Claude)
  worktrees/<projectId>/<runId>/   cây làm việc của lần chạy tác tử
  exports/<projectId>/ bản xuất; không vào repo
  serve.lock           cổng và mã tiến trình của máy chủ đang chạy
```

Khóa API và mật khẩu tài khoản mẫu nằm ở kho bí mật của hệ điều hành (ADR-013), không nằm trong thư mục này.

## 3. Định dạng tệp nguồn

Thực hiện ADR-003 và trả lời Open item 21.

### 3.1. Tệp

Một tài liệu ở một ngôn ngữ là một tệp văn bản: Markdown theo CommonMark 0.31 kèm phần mở rộng bảng của GFM; mã hóa UTF-8 không có BOM; xuống dòng LF; dòng cuối kết thúc bằng LF. Kích thước tối đa 2 MB; tệp lớn hơn bị báo ERR-TRC-01.

### 3.2. Phần đầu YAML

Tệp bắt đầu bằng một khối giữa hai dòng `---`:

```yaml
---
sdlc: 1                       # phiên bản định dạng, bắt buộc
id: SRS-03                    # mã tài liệu, duy nhất trong dự án theo từng ngôn ngữ
type: SRS                     # loại tài liệu do gói giai đoạn đăng ký
stage: 2                      # giai đoạn 1..8
title: Đánh giá kỹ thuật, TSD và DDD
language: vi                  # vi hoặc en
version: "0.2"                # M.n, luôn để trong dấu nháy
parent: SRS-TQ                # tùy chọn: mã tài liệu cha
translationOf: null           # bản dịch thì ghi language của bản gốc
sourceHashes: {}              # bản dịch: mã mục -> mã băm nội dung mục gốc lúc dịch (mục 3.8)
template: srs-detail@1        # template của gói miền dùng cho CHK-COR-05
---
```

Trạng thái tài liệu (Nháp, Chờ ký, Đã ký, Cần cập nhật, Hết hiệu lực) không nằm trong tệp. Trạng thái là giá trị tính từ hồ sơ trong `.sdlc` (mục 4.2 của DDD-00). Lý do: nếu ghi trạng thái vào tệp thì việc ký sẽ sửa tệp được ký và làm chữ ký hết hiệu lực.

### 3.3. Mục

Mỗi tiêu đề Markdown mở một mục. Khóa của mục (`sectionId`) là chuỗi số ở đầu tiêu đề (`4.2` với `### 4.2. Yêu cầu`). Tiêu đề không có số dùng khóa là tiêu đề đã chuẩn hóa: viết thường, bỏ dấu, thay khoảng trắng bằng `-`. Hai mục trùng khóa trong một tệp là lỗi cấu trúc (ERR-TRC-01). Đơn vị sửa trên web, đơn vị dịch và đơn vị commit của tác tử soạn là mục cấp 2 (`##`) cùng mọi mục con của nó.

### 3.4. Khai báo mã

Một mã được coi là khai báo chỉ ở ba chỗ:

| Chỉ thị | Đặt ở | Ý nghĩa |
|---|---|---|
| `<!-- sdlc:table declares=<LOẠI> -->` | Dòng ngay trước một bảng | Mỗi dòng dữ liệu của bảng khai báo mã ở cột đầu. `<LOẠI>` là tiền tố loại mã (BO, BRQ, FR, BR, NFR, UC, SCR, API, ERR, CHK, ADR, CMP, TC, OPS, UG và loại do gói miền thêm). Vùng khai báo của mã là dòng đó |
| `<!-- sdlc:item code=<MÃ> -->` | Dòng ngay trước một tiêu đề hoặc một khối | Khai báo một mã. Vùng khai báo kéo từ chỉ thị tới tiêu đề kế tiếp cùng cấp hoặc cấp cao hơn, hoặc tới chỉ thị `sdlc:item` kế tiếp |
| `<!-- sdlc:diagram type=<loại> ref=<mã hoặc tên> -->` | Dòng ngay trước một khối mã `mermaid` | Gắn sơ đồ với một mã hoặc một đối tượng. `type` thuộc `context`, `container`, `component`, `sequence`, `state`, `flow`, `usecase`, `er`, `screenflow` |

Chỉ thị phụ: `status=na reason="..."` trên `sdlc:item`, hoặc cột cuối của dòng bảng có chuỗi `Không áp dụng: <lý do>`, đánh dấu mã không còn hiệu lực (FR-DOC-06). Mã không còn hiệu lực vẫn chiếm chỗ, không được cấp lại và không tính vào mẫu số của tỷ lệ phủ (BR-COR-21).

### 3.5. Tham chiếu và liên kết

Mọi chuỗi khớp biểu thức mã nằm ngoài cột đầu của bảng khai báo và ngoài chỉ thị là tham chiếu. Biểu thức mã chung:

```text
\b(BO|BRQ|FR|BR|NFR|UC|SCR|API|ERR|CHK|ADR|CMP|TSK|TC|DEF|REL|OPS|UG|CR)(-[A-Z0-9]{2,4})?-\d+(\.\d+)?\b
```

Định dạng chính xác của từng loại (số chữ số, có nhóm hay không) do sổ loại mã quy định, mục 5.3 của DDD-00. Chuỗi dạng khoảng `FR-PRJ-01 đến 03` hoặc `FR-PRJ-01 đến FR-PRJ-03` (tiếng Anh: `to`) được mở thành từng mã có khai báo: hai mã ở hai đầu khoảng được viết ra nên luôn là tham chiếu và được kiểm tra tồn tại; mã nằm giữa hai đầu chỉ thành tham chiếu khi có khai báo trong dự án. Nhờ vậy khoảng trùm qua số để dành (ví dụ khoảng mã SCR trùm qua ba số để dành nêu ở mục 4 của SRS tổng quan) không sinh vi phạm CHK-COR-03. Chuỗi trong khối mã (ba dấu huyền) và trong mã nội dòng (một dấu huyền) không tính là tham chiếu.

Liên kết truy vết được suy ra, không khai báo riêng: mỗi mã B được tham chiếu bên trong vùng khai báo của mã A tạo một liên kết A tới B. Loại liên kết (lên tầng trên, xuống tầng dưới, cùng tầng) tính theo thứ tự tầng của hai loại mã ở sổ loại mã. Tham chiếu ngoài mọi vùng khai báo (văn xuôi) được kiểm tra tồn tại (CHK-COR-03) nhưng không tạo liên kết.

### 3.6. Ba trạng thái thông tin

| Chuỗi trong nội dung | Trạng thái | Cách nhận |
|---|---|---|
| (không có) | Đã xác nhận | Mặc định |
| `(đề xuất)` hoặc `(proposed)` | Đề xuất | So khớp nguyên văn, không phân biệt hoa thường |
| `(chờ xác nhận, Open item <n>)` hoặc `(to be confirmed, Open item <n>)` | Chờ xác nhận | Số `<n>` phải có trong tệp `open-items.yaml` của loại tài liệu (CHK-COR-07) |

### 3.7. Bảng ghi nhận thay đổi và phiên bản

Mỗi tài liệu có một bảng đặt sau chỉ thị `<!-- sdlc:changelog -->` với 6 cột cố định: phiên bản cũ, ngày thay đổi, vị trí thay đổi, mô tả thay đổi, lý do thay đổi, phiên bản mới. `version` ở phần đầu YAML phải bằng cột "phiên bản mới" của dòng cuối (CHK-COR-08).

Quy tắc tăng phiên bản (thực hiện FR-DOC-07 theo cách đề xuất ở mục 11 của TSD): số phiên bản tăng khi nộp vào cổng, không tăng khi ký. Ở lần nộp đầu tiên sau khi tài liệu có thay đổi nội dung so với phiên bản đã ký gần nhất, bộ máy cổng thêm một dòng vào bảng và sửa `version` trong cùng một commit trước khi chạy CHK. Chưa từng ký: tăng phần `n` (0.1 lên 0.2). Thay đổi theo một CR sau khi đã ký: tăng `n`. Chủ sản phẩm chọn "bản chính" khi nộp: tăng `M`, đặt `n` về 0. Phiên bản có hiệu lực là phiên bản của lần nộp đã đủ chữ ký.

### 3.8. Song ngữ

Bản gốc và bản dịch là hai tệp cùng tên, khác hậu tố `.vi.md` và `.en.md`, cùng `id` và cùng `version` (BR-COR-08). Bản dịch ghi `translationOf` và `sourceHashes`: với mỗi mục cấp 2, mã băm SHA-256 của nội dung mục gốc đã chuẩn hóa (bỏ khoảng trắng cuối dòng) tại lúc dịch. Một mục của bản dịch là "chưa cập nhật" khi mã băm hiện tại của mục gốc khác giá trị đã ghi (FR-PUB-07). Mã, chỉ thị và khối sơ đồ giữ nguyên giữa hai bản; chỉ dịch văn bản.

### 3.9. Thuật toán đọc tệp

`parseDocument(path, bytes) -> ParsedDocument | ParseError`:

1. Giải mã UTF-8; có BOM, có ký tự CR hoặc không giải mã được thì trả lỗi kèm vị trí.
2. Tách phần đầu YAML; kiểm theo lược đồ ở mục 3.2 (thư viện `ajv`). Thiếu trường bắt buộc hoặc sai kiểu thì trả lỗi kèm tên trường.
3. Phân tích Markdown thành cây (thư viện `remark-parse` và `remark-gfm`), giữ vị trí dòng của từng nút.
4. Duyệt cây theo thứ tự: dựng danh sách mục; với mỗi chú thích HTML bắt đầu bằng `sdlc:`, đọc tên chỉ thị và các cặp `khóa=giá trị`. Chỉ thị không biết tên, thiếu tham số, hoặc không có bảng, tiêu đề, khối mã ngay sau thì trả lỗi kèm dòng.
5. Với mỗi vùng khai báo, thu mã khai báo và các tham chiếu bên trong. Với phần còn lại, thu tham chiếu.
6. Trả về: siêu dữ liệu, danh sách mục (khóa, tiêu đề, cấp, dòng đầu, dòng cuối, mã băm), danh sách khai báo, danh sách tham chiếu, danh sách sơ đồ, danh sách chuỗi trạng thái thông tin.

Hàm không đọc đĩa, không đọc đồng hồ và không phụ thuộc thứ tự gọi, nên cùng đầu vào cho cùng đầu ra (NFR-11). Mọi lỗi của hàm được trình bày thành ERR-TRC-01 kèm tên tệp và dòng.

Lệnh `sdlc migrate <thư mục>` chuyển tệp Markdown sẵn có sang định dạng này và tạo đúng một commit:

1. Đổi tên tệp chưa có hậu tố ngôn ngữ thành `<tên cũ>.vi.md` (mục 2.2); thêm phần đầu YAML từ bảng thuộc tính ở đầu tệp; thêm `sdlc:changelog` trước bảng ghi nhận thay đổi.
2. Thêm `sdlc:table` trước bảng có cột đầu tên "Mã" và mọi ô cột đầu khớp cùng một loại mã. Mỗi mã chỉ có một nơi khai báo: tệp được xét theo thứ tự giai đoạn của loại tài liệu (BRD, SRS, TSD, DDD, rồi các loại sau), cùng loại thì theo đường dẫn; tài liệu sớm nhất có bảng "Mã" chứa một mã là nơi khai báo của mã đó. Bảng mà mọi mã đều đã có nơi khai báo là bảng tra, không nhận chỉ thị; các mã trong bảng vẫn là tham chiếu và được kiểm tra tồn tại. Bảng chỉ lặp lại một phần số mã vẫn nhận chỉ thị, và các mã lặp bị CHK-COR-02 báo cho tới khi nội dung được sửa.
3. Sửa địa chỉ của liên kết Markdown trỏ tới tệp bị đổi tên sang tên mới, trong mọi tệp Markdown của repo, kể cả tệp không được chuyển định dạng (README, `docs/PLAN`, `docs/CR`, tệp ngoài `docs/`). Chỉ phần tên tệp trong địa chỉ thay đổi; chữ của liên kết, neo sau dấu `#` và liên kết trong khối mã giữ nguyên.
4. In danh sách tệp bị bỏ qua kèm lý do, số liên kết đã sửa ở từng tệp, và danh sách bảng nó không chắc (gồm bảng tra ở bước 2 và bảng lặp một phần) để người dùng quyết định.

Ngoài phần đầu YAML, dòng chỉ thị và địa chỉ liên kết ở bước 3, lệnh không sửa nội dung. Chạy lần hai không đổi gì.

## 4. Bố cục mã nguồn và quy ước của lõi

### 4.1. Các gói

```text
packages/
  core/            thư viện lõi, không phụ thuộc web
    docstore/ git/ trace/ gate/ project/ agent/ claude/ publish/ i18n/ change/ report/ eval/
    install/ audit/ tools/ browser/ http/
    kernel/        kiểu dùng chung: Result, AppError, Clock, Actor, sổ đăng ký
  stages/s1 ... s8 gói giai đoạn, phụ thuộc core
  server/          Fastify: ánh xạ điểm cuối sang lời gọi lõi
  web/             React
  cli/             lệnh sdlc
packs/default/     gói miền mặc định: template, glossary.yaml, vague-words.yaml, pack.yaml
evals/             bộ đề đánh giá của chính SDLC Studio
```

Quy tắc phụ thuộc, kiểm bằng `eslint-plugin-boundaries` trong CI: `core` không nhập từ `stages`, `server`, `web`, `cli`; `stages/*` chỉ nhập từ `core`; một gói giai đoạn không nhập từ gói giai đoạn khác; `server` và `cli` nhập từ `core` và `stages`; `cli` nhập thêm `server`, chỉ để lệnh `sdlc serve` khởi động CMP-15, còn `server` không nhập `cli`; `web` chỉ nhập kiểu dữ liệu sinh từ `openapi.yaml`.

### 4.2. Kiểu kết quả và lỗi

Hàm nghiệp vụ của lõi trả `Result<T, AppError>`, không ném ngoại lệ cho lỗi nghiệp vụ.

```ts
type AppError = {
  code: string;            // "ERR-GAT-04" hoặc "SYS-03"
  params: Record<string, string | number>;  // dữ liệu điền vào thông báo: số cổng, mã CR, tên tệp
  cause?: unknown;         // chỉ ghi vào nhật ký vận hành, không trả cho trình duyệt
};
```

Thông báo cho người dùng không nằm trong mã lõi. Lớp vỏ (máy chủ web, dòng lệnh) tra `code` trong bảng thông báo của ngôn ngữ giao diện (mục 8) và điền `params`. Ngoại lệ không lường trước được bắt ở lớp vỏ, ghi vào nhật ký vận hành và trả `SYS-01`.

Mã kỹ thuật ngoài bộ ERR của SRS:

| Mã | Điều kiện | HTTP |
|---|---|---|
| SYS-01 | Lỗi không lường trước | 500 |
| SYS-02 | Dữ liệu yêu cầu sai lược đồ của `openapi.yaml` | 400 |
| SYS-03 | Không tìm thấy đối tượng theo khóa | 404 |
| SYS-04 | Chưa có phiên hoặc phiên hết hạn | 401 |
| SYS-05 | Tiêu đề Host hoặc Origin không thuộc danh sách cho phép | 403 |
| SYS-06 | Repo đang bị khóa ghi quá 30 giây | 503 |
| SYS-07 | Thiếu công cụ ngoài bắt buộc (git, Claude Code) hoặc sai phiên bản | 503 |
| SYS-08 | Phiên bản lược đồ của `.sdlc` mới hơn bản cài đặt | 409 |

### 4.3. Người thực hiện và kiểm quyền

Mọi hàm nghiệp vụ có tác dụng ghi nhận tham số đầu là `Actor = { userId, displayName, email, roles, signRoles }` của dự án đang thao tác. Dòng đầu của hàm gọi `authorize(actor, action, resource)` của CMP-05; không đạt thì trả ERR-PRJ-05. Bảng quyền ở mục 5.5 của DDD-00. Lớp vỏ không tự kiểm quyền, để web và dòng lệnh cho cùng kết quả (FR-PRJ-07).

### 4.4. Đồng hồ và khóa sinh

Lõi lấy thời gian qua giao diện `Clock.now()` và sinh khóa qua `Ids`; kiểm thử thay bằng bản giả. Thời gian lưu ở dạng RFC 3339 giờ UTC, làm tròn tới giây. Giao diện hiển thị theo múi giờ của trình duyệt.

### 4.5. Ghi vào repo

Mọi thao tác ghi đi qua một hàm của CMP-02: `commit(repo, {files, deletes, appends, message, trailers, author})`. `appends` là văn bản ghi thêm vào cuối tệp (dòng lưu vết của mục 9), được đọc và ghi ở bước 3 khi đang giữ khóa, để hai thao tác sát nhau không xóa dòng của nhau; khi `files` và `deletes` không đổi gì so với đầu nhánh thì phần ghi thêm cũng bị bỏ và không có commit (yêu cầu thay đổi số 9). Trình tự:

1. Lấy khóa ghi của repo: tệp `<repo>/.git/sdlc.lock` tạo bằng cờ độc quyền, ghi mã tiến trình và thời điểm. Khóa cũ hơn 60 giây mà tiến trình không còn thì bị gỡ. Chờ tối đa 30 giây rồi trả SYS-06.
2. Kiểm cây làm việc chính: nếu tệp sắp ghi có thay đổi chưa commit do bên ngoài tạo thì trả ERR-DOC-02.
3. Ghi từng tệp ra tệp tạm cùng thư mục rồi đổi tên đè (ghi nguyên tử). Trên Windows, đổi tên đè lên một tệp mà tiến trình khác đang mở (kể cả chỉ mở để đọc) bị từ chối với `EPERM`, `EBUSY` hoặc `EACCES`; khi đó thử lại mỗi 50 ms, tối đa 5 giây. Hết thời gian thì xóa tệp tạm và coi là lỗi ghi của bước này. Tiến trình của SDLC Studio không giữ tệp mở lâu hơn một lần đọc (yêu cầu thay đổi số 6).
4. `git add` đúng các tệp đó và `git commit` với tác giả là người thực hiện, người commit là "SDLC Studio".
5. Nếu bước 3 hoặc 4 lỗi: `git checkout -- <các tệp>` để trả cây làm việc về commit đầu nhánh; trả ERR-PRJ-04.
6. Nhả khóa.

Một lời gọi tạo đúng một commit (NFR-12). Thông điệp commit có các dòng cuối để máy đọc: `Sdlc-Action` (tên thao tác), `Sdlc-Run`, `Sdlc-Cr`, `Sdlc-Task`, `Sdlc-Gate` khi áp dụng. Hệ thống không gọi `push`, `rebase`, `commit --amend`, `reset` trên nhánh chính.

### 4.6. Trạng thái là giá trị tính

Trạng thái của tài liệu, cổng, CR, hiệu lực của hồ sơ ký không được lưu. Chúng là hàm thuần của ba đầu vào: các tệp hồ sơ trong `.sdlc` tại commit đầu nhánh, lịch sử git của các tệp trong `docs/`, và cấu hình dự án. Hệ quả: không có dữ liệu trạng thái để lệch với thực tế; người dùng sửa tệp bằng trình soạn thảo ngoài và commit bằng tay thì lần đọc kế tiếp đã phản ánh đúng (FR-GAT-16). Hàm tính ở mục 4 của DDD-00. Kết quả được nhớ đệm theo mã commit đầu nhánh.

### 4.7. Chỉ mục và bộ đệm

CMP-03 dựng chỉ mục trong bộ nhớ cho một commit: bảng mã, bảng tham chiếu, bảng liên kết. Kết quả phân tích từng tệp được nhớ đệm trên đĩa theo mã băm blob của git, nên sau một lần lưu chỉ tệp vừa đổi được phân tích lại. Bộ đệm xóa lúc nào cũng được. Mục tiêu đo ở Pha 0: dựng lại toàn bộ với 5.000 mã trong tối đa 10 giây, và sau một lần lưu trong tối đa 2 giây trên máy tham chiếu (NFR-10).

### 4.8. Tương thích ngược của `.sdlc`

`project.yaml` ghi `schemaVersion`. Khi bản cài đặt mới hơn đọc repo có `schemaVersion` cũ hơn, lệnh `sdlc migrate` chạy các bước chuyển đổi theo thứ tự và tạo một commit cho mỗi bước. Khi bản cài đặt cũ hơn đọc repo mới hơn, lần đọc `project.yaml` đã trả SYS-08 vì bản cài đặt cũ không hiểu được tệp mới; vì vậy mọi thao tác ghi đều bị từ chối với SYS-08. Tệp `.sdlc` sai lược đồ trả SYS-01 kèm tên tệp, đường dẫn tới trường sai và lý do.

## 5. Giao diện đăng ký của gói giai đoạn

Mỗi gói giai đoạn xuất một đối tượng `StagePack`. Lõi nạp 8 gói lúc khởi động theo danh sách cố định trong `packages/core/kernel/stages.ts`.

```ts
interface StagePack {
  stage: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  documentTypes: DocumentType[];     // phần 1
  agents: AgentDefinition[];         // phần 2
  checks: CheckDefinition[];         // phần 3
  services: (core: CoreApi) => StageServices;   // phần 4
  routes: RouteDefinition[];         // phần 5
  screens: ScreenDefinition[];       // phần 6
  codeKinds?: CodeKind[];            // loại mã mà gói thêm vào sổ loại mã
  layers?: LayerResponsibility[];    // tầng truy vết mà cổng của giai đoạn chịu trách nhiệm (CHK-COR-04)
}
```

| Phần | Nội dung | Lõi dùng để |
|---|---|---|
| 1. `documentTypes` | Tên loại, thư mục trong `docs/`, template mặc định, tệp `_data` đi kèm, tài liệu thuộc phần nào của giai đoạn (giai đoạn 6 có hai phần) | Liệt kê tài liệu của cổng; kiểm CHK-COR-05; tính phạm vi so sánh của BR-COR-04 |
| 2. `agents` | Loại tác tử (`compose`, `review` và loại riêng), đường dẫn skill, tệp đầu vào, thư mục được ghi, công cụ được phép, đơn vị commit (`section`, `component`, `document`, `task`), điều kiện trước khi chạy | Bộ điều phối tác tử lập phiên, kiểm phạm vi ghi, commit từng đơn vị |
| 3. `checks` | Mã CHK, loại, cổng, hàm kiểm, dữ liệu ngoài cần thu trước | Sổ đăng ký CHK của bộ máy cổng |
| 4. `services` | Hàm đọc, ghi dữ liệu riêng của giai đoạn, nhận `CoreApi` để gọi kho tài liệu, cổng git, chỉ mục | Điểm cuối và CHK của gói gọi tới |
| 5. `routes` | Điểm cuối HTTP riêng, tiền tố `/projects/{projectId}/s<n>/`, kèm `operationId` trùng với `openapi.yaml` | Máy chủ web đăng ký; kiểm thử hợp đồng so với `openapi.yaml` |
| 6. `screens` | Mã SCR, đường dẫn trên giao diện, thành phần React nạp chậm, quyền cần có | Giao diện web dựng trình đơn của giai đoạn |

`CoreApi` là tập hàm công khai của CMP-01 đến CMP-20. Gói giai đoạn không đọc ghi `.sdlc` trực tiếp ngoài thư mục `.sdlc/stages/S<n>/` của mình và không gọi git ngoài `CoreApi`. Skill của tác tử nằm ở `packages/stages/s<n>/skills/<loại>/SKILL.md`; nội dung không chứa tên mô hình và cách kết nối (FR-AIC-11), kiểm bằng một kiểm thử đơn vị quét chuỗi `claude-` và `api key` trong thư mục skill.

## 6. Khung kiểm tra tất định (CHK)

Thực hiện ADR-011.

### 6.1. Định nghĩa một CHK

```ts
interface CheckDefinition {
  code: string;                         // "CHK-S3-01"
  kind: (gate: number) => 'block' | 'flag' | 'stat';   // CHK-COR-09 đổi loại theo cổng
  gates: number[] | 'all';
  needs?: CollectedKind[];              // dữ liệu ngoài phải có sẵn: 'link-check', 'a11y', 'task-checks', ...
  run: (snap: Snapshot, ctx: CheckContext) => CheckOutput;
}
type CheckOutput = { violations: Violation[]; value?: string };
```

`Snapshot` là ảnh chỉ đọc của repo tại một commit: tệp đã phân tích, chỉ mục, tệp `_data`, hồ sơ trong `.sdlc`. `CheckContext` có cấu hình dự án, pha hiện tại, gói miền, số cổng. Hàm `run` là hàm thuần: không đọc đĩa, không gọi mạng, không gọi mô hình, không đọc đồng hồ. Khi cần "thời điểm hiện tại" (tuổi số liệu ở BR-S1-05), giá trị dùng là thời điểm commit của `Snapshot`.

Kết quả: CHK loại Chặn hoặc Gắn cờ đạt khi `violations` rỗng. CHK loại Thống kê luôn có `outcome` là `stat` và ghi `value`. Vi phạm được sắp theo `check`, `docId`, `line`, `code` trước khi trả về, để hai lần chạy cho đầu ra giống nhau tới từng byte (NFR-11).

### 6.2. Dữ liệu ngoài

Một số CHK cần kết quả của thao tác không tất định: kiểm tra đường dẫn (API-06), khả năng truy cập (API-07), công cụ của dự án (API-09), kết quả đo (API-11). Các thao tác này chạy ở bước thu thập, tách khỏi bước kiểm:

1. Bước thu thập chạy công cụ, ghi kết quả thành tệp trong `.sdlc/stages/S<n>/` kèm mã commit được đo, rồi commit tệp đó.
2. CHK đọc tệp kết quả từ `Snapshot`. Thiếu kết quả cho commit nội dung hiện tại thì CHK không đạt với vi phạm "chưa có kết quả đo cho commit này".

Trên web, `submitToGate` chạy bước thu thập rồi mới chạy CHK. Từ dòng lệnh, `sdlc collect <số cổng>` chạy bước thu thập, còn `sdlc gate <số cổng>` chỉ chạy CHK và không cần mạng (API-04). "Commit nội dung" của một tập tài liệu là commit gần nhất chạm tới tệp của tập đó trong `docs/`; commit chỉ thêm tệp vào `.sdlc/` không làm kết quả đo mất hiệu lực.

### 6.3. Chạy CHK

`runGate(snap, gate) -> CheckResult[]`: lấy từ sổ đăng ký mọi CHK có `gates` chứa cổng đó (CHK-COR dùng chung, CHK của gói giai đoạn, CHK bổ sung của gói miền); chạy theo thứ tự mã; bắt ngoại lệ của từng CHK và biến thành một vi phạm "CHK không chạy được" loại Chặn, để một CHK lỗi không che các CHK khác. CHK chỉ xét FR và NFR có pha nhỏ hơn hoặc bằng `currentPhase` khi đặc tả của CHK nêu phạm vi theo pha (BR-S3-24).

CHK bổ sung của gói miền được khai báo trong `pack.yaml` bằng dữ liệu, không bằng mã: mẫu biểu thức chính quy bị cấm hoặc bắt buộc theo loại tài liệu và mục. Gói miền không chạy được mã tùy ý (mục 10 của TSD, mối đe dọa về gói miền).

### 6.4. Bộ quy tắc kiểm tra định dạng đặc tả API (CHK-S3-03)

Tệp `openapi.yaml` đạt khi cả ba điều sau đúng:

1. Tệp đọc được theo lược đồ gốc của OpenAPI 3.1.
2. Bộ quy tắc `spectral:oas` không có lỗi mức `error`.
3. Năm quy tắc riêng sau không có vi phạm:

| Quy tắc | Điều kiện đạt |
|---|---|
| `sdlc-operation-id` | Mỗi thao tác có `operationId` dạng `camelCase`, duy nhất trong tệp |
| `sdlc-owner` | Mỗi thao tác có `x-cmp` là một mã CMP có trong TSD, và `x-ddd` là một tài liệu DDD có thật |
| `sdlc-errors` | Mỗi mã trong `x-errors` khớp `ERR-<nhóm>-<nn>` và được khai báo trong SRS; mỗi thao tác có `x-errors` thì có phản hồi 422 dùng lược đồ `Error` |
| `sdlc-schema-ref` | Thân yêu cầu và thân phản hồi dạng đối tượng có tên dùng `$ref` tới `components.schemas`; mỗi lược đồ trong `components.schemas` có `x-cmp` và được ít nhất một thao tác hoặc một lược đồ khác tham chiếu |
| `sdlc-technical-field` | Trong `integrations.yaml`, mỗi thuộc tính của đầu vào và đầu ra có đúng một trong hai: `x-srs-field`, hoặc `x-technical: true` kèm `x-adr` trỏ tới một ADR có thật. Nhãn đặt ở thao tác thì áp dụng cho mọi thuộc tính của thao tác đó |

Tệp `integrations.yaml` đạt khi đọc được theo lược đồ `tools/tsd-ddd/integrations.schema.json`, mỗi hợp đồng có `x-srs-api`, và quy tắc `sdlc-technical-field` không có vi phạm.

### 6.5. Đối chiếu API với SRS (CHK-S3-04, BR-S3-21)

Với mỗi mã API khai báo trong SRS: tìm hợp đồng có `x-srs-api` bằng mã đó; không có thì vi phạm "API chưa có đặc tả chi tiết". Với mỗi tên trường ở dòng "Đầu vào" và "Đầu ra" của bảng API trong SRS (tách theo dấu chấm phẩy): tìm thuộc tính có `x-srs-field` bắt đầu bằng tên trường đó sau khi chuẩn hóa (viết thường, bỏ phần trong ngoặc); không có thì vi phạm "thiếu trường". Tập mã lỗi của hợp đồng phải bằng tập mã lỗi SRS ghi cho API; lệch thì vi phạm nêu mã thừa hoặc thiếu. Thuộc tính của DDD không có `x-srs-field` và không có `x-technical` là vi phạm "trường thừa". Kiểu và tính bắt buộc được so khi bảng của SRS có cột kiểu và cột bắt buộc; bảng dạng mô tả như của SRS-00 thì chỉ so tên và mã lỗi.

## 7. Quy ước HTTP

Thực hiện ADR-009 và ADR-020. Đặc tả đầy đủ ở [openapi.yaml](api/openapi.yaml).

| Chủ đề | Quy ước |
|---|---|
| Địa chỉ | `http://127.0.0.1:4680/api/v1`. Máy chủ chỉ nghe trên 127.0.0.1. Cổng bận thì thử 4681 đến 4689 và ghi cổng vào `serve.lock` |
| Phiên | `sdlc serve` in một địa chỉ có mã khởi động dùng một lần (32 byte ngẫu nhiên, hết hạn sau 5 phút). Trình duyệt gọi `exchangeToken`; máy chủ đặt cookie `sdlc_session` với `HttpOnly`, `SameSite=Strict`, `Path=/`, hết hạn sau 12 giờ không hoạt động. Thiếu cookie: SYS-04 |
| Chống giả mạo yêu cầu | Mọi yêu cầu phải có tiêu đề `Host` là `127.0.0.1:<cổng>` hoặc `localhost:<cổng>`; yêu cầu có tác dụng ghi phải có `Origin` trùng. Sai: SYS-05. Thân yêu cầu chỉ nhận `application/json` hoặc `multipart/form-data` |
| Kiểm dữ liệu vào | Fastify kiểm thân yêu cầu, tham số đường dẫn và tham số truy vấn theo lược đồ của `openapi.yaml`. Sai: 400 với SYS-02 và danh sách trường sai trong `details` |
| Mã phản hồi | 200 đọc và thao tác trả kết quả; 201 tạo mới; 204 không có nội dung; 400 SYS-02; 401 SYS-04; 403 ERR-PRJ-05, SYS-05; 404 SYS-03; 409 ERR-DOC-02, ERR-GAT-07, ERR-AIC-06; 422 mọi mã ERR khác; 500 SYS-01; 503 SYS-06, SYS-07. Phía trình duyệt: khi một lời gọi đọc dữ liệu của màn hình không nhận được phản hồi trong 30 giây, mất kết nối, hoặc nhận 500 hay 503, giao diện web hiện trạng thái lỗi của màn hình với ERR-PRJ-06 và nút "Thử lại"; mã SYS chỉ ghi vào nhật ký |
| Thân lỗi | Lược đồ `Error`: `code`, `message` theo ngôn ngữ giao diện, `details` |
| Ngôn ngữ | Thông báo theo `uiLanguage` của bản cài đặt; tiêu đề `Accept-Language` không được dùng, để dòng lệnh và web cho cùng thông báo |
| Chống ghi đè | Thao tác sửa nội dung nhận `baseHash` là mã băm của mục lúc mở. Lệch với hiện tại: ERR-DOC-02 |
| Sự kiện đẩy | `streamRunEvents` trả `text/event-stream`. Mỗi sự kiện có `id` là `seq`; trình duyệt nối lại bằng `Last-Event-ID` và máy chủ phát lại từ bộ đệm 500 sự kiện gần nhất của lần chạy. Mỗi 15 giây có một dòng chú thích giữ kết nối |
| Danh sách | Không phân trang ở Pha 0 đến Pha 2: dữ liệu của một dự án nằm trong bộ nhớ và giao diện lọc tại chỗ. Điểm cuối `listAudit` và `listRuns` nhận khoảng thời gian để giới hạn |
| Tệp tải lên | Tối đa 20 MB; lưu vào thư mục đích với tên do máy chủ sinh; tên gốc chỉ ghi trong siêu dữ liệu |
| Tệp tĩnh | Giao diện web và prototype của giai đoạn 4 được phục vụ kèm tiêu đề `Content-Security-Policy: default-src 'self'`; prototype phục vụ dưới `/prototype/{projectId}/` với `sandbox` (`allow-scripts`, không có `allow-same-origin`) để mã cục bộ của prototype chạy được nhưng không gọi được `/api`. Ngoại lệ duy nhất: trang khung vẽ sơ đồ `/mermaid-frame.html` nhận `style-src 'self' 'unsafe-inline'; frame-ancestors 'self'` và `X-Frame-Options: SAMEORIGIN`, vì `mermaid` chèn kiểu khi đo chữ; SVG trả về trang chính được làm sạch (mục 5.16 của DDD-00; yêu cầu thay đổi số 12) |

## 8. Hai ngôn ngữ giao diện

Chuỗi giao diện nằm ở `packages/web/src/locales/{vi,en}.json`; thông báo của mã ERR và SYS nằm ở `packages/core/i18n/messages.{vi,en}.yaml` để dòng lệnh dùng chung. Khóa của thông báo lỗi là mã lỗi. Một kiểm thử đơn vị xác nhận: hai tệp ngôn ngữ có cùng tập khóa; mỗi mã ERR khai báo trong bộ SRS có thông báo ở cả hai ngôn ngữ; thông báo tiếng Việt trùng cột "Thông báo cho người dùng" của bảng mã lỗi trong SRS sau khi bỏ phần đuôi bắt đầu bằng ", kèm" (dữ liệu đi kèm nằm ở `details` của thân lỗi và hiện thành dòng riêng). Thuật ngữ trên giao diện lấy từ bảng thuật ngữ của gói miền (FR-PUB-08). Số hiển thị theo quy ước của ngôn ngữ: tiếng Việt dùng dấu chấm ngăn nghìn và dấu phẩy thập phân.

## 9. Nhật ký và lưu vết

| Loại | Nơi ghi | Nội dung | Thành phần |
|---|---|---|---|
| Lưu vết thao tác | `.sdlc/audit/<năm>-<tháng>.jsonl`, commit cùng thao tác | Mỗi thao tác có tác dụng ghi: thời điểm, người thực hiện, tên thao tác, đối tượng, kết quả, mã commit trước | CMP-14 |
| Nhật ký gọi mô hình | `<thư mục dữ liệu>/logs/model-calls.jsonl` | Mỗi phiên Claude: thời điểm, dự án, lần chạy, mô hình, cách kết nối, kết quả; không có nội dung hội thoại | CMP-14, CMP-07 |
| Nhật ký vận hành | `<thư mục dữ liệu>/logs/app.log` | Lỗi, cảnh báo, thời gian xử lý của từng yêu cầu | CMP-14 |

Trước khi ghi bất kỳ dòng nào, CMP-14 thay giá trị của các khóa có tên khớp `key|token|secret|password|authorization|cookie` bằng `***`, và thay mọi chuỗi khớp mẫu khóa API của Anthropic bằng `***` (NFR-13). Bản ghi lưu vết không sửa và không xóa; CHK-COR không kiểm điều này, nhưng lệnh `sdlc doctor` báo khi lịch sử git cho thấy một dòng lưu vết bị sửa.

## 10. Kiểm thử của chính SDLC Studio

| Tầng | Công cụ | Phạm vi | Yêu cầu được kiểm |
|---|---|---|---|
| Đơn vị | Vitest | Hàm thuần của lõi: phân tích tệp, chỉ mục, CHK, tính trạng thái, tính tỷ lệ, tính chi phí. Mỗi BR có ít nhất một kiểm thử; mỗi ví dụ số của SRS là một kiểm thử | BR-COR-21 đến 27; NFR-04, NFR-11 |
| Tích hợp | Vitest với repo git tạm | Ghi và commit, cây làm việc phụ, nộp vào cổng, ký, CR; bộ nối Claude thay bằng bản giả phát lại luồng JSON đã ghi | NFR-12; tiêu chí chấp nhận 2 đến 5, 8, 9 của SRS-00 |
| Hợp đồng | Vitest | Mọi điểm cuối đăng ký ở máy chủ có trong `openapi.yaml` và ngược lại; phản hồi mẫu khớp lược đồ | CHK-S5 về hợp đồng API |
| Giao diện | Playwright | Luồng chính của từng UC trên dự án mẫu; axe-core trên từng SCR | NFR-05, NFR-17, NFR-18 |
| Bộ đề | `sdlc eval` | Dự án mẫu có lỗi cài sẵn | FR-EVL-01 đến 04; NFR-04 |
| Hợp đồng với Claude Code | Tập lệnh chạy hằng tuần trong CI với khóa API của chủ sản phẩm | Một phiên tối thiểu qua `claude` thật; phát hiện đổi tham số hoặc đổi định dạng luồng | Rủi ro 1 ở mục 13 của TSD |

CI chạy trên Windows, macOS và Ubuntu (ADR-018).

## 11. Danh mục sơ đồ trạng thái

Mỗi đối tượng có trạng thái trong bộ SRS có một sơ đồ trạng thái (FR-S3-10, CHK-S3-08):

| Đối tượng | Tài liệu | Đối tượng | Tài liệu |
|---|---|---|---|
| Tài liệu | DDD-00 | TSK | DDD-05 |
| Cổng | DDD-00 | Kế hoạch công việc | DDD-05 |
| CR | DDD-00 | DEF | DDD-06 |
| Lần chạy tác tử | DDD-00 | Kết quả TC | DDD-06 |
| Hồ sơ ký | DDD-00 | Bộ test case | DDD-06 |
| Câu hỏi làm rõ | DDD-01 | Văn bản cho phép | DDD-07 |
| Điểm mở | DDD-01 | Phát hiện bảo mật | DDD-07 |
| Dòng đánh giá BRD | DDD-02 | REL | DDD-07 |
| Danh sách chức năng | DDD-02 | Mục OPS | DDD-08 |
| ADR | DDD-03 | Mục cần cập nhật | DDD-08 |
| Bộ quy chuẩn giao diện | DDD-04 | | |
| Nhận xét | DDD-04 | | |
| Thiết kế màn hình | DDD-04 | | |

## 12. Open item

DDD không mở thêm điểm mở ngoài danh sách ở mục 12 của TSD. Hai điểm lệch với SRS (mục 11 của TSD) được DDD viết theo hướng đề xuất: đăng nhập thuê bao do Claude Code giữ (mục 5.7 của DDD-00), và số phiên bản tăng lúc nộp (mục 3.7 của tài liệu này).

## 13. Phê duyệt

| Vai trò | Họ tên | Ngày | Kết quả |
|---|---|---|---|
| Chủ sản phẩm (giữ vai trò Kiến trúc sư và An toàn thông tin ở dự án mẫu) | Huy | 29/11/2026 | Đã ký bộ TSD và DDD bản 0.1; đã ký phần thay đổi của bản 0.2 (yêu cầu thay đổi số 3) |
