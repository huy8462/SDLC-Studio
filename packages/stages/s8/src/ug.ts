/**
 * Hướng dẫn sử dụng: mục UG, mục xử lý lỗi và độ phủ (mục 3.3, 5.3 của DDD-08; FR-S8-05 đến 07,
 * FR-S8-16; BR-S8-24; TSK-171).
 *
 * `getUgCoverage`:
 * - SCR dành cho người dùng cuối: SCR khai báo trong SRS có pha nhỏ hơn hoặc bằng pha hiện tại và không
 *   đánh dấu "màn hình nội bộ". `missingScreens`: các SCR này không ở cột SCR của bước nào.
 * - ERR hiển thị cho người dùng cuối: ERR có đánh dấu ở cột "Hiển thị cho người dùng cuối"; cột vắng thì
 *   ERR có cột "Thông báo cho người dùng" không trống (BR-S8-24). `missingErrors`: không có dòng trong
 *   bảng `UGERR`, hoặc dòng có cột nguyên nhân hay cách xử lý trống.
 * - `itemIssues`: ERR có hai dòng; mục UG không ghi SCR, FR hoặc UC; dẫn tới SCR, FR, UC không còn trong SRS.
 */
import { allTables, columnOf, declaredTables, isBlankCell } from '@sdlc-studio/core/docstore';
import { headCommit, type Repo } from '@sdlc-studio/core/git';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import type { Violation } from '@sdlc-studio/core/trace';
import { textsUnder } from './s7-data.js';

import type { ErrorHelp } from './model.js';
import { UG_DIR } from './store.js';
import { attr, attributeTable, codesIn, contentHash, readItems } from './text.js';

export const SRS_DIR = 'docs/SRS';

export interface UgStep {
  readonly no: number;
  readonly action: string;
  readonly scrs: readonly string[];
  readonly image?: string;
  readonly line: number;
}

export interface UgItem {
  readonly code: string;
  readonly title: string;
  readonly file: string;
  readonly line: number;
  /** Vai trò của tệp hướng dẫn (`huong-dan-<vai trò>`). */
  readonly guide: string;
  readonly ucs: readonly string[];
  readonly roles: readonly string[];
  readonly purpose?: string;
  readonly scrs: readonly string[];
  readonly frs: readonly string[];
  readonly steps: readonly UgStep[];
  readonly hash: string;
}

export interface SrsScreen {
  readonly code: string;
  readonly name: string;
}

export interface SrsFacts {
  /** SCR dành cho người dùng cuối (BR-S8-24). */
  readonly screens: readonly SrsScreen[];
  /** Mọi SCR khai báo (để báo mục UG dẫn tới SCR không còn). */
  readonly allScreens: readonly string[];
  /** ERR hiển thị cho người dùng cuối. */
  readonly errors: readonly { readonly code: string; readonly message: string }[];
  readonly frs: readonly string[];
  readonly ucs: readonly string[];
}

export interface UgCoverage {
  readonly missingScreens: readonly string[];
  readonly missingErrors: readonly string[];
  readonly errorHelp: readonly ErrorHelp[];
  readonly itemIssues: readonly Violation[];
}

/** Tệp nguồn của hướng dẫn sử dụng. */
export const isUgDoc = (path: string): boolean =>
  path.startsWith(`${UG_DIR}/`) && path.endsWith('.md') && !path.startsWith(`${UG_DIR}/_data/`);

const guideOf = (file: string): string =>
  /huong-dan-([^/.]+)\./.exec(file)?.[1] ?? file.split('/').pop()?.split('.')[0] ?? '';

const SCR_COL = /^(scr|màn hình|screen)$/i;
const ACTION_COL = /thao tác|action/i;
const IMAGE_COL = /ảnh|image/i;
const NO_COL = /^(stt|số thứ tự|bước|#|no\.?|step)$/i;

/** Mọi mục UG của một tệp. Hàm thuần. */
export function parseUgItems(file: string, text: string): UgItem[] {
  return readItems(text, 'UG').map((item) => {
    const attrs = attributeTable(item.text);
    const steps: UgStep[] = [];
    const t = allTables(item.text).find(
      (x) => columnOf(x.header, SCR_COL) >= 0 && columnOf(x.header, ACTION_COL) >= 0,
    );
    if (t) {
      const si = columnOf(t.header, SCR_COL);
      const ai = columnOf(t.header, ACTION_COL);
      const ii = columnOf(t.header, IMAGE_COL);
      const ni = columnOf(t.header, NO_COL);
      t.rows.forEach((r, i) => {
        const image = ii >= 0 ? imageOf(r.cells[ii]) : undefined;
        steps.push({
          no: ni >= 0 ? Number.parseInt(r.cells[ni] ?? '', 10) || i + 1 : i + 1,
          action: (r.cells[ai] ?? '').trim(),
          scrs: codesIn(r.cells[si], 'SCR'),
          ...(image ? { image } : {}),
          line: item.line + r.line - 1,
        });
      });
    }
    const purpose = attr(attrs, /mục đích|purpose/i);
    const scrCell = attr(attrs, /\bscr\b|màn hình|screen/i);
    const frCell = attr(attrs, /\bfr\b|chức năng|function/i);
    return {
      code: item.code,
      title: item.title,
      file,
      line: item.line,
      guide: guideOf(file),
      ucs: codesIn(attr(attrs, /\buc\b|use case/i), 'UC'),
      roles: (attr(attrs, /vai trò|role/i) ?? '')
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter((s) => s !== ''),
      ...(purpose ? { purpose } : {}),
      scrs: [...new Set([...codesIn(scrCell, 'SCR'), ...steps.flatMap((s) => s.scrs)])],
      frs: [...new Set([...codesIn(scrCell, 'FR'), ...codesIn(frCell, 'FR')])],
      steps,
      hash: contentHash(item.text),
    };
  });
}

/** Đường dẫn ảnh trong ô cột ảnh (`![..](p)` hoặc đường dẫn trần). */
function imageOf(cell: string | undefined): string | undefined {
  const c = (cell ?? '').trim();
  const m = /!\[[^\]]*\]\(([^)\s]+)\)/.exec(c);
  if (m?.[1]) return m[1];
  const p = c.replace(/^`|`$/g, '');
  return /\.png$/i.test(p) && !isBlankCell(p) ? p : undefined;
}

/** Dòng của bảng `UGERR` trong một tệp, kèm mục UG chứa. Hàm thuần. */
export function parseErrorHelp(
  file: string,
  text: string,
): (ErrorHelp & { line: number; file: string })[] {
  const regions = readItems(text, 'UG');
  const out: (ErrorHelp & { line: number; file: string })[] = [];
  for (const t of declaredTables(text).filter((x) => x.kind === 'UGERR')) {
    const ei = Math.max(0, columnOf(t.header, /^(mã|mã err|err|code)$/i));
    const mi = columnOf(t.header, /thông báo|message/i);
    const ci = columnOf(t.header, /nguyên nhân|cause/i);
    const fi = columnOf(t.header, /xử lý|cách|fix|resolution/i);
    for (const r of t.rows) {
      const err = codesIn(r.cells[ei], 'ERR')[0];
      if (err === undefined) continue;
      const ug = regions.find((x) => r.line >= x.line && r.line <= x.end)?.code ?? '';
      const cell = (i: number) =>
        i < 0 || isBlankCell(r.cells[i]) ? '' : (r.cells[i] ?? '').trim();
      out.push({ err, message: cell(mi), cause: cell(ci), fix: cell(fi), ug, line: r.line, file });
    }
  }
  return out;
}

const truthy = (cell: string | undefined): boolean =>
  !isBlankCell(cell) && !/^(không|no|false|x?\s*-)$/i.test((cell ?? '').trim());

/** SCR, ERR, FR, UC của SRS ở pha `phase` (BR-S8-24). Hàm thuần. */
export function srsFacts(texts: readonly string[], phase: number): SrsFacts {
  const screens: SrsScreen[] = [];
  const allScreens: string[] = [];
  const errors: { code: string; message: string }[] = [];
  const frs = new Set<string>();
  const ucs = new Set<string>();
  for (const text of texts)
    for (const t of declaredTables(text)) {
      const code = (r: { cells: readonly string[] }) =>
        (r.cells[0] ?? '').replace(/[`*]/g, '').trim();
      if (t.kind === 'SCR') {
        const ni = columnOf(t.header, /^(tên|name)$/i);
        const pi = columnOf(t.header, /^(pha|phase)$/i);
        const ii = columnOf(t.header, /nội bộ|internal/i);
        for (const r of t.rows) {
          const c = code(r);
          if (!/^SCR-\d+$/.test(c)) continue;
          allScreens.push(c);
          const p = pi >= 0 ? Number.parseInt(r.cells[pi] ?? '', 10) : NaN;
          if (Number.isFinite(p) && p > phase) continue;
          if (ii >= 0 && truthy(r.cells[ii])) continue;
          screens.push({ code: c, name: ni >= 0 ? (r.cells[ni] ?? '').trim() : '' });
        }
      } else if (t.kind === 'ERR') {
        const ei = columnOf(t.header, /người dùng cuối|end user/i);
        const mi = columnOf(t.header, /thông báo|message/i);
        for (const r of t.rows) {
          const c = code(r);
          if (!/^ERR-/.test(c)) continue;
          const shown = ei >= 0 ? truthy(r.cells[ei]) : mi >= 0 && !isBlankCell(r.cells[mi]);
          if (shown) errors.push({ code: c, message: mi >= 0 ? (r.cells[mi] ?? '').trim() : '' });
        }
      } else if (t.kind === 'FR') {
        for (const r of t.rows) if (/^FR-/.test(code(r))) frs.add(code(r));
      } else if (t.kind === 'UC') {
        for (const r of t.rows) if (/^UC-/.test(code(r))) ucs.add(code(r));
      }
    }
  const uniq = <T extends { code: string }>(xs: T[]) =>
    xs.filter((x, i) => xs.findIndex((y) => y.code === x.code) === i);
  return {
    screens: uniq(screens),
    allScreens: [...new Set(allScreens)],
    errors: uniq(errors),
    frs: [...frs],
    ucs: [...ucs],
  };
}

const vio = (message: string, code: string | undefined, file: string, line: number): Violation => ({
  kind: 'rule',
  ...(code === undefined ? {} : { code }),
  docId: file,
  line,
  message,
});

/** Độ phủ của hướng dẫn sử dụng (mục 5.3). Hàm thuần. */
export function ugCoverage(
  items: readonly UgItem[],
  help: readonly (ErrorHelp & { line: number; file: string })[],
  srs: SrsFacts,
): UgCoverage {
  const stepScrs = new Set(items.flatMap((i) => i.steps.flatMap((s) => s.scrs)));
  const missingScreens = srs.screens.map((s) => s.code).filter((c) => !stepScrs.has(c));
  const issues: Violation[] = [];
  const missingErrors: string[] = [];
  for (const e of srs.errors) {
    const rows = help.filter((h) => h.err === e.code);
    if (rows.length === 0 || rows.some((r) => r.cause === '' || r.fix === ''))
      missingErrors.push(e.code);
    if (rows.length > 1)
      for (const r of rows.slice(1))
        issues.push(
          vio(`${e.code}: có ${rows.length} dòng trong bảng xử lý lỗi`, e.code, r.file, r.line),
        );
  }
  const screens = new Set(srs.allScreens);
  const frs = new Set(srs.frs);
  const ucs = new Set(srs.ucs);
  for (const i of items) {
    const at = (m: string) => issues.push(vio(`${i.code}: ${m}`, i.code, i.file, i.line));
    if (i.scrs.length === 0) at('chưa ghi SCR');
    if (i.frs.length === 0) at('chưa ghi FR');
    if (i.ucs.length === 0) at('chưa ghi UC');
    for (const c of i.ucs) if (ucs.size > 0 && !ucs.has(c)) at(`${c} không còn trong SRS`);
    for (const c of i.scrs) if (screens.size > 0 && !screens.has(c)) at(`${c} không còn trong SRS`);
    for (const c of i.frs) if (frs.size > 0 && !frs.has(c)) at(`${c} không còn trong SRS`);
  }
  return {
    missingScreens,
    missingErrors,
    errorHelp: help.map(({ err, message, cause, fix, ug }) => ({ err, message, cause, fix, ug })),
    itemIssues: issues,
  };
}

export interface UgSources {
  readonly items: UgItem[];
  readonly help: (ErrorHelp & { line: number; file: string })[];
  readonly srs: SrsFacts;
}

/** Mục UG, bảng `UGERR` (ngôn ngữ `language`) và SRS tại `commit`. */
export async function readUgSources(
  repo: Repo,
  commit: string,
  language: string,
  phase: number,
): Promise<Result<UgSources>> {
  const files = await textsUnder(repo, commit, [UG_DIR, SRS_DIR]);
  if (!files.ok) return files;
  const own = files.value.filter((f) => f.path.endsWith(`.${language}.md`));
  const ug = own.filter((f) => isUgDoc(f.path));
  return ok({
    items: ug.flatMap((f) => parseUgItems(f.path, f.text)),
    help: ug.flatMap((f) => parseErrorHelp(f.path, f.text)),
    srs: srsFacts(
      own.filter((f) => f.path.startsWith(`${SRS_DIR}/`)).map((f) => f.text),
      phase,
    ),
  });
}

/** `getUgCoverage` (FR-S8-05 đến 07, FR-S8-16). */
export async function getUgCoverage(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<UgCoverage>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const p = opened.project.value;
  const src = await readUgSources(opened.repo, head.value, p.sourceLanguage, p.currentPhase ?? 99);
  if (!src.ok) return src;
  return ok(ugCoverage(src.value.items, src.value.help, src.value.srs));
}

/** `listUgItems`: mục UG của bản ngôn ngữ gốc (SCR-77). */
export async function listUgItems(opened: OpenedProject, actor: Actor): Promise<Result<UgItem[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const p = opened.project.value;
  const src = await readUgSources(opened.repo, head.value, p.sourceLanguage, p.currentPhase ?? 99);
  return src.ok ? ok(src.value.items) : src;
}
