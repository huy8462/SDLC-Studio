/**
 * Release notes và mục cần cập nhật theo REL (TSK-173; mục 5.5, 5.6 của DDD-08; FR-S8-10, FR-S8-11;
 * BR-S8-25).
 */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  OPS_DOC,
  OPS_PATH,
  SRS_DOC,
  SRS_PATH,
  TSD_DOC,
  UG_DOC,
  UG_PATH,
  author,
  release,
  s8Fixture,
  viewer,
} from './__fixtures__/repo.js';
import { readReleases, releasePath } from './s7-data.js';
import {
  checkReleaseNotesUnit,
  getReleaseNotes,
  releaseNotesGaps,
  releaseNotesPrecondition,
} from './release-notes.js';
import { listUpdateItems, releaseUpdatesHook, resolveUpdateItem } from './updates.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const REL_FILE = '.sdlc/stages/S7/releases/REL-0.1.0.yaml';
const FR = ['FR-01', 'FR-02', 'FR-03', 'FR-04', 'FR-05'];
const DEF = ['DEF-001', 'DEF-002', 'DEF-003'];

describe('release notes (BR-S8-25)', () => {
  it('5 FR, 3 DEF; văn bản nêu 5 FR, 2 DEF thì thiếu 1 mã', () => {
    const text = `${FR.join(', ')}; sửa DEF-001 và DEF-002.`;
    expect(releaseNotesGaps(text, { frCodes: FR, defCodes: DEF })).toEqual(['DEF-003']);
    expect(releaseNotesGaps(`${text} DEF-003`, { frCodes: FR, defCodes: DEF })).toEqual([]);
  });

  it('chưa có REL nào: ERR-S8-07; REL không có: SYS-02', async () => {
    const { opened } = await s8Fixture(repos);
    const none = await releaseNotesPrecondition(opened.repo, 'HEAD', 'REL-0.1.0');
    expect(!none.ok && none.error.code).toBe('ERR-S8-07');
    const { opened: o2 } = await s8Fixture(repos, {
      [REL_FILE]: release('REL-0.1.0', 'b1', FR, DEF),
    });
    const h2 = 'HEAD';
    const missing = await releaseNotesPrecondition(o2.repo, h2, 'REL-9.9.9');
    expect(!missing.ok && missing.error).toMatchObject({
      code: 'SYS-02',
      params: { field: 'rel' },
    });
    expect((await releaseNotesPrecondition(o2.repo, h2, 'REL-0.1.0')).ok).toBe(true);
  });

  it('đơn vị của tác tử: mỗi ngôn ngữ một tệp, đủ mã; getReleaseNotes nêu mã thiếu', async () => {
    const rel = { code: 'REL-0.1.0', frCodes: FR, defCodes: DEF };
    const full = `# RN\n\n${FR.join(', ')}, ${DEF.join(', ')}\n`;
    const { opened, t } = await s8Fixture(repos, {
      [REL_FILE]: release('REL-0.1.0', 'b1', FR, DEF),
      'docs/OPS/release-notes/REL-0.1.0.vi.md': full,
      'docs/OPS/release-notes/REL-0.1.0.en.md': `# RN\n\n${FR.join(', ')}, DEF-001\n`,
    });
    const unit = await checkReleaseNotesUnit(t.repo.root, rel);
    expect(!unit.ok && unit.error).toMatchObject({
      code: 'SYS-02',
      params: { file: 'docs/OPS/release-notes/REL-0.1.0.en.md', missing: 'DEF-002, DEF-003' },
    });
    expect((await checkReleaseNotesUnit(t.repo.root, rel, ['vi'])).ok).toBe(true);
    const vi = await getReleaseNotes(opened, viewer, 'REL-0.1.0');
    expect(vi.ok && vi.value).toMatchObject({
      language: 'vi',
      frCodes: FR,
      defCodes: DEF,
      missing: [],
    });
    const en = await getReleaseNotes(opened, viewer, 'REL-0.1.0', 'en');
    expect(en.ok && en.value.missing).toEqual(['DEF-002', 'DEF-003']);
    const none = await getReleaseNotes(opened, viewer, 'REL-0.1.0', 'fr');
    expect(none.ok && none.value.language).toBe('vi');
  });
});

describe('mục cần cập nhật theo REL (FR-S8-11)', () => {
  it('REL đầu: danh sách rỗng; REL sau đổi SCR, CMP thì mục UG, OPS liên quan ở Chờ', async () => {
    const { ctx, opened, t } = await s8Fixture(repos, {
      [SRS_PATH]: SRS_DOC,
      [UG_PATH]: UG_DOC,
      [OPS_PATH]: OPS_DOC,
      'docs/TSD/TSD.vi.md': TSD_DOC,
    });
    const hook = releaseUpdatesHook(opened.project.value);
    // Như `createRelease` của giai đoạn 7: tệp REL và danh sách mục cần cập nhật trong một commit.
    const createRel = async (version: string, build: string, frCodes: string[]) => {
      const code = `REL-${version}`;
      const previous = await readReleases(opened.repo, 'HEAD');
      if (!previous.ok) return previous;
      const rel = { code, build, frCodes, status: 'planned' };
      const extra = await hook(opened.repo, 'HEAD', rel, previous.value);
      if (!extra.ok) return extra;
      await t.write({
        [releasePath(code)]: release(code, build, frCodes),
        ...Object.fromEntries(extra.value.map((f) => [f.path, f.content])),
      });
      return extra;
    };
    const r1 = await createRel('0.1.0', 'b1', ['FR-01']);
    expect(r1.ok).toBe(true);
    const first = await listUpdateItems(opened, author, 'REL-0.1.0');
    expect(first.ok && first.value).toEqual([]);

    // SCR-02 đổi khai báo trong SRS; REL mới có FR-02 (gán CMP-02 trong TSD).
    await t.write({
      [SRS_PATH]: SRS_DOC.replace('| SCR-02 | Trang chính |', '| SCR-02 | Trang chủ |'),
    });
    const r2 = await createRel('0.2.0', 'b2', ['FR-03']);
    expect(r2.ok).toBe(true);
    const items = await listUpdateItems(opened, author, 'REL-0.2.0');
    expect(items.ok && items.value.map((i) => [i.target, i.cause, i.status])).toEqual([
      ['UG-01', ['SCR-02'], 'pending'],
    ]);
    const r3 = await createRel('0.3.0', 'b3', ['FR-02']);
    expect(r3.ok).toBe(true);
    const ops3 = await listUpdateItems(opened, author, 'REL-0.3.0');
    expect(ops3.ok && ops3.value.map((i) => [i.target, i.cause])).toEqual([
      ['UG-01', ['SCR-02']], // SCR-02 liên kết lên FR-02 trong SRS
      ['OPS-01', ['CMP-02']],
    ]);

    // Đã cập nhật chỉ nhận khi nội dung mục đổi; không cần đổi cần lý do 5 đến 500 ký tự.
    const same = await resolveUpdateItem(ctx, opened, author, 'REL-0.2.0', 'UG-01', {
      status: 'updated',
    });
    expect(!same.ok && same.error.params).toMatchObject({ field: 'status' });
    const short = await resolveUpdateItem(ctx, opened, author, 'REL-0.2.0', 'UG-01', {
      status: 'no_change',
      noChangeReason: 'ok',
    });
    expect(!short.ok && short.error.params).toMatchObject({ field: 'noChangeReason' });
    await t.write({ [UG_PATH]: UG_DOC.replace('Xem trang chính', 'Xem trang chủ') });
    const done = await resolveUpdateItem(ctx, opened, author, 'REL-0.2.0', 'UG-01', {
      status: 'updated',
    });
    expect(done.ok && done.value.status).toBe('updated');
    const nc = await resolveUpdateItem(ctx, opened, author, 'REL-0.3.0', 'OPS-01', {
      status: 'no_change',
      noChangeReason: 'Không đổi cách khởi động',
    });
    expect(nc.ok && nc.value).toMatchObject({
      status: 'no_change',
      noChangeReason: 'Không đổi cách khởi động',
    });
    const unknown = await resolveUpdateItem(ctx, opened, author, 'REL-0.2.0', 'UG-09', {
      status: 'updated',
    });
    expect(!unknown.ok && unknown.error.code).toBe('SYS-03');
    const denied = await resolveUpdateItem(ctx, opened, viewer, 'REL-0.2.0', 'UG-01', {
      status: 'updated',
    });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
  });
});
