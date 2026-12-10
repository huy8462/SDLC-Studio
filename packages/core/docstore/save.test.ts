import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText, readFileAt } from '../git/index.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '../git/temp-repo.js';
import { err, ok } from '../kernel/index.js';
import { allocateCode } from './codes.js';
import { SAMPLE_DOC, SAMPLE_PATH, SECTION_2 } from './sample-doc.js';
import { replaceLines, saveSection } from './save.js';
import { loadDocument } from './store.js';

const ACTOR = { name: 'Trần Thị Soạn', email: 'soan@example.invalid' };

describe('saveSection (FR-DOC-03)', () => {
  let t: TempRepo;
  let first: string;
  const count = async (): Promise<number> => {
    const n = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    return n.ok ? Number(n.value) : -1;
  };
  const hashOf = async (id: string): Promise<string> => {
    const head = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
    const doc = await loadDocument(
      { repo: t.repo, commit: head.ok ? head.value : '' },
      'SRS-01',
      'vi',
    );
    return (doc.ok && doc.value.sections.find((s) => s.id === id)?.hash) || '';
  };

  beforeEach(async () => {
    t = await createTempRepo();
    first = await t.write({ [SAMPLE_PATH]: SAMPLE_DOC });
  });
  afterEach(() => t.dispose());

  it('lưu tạo đúng 1 commit có tác giả là người sửa và chỉ đổi mục được lưu', async () => {
    const base = await hashOf('1');
    const other = await hashOf('2');
    const saved = await saveSection(
      t.repo,
      ACTOR,
      'SRS-01',
      '1',
      '## 1. Phạm vi\n\nĐã sửa.\n',
      base,
    );
    expect(saved.ok && saved.value.created).toBe(true);
    expect(await count()).toBe(2);
    const shown = await gitText(t.repo.root, [
      'log',
      '-1',
      '--format=%an|%ae|%(trailers:key=Sdlc-Action,valueonly)',
    ]);
    expect(shown.ok && shown.value.trim()).toBe(`${ACTOR.name}|${ACTOR.email}|document.save`);
    const file = await readFileAt(t.repo, 'HEAD', SAMPLE_PATH);
    expect(file.ok && file.value.content).toBe(SAMPLE_DOC.replace('Nội dung phạm vi.', 'Đã sửa.'));
    expect(await hashOf('2')).toBe(other);
    expect(saved.ok && saved.value.hash).toBe(await hashOf('1'));
    expect(TEST_AUTHOR.name).not.toBe(ACTOR.name);
  });

  it('kiểm tra của gói giai đoạn chặn lưu: trả lỗi của kiểm tra, không commit (TSK-170)', async () => {
    const seen: string[] = [];
    const saved = await saveSection(
      t.repo,
      ACTOR,
      'SRS-01',
      '1',
      '## 1. Phạm vi\n\nCó mật khẩu.\n',
      await hashOf('1'),
      {
        guards: [
          (path, text) => {
            seen.push(path);
            return text.includes('mật khẩu') ? err('ERR-S8-06', { file: path }) : ok(undefined);
          },
        ],
      },
    );
    expect(!saved.ok && saved.error.code).toBe('ERR-S8-06');
    expect(seen).toEqual([SAMPLE_PATH]);
    expect(await count()).toBe(1);
  });

  it('baseHash lệch trả ERR-DOC-02 và không commit', async () => {
    const base = await hashOf('1');
    await t.write({ [SAMPLE_PATH]: SAMPLE_DOC.replace('Nội dung phạm vi.', 'Người khác sửa.') });
    const saved = await saveSection(
      t.repo,
      ACTOR,
      'SRS-01',
      '1',
      '## 1. Phạm vi\n\nCủa tôi.\n',
      base,
    );
    expect(!saved.ok && saved.error.code).toBe('ERR-DOC-02');
    expect(await count()).toBe(2);
  });

  it('nội dung làm tệp sai cấu trúc trả ERR-TRC-01 và không ghi', async () => {
    const saved = await saveSection(
      t.repo,
      ACTOR,
      'SRS-01',
      '1',
      '## 1. Phạm vi\n\n<!-- sdlc:table declares=FR -->\n\nKhông có bảng.\n',
      await hashOf('1'),
    );
    expect(!saved.ok && saved.error.code).toBe('ERR-TRC-01');
    expect(await count()).toBe(1);
    const head = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
    expect(head.ok && head.value).toBe(first);
  });

  it('mã khai báo cũ biến mất, hoặc mã mới chưa được cấp, trả ERR-DOC-04', async () => {
    const base = await hashOf('2');
    const dropped = SECTION_2.replace('| FR-PRJ-02 | Sửa dự án | BRQ-COR-22 |\n', '');
    const lost = await saveSection(t.repo, ACTOR, 'SRS-01', '2', dropped, base);
    expect(!lost.ok && lost.error).toMatchObject({
      code: 'ERR-DOC-04',
      params: { code: 'FR-PRJ-02' },
    });

    const added = SECTION_2 + '| FR-PRJ-03 | Xóa dự án | BRQ-COR-23 |\n';
    const unallocated = await saveSection(t.repo, ACTOR, 'SRS-01', '2', added, base);
    expect(!unallocated.ok && unallocated.error).toMatchObject({
      code: 'ERR-DOC-04',
      params: { code: 'FR-PRJ-03' },
    });
    expect(await count()).toBe(1);

    const code = await allocateCode(t.repo, ACTOR, 'FR-PRJ');
    expect(code.ok && code.value.code).toBe('FR-PRJ-03');
    const ok = await saveSection(t.repo, ACTOR, 'SRS-01', '2', added, base);
    expect(ok.ok && ok.value.created).toBe(true);
    expect(await count()).toBe(3);
  });

  it('tài liệu hoặc mục không có thì SYS-03', async () => {
    const a = await saveSection(t.repo, ACTOR, 'SRS-99', '1', 'x', '');
    const b = await saveSection(t.repo, ACTOR, 'SRS-01', '9', 'x', '');
    expect(!a.ok && a.error.code).toBe('SYS-03');
    expect(!b.ok && b.error.code).toBe('SYS-03');
  });

  it('replaceLines giữ một dòng trống sau mục, và kết thúc tệp bằng LF', () => {
    expect(replaceLines('a\nb\nc\n', 2, 2, 'B\n\n\n')).toBe('a\nB\n\nc\n');
    expect(replaceLines('a\nb\n', 2, 2, 'B')).toBe('a\nB\n');
  });
});
