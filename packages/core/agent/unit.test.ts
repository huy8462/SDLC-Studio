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
import { commitUnit, outOfScope, UNIT_MAX_BYTES } from './unit.js';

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
});
