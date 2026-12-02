/** CHK-S5 và gói giai đoạn 5 của cổng 5 (TSK-130; mục 8 của DDD-05; BR-S5-01, 02, 06, 21, 26). */
import { existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

import {
  collectForGate,
  createRegistry,
  NOT_COLLECTED,
  runGate,
  buildGateSnapshot,
  type CheckResult,
} from '@sdlc-studio/core/gate';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { TOOLS_FILE, type ToolConfig, type ToolRun } from '@sdlc-studio/core/tools';
import { afterEach, describe, expect, it } from 'vitest';

import { APPROVED, cleanup, MODEL, PLAN, setup, step, task } from './__fixtures__/plan.js';
import {
  batchPlan,
  checkViolations,
  commitGaps,
  exemptCommit,
  FINDING_LIMIT,
  outOfPlanFiles,
  S5_CHECKS,
  s5Stats,
  strictCoverage,
  taskOfMessage,
  type MainCheck,
  type S5StateCollected,
} from './checks.js';
import type { Task } from './model.js';
import { brTestsOf, commitInfos, parseCommitLog, s5Pack, testChangesOf } from './pack.js';
import { formatTools } from './store.js';
import { parseNumstat } from './task-view.js';
import { defaultNodeTools } from './tools-config.js';

afterEach(cleanup);

/** Mẫu bỏ qua test ghép lúc chạy, để chính tệp này không bị CHK-S5-10 gắn cờ. */
const SKIP = ['.sk', 'ip('].join('');
const clock = new FakeClock('2026-12-01T08:00:00Z');
const author = { name: 'Huy', email: 'huy@example.invalid' };

describe('phần thuần của CHK-S5', () => {
  it('lấy mã TSK ở dòng đầu hoặc dòng Sdlc-Task', () => {
    expect(taskOfMessage('TSK-130: CHK\n\nRefs: FR-S5-06')).toBe('TSK-130');
    expect(taskOfMessage('Nhận việc\n\nSdlc-Action: x\nSdlc-Task: TSK-007')).toBe('TSK-007');
    expect(taskOfMessage('Sửa lỗi gõ')).toBeUndefined();
  });

  it('BR-S5-21: commit chỉ đổi docs/ và .sdlc/ được miễn; đổi cả mã nguồn thì không', () => {
    expect(exemptCommit(['docs/SRS/a.vi.md', '.sdlc/stages/S5/x.yaml'])).toBe(true);
    expect(exemptCommit(['docs/SRS/a.vi.md', 'src/a.ts'])).toBe(false);
    const infos = commitInfos([
      { sha: 'a'.repeat(40), message: 'Sửa SRS', files: ['docs/SRS/a.vi.md'] },
      { sha: 'b'.repeat(40), message: 'Sửa cả mã', files: ['docs/SRS/a.vi.md', 'src/a.ts'] },
    ]);
    expect(infos.map((c) => c.sha[0])).toEqual(['b']);
  });

  it('BR-S5-01: commit thiếu mã TSK hoặc FR, DEF tồn tại bị báo', () => {
    const tasks = new Set(['TSK-001']);
    const codes = new Set(['FR-A-01', 'DEF-001']);
    const c = (task?: string, refs?: string[]) => ({
      sha: 's',
      subject: 'x',
      ...(task ? { task } : {}),
      ...(refs ? { refs } : {}),
    });
    expect(commitGaps(c('TSK-001', ['FR-A-01']), tasks, codes)).toEqual([]);
    expect(commitGaps(c('TSK-001', ['DEF-001', 'BR-A-01']), tasks, codes)).toEqual([]);
    expect(commitGaps(c(undefined, ['FR-A-01']), tasks, codes)).toHaveLength(1);
    expect(commitGaps(c('TSK-009', ['FR-A-01']), tasks, codes)[0]).toContain('TSK-009');
    expect(commitGaps(c('TSK-001'), tasks, codes)[0]).toContain('Refs');
    expect(commitGaps(c('TSK-001', ['FR-Z-09', 'BR-A-01']), tasks, codes)).toHaveLength(1);
  });

  it('đọc đầu ra git log của commit', () => {
    const text = `\x1e${'a'.repeat(40)}\x1fTSK-001: a\n\nRefs: FR-A-01\x1f\n\nsrc/a.ts\nsrc/b.ts\n\x1e${'b'.repeat(40)}\x1fSửa\x1f\n\ndocs/x.md\n`;
    const commits = parseCommitLog(text);
    expect(commits).toHaveLength(2);
    expect(commits[0]).toMatchObject({
      message: 'TSK-001: a\n\nRefs: FR-A-01',
      files: ['src/a.ts', 'src/b.ts'],
    });
    expect(commitInfos(commits)).toEqual([
      { sha: 'a'.repeat(40), subject: 'TSK-001: a', task: 'TSK-001', refs: ['FR-A-01'] },
    ]);
  });

  it('BR-S5-06: dòng thêm bỏ qua test và tệp test bị xóa được ghi nhận', () => {
    const patch = [
      `\x1e${'c'.repeat(40)}`,
      '',
      'diff --git a/src/a.test.ts b/src/a.test.ts',
      '--- a/src/a.test.ts',
      '+++ b/src/a.test.ts',
      '@@ -1 +1 @@',
      `-it('a', () => {});`,
      `+it${SKIP}'a', () => {});`,
      'diff --git a/src/b.test.ts b/src/b.test.ts',
      'deleted file mode 100644',
      '--- a/src/b.test.ts',
      '+++ /dev/null',
      '@@ -1 +0,0 @@',
      `-it${SKIP}'b', () => {});`,
      'diff --git a/src/c.ts b/src/c.ts',
      '+++ b/src/c.ts',
      `+const s = '${SKIP}';`,
    ].join('\n');
    expect(testChangesOf(patch)).toEqual([
      {
        commit: 'c'.repeat(40),
        file: 'src/a.test.ts',
        change: 'disabled',
        text: `it${SKIP}'a', () => {});`,
      },
      { commit: 'c'.repeat(40), file: 'src/b.test.ts', change: 'deleted' },
    ]);
  });

  it('mã BR trong tệp test theo từ trọn', () => {
    const tests = new Map([
      ['src/a.test.ts', '// BR-A-01, BR-A-012\nit("XBR-A-02", () => {});'],
      ['src/b.test.ts', 'it("BR-A-01: b", () => {});'],
    ]);
    expect(brTestsOf(tests)).toEqual({
      'BR-A-01': ['src/a.test.ts', 'src/b.test.ts'],
      'BR-A-012': ['src/a.test.ts'],
    });
  });

  it('CHK-S5-14: tệp ngoài tệp dự kiến; TSK không khai báo tệp thì không xét', () => {
    const t = task({
      code: 'TSK-001',
      steps: [{ ...step(1), files: ['src\\a.ts', 'src/lib/'] }],
    });
    expect(outOfPlanFiles(t, ['src/a.ts', 'src/lib/x.ts', 'src/b.ts'])).toEqual(['src/b.ts']);
    expect(outOfPlanFiles({ ...t, steps: [{ ...step(1), files: [] }] }, ['src/b.ts'])).toEqual([]);
  });

  it('SCR-54: thay đổi theo tệp, đánh dấu tệp ngoài tệp dự kiến', () => {
    const t = task({ code: 'TSK-001' });
    expect(parseNumstat('3\t1\tsrc/a.ts\n-\t-\tlogo.png\n', t)).toEqual([
      { path: 'src/a.ts', added: 3, removed: 1, planned: true },
      { path: 'logo.png', planned: false },
    ]);
  });

  it('CHK-S5-13 tính phủ chặt: chỉ TSK Đã nhận của đợt', () => {
    const tasks: Task[] = [
      task({ code: 'TSK-001', designRefs: ['Item', 'getItem'], status: 'accepted' }),
      task({ code: 'TSK-002', designRefs: ['SCR-01'], status: 'awaiting_accept' }),
    ];
    const cov = strictCoverage(APPROVED, tasks, MODEL);
    expect(cov.rows.filter((r) => !r.covered).map((r) => r.ref)).toEqual(['SCR-01']);
    expect(batchPlan([PLAN], MODEL, 1)?.batch).toBe('P1');
    expect(batchPlan([PLAN], MODEL, 2)).toBeUndefined();
  });

  it('CHK-S5-03 đến 08: loại không đạt, chưa chạy, thiếu; giới hạn phát hiện; ẩn chi tiết bí mật', () => {
    const r = (
      checkType: MainCheck['checkType'],
      outcome: MainCheck['outcome'],
      n = 0,
    ): MainCheck => ({
      checkType,
      tool: 'x',
      outcome,
      findings: Array.from({ length: n }, (_, i) => ({
        level: 'error' as const,
        location: `a.ts:${i + 1}`,
        description: 'khóa AKIA',
      })),
    });
    expect(checkViolations([r('build', 'pass')], ['build'])).toEqual([]);
    expect(checkViolations([r('build', 'not_run')], ['build'])[0]?.message).toContain('chưa chạy');
    expect(checkViolations([], ['lint'])[0]?.message).toContain('chưa có kết quả');
    expect(checkViolations([r('lint', 'fail', FINDING_LIMIT + 3)], ['lint'])).toHaveLength(
      FINDING_LIMIT + 1,
    );
    const secret = checkViolations([r('secrets', 'fail', 1)], ['secrets'], true);
    expect(secret[0]?.message).not.toContain('AKIA');
    // Quét bí mật chưa cấu hình: báo lý do chưa chạy, không báo có bí mật.
    const notRun = checkViolations(
      [
        {
          ...r('secrets', 'not_run'),
          findings: [{ level: 'error', description: 'chưa có cấu hình' }],
        },
      ],
      ['secrets'],
      true,
    );
    expect(notRun[0]?.message).toContain('chưa có cấu hình');
    expect(notRun[0]?.message).not.toContain('phát hiện thông tin bí mật');
  });
});

// ---------------------------------------------------------------- trên repo tạm

const fakeRun =
  (failing: readonly string[] = []) =>
  (config: ToolConfig): Promise<ToolRun> =>
    Promise.resolve({
      tool: config.tool ?? config.command[0] ?? 'x',
      outcome: failing.includes(config.checkType) ? 'fail' : 'pass',
      findings: failing.includes(config.checkType)
        ? [{ level: 'error', location: 'src/x.ts:1', description: 'sai' }]
        : [],
      durationMs: 1,
      output: '',
    });

const ALL_TOOLS: ToolConfig[] = [
  ...defaultNodeTools(),
  ...(['api_contract', 'migration'] as const).map((checkType) => ({
    checkType,
    command: ['node', '-e', '0'],
    cwd: '.',
    timeoutSeconds: 60,
    resultMode: 'exit_code' as const,
  })),
];

async function gate5(failing: readonly string[] = [], tasks?: Task[]) {
  const accepted = task({
    code: 'TSK-001',
    status: 'accepted',
    designRefs: ['Item', 'getItem'],
    mergeCommit: 'a'.repeat(40),
  });
  const s = await setup(
    tasks ?? [
      accepted,
      task({
        code: 'TSK-002',
        frCodes: ['FR-A-02'],
        designRefs: ['SCR-01'],
        status: 'accepted',
        mergeCommit: 'a'.repeat(40),
      }),
    ],
    APPROVED,
  );
  await s.t.write({ [TOOLS_FILE]: formatTools(ALL_TOOLS) });
  const pack = s5Pack({ checks: { run: fakeRun(failing), install: false } });
  const registry = createRegistry(pack.checks);
  const run = async (): Promise<CheckResult[]> => {
    const collected = await collectForGate(s.t.repo, 5, registry, pack.collectors, author, {
      clock,
    });
    if (!collected.ok) throw new Error(JSON.stringify(collected.error));
    const snap = await buildGateSnapshot(s.t.repo, 'HEAD', 5);
    if (!snap.ok) throw new Error(snap.error.code);
    return runGate(
      snap.value,
      { gate: 5, currentPhase: 1, domain: {} as never, layers: pack.layers },
      registry,
    );
  };
  return { ...s, pack, registry, run };
}

const of = (rs: readonly CheckResult[], code: string) => rs.find((r) => r.check === code);

describe('cổng 5 trên repo tạm', () => {
  it('đăng ký 14 CHK-S5 cho cổng 5, tầng TSK', () => {
    const pack = s5Pack();
    expect(pack.checks.map((c) => c.code)).toEqual(
      Array.from({ length: 14 }, (_, i) => `CHK-S5-${String(i + 1).padStart(2, '0')}`),
    );
    expect(pack.checks.every((c) => c.gates !== 'all' && c.gates.includes(5))).toBe(true);
    expect(pack.layers).toEqual(['TSK']);
    expect(Object.keys(pack.collectors).sort()).toEqual(['s5-state', 'task-checks']);
    expect(S5_CHECKS.find((c) => c.code === 'CHK-S5-12')?.kind(5)).toBe('stat');
  });

  it('commit không có mã TSK bị CHK-S5-01 báo; commit chỉ đổi docs được miễn', async () => {
    const g = await gate5();
    await g.t.write({ 'docs/SRS/ghi-chu.md': 'ghi chú\n' }, 'Sửa ghi chú');
    await g.t.write({ 'src/a.ts': 'export const a = 1;\n' }, 'Thêm a');
    await g.t.write(
      { 'src/b.ts': 'export const b = 1;\n' },
      'TSK-001: thêm b\n\nRefs: FR-A-01, BR-A-01',
    );
    const rs = await g.run();
    const v = of(rs, 'CHK-S5-01')?.violations ?? [];
    expect(v).toHaveLength(1);
    expect(v[0]?.message).toContain('"Thêm a"');
    expect(v[0]?.message).toContain('thiếu mã TSK');
    expect(of(rs, 'CHK-S5-01')?.outcome).toBe('fail');
  });

  it('commit trước lần ký cổng 5 gần nhất không được xét', async () => {
    const g = await gate5();
    await g.t.write({ 'src/a.ts': 'export const a = 1;\n' }, 'Thêm a');
    const signed = await g.t.commit({
      files: [{ path: '.sdlc/gates/G5/signoffs/1.yaml', content: 'x: 1\n' }],
      message: 'Ký cổng 5',
      trailers: { 'Sdlc-Action': 'gate.sign', 'Sdlc-Gate': '5' },
    });
    if (!signed.ok) throw new Error(signed.error.code);
    const rs = await g.run();
    expect(of(rs, 'CHK-S5-01')?.violations).toEqual([]);
  });

  it('test có bỏ qua bị CHK-S5-10 gắn cờ, xóa test cũng vậy', async () => {
    const g = await gate5();
    const msg = 'TSK-001: test\n\nRefs: FR-A-01';
    await g.t.write({ 'src/a.test.ts': 'it("BR-A-01", () => {});\n', 'src/b.test.ts': 'x\n' }, msg);
    await g.t.write({ 'src/a.test.ts': `it${SKIP}"BR-A-01", () => {});\n` }, msg);
    const removed = await g.t.commit({ deletes: ['src/b.test.ts'], message: msg });
    if (!removed.ok) throw new Error(removed.error.code);
    const rs = await g.run();
    const r = of(rs, 'CHK-S5-10');
    expect(r?.kind).toBe('flag');
    expect(r?.violations.map((x) => x.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('src/a.test.ts: bỏ qua hoặc vô hiệu hóa test'),
        expect.stringContaining('xóa tệp test src/b.test.ts'),
      ]),
    );
    expect(r?.violations).toHaveLength(2);
  });

  it('CHK-S5-02, 09, 13 đạt khi FR, BR, mục thiết kế được phủ; 03 đến 08 theo task-checks', async () => {
    const g = await gate5(['lint']);
    await g.t.write(
      { 'src/a.test.ts': 'it("BR-A-01", () => {});\n' },
      'TSK-001: test\n\nRefs: FR-A-01',
    );
    // Chỉ xét thư mục tạm do lần chạy này tạo: khi bộ test này chạy bên trong bước thu thập của cổng 5
    // (CHK-S5-04 trên chính SDLC-Studio), thư mục `sdlc-s5-main-` của bước đó đang tồn tại (test
    // Windows Pha 3).
    const mainDirs = () => readdirSync(tmpdir()).filter((d) => d.startsWith('sdlc-s5-main-'));
    const before = new Set(mainDirs());
    const rs = await g.run();
    expect(of(rs, 'CHK-S5-02')?.violations).toEqual([]);
    expect(of(rs, 'CHK-S5-13')?.violations).toEqual([]);
    expect(of(rs, 'CHK-S5-03')?.outcome).toBe('pass');
    expect(of(rs, 'CHK-S5-04')?.violations[0]?.message).toContain('lint');
    expect(of(rs, 'CHK-S5-12')?.value).toContain('TSK: 2 (Đã nhận 2)');
    expect(of(rs, 'CHK-S5-12')?.value).toContain('Tỷ lệ phủ dòng: (chưa có báo cáo độ phủ)');
    // Cây làm việc tạm của bước thu thập đã gỡ.
    expect(mainDirs().filter((d) => !before.has(d))).toEqual([]);
  });

  it('FR chưa có TSK Đã nhận bị CHK-S5-02 và CHK-S5-13 báo', async () => {
    // BR-S5-02 (FR của đợt chưa có TSK Đã nhận), BR-S5-09 (mục thiết kế chưa có TSK hiện thực).
    const g = await gate5(
      [],
      [
        task({
          code: 'TSK-001',
          status: 'accepted',
          designRefs: ['Item', 'getItem'],
          mergeCommit: 'a'.repeat(40),
        }),
        task({
          code: 'TSK-002',
          frCodes: ['FR-A-02'],
          designRefs: ['SCR-01'],
          status: 'in_progress',
        }),
      ],
    );
    const rs = await g.run();
    expect(of(rs, 'CHK-S5-02')?.violations.map((v) => v.code)).toEqual(['FR-A-02']);
    expect(of(rs, 'CHK-S5-13')?.violations.map((v) => v.code)).toEqual(['SCR-01']);
  });

  it('thiếu kết quả thu thập thì CHK không đạt', async () => {
    const g = await gate5();
    const snap = await buildGateSnapshot(g.t.repo, 'HEAD', 5);
    if (!snap.ok) throw new Error(snap.error.code);
    const rs = runGate(snap.value, { gate: 5, currentPhase: 1, domain: {} as never }, g.registry);
    expect(of(rs, 'CHK-S5-03')?.violations[0]?.message).toContain(NOT_COLLECTED);
    expect(existsSync(g.t.repo.root)).toBe(true);
  });
});

describe('CHK-S5-12 tỷ lệ phủ dòng (TSK-151)', () => {
  it('kiểm thử đơn vị có báo cáo json-summary 83,5 % thì thống kê ghi 83,5 %', () => {
    const state = { tasks: [], commitCount: 3, testFiles: 4 } as unknown as S5StateCollected;
    const value = s5Stats(
      state,
      [
        {
          checkType: 'unit_test',
          tool: 'vitest',
          outcome: 'pass',
          findings: [],
          coveragePercent: 83.5,
        },
      ],
      undefined,
    );
    expect(value).toContain('Tỷ lệ phủ dòng: 83,5 %');
  });
});
