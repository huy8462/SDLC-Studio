/**
 * CHK-COR-05 (mục 8 của DDD-00; TSK-044): so mục của tài liệu với template của gói miền ghi ở
 * trường `template` (bản gốc; bản dịch bỏ qua). Mục bắt buộc thiếu, mục chỉ có khoảng trắng, chuỗi `{{...}}` hoặc dòng chữ
 * mẫu của template còn trong tài liệu là vi phạm. Tài liệu không ghi `template` thì bỏ qua.
 */
import type { Section } from '../../docstore/index.js';
import { foldText, type Violation } from '../../trace/index.js';
import type { GateSnapshot } from '../snapshot.js';
import type { CheckContext, CheckDefinition, TemplateSpec } from './registry.js';

/** Tiêu đề mục để so: bỏ số thứ tự đầu dòng, bỏ dấu, chữ thường. */
export const sectionKey = (title: string): string =>
  foldText(title.replace(/^\d+(\.\d+)*\.?\s+/, '').trim());

const SAMPLE_LINE = /^>\s*(Hướng dẫn|Guidance)\b/;

/** Đọc template: mục cấp 2 là mục bắt buộc, dòng "Hướng dẫn" là chữ mẫu. Hàm thuần. */
export function templateSpecFromText(id: string, text: string): TemplateSpec {
  const sections: string[] = [];
  const samples: string[] = [];
  let inFence = false;
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    if (line.startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    const h = /^## (.+)$/.exec(line);
    if (h?.[1]) sections.push(h[1].replace(/^\d+(\.\d+)*\.?\s+/, '').trim());
    if (SAMPLE_LINE.test(line)) samples.push(line.trim());
  }
  return { id, sections, samples };
}

/** Dòng cuối (gồm cả mục con) của mục thứ `i`. */
function endOf(sections: readonly Section[], i: number, lineCount: number): number {
  const s = sections[i];
  if (s === undefined) return lineCount;
  const next = sections.slice(i + 1).find((x) => x.level <= s.level);
  return next ? next.lineStart - 1 : lineCount;
}

function checkTemplate(snap: GateSnapshot, ctx: CheckContext): Violation[] {
  const out: Violation[] = [];
  for (const d of snap.docs) {
    const id = d.meta.template;
    if (id === undefined) continue;
    // Bản dịch giữ trường `template` của bản gốc nhưng tiêu đề mục ở ngôn ngữ khác; mục của bản dịch
    // được kiểm theo bản gốc ở CHK-COR-06 (test Windows Pha 3: 21 vi phạm trên bản en của tài liệu TEST).
    if (d.meta.translationOf !== undefined) continue;
    const base = { kind: 'rule' as const, check: 'CHK-COR-05', docId: d.meta.id };
    const spec = ctx.domain.templates?.[id];
    if (spec === undefined) {
      out.push({ ...base, line: 1, message: `Không có template ${id} trong gói miền` });
      continue;
    }
    const lines = (snap.texts.get(d.path) ?? '').split('\n');
    const sections = d.parsed.sections;
    const byKey = new Map(sections.map((s, i) => [sectionKey(s.title), i]));
    for (const title of spec.sections) {
      const i = byKey.get(sectionKey(title));
      const s = i === undefined ? undefined : sections[i];
      if (i === undefined || s === undefined) {
        out.push({ ...base, message: `Thiếu mục bắt buộc "${title}" của template ${id}` });
        continue;
      }
      const body = lines.slice(s.lineStart, endOf(sections, i, d.parsed.lineCount));
      if (body.every((l) => l.trim() === '')) {
        out.push({
          ...base,
          sectionId: s.id,
          line: s.lineStart,
          message: `Mục "${title}" chưa có nội dung`,
        });
      }
    }
    const samples = new Set(spec.samples);
    for (const [k, raw] of lines.entries()) {
      const line = raw.trim();
      if (/\{\{[^}]*\}\}/.test(line)) {
        out.push({ ...base, line: k + 1, message: `Còn chỗ trống của template: ${line}` });
      } else if (samples.has(line)) {
        out.push({ ...base, line: k + 1, message: 'Còn dòng hướng dẫn của template' });
      }
    }
  }
  return out;
}

export const COR_TEMPLATE_CHECKS: readonly CheckDefinition[] = [
  {
    code: 'CHK-COR-05',
    kind: () => 'block',
    gates: 'all',
    run: (s, c) => ({ violations: checkTemplate(s, c) }),
  },
];
