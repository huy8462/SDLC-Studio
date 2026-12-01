/** Dữ liệu mẫu dùng chung cho test của kế hoạch triển khai (TSK-121, TSK-122). */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { FakeClock, stringifyYaml } from '@sdlc-studio/core/kernel';
import type { Actor, OpenedProject } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import type { Index } from '@sdlc-studio/core/trace';

import { designModel } from '../coverage.js';
import type { Task, WorkPlan } from '../model.js';
import { formatPlan, formatTask, planPath, taskPath } from '../store.js';

// ---------------------------------------------------------------- mô hình nhỏ

export const entry = (code: string, type: string, phase?: number) => ({
  code,
  type,
  docId: 'SRS-01',
  language: 'vi' as const,
  sectionId: '1',
  line: 1,
  status: 'active' as const,
  ...(phase === undefined ? {} : { phase }),
});
export const INDEX: Index = {
  commit: 'c',
  sourceLanguage: 'vi',
  codes: [entry('FR-A-01', 'FR', 1), entry('FR-A-02', 'FR', 1), entry('SCR-01', 'SCR', 1)],
  refs: [],
  links: [],
};
export const MODEL = designModel(
  INDEX,
  { entities: [{ name: 'Item', fields: [] }] },
  { endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }] },
);
export const CMPS = new Set(['CMP-01']);

export const APPROACH = 'Làm từ dữ liệu ra giao diện: thực thể, điểm cuối rồi màn hình, mỗi bước có test.';
export const PLAN: WorkPlan = {
  batch: 'P1',
  frCodes: ['FR-A-01', 'FR-A-02'],
  version: 1,
  status: 'draft',
  approach: APPROACH,
  buildOrder: ['backend', 'frontend'],
  milestones: ['M1. Dữ liệu', 'M2. Giao diện'],
  baselineCommit: 'abc1234',
};
export const step = (order: number) => ({
  order,
  action: 'Viết mã nguồn của bước',
  files: ['src/a.ts'],
  verify: 'Test đạt',
});
export const task = (over: Partial<Task> & Pick<Task, 'code'>): Task => ({
  batch: 'P1',
  description: 'Việc',
  layer: 'backend',
  milestone: 'M1. Dữ liệu',
  cmp: 'CMP-01',
  frCodes: ['FR-A-01'],
  steps: [step(1)],
  doneCriteria: 'Test đạt',
  needsReview: false,
  status: 'new',
  returnCount: 0,
  ...over,
});
export const TASKS: Task[] = [
  task({ code: 'TSK-001', designRefs: ['Item', 'getItem'] }),
  task({
    code: 'TSK-002',
    layer: 'frontend',
    milestone: 'M2. Giao diện',
    frCodes: ['FR-A-02'],
    designRefs: ['SCR-01'],
    dependsOn: ['TSK-001'],
  }),
];

export const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);
export const params = (r: { ok: boolean; error?: { params: Record<string, unknown> } }) =>
  r.ok ? {} : r.error?.params;

// ---------------------------------------------------------------- đọc và ghi trên repo tạm

export const head = (id: string, type: string, stage: number) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${id}
language: vi
version: "0.1"
---
# ${id}

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 01/12/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
`;
export const SRS = `${head('SRS-MAU', 'SRS', 2)}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-A-01 | Hệ thống lưu mục | Bắt buộc | 1 |
| FR-A-02 | Hệ thống hiện danh sách mục | Bắt buộc | 1 |

## 2. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | FR | Pha |
|---|---|---|---|
| SCR-01 | Danh sách mục | FR-A-02 | 1 |
`;
export const TSD = `${head('TSD-MAU', 'TSD', 3)}
## 1. Thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | FR |
|---|---|---|
| CMP-01 | Lõi | FR-A-01, FR-A-02 |
`;

const dirs: string[] = [];
const repos: TempRepo[] = [];
/** Gọi trong `afterEach`: xóa repo tạm và thư mục bộ đệm. */
export function cleanup(): void {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}

export const actor = (roles: Actor['roles'], signRoles: string[] = []): Actor => ({
  userId: 'u',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles,
  signRoles,
});

export async function setup(
  tasks: Task[] = TASKS,
  plan: WorkPlan = PLAN,
  signRoles: string[] = ['Trưởng nhóm kỹ thuật'],
) {
  const t = await createTempRepo();
  repos.push(t);
  await t.write({
    'docs/SRS/srs-mau.vi.md': SRS,
    'docs/TSD/tsd-mau.vi.md': TSD,
    'docs/DDD/_data/entities.yaml': stringifyYaml({ entities: [{ name: 'Item', fields: [] }] }),
    'docs/DDD/_data/endpoints.yaml': stringifyYaml({
      endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }],
    }),
    [planPath('P1')]: formatPlan(plan),
    ...Object.fromEntries(tasks.map((x) => [taskPath(x.code), formatTask(x)])),
  });
  const cacheDir = mkdtempSync(join(tmpdir(), 'sdlc-s5-'));
  dirs.push(cacheDir);
  const ctx = { paths: { cacheDir }, commitOptions: {} } as never;
  const opened = {
    ref: { code: 'MAU' },
    repo: t.repo,
    project: {
      value: { gates: [{ gate: 5, required: true, signRoles }] },
    },
  } as unknown as OpenedProject;
  return { t, ctx, opened };
}

export const read = (t: TempRepo, p: string) => readFileSync(join(t.repo.root, p), 'utf8');
export const clock = new FakeClock(new Date('2026-12-02T03:04:05Z'));


/** Kế hoạch P1 đã duyệt một lần. */
export const APPROVED: WorkPlan = {
  ...PLAN,
  status: 'approved',
  approvedBy: 'Lan',
  approvedAt: '2026-12-01T00:00:00Z',
};
