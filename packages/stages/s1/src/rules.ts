/**
 * Quy tắc của giai đoạn 1 (mục 5 của DDD-01; TSK-077): phiếu ý tưởng và tệp đính kèm, hỏi đáp,
 * nguồn và số liệu (BR-S1-21, BR-S1-22, BR-S1-23), điểm mở, tách BRD. Mọi hàm là hàm thuần; bên gọi
 * (điểm cuối, CHK) đọc dữ liệu và ghi kết quả trong một commit.
 */
import type { FrontMatter, Section } from '@sdlc-studio/core/docstore';
import { err, ok, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';

import {
  ATTACHMENT_EXTENSIONS,
  ATTACHMENT_MAX_BYTES,
  IDEA_FIELD_MAX,
  IDEA_FIELD_MIN,
  type Claim,
  type ClarifyQuestion,
  type DataPoint,
  type IdeaBrief,
  type MarketReview,
  type OpenItem,
  type Source,
  type SourceStatus,
} from './model.js';
import { ATTACHMENTS_DIR } from './store.js';

// ---------------------------------------------------------------------------------------------
// Phiếu ý tưởng và tệp đính kèm (mục 5.1)

export const IDEA_TEXT_FIELDS = ['problem', 'users', 'outcome', 'constraints'] as const;

/**
 * Giá trị "không có ràng buộc" của trường Ràng buộc đã biết (SRS-01, nhãn trường SCR-25): nhận dù
 * ngắn hơn 10 ký tự (DEF-P4-033). So không phân biệt hoa thường, sau khi bỏ khoảng trắng đầu cuối.
 */
export const NO_CONSTRAINTS = ['Không có', 'None'] as const;

export const isNoConstraints = (v: string): boolean =>
  NO_CONSTRAINTS.some((x) => x.toLocaleLowerCase('vi') === v.trim().toLocaleLowerCase('vi'));

/** Kiểm 4 trường của phiếu ý tưởng sau khi bỏ khoảng trắng đầu cuối (ERR-S1-01). */
export function checkIdea(idea: IdeaBrief): Result<IdeaBrief> {
  const trimmed: Record<string, string> = {};
  for (const f of IDEA_TEXT_FIELDS) {
    const v = (idea[f] ?? '').trim();
    if (f === 'constraints' && isNoConstraints(v)) {
      trimmed[f] = v;
      continue;
    }
    if (v.length < IDEA_FIELD_MIN || v.length > IDEA_FIELD_MAX) {
      return err('ERR-S1-01', { field: f, min: IDEA_FIELD_MIN, max: IDEA_FIELD_MAX });
    }
    trimmed[f] = v;
  }
  return ok({
    ...(trimmed as Pick<IdeaBrief, (typeof IDEA_TEXT_FIELDS)[number]>),
    ...(idea.attachments && idea.attachments.length > 0
      ? { attachments: [...idea.attachments] }
      : {}),
  });
}

const startsWith = (bytes: Uint8Array, sig: readonly number[]) =>
  sig.every((b, i) => bytes[i] === b);

function isText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

const SIGNATURES: Readonly<
  Record<(typeof ATTACHMENT_EXTENSIONS)[number], (b: Uint8Array) => boolean>
> = {
  pdf: (b) => startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d]),
  docx: (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]),
  xlsx: (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]),
  png: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  jpg: (b) => startsWith(b, [0xff, 0xd8, 0xff]),
  md: isText,
  txt: isText,
};

/**
 * Tên tệp đính kèm an toàn: chỉ phần tên (bỏ thư mục), thay ký tự không hợp lệ bằng `-`. Tên rỗng
 * hoặc chỉ có dấu chấm thì `undefined`.
 */
export function safeAttachmentName(name: string): string | undefined {
  const base = name.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  const clean = base.replace(/[\u0000-\u001f<>:"|?*]/g, '-').trim();
  return clean === '' || /^\.+$/.test(clean) ? undefined : clean;
}

/** Kiểm một tệp đính kèm: cỡ, đuôi, chữ ký đầu tệp (ERR-S1-04). Trả đường dẫn lưu trong repo. */
export function checkAttachment(name: string, bytes: Uint8Array): Result<{ path: string }> {
  const safe = safeAttachmentName(name);
  // Định dạng viết hoa như SRS-01 ("PDF, DOCX, ...") để hiện trong thông báo (DEF-P4-061).
  const limit = {
    maxBytes: ATTACHMENT_MAX_BYTES,
    extensions: ATTACHMENT_EXTENSIONS.map((x) => x.toUpperCase()).join(', '),
  };
  if (safe === undefined) return err('ERR-S1-04', { ...limit, reason: 'name' });
  if (bytes.byteLength > ATTACHMENT_MAX_BYTES)
    return err('ERR-S1-04', { ...limit, reason: 'size' });
  const ext = /\.([A-Za-z0-9]+)$/.exec(safe)?.[1]?.toLowerCase();
  const known = ext === 'jpeg' ? 'jpg' : ext;
  if (known === undefined || !(ATTACHMENT_EXTENSIONS as readonly string[]).includes(known)) {
    return err('ERR-S1-04', { ...limit, reason: 'type' });
  }
  if (!SIGNATURES[known as keyof typeof SIGNATURES](bytes)) {
    return err('ERR-S1-04', { ...limit, reason: 'signature' });
  }
  return ok({ path: `${ATTACHMENTS_DIR}/${safe}` });
}

// ---------------------------------------------------------------------------------------------
// Hỏi đáp làm rõ (mục 5.1, sơ đồ trạng thái ở mục 4)

/** Số câu hỏi còn `unanswered`; khác 0 thì `research`, `compose` bị từ chối (ERR-S1-02). */
export function requireAnswered(questions: readonly ClarifyQuestion[]): Result<void> {
  const n = questions.filter((q) => q.status === 'unanswered').length;
  return n === 0 ? ok(undefined) : err('ERR-S1-02', { n });
}

/** Hai phương án giữ chỗ của điểm mở sinh từ câu hỏi "chưa quyết định"; người soạn sửa sau. */
export const UNDECIDED_OPTIONS: readonly string[] = [
  'Phương án 1 (cần bổ sung)',
  'Phương án 2 (cần bổ sung)',
];

export interface AnswerInput {
  readonly status: 'answered' | 'undecided';
  readonly answer?: string;
}

export interface AnswerOutput {
  readonly questions: ClarifyQuestion[];
  readonly openItems: OpenItem[];
  readonly question: ClarifyQuestion;
  /** Điểm mở mới tạo; `undefined` khi trả lời hoặc câu hỏi đã có điểm mở. */
  readonly created?: OpenItem;
}

/**
 * Trả lời một câu hỏi, hoặc đánh dấu "chưa quyết định": tạo điểm mở số `nextOpenItemNo` với nội
 * dung là câu hỏi, `blocking = none`, ghi số vào `openItem` (mục 5.1). Không có câu hỏi thì SYS-03;
 * trả lời trống thì ERR-S1-01.
 */
export function answerQuestion(
  questions: readonly ClarifyQuestion[],
  openItems: readonly OpenItem[],
  id: number,
  input: AnswerInput,
  nextOpenItemNo: number,
): Result<AnswerOutput> {
  const q = questions.find((x) => x.id === id);
  if (q === undefined) return err('SYS-03', { questionId: id });
  const answer = (input.answer ?? '').trim();
  let question: ClarifyQuestion;
  let created: OpenItem | undefined;
  if (input.status === 'answered') {
    if (answer === '') return err('ERR-S1-01', { field: 'answer' });
    question = { id: q.id, content: q.content, status: 'answered', answer };
  } else {
    const linked = q.openItem;
    if (linked === undefined || !openItems.some((o) => o.no === linked)) {
      created = {
        no: nextOpenItemNo,
        content: q.content,
        options: [...UNDECIDED_OPTIONS],
        blocking: 'none',
      };
    }
    question = {
      id: q.id,
      content: q.content,
      status: 'undecided',
      ...(answer === '' ? {} : { answer }),
      openItem: created?.no ?? (linked as number),
    };
  }
  return ok({
    questions: questions.map((x) => (x.id === id ? question : x)),
    openItems: created ? [...openItems, created] : [...openItems],
    question,
    ...(created ? { created } : {}),
  });
}

// ---------------------------------------------------------------------------------------------
// Nguồn, số liệu, nhận định (mục 5.2)

const DAY_MS = 86_400_000;

/** Ngày lịch UTC (`YYYY-MM-DD`) của một thời điểm RFC 3339 hoặc một ngày. */
export function utcDay(at: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(at) ? at : new Date(at).toISOString().slice(0, 10);
}

/**
 * Tuổi của số liệu theo BR-S1-21: số ngày lịch từ `retrievedOn` tới ngày (UTC) của `at`. Ví dụ: lấy
 * 2026-11-28, nộp 2027-02-26 là 90 ngày.
 */
export function dataAgeDays(retrievedOn: string, at: string): number {
  const a = Date.parse(`${retrievedOn}T00:00:00Z`);
  const b = Date.parse(`${utcDay(at)}T00:00:00Z`);
  return Math.round((b - a) / DAY_MS);
}

export const DEFAULT_MAX_DATA_AGE_DAYS = 90;

/** Số liệu quá tuổi khi tuổi lớn hơn N (BR-S1-21). */
export const isStale = (age: number, maxDays: number): boolean => age > maxDays;

export interface SourceSet {
  readonly sources: readonly Source[];
  readonly dataPoints: readonly DataPoint[];
  readonly claims: readonly Claim[];
}

export interface MarkSourceOutput {
  readonly sources: Source[];
  readonly dataPoints: DataPoint[];
  readonly claims: Claim[];
  readonly source: Source;
  /** Số liệu, nhận định đang "cần sửa" do nguồn này, sau khi đánh dấu (FR-S1-07). */
  readonly needsFix: { readonly dataPoints: number[]; readonly claims: number[] };
}

/**
 * Đánh dấu nguồn `no` là `used` hoặc `unused` (mục 5.2). Số liệu có `sourceNo = no` cần sửa khi
 * nguồn không dùng; nhận định `derived` có nguồn này cần sửa khi không còn nguồn `used` nào. Đánh
 * dấu dùng lại thì tính lại theo cùng quy tắc. Không có nguồn thì SYS-03.
 */
export function markSource(
  set: SourceSet,
  no: number,
  status: SourceStatus,
): Result<MarkSourceOutput> {
  const current = set.sources.find((s) => s.no === no);
  if (current === undefined) return err('SYS-03', { sourceNo: no });
  const source: Source = { ...current, status };
  const sources = set.sources.map((s) => (s.no === no ? source : s));
  const used = new Set(sources.filter((s) => s.status === 'used').map((s) => s.no));
  const dataPoints = set.dataPoints.map((d) =>
    d.sourceNo === no ? { ...d, needsFix: status === 'unused' } : d,
  );
  const claims = set.claims.map((c) =>
    c.kind === 'derived' && (c.sourceNos ?? []).includes(no)
      ? { ...c, needsFix: !(c.sourceNos ?? []).some((n) => used.has(n)) }
      : c,
  );
  return ok({
    sources,
    dataPoints,
    claims,
    source,
    needsFix: {
      dataPoints: dataPoints.filter((d) => d.sourceNo === no && d.needsFix).map((d) => d.id),
      claims: claims.filter((c) => (c.sourceNos ?? []).includes(no) && c.needsFix).map((c) => c.id),
    },
  });
}

/** Tên tệp của một đường dẫn đính kèm. */
const baseName = (p: string) => p.split('/').pop() ?? p;

/**
 * Vấn đề nguồn của một số liệu theo BR-S1-01, BR-S1-22 (CHK-S1-01): nguồn không tồn tại, nguồn đã
 * đánh dấu không dùng, nguồn là tên tài liệu mà không có tệp tải lên tương ứng. Nguồn "chủ sản
 * phẩm" đạt khi số liệu có ngày lấy (bắt buộc theo lược đồ). Không có vấn đề thì `undefined`.
 */
export function sourceProblem(
  point: DataPoint,
  sources: readonly Source[],
  attachments: readonly string[],
): string | undefined {
  const s = sources.find((x) => x.no === point.sourceNo);
  if (s === undefined) return `nguồn số ${point.sourceNo} không có trong danh mục nguồn`;
  if (s.status === 'unused') return `nguồn số ${s.no} đã đánh dấu không dùng`;
  if (s.kind === 'upload') {
    const ref = s.ref.trim();
    const found = attachments.some((a) => a === ref || baseName(a) === baseName(ref));
    if (!found) return `nguồn "${ref}" không có tệp tải lên tương ứng`;
  }
  if (s.kind === 'url' && !/^https?:\/\//i.test(s.ref)) {
    return `nguồn số ${s.no} không phải đường dẫn http hoặc https`;
  }
  return undefined;
}

/** Nguồn cần kiểm qua API-06: loại `url`, trạng thái `used` (mục 9). */
export const linkSources = (sources: readonly Source[]): Source[] =>
  sources.filter((s) => s.kind === 'url' && s.status === 'used');

/** Bản ghi rà soát còn hiệu lực khi commit nội dung của báo cáo chưa đổi (mục 5.2, ERR-S1-05). */
export function reviewValid(review: MarketReview | undefined, reportCommit: string): boolean {
  return review !== undefined && review.contentCommit === reportCommit;
}

// ---------------------------------------------------------------------------------------------
// Điểm mở (mục 5.3)

/** Chọn phương án cho điểm mở khi BRD đã ký: cần CR Đã duyệt có BRD trong danh sách tác động. */
export function canDecide(brdSigned: boolean, approvedCrTouchesBrd: boolean): Result<void> {
  return brdSigned && !approvedCrTouchesBrd ? err('ERR-S1-03', {}) : ok(undefined);
}

export interface DecideOutput {
  readonly openItems: OpenItem[];
  readonly questions: ClarifyQuestion[];
  readonly item: OpenItem;
}

/**
 * Ghi quyết định cho điểm mở `no` ngày `today` (`YYYY-MM-DD`): quyết định cũ kèm ngày vào
 * `history`. Câu hỏi "chưa quyết định" gắn với điểm mở chuyển sang "đã trả lời" với câu trả lời là
 * quyết định (mục 4). Không có điểm mở thì SYS-03; quyết định trống thì SYS-02.
 */
export function decideOpenItem(
  openItems: readonly OpenItem[],
  questions: readonly ClarifyQuestion[],
  no: number,
  decision: string,
  today: string,
): Result<DecideOutput> {
  const cur = openItems.find((o) => o.no === no);
  if (cur === undefined) return err('SYS-03', { itemId: no });
  const d = decision.trim();
  if (d === '') return err('SYS-02', { decision: '' });
  const prev = cur.decision?.trim();
  const history = [
    ...(cur.history ?? []),
    ...(prev ? [cur.decidedOn ? `${prev} (${cur.decidedOn})` : prev] : []),
  ];
  const item: OpenItem = {
    ...cur,
    decision: d,
    decidedOn: today,
    ...(history.length > 0 ? { history } : {}),
  };
  return ok({
    openItems: openItems.map((o) => (o.no === no ? item : o)),
    questions: questions.map((q) =>
      q.status === 'undecided' && q.openItem === no
        ? { id: q.id, content: q.content, status: 'answered', answer: d, openItem: no }
        : q,
    ),
    item,
  });
}

/**
 * Mô tả dòng bảng ghi nhận thay đổi khi ghi quyết định điểm mở (BR-S1-04): lần đầu "Chọn phương án:
 * D"; đổi quyết định thì ghi cả giá trị cũ "Đổi phương án: C thành D" (DEF-P4-036). Hàm thuần.
 */
export function decisionChangeText(
  prev: string | undefined,
  next: string,
  lang: 'vi' | 'en',
): string {
  const old = prev?.trim();
  if (old && old !== next)
    return lang === 'vi'
      ? `Đổi phương án: ${old} thành ${next}`
      : `Option changed: ${old} to ${next}`;
  return lang === 'vi' ? `Chọn phương án: ${next}` : `Option chosen: ${next}`;
}

/**
 * Cập nhật các đoạn còn ghi "(chờ xác nhận, Open item n)" (bản en "(to be confirmed, Open item n)")
 * của điểm mở `no` vừa có quyết định thành "(đã quyết định, Open item n: <quyết định>)" (FR-S1-12,
 * DEF-P4-035), để CHK-S1-10 không còn đếm. Quyết định gộp thành một dòng. Hàm thuần.
 */
export function resolveOpenItemMarkers(
  text: string,
  no: number,
  decision: string,
  lang: 'vi' | 'en',
): string {
  const d = decision.replace(/\s+/g, ' ').trim();
  const marker = new RegExp(`\\((?:chờ xác nhận|to be confirmed), Open item ${no}\\)`, 'gi');
  const done =
    lang === 'vi' ? `(đã quyết định, Open item ${no}: ${d})` : `(decided, Open item ${no}: ${d})`;
  return text.replace(marker, () => done);
}

// ---------------------------------------------------------------------------------------------
// Tách BRD (mục 5.4)

export interface SplitPart {
  /** Mã tài liệu của BRD chi tiết, ví dụ `BRD-01`. */
  readonly id: string;
  /** Tên tệp không có ngôn ngữ và đuôi, ví dụ `brd-01-nghien-cuu`. */
  readonly fileName: string;
  readonly title: string;
  /** Khóa của các mục cấp 2 của BRD tổng quan. */
  readonly sectionIds: readonly string[];
}

export interface SplitSource {
  readonly path: string;
  readonly text: string;
  readonly meta: FrontMatter;
  readonly sections: readonly Section[];
}

export interface SplitOutput {
  readonly overview: { readonly path: string; readonly text: string };
  readonly details: readonly { readonly path: string; readonly text: string }[];
}

const FILE_NAME = /^brd-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DOC_ID = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+$/;

/**
 * Tách một tệp BRD tổng quan (một ngôn ngữ) theo `parts`: mỗi phần thành một BRD chi tiết có
 * `parent` là BRD tổng quan, chuyển nguyên văn các mục được chọn; BRD tổng quan giữ tiêu đề mục và
 * một dòng liên kết. Mã không đổi nên mỗi mã khai báo vẫn ở đúng một tệp. Phần không hợp lệ (mục
 * không phải cấp 2, mục thuộc hai phần, tên tệp, mã tài liệu) thì SYS-02.
 */
export function splitBrd(
  source: SplitSource,
  parts: readonly SplitPart[],
  date: string,
): Result<SplitOutput> {
  if (parts.length === 0) return err('SYS-02', { parts: 0 });
  const lang = source.meta.language;
  const dir = source.path.slice(0, source.path.lastIndexOf('/'));
  const level2 = new Map(source.sections.filter((s) => s.level === 2).map((s) => [s.id, s]));
  const taken = new Set<string>();
  for (const p of parts) {
    if (!FILE_NAME.test(p.fileName)) return err('SYS-02', { fileName: p.fileName });
    if (!DOC_ID.test(p.id) || p.id === source.meta.id) return err('SYS-02', { id: p.id });
    if (p.title.trim() === '' || p.sectionIds.length === 0) return err('SYS-02', { part: p.id });
    for (const id of p.sectionIds) {
      if (!level2.has(id) || taken.has(id)) return err('SYS-02', { sectionId: id });
      taken.add(id);
    }
  }
  const lines = source.text.split('\n');
  const vi = lang === 'vi';
  const replaced = new Map<number, { end: number; link: string[] }>();
  const details = parts.map((p) => {
    const path = `${dir}/${p.fileName}.${lang}.md`;
    const moved: string[] = [];
    for (const id of p.sectionIds) {
      const s = level2.get(id) as Section;
      const body = lines.slice(s.lineStart - 1, s.lineEnd);
      while (body.length > 0 && (body[body.length - 1] ?? '').trim() === '') body.pop();
      moved.push(...body, '');
      const headIndex = body.findIndex((l) => /^##\s/.test(l));
      replaced.set(s.lineStart, {
        end: s.lineEnd,
        link: [
          ...body.slice(0, headIndex + 1),
          '',
          vi
            ? `Nội dung chuyển sang [${p.id}](${p.fileName}.${lang}.md).`
            : `Moved to [${p.id}](${p.fileName}.${lang}.md).`,
          '',
        ],
      });
    }
    const meta = {
      sdlc: 1,
      id: p.id,
      type: 'BRD',
      stage: source.meta.stage,
      title: p.title,
      language: lang,
      version: '0.1',
      parent: source.meta.id,
      ...(source.meta.translationOf ? { translationOf: p.id } : {}),
      template: 'brd-detail@1',
    };
    const changelog = vi
      ? [
          '## Bảng ghi nhận thay đổi',
          '',
          '<!-- sdlc:changelog -->',
          '| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |',
          '|---|---|---|---|---|---|',
          `| (chưa có) | ${date} | Toàn bộ | Tách từ ${source.meta.id} | Tách BRD | 0.1 |`,
        ]
      : [
          '## Change log',
          '',
          '<!-- sdlc:changelog -->',
          '| Old version | Date | Location | Description | Reason | New version |',
          '|---|---|---|---|---|---|',
          `| (none) | ${date} | Whole document | Split from ${source.meta.id} | BRD split | 0.1 |`,
        ];
    const text = [
      '---',
      stringifyYaml(meta).trimEnd(),
      '---',
      `# ${p.id}. ${p.title}`,
      '',
      ...changelog,
      '',
      ...moved,
    ]
      .join('\n')
      .replace(/\n+$/, '\n');
    return { path, text };
  });
  const out: string[] = [];
  for (let i = 1; i <= lines.length; i++) {
    const r = replaced.get(i);
    if (r) {
      out.push(...r.link);
      i = r.end;
      continue;
    }
    out.push(lines[i - 1] ?? '');
  }
  return ok({
    overview: { path: source.path, text: out.join('\n') },
    details,
  });
}
