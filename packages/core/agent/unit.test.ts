import { symlinkSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { runBranch, worktreeAdd, worktreeChanges, worktreeRemove } from '../git/index.js';
import {
  agentFixture,
  COMPOSE,
  TEST_AUTHOR,
  writeIn,
  type AgentFixture,
} from './__fixtures__/run-sample.js';
import { commitUnit, outOfScope, revertPaths, UNIT_MAX_BYTES } from './unit.js';

const fixtures: AgentFixture[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) f.dispose();
});

describe('commitUnit (TSK-054 bước 2)', () => {
  it('phạm vi ghi: ngoài thư mục, .sdlc, liên kết tượng trưng, quá 2 MB đều bị loại', async () => {
    const f = await agentFixture();
    fixtures.push(f);
    const dir = join(f.paths.worktreesDir, 'A', 'R20261130-080000-unit');
    const wt = await worktreeAdd(f.t.repo, dir, runBranch('R20261130-080000-unit'));
    if (!wt.ok) throw new Error(wt.error.code);
    writeIn(dir, {
      'docs/BRD/ok.vi.md': '# A\n',
      'docs/SRS/ngoai.vi.md': '# B\n',
      '.sdlc/x.yaml': 'a: 1\n',
      'docs/BRD/lon.bin': 'x'.repeat(UNIT_MAX_BYTES + 1),
    });
    symlinkSync(join(dir, 'docs/BRD/ok.vi.md'), join(dir, 'docs/BRD/lien-ket.md'));
    const changes = await worktreeChanges(dir);
    if (!changes.ok) throw new Error(changes.error.code);
    expect(outOfScope(COMPOSE, dir, changes.value)).toEqual([
      '.sdlc/x.yaml',
      'docs/BRD/lien-ket.md',
      'docs/BRD/lon.bin',
      'docs/SRS/ngoai.vi.md',
    ]);
    await worktreeRemove(f.t.repo, wt.value);
  });

  it('tệp Markdown hỏng cấu trúc bị loại với mã của bộ đọc, thay đổi bị bỏ', async () => {
    const f = await agentFixture();
    fixtures.push(f);
    const dir = join(f.paths.worktreesDir, 'A', 'R20261130-080000-hong');
    const wt = await worktreeAdd(f.t.repo, dir, runBranch('R20261130-080000-hong'));
    if (!wt.ok) throw new Error(wt.error.code);
    writeIn(dir, { 'docs/BRD/hong.vi.md': '---\nsdlc: [\n---\n# A\n' });
    const r = await commitUnit(
      { repo: f.t.repo, dir, def: COMPOSE, runId: 'R20261130-080000-hong', author: TEST_AUTHOR },
      'Hỏng',
    );
    expect(r.ok && r.value?.unit).toMatchObject({
      name: 'Hỏng',
      status: 'rejected',
      files: ['docs/BRD/hong.vi.md'],
      rejectReason: 'ERR-TRC-01',
    });
    // Chi tiết nêu tệp sai (test Windows Pha 2).
    expect(r.ok && r.value?.unit.rejectDetail).toMatch(/^file: docs\/BRD\/hong\.vi\.md/);
    expect((await worktreeChanges(dir)).ok && (await worktreeChanges(dir))).toEqual({
      ok: true,
      value: [],
    });
    await worktreeRemove(f.t.repo, wt.value);
  });

  it('DEF-P4-008: beforeUnit hoàn nguyên phần ngoài phạm vi thì commit phần còn lại kèm cảnh báo; không còn gì thì loại', async () => {
    const f = await agentFixture();
    fixtures.push(f);
    const dir = join(f.paths.worktreesDir, 'A', 'R20261130-080000-mot');
    const wt = await worktreeAdd(f.t.repo, dir, runBranch('R20261130-080000-mot'));
    if (!wt.ok) throw new Error(wt.error.code);
    const ctx = (drop: string[]) => ({
      repo: f.t.repo,
      dir,
      def: COMPOSE,
      runId: 'R20261130-080000-mot',
      author: TEST_AUTHOR,
      prepare: async () => {
        const r = await revertPaths(dir, drop);
        return r.ok
          ? { ok: true as const, value: { code: 'ERR-S2-03', detail: drop.join(', ') } }
          : r;
      },
    });
    writeIn(dir, { 'docs/BRD/giu.txt': '# Giữ\n', 'docs/BRD/bo.txt': '# Bỏ\n' });
    const r = await commitUnit(ctx(['docs/BRD/bo.txt']), 'Một phần');
    expect(r.ok && r.value?.unit).toMatchObject({
      status: 'committed',
      files: ['docs/BRD/giu.txt'],
      warning: 'ERR-S2-03',
      warningDetail: 'docs/BRD/bo.txt',
    });
    writeIn(dir, { 'docs/BRD/bo.txt': '# Bỏ\n' });
    const all = await commitUnit(ctx(['docs/BRD/bo.txt']), 'Hết');
    expect(all.ok && all.value?.unit).toMatchObject({
      status: 'rejected',
      files: ['docs/BRD/bo.txt'],
      rejectReason: 'ERR-S2-03',
    });
    await worktreeRemove(f.t.repo, wt.value);
  });
});
