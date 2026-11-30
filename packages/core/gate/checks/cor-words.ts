/**
 * CHK-COR-09, 10 (mục 8 của DDD-00; TSK-044): từ mơ hồ trong vùng khai báo của FR, BR, NFR (Chặn
 * ở cổng 2, Gắn cờ ở cổng khác) và từ không dùng của bảng thuật ngữ (Gắn cờ). So không phân biệt
 * hoa thường, theo ranh giới từ; bỏ qua khối mã.
 */
import type { DocLanguage, DocumentFile } from '../../docstore/index.js';
import type { Violation } from '../../trace/index.js';
import type { GateSnapshot } from '../snapshot.js';
import type { CheckContext, CheckDefinition } from './registry.js';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Biểu thức tìm `word` theo ranh giới từ (chữ, số Unicode), không phân biệt hoa thường. */
export function wordPattern(word: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(word)}(?![\\p{L}\\p{N}])`, 'giu');
}

/** Số dòng (từ 1) nằm trong khối mã của tệp. */
function fencedLines(lines: readonly string[]): Set<number> {
  const out = new Set<number>();
  let inFence = false;
  for (const [k, line] of lines.entries()) {
    const fence = line.trimStart().startsWith('```');
    if (fence || inFence) out.add(k + 1);
    if (fence) inFence = !inFence;
  }
  return out;
}

const REQUIREMENT_KINDS = new Set(['FR', 'BR', 'NFR']);

/** Dòng thuộc vùng khai báo của FR, BR, NFR, kèm mã khai báo. */
function requirementLines(d: DocumentFile): Map<number, string> {
  const out = new Map<number, string>();
  for (const x of d.parsed.declarations) {
    if (!REQUIREMENT_KINDS.has(x.kind)) continue;
    for (let l = x.regionStart; l <= x.regionEnd; l += 1) if (!out.has(l)) out.set(l, x.code);
  }
  return out;
}

function vague(snap: GateSnapshot, ctx: CheckContext): Violation[] {
  const out: Violation[] = [];
  for (const d of snap.docs) {
    const words = ctx.domain.vagueWords?.[d.meta.language] ?? [];
    if (words.length === 0) continue;
    const lines = (snap.texts.get(d.path) ?? '').split('\n');
    const patterns = words.map((w) => ({ ...w, re: wordPattern(w.word) }));
    for (const [line, code] of requirementLines(d)) {
      const text = lines[line - 1] ?? '';
      for (const w of patterns) {
        if (text.match(w.re) === null) continue;
        out.push({
          kind: 'rule',
          check: 'CHK-COR-09',
          docId: d.meta.id,
          code,
          line,
          message: `Từ mơ hồ "${w.word}"${w.hint ? `; gợi ý: ${w.hint}` : ''}`,
        });
      }
    }
  }
  return out;
}

function avoided(snap: GateSnapshot, ctx: CheckContext): Violation[] {
  const out: Violation[] = [];
  const all = ctx.domain.avoidWords ?? [];
  for (const d of snap.docs) {
    const lang: DocLanguage = d.meta.language;
    const patterns = all
      .filter((w) => w.language === lang)
      .map((w) => ({ ...w, re: wordPattern(w.word) }));
    if (patterns.length === 0) continue;
    const lines = (snap.texts.get(d.path) ?? '').split('\n');
    const fenced = fencedLines(lines);
    for (const [k, text] of lines.entries()) {
      if (fenced.has(k + 1)) continue;
      for (const w of patterns) {
        if (text.match(w.re) === null) continue;
        out.push({
          kind: 'rule',
          check: 'CHK-COR-10',
          docId: d.meta.id,
          line: k + 1,
          message: `Từ không dùng "${w.word}"${w.use ? `; dùng "${w.use}"` : ''}`,
        });
      }
    }
  }
  return out;
}

export const COR_WORD_CHECKS: readonly CheckDefinition[] = [
  {
    code: 'CHK-COR-09',
    kind: (g) => (g === 2 ? 'block' : 'flag'),
    gates: 'all',
    run: (s, c) => ({ violations: vague(s, c) }),
  },
  {
    code: 'CHK-COR-10',
    kind: () => 'flag',
    gates: 'all',
    run: (s, c) => ({ violations: avoided(s, c) }),
  },
];
