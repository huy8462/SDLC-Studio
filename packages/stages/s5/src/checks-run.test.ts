/** Kiểm tra của TSK (TSK-128 bước 1; mục 5.4 của DDD-05; FR-S5-08 đến FR-S5-10). */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTool, TOOLS_FILE, type ToolConfig, type ToolRun } from '@sdlc-studio/core/tools';
import { afterEach, describe, expect, it } from 'vitest';

import { actor, APPROVED, cleanup, code, setup, task } from './__fixtures__/plan.js';
import {
  checkResult,
  failingChecks,
  latestChecks,
  runChecksIn,
  runTaskChecks,
} from './checks-run.js';
import { formatTools, readS5Data, type S5Data } from './store.js';
import { headCommit } from '@sdlc-studio/core/git';

const dirs: string[] = [];
afterEach(() => {
  cleanup();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const temp = (p: string) => {
  const d = mkdtempSync(join(tmpdir(), p));
  dirs.push(d);
  return d;
};

const SHA = 'a'.repeat(40);
const node = (script: string) => ['node', '-e', script];
const SARIF_ONE_ERROR = JSON.stringify({
  version: '2.1.0',
  runs: [
    {
      tool: { driver: { name: 'eslint' } },
      results: [
        {
          level: 'error',
          message: { text: 'no-unused-vars' },
          locations: [{ physicalLocation: { artifactLocation: { uri: 'src/a.ts' } } }],
        },
      ],
    },
  ],
});

const exitTool = (checkType: ToolConfig['checkType'], script = 'process.exit(0)'): ToolConfig => ({
  checkType,
  command: node(script),
  cwd: '.',
  timeoutSeconds: 30,
  resultMode: 'exit_code',
});

describe('chạy kiểm tra trong cây làm việc (BR-S5-23, BR-S5-24)', () => {
  it('BR-S5-24: lint có 1 phát hiện mức error thì fail; BR-S5-23: quá thời gian chờ thì not_run; thiếu cấu hình thì not_run', async () => {
    const dir = temp('sdlc kiểm tra ');
    const tools: ToolConfig[] = [
      exitTool('build'),
      {
        checkType: 'lint',
        command: node(
          `require('fs').writeFileSync(process.argv[1], ${JSON.stringify(SARIF_ONE_ERROR)})`,
        ).concat('{report}'),
        cwd: '.',
        timeoutSeconds: 30,
        resultMode: 'sarif',
      },
      { ...exitTool('unit_test', 'setTimeout(() => {}, 20000)'), timeoutSeconds: 1 },
    ];
    const results = await runChecksIn(dir, 'TSK-001', SHA, tools, { install: false });
    const by = (t: string) => results.find((r) => r.checkType === t);
    expect(results.map((r) => r.checkType)).toEqual([
      'build',
      'unit_test',
      'lint',
      'api_contract',
      'migration',
      'sast',
      'secrets',
      'dependencies',
    ]);
    expect(by('build')).toMatchObject({ outcome: 'pass', commit: SHA, task: 'TSK-001' });
    expect(by('lint')).toMatchObject({
      outcome: 'fail',
      findings: [{ level: 'error', location: 'src/a.ts', description: 'no-unused-vars' }],
    });
    expect(by('unit_test')?.outcome).toBe('not_run');
    expect(by('sast')).toMatchObject({ outcome: 'not_run', tool: '(chưa cấu hình)' });
    expect(by('sast')?.findings[0]?.description).toContain('ERR-S5-05');
  }, 60_000);

  it('cây có package-lock.json mà chưa có node_modules: cài trước; cài không được thì mọi loại not_run', async () => {
    const dir = temp('sdlc kiểm tra ');
    writeFileSync(join(dir, 'package-lock.json'), '{}');
    const calls: string[] = [];
    const fake = (outcome: ToolRun['outcome']) => (c: ToolConfig) => {
      calls.push(c.command.join(' '));
      return Promise.resolve<ToolRun>({
        tool: c.tool ?? 'x',
        outcome,
        findings: [],
        durationMs: 1,
        output: 'npm ERR! mạng',
      });
    };
    const failed = await runChecksIn(dir, 'TSK-001', SHA, [exitTool('build')], {
      run: fake('fail'),
    });
    expect(calls).toEqual(['npm ci --no-audit --no-fund']);
    expect(failed.every((r) => r.outcome === 'not_run')).toBe(true);
    expect(failed[0]?.findings[0]?.description).toContain('npm ci');
    calls.length = 0;
    await runChecksIn(dir, 'TSK-001', SHA, [exitTool('build')], { run: fake('pass') });
    expect(calls).toEqual(['npm ci --no-audit --no-fund', 'node -e process.exit(0)']);
  });

  it('kết quả gần nhất của mỗi loại; loại Chặn chưa đạt hoặc chạy trên commit khác', () => {
    const r = (t: Parameters<typeof checkResult>[2], seq: number, c = SHA, pass = true) => ({
      ...checkResult('TSK-001', c, t, {
        tool: 'x',
        outcome: pass ? 'pass' : 'fail',
        findings: [],
        durationMs: 1,
        output: '',
      }),
      seq,
    });
    const data: Pick<S5Data, 'checks'> = {
      checks: new Map([
        [
          'TSK-001',
          [
            r('build', 1, SHA, false),
            r('build', 2),
            r('lint', 3, 'b'.repeat(40)),
            r('unit_test', 4),
          ],
        ],
      ]),
    };
    expect(latestChecks(data, 'TSK-001').map((c) => [c.checkType, c.outcome])).toEqual([
      ['build', 'pass'],
      ['unit_test', 'pass'],
      ['lint', 'pass'],
    ]);
    expect(failingChecks(data, 'TSK-001', SHA)).toEqual([
      'lint',
      'api_contract',
      'migration',
      'sast',
      'secrets',
      'dependencies',
    ]);
  });
});

describe('runTaskChecks trên repo tạm', () => {
  it('ghi 8 kết quả mỗi lần, số tiếp tục; TSK chưa giao SYS-02; đang có lần chạy ERR-AIC-06', async () => {
    const ready = task({ code: 'TSK-001', status: 'ready' });
    const working = { ...ready, status: 'in_progress' as const, branch: 'tsk/TSK-001' };
    const s = await setup([working], APPROVED);
    await s.t.write({ [TOOLS_FILE]: formatTools([exitTool('build'), exitTool('lint')]) });
    execFileSync('git', ['branch', 'tsk/TSK-001'], { cwd: s.t.repo.root });
    const worktreesDir = temp('sdlc cây ');
    const ctx = { paths: { cacheDir: temp('sdlc-c-'), worktreesDir }, commitOptions: {} } as never;
    const opened = {
      ...s.opened,
      project: { value: { code: 'MAU', gates: [] } },
    } as never;
    const who = actor(['author']);
    const first = await runTaskChecks(ctx, opened, who, 'TSK-001', { run: runTool });
    if (!first.ok) throw new Error(JSON.stringify(first.error));
    expect(first.value.map((r) => r.outcome)).toEqual([
      'pass',
      'not_run',
      'pass',
      'not_run',
      'not_run',
      'not_run',
      'not_run',
      'not_run',
    ]);
    await runTaskChecks(ctx, opened, who, 'TSK-001');
    const head = await headCommit(s.t.repo);
    const data = await readS5Data(s.t.repo, head.ok ? head.value : '');
    expect(data.ok && data.value.checks.get('TSK-001')?.map((c) => c.seq)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1),
    );
    const tip = execFileSync('git', ['rev-parse', 'tsk/TSK-001'], { cwd: s.t.repo.root })
      .toString()
      .trim();
    expect(first.value[0]?.commit).toBe(tip);
    const log = execFileSync('git', ['log', '-1', '--format=%s%n%b'], {
      cwd: s.t.repo.root,
    }).toString();
    expect(log).toContain('Sdlc-Action: s5.task.checks');
    expect(
      readFileSync(join(s.t.repo.root, '.sdlc/stages/S5/checks/TSK-001/9.yaml'), 'utf8'),
    ).toContain('checkType: build');
    expect(code(await runTaskChecks(ctx, opened, who, 'TSK-001', { busy: () => 'r1' }))).toBe(
      'ERR-AIC-06',
    );
    const s2 = await setup([ready], APPROVED);
    expect(
      code(await runTaskChecks(ctx, { ...s.opened, repo: s2.t.repo } as never, who, 'TSK-001')),
    ).toBe('SYS-02');
  }, 60_000);
});
