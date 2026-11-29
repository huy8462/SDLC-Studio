import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText, readFileAt } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { allocateCode } from './codes.js';
import { annotateLastCell, retireItem } from './retire.js';
import { SAMPLE_DOC, SAMPLE_PATH } from './sample-doc.js';
import { loadDocument } from './store.js';

const ACTOR = { name: 'Trần Thị Soạn', email: 'soan@example.invalid' };

describe('retireItem (FR-DOC-06, BR-COR-05)', () => {
  let t: TempRepo;
  const status = async (code: string): Promise<[string, string | undefined]> => {
    const doc = await loadDocument({ repo: t.repo, commit: 'HEAD' }, 'SRS-01', 'vi');
    const d = doc.ok ? doc.value.file.parsed.declarations.find((x) => x.code === code) : undefined;
    return [d?.status ?? 'missing', d?.reason];
  };
  const count = async (): Promise<number> => {
    const n = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    return n.ok ? Number(n.value) : -1;
  };

  beforeEach(async () => {
    t = await createTempRepo();
    await t.write({ [SAMPLE_PATH]: SAMPLE_DOC });
  });
  afterEach(() => t.dispose());

  it('BR-COR-05: mục bị bỏ vẫn còn trong tệp với ghi chú, và mã không được cấp lại', async () => {
    const retired = await retireItem(t.repo, ACTOR, 'FR-PRJ-02', 'gộp vào FR-PRJ-01');
    expect(retired.ok && retired.value.created).toBe(true);
    expect(await count()).toBe(2);
    const file = await readFileAt(t.repo, 'HEAD', SAMPLE_PATH);
    expect(file.ok && file.value.content).toBe(
      SAMPLE_DOC.replace(
        '| FR-PRJ-02 | Sửa dự án | BRQ-COR-22 |',
        '| FR-PRJ-02 | Sửa dự án | BRQ-COR-22; Không áp dụng: gộp vào FR-PRJ-01 |',
      ),
    );
    expect(await status('FR-PRJ-02')).toEqual(['not_applicable', 'gộp vào FR-PRJ-01']);
    const next = await allocateCode(t.repo, ACTOR, 'FR-PRJ');
    expect(next.ok && next.value.code).toBe('FR-PRJ-03');
    const action = await gitText(t.repo.root, [
      'log',
      '-2',
      '--format=%an|%(trailers:key=Sdlc-Action,valueonly,separator=)',
    ]);
    expect(action.ok && action.value.split('\n')).toEqual([
      `${ACTOR.name}|code.allocate`,
      `${ACTOR.name}|document.retire`,
    ]);
  });

  it('BR-COR-05: bỏ mục khai báo bằng sdlc:item ghi status=na kèm lý do vào chỉ thị', async () => {
    const retired = await retireItem(t.repo, ACTOR, 'UC-1.1', 'không còn "dùng"');
    expect(retired.ok).toBe(true);
    const file = await readFileAt(t.repo, 'HEAD', SAMPLE_PATH);
    expect(file.ok && file.value.content).toContain(
      `<!-- sdlc:item code=UC-1.1 status=na reason="không còn 'dùng'" -->\n### UC-1.1. Tạo dự án`,
    );
    expect(await status('UC-1.1')).toEqual(['not_applicable', "không còn 'dùng'"]);
    const next = await allocateCode(t.repo, ACTOR, 'UC-1');
    expect(next.ok && next.value.code).toBe('UC-1.2');
  });

  it('thiếu lý do trả ERR-DOC-04 và không commit', async () => {
    for (const reason of ['', '   ', '\n']) {
      const r = await retireItem(t.repo, ACTOR, 'FR-PRJ-02', reason);
      expect(!r.ok && r.error.code).toBe('ERR-DOC-04');
    }
    expect(await count()).toBe(1);
    expect(await status('FR-PRJ-02')).toEqual(['active', undefined]);
  });

  it('mã không có trả SYS-03; bỏ lần hai không tạo commit', async () => {
    const none = await retireItem(t.repo, ACTOR, 'FR-PRJ-09', 'lý do');
    expect(!none.ok && none.error.code).toBe('SYS-03');
    await retireItem(t.repo, ACTOR, 'FR-PRJ-01', 'lý do');
    const again = await retireItem(t.repo, ACTOR, 'FR-PRJ-01', 'lý do khác');
    expect(again.ok && again.value.created).toBe(false);
    expect(await count()).toBe(2);
  });

  it('annotateLastCell giữ các ô khác, xử lý ô trống và dấu | đã thoát', () => {
    expect(annotateLastCell('| A | B |  |', 'N: x')).toBe('| A | B | N: x |');
    expect(annotateLastCell('| A | b \\| c |', 'N: x')).toBe('| A | b \\| c; N: x |');
    expect(annotateLastCell('| A | B', 'N: x')).toBe('| A | B; N: x');
  });
});
