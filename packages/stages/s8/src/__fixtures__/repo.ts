/** Repo tạm và tài liệu mẫu cho test của gói giai đoạn 8 (TSK-169 đến 174). */
import { FakeClock } from '@sdlc-studio/core/kernel';
import {
  defaultGates,
  ENVIRONMENTS_FILE,
  type Actor,
  type GateConfig,
  type OpenedProject,
} from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';

export const ENVS = `environments:
  - name: SIT
    kind: sit
    address: http://sit.example.vn:4700
    isProduction: false
    usesSampleData: true
  - name: UAT
    kind: rehearsal
    address: http://uat.example.vn:4700
    isProduction: false
    usesSampleData: false
  - name: Production
    kind: production
    address: https://studio.example.vn
    isProduction: true
    usesSampleData: false
`;

export const author: Actor = {
  userId: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles: ['author'],
  signRoles: [],
};
export const ops: Actor = {
  userId: 'vh',
  displayName: 'Vận',
  email: 'vh@example.invalid',
  roles: ['signer'],
  signRoles: ['Vận hành'],
};
export const business: Actor = {
  userId: 'nv',
  displayName: 'Nghiệp',
  email: 'nv@example.invalid',
  roles: ['signer'],
  signRoles: ['Đơn vị nghiệp vụ'],
};
export const viewer: Actor = { ...author, userId: 'xem', roles: ['viewer'] };

const front = (id: string, type: string, stage: number) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${id}
language: vi
version: "0.1"
---
`;

/** Tài liệu vận hành mẫu: 8 mục, OPS-01 loại thao tác (đủ bước, bước quay lui), OPS-02 tham khảo. */
export const OPS_DOC = `${front('OPS-VH', 'OPS', 8)}# Tài liệu vận hành

## 1. Tổng quan và sơ đồ triển khai

Máy chủ chạy trên máy cài đặt, cổng 4700.

## 2. Khởi động và dừng

<!-- sdlc:item code=OPS-01 -->
### Khởi động máy chủ

| Thuộc tính | Giá trị |
|---|---|
| Loại | Thao tác |
| Điều kiện áp dụng | Sau khi cài đặt |
| CMP liên quan | CMP-02 |
| Cảnh báo liên quan | Máy chủ dừng |

<!-- sdlc:steps -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Chạy \`sdlc serve\` | Máy chủ nghe cổng 4700 |
| 2 | Mở trang, bấm "Đăng nhập" | Thấy trang chính |

<!-- sdlc:rollback -->
| STT | Thao tác hoặc lệnh | Kết quả mong đợi |
|---|---|---|
| 1 | Chạy \`sdlc stop\` | Máy chủ dừng |

## 3. Cấu hình

<!-- sdlc:item code=OPS-02 -->
### Tham số cấu hình

| Thuộc tính | Giá trị |
|---|---|
| Loại | Tham khảo |
| CMP liên quan | CMP-01 |

Tệp cấu hình ở thư mục cài đặt.

## 4. Sao lưu và phục hồi

Sao lưu hằng ngày.

## 5. Triển khai và rollback

Theo kế hoạch rollback.

## 6. Công việc định kỳ

Xem nhật ký hằng tuần.

## 7. Giám sát và cảnh báo

Theo dõi cảnh báo "Máy chủ dừng".

## 8. Liên hệ và phân cấp xử lý

Đầu mối: nhóm vận hành.
`;

/** OPS_DOC với OPS-01 thiếu bảng bước quay lui. */
export const OPS_NO_ROLLBACK = OPS_DOC.replace(
  /<!-- sdlc:rollback -->\n\| STT[^\n]*\n\|---[^\n]*\n\| 1 \| Chạy `sdlc stop` \| Máy chủ dừng \|\n/,
  '',
);

/** SRS mẫu: 3 SCR của pha 1 (một SCR nội bộ của pha 2), 2 ERR hiển thị cho người dùng cuối. */
export const SRS_DOC = `${front('SRS-08', 'SRS', 2)}# SRS

## Danh sách màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | FR | Pha |
|---|---|---|---|
| SCR-01 | Đăng nhập | FR-01 | 1 |
| SCR-02 | Trang chính | FR-01, FR-02 | 1 |
| SCR-03 | Cài đặt | FR-03 | 1 |
| SCR-09 | Nội bộ | FR-09 | 2 |

## Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Tên |
|---|---|
| FR-01 | Đăng nhập |
| FR-02 | Xem trang chính |
| FR-03 | Cài đặt |

## Use case

<!-- sdlc:table declares=UC -->
| Mã | Tên |
|---|---|
| UC-01 | Đăng nhập |

## Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo cho người dùng |
|---|---|---|
| ERR-A-01 | Sai mật khẩu | Mật khẩu không đúng |
| ERR-A-02 | Hết phiên | Phiên đã hết hạn |
`;

/** Hướng dẫn mẫu: UG-01 có 2 bước dẫn tới SCR-01, SCR-02 (chưa phủ SCR-03); một dòng UGERR. */
export const UG_DOC = `${front('UG-HD', 'UG', 8)}# Hướng dẫn sử dụng

## 2. Các việc thường làm

<!-- sdlc:item code=UG-01 -->
### Đăng nhập

| Thuộc tính | Giá trị |
|---|---|
| UC | UC-01 |
| Vai trò áp dụng | Người soạn |
| Mục đích | Vào hệ thống |
| SCR và FR liên quan | SCR-01, FR-01 |

| STT | Thao tác | SCR | Ảnh |
|---|---|---|---|
| 1 | Nhập tên, bấm "Đăng nhập" | SCR-01 | images/REL-0.1.0/vi/UG-01-1.png |
| 2 | Xem trang chính | SCR-02 | images/REL-0.1.0/vi/UG-01-2.png |

## 3. Xử lý lỗi

<!-- sdlc:table declares=UGERR -->
| Mã ERR | Thông báo | Nguyên nhân | Cách xử lý |
|---|---|---|---|
| ERR-A-01 | Mật khẩu không đúng | Gõ sai | Gõ lại |
`;

export const UG_PATH = 'docs/UG/huong-dan-nguoi-soan.vi.md';
export const OPS_PATH = 'docs/OPS/van-hanh.vi.md';
export const SRS_PATH = 'docs/SRS/SRS-08.vi.md';

export const release = (code: string, build: string, fr: string[], def: string[] = []) =>
  `code: ${code}\nbuild: ${build}\nfrCodes:\n${fr.map((f) => `  - ${f}`).join('\n')}\n${
    def.length > 0 ? `defCodes:\n${def.map((d) => `  - ${d}`).join('\n')}\n` : ''
  }status: planned\n`;

/** Cổng mặc định (cổng 8: Vận hành, Đơn vị nghiệp vụ). */
export const GATES: readonly GateConfig[] = defaultGates();

export interface S8Fixture {
  readonly t: TempRepo;
  readonly ctx: never;
  readonly clock: FakeClock;
  readonly opened: OpenedProject;
}

export async function s8Fixture(
  repos: TempRepo[],
  files: Record<string, string> = {},
  options: { readonly gates?: readonly GateConfig[]; readonly now?: string } = {},
): Promise<S8Fixture> {
  const t = await createTempRepo();
  repos.push(t);
  await t.write({ [ENVIRONMENTS_FILE]: ENVS, ...files });
  const clock = new FakeClock(options.now ?? '2026-12-02T10:00:00Z');
  const ctx = { clock, commitOptions: {} } as never;
  const opened = {
    ref: { code: 'SDLC-STUDIO' },
    repo: t.repo,
    project: {
      value: {
        code: 'SDLC-STUDIO',
        name: 'SDLC Studio',
        gates: options.gates ?? GATES,
        sourceLanguage: 'vi',
        currentPhase: 1,
      },
    },
  } as unknown as OpenedProject;
  return { t, ctx, clock, opened };
}

/** TSD mẫu: bảng CMP và bảng gán FR cho CMP. */
export const TSD_DOC = `${front('TSD-THU', 'TSD', 3)}# TSD

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm |
|---|---|---|
| CMP-01 | Kho | Lưu tài liệu |
| CMP-02 | Máy chủ | Điểm cuối HTTP |

## Gán FR

| FR | CMP |
|---|---|
| FR-02 | CMP-02 |
`;
