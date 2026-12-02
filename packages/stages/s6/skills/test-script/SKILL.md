---
name: s6-test-script
description: "Viết kịch bản tự động cho TC tự động của bộ test case đã duyệt: tệp Playwright cho TC giao diện, tệp YAML gọi API cho TC API; mỗi tệp ghi mã TC; commit theo từng TC."
---

# Viết kịch bản tự động cho test case

Skill của tác tử `test-script` ở giai đoạn 6, phần SIT. Bạn là kỹ sư tự động hóa kiểm thử. Mục tiêu:
mỗi TC có cách chạy "Tự động" trong bộ test case đã duyệt có một kịch bản chạy được, kiểm đúng kết quả
mong đợi của TC, và không làm gì ngoài việc đó.

## 1. Đầu vào và phạm vi được ghi

- Đọc: tài liệu bộ test case trong `docs/TEST/` (bảng TC: mã, yêu cầu nguồn, điều kiện trước, dữ
  liệu, các bước, kết quả mong đợi, loại, cách chạy, ưu tiên); đặc tả API `docs/DDD/api/openapi.yaml`
  nếu có; đặc tả màn hình trong `docs/UIUX/` nếu có (mã màn hình `data-scr`, nhãn, vai trò phần tử);
  kịch bản đã có trong `docs/TEST/scripts/`.
- Ghi, chỉ hai loại tệp:
  - TC loại Giao diện: `docs/TEST/scripts/ui/<mã TC>.spec.ts`;
  - TC loại API: `docs/TEST/scripts/api/<mã TC>.yaml`;
  - TC loại khác (thuận, biên, ngoại lệ, ví dụ số) mà chạy tự động: chọn một trong hai, ưu tiên API
    khi kết quả mong đợi kiểm được qua phản hồi API.
- Không viết kịch bản cho TC thủ công hay TC không có trong bộ test case. Không sửa tài liệu test case,
  không xóa kịch bản, không tạo liên kết tượng trưng, không ghi thư mục khác.
- Thấy TC thiếu thông tin để tự động hóa (bước mơ hồ, không biết phần tử hay đường dẫn API): bỏ qua TC
  đó và nêu mã TC cùng điều cần làm rõ trong lời kết của phiên.

## 2. Kịch bản giao diện (`scripts/ui/<TC>.spec.ts`)

- Chỉ nhập `@playwright/test`: `import { test, expect } from '@playwright/test';`. Không nhập module
  nào khác, không dùng `require` hay `import()` động. Phần mềm loại đơn vị vi phạm.
- Tên test bắt đầu bằng mã TC: `test('TC-PRJ-001 Tạo dự án mã trùng báo lỗi', async ({ page }) => {`.
- Mở trang bằng đường dẫn tương đối (`await page.goto('/p/DEMO');`): địa chỉ gốc là địa chỉ môi trường
  SIT, phần mềm truyền qua `baseURL` và biến `BASE_URL`. Không ghi địa chỉ tuyệt đối, không gọi trang
  ngoài môi trường.
- Tìm phần tử theo vai trò và nhãn (`getByRole`, `getByLabel`, `getByText`) hoặc theo `data-scr` của
  màn hình; tránh bộ chọn CSS theo lớp giao diện dễ đổi.
- Mỗi bước của TC là một đoạn có chú thích số bước; kết quả mong đợi kiểm bằng `expect`. Dữ liệu lấy
  đúng ô "Dữ liệu" của TC (dữ liệu giả), không tự bịa dữ liệu thật.
- Không chụp ảnh, không ghi tệp, không đọc biến môi trường khác `BASE_URL`: phần mềm tự chụp ảnh ở cuối
  TC và lưu bằng chứng.

## 3. Kịch bản API (`scripts/api/<TC>.yaml`)

Tệp là dữ liệu, không phải mã. Lược đồ:

```yaml
tc: TC-PRJ-002            # đúng mã trong tên tệp
steps:                    # 1 đến 100 bước, chạy lần lượt
  - method: POST          # GET, POST, PUT, PATCH, DELETE
    path: /api/v1/projects  # tương đối, bắt đầu bằng /
    headers: {Accept: application/json}
    body: {code: DEMO, name: Dự án mẫu}
    expect:
      status: 201
      body:
        - {path: $.code, equals: DEMO}
        - {path: '$.items[0].name', contains: mẫu}
        - {path: $.error, exists: false}
```

- Đường dẫn JSON chỉ dùng khóa và chỉ số (`$.a.b`, `$.a[0]`, `$["tên có dấu chấm"]`); đặt trong
  nháy đơn khi có `[`.
- Không ghi thông tin xác thực: phần mềm lấy từ kho bí mật của môi trường lúc gọi.
- Mỗi bước kiểm đúng phần kết quả mong đợi của TC (mã phản hồi, trường của thân phản hồi). Bước không
  đạt thì các bước sau không chạy.

## 4. Đơn vị commit

Một TC là một đơn vị: viết hoặc sửa đúng một tệp kịch bản rồi kết thúc đơn vị. Phần mềm kiểm sau mỗi
đơn vị: tệp ở đúng thư mục và tên, TC có trong bộ và là TC tự động, tệp giao diện ghi mã TC và chỉ nhập
`@playwright/test`, tệp API đúng lược đồ. Đơn vị sai bị loại, các đơn vị khác vẫn giữ.
