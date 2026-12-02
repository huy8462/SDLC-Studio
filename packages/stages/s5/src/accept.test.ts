/** Nhận, trả lại TSK và truy vết FR tới mã nguồn (TSK-129; mục 5.5, 5.6 của DDD-05; FR-S5-12, FR-S5-15). */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { ownBranchDir } from '@sdlc-studio/core/agent';
import { gitText, worktreeAttach } from '@sdlc-studio/core/git';
import { TASK_CHECK_TYPES } from '@sdlc-studio/core/tools';
import { afterEach, describe, expect, it } from 'vitest';

import { actor, APPROVED, cleanup, code, setup, task } from './__fixtures__/plan.js';
import { acceptTask, gatherRefs, returnTask } from './accept.js';
import { checkResult, writeCheckResults } from './checks-run.js';
import { codeTraceRows, getCodeTrace, mentions } from './code-trace.js';
import type { Task } from './model.js';
import { taskPath } from './store.js';

const dirs: string[] = [];
afterEach(() => {
  cleanup();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const who = actor(['author', 'signer'], ['Trưởng nhóm kỹ thuật']);
const author = { name: 'Huy', email: 'huy@example.invalid' };

async function waiting(tasks: Task[] = []) {
  const t1 = task({
    code: 'TSK-001',
    status: 'awaiting_accept',
    branch: 'tsk/TSK-001',
    frCodes: ['FR-A-01'],
  });
  const s = await setup([t1, ...tasks], APPROVED);
  await s.t.write({ 'src/a.ts': 'export const a = 1;\n' });
  const worktreesDir = mkdtempSync(join(tmpdir(), 'sdlc cây '));
  dirs.push(worktreesDir);
  const ctx = { paths: { cacheDir: worktreesDir, worktreesDir }, commitOptions: {} } as never;
  const opened = {
    ...s.opened,
    project: {
      value: {
        code: 'MAU',
        gates: [{ gate: 5, required: true, signRoles: ['Trưởng nhóm kỹ thuật'] }],
      },
    },
  } as never;
  const dir = ownBranchDir(ctx, 'MAU', 'tsk/TSK-001');
  const wt = await worktreeAttach(s.t.repo, dir, 'tsk/TSK-001');
  if (!wt.ok) throw new Error(wt.error.code);
  const commitIn = (file: string, text: string, message: string) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
    execFileSync('git', ['add', '-A'], { cwd: dir });
    execFileSync('git', ['-c', 'user.name=Huy', '-c', 'user.email=h@x', 'commit', '-qm', message], {
      cwd: dir,
    });
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir }).toString().trim();
  };
  commitIn('src/a.ts', 'export const a = 2;\n', 'TSK-001: đổi a\n\nRefs: FR-A-01, BR-A-01');
  const tip = commitIn(
    'src/a.test.ts',
    '// FR-A-01\nit("BR-A-01: a", () => {});\n',
    'TSK-001: test a\n\nRefs: FR-A-01',
  );
  const pass = async (sha: string, failing: string[] = []) => {
    const r = await writeCheckResults(
      s.t.repo,
      TASK_CHECK_TYPES.map((t) =>
        checkResult('TSK-001', sha, t, {
          tool: 'x',
          outcome: failing.includes(t) ? 'fail' : 'pass',
          findings: [],
          durationMs: 1,
          output: '',
        }),
      ),
      { author },
    );
    if (!r.ok) throw new Error(r.error.code);
  };
  return { ...s, ctx, opened, dir, tip, pass, commitIn };
}

const read = (root: string, p: string) => readFileSync(join(root, p), 'utf8');

describe('nhận TSK (FR-S5-15)', () => {
  it('Ví dụ SRS-05: nhận khi còn kiểm tra Chặn không đạt thì ERR-S5-06; kết quả trên commit cũ cũng vậy', async () => {
    const f = await waiting();
    await f.pass(f.tip, ['lint']);
    const r = await acceptTask(f.ctx, f.opened, who, 'TSK-001');
    expect([code(r), r.ok ? '' : r.error.params['checkTypes']]).toEqual(['ERR-S5-06', 'lint']);
    await f.pass('b'.repeat(40));
    expect(code(await acceptTask(f.ctx, f.opened, who, 'TSK-001'))).toBe('ERR-S5-06');
    expect(read(f.t.repo.root, taskPath('TSK-001'))).toContain('status: awaiting_accept');
  });

  it('BR-S5-05: mọi loại đạt trên đầu nhánh thì gộp "<TSK>: merge" với Refs gom lại, ghi mergeCommit, gỡ cây và nhánh', async () => {
    const f = await waiting();
    await f.pass(f.tip);
    const r = await acceptTask(f.ctx, f.opened, who, 'TSK-001');
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value).toMatchObject({ status: 'accepted' });
    expect(read(f.t.repo.root, 'src/a.ts')).toBe('export const a = 2;\n');
    const merge = await gitText(f.t.repo.root, [
      'log',
      '-1',
      '--format=%B',
      r.value.mergeCommit ?? '',
    ]);
    expect(merge.ok && merge.value).toContain('TSK-001: merge');
    expect(merge.ok && merge.value).toContain('Refs: FR-A-01, BR-A-01');
    expect(read(f.t.repo.root, taskPath('TSK-001'))).toContain(
      `mergeCommit: ${r.value.mergeCommit ?? ''}`,
    );
    expect(existsSync(f.dir)).toBe(false);
    expect(await gitText(f.t.repo.root, ['branch', '--list', 'tsk/*'])).toEqual({
      ok: true,
      value: '',
    });
  });

  it('xung đột thì ERR-S5-04 kèm tệp; nhánh chính không đổi, TSK giữ Chờ nhận', async () => {
    const f = await waiting();
    await f.t.write({ 'src/a.ts': 'export const a = 3;\n' });
    await f.pass(f.tip);
    const before = await gitText(f.t.repo.root, ['rev-parse', 'HEAD']);
    const r = await acceptTask(f.ctx, f.opened, who, 'TSK-001');
    expect([code(r), r.ok ? '' : r.error.params['files']]).toEqual(['ERR-S5-04', 'src/a.ts']);
    expect(await gitText(f.t.repo.root, ['rev-parse', 'HEAD'])).toEqual(before);
    expect(read(f.t.repo.root, 'src/a.ts')).toBe('export const a = 3;\n');
    expect(existsSync(f.dir)).toBe(true);
  });

  it('người không giữ vai trò ký của cổng 5 không nhận, không trả lại được; lần chạy đang làm thì ERR-AIC-06', async () => {
    const f = await waiting();
    await f.pass(f.tip);
    const author = actor(['author']);
    expect(code(await acceptTask(f.ctx, f.opened, author, 'TSK-001'))).not.toBe('ok');
    expect(code(await returnTask(f.ctx, f.opened, author, 'TSK-001', 'Thiếu test biên'))).not.toBe(
      'ok',
    );
    expect(code(await acceptTask(f.ctx, f.opened, who, 'TSK-001', { busy: () => 'r1' }))).toBe(
      'ERR-AIC-06',
    );
  });
});

describe('trả lại TSK (FR-S5-15)', () => {
  it('trả lại không lý do là ERR-S5-03; Chờ nhận về Đang làm, Đang làm về Sẵn sàng; tăng số lần, ghi lý do', async () => {
    const f = await waiting();
    expect(code(await returnTask(f.ctx, f.opened, who, 'TSK-001', '  ngắn  '))).toBe('ERR-S5-03');
    expect(code(await returnTask(f.ctx, f.opened, who, 'TSK-001', undefined))).toBe('ERR-S5-03');
    const r = await returnTask(f.ctx, f.opened, who, 'TSK-001', 'Thiếu test cho danh sách rỗng');
    expect(r).toMatchObject({
      ok: true,
      value: {
        status: 'in_progress',
        returnCount: 1,
        lastReturnReason: 'Thiếu test cho danh sách rỗng',
      },
    });
    // Trả lại ở Đang làm (TSK-150): dừng tác tử trước, TSK về Sẵn sàng, giữ nhánh.
    const stopped: string[] = [];
    const again = await returnTask(f.ctx, f.opened, who, 'TSK-001', 'Đổi hướng, giao lại sau', {
      stopAgents: (t) => {
        stopped.push(t);
        return Promise.resolve();
      },
    });
    expect(stopped).toEqual(['TSK-001']);
    expect(again).toMatchObject({
      ok: true,
      value: {
        status: 'ready',
        returnCount: 2,
        lastReturnReason: 'Đổi hướng, giao lại sau',
        branch: 'tsk/TSK-001',
      },
    });
    expect(code(await returnTask(f.ctx, f.opened, who, 'TSK-001', 'Thiếu test lần ba'))).toBe(
      'ERR-DOC-01',
    );
  });
});

describe('truy vết FR tới mã nguồn (FR-S5-12)', () => {
  it('mã trong test khớp trọn từ', () => {
    expect(mentions('it("BR-A-01: x")', 'BR-A-01')).toBe(true);
    expect(mentions('BR-A-010', 'BR-A-01')).toBe(false);
    expect(mentions('XBR-A-01', 'BR-A-01')).toBe(false);
    expect(mentions('// BR-A-01\n', 'BR-A-01')).toBe(true);
    expect(mentions('SBR-A-01', 'FR-A-01')).toBe(false);
  });

  it('hàm thuần: FR chưa có TSK Đã nhận được đánh dấu; tệp theo commit gộp; test theo mã FR, BR (DEF-P4-058: mỗi BR kèm unit test ghi mã BR)', () => {
    const rows = codeTraceRows({
      frs: ['FR-A-01', 'FR-A-02'],
      tasks: [
        { code: 'TSK-001', status: 'accepted', frCodes: ['FR-A-01'], mergeCommit: 'm1' },
        { code: 'TSK-002', status: 'ready', frCodes: ['FR-A-02'] },
        { code: 'TSK-003', status: 'not_applicable', frCodes: ['FR-A-02'] },
      ],
      mergeFiles: new Map([['m1', ['src/a.ts', 'src/a.test.ts']]]),
      brOf: (fr) => (fr === 'FR-A-01' ? ['BR-A-02', 'BR-A-01'] : []),
      tests: new Map([
        ['src/a.test.ts', 'it("BR-A-01: a")'],
        ['src/b.test.ts', 'it("khác")'],
      ]),
    });
    expect(rows).toEqual([
      {
        fr: 'FR-A-01',
        tasks: [{ code: 'TSK-001', status: 'accepted' }],
        files: ['src/a.test.ts', 'src/a.ts'],
        tests: ['src/a.test.ts'],
        brs: [
          { br: 'BR-A-01', tests: ['src/a.test.ts'] },
          { br: 'BR-A-02', tests: [] },
        ],
        accepted: true,
      },
      {
        fr: 'FR-A-02',
        tasks: [{ code: 'TSK-002', status: 'ready' }],
        files: [],
        tests: [],
        brs: [],
        accepted: false,
      },
    ]);
  });

  it('repo thử: TSK đã nhận cho FR-A-01 có đúng tệp và test; FR-A-02 chưa có TSK Đã nhận', async () => {
    const t2 = task({ code: 'TSK-002', status: 'ready', frCodes: ['FR-A-02'] });
    const f = await waiting([t2]);
    await f.pass(f.tip);
    const accepted = await acceptTask(f.ctx, f.opened, who, 'TSK-001');
    if (!accepted.ok) throw new Error(accepted.error.code);
    const r = await getCodeTrace(f.ctx, f.opened, who, 1);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.rows).toEqual([
      {
        fr: 'FR-A-01',
        tasks: [{ code: 'TSK-001', status: 'accepted' }],
        files: ['src/a.test.ts', 'src/a.ts'],
        tests: ['src/a.test.ts'],
        brs: [],
        accepted: true,
      },
      {
        fr: 'FR-A-02',
        tasks: [{ code: 'TSK-002', status: 'ready' }],
        files: [],
        tests: [],
        brs: [],
        accepted: false,
      },
    ]);
  });

  it('gom Refs không trùng theo thứ tự gặp', () => {
    expect(gatherRefs(['a\n\nRefs: FR-A-01, BR-A-01', 'b\n\nRefs: FR-A-01', 'c'])).toEqual([
      'FR-A-01',
      'BR-A-01',
    ]);
  });
});
