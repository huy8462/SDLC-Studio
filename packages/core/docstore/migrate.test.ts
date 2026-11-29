import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { isDirectiveComment } from './directives.js';
import { migrateSource, planMigration } from './migrate.js';
import { parseDocument } from './parse.js';

const OLD = `# SRS-09. Tài liệu cũ

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | SRS-09 |
| Phiên bản | 0.3 (đã ký) |
| Trạng thái | Đã ký |

## Bảng ghi nhận thay đổi

| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập bản đầu | Yêu cầu | 0.3 |

## 1. Yêu cầu

| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-PRJ-01 | Tạo dự án | BRQ-COR-21 |
| FR-PRJ-02 | Sửa dự án | BRQ-COR-22 |

## 2. Bảng tra

| FR | Thành phần |
|---|---|
| FR-PRJ-01 | CMP-05 |

## 3. Bảng không chắc

| Mã | Giả định |
|---|---|
| GD-01 | Một người dùng |

| Mã | Nội dung |
|---|---|
| FR-PRJ-03 | Lẫn loại |
| BR-PRJ-01 | Lẫn loại |
`;

/** Bỏ phần đầu YAML và các dòng chỉ thị, để so nội dung trước và sau khi chuyển. */
function strip(text: string): string {
  const lines = text.split('\n');
  const close = text.startsWith('---\n') ? lines.indexOf('---', 1) : -1;
  return lines
    .slice(close + 1)
    .filter((l) => !isDirectiveComment(l))
    .join('\n');
}

describe('migrateSource (mục 3.9 của DDD tổng quan, FR-DOC-01)', () => {
  it('thêm hậu tố ngôn ngữ, phần đầu YAML, sdlc:table, sdlc:changelog; nội dung giữ nguyên từng ký tự', () => {
    const r = migrateSource('docs/SRS/SRS-09-tai-lieu-cu.md', OLD);
    if (r.kind !== 'migrated') throw new Error(r.reason);
    expect(r.newPath).toBe('docs/SRS/SRS-09-tai-lieu-cu.vi.md');
    expect(r.changed && r.frontMatterAdded && r.changelogAdded).toBe(true);
    expect(
      r.content.startsWith(
        '---\nsdlc: 1\nid: SRS-09\ntype: SRS\nstage: 2\ntitle: SRS-09. Tài liệu cũ\nlanguage: vi\nversion: "0.3"\n---\n# SRS-09. Tài liệu cũ\n',
      ),
    ).toBe(true);
    expect(strip(r.content)).toBe(OLD);
    expect(r.tables).toEqual([{ line: 17, declares: 'FR', rows: 2 }]);
    expect(r.uncertain.map((u) => u.line)).toEqual([30, 34]);
    expect(r.content).toContain('<!-- sdlc:table declares=FR -->\n| Mã | Yêu cầu | Nguồn |');
    expect(r.content).toContain('<!-- sdlc:changelog -->\n| Phiên bản cũ |');
    // Bảng tra có cột đầu "FR" không phải bảng khai báo.
    expect(r.content).not.toContain('-->\n| FR | Thành phần |');

    const parsed = parseDocument(r.newPath, Buffer.from(r.content, 'utf8'));
    if (!parsed.ok) throw new Error(String(parsed.error.params['reason']));
    expect(parsed.value.declarations.map((d) => d.code)).toEqual(['FR-PRJ-01', 'FR-PRJ-02']);
    expect(parsed.value.changelog).toHaveLength(1);
    // Từng mục giữ nguyên nội dung: bỏ dòng chỉ thị thì trùng với tệp gốc.
    const original = parseDocument('x.md', Buffer.from(OLD, 'utf8'), { frontMatter: 'optional' });
    if (!original.ok) throw new Error('tệp gốc không đọc được');
    expect(parsed.value.sections.map((s) => [s.id, s.title])).toEqual(
      original.value.sections.map((s) => [s.id, s.title]),
    );
  });

  it('chạy lần hai không đổi gì', () => {
    const first = migrateSource('docs/SRS/SRS-09-tai-lieu-cu.md', OLD);
    if (first.kind !== 'migrated') throw new Error(first.reason);
    const second = migrateSource(first.newPath, first.content);
    if (second.kind !== 'migrated') throw new Error(second.reason);
    expect(second.changed).toBe(false);
    expect(second.content).toBe(first.content);
    expect(second.newPath).toBe(first.newPath);
    expect(planMigration([{ path: first.newPath, content: first.content }]).writes).toEqual([]);
  });

  it('bỏ qua kèm lý do: ngoài sổ loại tài liệu, không có bảng thuộc tính, mã tài liệu sai', () => {
    const reason = (path: string, text: string): string => {
      const r = migrateSource(path, text);
      return r.kind === 'skipped' ? r.reason : 'migrated';
    };
    expect(reason('docs/PLAN/PLAN-P0.md', OLD)).toMatch(/sổ loại tài liệu/);
    expect(reason('docs/SRS/README.md', '# Bộ SRS\n\nGiới thiệu.\n')).toMatch(/bảng thuộc tính/);
    expect(reason('docs/SRS/a.md', OLD.replace('| SRS-09 |', '| srs 09 |'))).toMatch(
      /không đúng định dạng/,
    );
    expect(reason('docs/SRS/a.md', OLD.replace('0.3 (đã ký)', 'nháp'))).toMatch(/Phiên bản/);
    expect(reason('README.md', OLD)).toMatch(/docs/);
  });

  it('planMigration: tệp đổi tên vào danh sách xóa; không đè lên tệp đã có', () => {
    const plan = planMigration([
      { path: 'docs/SRS/b.md', content: OLD },
      { path: 'docs/SRS/README.md', content: '# Bộ SRS\n' },
      { path: 'docs/BRD/c.md', content: OLD.replaceAll('SRS-09', 'BRD-09') },
      { path: 'docs/BRD/c.vi.md', content: '# Đã có\n' },
    ]);
    expect(plan.writes.map((w) => w.path)).toEqual(['docs/SRS/b.vi.md']);
    expect(plan.deletes).toEqual(['docs/SRS/b.md']);
    expect(plan.outcomes.map((o) => o.kind)).toEqual(['skipped', 'skipped', 'skipped', 'migrated']);
  });
});

describe('planMigration theo CR-007: một nơi khai báo cho mỗi mã, sửa liên kết sang tên mới', () => {
  const doc = (id: string, body: string): string =>
    `# ${id}. Tài liệu\n\n| Thuộc tính | Giá trị |\n|---|---|\n| Mã tài liệu | ${id} |\n| Phiên bản | 0.1 |\n\n${body}`;
  const chk =
    '| Mã | Kiểm tra |\n|---|---|\n| CHK-COR-01 | Định dạng mã |\n| CHK-COR-02 | Mã trùng |\n';

  it('tài liệu của giai đoạn sớm nhất là nơi khai báo; bảng lặp lại ở tài liệu sau vào danh sách không chắc', () => {
    const plan = planMigration([
      // Thứ tự đầu vào và thứ tự đường dẫn đều không quyết định: DDD đứng trước BRD theo bảng chữ cái... SRS sau BRD theo giai đoạn.
      { path: 'docs/SRS/a.md', content: doc('SRS-01', chk) },
      { path: 'docs/DDD/a.md', content: doc('DDD-01', `${chk}| CHK-COR-03 | Tham chiếu hỏng |\n`) },
      { path: 'docs/BRD/z.md', content: doc('BRD-01', chk) },
    ]);
    const byPath = Object.fromEntries(
      plan.outcomes.flatMap((o) => (o.kind === 'migrated' ? [[o.path, o]] : [])),
    );
    expect(byPath['docs/BRD/z.md']?.tables).toEqual([{ line: 8, declares: 'CHK', rows: 2 }]);
    expect(byPath['docs/BRD/z.md']?.uncertain).toEqual([]);
    expect(byPath['docs/SRS/a.md']?.tables).toEqual([]);
    expect(byPath['docs/SRS/a.md']?.uncertain[0]?.reason).toMatch(
      /mọi mã đã có nơi khai báo.*CHK-COR-01/,
    );
    // Bảng lặp một phần vẫn khai báo (CHK-COR-03 còn lại là của nó), kèm ghi chú về mã trùng.
    expect(byPath['docs/DDD/a.md']?.tables).toEqual([{ line: 8, declares: 'CHK', rows: 3 }]);
    expect(byPath['docs/DDD/a.md']?.uncertain[0]?.reason).toMatch(
      /^bảng nhận chỉ thị, nhưng 2 trong 3 mã đã có nơi khai báo/,
    );
    const all = plan.writes.map((w) => w.content).join('\n');
    expect(all.match(/sdlc:table declares=CHK/g)).toHaveLength(2);
  });

  it('bảng lặp lại mã trong cùng một tệp: bảng đầu là nơi khai báo', () => {
    const out = migrateSource('docs/BRD/a.md', doc('BRD-01', `${chk}\nNhắc lại:\n\n${chk}`));
    expect(out.kind === 'migrated' && [out.tables.length, out.uncertain.length]).toEqual([1, 1]);
  });

  it('sửa địa chỉ liên kết tới tệp bị đổi tên, kể cả trong tệp bị bỏ qua và tệp ngoài docs/; giữ neo, không đụng khối mã', () => {
    const plan = planMigration([
      {
        path: 'docs/BRD/a.md',
        content: doc('BRD-01', 'Xem [SRS](../SRS/b.md#1-yeu-cau) và [mục lục](README.md).\n'),
      },
      { path: 'docs/BRD/README.md', content: '# Bộ BRD\n\n- [BRD-01](a.md)\n- [BRD-01](./a.md)\n' },
      { path: 'docs/SRS/b.md', content: doc('SRS-01', 'Nguồn: [BRD](../BRD/a.md).\n') },
      {
        path: 'README.md',
        content:
          '[BRD](docs/BRD/a.md), [ngoài](https://example.invalid/a.md), [khác](docs/BRD/khac.md)\n\n```\n[mã](docs/BRD/a.md)\n```\n',
      },
    ]);
    expect(plan.links).toEqual([
      { path: 'README.md', count: 1 },
      { path: 'docs/BRD/README.md', count: 2 },
      { path: 'docs/BRD/a.md', count: 1 },
      { path: 'docs/SRS/b.md', count: 1 },
    ]);
    const content = (path: string): string =>
      plan.writes.find((w) => w.path === path)?.content ?? '';
    expect(content('README.md')).toBe(
      '[BRD](docs/BRD/a.vi.md), [ngoài](https://example.invalid/a.md), [khác](docs/BRD/khac.md)\n\n```\n[mã](docs/BRD/a.md)\n```\n',
    );
    expect(content('docs/BRD/README.md')).toBe(
      '# Bộ BRD\n\n- [BRD-01](a.vi.md)\n- [BRD-01](./a.vi.md)\n',
    );
    expect(content('docs/BRD/a.vi.md')).toContain(
      '[SRS](../SRS/b.vi.md#1-yeu-cau) và [mục lục](README.md)',
    );
    expect(content('docs/SRS/b.vi.md')).toContain('[BRD](../BRD/a.vi.md)');
    expect(plan.deletes).toEqual(['docs/BRD/a.md', 'docs/SRS/b.md']);
    // Chạy lần hai trên kết quả: không còn gì để đổi.
    expect(planMigration(plan.writes).writes).toEqual([]);
  });
});

describe('sdlc migrate trên docs/ của repo SDLC Studio (TSK-012, TR-01, TR-02)', () => {
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true })
      .flatMap((e) =>
        e.isDirectory()
          ? walk(join(dir, e.name))
          : e.name.endsWith('.md')
            ? [join(dir, e.name)]
            : [],
      )
      .sort();
  const files = walk(join(root, 'docs')).map((file) => ({
    path: relative(root, file).replaceAll('\\', '/'),
    content: readFileSync(file, 'utf8').replaceAll('\r\n', '\n'),
  }));

  it('mọi tệp thuộc sổ loại tài liệu và có bảng thuộc tính đều chuyển được và đọc được ở chế độ chặt', () => {
    const plan = planMigration(files);
    const skipped = plan.outcomes.filter((o) => o.kind === 'skipped');
    // Chỉ còn README (không có bảng thuộc tính) và thư mục ngoài sổ loại tài liệu (PLAN, CR).
    expect(
      skipped.filter((o) => !/README\.md$/.test(o.path) && !/^docs\/(PLAN|CR)\//.test(o.path)),
    ).toEqual([]);
    const migrated = plan.outcomes.filter((o) => o.kind === 'migrated');
    expect(migrated.length).toBeGreaterThanOrEqual(34);
    for (const m of migrated) {
      // migrateSource chỉ trả `migrated` khi kết quả đọc được ở chế độ chặt.
      const before = files.find((f) => f.path === m.path)?.content ?? '';
      expect(strip(m.content), m.path).toBe(strip(before));
    }
    // Chạy lần hai trên kết quả: không còn gì để đổi.
    const again = planMigration(migrated.map((m) => ({ path: m.newPath, content: m.content })));
    expect(again.writes).toEqual([]);
  }, 60_000);
});
