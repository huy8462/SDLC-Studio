import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTempRepo } from '../git/temp-repo.js';
import { checkTrace } from './check.js';
import { createFixtureRepo } from './fixture-repo.js';
import { violationCounts } from './summary.js';

describe('checkTrace (FR-TRC-02, FR-TRC-03)', () => {
  let clean: Awaited<ReturnType<typeof createFixtureRepo>>;
  let broken: Awaited<ReturnType<typeof createFixtureRepo>>;
  beforeAll(async () => {
    clean = await createFixtureRepo('clean');
    broken = await createFixtureRepo('broken');
  });
  afterAll(() => {
    clean.dispose();
    broken.dispose();
  });

  it('dự án sạch báo 0 vi phạm và ghi mã commit đầy đủ', async () => {
    const report = await checkTrace({ repo: clean.repo, commit: 'HEAD' });
    expect(report.ok && report.value.violations).toEqual([]);
    expect(report.ok && report.value.commit).toBe(clean.head);
  });

  it('dự án cài 3 lỗi báo đúng 3 vi phạm với đúng loại, mã, tài liệu, mục, dòng', async () => {
    const report = await checkTrace({ repo: broken.repo, commit: broken.head });
    expect(report.ok && report.value.violations).toEqual([
      {
        kind: 'duplicate',
        check: 'CHK-COR-02',
        code: 'FR-PRJ-01',
        docId: 'SRS-01',
        sectionId: '1',
        line: 23,
        message: 'Mã FR-PRJ-01 được khai báo ở hai vị trí: SRS-01 dòng 20 và SRS-01 dòng 23',
      },
      {
        kind: 'dangling',
        check: 'CHK-COR-03',
        code: 'FR-PRJ-99',
        docId: 'SRS-01',
        sectionId: '1',
        line: 15,
        message: 'Tham chiếu tới mã FR-PRJ-99 không có khai báo trong dự án',
      },
      {
        kind: 'orphan',
        check: 'CHK-COR-04',
        code: 'FR-PRJ-04',
        docId: 'SRS-01',
        sectionId: '1',
        line: 24,
        message: 'Mã FR-PRJ-04 (loại FR) thiếu liên kết lên BRQ',
      },
    ]);
    expect(report.ok && violationCounts(report.value)).toEqual({
      bad_format: 0,
      duplicate: 1,
      dangling: 1,
      orphan: 1,
      rule: 0,
      total: 3,
    });
  });

  it('mã sai định dạng của loại ghi ở chỉ thị bị báo CHK-COR-01, không báo thêm mồ côi', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write({
        'docs/SRS/srs-01.vi.md':
          '---\nsdlc: 1\nid: SRS-01\ntype: SRS\nstage: 2\ntitle: T\nlanguage: vi\nversion: "0.1"\n---\n# T\n\n' +
          '<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu |\n|---|---|\n| FR-1 | Thiếu nhóm |\n| BO-01 | Sai loại |\n\n' +
          '<!-- sdlc:table declares=XYZ -->\n| Mã | Nội dung |\n|---|---|\n| XYZ-01 | Loại lạ |\n',
      });
      const report = await checkTrace({ repo: t.repo, commit: head });
      expect(report.ok && report.value.violations.map((v) => [v.kind, v.code, v.line])).toEqual([
        ['bad_format', 'FR-1', 15],
        ['bad_format', 'BO-01', 16],
        ['bad_format', 'XYZ-01', 21],
      ]);
      expect(report.ok && report.value.violations[0]?.message).toBe(
        'Mã "FR-1" không đúng định dạng của loại FR; định dạng mong đợi: FR-[A-Z0-9]{2,4}-\\d{2}',
      );
    } finally {
      t.dispose();
    }
  });

  it('mã Không áp dụng không bị báo mồ côi; BRQ con liên kết lên BRQ cha là đủ', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write({
        'docs/BRD/brd-01.vi.md':
          '---\nsdlc: 1\nid: BRD-01\ntype: BRD\nstage: 1\ntitle: T\nlanguage: vi\nversion: "0.1"\n---\n# T\n\n' +
          '<!-- sdlc:table declares=BO -->\n| Mã | Mục tiêu |\n|---|---|\n| BO-01 | A |\n\n' +
          '<!-- sdlc:table declares=BRQ -->\n| Mã | Yêu cầu | Nguồn | Ghi chú |\n|---|---|---|---|\n' +
          '| BRQ-COR-01 | Cha | BO-01 |  |\n| BRQ-COR-02 | Con | BRQ-COR-01 |  |\n' +
          '| BRQ-COR-03 | Đã bỏ |  | Không áp dụng: trùng BRQ-COR-01 |\n',
      });
      const report = await checkTrace({ repo: t.repo, commit: head });
      expect(report.ok && report.value.violations).toEqual([]);
    } finally {
      t.dispose();
    }
  });

  it('commit không có trả SYS-03; tệp nguồn hỏng trả ERR-TRC-01', async () => {
    const none = await checkTrace({ repo: clean.repo, commit: 'khong-co' });
    expect(!none.ok && none.error.code).toBe('SYS-03');
    const t = await createTempRepo();
    try {
      const head = await t.write({ 'docs/SRS/a.vi.md': '# Thiếu phần đầu\n' });
      const bad = await checkTrace({ repo: t.repo, commit: head });
      expect(!bad.ok && bad.error.code).toBe('ERR-TRC-01');
    } finally {
      t.dispose();
    }
  });
});
