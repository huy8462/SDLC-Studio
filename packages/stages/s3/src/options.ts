/**
 * Phương án kiến trúc và ADR (mục 5.2 của DDD-03; FR-S3-02, FR-S3-03, BR-S3-22, BR-S3-23; TSK-091).
 * Phần thuần: kiểm điều kiện chọn, đặt `chosen`, lập nội dung ADR, sửa sổ ADR trong văn bản. Máy chủ
 * cấp mã ADR rồi ghi `options.yaml` và sổ ADR trong một commit (`routes.ts`).
 */
import { columnOf, declaredTables, proseMask } from '@sdlc-studio/core/docstore';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import {
  OPTIONS_MAX,
  OPTIONS_MIN,
  optionId,
  parseOptionId,
  validateRatings,
  type ArchDecision,
  type ArchOption,
  type NfrRating,
} from './model.js';
import { ADR_STATUS_LABEL, readAdrDetails, readAdrRows, type AdrStatus } from './tsd.js';

export type Lang = 'vi' | 'en';

/** Phương án kèm mã trong đường dẫn. */
export interface OptionRef {
  readonly id: string;
  readonly index: number;
  readonly option: ArchOption;
}

/** Mọi phương án kèm `optionId` (khóa quyết định và số thứ tự trong quyết định, từ 1). */
export function optionRefs(options: readonly ArchOption[]): OptionRef[] {
  const seen = new Map<string, number>();
  return options.map((option, index) => {
    const n = (seen.get(option.decisionKey) ?? 0) + 1;
    seen.set(option.decisionKey, n);
    return { id: optionId(option.decisionKey, n), index, option };
  });
}

/** Phương án theo mã; không có thì `undefined`. */
export function findOption(options: readonly ArchOption[], id: string): OptionRef | undefined {
  if (!parseOptionId(id)) return undefined;
  return optionRefs(options).find((r) => r.id === id);
}

/** Quyết định có số phương án ngoài khoảng 2 đến 3 (kiểm khi tác tử commit `options.yaml`). */
export function decisionsOutOfRange(options: readonly ArchOption[]): string[] {
  const count = new Map<string, number>();
  for (const o of options) count.set(o.decisionKey, (count.get(o.decisionKey) ?? 0) + 1);
  return [...count].filter(([, n]) => n > OPTIONS_MAX).map(([k]) => k);
}

/** NFR còn trống (không có dòng, hoặc lý do rỗng) của một phương án (ERR-S3-04). */
export function missingRatings(option: ArchOption, nfrs: readonly string[]): string[] {
  const rated = new Set(option.ratings.filter((r) => r.reason.trim() !== '').map((r) => r.nfr));
  return nfrs.filter((n) => !rated.has(n));
}

/** `saveOptionRatings`: thay toàn bộ mức đáp ứng của một phương án. */
export function withRatings(
  options: readonly ArchOption[],
  id: string,
  ratings: unknown,
): Result<ArchOption[]> {
  const ref = findOption(options, id);
  if (!ref) return err('SYS-03', { optionId: id });
  const checked = validateRatings(ratings, { code: 'SYS-02' });
  if (!checked.ok) return checked;
  const nfrs = checked.value.map((r) => r.nfr);
  if (new Set(nfrs).size !== nfrs.length)
    return err('SYS-02', { field: 'ratings', reason: 'NFR lặp lại' });
  return ok(options.map((o, i) => (i === ref.index ? { ...o, ratings: checked.value } : o)));
}

/**
 * Bước 1 đến 3 của `chooseArchOption`: dưới 2 phương án cùng quyết định là ERR-S3-01; thiếu mức đáp
 * ứng của NFR trong `nfrs` là ERR-S3-04 kèm danh sách. Đạt thì trả danh sách phương án với `chosen`
 * mới.
 */
export function choose(
  options: readonly ArchOption[],
  id: string,
  nfrs: readonly string[],
): Result<{ options: ArchOption[]; chosen: ArchOption; others: ArchOption[] }> {
  const ref = findOption(options, id);
  if (!ref) return err('SYS-03', { optionId: id });
  const key = ref.option.decisionKey;
  const same = options.filter((o) => o.decisionKey === key);
  if (same.length < OPTIONS_MIN) return err('ERR-S3-01', { decisionKey: key, count: same.length });
  const missing = missingRatings(ref.option, nfrs);
  if (missing.length > 0) return err('ERR-S3-04', { nfrs: missing.join(', ') });
  const next = options.map((o, i) =>
    o.decisionKey === key ? { ...o, chosen: i === ref.index } : o,
  );
  return ok({
    options: next,
    chosen: next[ref.index] as ArchOption,
    others: next.filter((o, i) => o.decisionKey === key && i !== ref.index),
  });
}

/** Nội dung một ADR (bảng 6 dòng của mục 3.3). */
export interface AdrContent {
  readonly title: string;
  readonly status: AdrStatus;
  readonly context: string;
  readonly decision: string;
  readonly rejected: string;
  readonly consequences: string;
  readonly nfrs: readonly string[];
  readonly replacedBy?: string;
}

const LABELS: Record<Lang, Record<string, string>> = {
  vi: {
    item: 'Mục',
    content: 'Nội dung',
    status: 'Trạng thái',
    context: 'Bối cảnh',
    decision: 'Quyết định',
    rejected: 'Phương án đã loại',
    consequences: 'Hệ quả',
    nfrs: 'NFR liên quan',
    reason: 'Lý do chọn',
    pros: 'Ưu điểm',
    cons: 'Nhược điểm',
    replaces: 'Thay',
    supersededBy: 'bởi',
    none: '(không có)',
    register: 'Sổ ADR',
    code: 'Mã',
    title: 'Tiêu đề',
  },
  en: {
    item: 'Item',
    content: 'Content',
    status: 'Status',
    context: 'Context',
    decision: 'Decision',
    rejected: 'Rejected options',
    consequences: 'Consequences',
    nfrs: 'Related NFRs',
    reason: 'Reason',
    pros: 'Pros',
    cons: 'Cons',
    replaces: 'Replaces',
    supersededBy: 'by',
    none: '(none)',
    register: 'ADR register',
    code: 'Code',
    title: 'Title',
  },
};

/** Tiêu đề ADR lập từ phương án `option` của một quyết định (`adrFromChoice`). */
export function choiceTitle(
  decision: ArchDecision | undefined,
  decisionKey: string,
  option: Pick<ArchOption, 'name'>,
): string {
  return `${decision?.title ?? decisionKey}: ${option.name}`;
}

const sameText = (a: string, b: string) =>
  a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

/**
 * ADR Đã chọn của sổ `text` đã lập khi chọn phương án `option` của quyết định (nhận theo tiêu đề
 * `choiceTitle`). Chọn lại trong một quyết định đã có lựa chọn thì các ADR này chuyển Bị thay thế
 * (BR-S3-22). Hàm thuần.
 */
export function choiceAdrs(
  text: string,
  decision: ArchDecision | undefined,
  decisionKey: string,
  option: Pick<ArchOption, 'name'>,
): string[] {
  const title = choiceTitle(decision, decisionKey, option);
  return readAdrRows(text)
    .filter((r) => r.status === 'chosen' && sameText(r.title, title))
    .map((r) => r.code);
}

/**
 * Bước 4: ADR Đã chọn lập từ phương án được chọn (mục 5.2 của DDD-03). `replaces` là các ADR của lựa
 * chọn trước trong cùng quyết định, sẽ chuyển Bị thay thế; bối cảnh ghi các mã này.
 */
export function adrFromChoice(
  decision: ArchDecision | undefined,
  decisionKey: string,
  chosen: ArchOption,
  others: readonly ArchOption[],
  reason: string,
  lang: Lang,
  replaces: readonly string[] = [],
): AdrContent {
  const L = LABELS[lang];
  const title = decision?.title ?? decisionKey;
  const context = decision?.context?.trim() || title;
  return {
    title: choiceTitle(decision, decisionKey, chosen),
    status: 'chosen',
    context: replaces.length > 0 ? `${L['replaces']} ${replaces.join(', ')}. ${context}` : context,
    decision: `${chosen.name}. ${chosen.description} ${L['reason']}: ${reason.trim()}`,
    rejected:
      others.length > 0 ? others.map((o) => `${o.name}: ${o.cons}`).join('; ') : (L['none'] ?? ''),
    consequences: `${L['pros']}: ${chosen.pros}. ${L['cons']}: ${chosen.cons}`,
    nfrs: chosen.ratings.filter((r) => r.level !== 'fails').map((r) => r.nfr),
  };
}

/**
 * Một ô bảng Markdown an toàn: mọi kiểu ngắt dòng (kể cả CR đơn lẻ, U+0085, U+2028, U+2029) thành dấu
 * cách vì trình hiển thị CommonMark coi chúng là hết dòng và làm vỡ bảng; ký tự điều khiển khác bị bỏ;
 * `|` thành `\|`.
 */
const esc = (s: string) =>
  s
    .replace(/[\r\n\u0085\u2028\u2029]+/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\|/g, '\\|')
    .trim();

function statusText(status: AdrStatus, lang: Lang, replacedBy?: string): string {
  const label = ADR_STATUS_LABEL[lang][status];
  return status === 'superseded' && replacedBy
    ? `${label} ${LABELS[lang]['supersededBy'] ?? ''} ${replacedBy}`
    : label;
}

const ADR_COLUMNS: readonly [RegExp, (code: string, a: AdrContent, lang: Lang) => string][] = [
  [/^(mã|code|id)$/i, (code) => code],
  [/^(tiêu đề|title|tên|name)$/i, (_c, a) => a.title],
  [/^(trạng thái|status)$/i, (_c, a, lang) => statusText(a.status, lang, a.replacedBy)],
  [/^(nfr liên quan|related nfrs?|nfr)$/i, (_c, a) => a.nfrs.join(', ')],
  [/^(adr thay thế|superseded by|replaced by)$/i, (_c, a) => a.replacedBy ?? ''],
];

/** Mục sổ ADR rỗng (bảng `declares=ADR` chưa có dòng) thêm vào cuối một TSD chưa có sổ ADR. */
export function withAdrTable(text: string, lang: Lang): string {
  if (declaredTables(text).some((t) => t.kind === 'ADR')) return text;
  const L = LABELS[lang];
  const section = [
    `## ${L['register']}`,
    '',
    '<!-- sdlc:table declares=ADR -->',
    `| ${L['code']} | ${L['title']} | ${L['status']} | ${L['nfrs']} |`,
    '|---|---|---|---|',
    '',
  ];
  return text.replace(/\n*$/, '\n\n') + section.join('\n');
}

/**
 * Thêm một ADR vào sổ ADR: một dòng cuối bảng `declares=ADR` và một mục chi tiết cuối tệp. TSD chưa có
 * bảng thì thêm mục sổ ADR trước (test Windows Pha 2: dự án mới không chọn được phương án).
 */
export function insertAdr(text0: string, code: string, a: AdrContent, lang: Lang): Result<string> {
  const text = withAdrTable(text0, lang);
  const table = declaredTables(text).find((t) => t.kind === 'ADR');
  if (!table) return err('ERR-TRC-01', { reason: 'sổ ADR không có bảng declares=ADR' });
  if (readAdrRows(text).some((r) => r.code === code)) return err('SYS-02', { field: 'adr', code });
  const cells = table.header.map((h) => {
    const col = ADR_COLUMNS.find(([re]) => re.test(h.trim()));
    return col ? esc(col[1](code, a, lang)) : '';
  });
  const lines = text.split('\n');
  const after = table.rows.at(-1)?.line ?? table.line + 1;
  lines.splice(after, 0, `| ${cells.join(' | ')} |`);
  const L = LABELS[lang];
  const body = [
    '',
    `## ${code}. ${esc(a.title)}`,
    '',
    `| ${L['item']} | ${L['content']} |`,
    '|---|---|',
    `| ${L['status']} | ${esc(statusText(a.status, lang, a.replacedBy))} |`,
    `| ${L['context']} | ${esc(a.context)} |`,
    `| ${L['decision']} | ${esc(a.decision)} |`,
    `| ${L['rejected']} | ${esc(a.rejected)} |`,
    `| ${L['consequences']} | ${esc(a.consequences)} |`,
    `| ${L['nfrs']} | ${a.nfrs.join(', ') || (L['none'] ?? '')} |`,
  ];
  const out = lines.join('\n').replace(/\n*$/, '\n');
  return ok(out + body.join('\n') + '\n');
}

/** Đổi trạng thái một ADR ở dòng bảng và ở dòng "Trạng thái" của mục chi tiết. */
export function setAdrStatus(
  text: string,
  code: string,
  status: AdrStatus,
  lang: Lang,
  replacedBy?: string,
): Result<string> {
  const table = declaredTables(text).find((t) => t.kind === 'ADR');
  const row = table?.rows.find(
    (r) => (r.cells[Math.max(0, columnOf(table.header, /^(mã|code|id)$/i))] ?? '').trim() === code,
  );
  if (!table || !row) return err('SYS-03', { adr: code });
  const lines = text.split('\n');
  const label = esc(statusText(status, lang, replacedBy));
  const cells = [...row.cells];
  const si = columnOf(table.header, /^(trạng thái|status)$/i);
  const ri = columnOf(table.header, /^(adr thay thế|superseded by|replaced by)$/i);
  if (ri >= 0 && replacedBy) cells[ri] = replacedBy;
  // `row.cells` đã bỏ thoát `\|`; thoát lại mọi ô khi viết dòng (nhãn trạng thái đã thoát sẵn).
  const out = cells.map((c, i) => (i === si ? label : esc(c)));
  lines[row.line - 1] = `| ${out.join(' | ')} |`;
  const detail = readAdrDetails(text).find((d) => d.code === code);
  if (detail) {
    const prose = proseMask(lines);
    for (let i = detail.line; i < lines.length; i++) {
      if (!prose[i]) continue;
      const l = lines[i] ?? '';
      if (/^#{1,4}\s/.test(l)) break;
      const m = /^\|\s*(Trạng thái|Status)\s*\|/.exec(l);
      if (m) {
        lines[i] = `| ${m[1]} | ${label} |`;
        break;
      }
    }
  }
  return ok(lines.join('\n'));
}

/** Nội dung ADR mới thay một ADR Đã chọn (`supersedeAdr`). */
export function adrReplacing(
  old: { code: string; title: string; nfrs: readonly string[] },
  reason: string,
  lang: Lang,
): AdrContent {
  const L = LABELS[lang];
  return {
    title: `${L['replaces']} ${old.code}: ${old.title}`,
    status: 'chosen',
    context: `${L['replaces']} ${old.code}. ${reason.trim()}`,
    decision: reason.trim(),
    rejected: `${old.code}: ${old.title}`,
    consequences: `${old.code} → ${ADR_STATUS_LABEL[lang].superseded}`,
    nfrs: old.nfrs,
  };
}

export type { NfrRating };
