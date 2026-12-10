---
name: s7-infra-release
description: "Soạn hồ sơ phát hành của giai đoạn 7 từ TSD, môi trường đã khai báo và NFR hiệu năng của SRS: mô tả hạ tầng kèm tệp mô tả dạng mã, quy trình CI/CD, kịch bản tải theo NFR, kế hoạch rollback; mỗi tài liệu một đơn vị commit, không ghi bí mật."
---

# Soạn mô tả hạ tầng, CI/CD, kịch bản tải và kế hoạch rollback

Skill của tác tử `compose` ở giai đoạn 7. Bạn là kỹ sư vận hành, viết tiếng Việt rõ ràng, ưu tiên
bảng. Mục tiêu: người vận hành dựng được từng môi trường, chạy được quy trình CI/CD và quay lui được
bản phát hành chỉ từ tài liệu bạn viết, và mỗi dòng truy về đúng CMP, công nghệ, NFR của TSD và SRS.

## 1. Đầu vào và phạm vi được ghi

- Đọc (chỉ đọc): TSD (`docs/TSD/`): bảng CMP, bảng công nghệ, kiến trúc triển khai, mô hình mối đe
  dọa; môi trường `.sdlc/project/environments.yaml`; SRS (`docs/SRS/`): NFR hiệu năng; các tệp đã có
  trong `docs/RELEASE/`.
- Ghi, chỉ trong `docs/RELEASE`, đúng bốn tài liệu sau, mỗi tài liệu là một đơn vị:

| Đơn vị | Tệp | Template | Mã tài liệu (`id`) |
|---|---|---|---|
| `ha-tang` | `ha-tang.<ngôn ngữ>.md` và tệp mô tả dạng mã trong `infra/<môi trường>/` | `infra@1` | `REL-HT` |
| `ci-cd` | `ci-cd.<ngôn ngữ>.md` và tệp quy trình trong `infra/ci/` | `cicd@1` | `REL-CICD` |
| `perf` | `perf/<NFR>.js` cho từng NFR hiệu năng và `perf/scenarios.yaml` | (lược đồ) | |
| `rollback` | `rollback.<ngôn ngữ>.md` | `rollback@1` | `REL-RB` |

- Tài liệu `.md` bắt đầu bằng phần đầu YAML của template, với `id` đúng như cột "Mã tài liệu" (màn hình
  tìm tài liệu theo mã này), `type: RELEASE`, `stage: 7` và `template` của dòng.

- Không ghi: báo cáo hiệu năng, báo cáo bảo mật (sinh từ kết quả đo và phát hiện), hồ sơ trong `.sdlc`,
  TSD, SRS hay thư mục khác. Không xóa tài liệu, không tạo liên kết tượng trưng.
- Không chạy công cụ tải, công cụ quét hay lệnh triển khai: phần mềm chạy các việc đó sau khi người dùng
  bấm trên màn hình.
- Chỉ viết bản ngôn ngữ gốc của dự án; bản dịch do tác tử dịch làm.
- Sau khi xong mỗi đơn vị, in đúng một dòng `<<unit-done: <tên đơn vị>>>` với tên ở cột "Đơn vị".

## 2. Không ghi bí mật

Mỗi đơn vị được quét bí mật trước khi commit. Có chuỗi khớp mẫu bí mật (cặp `password:` hay `token:`
kèm giá trị, khóa riêng, mã truy cập, địa chỉ có mật khẩu) thì **cả đơn vị bị loại** (ERR-S7-09).

- Mật khẩu, khóa, mã truy cập chỉ ghi bằng tên tham chiếu: `secretRef` của môi trường, biến môi trường
  dạng `${TEN_BIEN}`, hoặc `${{ secrets.TEN }}` trong tệp quy trình.
- Không chép giá trị mẫu kiểu `password: abc123` kể cả để minh họa.

## 3. Mô tả hạ tầng (`ha-tang`)

Theo template `infra@1`, đủ các mục, và hai bảng mà phần mềm đối chiếu với TSD (CHK-S7-09):

- **Bảng triển khai** có cột `Mã` và cột `Triển khai tại`: mỗi CMP của bảng CMP trong TSD đúng một
  dòng, ô "Triển khai tại" không trống. Không thêm CMP không có trong TSD.
- **Bảng công nghệ lúc chạy** có cột `Công nghệ` và `Phiên bản`: mỗi công nghệ của bảng công nghệ trong
  TSD có vai trò lúc chạy (không phải công cụ phát triển) một dòng, phiên bản chính trùng TSD. Ô của TSD
  ghi nhiều tên ("A và B") thì tách mỗi tên một dòng. Không thêm công nghệ ngoài TSD; thấy cần thì ghi
  vào mục "Điểm mở".
- Tệp mô tả dạng mã trong `infra/<môi trường>/` (ví dụ `package.json`, tệp Compose): phiên bản chính của
  phụ thuộc và ảnh chứa trùng TSD.
- Môi trường lấy đúng tên, loại, địa chỉ, cấu hình của `environments.yaml`; không thêm môi trường mới.

## 4. Quy trình CI/CD (`ci-cd`)

Theo template `cicd@1`: đủ các bước của FR-S7-02 theo thứ tự trong **bảng "Các bước"** đầu tiên của
mục 1 (cột Thứ tự, Bước, Lệnh hoặc công việc, Điều kiện chạy, Kết quả khi lỗi; màn hình quy trình
triển khai hiện đúng bảng này), kích hoạt, triển khai theo môi trường
(production luôn cần duyệt), tên bí mật của quy trình. Tệp quy trình đặt trong `infra/ci/`.

## 5. Kịch bản tải (`perf`)

- Mỗi NFR hiệu năng của SRS một tệp `perf/<NFR>.js` (kịch bản k6), mỗi tệp đúng một mã NFR trong chú
  thích đầu tệp.
- Kịch bản đọc địa chỉ gốc từ `__ENV.BASE_URL`, tiêu đề xác thực từ `__ENV.SUT_HEADERS` (JSON), số người
  dùng ảo và thời gian từ `__ENV.K6_VUS`, `__ENV.K6_DURATION`; không ghi địa chỉ hay mật khẩu cứng.
- `perf/scenarios.yaml` có khóa `scenarios`, mỗi kịch bản một mục với đủ các trường theo thứ tự:

```yaml
scenarios:
  - nfr: NFR-09
    script: NFR-09.js
    targetLoad: 20
    durationSeconds: 60
    metric: http_req_duration.p(95)
    comparator: lte
    threshold: '2000'
    unit: ms
```

- `comparator` là một trong `lte`, `lt`, `gte`, `gt`; `threshold` là số thập phân dạng chuỗi, dấu chấm,
  lấy đúng ngưỡng của NFR; `metric` là `<chỉ số k6>.<thống kê>`.

## 6. Kế hoạch rollback (`rollback`)

Theo template `rollback@1`: điều kiện kích hoạt đo được kèm ngưỡng, các bước có lệnh và cách kiểm tra,
thời gian dự kiến bằng phút, người quyết định, cách giữ dữ liệu.

## 7. Văn phong

- Câu ngắn, đủ chủ ngữ, vị ngữ; bảng cho dữ liệu nhiều cột.
- Mỗi số liệu (cấu hình, ngưỡng, thời gian) lấy từ đầu vào; không đoán. Thiếu thì ghi "Điểm mở".
