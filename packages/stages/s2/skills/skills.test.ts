/**
 * Quét nội dung skill của giai đoạn 2 (TSK-030; FR-AIC-11, NFR-08): không có tên mô hình, cách kết
 * nối, tên nhà cung cấp mô hình, và không có tên tổ chức hay tài liệu nội bộ trong danh sách cấm.
 * Template của gói miền mặc định được quét cùng quy tắc.
 */
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SKILLS_DIR = fileURLToPath(new URL('.', import.meta.url));
const PACK_DIR = fileURLToPath(new URL('../../../../packs/default/', import.meta.url));

/** Chuỗi cấm, so không phân biệt hoa thường trên văn bản đã chuẩn hóa NFC. */
export const FORBIDDEN: readonly { readonly label: string; readonly pattern: RegExp }[] = [
  // Tên mô hình và cách kết nối (FR-AIC-11).
  { label: 'claude-', pattern: /claude-/i },
  { label: 'api key', pattern: /api[\s_-]?key/i },
  { label: 'tên nhà cung cấp mô hình', pattern: /\banthropic\b/i },
  { label: 'tên dòng mô hình', pattern: /\b(opus|sonnet|haiku|fable)\b/i },
  // Tên tổ chức, hệ thống và tài liệu nội bộ (NFR-08).
  { label: 'T24', pattern: /\bT24\b/i },
  { label: 'Temenos', pattern: /\btemenos\b/i },
  { label: 'LPBank', pattern: /\blp\s?bank\b/i },
  { label: 'NHNN', pattern: /\bNHNN\b/i },
  { label: 'ngân hàng', pattern: /ngân hàng/i },
  { label: 'HVT', pattern: /\bHVT\b/ },
];

export interface Finding {
  readonly file: string;
  readonly line: number;
  readonly label: string;
}

async function listFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (!e.isFile()) continue;
    const path = join(e.parentPath, e.name);
    // Tệp test chứa chính danh sách cấm nên không quét.
    if (/\.test\.ts$/.test(e.name)) continue;
    out.push(path);
  }
  return out.sort();
}

/** Mọi vị trí có chuỗi cấm trong các tệp của `dir`. */
export async function scanDir(dir: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  for (const file of await listFiles(dir)) {
    const text = (await readFile(file, 'utf8')).normalize('NFC');
    text.split('\n').forEach((line, i) => {
      for (const f of FORBIDDEN) {
        if (f.pattern.test(line)) {
          findings.push({ file: relative(dir, file), line: i + 1, label: f.label });
        }
      }
    });
  }
  return findings;
}

describe('nội dung skill giai đoạn 2 (TSK-030)', () => {
  it('có skill compose, review và README', async () => {
    const files = (await listFiles(SKILLS_DIR)).map((f) => relative(SKILLS_DIR, f));
    expect(files).toEqual(
      expect.arrayContaining([
        join('compose', 'SKILL.md'),
        join('review', 'SKILL.md'),
        'README.md',
      ]),
    );
  });

  it('mỗi SKILL.md có phần đầu name, description', async () => {
    for (const kind of ['compose', 'review']) {
      const text = await readFile(join(SKILLS_DIR, kind, 'SKILL.md'), 'utf8');
      expect(text).toMatch(new RegExp(`^---\\nname: s2-${kind}\\ndescription: .+\\n---\\n`));
    }
  });

  it('thư mục skill không có chuỗi cấm', async () => {
    expect(await scanDir(SKILLS_DIR)).toEqual([]);
  });

  it('gói miền mặc định không có chuỗi cấm', async () => {
    expect(await scanDir(PACK_DIR)).toEqual([]);
  });

  it('thêm thử chuỗi cấm thì phép quét báo đúng tệp, dòng', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'sdlc-skill-scan-'));
    try {
      await writeFile(join(dir, 'SKILL.md'), '# Thử\n\nDùng mô hình claude-x\nKhóa API Key\n');
      await writeFile(join(dir, 'b.md'), 'Template của Ngân Hàng A\n');
      expect(await scanDir(dir)).toEqual([
        { file: 'SKILL.md', line: 3, label: 'claude-' },
        { file: 'SKILL.md', line: 4, label: 'api key' },
        { file: 'b.md', line: 1, label: 'ngân hàng' },
      ]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
