/** Tác tử của giai đoạn 8 (TSK-170, 171, 173, 174; mục 2.3 của DDD-08): điều kiện trước, kiểm đơn vị. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { REVIEW_DEFINITION } from '@sdlc-studio/core/agent';
import { defaultGates, type GateConfig } from '@sdlc-studio/core/project';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { OPS_DOC, OPS_NO_ROLLBACK, OPS_PATH, release, s8Fixture } from './__fixtures__/repo.js';
import {
  gate6Signed,
  readSkill,
  S8_AGENTS,
  S8_COMPOSE_OPS,
  S8_COMPOSE_UG,
  S8_RELEASE_NOTES,
  S8_REVIEW_DEFINITION,
  S8_SKILLS,
} from './agents.js';

const repos: TempRepo[] = [];
const dirs: string[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function tree(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 's8-unit-'));
  dirs.push(dir);
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  return dir;
}

const ctxOf = async (
  files: Record<string, string>,
  target?: string,
  gates?: readonly GateConfig[],
) => {
  const { opened } = await s8Fixture(repos, files, gates ? { gates } : {});
  return {
    repo: opened.repo,
    commit: 'HEAD',
    project: opened.project.value,
    ...(target ? { target } : {}),
  } as never;
};

describe('định nghĩa tác tử', () => {
  it('bốn tác tử, ghi đúng thư mục, skill đọc được', () => {
    expect(S8_AGENTS.map((a) => a.agentType)).toEqual([
      'compose-ops',
      'compose-ug',
      'release-notes',
      'review',
    ]);
    expect(S8_COMPOSE_OPS.writeDirs).toEqual(['docs/OPS']);
    expect(S8_COMPOSE_UG.writeDirs).toEqual(['docs/UG']);
    expect(S8_RELEASE_NOTES.writeDirs).toEqual(['docs/OPS/release-notes']);
    expect(S8_REVIEW_DEFINITION.stages).toEqual([8]);
    expect(S8_REVIEW_DEFINITION.agentType).toBe(REVIEW_DEFINITION.agentType);
    for (const s of S8_SKILLS) expect(readSkill(s).length).toBeGreaterThan(200);
  });

  it('hai tác tử soạn cần cổng 6 Đã ký (ERR-GAT-01); cổng 6 không bắt buộc thì chạy được', async () => {
    const r = await gate6Signed(await ctxOf({}));
    expect(!r.ok && r.error).toMatchObject({ code: 'ERR-GAT-01', params: { gate: 6 } });
    const optional = defaultGates().map((g) => (g.gate === 6 ? { ...g, required: false } : g));
    expect((await gate6Signed(await ctxOf({}, undefined, optional))).ok).toBe(true);
  });

  it('compose-ops: đơn vị có mục thao tác thiếu bước quay lui bị loại (ERR-S8-08)', async () => {
    const ctx = await ctxOf({});
    const bad = await S8_COMPOSE_OPS.beforeUnit?.(tree({ [OPS_PATH]: OPS_NO_ROLLBACK }), 'u', ctx);
    expect(bad && !bad.ok && bad.error.code).toBe('ERR-S8-08');
    const good = await S8_COMPOSE_OPS.beforeUnit?.(tree({ [OPS_PATH]: OPS_DOC }), 'u', ctx);
    expect(good?.ok).toBe(true);
  });

  it('release-notes: chưa có REL thì ERR-S8-07; đơn vị thiếu mã bị loại', async () => {
    const none = await S8_RELEASE_NOTES.precondition?.(await ctxOf({}, 'REL-0.1.0'));
    expect(none && !none.ok && none.error.code).toBe('ERR-S8-07');
    const ctx = await ctxOf(
      {
        '.sdlc/stages/S7/releases/REL-0.1.0.yaml': release(
          'REL-0.1.0',
          'b1',
          ['FR-01', 'FR-02'],
          ['DEF-001'],
        ),
      },
      'REL-0.1.0',
    );
    expect((await S8_RELEASE_NOTES.precondition?.(ctx))?.ok).toBe(true);
    const unit = tree({
      'docs/OPS/release-notes/REL-0.1.0.vi.md': 'FR-01, FR-02, DEF-001',
      'docs/OPS/release-notes/REL-0.1.0.en.md': 'FR-01, DEF-001',
    });
    const r = await S8_RELEASE_NOTES.beforeUnit?.(unit, 'u', ctx);
    expect(r && !r.ok && r.error.params).toMatchObject({ missing: 'FR-02' });
  });
});
