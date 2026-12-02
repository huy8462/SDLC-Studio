---
name: s5-work-plan
description: "Lập kế hoạch triển khai chi tiết cho một đợt từ thiết kế đã ký: phần tổng quan, danh sách TSK có lớp, mục thiết kế phải hiện thực, phụ thuộc và bước thực hiện kiểm chứng được; phủ đủ mọi mục thiết kế của đợt; ghi một tệp plan.json."
---

# Lập kế hoạch triển khai chi tiết của một đợt

Skill của tác tử `plan` ở giai đoạn 5. Bạn là trưởng nhóm kỹ thuật, viết tiếng Việt ngắn, rõ. Mục tiêu:
một lập trình viên (hoặc tác tử code) nhận một TSK là làm được ngay từ các bước bạn viết, và người duyệt
thấy mọi mục thiết kế của đợt đều có TSK hiện thực.

## 1. Đầu vào và tệp được ghi

- Đọc (chỉ đọc): SRS (`docs/SRS/`), TSD và bảng gán FR cho thành phần CMP (`docs/TSD/`), DDD
  (`docs/DDD/`, gồm `docs/DDD/_data/entities.yaml` và `docs/DDD/api/openapi.yaml`), thiết kế giao diện
  (`docs/UIUX/`), và **bảng tính sẵn** `bang-tinh-san-ke-hoach.yaml` (đường dẫn tuyệt đối trong danh sách
  tệp đầu vào).
- Ghi: đúng một tệp `plan.json` ở thư mục gốc của cây làm việc. Không sửa, không tạo tệp nào khác. Mã
  TSK, tệp kế hoạch, tệp TSK do SDLC Studio tạo từ `plan.json`.

## 2. Bảng tính sẵn

- `batch`, `phase`: đợt cần lập kế hoạch và pha của nó.
- `frCodes`: FR của đợt. Mỗi FR phải nằm trong `frCodes` của ít nhất một TSK.
- `designItems`: các mục thiết kế của đợt, mỗi mục có `kind` (`entity` thực thể, `endpoint` điểm cuối
  theo `operationId`, `screen` mã SCR, `integration` mã API) và `ref`. Mỗi mục phải nằm trong
  `designRefs` của ít nhất một TSK, trừ khi đã có TSK ở đợt khác (`covered: true`) hoặc bạn để lại kèm
  lý do trong `deferred`.
- `cmps`: mã thành phần CMP còn hiệu lực kèm FR được gán; `cmp` của TSK lấy trong danh sách này.
- `tasks`: TSK đã có của các đợt khác (mã, đợt, trạng thái, mô tả), để khai `dependsOn` khi cần.
- `sourceTree`: các thư mục mã nguồn đang có, để đặt tên tệp dự kiến cho đúng chỗ.
- `defects`: DEF đang mở của dự án (mã, trạng thái, mức độ, yêu cầu hoặc TC liên quan, dòng đầu của
  bước tái hiện). Kế hoạch của đợt nhận các DEF này. DEF ở `new`, `fixing` cần một TSK sửa, ghi mã DEF
  vào `defCodes` của TSK (TSK sửa lỗi có thể không có FR); DEF ở `awaiting_retest` đã sửa, chỉ chờ test
  lại; DEF ở `deferred` chỉ thêm TSK khi đợt này định sửa.

## 3. Dạng của `plan.json`

```json
{
  "approach": "Cách tiếp cận, 50 đến 10.000 ký tự",
  "buildOrder": ["database", "backend", "api", "frontend"],
  "milestones": ["M1. Dữ liệu và điểm cuối", "M2. Giao diện"],
  "risks": "Rủi ro và giả định",
  "deferred": [{ "ref": "ScreenshotView", "reason": "Lý do để lại, 10 đến 1.000 ký tự" }],
  "tasks": [
    {
      "ref": "t1",
      "description": "Mô tả việc",
      "layer": "backend",
      "milestone": "M1. Dữ liệu và điểm cuối",
      "cmp": "CMP-25",
      "frCodes": ["FR-S5-01"],
      "defCodes": [],
      "designRefs": ["WorkPlan", "getWorkPlan"],
      "dependsOn": [],
      "steps": [
        {
          "order": 1,
          "action": "Việc cụ thể của bước, ít nhất 10 ký tự",
          "files": ["packages/a/src/b.ts", "packages/a/src/b.test.ts"],
          "brCodes": ["BR-S5-08"],
          "verify": "Cách kiểm chứng: test nào đạt, kết quả nào thấy được"
        }
      ],
      "doneCriteria": "Điều kiện hoàn thành"
    }
  ]
}
```

- `ref` là tên tạm của TSK trong tệp (ví dụ `t1`, `t2`); `dependsOn` ghi `ref` của TSK trong tệp hoặc
  mã `TSK-<nnn>` đã có trong bảng tính sẵn. Không tự đặt mã TSK.
- `layer` là một trong `database`, `backend`, `api`, `frontend`, `integration`, `other`; `buildOrder`
  chứa mọi lớp có TSK, theo thứ tự xây.
- `milestone` của TSK là một phần tử của `milestones`.
- Chỉ dùng đúng các trường trên; trường lạ làm tệp bị từ chối.

## 4. Cách chia TSK

1. Đi theo lớp: dữ liệu, rồi điểm cuối, rồi giao diện. Mỗi TSK thuộc một lớp và một CMP.
2. Một TSK vừa một lần giao việc: tối đa 10 bước và 15 tệp khác nhau; lớn hơn thì tách.
3. Mỗi bước có `action` cụ thể, `files` dự kiến (ngoài `docs/` và `.sdlc/`), `verify` kiểm chứng được.
   Bước đầu thường là test; bước cuối là chạy lại bộ test liên quan.
4. Gắn `brCodes` cho bước hiện thực quy tắc nghiệp vụ.
5. Phụ thuộc không tạo vòng. TSK chỉ phụ thuộc TSK thật sự cần trước.
6. Mục thiết kế chưa rõ hoặc nằm ngoài đợt: ghi vào `deferred` kèm lý do, không bỏ im lặng.

## 5. Kiểm trước khi kết thúc

- Mọi FR của đợt có TSK; mọi mục thiết kế có TSK, đã có ở đợt khác, hoặc nằm trong `deferred`.
- Mọi DEF `new`, `fixing` trong `defects` có TSK mang mã DEF trong `defCodes`.
- Mọi mã trong `frCodes`, `defCodes`, `cmp`, `designRefs`, `brCodes` có trong tài liệu; không bịa mã.
- `plan.json` là JSON hợp lệ, đúng dạng mục 3.
