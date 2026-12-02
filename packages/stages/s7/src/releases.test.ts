/** Bản phát hành REL (TSK-166; mục 5.6 của DDD-07; BR-S7-24). */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { indexFromFiles } from '@sdlc-studio/core/trace';
import { ok } from '@sdlc-studio/core/kernel';
import { afterEach, describe, expect, it } from 'vitest';

import { author, ops, s7Fixture, security } from './__fixtures__/repo.js';
import {
  compareCode,
  createRelease,
  defaultScope,
  listReleases,
  loadReleaseCodes,
  recordDeployment,
} from './releases.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const task = (code: string, status: string, fr: string[]) =>
  `code: ${code}\nstatus: ${status}\nfrCodes:\n${fr.map((f) => `  - ${f}`).join('\n')}\n`;
const FILES = {
  '.sdlc/stages/S5/tasks/TSK-001.yaml': task('TSK-001', 'accepted', ['FR-S7-10', 'FR-S7-2']),
  '.sdlc/stages/S5/tasks/TSK-002.yaml': task('TSK-002', 'in_progress', ['FR-S7-3']),
  '.sdlc/stages/S5/tasks/TSK-003.yaml': task('TSK-003', 'accepted', ['FR-S7-4']),
  '.sdlc/stages/S6/defects/DEF-001.yaml': 'code: DEF-001\nstatus: closed\n',
  '.sdlc/stages/S6/defects/DEF-002.yaml': 'code: DEF-002\nstatus: fixing\n',
};
const signed = async () => ok('signed' as const);
const drafting = async () => ok('drafting' as const);

describe('createRelease (FR-S7-13)', () => {
  it('REL mới nhận đúng FR của TSK Đã nhận, DEF Đã đóng chưa thuộc REL trước', async () => {
    const { ctx, opened, t } = await s7Fixture(repos, FILES);
    const r1 = await createRelease(ctx, opened, author, { version: '0.1.0', build: 'b1' });
    expect(r1.ok && r1.value).toEqual({
      code: 'REL-0.1.0',
      build: 'b1',
      frCodes: ['FR-S7-2', 'FR-S7-4', 'FR-S7-10'],
      defCodes: ['DEF-001'],
      status: 'planned',
    });
    await t.write({
      '.sdlc/stages/S5/tasks/TSK-002.yaml': task('TSK-002', 'accepted', ['FR-S7-3', 'FR-S7-2']),
    });
    const r2 = await createRelease(ctx, opened, author, { version: '0.2.0', build: 'b2' });
    expect(r2.ok && r2.value).toMatchObject({ frCodes: ['FR-S7-3'] });
    expect(r2.ok && r2.value.defCodes).toBeUndefined();
    const dup = await createRelease(ctx, opened, author, { version: '0.1.0', build: 'b3' });
    expect(!dup.ok && dup.error).toMatchObject({ code: 'SYS-02', params: { field: 'version' } });
    const given = await createRelease(ctx, opened, author, {
      version: '0.3.0',
      build: 'b3',
      frCodes: ['FR-S7-9'],
      defCodes: ['DEF-002'],
    });
    expect(given.ok && given.value).toMatchObject({ frCodes: ['FR-S7-9'], defCodes: ['DEF-002'] });
    const list = await listReleases(opened, security);
    expect(list.ok && list.value.map((r) => r.code)).toEqual([
      'REL-0.1.0',
      'REL-0.2.0',
      'REL-0.3.0',
    ]);
    const denied = await createRelease(ctx, opened, security, { version: '1.0.0', build: 'b' });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
  });

  it('thứ tự mã và phạm vi mặc định là hàm thuần', () => {
    expect(['FR-S7-10', 'FR-S7-2', 'BR-1'].sort(compareCode)).toEqual([
      'BR-1',
      'FR-S7-2',
      'FR-S7-10',
    ]);
    expect(
      defaultScope({ frCodes: ['FR-1', 'FR-2'], defCodes: ['DEF-001'] }, [
        {
          code: 'REL-0.1.0',
          build: 'b',
          frCodes: ['FR-1'],
          defCodes: ['DEF-001'],
          status: 'planned',
        },
      ]),
    ).toEqual({ frCodes: ['FR-2'], defCodes: [] });
  });
});

describe('recordDeployment (FR-S7-19; BR-S7-24)', () => {
  it('cổng 7 chưa ký thì ERR-S7-08; rolledBack đúng thì Đã rollback', async () => {
    const { ctx, opened } = await s7Fixture(repos, FILES);
    await createRelease(ctx, opened, author, { version: '0.1.0', build: 'b1' });
    const input = { deployedAt: '2026-12-03T09:00:00+07:00', success: true, rolledBack: false };
    const early = await recordDeployment(ctx, opened, ops, 'REL-0.1.0', input, {
      gateStatus: drafting,
    });
    expect(!early.ok && early.error.code).toBe('ERR-S7-08');
    const denied = await recordDeployment(ctx, opened, author, 'REL-0.1.0', input, {
      gateStatus: signed,
    });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
    const none = await recordDeployment(ctx, opened, ops, 'REL-9.9.9', input, {
      gateStatus: signed,
    });
    expect(!none.ok && none.error.code).toBe('SYS-03');
    const done = await recordDeployment(
      ctx,
      opened,
      ops,
      'REL-0.1.0',
      { ...input, result: 'Ổn' },
      {
        gateStatus: signed,
      },
    );
    expect(done.ok && done.value).toMatchObject({
      status: 'deployed',
      deployedAt: '2026-12-03T02:00:00Z',
      deployedBy: 'vh',
      result: 'Ổn',
    });
    const back = await recordDeployment(
      ctx,
      opened,
      ops,
      'REL-0.1.0',
      { ...input, rolledBack: true },
      {
        gateStatus: signed,
      },
    );
    expect(back.ok && back.value.status).toBe('rolled_back');
    const again = await recordDeployment(ctx, opened, ops, 'REL-0.1.0', input, {
      gateStatus: signed,
    });
    expect(!again.ok && again.error.code).toBe('ERR-DOC-01');
  });

  it('REL ở Dự kiến ghi thất bại thì Triển khai thất bại', async () => {
    const { ctx, opened } = await s7Fixture(repos, FILES);
    await createRelease(ctx, opened, author, { version: '0.1.0', build: 'b1' });
    const r = await recordDeployment(
      ctx,
      opened,
      ops,
      'REL-0.1.0',
      { deployedAt: '2026-12-03T02:00:00Z', success: false, rolledBack: false },
      { gateStatus: signed },
    );
    expect(r.ok && r.value.status).toBe('failed');
  });
});

describe('loadReleaseCodes: REL là một tầng của truy vết', () => {
  it('khai báo mã REL, liên kết lên FR và DEF', async () => {
    const { ctx, opened, t } = await s7Fixture(repos, FILES);
    await createRelease(ctx, opened, author, { version: '0.1.0', build: 'b1' });
    const loaded = await loadReleaseCodes({ repo: t.repo, commit: 'HEAD' });
    expect(loaded.ok && loaded.value.codes.map((c) => [c.code, c.type, c.line])).toEqual([
      ['REL-0.1.0', 'REL', 1],
    ]);
    expect(loaded.ok && loaded.value.refs.map((r) => `${r.from}>${r.to}`)).toEqual([
      'REL-0.1.0>FR-S7-2',
      'REL-0.1.0>FR-S7-4',
      'REL-0.1.0>FR-S7-10',
      'REL-0.1.0>DEF-001',
    ]);
    const index = indexFromFiles('c', [], 'vi', loaded.ok ? loaded.value : { codes: [], refs: [] });
    expect(index.codes.some((c) => c.code === 'REL-0.1.0')).toBe(true);
  });
});
