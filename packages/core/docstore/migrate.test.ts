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
