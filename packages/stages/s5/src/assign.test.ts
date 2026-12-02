/** Giao TSK cho tác tử code và quy ước commit (TSK-127; mục 5.3 của DDD-05; FR-S5-04 đến FR-S5-07, FR-S5-16). */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';

import { RunManager, unsafeTools, type AgentDeps } from '@sdlc-studio/core/agent';
import { fakeSpawn, type ClaudeCommand, type FakeScript } from '@sdlc-studio/core/claude';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore, updateInstallConfig } from '@sdlc-studio/core/install';
import { FakeClock, ok } from '@sdlc-studio/core/kernel';
import type { OpenedProject } from '@sdlc-studio/core/project';
import { afterEach, describe, expect, it } from 'vitest';

import {
  APPROVED,
  actor,
  cleanup,
  code,
  params,
  setup,
  step,
  task,
  TASKS,
} from './__fixtures__/plan.js';
import { PLAN_DEFINITION, S5_AGENTS } from './agents.js';
import {
  ASSIGN_INPUT_FILE,
  assignInput,
  assignProblem,
  assignTask,
  branchUnits,
  CODE_DEFINITION,
  codeDefinition,
} from './assign.js';
import { TASK_REVIEW_DEFINITION } from './review.js';
import {
  branchFailures,
  commitProblem,
  missingDefTests,
  refsOf,
  type BranchCommit,
} from './commit-rules.js';
import { saveTasks } from './plan.js';
import { draftOnlyTask, openPlanRevision } from './revision.js';
import { contextPath } from './context.js';
import type { Task } from './model.js';
import { without } from './plan-edit.js';
import {
  formatPlan,
  formatTask,
  formatTools,
  planPath,
  s5DataFrom,
  taskPath,
  type S5Data,
} from './store.js';
import { TOOLS_FILE } from '@sdlc-studio/core/tools';

import { defaultNodeTools } from './tools-config.js';

/** Đủ 8 loại Chặn: bộ mặc định của dự án Node thêm hai loại riêng của dự án. */
const ALL_TOOLS = [
  ...defaultNodeTools(),
  ...(['api_contract', 'migration'] as const).map((checkType) => ({
    checkType,
    command: ['node', '-e', '0'],
    cwd: '.',
    timeoutSeconds: 60,
    resultMode: 'exit_code' as const,
  })),
];

const roots: string[] = [];
afterEach(() => {
  cleanup();
  for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
});

const READY = TASKS.map((t) => ({ ...t, status: 'ready' as const }));

function data(over: { tasks?: Task[]; plan?: typeof APPROVED; tools?: boolean } = {}): S5Data {
  const texts = new Map<string, string>([
    [planPath('P1'), formatPlan(over.plan ?? APPROVED)],
    ...(over.tasks ?? READY).map((t): [string, string] => [taskPath(t.code), formatTask(t)]),
  ]);
  if (over.tools !== false) texts.set(TOOLS_FILE, formatTools(ALL_TOOLS));
  const r = s5DataFrom(texts);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
}

describe('điều kiện giao TSK (mục 5.3)', () => {
  it('Ví dụ SRS-05: giao khi phụ thuộc chưa nhận thì ERR-S5-02 kèm mã TSK', () => {
    // BR-S5-22: TSK có phụ thuộc chưa Đã nhận thì không giao được.
    const r = assignProblem(data(), 'TSK-002');
    expect(code(r)).toBe('ERR-S5-02');
    expect(params(r)).toMatchObject({ tasks: 'TSK-001' });
    const accepted = READY.map((t) =>
      t.code === 'TSK-001' ? { ...t, status: 'accepted' as const, mergeCommit: 'a'.repeat(40) } : t,
    );
    expect(code(assignProblem(data({ tasks: accepted }), 'TSK-002'))).toBe('ok');
  });

  it('theo thứ tự: kế hoạch chưa duyệt ERR-S5-01; thiếu bước, dấu cần rà lại ERR-S5-09; thiếu công cụ ERR-S5-05', () => {
    // BR-S5-08: TSK chưa có bước, hoặc kế hoạch chưa duyệt, thì không giao được.
    const draft = without(APPROVED, ['approvedAt', 'approvedBy']);
    expect(code(assignProblem(data({ plan: { ...draft, status: 'draft' } }), 'TSK-001'))).toBe(
      'ERR-S5-01',
    );
    const t1 = READY[0] as Task;
    const noSteps: Task = { ...t1, steps: [] };
    expect(code(assignProblem(data({ tasks: [noSteps] }), 'TSK-001'))).toBe('ERR-S5-09');
    const marked: Task = { ...t1, needsReview: true, reviewCauses: ['CR-001: FR-A-01'] };
    const r = assignProblem(data({ tasks: [marked] }), 'TSK-001');
    expect([code(r), String(params(r)?.['reason'])]).toEqual([
      'ERR-S5-09',
      'TSK mang dấu cần rà lại: CR-001: FR-A-01',
    ]);
    expect(code(assignProblem(data({ tools: false }), 'TSK-001'))).toBe('ERR-S5-05');
    expect(code(assignProblem(data({ tasks: [{ ...t1, status: 'new' }] }), 'TSK-001'))).toBe(
      'ERR-DOC-01',
    );
    expect(code(assignProblem(data(), 'TSK-001'))).toBe('ok');
    expect(
      code(assignProblem(data({ tasks: [{ ...t1, status: 'in_progress' }] }), 'TSK-001')),
    ).toBe('ok');
  });
});

describe('DEF-P4-047: quy ước commit và test ghi mã DEF là kiểm tra Chặn của việc nhận', () => {
  it('commit sai quy ước, thiếu test ghi mã DEF nêu trong ERR-S5-06; ghi ngoài phạm vi tách riêng', () => {
    const commit = { sha: 'a'.repeat(40), message: 'x', files: ['src/a.ts'] };
    const convention = {
      sha: commit.sha,
      code: 'SYS-02' as const,
      reasons: ['thiếu Refs'],
      files: [],
    };
    const scope = { ...convention, code: 'ERR-PRJ-05' as const };
    expect(branchFailures({ commits: [commit], problems: [], missingDefTests: [] })).toEqual([]);
    expect(
      branchFailures({ commits: [commit], problems: [convention], missingDefTests: ['DEF-001'] }),
    ).toEqual(['quy ước commit', 'test ghi mã DEF']);
    expect(branchFailures({ commits: [commit], problems: [scope], missingDefTests: [] })).toEqual([
      'phạm vi ghi',
    ]);
  });
});

describe('DEF-P4-010: TSK chỉ có trong bản sửa đổi chưa duyệt', () => {
  it('giao việc trả ERR-S5-09 kèm nguyên nhân, không phải SYS-03', () => {
    const base = data();
    const draft = {
      batch: 'P1',
      number: 1,
      tasks: [{ ...(READY[0] as Task), code: 'TSK-914' }],
      removed: [],
    };
    const withDraft: S5Data = { ...base, revisions: new Map([['P1', draft]]) };
    expect(draftOnlyTask(withDraft, 'TSK-914')).toMatchObject({ draft: { number: 1 } });
    expect(draftOnlyTask(withDraft, 'TSK-001')).toBeUndefined();
    const r = assignProblem(withDraft, 'TSK-914');
    expect(!r.ok && [r.error.code, r.error.params['reason']]).toEqual([
      'ERR-S5-09',
      'TSK nằm trong bản sửa đổi chưa duyệt',
    ]);
    expect(code(assignProblem(base, 'TSK-914'))).toBe('SYS-03');
  });
});

const C = (message: string, files: string[] = ['src/a.ts']): BranchCommit => ({
  sha: 'abcdef0123456789abcdef0123456789abcdef01',
  message,
  files,
});

describe('quy ước commit (FR-S5-06, FR-S5-16)', () => {
  const t = task({ code: 'TSK-001', frCodes: ['FR-AB-01'] });

  it('commit thiếu Refs bị báo kèm mã commit', () => {
    const p = commitProblem(t, C('TSK-001: lưu mục\n\nThân.'));
    expect(p).toMatchObject({ sha: C('').sha, code: 'SYS-02' });
    expect(p?.reasons.join()).toContain('Refs');
    const units = branchUnits({ commits: [C('x')], problems: p ? [p] : [], missingDefTests: [] });
    expect(units).toMatchObject([{ name: 'abcdef0', status: 'rejected', rejectReason: 'SYS-02' }]);
  });

  it('dòng đầu sai mã, Refs không có mã của TSK, chạm docs/ và .sdlc/', () => {
    expect(commitProblem(t, C('TSK-002: x\n\nRefs: FR-AB-01'))?.reasons).toHaveLength(1);
    expect(commitProblem(t, C('TSK-001: x\n\nRefs: FR-AB-02'))?.reasons.join()).toContain(
      'FR-AB-01',
    );
    const touched = commitProblem(t, C('TSK-001: x\n\nRefs: FR-AB-01', ['docs/a.md', 'src/b.ts']));
    expect(touched).toMatchObject({ code: 'ERR-PRJ-05' });
    // Tệp đã được trả về như nhánh chính ở đầu nhánh: không còn bị báo.
    expect(
      commitProblem(t, C('TSK-001: x\n\nRefs: FR-AB-01', ['docs/a.md']), new Set(['src/b.ts'])),
    ).toBeUndefined();
  });

  it('Refs đứng trước trailer khác vẫn đạt; mã BR đi kèm', () => {
    const msg = 'TSK-001: lưu mục\n\nThân.\n\nRefs: FR-AB-01, BR-AB-02\nCo-Authored-By: X <x@x>';
    expect(refsOf(msg)).toEqual(['FR-AB-01', 'BR-AB-02']);
    expect(commitProblem(t, C(msg))).toBeUndefined();
    expect(refsOf('TSK-001: Refs: FR-AB-01')).toBeUndefined();
    // Claude Code tách Co-Authored-By thành đoạn riêng sau Refs (test Windows Pha 3).
    const split = 'TSK-001: lưu mục\n\nThân.\n\nRefs: FR-AB-01\n\nCo-Authored-By: X <x@x>';
    expect(refsOf(split)).toEqual(['FR-AB-01']);
    expect(commitProblem(t, C(split))).toBeUndefined();
    expect(refsOf('TSK-001: lưu mục\n\nRefs: FR-AB-01\n\nThân viết sau.')).toBeUndefined();
  });

  it('TSK có DEF cần tệp test đổi chứa mã DEF', () => {
    // BR-S5-07: TSK sửa DEF phải kèm test tái hiện lỗi (test ghi mã DEF).
    const d = task({ code: 'TSK-003', frCodes: [], defCodes: ['DEF-0001'] });
    const commits = [C('TSK-003: sửa\n\nRefs: DEF-0001', ['src/a.ts', 'src/a.test.ts'])];
    expect(missingDefTests(d, commits, () => 'it("x", () => {})')).toEqual(['DEF-0001']);
    expect(missingDefTests(d, commits, () => '// DEF-0001\nit("x", () => {})')).toEqual([]);
    // DEF-P4-006: tên test nối bằng dấu gạch dưới.
    expect(missingDefTests(d, commits, () => 'it("kiem_tra_DEF-0001_tai_hien", () => {})')).toEqual(
      [],
    );
    expect(missingDefTests(d, commits, () => 'it("DEF-00012", () => {})')).toEqual(['DEF-0001']);
    expect(missingDefTests(d, [C('x', ['src/a.ts'])], () => 'DEF-0001')).toEqual(['DEF-0001']);
  });
});

describe('tệp giao việc (API-08)', () => {
  it('các bước theo thứ tự, lý do trả lại, gói ngữ cảnh trong rào mã đủ dài', () => {
    const t = task({
      code: 'TSK-001',
      steps: [step(2), { ...step(1), brCodes: ['BR-A-01'] }],
      returnCount: 1,
      lastReturnReason: 'Thiếu test cho trường hợp rỗng',
    });
    const text = assignInput(t, 'tsk/TSK-001', [
      {
        item: { docId: 'SRS-MAU', sectionId: '1', commit: 'abcdef012345', source: 'system' },
        text: 'có ``` bên trong',
      },
      {
        item: { docId: 'x.png', sectionId: '*', commit: 'abcdef012345', source: 'system' },
      },
    ]);
    expect(text.indexOf('### Bước 1')).toBeLessThan(text.indexOf('### Bước 2'));
    expect(text).toContain('BR mà test phải ghi mã: BR-A-01');
    expect(text).toContain('Lý do trả lại của lần trước (lần 1)');
    expect(text).toContain('````text\ncó ``` bên trong\n````');
    expect(text).toContain('### SRS-MAU › 1 (commit abcdef0)');
  });

  it('định nghĩa tác tử code: nhánh riêng, không khóa soạn, công cụ an toàn', () => {
    expect(S5_AGENTS.map((d) => d.agentType)).toEqual(['plan', 'code', 'task-review']);
    expect(CODE_DEFINITION.compose).toBe(false);
    expect(unsafeTools(CODE_DEFINITION.allowedTools)).toEqual([]);
    expect(CODE_DEFINITION.skill).toContain('# Làm một TSK trên nhánh riêng');
  });
});

// ---------------------------------------------------------------- chạy với bộ nối Claude giả

const MODEL = 'mo-hinh-thu';
const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  result: 'xong',
  usage: { input_tokens: 10, output_tokens: 5 },
});

async function agentSetup() {
  const s = await setup(READY, APPROVED);
  await s.t.write({ [TOOLS_FILE]: formatTools(ALL_TOOLS) });
  const root = mkdtempSync(join(tmpdir(), 'sdlc tác tử code '));
  roots.push(root);
  const paths = installPaths(root);
  await updateInstallConfig(paths, (c) =>
    ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
  );
  const clock = new FakeClock('2026-12-02T08:00:00Z');
  const manager = new RunManager({ clock });
  const commands: ClaudeCommand[] = [];
  let n = 0;
  const deps = (script: (cwd: string, command: ClaudeCommand) => FakeScript): AgentDeps => ({
    paths,
    clock,
    registry: [
      PLAN_DEFINITION,
      TASK_REVIEW_DEFINITION,
      codeDefinition({
        checks: {
          run: (c) =>
            Promise.resolve({
              tool: c.tool ?? c.command[0] ?? '',
              outcome: c.checkType === 'lint' ? 'fail' : 'pass',
              findings: [],
              durationMs: 1,
              output: '',
            }),
        },
      }),
    ],
    manager,
    session: {
      secretStore: new MemorySecretStore(),
      modelCallLog: paths.modelCallLog,
      env: {},
      sleep: () => Promise.resolve(),
      spawn: fakeSpawn((command) => {
        commands.push(command);
        // Phiên của tác tử review TSK: một điểm gắn cờ.
        if ((command.input ?? '').includes('Tác tử: task-review')) {
          writeFileSync(
            join(command.cwd, 'review.json'),
            JSON.stringify([{ check: 'CHK-S5-11', file: 'src/a.ts', content: 'Ngoài phạm vi' }]),
          );
          return { lines: [RESULT] };
        }
        return script(command.cwd, command);
      }),
    },
    random: () => `c${String((n += 1)).padStart(3, '0')}`,
  });
  const opened = {
    ...s.opened,
    project: {
      value: {
        code: 'MAU',
        sourceLanguage: 'vi',
        agentModels: [],
        gates: [{ gate: 5, required: true, signRoles: ['Trưởng nhóm kỹ thuật'] }],
      },
    },
  } as unknown as OpenedProject;
  return { ...s, opened, deps, commands, paths, manager };
}

function commitIn(cwd: string, command: ClaudeCommand, file: string, message: string): void {
  mkdirSync(dirname(join(cwd, file)), { recursive: true });
  writeFileSync(join(cwd, file), `export const x = ${JSON.stringify(message)};\n`);
  execFileSync('git', ['add', '-A'], { cwd });
  execFileSync('git', ['commit', '-q', '-m', message], {
    cwd,
    env: { ...process.env, ...command.env },
  });
}

const taskFile = (root: string, c: string) => readFileSync(join(root, taskPath(c)), 'utf8');

describe('giao TSK với bộ nối Claude giả (TSK-127)', () => {
  it('DEF-P4-057: giao TSK chỉ có trong bản sửa đổi chưa duyệt trả ERR-S5-09 kèm nguyên nhân, không phải SYS-03', async () => {
    const f = await agentSetup();
    const who = actor(['author']);
    const clock = new FakeClock('2026-12-02T09:00:00Z');
    const opening = await openPlanRevision(
      f.ctx,
      f.opened,
      who,
      'P1',
      'Thêm TSK theo CR-05 đã duyệt',
      clock,
    );
    if (!opening.ok) throw new Error(JSON.stringify(opening.error));
    const added = without(READY[1] as Task, ['code', 'status']) as Task;
    const saved = await saveTasks(f.ctx, f.opened, who, 'P1', [...READY, added]);
    if (!saved.ok) throw new Error(JSON.stringify(saved.error));
    const [created] = saved.value.created;
    const r = await assignTask(
      f.ctx,
      f.opened,
      f.deps(() => ({ lines: [RESULT] })),
      who,
      created ?? '',
    );
    expect(!r.ok && [r.error.code, r.error.params['reason']]).toEqual([
      'ERR-S5-09',
      'TSK nằm trong bản sửa đổi chưa duyệt',
    ]);
    expect(f.commands).toHaveLength(0);
    expect(
      code(
        await assignTask(
          f.ctx,
          f.opened,
          f.deps(() => ({ lines: [RESULT] })),
          who,
          'TSK-999',
        ),
      ),
    ).toBe('SYS-03');
  });

  it('phụ thuộc chưa nhận: ERR-S5-02, không tạo nhánh', async () => {
    const f = await agentSetup();
    const r = await assignTask(
      f.ctx,
      f.opened,
      f.deps(() => ({ lines: [RESULT] })),
      actor(['author']),
      'TSK-002',
    );
    expect(code(r)).toBe('ERR-S5-02');
    expect(f.commands).toHaveLength(0);
    const branches = await gitText(f.t.repo.root, ['branch', '--list', 'tsk/*']);
    expect(branches).toEqual({ ok: true, value: '' });
  });

  it('commit sai quy ước giữ TSK ở Đang làm; giao lại, sửa bằng commit mới thì sang Chờ nhận', async () => {
    const f = await agentSetup();
    const who = actor(['author']);
    let input = '';
    const first = await assignTask(
      f.ctx,
      f.opened,
      f.deps((cwd, command) => {
        input = readFileSync(
          (command.input ?? '')
            .split('\n')
            .map((l) => l.replace(/^- /, ''))
            .find((l) => isAbsolute(l) && l.endsWith(ASSIGN_INPUT_FILE)) ?? '',
          'utf8',
        );
        commitIn(cwd, command, 'src/a.ts', 'TSK-001: lưu mục\n\nRefs: FR-A-01');
        commitIn(cwd, command, 'docs/ghi.md', 'TSK-001: ghi chú\n\nRefs: FR-A-01');
        return { lines: [RESULT] };
      }),
      who,
      'TSK-001',
    );
    if (!first.ok) throw new Error(JSON.stringify(first.error));
    const run1 = await first.value.done;
    expect(run1?.outcome).toBe('completed');
    expect(run1?.units.map((u) => u.status)).toEqual(['committed', 'rejected']);
    expect(run1?.units[1]).toMatchObject({ rejectReason: 'ERR-PRJ-05' });
    expect(input).toContain('# Giao việc TSK-001');
    expect(input).toContain('## Gói ngữ cảnh');
    expect(taskFile(f.t.repo.root, 'TSK-001')).toContain('status: in_progress');
    expect(taskFile(f.t.repo.root, 'TSK-001')).toContain('branch: tsk/TSK-001');
    expect(existsSync(join(f.t.repo.root, contextPath('TSK-001')))).toBe(true);
    expect(existsSync(join(f.t.repo.root, 'docs/ghi.md'))).toBe(false);

    const second = await assignTask(
      f.ctx,
      f.opened,
      f.deps((cwd, command) => {
        execFileSync('git', ['rm', '-q', 'docs/ghi.md'], { cwd });
        execFileSync(
          'git',
          ['commit', '-q', '-m', 'TSK-001: bỏ ghi chú khỏi docs\n\nRefs: FR-A-01'],
          {
            cwd,
            env: { ...process.env, ...command.env },
          },
        );
        return { lines: [RESULT] };
      }),
      who,
      'TSK-001',
    );
    if (!second.ok) throw new Error(JSON.stringify(second.error));
    const run2 = await second.value.done;
    expect(run2?.units.every((u) => u.status === 'committed')).toBe(true);
    expect(taskFile(f.t.repo.root, 'TSK-001')).toContain('status: awaiting_accept');
    // Kiểm tra chạy trước khi sang Chờ nhận, trên commit đầu nhánh (mục 5.3 bước 4).
    const checks = await gitText(f.t.repo.root, ['ls-files', '.sdlc/stages/S5/checks/TSK-001']);
    expect(checks.ok && checks.value.split('\n')).toHaveLength(8);
    const lint = readFileSync(join(f.t.repo.root, '.sdlc/stages/S5/checks/TSK-001/3.yaml'), 'utf8');
    expect(lint).toContain('outcome: fail');
    // Tác tử review chạy sau khi TSK sang Chờ nhận, trên commit đầu nhánh (CHK-S5-11).
    const review = readFileSync(
      join(f.t.repo.root, '.sdlc/stages/S5/reviews/TSK-001.yaml'),
      'utf8',
    );
    const tip = await gitText(f.t.repo.root, ['rev-parse', 'tsk/TSK-001']);
    expect(review).toContain(`commit: ${tip.ok ? tip.value : ''}`);
    expect(review).toContain('check: CHK-S5-11');
    expect(f.commands.filter((c) => (c.input ?? '').includes('task-review'))).toHaveLength(1);
    const log = await gitText(f.t.repo.root, ['log', '--format=%an|%s', 'main..tsk/TSK-001']);
    expect(log.ok && log.value.split('\n')).toEqual([
      'Huy|TSK-001: bỏ ghi chú khỏi docs',
      'Huy|TSK-001: ghi chú',
      'Huy|TSK-001: lưu mục',
    ]);
  });
});
