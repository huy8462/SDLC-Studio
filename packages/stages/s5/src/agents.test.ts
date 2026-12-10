/** Tác tử `plan` của giai đoạn 5 (TSK-123; mục 2.2, 5.1 của DDD-05). */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';

import {
  RunManager,
  startRun,
  type AgentDeps,
  type AgentRun,
  type DefinitionContext,
  type RunProject,
} from '@sdlc-studio/core/agent';
import { fakeSpawn, type ClaudeCommand, type FakeScript } from '@sdlc-studio/core/claude';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore, updateInstallConfig } from '@sdlc-studio/core/install';
import { FakeClock, ok, stringifyYaml } from '@sdlc-studio/core/kernel';
import { actorOf, defaultGates, defaultParams, type Project } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { MODEL as DESIGN, SRS, TSD, step } from './__fixtures__/plan.js';
import {
  PLAN_DEFINITION,
  PLAN_FILE,
  PLAN_INPUT_FILE,
  planFromJson,
  planInputsOf,
  readPlanJson,
  S5_AGENTS,
  sourceTreeOf,
  type PlanJson,
} from './agents.js';
import type { Task } from './model.js';
import { openDefectsFrom } from './open-defects.js';
import { formatTask, planPath, taskPath } from './store.js';

const MODEL = 'mo-hinh-thu';
const APPROACH = 'Làm từ dữ liệu ra giao diện: thực thể, điểm cuối rồi màn hình, mỗi bước có test.';

const PLAN_JSON: PlanJson = {
  approach: APPROACH,
  buildOrder: ['backend', 'frontend'],
  milestones: ['M1. Dữ liệu', 'M2. Giao diện'],
  tasks: [
    {
      ref: 't1',
      description: 'Lưu mục',
      layer: 'backend',
      milestone: 'M1. Dữ liệu',
      cmp: 'CMP-01',
      frCodes: ['FR-A-01'],
      designRefs: ['Item', 'getItem'],
      steps: [step(1)],
      doneCriteria: 'Test đạt',
    },
    {
      ref: 't2',
      description: 'Danh sách mục',
      layer: 'frontend',
      milestone: 'M2. Giao diện',
      cmp: 'CMP-01',
      frCodes: ['FR-A-02'],
      designRefs: ['SCR-01'],
      dependsOn: ['t1'],
      steps: [step(1)],
      doneCriteria: 'Test đạt',
    },
  ],
};

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);

const dirs: string[] = [];
const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tempDir = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};

describe('plan.json (TSK-123)', () => {
  it('đọc: không có, không phải JSON, sai lược đồ là SYS-01', () => {
    const dir = tempDir('sdlc-plan-');
    expect(code(readPlanJson(dir))).toBe('SYS-01');
    writeFileSync(join(dir, PLAN_FILE), '{');
    expect(code(readPlanJson(dir))).toBe('SYS-01');
    writeFileSync(join(dir, PLAN_FILE), JSON.stringify({ ...PLAN_JSON, extra: 1 }));
    expect(code(readPlanJson(dir))).toBe('SYS-01');
    writeFileSync(join(dir, PLAN_FILE), JSON.stringify(PLAN_JSON));
    expect(readPlanJson(dir)).toEqual({ ok: true, value: PLAN_JSON });
  });

  it('dựng kế hoạch: tên tạm thành mã sẽ cấp, kiểm mã và mục thiết kế', () => {
    const known = new Set(['FR-A-01', 'FR-A-02', 'CMP-01', 'SCR-01']);
    const old: Task = {
      code: 'TSK-007',
      batch: 'P0',
      description: 'Cũ',
      layer: 'backend',
      cmp: 'CMP-01',
      frCodes: ['FR-A-01'],
      doneCriteria: 'Xong',
      needsReview: false,
      status: 'accepted',
      returnCount: 0,
    };
    const base = {
      batch: 'P1',
      frCodes: ['FR-A-01', 'FR-A-02'],
      baselineCommit: 'abc1234',
      all: [old],
      counter: 3,
      codes: known,
      model: DESIGN,
    };
    const r = planFromJson(PLAN_JSON, base);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.plan).toMatchObject({ batch: 'P1', status: 'draft', version: 1 });
    expect(r.value.tasks.map((t) => [t.code, t.status, t.dependsOn ?? []])).toEqual([
      ['TSK-008', 'new', []],
      ['TSK-009', 'new', ['TSK-008']],
    ]);
    expect(r.value.lastNumber).toBe(9);
    const t0 = PLAN_JSON.tasks[0] as PlanJson['tasks'][number];
    const bad = (tasks: PlanJson['tasks']) => planFromJson({ ...PLAN_JSON, tasks }, base);
    const field = (x: ReturnType<typeof bad>) => (x.ok ? 'ok' : x.error.params['field']);
    expect(field(bad([{ ...t0, frCodes: ['FR-X-01'] }]))).toBe('tasks/0/frCodes');
    expect(field(bad([{ ...t0, cmp: 'CMP-99' }]))).toBe('tasks/0/cmp');
    expect(field(bad([{ ...t0, designRefs: ['KhongCo'] }]))).toBe('tasks/0/designRefs');
    expect(field(bad([{ ...t0, dependsOn: ['t9'] }]))).toBe('tasks/0/dependsOn');
    expect(field(bad([t0, t0]))).toBe('tasks/1/ref');
    expect(field(bad([{ ...t0, steps: [{ ...step(1), brCodes: ['BR-X-01'] }] }]))).toBe(
      'tasks/0/steps/0/brCodes',
    );
    // Phụ thuộc vào TSK đã có của đợt khác.
    expect(field(bad([{ ...t0, dependsOn: ['TSK-007'] }]))).toBe('ok');
    expect(code(planFromJson({ ...PLAN_JSON, approach: 'ngắn' }, base))).toBe('ERR-S5-08');
  });

  it('bảng tính sẵn và cây thư mục mã nguồn', () => {
    expect(
      sourceTreeOf(['README.md', 'docs/a.md', '.sdlc/x', 'packages/web/src/a.ts', 'tools/x.py']),
    ).toEqual(['packages/', 'packages/web/', 'tools/']);
    expect(S5_AGENTS.map((d) => [d.agentType, d.compose, d.writeFiles])).toEqual([
      ['plan', true, [PLAN_FILE]],
      ['code', false, undefined],
      ['task-review', false, ['review.json']],
    ]);
    expect(PLAN_DEFINITION.skill).not.toMatch(/claude-|opus|sonnet|haiku|fable/i);
  });
});

// ---------------------------------------------------------------- chạy với bộ nối Claude giả

const DATA = {
  'docs/SRS/srs-mau.vi.md': SRS,
  'docs/TSD/tsd-mau.vi.md': TSD,
  'docs/DDD/_data/entities.yaml': stringifyYaml({ entities: [{ name: 'Item', fields: [] }] }),
  'docs/DDD/_data/endpoints.yaml': stringifyYaml({
    endpoints: [{ operation: 'getItem', fr: 'FR-A-01', output: 'Item' }],
  }),
  'packages/app/src/index.ts': 'export {};\n',
};

const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  result: 'xong',
  usage: { input_tokens: 10, output_tokens: 5 },
});

const actor = actorOf({ id: 'huy', displayName: 'Huy', uiLanguage: 'vi' }, [
  { userId: 'huy', permissions: ['admin', 'author', 'signer', 'viewer'] },
]);

const PROJECT: Project = {
  schemaVersion: 1,
  code: 'S5-THU',
  name: 'Dự án thử',
  riskLevel: 'medium',
  domainPack: 'default',
  domainPackVersion: '0.1',
  sourceLanguage: 'vi',
  mainBranch: 'main',
  currentPhase: 1,
  createdAt: '2026-12-01T00:00:00Z',
  // Cổng 1 đến 4 không bắt buộc: giai đoạn 5 mở (BR-COR-25).
  gates: defaultGates().map((g) => (g.gate < 5 ? { ...g, required: false } : g)),
  agentModels: [],
  params: defaultParams(),
};

async function fixture() {
  const t = await createTempRepo();
  repos.push(t);
  await t.write(DATA);
  const paths = installPaths(tempDir('sdlc tác tử s5 '));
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
    registry: S5_AGENTS,
    manager,
    session: {
      secretStore: new MemorySecretStore(),
      modelCallLog: paths.modelCallLog,
      env: {},
      sleep: () => Promise.resolve(),
      spawn: fakeSpawn((command) => {
        commands.push(command);
        return script(command.cwd, command);
      }),
    },
    random: () => `t${String((n += 1)).padStart(3, '0')}`,
  });
  const p: RunProject = { code: PROJECT.code, repo: t.repo, project: PROJECT };
  const run = async (
    target: string,
    script: (cwd: string, command: ClaudeCommand) => FakeScript,
  ): Promise<AgentRun> => {
    const started = await startRun(deps(script), p, actor, { stage: 5, agentType: 'plan', target });
    if (!started.ok) throw new Error(started.error.code);
    return started.value.done;
  };
  return { t, run, commands };
}

const count = async (root: string) => {
  const r = await gitText(root, ['rev-list', '--count', 'HEAD']);
  return r.ok ? Number(r.value.trim()) : -1;
};
const inputPath = (command: ClaudeCommand | undefined) =>
  (command?.input ?? '')
    .split('\n')
    .map((l) => l.replace(/^- /, ''))
    .find((l) => isAbsolute(l) && l.endsWith(PLAN_INPUT_FILE));

describe('tác tử plan với bộ nối Claude giả (TSK-123)', () => {
  it('plan.json sai lược đồ: lần chạy lỗi, không tạo tệp; đúng thì một commit kế hoạch nháp và TSK mới', async () => {
    const f = await fixture();
    const before = await count(f.t.repo.root);
    const bad = await f.run('P1', (cwd) => {
      writeFileSync(join(cwd, PLAN_FILE), JSON.stringify({ ...PLAN_JSON, buildOrder: 'backend' }));
      return { lines: [RESULT] };
    });
    expect([bad.outcome, bad.errorCode]).toEqual(['error', 'SYS-01']);
    const files = await gitText(f.t.repo.root, [
      'log',
      `-${(await count(f.t.repo.root)) - before}`,
      '--name-only',
      '--format=',
    ]);
    expect(files.ok && files.value).not.toContain('.sdlc/stages/S5');
    expect(existsSync(join(f.t.repo.root, planPath('P1')))).toBe(false);

    let seen: string | undefined;
    const good = await f.run('P1', (cwd, command) => {
      seen = inputPath(command);
      const text = readFileSync(seen ?? '', 'utf8');
      expect(text).toContain('- FR-A-01');
      expect(text).toContain('ref: getItem');
      expect(text).toContain('packages/app/');
      writeFileSync(join(cwd, PLAN_FILE), JSON.stringify(PLAN_JSON));
      return { lines: [RESULT] };
    });
    expect(good.outcome).toBe('completed');
    expect(seen !== undefined && existsSync(seen)).toBe(false);
    const plan = readFileSync(join(f.t.repo.root, planPath('P1')), 'utf8');
    expect(plan).toContain('status: draft');
    expect(plan).toContain('- FR-A-02');
    expect(readFileSync(join(f.t.repo.root, taskPath('TSK-002')), 'utf8')).toContain(
      formatTask({
        code: 'TSK-002',
        batch: 'P1',
        description: 'Danh sách mục',
        layer: 'frontend',
        milestone: 'M2. Giao diện',
        cmp: 'CMP-01',
        frCodes: ['FR-A-02'],
        designRefs: ['SCR-01'],
        dependsOn: ['TSK-001'],
        steps: [step(1)],
        doneCriteria: 'Test đạt',
        needsReview: false,
        status: 'new',
        returnCount: 0,
      })
        .split('\n')
        .slice(1)
        .join('\n'),
    );
    expect(readFileSync(join(f.t.repo.root, '.sdlc/counters.yaml'), 'utf8')).toContain('TSK: 2');
    expect(existsSync(join(f.t.repo.root, PLAN_FILE))).toBe(false);
    const log = await gitText(f.t.repo.root, ['log', '-3', '--format=%B']);
    expect(log.ok && log.value).toContain('Sdlc-Action: s5.plan.create');

    // Chạy lại trên kế hoạch nháp: TSK cũ không áp dụng, mã mới không tái sử dụng.
    await f.run('P1', (cwd) => {
      writeFileSync(join(cwd, PLAN_FILE), JSON.stringify(PLAN_JSON));
      return { lines: [RESULT] };
    });
    expect(readFileSync(join(f.t.repo.root, taskPath('TSK-001')), 'utf8')).toContain(
      'status: not_applicable',
    );
    expect(existsSync(join(f.t.repo.root, taskPath('TSK-004')))).toBe(true);
  });

  it('DEF đang mở vào bảng tính sẵn và defCodes của kế hoạch nháp (TSK-150)', async () => {
    const f = await fixture();
    const def = (code: string, status: string) =>
      [
        `code: ${code}`,
        'tc: TC-A-01',
        'requirement: FR-A-01',
        'outOfScope: false',
        'build: abc1234',
        'severity: high',
        `reproSteps: "Mở danh sách ${code}\\nBấm Lưu"`,
        `status: ${status}`,
        'source: sit',
        'history: []',
        '',
      ].join('\n');
    await f.t.write({
      '.sdlc/stages/S6/defects/DEF-001.yaml': def('DEF-001', 'new'),
      '.sdlc/stages/S6/defects/DEF-002.yaml': def('DEF-002', 'closed'),
      '.sdlc/stages/S6/defects/DEF-003.yaml': def('DEF-003', 'not_a_defect'),
    });
    const [first] = PLAN_JSON.tasks;
    if (first === undefined) throw new Error('thiếu TSK mẫu');
    const fix = { ...first, ref: 't3', description: 'Sửa DEF-001', frCodes: [] };
    const done = await f.run('P1', (cwd, command) => {
      const text = readFileSync(inputPath(command) ?? '', 'utf8');
      expect(text).toContain('code: DEF-001');
      expect(text).toContain('summary: Mở danh sách DEF-001');
      expect(text).not.toContain('DEF-002');
      expect(text).not.toContain('DEF-003');
      writeFileSync(
        join(cwd, PLAN_FILE),
        JSON.stringify({
          ...PLAN_JSON,
          tasks: [...PLAN_JSON.tasks, { ...fix, defCodes: ['DEF-001'] }],
        }),
      );
      return { lines: [RESULT] };
    });
    expect(done.outcome).toBe('completed');
    const plan = readFileSync(join(f.t.repo.root, planPath('P1')), 'utf8');
    expect(plan).toMatch(/defCodes:\n\s*- DEF-001\n/);
    expect(readFileSync(join(f.t.repo.root, taskPath('TSK-003')), 'utf8')).toContain('- DEF-001');
    expect(
      openDefectsFrom(
        new Map([
          ['.sdlc/stages/S6/defects/DEF-009.yaml', 'code: DEF-009\nstatus: deferred\n'],
          ['.sdlc/stages/S6/defects/hong.yaml', 'status: new\n'],
          ['.sdlc/stages/S6/defects/DEF-010.yaml', ': : sai'],
        ]),
      ).map((d) => [d.code, d.status]),
    ).toEqual([['DEF-009', 'deferred']]);
  });

  it('điều kiện trước: đích là mã đợt; cổng 3, 4 phải Đã ký hoặc không bắt buộc', async () => {
    const t = await createTempRepo();
    repos.push(t);
    await t.write(DATA);
    const head = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
    const ctx = (project: Project, target: string): DefinitionContext => ({
      repo: t.repo,
      project,
      stage: 5,
      commit: head.ok ? head.value.trim() : '',
      target,
    });
    const pre = PLAN_DEFINITION.precondition;
    if (pre === undefined) throw new Error('precondition');
    expect(code(await pre(ctx(PROJECT, 'đợt 1')))).toBe('SYS-02');
    expect(code(await pre(ctx(PROJECT, 'P1')))).toBe('ok');
    const strict = { ...PROJECT, gates: defaultGates() };
    const r = await pre(ctx(strict, 'P1'));
    expect(r.ok ? {} : r.error).toEqual({
      code: 'ERR-GAT-01',
      params: { gate: 5, missingGates: '3, 4' },
    });
    expect(planInputsOf).toBeTypeOf('function');
  });
});
