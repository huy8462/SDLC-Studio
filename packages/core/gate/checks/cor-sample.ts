/**
 * Dự án mẫu cho kiểm thử của CHK-COR: BRD-01 của dự án mẫu `clean` và một SRS hai ngôn ngữ đạt
 * mọi CHK-COR; từng kiểm thử sửa một chỗ để CHK tương ứng không đạt. Chỉ dùng trong kiểm thử.
 */
import { createTempRepo } from '../../git/temp-repo.js';
import { stringifyYaml } from '../../kernel/index.js';
import { fixtureFiles } from '../../trace/fixture-repo.js';
import { runGate } from '../run.js';
import { buildGateSnapshot } from '../snapshot.js';
import type { CheckResult } from '../model.js';
import { COR_CHECKS } from './cor.js';
import { domainDataFrom } from './domain.js';
import { createRegistry, type CheckContext } from './registry.js';

export const TEMPLATE = `# SRS-MAU. Tên

## Bảng ghi nhận thay đổi

## 1. Yêu cầu chức năng

> Hướng dẫn: liệt kê FR.

## 2. Quy tắc nghiệp vụ
`;

export const DOMAIN = domainDataFrom({
  vagueWords: {
    vi: [{ word: 'nhanh', hint: 'Nêu độ trễ tối đa' }, { word: 'v.v.' }],
    en: ['fast'],
  },
  glossary: { terms: [{ vi: 'điểm mở', en: 'open item', avoid: ['vấn đề tồn đọng'] }] },
  templates: [{ id: 'srs-mini@1', text: TEMPLATE }],
});

export interface SrsOptions {
  readonly language?: 'vi' | 'en';
  readonly version?: string;
  readonly changelogVersion?: string;
  readonly fr?: string;
  readonly extraFr?: string;
  readonly body?: string;
  readonly brSection?: string;
}

/** Văn bản SRS-01 đạt mọi CHK-COR, có thể sửa từng phần. */
export function srs(o: SrsOptions = {}): string {
  const lang = o.language ?? 'vi';
  const version = o.version ?? '0.2';
  return `---
sdlc: 1
id: SRS-01
type: SRS
stage: 2
title: Đặc tả
language: ${lang}
version: "${version}"
template: srs-mini@1
---
# SRS-01. Đặc tả

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |
| 0.1 | 29/11/2026 | Mục 1 | Sửa | Duyệt | ${o.changelogVersion ?? version} |

## 1. Yêu cầu chức năng

${o.body ?? 'Thời hạn trả lời (chờ xác nhận, Open item 1).'}

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-PRJ-01 | ${o.fr ?? 'Tạo dự án trong 2 giây'} | BRQ-COR-01 |
| FR-PRJ-02 | Sửa dự án | BRQ-COR-01 |
| FR-PRJ-03 | Kiểm tra truy vết | BRQ-COR-02 |
${o.extraFr ?? ''}
## 2. Quy tắc nghiệp vụ

${o.brSection ?? 'Không có quy tắc riêng.'}
`;
}

export const OPEN_ITEMS = stringifyYaml({
  items: [{ no: 1, content: 'Thời hạn', options: ['1 ngày', '2 ngày'], blocking: 'none' }],
});

const BRD = fixtureFiles('clean')['docs/BRD/brd-01.vi.md'] ?? '';

/** Tệp của dự án mẫu; `files` ghi đè hoặc thêm tệp (giá trị rỗng là bỏ tệp). */
export function sampleFiles(files: Readonly<Record<string, string>> = {}): Record<string, string> {
  const base: Record<string, string> = {
    'docs/BRD/brd-01.vi.md': BRD,
    'docs/BRD/brd-01.en.md': BRD.replace('language: vi', 'language: en'),
    'docs/SRS/srs-01.vi.md': srs(),
    'docs/SRS/srs-01.en.md': srs({ language: 'en' }),
    'docs/SRS/_data/open-items.yaml': OPEN_ITEMS,
    ...files,
  };
  return Object.fromEntries(Object.entries(base).filter(([, v]) => v !== ''));
}

/** Chạy 11 CHK-COR ở cổng `gate` trên dự án mẫu; trả kết quả theo mã CHK. */
export async function runCor(
  files: Readonly<Record<string, string>> = {},
  gate = 2,
  ctx: Partial<CheckContext> = {},
): Promise<Map<string, CheckResult>> {
  const t = await createTempRepo();
  try {
    await t.write(sampleFiles(files));
    const snap = await buildGateSnapshot(t.repo, 'HEAD', gate);
    if (!snap.ok) throw new Error(`${snap.error.code} ${JSON.stringify(snap.error.params)}`);
    const results = runGate(
      snap.value,
      { gate, currentPhase: 1, domain: DOMAIN, ...ctx },
      createRegistry(COR_CHECKS),
    );
    return new Map(results.map((r) => [r.check, r]));
  } finally {
    await t.dispose();
  }
}
