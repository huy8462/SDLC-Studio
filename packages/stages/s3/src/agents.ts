/**
 * Tác tử của giai đoạn 3 (mục 2.2 của DDD-03; TSK-093; FR-S3-04, FR-S3-05, FR-S3-12, FR-S3-14): nêu
 * phương án kiến trúc (`options`), soạn TSD theo mục (`compose-tsd`), soạn DDD theo từng CMP
 * (`compose-ddd`) và phần skill riêng của tác tử review cổng 3. Nội dung skill đọc từ
 * `skills/<thư mục>/SKILL.md` của gói.
 *
 * Phạm vi ghi do bộ điều phối của lõi kiểm (`writeDirs`); phần riêng của giai đoạn 3 chạy trong
 * `beforeUnit`, trước khi lõi kiểm và commit đơn vị:
 * - `options`: chỉ `options.yaml`, `open-items.yaml` và mục "Kiến trúc hiện trạng" của TSD; số phương
 *   án mỗi quyết định không quá 3; không tự chọn phương án; repo có mã nguồn (hệ thống đang chạy,
 *   FR-S3-12) thì TSD phải có mục hiện trạng với nội dung thật.
 * - `compose-tsd`: không sửa `constraints.yaml`, `options.yaml`; không làm mất mã CMP, ADR (mục 4);
 *   sau mỗi đơn vị chạy bộ sinh bảng gán (mục 5.3) và đưa bảng vào cùng commit.
 * - `compose-ddd`: đơn vị là một CMP, theo thứ tự mã; CMP "đã có DDD" khi dòng "Thành phần" của một
 *   tệp DDD chi tiết ghi mã đó, nên lần chạy sau soạn tiếp từ CMP đầu tiên chưa có (FR-S3-14). Sau mỗi
 *   đơn vị chạy bộ sinh (mục 5.5) và đưa đầu ra vào cùng commit.
 */
import { Buffer } from 'node:buffer';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

import {
  OUT_OF_SCOPE,
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  type AgentDefinition,
  type DefinitionContext,
} from '@sdlc-studio/core/agent';
import {
  allTables,
  findCodeRefs,
  isSourceFile,
  parseDocument,
  proseMask,
  type DocumentFile,
} from '@sdlc-studio/core/docstore';
import { buildGateSnapshot, type GateSnapshot } from '@sdlc-studio/core/gate';
import { git, listFiles, readBlobs, worktreeChanges, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';

import { parseIntegrations } from './apispec.js';
import { placeAssignment, renderCmpTable, renderFrTable } from './assignment.js';
import { API_SPEC_FILES, assignmentOf } from './checks.js';
import {
  DDD_FILES,
  GENERATOR_CONFIG_FILE,
  dddDocIdOf,
  differences,
  generate,
  parseDddData,
  parseGeneratorConfig,
} from './generate.js';
import { OPTIONS_MAX } from './model.js';
import { decisionsOutOfRange } from './options.js';
import {
  DDD_DIR,
  EMPTY_S3_DATA,
  readS3Data,
  S3_FILES,
  s3DataFrom,
  TSD_DIR,
  type S3Data,
} from './store.js';
import { readAdrRows, readCmpRows } from './tsd.js';

export const S3_SKILLS = ['arch-options', 'tsd', 'ddd', 'review-s3'] as const;
export type S3Skill = (typeof S3_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 3. */
export function readSkill(name: S3Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

const SRS_DIR = 'docs/SRS';
const READ = ['Read', 'Glob', 'Grep'] as const;

// ---------------------------------------------------------------- hàm thuần

/** Tệp `.md` nằm ngay trong thư mục `dir` (không tính README). */
export function isTopMarkdown(path: string, dir: string): boolean {
  if (!path.startsWith(`${dir}/`)) return false;
  const rest = path.slice(dir.length + 1);
  return !rest.includes('/') && rest.endsWith('.md') && !/^readme\.md$/i.test(rest);
}

const isTsdDoc = (path: string) => isTopMarkdown(path, TSD_DIR);
/** Tệp DDD chi tiết (`DDD-nn`), nơi dòng "Thành phần" cho biết CMP đã có DDD. */
const isDddDetail = (path: string) => /^DDD-\d{2}$/.test(dddDocIdOf(path) ?? '');
const isDddDoc = (path: string) => dddDocIdOf(path) !== undefined;

/** Bản dịch (`translationOf` trong front matter): khối GEN của bản dịch do tác tử dịch viết, bộ sinh bỏ qua. */
function isTranslationText(text: string): boolean {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  return fm !== null && /^translationOf:/m.test(fm[1] ?? '');
}

const cmpNumber = (code: string) => Number(code.slice(4));
const byCmp = (a: string, b: string) => cmpNumber(a) - cmpNumber(b) || a.localeCompare(b);

/** Mã CMP khai báo trong các văn bản TSD (bảng `declares=CMP`), không lặp, theo thứ tự mã. */
export function tsdCmps(texts: Iterable<string>): string[] {
  const codes = new Set<string>();
  for (const t of texts) for (const r of readCmpRows(t)) codes.add(r.code);
  return [...codes].sort(byCmp);
}

const COMPONENT_ROW = /^(thành phần|components?)$/i;

/**
 * CMP đã có DDD: mã ghi ở dòng "Thành phần" (hoặc "Component") trong bảng của các tệp DDD chi tiết
 * `DDD-nn`; khoảng `CMP-01 đến CMP-20` tính cho mọi mã trong khoảng. Hàm thuần.
 */
export function coveredCmps(texts: ReadonlyMap<string, string>): Set<string> {
  const out = new Set<string>();
  for (const [path, text] of texts) {
    if (!isDddDetail(path)) continue;
    for (const t of allTables(text))
      for (const r of t.rows) {
        const label = (r.cells[0] ?? '').replace(/[*_`]/g, '').trim();
        if (!COMPONENT_ROW.test(label)) continue;
        for (const ref of findCodeRefs(r.cells.slice(1).join(' ')))
          if (/^CMP-\d{2,3}$/.test(ref.code)) out.add(ref.code);
      }
  }
  return out;
}

/** CMP của TSD chưa có DDD, theo thứ tự mã: phần tử đầu là CMP mà `compose-ddd` soạn tiếp. */
export function pendingCmps(cmps: readonly string[], covered: ReadonlySet<string>): string[] {
  return cmps.filter((c) => !covered.has(c)).sort(byCmp);
}

/** Mã CMP trong tên đơn vị (`CMP-05`, `CMP-05. Gói giai đoạn`); không có thì `undefined`. */
export function unitCmp(name: string): string | undefined {
  return /\bCMP-\d{2,3}\b/.exec(name)?.[0];
}

/**
 * Lý do loại một đơn vị của `compose-ddd` (FR-S3-14); đạt thì `undefined`. Xét theo điều đơn vị ghi,
 * không chỉ theo tên: CMP mới có DDD sau đơn vị (`after` trừ `before`) phải có trong bảng CMP của TSD,
 * nhiều nhất một CMP, và phải là CMP đầu tiên chưa có DDD (thứ tự mã). CMP của đơn vị lấy từ tên, không
 * có thì là CMP đầu tiên chưa có DDD; CMP đó chưa có DDD thì phải đúng là CMP đầu tiên chưa có và sau
 * đơn vị phải có trong dòng "Thành phần". Đơn vị mang tên một CMP đã có DDD chỉ được sửa DDD đã có,
 * không ghi thêm CMP khác.
 */
export function cmpUnitProblem(
  unit: string,
  cmps: readonly string[],
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
): string | undefined {
  const pending = pendingCmps(cmps, before);
  const added = [...after].filter((c) => !before.has(c)).sort(byCmp);
  const unknown = added.filter((c) => !cmps.includes(c));
  if (unknown.length > 0) return `${unknown.join(', ')} không có trong bảng CMP của TSD`;
  if (added.length > 1) return `một đơn vị chỉ soạn một CMP, đơn vị này ghi ${added.join(', ')}`;
  const first = added[0];
  if (first !== undefined && first !== pending[0])
    return `phải soạn ${pending[0] ?? ''} trước ${first} (thứ tự mã)`;
  const code = unitCmp(unit) ?? pending[0];
  if (code === undefined) return undefined;
  if (!cmps.includes(code)) return `${code} không có trong bảng CMP của TSD`;
  if (before.has(code))
    return first === undefined
      ? undefined
      : `đơn vị ${code} chỉ sửa DDD đã có, không ghi thêm ${first}`;
  if (code !== pending[0]) return `phải soạn ${pending[0] ?? ''} trước ${code} (thứ tự mã)`;
  if (!after.has(code)) return `dòng "Thành phần" của DDD chưa ghi ${code}`;
  return undefined;
}

const DOC_ROOT_FILE =
  /^(readme|license|licence|notice|changelog|contributing|code_of_conduct|security|authors)(\.[a-z]+)?$/i;

/**
 * Mã nguồn hiện có trong repo (FR-S3-12) từ danh sách tệp: thư mục cấp đầu (kèm `/`) và tệp ở gốc,
 * trừ `docs/`, mục bắt đầu bằng dấu chấm (`.sdlc/`, `.github/`, `.gitignore`) và tệp tài liệu ở gốc
 * (README, LICENSE, `*.md`). Danh sách rỗng là dự án chưa có hệ thống đang chạy. Hàm thuần.
 */
export function sourceRoots(paths: readonly string[]): string[] {
  const roots = new Set<string>();
  for (const p of paths) {
    const [head = '', ...rest] = p.split('/');
    if (head === '' || head === 'docs' || head.startsWith('.')) continue;
    if (rest.length > 0) roots.add(`${head}/`);
    else if (!DOC_ROOT_FILE.test(head) && !/\.md$/i.test(head)) roots.add(head);
  }
  return [...roots].sort();
}

// Ranh giới từ viết bằng `(?![\p{L}\p{N}])` vì `\b` không nhận chữ có dấu.
const CURRENT_STATE =
  /^(\d+(\.\d+)*\.?\s+)?(kiến trúc hiện trạng|hiện trạng|current architecture|as-is architecture)(?![\p{L}\p{N}])/iu;
const NOTHING = /^(không có|không áp dụng|none|not applicable|n\/a)(?![\p{L}\p{N}])/iu;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;

/** Khoảng dòng `[start, end)` (đếm từ 0) của mục "Kiến trúc hiện trạng", tiêu đề ở dòng `start`. */
export function currentStateRanges(text: string): { start: number; end: number }[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const heads: { line: number; level: number; title: string }[] = [];
  lines.forEach((l, i) => {
    const m = prose[i] ? HEADING.exec(l) : null;
    if (m) heads.push({ line: i, level: (m[1] ?? '').length, title: m[2] ?? '' });
  });
  return heads.flatMap((h, i) => {
    if (!CURRENT_STATE.test(h.title)) return [];
    const next = heads.slice(i + 1).find((x) => x.level <= h.level);
    return [{ start: h.line, end: next?.line ?? lines.length }];
  });
}

/** Văn bản đã bỏ các mục "Kiến trúc hiện trạng" (kể cả tiêu đề), để so phần còn lại. */
export function withoutCurrentState(text: string): string {
  const lines = text.split('\n');
  const drop = new Set(
    currentStateRanges(text).flatMap(({ start, end }) =>
      Array.from({ length: end - start }, (_, k) => start + k),
    ),
  );
  return lines
    .filter((_, i) => !drop.has(i))
    .join('\n')
    .replace(/\s+$/, '');
}

/**
 * Văn bản chỉ có phần đầu YAML và nhiều nhất một tiêu đề H1 (bỏ qua dòng trống): khung của tệp TSD mà
 * tác tử `options` được tạo, sau khi đã bỏ mục "Kiến trúc hiện trạng" (`withoutCurrentState`). Hàm thuần.
 */
export function isTsdSkeleton(text: string): boolean {
  const lines = text.split('\n');
  let from = 0;
  if (lines[0]?.trim() === '---') {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
    if (end < 0) return false;
    from = end + 1;
  }
  const rest = lines
    .slice(from)
    .map((l) => l.trim())
    .filter((l) => l !== '');
  return rest.length <= 1 && rest.every((l) => /^#\s+\S/.test(l));
}

/** TSD có mục "Kiến trúc hiện trạng" với nội dung thật (không chỉ "Không có"). */
export function hasCurrentState(text: string): boolean {
  const lines = text.split('\n');
  return currentStateRanges(text).some(({ start, end }) =>
    lines
      .slice(start + 1, end)
      .map((l) => l.trim())
      .some((l) => l !== '' && !HEADING.test(l) && !NOTHING.test(l)),
  );
}

/**
 * Vấn đề của `options.yaml` sau một đơn vị của tác tử `options` so với trước: quyết định có hơn 3
 * phương án; phương án đã có bị bỏ (theo khóa quyết định và tên); `chosen` bị đổi hoặc phương án mới
 * được chọn (việc chọn là của kiến trúc sư); phương án đã có đổi thứ tự trong quyết định hoặc phương án
 * mới chen trước phương án đã có (mã phương án `decisionKey.n` theo thứ tự, màn hình đang mở dùng mã
 * cũ). Hàm thuần.
 */
export function optionsProblems(
  before: Pick<S3Data, 'options'>,
  after: Pick<S3Data, 'options'>,
): string[] {
  const out = decisionsOutOfRange(after.options).map(
    (k) => `quyết định ${k} có hơn ${OPTIONS_MAX} phương án`,
  );
  const key = (o: { decisionKey: string; name: string }) => `${o.decisionKey}/${o.name}`;
  const next = new Map(after.options.map((o) => [key(o), o]));
  const prev = new Set(before.options.map(key));
  for (const o of before.options) {
    const n = next.get(key(o));
    if (!n) out.push(`mất phương án ${key(o)}`);
    else if (n.chosen !== o.chosen) out.push(`đổi lựa chọn của phương án ${key(o)}`);
  }
  for (const o of after.options)
    if (!prev.has(key(o)) && o.chosen) out.push(`tác tử không được chọn phương án ${key(o)}`);
  const namesOf = (options: readonly { decisionKey: string; name: string }[], k: string) =>
    options.filter((o) => o.decisionKey === k).map((o) => o.name);
  for (const k of new Set(before.options.map((o) => o.decisionKey))) {
    const was = namesOf(before.options, k);
    const now = namesOf(after.options, k);
    // Phương án bị bỏ đã có lý do riêng ở trên.
    if (was.every((n) => now.includes(n)) && was.some((n, i) => now[i] !== n))
      out.push(
        `quyết định ${k}: phương án mới phải thêm vào cuối, không đổi thứ tự phương án đã có`,
      );
  }
  return out;
}

/** Khóa quyết định chưa có phương án được chọn (khóa ở `decisions` hoặc ở phương án). */
export function undecidedKeys(data: Pick<S3Data, 'decisions' | 'options'>): string[] {
  const keys = [
    ...new Set([...data.decisions.map((d) => d.key), ...data.options.map((o) => o.decisionKey)]),
  ];
  return keys.filter((k) => !data.options.some((o) => o.decisionKey === k && o.chosen));
}

/** Mã CMP và ADR khai báo trong các văn bản TSD. */
function tsdCodes(texts: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const t of texts) {
    for (const r of readCmpRows(t)) out.add(r.code);
    for (const r of readAdrRows(t)) out.add(r.code);
  }
  return out;
}

// ---------------------------------------------------------------- đọc tệp

/** Văn bản các tệp dưới `dirs` tại `commit` mà `keep` nhận. */
async function textsAt(
  repo: Repo,
  commit: string,
  dirs: readonly string[],
  keep: (path: string) => boolean,
): Promise<Result<Map<string, string>>> {
  const listed = await listFiles(repo, commit, dirs);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => keep(f.path));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    new Map(files.map((f, i) => [f.path, Buffer.from(blobs.value[i] ?? []).toString('utf8')])),
  );
}

/** Văn bản của tệp ở commit đầu của cây phụ `dir` (trước đơn vị đang kiểm); không có thì `undefined`. */
async function headText(dir: string, path: string): Promise<string | undefined> {
  const out = await git(dir, ['show', `HEAD:${path}`]);
  return out.ok ? out.value.toString('utf8') : undefined;
}

/** Văn bản các tệp ngay trong thư mục `sub` ở commit đầu của cây phụ `dir`. */
async function headTexts(
  dir: string,
  sub: string,
  keep: (path: string) => boolean,
): Promise<Result<Map<string, string>>> {
  const listed = await git(dir, ['ls-tree', '-z', '--name-only', 'HEAD', '--', `${sub}/`]);
  if (!listed.ok) return listed;
  const out = new Map<string, string>();
  for (const path of listed.value.toString('utf8').split('\0')) {
    if (path === '' || !keep(path)) continue;
    const text = await headText(dir, path);
    if (text !== undefined) out.set(path, text);
  }
  return ok(out);
}

/** Văn bản các tệp ngay trong thư mục `sub` trên đĩa của cây phụ `dir`. */
function diskTexts(dir: string, sub: string, keep: (path: string) => boolean): Map<string, string> {
  const out = new Map<string, string>();
  const abs = join(dir, sub);
  if (symlinkOn(dir, sub) !== undefined || !existsSync(abs)) return out;
  const names = readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => `${sub}/${e.name}`)
    .filter(keep)
    .sort();
  for (const path of names) out.set(path, readFileSync(join(dir, path), 'utf8'));
  return out;
}

/**
 * Phần đầu (tương đối với `dir`) của `path` là liên kết tượng trưng; không có thì `undefined`. Tệp do
 * tác tử ghi không được là liên kết (ERR-PRJ-05, mục 5.6 của DDD-00); bộ kiểm của lõi chỉ thấy tệp đổi
 * trong `git status`, nên phần riêng của giai đoạn 3 kiểm lại trước khi đọc, ghi qua đường dẫn.
 */
export function symlinkOn(dir: string, path: string): string | undefined {
  const parts = path.split('/').filter((p) => p !== '' && p !== '.');
  for (let i = 1; i <= parts.length; i++) {
    const sub = parts.slice(0, i).join('/');
    let link: boolean;
    try {
      link = lstatSync(join(dir, sub)).isSymbolicLink();
    } catch {
      return undefined;
    }
    if (link) return sub;
  }
  return undefined;
}

/** Văn bản tệp trên đĩa; không có, hoặc đường dẫn đi qua liên kết tượng trưng, thì `undefined`. */
function diskText(dir: string, path: string): string | undefined {
  if (symlinkOn(dir, path) !== undefined) return undefined;
  const abs = join(dir, path);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : undefined;
}

/** Ghi tệp trong cây phụ; đường dẫn đi qua liên kết tượng trưng thì ERR-PRJ-05, không ghi. */
function writeInside(dir: string, path: string, text: string): Result<void> {
  const linked = symlinkOn(dir, path);
  if (linked !== undefined)
    return err(OUT_OF_SCOPE, { files: linked, reason: `${linked} là liên kết tượng trưng` });
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
  return ok(undefined);
}

/** Dữ liệu `options.yaml` từ văn bản; không có tệp thì rỗng. */
function optionsData(text: string | undefined): Result<S3Data> {
  if (text === undefined) return ok(EMPTY_S3_DATA);
  const v = parseYamlValue(text, S3_FILES.options);
  return v.ok ? s3DataFrom(new Map([[S3_FILES.options, v.value]])) : v;
}

/** Tệp dưới các thư mục `dirs` tại commit của lần chạy. */
async function filesUnder(ctx: DefinitionContext, dirs: string[]): Promise<Result<string[]>> {
  const listed = await listFiles(ctx.repo, ctx.commit, dirs);
  return listed.ok ? ok(listed.value.map((f) => f.path)) : listed;
}

/** Mã nguồn hiện có tại commit của lần chạy (`sourceRoots`). */
export async function sourceRootsAt(
  ctx: Pick<DefinitionContext, 'repo' | 'commit'>,
): Promise<Result<string[]>> {
  const listed = await listFiles(ctx.repo, ctx.commit, []);
  return listed.ok ? ok(sourceRoots(listed.value.map((f) => f.path))) : listed;
}

// ---------------------------------------------------------------- điều kiện trước

/**
 * Điều kiện của `options`: đã lưu `constraints.yaml` (có ít nhất một dòng, hoặc danh sách rỗng mà người
 * soạn lưu trên SCR-39 để xác nhận "không có ràng buộc").
 */
export async function constraintsSaved(ctx: DefinitionContext): Promise<Result<void>> {
  const read = await readS3Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  return read.value.blobs.constraints !== undefined
    ? ok(undefined)
    : err('SYS-02', {
        file: S3_FILES.constraints,
        reason: 'chưa lưu ràng buộc kỹ thuật; lưu danh sách rỗng để xác nhận không có ràng buộc',
      });
}

/** Điều kiện của `compose-tsd`: có phương án, và mỗi quyết định trong `options.yaml` đã được chọn. */
export async function optionsChosen(ctx: DefinitionContext): Promise<Result<void>> {
  const read = await readS3Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  const { data } = read.value;
  if (data.options.length === 0)
    return err('SYS-02', { file: S3_FILES.options, reason: 'chưa có phương án kiến trúc' });
  const open = undecidedKeys(data);
  return open.length === 0
    ? ok(undefined)
    : err('SYS-02', {
        file: S3_FILES.options,
        reason: `quyết định ${open.join(', ')} chưa có phương án được chọn`,
      });
}

/** Điều kiện của `compose-ddd`: TSD có danh sách CMP (bảng `declares=CMP`). */
export async function tsdHasCmps(ctx: DefinitionContext): Promise<Result<void>> {
  const texts = await textsAt(ctx.repo, ctx.commit, [TSD_DIR], isTsdDoc);
  if (!texts.ok) return texts;
  return tsdCmps(texts.value.values()).length > 0
    ? ok(undefined)
    : err('SYS-02', { file: TSD_DIR, reason: 'TSD chưa có bảng CMP (sdlc:table declares=CMP)' });
}

// ---------------------------------------------------------------- kiểm đơn vị

/**
 * Đơn vị của `options` trong cây phụ `dir`: chỉ ghi `options.yaml`, `open-items.yaml` và mục "Kiến trúc
 * hiện trạng" của TSD: tệp TSD đã có chỉ đổi trong mục đó; tệp TSD mới chỉ có phần đầu YAML, tiêu đề H1
 * và mục đó (`isTsdSkeleton`); không khai báo thêm mã CMP, ADR (sổ ADR, danh sách thành phần là của
 * `compose-tsd` và của kiến trúc sư); sai thì ERR-PRJ-05. `options.yaml` đúng lược đồ và đạt
 * `optionsProblems` (SYS-02); repo có mã nguồn mà TSD chưa có mục hiện trạng với nội dung thật thì SYS-02.
 * Tệp ngoài `docs/TSD` để bộ kiểm phạm vi của lõi loại (ERR-PRJ-05).
 */
export async function checkOptionsUnit(dir: string, ctx: DefinitionContext): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const offending: string[] = [];
  for (const c of changes.value) {
    if (!c.path.startsWith(`${TSD_DIR}/`)) continue;
    const data = c.path === S3_FILES.options || c.path === S3_FILES.openItems;
    if (data && c.kind !== 'deleted') continue;
    if (data || !isTsdDoc(c.path) || c.kind === 'deleted') {
      offending.push(c.path);
      continue;
    }
    const before = c.kind === 'added' ? undefined : await headText(dir, c.path);
    const after = diskText(dir, c.path) ?? '';
    const rest = withoutCurrentState(after);
    if (before === undefined ? !isTsdSkeleton(rest) : withoutCurrentState(before) !== rest)
      offending.push(`${c.path} (ngoài mục Kiến trúc hiện trạng)`);
  }
  const was = await headTexts(dir, TSD_DIR, isTsdDoc);
  if (!was.ok) return was;
  const known = tsdCodes(was.value.values());
  const declared = [...tsdCodes(diskTexts(dir, TSD_DIR, isTsdDoc).values())].filter(
    (c) => !known.has(c),
  );
  if (declared.length > 0)
    offending.push(`${declared.join(', ')} (tác tử không khai báo CMP, ADR)`);
  if (offending.length > 0) return err(OUT_OF_SCOPE, { files: offending.join(', ') });
  if (changes.value.some((c) => c.path === S3_FILES.options)) {
    const after = optionsData(diskText(dir, S3_FILES.options));
    if (!after.ok) return after;
    const before = optionsData(await headText(dir, S3_FILES.options));
    const problems = optionsProblems(before.ok ? before.value : EMPTY_S3_DATA, after.value);
    if (problems.length > 0)
      return err('SYS-02', { file: S3_FILES.options, reason: problems.join('; ') });
  }
  const roots = await sourceRootsAt(ctx);
  if (!roots.ok) return roots;
  if (roots.value.length > 0) {
    const tsd = diskTexts(dir, TSD_DIR, isTsdDoc);
    if (![...tsd.values()].some(hasCurrentState))
      return err('SYS-02', {
        file: TSD_DIR,
        reason: `repo có mã nguồn (${roots.value.join(', ')}) mà TSD chưa có mục Kiến trúc hiện trạng`,
      });
  }
  return ok(undefined);
}

/**
 * Đơn vị của `compose-tsd`: không sửa `constraints.yaml`, `options.yaml` (ERR-PRJ-05); không làm mất mã
 * CMP, ADR đã có (ERR-DOC-04, mục 4 của DDD-03); `assignment-rules.yaml` đúng lược đồ.
 */
export async function checkTsdUnit(dir: string): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const locked = changes.value.filter(
    (c) => c.path === S3_FILES.constraints || c.path === S3_FILES.options,
  );
  if (locked.length > 0) return err(OUT_OF_SCOPE, { files: locked.map((c) => c.path).join(', ') });
  const before = await headTexts(dir, TSD_DIR, isTsdDoc);
  if (!before.ok) return before;
  const kept = tsdCodes(diskTexts(dir, TSD_DIR, isTsdDoc).values());
  const lost = [...tsdCodes(before.value.values())].filter((c) => !kept.has(c));
  if (lost.length > 0) return err('ERR-DOC-04', { codes: lost.join(', ') });
  const rules = changes.value.find((c) => c.path === S3_FILES.rules && c.kind !== 'deleted');
  if (rules) {
    const v = parseYamlValue(diskText(dir, rules.path) ?? '', rules.path);
    if (!v.ok) return v;
    const data = s3DataFrom(new Map([[rules.path, v.value]]));
    if (!data.ok) return data;
  }
  return ok(undefined);
}

/**
 * Bộ sinh bảng gán trên cây phụ `dir` (mục 5.3 của DDD-03; bước "generate bảng gán từ quy tắc gán" của
 * sơ đồ UC-13.3): có `assignment-rules.yaml` thì lập bảng gán FR (`renderFrTable`) và bảng "Yêu cầu của
 * từng CMP" (`renderCmpTable`) từ quy tắc gán, bảng FR của SRS (tại commit của lần chạy; SRS nằm ngoài
 * phạm vi ghi) và TSD trên đĩa, rồi viết vào khối `GEN:ASSIGN_FR`, `GEN:ASSIGN_CMP` của TSD ngôn ngữ gốc
 * (`placeAssignment`), để bảng đi cùng commit của đơn vị và CHK-S3-03 so khớp.
 */
export async function regenerateAssignment(
  dir: string,
  ctx: Pick<DefinitionContext, 'repo' | 'commit'>,
): Promise<Result<void>> {
  const raw = diskText(dir, S3_FILES.rules);
  if (raw === undefined) return ok(undefined);
  const v = parseYamlValue(raw, S3_FILES.rules);
  if (!v.ok) return v;
  const data = s3DataFrom(new Map([[S3_FILES.rules, v.value]]));
  if (!data.ok) return data;
  const rules = data.value.rules;
  if (!rules) return ok(undefined);
  const snap = await buildGateSnapshot(ctx.repo, ctx.commit, 3);
  if (!snap.ok) return snap;
  const disk = diskTexts(dir, TSD_DIR, isTsdDoc);
  const tsd: DocumentFile[] = [];
  for (const [path, text] of disk) {
    if (!isSourceFile(path)) continue;
    const parsed = parseDocument(path, Buffer.from(text, 'utf8'));
    if (!parsed.ok) return parsed;
    const meta = parsed.value.meta;
    if (meta?.type === 'TSD') tsd.push({ path, blobHash: '', meta, parsed: parsed.value });
  }
  const inTsd = (path: string) => path.startsWith(`${TSD_DIR}/`);
  const texts = new Map([...snap.value.texts].filter(([path]) => !inTsd(path)));
  for (const [path, text] of disk) texts.set(path, text);
  // Ảnh chụp tại commit của lần chạy, với TSD thay bằng văn bản trên đĩa của cây phụ.
  const view: GateSnapshot = {
    ...snap.value,
    docs: [...snap.value.docs.filter((f) => !inTsd(f.path)), ...tsd],
    texts,
  };
  const rows = assignmentOf(view, rules);
  const sources = tsd.filter((f) => !f.meta.translationOf);
  const cmps = sources.flatMap((f) => readCmpRows(disk.get(f.path) ?? ''));
  const changed = placeAssignment(new Map(sources.map((f) => [f.path, disk.get(f.path) ?? ''])), {
    ASSIGN_FR: renderFrTable(rows),
    ASSIGN_CMP: renderCmpTable(rows, cmps),
  });
  for (const [path, text] of changed) {
    const w = writeInside(dir, path, text);
    if (!w.ok) return w;
  }
  return ok(undefined);
}

/** Đơn vị `unit` của `compose-tsd`: `checkTsdUnit`, rồi bộ sinh bảng gán (`regenerateAssignment`). */
export async function prepareTsdUnit(
  dir: string,
  ctx: Pick<DefinitionContext, 'repo' | 'commit'>,
): Promise<Result<void>> {
  const checked = await checkTsdUnit(dir);
  return checked.ok ? regenerateAssignment(dir, ctx) : checked;
}

/**
 * Bộ sinh của DDD trên cây phụ `dir` (mục 5.5 của DDD-03): đọc `entities.yaml`, `endpoints.yaml`, viết
 * lại các khối GEN của tệp DDD và `openapi.yaml` khi khác (tệp YAML so theo giá trị, không theo cách
 * trình bày). Dữ liệu sai lược đồ là ERR-TRC-01; `integrations.yaml` vừa đổi mà sai lược đồ là
 * ERR-S3-03. Chưa có cả hai tệp nguồn thì không sinh.
 */
export function regenerateDdd(dir: string, changed: ReadonlySet<string>): Result<void> {
  const linked = [
    API_SPEC_FILES.integrations,
    DDD_FILES.entities,
    DDD_FILES.endpoints,
    GENERATOR_CONFIG_FILE,
  ]
    .map((p) => symlinkOn(dir, p))
    .filter((p) => p !== undefined);
  if (linked.length > 0)
    return err(OUT_OF_SCOPE, {
      files: linked.join(', '),
      reason: `${linked.join(', ')} là liên kết tượng trưng`,
    });
  const integrations = diskText(dir, API_SPEC_FILES.integrations);
  if (integrations !== undefined && changed.has(API_SPEC_FILES.integrations)) {
    const parsed = parseIntegrations(integrations, API_SPEC_FILES.integrations);
    if (!parsed.ok) return parsed;
  }
  const entities = diskText(dir, DDD_FILES.entities);
  const endpoints = diskText(dir, DDD_FILES.endpoints);
  if (entities === undefined && endpoints === undefined) return ok(undefined);
  const data = parseDddData(entities, endpoints);
  if (!data.ok) return data;
  const config = parseGeneratorConfig(diskText(dir, GENERATOR_CONFIG_FILE));
  if (!config.ok) return config;
  const sources = new Map(
    [...diskTexts(dir, DDD_DIR, isDddDoc)].filter(([, text]) => !isTranslationText(text)),
  );
  const out = generate({ ...data.value, texts: sources, config: config.value });
  for (const [path, text] of out) {
    const cur = diskText(dir, path);
    if (cur === text) continue;
    if (cur !== undefined && /\.ya?ml$/.test(path)) {
      const a = parseYamlValue(cur, path);
      const b = parseYamlValue(text, path);
      if (a.ok && b.ok && differences(a.value, b.value).length === 0) continue;
    }
    const w = writeInside(dir, path, text);
    if (!w.ok) return w;
  }
  return ok(undefined);
}

/**
 * Đơn vị `unit` của `compose-ddd` (FR-S3-14): kiểm thứ tự CMP (`cmpUnitProblem`, SYS-02), rồi chạy bộ
 * sinh để đầu ra đi cùng commit của đơn vị. Trạng thái trước đơn vị là commit đầu của cây phụ, tức sau
 * các đơn vị đã commit của lần chạy.
 */
export async function prepareDddUnit(dir: string, unit: string): Promise<Result<void>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const cmps = tsdCmps(diskTexts(dir, TSD_DIR, isTsdDoc).values());
  const before = await headTexts(dir, DDD_DIR, isDddDetail);
  if (!before.ok) return before;
  const problem = cmpUnitProblem(
    unit,
    cmps,
    coveredCmps(before.value),
    coveredCmps(diskTexts(dir, DDD_DIR, isDddDetail)),
  );
  if (problem !== undefined) return err('SYS-02', { unit, reason: problem });
  return regenerateDdd(dir, new Set(changes.value.map((c) => c.path)));
}

// ---------------------------------------------------------------- định nghĩa

export const OPTIONS_DEFINITION: AgentDefinition = {
  agentType: 'options',
  stages: [3],
  compose: true,
  skill: readSkill('arch-options'),
  // `options.yaml` và mục hiện trạng của TSD; `checkOptionsUnit` thu hẹp trong `docs/TSD`.
  writeDirs: [TSD_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await filesUnder(ctx, [SRS_DIR, TSD_DIR]);
    if (!files.ok) return files;
    // Hệ thống đang chạy: thư mục mã nguồn vào danh sách đầu vào, chỉ đọc (ngoài `writeDirs`).
    const roots = await sourceRootsAt(ctx);
    return roots.ok ? ok([...files.value, ...roots.value]) : roots;
  },
  precondition: constraintsSaved,
  beforeUnit: (dir, _unit, ctx) => checkOptionsUnit(dir, ctx),
};

export const COMPOSE_TSD_DEFINITION: AgentDefinition = {
  agentType: 'compose-tsd',
  stages: [3],
  compose: true,
  skill: readSkill('tsd'),
  writeDirs: [TSD_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) => filesUnder(ctx, [SRS_DIR, TSD_DIR]),
  precondition: optionsChosen,
  beforeUnit: (dir, _unit, ctx) => prepareTsdUnit(dir, ctx),
};

export const COMPOSE_DDD_DEFINITION: AgentDefinition = {
  agentType: 'compose-ddd',
  stages: [3],
  compose: true,
  skill: readSkill('ddd'),
  writeDirs: [DDD_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) => filesUnder(ctx, [SRS_DIR, TSD_DIR, DDD_DIR]),
  precondition: tsdHasCmps,
  beforeUnit: (dir, unit) => prepareDddUnit(dir, unit),
};

/** Tác tử review của cổng 3: định nghĩa dùng chung kèm skill riêng (CHK-S3-10, CHK-S3-11). */
export const S3_REVIEW_DEFINITION: AgentDefinition = {
  ...REVIEW_DEFINITION,
  stages: [3],
  skill: `${REVIEW_SKILL}\n${readSkill('review-s3')}`,
};

/** Tác tử của gói giai đoạn 3; đặt trước định nghĩa dùng chung trong sổ để được chọn trước. */
export const S3_AGENTS: readonly AgentDefinition[] = [
  OPTIONS_DEFINITION,
  COMPOSE_TSD_DEFINITION,
  COMPOSE_DDD_DEFINITION,
  S3_REVIEW_DEFINITION,
];
