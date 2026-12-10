import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { gitText } from '../git/index.js';
import { ok } from '../kernel/index.js';
import type { AgentDefinition } from './definition.js';
import { runCost } from './cost.js';
import type { RunEvent } from './model.js';
import { RunManager } from './run.js';
import {
  actor,
  agentFixture,
  BRD,
  COMPOSE,
  MODEL,
  RESULT,
  say,
  viewer,
  writeIn,
  type AgentFixture,
} from './__fixtures__/run-sample.js';
import { readRun } from './store.js';
import { composeLockPath, startRun, stopRun } from './start.js';

const fixtures: AgentFixture[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) f.dispose();
});

async function fixture(...args: Parameters<typeof agentFixture>) {
  const f = await agentFixture(...args);
  fixtures.push(f);
  return f;
}

const NEW_DOC = BRD.replace('BRD-01', 'BRD-02')
  .replace('id: BRD-02', 'id: BRD-02')
  .replace('# BRD-02. Dự án mẫu', '# BRD-02. Tài liệu mới');

describe('chi phí (BR-COR-22)', () => {
  it('(120.000 × 3,00 + 30.000 × 15,00) ÷ 1.000.000 = 0,81', () => {
    const prices = [{ model: MODEL, inputPerMTok: '3.00', outputPerMTok: '15.00' }];
    expect(
      runCost({ mode: 'api_key', prices }, MODEL, { inputTokens: 120_000, outputTokens: 30_000 }),
    ).toEqual({ cost: '0.81', costNote: 'priced' });
    // Làm tròn nửa lên tới 4 chữ số: 1 × 0,00005 = 0,00005 → 0,0001.
    expect(
      runCost(
        { mode: 'api_key', prices: [{ model: MODEL, inputPerMTok: '50', outputPerMTok: '0' }] },
        MODEL,
        { inputTokens: 1 },
      ),
    ).toEqual({ cost: '0.0001', costNote: 'priced' });
    expect(runCost({ mode: 'api_key', prices: [] }, MODEL, {})).toEqual({ costNote: 'no_price' });
    expect(runCost({ mode: 'subscription' }, MODEL, {})).toEqual({ costNote: 'subscription' });
  });
});

describe('bộ điều phối tác tử (TSK-054)', () => {
  it('đơn vị đạt được commit với Sdlc-Run; bản ghi đầu và cuối; gỡ cây phụ, nhả khóa', async () => {
    const f = await fixture({
      mode: 'api_key',
      prices: [{ model: MODEL, inputPerMTok: '3.00', outputPerMTok: '15.00' }],
    });
    const deps = f.deps((cwd) => {
      writeIn(cwd, { 'docs/BRD/brd-02.vi.md': NEW_DOC });
      return { lines: [say('Xong mục.\n<<unit-done: BRD-02>>'), RESULT()] };
    });
    const store = deps.session.secretStore as { set(k: string, v: string): Promise<unknown> };
    await store.set('sdlc-studio/claude/api-key', 'sk-ant-thu-nghiem-0123456789');
    const events: RunEvent[] = [];
    const started = await startRun(deps, f.project, actor, {
      stage: 1,
      agentType: 'compose',
      target: 'BRD-02',
    });
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.value.run).toMatchObject({ outcome: 'running', model: MODEL, startedBy: 'huy' });
    f.manager.subscribe(started.value.run.runId, 0, (e) => events.push(e));
    const final = await started.value.done;
    expect(final).toMatchObject({
      outcome: 'completed',
      inputTokens: 120_000,
      outputTokens: 30_000,
      cost: '0.81',
      costNote: 'priced',
      units: [{ name: 'BRD-02', status: 'committed', files: ['docs/BRD/brd-02.vi.md'] }],
    });
    expect(readFileSync(join(f.t.repo.root, 'docs/BRD/brd-02.vi.md'), 'utf8')).toBe(NEW_DOC);
    const log = await gitText(f.t.repo.root, ['log', '-3', '--format=%s%n%(trailers:only)%x00']);
    expect(log.ok && log.value).toContain('Sdlc-Action: agent.unit');
    expect(log.ok && log.value).toContain(`Sdlc-Run: ${final.runId}`);
    expect(log.ok && log.value).toContain('Sdlc-Action: agent.end');
    expect((await readRun(f.t.repo, final.runId)).ok).toBe(true);
    expect(await readRun(f.t.repo, final.runId)).toEqual({ ok: true, value: final });
    expect(existsSync(join(f.paths.worktreesDir, 'SDLC-STUDIO', final.runId))).toBe(false);
    expect(existsSync(composeLockPath(f.paths.worktreesDir, 'SDLC-STUDIO', 1))).toBe(false);
    expect(await gitText(f.t.repo.root, ['branch', '--list', 'sdlc/run/*'])).toEqual({
      ok: true,
      value: '',
    });
    expect(events.map((e) => e.kind)).toContain('unit_committed');
    expect(events.at(-1)).toMatchObject({ kind: 'ended', message: 'completed' });
    expect(events.map((e) => e.seq)).toEqual(events.map((_, i) => i + 1));
  });

  it('đơn vị ghi vào .sdlc/ bị loại với lý do, lần chạy tiếp tục với đơn vị kế', async () => {
    const f = await fixture();
    const deps = f.deps((cwd) => {
      writeIn(cwd, { '.sdlc/hack.yaml': 'a: 1\n', 'docs/BRD/x.vi.md': NEW_DOC });
      return { lines: [say('<<unit-done: Hỏng>>'), RESULT()] };
    });
    const started = await startRun(deps, f.project, actor, { stage: 1, agentType: 'compose' });
    if (!started.ok) throw new Error(started.error.code);
    const final = await started.value.done;
    expect(final.outcome).toBe('completed');
    expect(final.costNote).toBe('subscription');
    expect(final.units).toMatchObject([
      {
        name: 'Hỏng',
        status: 'rejected',
        files: ['.sdlc/hack.yaml', 'docs/BRD/x.vi.md'],
        rejectReason: 'ERR-PRJ-05',
      },
    ]);
    expect(existsSync(join(f.t.repo.root, '.sdlc/hack.yaml'))).toBe(false);
    expect(existsSync(join(f.t.repo.root, 'docs/BRD/x.vi.md'))).toBe(false);
  });

  it('tác tử tự commit lên nhánh chính qua .git dùng chung: lần chạy lỗi ERR-PRJ-05, nhánh trở về như cũ (TSK-113)', async () => {
    const f = await fixture();
    const before = await gitText(f.t.repo.root, ['rev-parse', 'main']);
    const deps = f.deps((cwd) => {
      // Tác tử có shell: commit trong cây phụ rồi đẩy nhánh chính tới commit đó.
      const g = (...a: string[]) =>
        execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@x', ...a], { cwd });
      g('commit', '-q', '--allow-empty', '-m', 'giả hồ sơ ký');
      g('update-ref', 'refs/heads/main', 'HEAD');
      return { lines: [say('Xong.'), RESULT()] };
    });
    const started = await startRun(deps, f.project, actor, { stage: 1, agentType: 'compose' });
    if (!started.ok) throw new Error(started.error.code);
    const final = await started.value.done;
    expect(final).toMatchObject({ outcome: 'error', errorCode: 'ERR-PRJ-05' });
    const log = await gitText(f.t.repo.root, ['log', '--format=%s', 'main']);
    expect(log.ok && log.value).not.toContain('giả hồ sơ ký');
    const after = await gitText(f.t.repo.root, ['rev-parse', 'main~1']);
    // Nhánh chính chỉ thêm commit agent.start, agent.end của lõi.
    expect(before.ok && after.ok && after.value).not.toBe('');
  });

  it('tác tử soạn thứ hai trên cùng giai đoạn trả ERR-AIC-06 (BR-COR-27); dừng giữa chừng không để tệp dở', async () => {
    const f = await fixture();
    const deps = f.deps((cwd) => {
      writeIn(cwd, { 'docs/BRD/do-dang.vi.md': NEW_DOC });
      return { lines: [say('Đang soạn')], hang: true };
    });
    const first = await startRun(deps, f.project, actor, { stage: 1, agentType: 'compose' });
    if (!first.ok) throw new Error(first.error.code);
    const second = await startRun(deps, f.project, actor, { stage: 1, agentType: 'compose' });
    expect(second.ok ? '' : second.error.code).toBe('ERR-AIC-06');
    expect(existsSync(composeLockPath(f.paths.worktreesDir, 'SDLC-STUDIO', 1))).toBe(true);

    // Đợi phiên ghi tệp rồi mới dừng.
    const dir = join(f.paths.worktreesDir, 'SDLC-STUDIO', first.value.run.runId);
    for (let i = 0; i < 100 && !existsSync(join(dir, 'docs/BRD/do-dang.vi.md')); i++) {
      await new Promise((r) => setTimeout(r, 10));
    }
    expect(stopRun(f.manager, viewer, first.value.run.runId).ok).toBe(false);
    expect(stopRun(f.manager, actor, first.value.run.runId).ok).toBe(true);
    const final = await first.value.done;
    expect(final.outcome).toBe('stopped');
    expect(final.units).toEqual([]);
    expect(existsSync(join(f.t.repo.root, 'docs/BRD/do-dang.vi.md'))).toBe(false);
    expect(existsSync(dir)).toBe(false);
    const status = await gitText(f.t.repo.root, ['status', '--porcelain']);
    expect(status).toEqual({ ok: true, value: '' });
    expect(stopRun(f.manager, actor, first.value.run.runId).ok).toBe(false);
  });

  it('chưa cấu hình kết nối: ERR-AIC-01; mô hình ngoài danh sách: ERR-AIC-04; giai đoạn chưa mở: ERR-GAT-01', async () => {
    const f = await fixture(
      {},
      { agentModels: [{ stage: 1, agentType: 'compose', model: 'x-model' }] },
    );
    const deps = f.deps(() => ({ lines: [RESULT()] }));
    const bad = await startRun(deps, f.project, actor, { stage: 1, agentType: 'compose' });
    expect(bad.ok ? '' : bad.error.code).toBe('ERR-AIC-04');
    const closed = await startRun(
      { ...deps, registry: [{ ...COMPOSE, stages: [2] }] },
      { ...f.project, project: { ...f.project.project, agentModels: [] } },
      actor,
      { stage: 2, agentType: 'compose' },
    );
    expect(closed.ok ? '' : closed.error.code).toBe('ERR-GAT-01');
    expect(closed.ok ? undefined : closed.error.params['missingGates']).toBe('1');
    const noConn = await startRun(
      { ...deps, paths: { ...f.paths, config: join(f.paths.root, 'khong-co.yaml') } },
      f.project,
      actor,
      { stage: 1, agentType: 'compose' },
    );
    expect(noConn.ok ? '' : noConn.error.code).toBe('ERR-AIC-01');
    const denied = await startRun(deps, f.project, viewer, { stage: 1, agentType: 'compose' });
    expect(denied.ok ? '' : denied.error.code).toBe('ERR-PRJ-05');
  });

  it('báo stalled khi không có diễn biến; phát lại từ seq', async () => {
    const manager = new RunManager({
      clock: { now: () => new Date('2026-11-30T08:00:00Z') },
      stallMs: 20,
    });
    const h = manager.register({
      runId: 'R20261130-080000-aaaa',
      projectCode: 'A',
      stage: 1,
      agentType: 'compose',
      compose: true,
    });
    h.emit('step', 'Read');
    await new Promise((r) => setTimeout(r, 60));
    h.emit('step', 'Write');
    const sub = manager.subscribe('R20261130-080000-aaaa', 1, () => {});
    expect(sub?.replay.map((e) => e.kind)).toContain('stalled');
    expect(sub?.replay[0]?.seq).toBe(2);
    h.end('completed');
    expect(manager.isActive('R20261130-080000-aaaa')).toBe(false);
    expect(manager.subscribe('R20261130-080000-aaaa', 0, () => {})?.ended).toBe(true);
  });

  it('DEF-P4-050: đơn vị đã xử lý hiện ngay trên bản ghi đang chạy; kết thúc thì đọc bản ghi', () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-30T08:00:00Z') } });
    const runId = 'R20261130-080000-bbbb';
    const h = manager.register({
      runId,
      projectCode: 'A',
      stage: 1,
      agentType: 'compose',
      compose: true,
    });
    const run = {
      runId,
      stage: 1,
      agentType: 'compose',
      model: 'm',
      connectionMode: 'subscription' as const,
      startedBy: 'huy',
      startedAt: '2026-11-30T08:00:00Z',
      outcome: 'running' as const,
      units: [],
    };
    expect(manager.withLiveUnits(run)).toBe(run);
    const unit = {
      name: 'brd',
      status: 'committed' as const,
      files: ['docs/BRD/a.vi.md'],
      commit: 'a'.repeat(40),
    };
    h.addUnit(unit);
    expect(manager.liveUnits(runId)).toEqual([unit]);
    expect(manager.withLiveUnits(run).units).toEqual([unit]);
    // Bản ghi đã kết thúc giữ nguyên đơn vị của nó.
    const ended = { ...run, outcome: 'completed' as const };
    expect(manager.withLiveUnits(ended)).toBe(ended);
    h.end('completed');
    expect(manager.liveUnits(runId)).toBeUndefined();
    expect(manager.withLiveUnits(run)).toBe(run);
  });
});

describe('tác tử tự commit trên nhánh riêng (TSK-127)', () => {
  const OWN: AgentDefinition = {
    agentType: 'code',
    stages: [1],
    compose: false,
    skill: '# Skill code\n',
    writeDirs: ['src'],
    allowedTools: ['Read', 'Write', 'Bash(git commit:*)'],
    inputs: () => Promise.resolve(ok([])),
    ownBranch: (ctx) => `tsk/${ctx.target ?? ''}`,
    finish: () =>
      Promise.resolve(
        ok([{ name: 'abc1234', status: 'rejected', files: [], rejectDetail: 'thiếu Refs' }]),
      ),
  };

  it('commit của tác tử ở lại nhánh tsk/<mã> với tác giả là người giao; cây phụ được giữ và dùng lại', async () => {
    const f = await fixture();
    const mainBefore = await gitText(f.t.repo.root, ['rev-parse', 'main']);
    const deps = f.deps(
      (cwd, n, command) => {
        writeIn(cwd, { [`src/a${n}.ts`]: `export const a = ${n};\n` });
        execFileSync('git', ['add', '-A'], { cwd });
        execFileSync('git', ['commit', '-q', '-m', `TSK-001: bước ${n}\n\nRefs: FR-AB-01`], {
          cwd,
          env: { ...process.env, ...command.env },
        });
        return { lines: [say('<<unit-done: bước>>'), RESULT()] };
      },
      { registry: [OWN] },
    );
    const first = await startRun(deps, f.project, actor, {
      stage: 1,
      agentType: 'code',
      target: 'TSK-001',
    });
    if (!first.ok) throw new Error(first.error.code);
    const again = await startRun(deps, f.project, actor, {
      stage: 1,
      agentType: 'code',
      target: 'TSK-001',
    });
    expect(again).toMatchObject({ ok: false, error: { code: 'ERR-AIC-06' } });
    const final = await first.value.done;
    expect(final).toMatchObject({
      outcome: 'completed',
      units: [{ name: 'abc1234', status: 'rejected', rejectDetail: 'thiếu Refs' }],
    });
    const dir = join(f.paths.worktreesDir, 'SDLC-STUDIO', 'tsk-TSK-001');
    expect(existsSync(dir)).toBe(true);
    const second = await startRun(deps, f.project, actor, {
      stage: 1,
      agentType: 'code',
      target: 'TSK-001',
    });
    if (!second.ok) throw new Error(second.error.code);
    expect((await second.value.done).outcome).toBe('completed');
    const log = await gitText(f.t.repo.root, ['log', '--format=%s|%an', 'main..tsk/TSK-001']);
    expect(log.ok && log.value.split('\n')).toEqual([
      `TSK-001: bước 1|${actor.displayName}`,
      `TSK-001: bước 0|${actor.displayName}`,
    ]);
    const onMain = await gitText(f.t.repo.root, [
      'log',
      '--format=%s',
      `${mainBefore.ok ? mainBefore.value : ''}..main`,
    ]);
    expect(onMain.ok && onMain.value).not.toContain('TSK-001: bước');
  });
});
