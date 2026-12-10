/** Gói bằng chứng 9 thành phần (TSK-165; mục 5.5 của DDD-07; FR-S7-12). */
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { strFromU8, unzipSync } from 'fflate';
import { ok } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { author, ops, s7Fixture, viewer } from './__fixtures__/repo.js';
import { saveChecklistItem } from './checklist.js';
import { addRollbackDrill } from './drills.js';
import { buildEvidencePack, downloadEvidencePack, getEvidencePack } from './evidence-pack.js';
import { formatS7, s7Path } from './store.js';

const repos: TempRepo[] = [];
const dirs: string[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const FILES = {
  [s7Path.release('REL-0.1.0')]: formatS7.release({
    code: 'REL-0.1.0',
    build: 'b1',
    frCodes: ['FR-S7-1'],
    defCodes: ['DEF-001'],
    status: 'planned',
  }),
  [s7Path.perf('b1')]: formatS7.perf([
    {
      nfr: 'NFR-09',
      scenario: 'docs/RELEASE/perf/NFR-09.js',
      build: 'b1',
      environment: 'SIT',
      sizing: '',
      metric: 'http_req_duration.p(95)',
      comparator: 'lte',
      threshold: '2000',
      measured: '1800',
      passed: true,
      at: '2026-12-02T09:00:00Z',
    },
  ]),
  'docs/TEST/bien-ban-nghiem-thu.vi.md': '---\nbuild: b1\n---\n# Biên bản nghiệm thu\n',
  'docs/RELEASE/bao-cao-bao-mat.vi.md': '# Báo cáo bảo mật\n',
  'docs/RELEASE/rollback.vi.md': '# Kế hoạch rollback\n',
  '.sdlc/stages/S6/defects/DEF-001.yaml': 'code: DEF-001\nstatus: closed\n',
  '.sdlc/stages/S6/defects/DEF-002.yaml': 'code: DEF-002\nstatus: deferred\n',
};
const signed = { gateStatus: async () => ok('signed' as const) };

async function setup() {
  const f = await s7Fixture(repos, FILES);
  const exportsDir = mkdtempSync(join(tmpdir(), 'sdlc xuất '));
  dirs.push(exportsDir);
  const ctx = { ...(f.ctx as object), paths: { exportsDir } } as never;
  return { ...f, ctx };
}

describe('buildEvidencePack (FR-S7-12)', () => {
  it('thiếu biên bản diễn tập: gói vẫn lập, rollback_drill present = false', async () => {
    const { ctx, opened, t } = await setup();
    await saveChecklistItem(ctx, opened, ops, 'REL-0.1.0', 'build', { done: true });
    const r = await buildEvidencePack(ctx, opened, author, 'REL-0.1.0', signed);
    expect(r.ok, JSON.stringify(!r.ok && r.error)).toBe(true);
    if (!r.ok) return;
    expect(r.value.components.map((c) => [c.key, c.present])).toEqual([
      ['scope', true],
      ['signoffs', true],
      ['acceptance', true],
      ['performance', true],
      ['security', true],
      ['open_defects', true],
      ['checklist', true],
      ['rollback_plan', true],
      ['rollback_drill', false],
    ]);
    expect(r.value.commit).toMatch(/^[0-9a-f]{40}$/);
    const got = await getEvidencePack(opened, viewer, 'REL-0.1.0');
    expect(got.ok && got.value).toEqual(r.value);
    const file = await downloadEvidencePack(ctx, opened, viewer, 'REL-0.1.0');
    expect(file.ok).toBe(true);
    if (!file.ok) return;
    expect(createHash('sha256').update(file.value.data).digest('hex')).toBe(r.value.fileHash);
    const zip = unzipSync(file.value.data);
    expect(Object.keys(zip)).toContain('manifest.yaml');
    expect(Object.keys(zip)).toContain('open_defects/DEF-002.yaml');
    expect(Object.keys(zip)).not.toContain('open_defects/DEF-001.yaml');
    expect(strFromU8(zip['scope/REL-0.1.0.yaml'] ?? new Uint8Array())).toContain('FR-S7-1');
    void t;
  });

  it('đủ biên bản diễn tập đạt trên bản build: 9/9; cổng chưa ký thì signoffs thiếu', async () => {
    const { ctx, opened } = await setup();
    await saveChecklistItem(ctx, opened, ops, 'REL-0.1.0', 'build', { done: true });
    await addRollbackDrill(ctx, opened, ops, {
      build: 'b1',
      environment: 'SIT',
      performedBy: 'Vận',
      date: '2026-12-03',
      actualMinutes: 9,
      passed: true,
    });
    const full = await buildEvidencePack(ctx, opened, author, 'REL-0.1.0', signed);
    expect(full.ok && full.value.components.every((c) => c.present)).toBe(true);
    const partial = await buildEvidencePack(ctx, opened, author, 'REL-0.1.0', {
      gateStatus: async (g) => ok(g === 3 ? 'drafting' : 'signed'),
    });
    expect(partial.ok && partial.value.components.find((c) => c.key === 'signoffs')).toEqual({
      key: 'signoffs',
      present: false,
      source: 'Chưa ký: cổng 3',
    });
  });

  it('REL không có SYS-03; chưa lập thì getEvidencePack SYS-03; người xem không lập được', async () => {
    const { ctx, opened } = await setup();
    const none = await buildEvidencePack(ctx, opened, author, 'REL-9.9.9', signed);
    expect(!none.ok && none.error.code).toBe('SYS-03');
    const get = await getEvidencePack(opened, viewer, 'REL-0.1.0');
    expect(!get.ok && get.error.code).toBe('SYS-03');
    const denied = await buildEvidencePack(ctx, opened, viewer, 'REL-0.1.0', signed);
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
  });
});
