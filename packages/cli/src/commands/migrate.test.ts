import { gitText } from '@sdlc-studio/core/git';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';

const OLD = `# SRS-09. Tài liệu cũ

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-09 |
| Phiên bản | 0.3 |

## 1. Yêu cầu

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-PRJ-01 | Tạo dự án | BRQ-COR-21 |

| Mã | Giả định |
|---|---|
| GD-01 | Một người dùng |
`;

async function sdlc(
  ...args: string[]
): Promise<{ code: number | undefined; out: string; err: string }> {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.0.0',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

describe('sdlc migrate (FR-DOC-01)', () => {
  let t: TempRepo;
  const count = async (): Promise<number> => {
    const n = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    return n.ok ? Number(n.value) : -1;
  };
  const tracked = async (): Promise<string[]> => {
    const ls = await gitText(t.repo.root, ['ls-files']);
    return ls.ok ? ls.value.split('\n') : [];
  };

  beforeEach(async () => {
    t = await createTempRepo();
    await t.write({
      'docs/SRS/SRS-09-tai-lieu-cu.md': OLD,
      'docs/SRS/README.md': '# Bộ SRS\n\n[SRS-09](SRS-09-tai-lieu-cu.md)\n',
      'README.md': '[SRS-09](docs/SRS/SRS-09-tai-lieu-cu.md#1-yeu-cau)\n',
      'docs/PLAN/PLAN-P0.md': OLD,
    });
  });
  afterEach(() => t.dispose());

  it('--dry-run chỉ in kế hoạch, không ghi gì', async () => {
    const run = await sdlc('migrate', t.repo.root, '--dry-run');
    expect(run.code).toBe(0);
    expect(run.out).toContain('Tệp cần chuyển: 1; đã đúng định dạng: 0; bỏ qua: 2');
    expect(run.out).toMatch(
      /docs\/SRS\/SRS-09-tai-lieu-cu\.md\s+SRS-09-tai-lieu-cu\.vi\.md\s+thêm\s+1\s+1/,
    );
    expect(run.out).toContain('Liên kết tới tệp bị đổi tên được sửa sang tên mới: 2');
    expect(run.out).toContain('cần người quyết định');
    expect(run.out).toMatch(/docs\/SRS\/SRS-09-tai-lieu-cu\.md\s+14\s+cột "Mã" không chứa mã/);
    expect(run.out).toContain('--dry-run');
    expect(await count()).toBe(1);
  });

  it('chạy thật tạo đúng một commit, đổi tên tệp; sau đó sdlc check chạy được; lần hai không đổi gì', async () => {
    const run = await sdlc('migrate', t.repo.root);
    expect(run.code).toBe(0);
    expect(await count()).toBe(2);
    expect(await tracked()).toEqual([
      'README.md',
      'docs/PLAN/PLAN-P0.md',
      'docs/SRS/README.md',
      'docs/SRS/SRS-09-tai-lieu-cu.vi.md',
    ]);
    const show = async (path: string): Promise<string> => {
      const text = await gitText(t.repo.root, ['show', `HEAD:${path}`]);
      return text.ok ? text.value : '';
    };
    expect(await show('README.md')).toContain('(docs/SRS/SRS-09-tai-lieu-cu.vi.md#1-yeu-cau)');
    expect(await show('docs/SRS/README.md')).toContain('(SRS-09-tai-lieu-cu.vi.md)');
    const action = await gitText(t.repo.root, [
      'log',
      '-1',
      '--format=%(trailers:key=Sdlc-Action,valueonly)',
    ]);
    expect(action.ok && action.value.trim()).toBe('migrate.format');

    const check = await sdlc('check', t.repo.root, '--format', 'json');
    // FR-PRJ-01 tham chiếu BRQ-COR-21 chưa khai báo: 1 tham chiếu hỏng và 1 mã mồ côi.
    expect(check.code).toBe(1);
    expect(
      (JSON.parse(check.out) as { violations: { kind: string }[] }).violations.map((v) => v.kind),
    ).toEqual(['dangling', 'orphan']);

    const again = await sdlc('migrate', t.repo.root);
    expect(again.code).toBe(0);
    expect(again.out).toContain('Không có gì để chuyển.');
    expect(await count()).toBe(2);
  });

  it('thư mục không phải repo: mã thoát 2', async () => {
    const run = await sdlc('migrate', `${t.repo.root}/khong-co`);
    expect(run.code).toBe(2);
    expect(run.err).toMatch(/^ERR-PRJ-02: /);
  });
});
