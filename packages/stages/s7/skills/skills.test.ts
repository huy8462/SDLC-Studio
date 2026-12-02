/**
 * Quét nội dung skill của giai đoạn 7 (TSK-160; FR-AIC-11, NFR-08): không có tên mô hình, cách kết
 * nối, tên nhà cung cấp mô hình, và không có tên tổ chức hay tài liệu nội bộ trong danh sách cấm.
 * Danh sách cấm giống của giai đoạn 2, 3, 6 (gói giai đoạn không nhập lẫn nhau nên chép lại).
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { readSkill, S7_SKILLS, type S7Skill } from '../src/agents.js';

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
const NAMES: Readonly<Record<S7Skill, string>> = {
  'infra-release': 's7-infra-release',
  'review-s7': 's7-review',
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

describe('nội dung skill giai đoạn 7 (TSK-160)', () => {
  it('có đủ skill của S7_SKILLS và README', async () => {
    const files = (await listFiles(SKILLS_DIR)).map((f) => relative(SKILLS_DIR, f));
    expect(files.sort()).toEqual(
      [...S7_SKILLS.map((k) => join(k, 'SKILL.md')), 'README.md'].sort(),
    );
  });

  it('mỗi SKILL.md có phần đầu name, description và đọc được qua readSkill', () => {
    for (const kind of S7_SKILLS) {
      expect(readSkill(kind)).toMatch(
        new RegExp(`^---\\nname: ${NAMES[kind]}\\ndescription: .+\\n---\\n`),
      );
    }
  });

  it('thư mục skill không có chuỗi cấm, kể cả tên mô hình', async () => {
    expect(await scanDir(SKILLS_DIR)).toEqual([]);
  });

  it('skill nhắc bốn đơn vị, dấu kết thúc đơn vị, hai bảng đối chiếu và lược đồ kịch bản tải', () => {
    const skill = readSkill('infra-release');
    for (const unit of ['`ha-tang`', '`ci-cd`', '`perf`', '`rollback`'])
      expect(skill).toContain(unit);
    expect(skill).toContain('<<unit-done: <tên đơn vị>>>');
    expect(skill).toContain('`Triển khai tại`');
    expect(skill).toContain('ERR-S7-09');
    expect(skill).toContain('__ENV.SUT_HEADERS');
    expect(skill).toContain('comparator: lte');
    for (const id of ['`REL-HT`', '`REL-CICD`', '`REL-RB`']) expect(skill).toContain(id);
  });
});
