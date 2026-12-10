import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { definitionFor, REVIEW_DEFINITION } from '@sdlc-studio/core/agent';
import { loadDocumentFiles } from '@sdlc-studio/core/docstore';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  BRD_REVIEW_DEFINITION,
  checkRewriteUnit,
  REWRITE_DEFINITION,
  S2_AGENTS,
  S2_COMPOSE_DEFINITION,
  SCOPE_DEFINITION,
} from './agents.js';
import { parseRewriteTarget, rewriteScope, rewriteTarget } from './rewrite.js';
import { APPROVAL_PATH, formatApproval, formatS2File, listHash, S2_FILES } from './store.js';

const head = (id: string) => `---
sdlc: 1
id: ${id}
type: SRS
stage: 2
title: ${id}
language: vi
version: "0.1"
---
# ${id}
`;

// Ví dụ của BR-S2-22: viết lại FR-BAL-03; BR-BAL-02 và SCR-04 tham chiếu FR-BAL-03 nên thuộc tập;
// FR-BAL-04 không tham chiếu nên không thuộc.
const SRS_A = `${head('SRS-A')}
## 1. Chức năng

### 1.1. Số dư

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-BAL-03 | Hệ thống hiển thị số dư | BRQ-BAL-01 | Bắt buộc | 1 |

### 1.2. Sao kê

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | BRQ nguồn | Ưu tiên | Pha |
|---|---|---|---|---|
| FR-BAL-04 | Hệ thống xuất sao kê | BRQ-BAL-02 | Bắt buộc | 1 |

## 2. Quy tắc

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả |
|---|---|---|---|
| BR-BAL-02 | Làm tròn số dư | Phạm vi: FR-BAL-03. KHI hiển thị THÌ làm tròn 0 chữ số | |

## 3. Truy vết

FR-BAL-04 dẫn về BRQ-BAL-02.
`;

const SRS_B = `${head('SRS-B')}
## 1. Màn hình

<!-- sdlc:item code=SCR-04 -->
### SCR-04. Số dư

FR liên quan: FR-BAL-03.

## 2. Khác

Không có.
`;

let t: TempRepo;
beforeEach(async () => {
  t = await createTempRepo();
});
afterEach(() => t.dispose());

const code = async (p: Promise<{ ok: boolean; error?: { code: string } }> | undefined) => {
  const r = await p;
  return r?.ok ? 'ok' : r?.error?.code;
};

async function ctx(target?: string) {
  const commit = (await t.write({ 'x.txt': `${Math.random()}\n` })) as string;
  return { repo: t.repo, project: {} as never, stage: 2, commit, ...(target ? { target } : {}) };
}

describe('tác tử giai đoạn 2 (TSK-084)', () => {
  it('sổ tác tử: 5 định nghĩa; review cổng 2 thay định nghĩa dùng chung', () => {
    expect(S2_AGENTS.map((d) => d.agentType)).toEqual([
      'brd-review',
      'scope',
      'compose',
      'rewrite',
      'review',
    ]);
    expect(BRD_REVIEW_DEFINITION.writeFiles).toEqual([S2_FILES.brdReview]);
    expect(S2_AGENTS.some((d) => d.allowedTools.some((x) => x.startsWith('Web')))).toBe(false);
    const registry = [...S2_AGENTS, REVIEW_DEFINITION];
    expect(definitionFor(registry, 2, 'review')?.skill).toContain('CHK-S2-09');
    expect(definitionFor(registry, 3, 'review')).toBe(REVIEW_DEFINITION);
    expect(definitionFor(registry, 1, 'compose')).toBeUndefined();
  });

  it('soạn và viết lại cần danh sách chức năng đã duyệt (ERR-S2-01); sửa sau khi duyệt mất hiệu lực', async () => {
    const functions = formatS2File('functions', [{ no: 1, name: 'Xem số dư', phase: 1 }]);
    await t.write({ [S2_FILES.functions]: functions, 'docs/SRS/srs-a.vi.md': SRS_A });
    expect(await code(S2_COMPOSE_DEFINITION.precondition?.(await ctx()))).toBe('ERR-S2-01');
    await t.write({
      [APPROVAL_PATH]: formatApproval({
        approvedBy: 'huy',
        approvedAt: '2026-11-30T08:00:00Z',
        listHash: listHash(functions),
      }),
    });
    expect(await code(S2_COMPOSE_DEFINITION.precondition?.(await ctx()))).toBe('ok');
    const target = rewriteTarget('SRS-A', '1.1');
    expect(await code(REWRITE_DEFINITION.precondition?.(await ctx(target)))).toBe('ok');
    expect(await code(REWRITE_DEFINITION.precondition?.(await ctx('SRS-A#9')))).toBe('SYS-03');
    await t.write({ [S2_FILES.functions]: `${functions}# sửa\n` });
    expect(await code(S2_COMPOSE_DEFINITION.precondition?.(await ctx()))).toBe('ERR-S2-01');
  });

  it('phạm vi cần mọi dòng đánh giá BRD đã xử lý', async () => {
    await t.write({
      [S2_FILES.brdReview]: formatS2File('brdReview', [
        {
          id: 1,
          kind: 'question',
          brqCodes: ['BRQ-BAL-01'],
          content: 'Làm tròn thế nào?',
          status: 'new',
        },
      ]),
    });
    expect(await code(SCOPE_DEFINITION.precondition?.(await ctx()))).toBe('SYS-02');
    await t.write({
      [S2_FILES.brdReview]: formatS2File('brdReview', [
        {
          id: 1,
          kind: 'question',
          brqCodes: ['BRQ-BAL-01'],
          content: 'Làm tròn thế nào?',
          status: 'answered',
          answer: 'Không lẻ',
        },
      ]),
    });
    expect(await code(SCOPE_DEFINITION.precondition?.(await ctx()))).toBe('ok');
  });
});

describe('phạm vi viết lại một mục (BR-S2-22, ERR-S2-03)', () => {
  const sel = '1.1';
  let edited = false;
  beforeEach(() => {
    edited = false;
  });

  it('tập mục: mục được chọn và mục tham chiếu mã của nó, ở mọi tệp SRS', async () => {
    await t.write({ 'docs/SRS/srs-a.vi.md': SRS_A, 'docs/SRS/srs-b.vi.md': SRS_B });
    const files = await loadDocumentFiles({ repo: t.repo, commit: 'HEAD' });
    if (!files.ok) throw new Error(files.error.code);
    const scope = rewriteScope(files.value, 'SRS-A', sel);
    expect(scope.ok && scope.value).toMatchObject({
      path: 'docs/SRS/srs-a.vi.md',
      codes: ['FR-BAL-03'],
    });
    const allowed = scope.ok ? scope.value.allowed : new Map();
    expect([...(allowed.get('docs/SRS/srs-a.vi.md') ?? [])].sort()).toEqual([sel, '2']);
    expect([...(allowed.get('docs/SRS/srs-b.vi.md') ?? [])]).toEqual(['1/scr-04.-so-du']);
    expect(parseRewriteTarget(rewriteTarget('SRS-A', sel))).toEqual({
      docId: 'SRS-A',
      sectionId: sel,
    });
    expect(parseRewriteTarget('SRS-A')).toBeUndefined();
  });

  async function unit(edits: Record<string, string>) {
    // Bỏ thay đổi chưa commit của trường hợp trước.
    if (edited) {
      execFileSync('git', ['checkout', '--', '.'], { cwd: t.repo.root });
      execFileSync('git', ['clean', '-fdq'], { cwd: t.repo.root });
    }
    edited = true;
    await t.write({ 'docs/SRS/srs-a.vi.md': SRS_A, 'docs/SRS/srs-b.vi.md': SRS_B });
    const c = await ctx(rewriteTarget('SRS-A', sel));
    for (const [p, text] of Object.entries(edits)) {
      await mkdir(dirname(join(t.repo.root, p)), { recursive: true });
      await writeFile(join(t.repo.root, p), text);
    }
    const r = await checkRewriteUnit(t.repo.root, c);
    if (!r.ok) return `${r.error.code}: ${String(r.error.params['sections'])}`;
    return r.value ? `giữ phần hợp lệ, ${r.value.code}: ${r.value.detail ?? ''}` : 'ok';
  }

  it('sửa mục được chọn, BR và SCR tham chiếu tới nó: đạt', async () => {
    expect(
      await unit({
        'docs/SRS/srs-a.vi.md': SRS_A.replace(
          'hiển thị số dư |',
          'hiển thị số dư khả dụng |',
        ).replace('làm tròn 0 chữ số', 'làm tròn 0 chữ số thập phân'),
        'docs/SRS/srs-b.vi.md': SRS_B.replace(
          'FR liên quan: FR-BAL-03.',
          'FR liên quan: FR-BAL-03 (số dư khả dụng).',
        ),
        [S2_FILES.openItems]: 'items: []\n',
      }),
    ).toBe('ok');
  });

  const disk = (p: string) => readFileSync(join(t.repo.root, p), 'utf8');

  it('DEF-P4-008: sửa FR-BAL-04 (cùng mục cấp 2, không tham chiếu) hay mục khác: hoàn nguyên phần đó, cảnh báo ERR-S2-03', async () => {
    expect(
      await unit({ 'docs/SRS/srs-a.vi.md': SRS_A.replace('xuất sao kê', 'xuất sao kê PDF') }),
    ).toBe('giữ phần hợp lệ, ERR-S2-03: sections: docs/SRS/srs-a.vi.md#1');
    expect(disk('docs/SRS/srs-a.vi.md')).toBe(SRS_A);
    expect(await unit({ 'docs/SRS/srs-b.vi.md': SRS_B.replace('Không có.', 'Có.') })).toBe(
      'giữ phần hợp lệ, ERR-S2-03: sections: docs/SRS/srs-b.vi.md#2',
    );
    expect(disk('docs/SRS/srs-b.vi.md')).toBe(SRS_B);
    expect(await unit({ [S2_FILES.functions]: 'items: []\n' })).toBe(
      `giữ phần hợp lệ, ERR-S2-03: sections: ${S2_FILES.functions}`,
    );
    expect(existsSync(join(t.repo.root, S2_FILES.functions))).toBe(false);
  });

  it('DEF-P4-008: đơn vị có cả phần hợp lệ và phần ngoài phạm vi: giữ phần hợp lệ, bỏ phần ngoài', async () => {
    const good = SRS_A.replace('hiển thị số dư |', 'hiển thị số dư khả dụng |');
    expect(
      await unit({
        'docs/SRS/srs-a.vi.md': good.replace('xuất sao kê', 'xuất sao kê PDF'),
        'docs/SRS/srs-b.vi.md': SRS_B.replace('Không có.', 'Có.'),
        'docs/SRS/ghi-chu.txt': '# Mới\n',
      }),
    ).toBe(
      'giữ phần hợp lệ, ERR-S2-03: sections: docs/SRS/ghi-chu.txt, docs/SRS/srs-a.vi.md#1, docs/SRS/srs-b.vi.md#2',
    );
    expect(disk('docs/SRS/srs-a.vi.md')).toBe(good);
    expect(disk('docs/SRS/srs-b.vi.md')).toBe(SRS_B);
    expect(existsSync(join(t.repo.root, 'docs/SRS/ghi-chu.txt'))).toBe(false);
  });

  it('DEF-P4-008: mục cấp 2 ngoài phạm vi có mục con được phép: giữ mục con mới, lấy lại phần còn lại', async () => {
    const sub = SRS_B.replace('FR liên quan: FR-BAL-03.', 'FR liên quan: FR-BAL-03 (khả dụng).');
    expect(
      await unit({
        'docs/SRS/srs-b.vi.md': sub.replace('## 1. Màn hình\n', '## 1. Màn hình\n\nThêm.\n'),
      }),
    ).toBe('giữ phần hợp lệ, ERR-S2-03: sections: docs/SRS/srs-b.vi.md#1');
    expect(disk('docs/SRS/srs-b.vi.md')).toBe(sub);
  });

  it('DEF-P4-004: tài liệu song ngữ, sửa mục được chọn ở cả bản vi và bản en: đạt', async () => {
    const en = SRS_A.replace('language: vi', 'language: en\ntranslationOf: vi').replace(
      'Hệ thống hiển thị số dư',
      'The system shows the balance',
    );
    await t.write({ 'docs/SRS/srs-a.vi.md': SRS_A, 'docs/SRS/srs-a.en.md': en });
    const files = await loadDocumentFiles({ repo: t.repo, commit: 'HEAD' });
    if (!files.ok) throw new Error(files.error.code);
    const scope = rewriteScope(files.value, 'SRS-A', sel);
    expect(scope.ok && scope.value.path).toBe('docs/SRS/srs-a.vi.md');
    const allowed = scope.ok ? scope.value.allowed : new Map();
    expect([...(allowed.get('docs/SRS/srs-a.en.md') ?? [])]).toContain(sel);
    expect(
      await unit({
        'docs/SRS/srs-a.vi.md': SRS_A.replace('hiển thị số dư |', 'hiển thị số dư khả dụng |'),
        'docs/SRS/srs-a.en.md': en.replace('shows the balance', 'shows the available balance'),
      }),
    ).toBe('ok');
  });

  it('mã khai báo trong mục được chọn không được mất', async () => {
    expect(
      await unit({
        'docs/SRS/srs-a.vi.md': SRS_A.replace(
          '| FR-BAL-03 | Hệ thống hiển thị số dư | BRQ-BAL-01 | Bắt buộc | 1 |\n',
          '',
        ),
      }),
    ).toBe('ERR-S2-03: docs/SRS/srs-a.vi.md: mất mã FR-BAL-03');
  });
});
