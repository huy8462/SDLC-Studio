/** Hướng dẫn sử dụng: mục UG, độ phủ SCR và ERR (TSK-171; mục 5.3 của DDD-08; BR-S8-24). */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { SRS_DOC, SRS_PATH, UG_DOC, UG_PATH, author, s8Fixture } from './__fixtures__/repo.js';
import {
  getUgCoverage,
  listUgItems,
  parseErrorHelp,
  parseUgItems,
  srsFacts,
  ugCoverage,
} from './ug.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

describe('mục UG', () => {
  it('đọc thuộc tính, bước, SCR của bước và ảnh', () => {
    const [item] = parseUgItems(UG_PATH, UG_DOC);
    expect(item).toMatchObject({
      code: 'UG-01',
      title: 'Đăng nhập',
      guide: 'nguoi-soan',
      ucs: ['UC-01'],
      roles: ['Người soạn'],
      purpose: 'Vào hệ thống',
      scrs: ['SCR-01', 'SCR-02'],
      frs: ['FR-01'],
    });
    expect(item?.steps.map((s) => [s.no, s.scrs, s.image])).toEqual([
      [1, ['SCR-01'], 'images/REL-0.1.0/vi/UG-01-1.png'],
      [2, ['SCR-02'], 'images/REL-0.1.0/vi/UG-01-2.png'],
    ]);
    expect(parseErrorHelp(UG_PATH, UG_DOC)).toMatchObject([
      { err: 'ERR-A-01', message: 'Mật khẩu không đúng', cause: 'Gõ sai', fix: 'Gõ lại', ug: '' },
    ]);
  });

  it('SRS: SCR của pha hiện tại, ERR hiển thị cho người dùng cuối', () => {
    const facts = srsFacts([SRS_DOC], 1);
    expect(facts.screens.map((s) => s.code)).toEqual(['SCR-01', 'SCR-02', 'SCR-03']);
    expect(facts.allScreens).toContain('SCR-09');
    expect(facts.errors.map((e) => e.code)).toEqual(['ERR-A-01', 'ERR-A-02']);
  });
});

describe('độ phủ (BR-S8-24)', () => {
  it('3 SCR, 2 SCR có bước dẫn tới: missingScreens có 1; ERR thiếu dòng xử lý lỗi', async () => {
    const { opened } = await s8Fixture(repos, { [SRS_PATH]: SRS_DOC, [UG_PATH]: UG_DOC });
    const r = await getUgCoverage(opened, author);
    if (!r.ok) throw new Error(r.error.code);
    expect(r.value.missingScreens).toEqual(['SCR-03']);
    expect(r.value.missingErrors).toEqual(['ERR-A-02']);
    expect(r.value.errorHelp).toHaveLength(1);
    expect(r.value.itemIssues).toEqual([]);
    const items = await listUgItems(opened, author);
    expect(items.ok && items.value.map((i) => i.code)).toEqual(['UG-01']);
  });

  it('dòng xử lý lỗi thiếu cách xử lý, ERR hai dòng, mục dẫn tới SCR không còn trong SRS', () => {
    const doc = UG_DOC.replace('| SCR-01, FR-01 |', '| SCR-01, SCR-77, FR-01 |').replace(
      '| ERR-A-01 | Mật khẩu không đúng | Gõ sai | Gõ lại |',
      '| ERR-A-01 | Mật khẩu không đúng | Gõ sai | Gõ lại |\n| ERR-A-01 | Mật khẩu không đúng | Gõ sai | |\n| ERR-A-02 | Phiên đã hết hạn | Để lâu | |',
    );
    const c = ugCoverage(
      parseUgItems(UG_PATH, doc),
      parseErrorHelp(UG_PATH, doc),
      srsFacts([SRS_DOC], 1),
    );
    expect(c.missingErrors).toEqual(['ERR-A-01', 'ERR-A-02']);
    expect(c.itemIssues.map((i) => i.message)).toEqual([
      'ERR-A-01: có 2 dòng trong bảng xử lý lỗi',
      'UG-01: SCR-77 không còn trong SRS',
    ]);
  });
});
