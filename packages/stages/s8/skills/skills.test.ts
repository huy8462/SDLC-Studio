/**
 * Quét nội dung skill của giai đoạn 8 (TSK-160; FR-AIC-11, NFR-08): không có tên mô hình, cách kết
 * nối, tên nhà cung cấp mô hình, và không có tên tổ chức hay tài liệu nội bộ trong danh sách cấm.
 * Danh sách cấm giống của giai đoạn 2, 3, 6 (gói giai đoạn không nhập lẫn nhau nên chép lại).
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { readSkill, S8_SKILLS, type S8Skill } from '../src/agents.js';

const SKILLS_DIR = fileURLToPath(new URL('.', import.meta.url));

/** Chuỗi cấm, so không phân biệt hoa thường trên văn bản đã chuẩn hóa NFC. */
const FORBIDDEN: readonly { readonly label: string; readonly pattern: RegExp }[] = [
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

/** Tên trong phần đầu của từng skill. */
const NAMES: Readonly<Record<S8Skill, string>> = {
  'ops-docs': 's8-ops-docs',
  'user-guide': 's8-user-guide',
  'release-notes': 's8-release-notes',
  'review-s8': 's8-review',
};

async function listFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true, recursive: true })) {
    // Tệp test chứa chính danh sách cấm nên không quét.
    if (!e.isFile() || /\.test\.ts$/.test(e.name)) continue;
    out.push(join(e.parentPath, e.name));
  }
  return out.sort();
}

async function scanDir(dir: string): Promise<{ file: string; line: number; label: string }[]> {
  const findings: { file: string; line: number; label: string }[] = [];
  for (const file of await listFiles(dir)) {
    const text = (await readFile(file, 'utf8')).normalize('NFC');
    text.split('\n').forEach((line, i) => {
      for (const f of FORBIDDEN)
        if (f.pattern.test(line))
          findings.push({ file: relative(dir, file), line: i + 1, label: f.label });
    });
  }
  return findings;
}

describe('nội dung skill giai đoạn 8 (TSK-170, TSK-174)', () => {
  it('có đủ skill của S8_SKILLS và README', async () => {
    const files = (await listFiles(SKILLS_DIR)).map((f) => relative(SKILLS_DIR, f));
    expect(files.sort()).toEqual(
      [...S8_SKILLS.map((k) => join(k, 'SKILL.md')), 'README.md'].sort(),
    );
  });

  it('mỗi SKILL.md có phần đầu name, description và đọc được qua readSkill', () => {
    for (const kind of S8_SKILLS) {
      expect(readSkill(kind)).toMatch(
        new RegExp(`^---\\nname: ${NAMES[kind]}\\ndescription: .+\\n---\\n`),
      );
    }
  });

  it('thư mục skill không có chuỗi cấm, kể cả tên mô hình', async () => {
    expect(await scanDir(SKILLS_DIR)).toEqual([]);
  });

  it('skill nhắc chỉ thị mục OPS, bảng bước, bảng xử lý lỗi và độ phủ mã của release notes', () => {
    const ops = readSkill('ops-docs');
    for (const x of [
      'sdlc:item code=OPS-nn',
      'sdlc:steps',
      'sdlc:rollback',
      'ERR-S8-06',
      'ERR-S8-08',
      'FR-S8-14',
    ])
      expect(ops).toContain(x);
    expect(readSkill('user-guide')).toContain('declares=UGERR');
    expect(readSkill('user-guide')).toContain('{{account.password}}');
    expect(readSkill('release-notes')).toContain('BR-S8-25');
    expect(readSkill('review-s8')).toContain('CHK-S8-09');
  });
});
