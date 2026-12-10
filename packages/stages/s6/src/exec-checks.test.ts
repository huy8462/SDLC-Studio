/**
 * CHK-S6 của phần SIT và UAT với hàm thu thập `s6-exec` (TSK-137; mục 8 của DDD-06; tiêu chí chấp nhận
 * 4 và 8 của SRS-06).
 */
import {
  buildGateSnapshot,
  collectForGate,
  createRegistry,
  runGate,
  type CheckResult,
} from '@sdlc-studio/core/gate';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { defaultGates, defaultParams, type Project } from '@sdlc-studio/core/project';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { acceptancePath, acceptanceText } from './acceptance.js';
import { missingSections } from './exec-checks.js';
import type { Defect, TestRun, UatResult } from './exec-model.js';
import {
  defectPath,
  formatDefect,
  formatTestRun,
  formatUatResult,
  runPath,
  uatPath,
} from './exec-store.js';
import { s6Pack } from './pack.js';
import { readUatScripts } from './uat.js';

const B = 'build-1';
const clock = new FakeClock('2026-12-02T08:00:00Z');
const pack = s6Pack();
const registry = createRegistry(pack.checks);

const front = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}
`;

const SRS = `${front('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống tạo mục | Bắt buộc | 3 |
| FR-AB-02 | Hệ thống xem mục | Nên có | 3 |
`;

const TESTS = `${front('TEST-MAU', 'TEST', 6, 'Test case mẫu')}
## 1. Test case

<!-- sdlc:table declares=TC -->
| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |
|---|---|---|---|---|---|---|---|---|
| TC-AB-001 | FR-AB-01 | Không | Tên A | Tạo | Mã 201 | API | Tự động | Bắt buộc |
| TC-AB-002 | FR-AB-01 | Không | Tên B | Tạo | Mã 201 | API | Tự động | Nên có |
`;

const UAT_DOC = `${front('TEST-UAT', 'TEST', 6, 'Kịch bản UAT')}
## 1. UC-16.1 Tạo mục

| STT | Mô tả | Kết quả mong đợi | FR |
|---|---|---|---|
| 1 | Người dùng tạo mục A | Mục A có trong danh sách | FR-AB-01 |
`;

const USERS = `users:
  - id: huy
    displayName: Huy
    uiLanguage: vi
  - id: lan
    displayName: Lan
    uiLanguage: vi
roles:
  - userId: huy
    permissions: [admin, author]
  - userId: lan
    permissions: [signer]
    signRoles: [Trưởng nhóm kiểm thử]
`;

const PROJECT: Project = {
  schemaVersion: 1,
  code: 'DEMO',
  name: 'Dự án thử',
  riskLevel: 'medium',
  domainPack: 'default',
  domainPackVersion: '0.1',
  sourceLanguage: 'vi',
  mainBranch: 'main',
  currentPhase: 3,
  createdAt: '2026-12-01T00:00:00Z',
  gates: defaultGates(),
  agentModels: [],
  params: defaultParams(),
};

const runOf = (seq: number, build: string, outcomes: Record<string, 'pass' | 'fail'>): TestRun => ({
  seq,
  build,
  environment: 'SIT cục bộ',
  runBy: 'huy',
  startedAt: `2026-12-02T0${seq}:00:00Z`,
  endedAt: `2026-12-02T0${seq}:05:00Z`,
  results: Object.entries(outcomes).map(([tc, outcome]) => ({
    tc,
    build,
    outcome,
    steps: [{ step: 1, outcome, ...(outcome === 'fail' ? { message: 'Mã phản hồi 500' } : {}) }],
    manual: false,
  })),
});

const defect = (code: string, more: Partial<Defect>): Defect => ({
  code,
  tc: 'TC-AB-001',
  requirement: 'FR-AB-01',
  outOfScope: false,
  build: B,
  severity: 'low',
  reproSteps: 'Gọi POST /api/items',
  status: 'new',
  source: 'sit',
  history: [{ at: '2026-12-02T02:00:00Z', by: 'huy', from: '', to: 'new' }],
  ...more,
});

const UAT_OK: UatResult = {
  uc: 'UC-16.1',
  build: B,
  steps: [{ step: 1, outcome: 'pass' }],
  recordedBy: 'minh',
  recordedAt: '2026-12-02T03:00:00Z',
};

/** Biên bản của bản build `build`, mục 5 đã được người ký điền. */
function acceptance(build: string, runs: readonly TestRun[], defects: readonly Defect[]): string {
  return acceptanceText({
    lang: 'vi',
    build,
    phase: 3,
    date: '02/12/2026',
    runs,
    defects,
    uat: [UAT_OK],
    scripts: readUatScripts(UAT_DOC),
    tcs: [],
  }).replace(
    '<!-- Người ký cổng 6 điền kết luận nghiệm thu ở đây. -->',
    'Đồng ý nghiệm thu bản build.',
  );
}

let t: TempRepo;
beforeEach(async () => {
  t = await createTempRepo();
});
afterEach(() => t.dispose());

async function gate(files: Record<string, string>): Promise<Map<string, CheckResult>> {
  await t.write(files);
  const c = await collectForGate(t.repo, 6, registry, pack.collectors, TEST_AUTHOR, { clock });
  if (!c.ok) throw new Error(JSON.stringify(c.error));
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 6);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  const rs = runGate(
    snap.value,
    { gate: 6, currentPhase: 3, project: PROJECT, domain: {}, layers: pack.layers },
    registry,
  );
  return new Map(rs.map((r) => [r.check, r]));
}

const blockMessages = (rs: Map<string, CheckResult>) =>
  [...rs.values()]
    .filter((r) => r.kind === 'block')
    .flatMap((r) => r.violations.map((x) => `${r.check} ${x.message}`));

describe('CHK-S6 phần SIT và UAT (TSK-137)', () => {
  it('tiêu chí chấp nhận 4: FR không có TC, DEF có mã yêu cầu không tồn tại, DEF mức Cao chưa đóng', async () => {
    const runs = [runOf(1, B, { 'TC-AB-001': 'pass', 'TC-AB-002': 'pass' })];
    const defects = [
      defect('DEF-001', { requirement: 'FR-AB-99' }),
      defect('DEF-002', { severity: 'high', status: 'fixing' }),
      defect('DEF-003', {
        status: 'deferred',
        decisionReason: 'Chuyển sang đợt sau theo kế hoạch',
        decidedBy: 'lan',
      }),
    ];
    const rs = await gate({
      'docs/SRS/SRS-MAU.vi.md': SRS,
      'docs/TEST/test-case-mau.vi.md': TESTS,
      'docs/TEST/kich-ban-uat.vi.md': UAT_DOC,
      [acceptancePath('vi')]: acceptance(B, runs, defects),
      '.sdlc/project/users.yaml': USERS,
      [runPath(1)]: formatTestRun(runs[0] as TestRun),
      ...Object.fromEntries(defects.map((d) => [defectPath(d.code), formatDefect(d)])),
      [uatPath('UC-16.1', B)]: formatUatResult(UAT_OK),
    });
    expect(blockMessages(rs)).toEqual([
      'CHK-S6-01 FR-AB-02 chưa có TC nào liên kết lên (BR-S6-01)',
      'CHK-S6-04 DEF-001: mã yêu cầu FR-AB-99 không có',
      'CHK-S6-05 DEF-002: mức high, trạng thái fixing',
    ]);
    expect(rs.get('CHK-S6-11')?.value).toContain(
      'tỷ lệ đạt trên bản build build-1: 100,0 %; DEF 3, theo mức: high 1, low 2; ' +
        'theo trạng thái: new 1, fixing 1, deferred 1; số lỗi lọt: 0',
    );
  });

  it('tiêu chí chấp nhận 8: đổi bản build thì CHK-S6-03, 07 không đạt tới khi chạy lại; CHK-S6-06, 09', async () => {
    const runs = [
      runOf(1, B, { 'TC-AB-001': 'pass', 'TC-AB-002': 'pass' }),
      runOf(2, B, { 'TC-AB-002': 'fail' }),
    ];
    const deferred = defect('DEF-001', {
      status: 'deferred',
      decisionReason: 'Chuyển sang đợt sau theo kế hoạch',
      decidedBy: 'huy',
    });
    const base = {
      'docs/SRS/SRS-MAU.vi.md': SRS,
      'docs/TEST/test-case-mau.vi.md': TESTS,
      'docs/TEST/kich-ban-uat.vi.md': UAT_DOC,
      '.sdlc/project/users.yaml': USERS,
      [runPath(1)]: formatTestRun(runs[0] as TestRun),
      [runPath(2)]: formatTestRun(runs[1] as TestRun),
      [defectPath('DEF-001')]: formatDefect(deferred),
      [uatPath('UC-16.1', B)]: formatUatResult(UAT_OK),
    };
    const first = await gate({ ...base, [acceptancePath('vi')]: acceptance(B, runs, []) });
    expect(first.get('CHK-S6-03')?.violations).toEqual([]);
    expect(first.get('CHK-S6-07')?.violations).toEqual([]);
    expect(first.get('CHK-S6-06')?.violations.map((v) => v.message)).toEqual([
      'DEF-001: huy không giữ vai trò ký của cổng 6',
    ]);
    expect(first.get('CHK-S6-09')?.violations.map((v) => v.message)).toEqual([
      'TC-AB-002: không ổn định trên bản build build-1 (pass, fail)',
    ]);

    const moved = await gate({ [acceptancePath('vi')]: acceptance('build-2', runs, []) });
    expect(moved.get('CHK-S6-03')?.violations.map((v) => v.message)).toEqual([
      'TC-AB-001: chưa chạy trên bản build build-2',
    ]);
    expect(moved.get('CHK-S6-07')?.violations.map((v) => v.message)).toEqual([
      'UC-16.1: chưa có kết quả UAT cho mọi bước trên bản build build-2',
    ]);

    const rerun = runOf(3, 'build-2', { 'TC-AB-001': 'fail' });
    const again = await gate({ [runPath(3)]: formatTestRun(rerun) });
    expect(again.get('CHK-S6-03')?.violations).toEqual([]);
  });

  it('chưa có đợt SIT, chưa có biên bản: cổng 6 chỉ xét phần thiết kế (TSK-148, L17)', async () => {
    const rs = await gate({ 'docs/TEST/test-case-mau.vi.md': TESTS });
    for (const c of ['CHK-S6-03', 'CHK-S6-04', 'CHK-S6-05', 'CHK-S6-06', 'CHK-S6-07', 'CHK-S6-09'])
      expect(rs.get(c)?.violations, c).toEqual([]);
    expect(rs.get('CHK-S6-11')?.value).toContain('chưa có đợt chạy SIT');
  });

  it('đã có đợt SIT, chưa có biên bản: CHK-S6-03, 07 báo thiếu bản build; mục trống của biên bản', async () => {
    const rs = await gate({
      'docs/TEST/test-case-mau.vi.md': TESTS,
      [runPath(1)]: formatTestRun(runOf(1, B, { 'TC-AB-001': 'pass' })),
    });
    const msg = 'chưa có biên bản nghiệm thu ghi bản build nộp vào cổng (trường build)';
    expect(rs.get('CHK-S6-03')?.violations.map((v) => v.message)).toEqual([msg]);
    expect(rs.get('CHK-S6-07')?.violations.map((v) => v.message)).toEqual([msg]);
    expect(missingSections('## 1. A\n\nx\n\n## 2. B\n\n<!-- trống -->\n\n## 5. E\n\ny\n')).toEqual([
      2, 3, 4,
    ]);
  });
});
