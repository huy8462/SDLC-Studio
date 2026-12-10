/**
 * Thao tác của các điểm cuối giai đoạn 3 (mục 6 của DDD-03; TSK-094). Mỗi hàm kiểm quyền ở dòng đầu
 * (CMP-05, mục 5.7 của DDD-03), đọc dữ liệu tại đầu nhánh và ghi trong đúng một commit. Máy chủ ánh xạ
 * `operationId` tới các hàm này (`packages/server/src/routes/stages.ts`).
 *
 * Quyền: đọc cần `project.read`; lưu ràng buộc, sửa mức đáp ứng cần `document.edit` (người soạn);
 * chọn phương án, thay ADR cần người ký giữ vai trò ký Kiến trúc sư của cổng 3 (`gate.approve` với vai
 * trò ký của cổng 3 có chữ "Kiến trúc sư"/"Architect"; cổng 3 không có vai trò nào như vậy thì mọi vai
 * trò ký của cổng 3).
 *
 * Chọn phương án (mục 5.2): kiểm điều kiện, cấp mã ADR qua `allocateCode` (commit riêng của bộ đếm,
 * như sơ đồ UC-13.2), rồi một commit cho `options.yaml` và sổ ADR. Tệp dữ liệu chưa có thì danh sách
 * rỗng. TSD đã ký thì mọi thao tác ghi trả ERR-DOC-03 (sửa phải qua CR).
 */
import {
  allocateCode,
  declaredTables,
  loadDocumentFiles,
  type DocumentFile,
} from '@sdlc-studio/core/docstore';
import { buildGateSnapshot, type GateSnapshot } from '@sdlc-studio/core/gate';
import { commit, headCommit, readFileAt, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  statusResolver,
  type Actor,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { parseIntegrations, parseOpenApi } from './apispec.js';
import {
  assignmentStats,
  cmpsOf,
  placeAssignment,
  renderCmpTable,
  renderFrTable,
  type AssignmentRow,
} from './assignment.js';
import { API_SPEC_FILES, apiDiffsOf, assignmentOf, referencedEntities } from './checks.js';
import { checkConstraints } from './constraints.js';
import { ddData, type DddEntity } from './generate.js';
import type {
  ApiDiff,
  ArchOption,
  AssignmentRules,
  AssignmentStats,
  TechConstraint,
} from './model.js';
import {
  adrFromChoice,
  adrReplacing,
  choiceAdrs,
  choose,
  findOption,
  insertAdr,
  optionRefs,
  setAdrStatus,
  withRatings,
  type Lang,
} from './options.js';
import {
  formatConstraints,
  formatOptions,
  formatRules,
  readS3Data,
  s3DataFrom,
  s3File,
  type S3Read,
} from './store.js';
import { readAdrRows, readCmpRows, readThreats, type ThreatRow } from './tsd.js';

type Ctx = Pick<ProjectContext, 'paths' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

/** Độ dài lý do chọn phương án, lý do thay ADR (trường 2 của SCR-40 ở mục 7.2 của SRS-03). */
export const S3_REASON = { min: 10, max: 2000 } as const;

const ARCHITECT = /kiến trúc sư|architect/i;

/**
 * Vai trò ký được chọn phương án và thay ADR: vai trò ký Kiến trúc sư của cổng 3; cổng 3 không có vai
 * trò nào mang tên Kiến trúc sư thì mọi vai trò ký của cổng 3. Hàm thuần.
 */
export function architectSignRoles(project: Pick<Project, 'gates'>): string[] {
  const roles = project.gates.find((g) => g.gate === 3)?.signRoles ?? [];
  const architects = roles.filter((r) => ARCHITECT.test(r));
  return architects.length > 0 ? architects : [...roles];
}

const authorizeArchitect = (opened: OpenedProject, actor: Actor) =>
  authorize(actor, 'gate.approve', { signRoles: architectSignRoles(opened.project.value) });

async function dataAtHead(opened: OpenedProject): Promise<Result<S3Read & { head: string }>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS3Data(opened.repo, head.value);
  return read.ok ? ok({ head: head.value, ...read.value }) : read;
}

/** Ảnh chụp của cổng 3 tại đầu nhánh: TSD, DDD, SRS (đầu vào), `_data`, tệp đặc tả API. */
async function snapshotAtHead(ctx: Ctx, opened: OpenedProject): Promise<Result<GateSnapshot>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  return buildGateSnapshot(opened.repo, head.value, 3, projectCache(ctx, opened));
}

const isTsdSource = (f: DocumentFile) => f.meta.type === 'TSD' && !f.meta.translationOf;
const tsdSources = (snap: GateSnapshot) => snap.docs.filter(isTsdSource);
const textOf = (snap: GateSnapshot, f: DocumentFile) => snap.texts.get(f.path) ?? '';

/** TSD bản gốc tại `at` (nhẹ hơn ảnh chụp: không dựng chỉ mục). */
async function tsdFilesAt(
  ctx: Ctx,
  opened: OpenedProject,
  at: string,
): Promise<Result<DocumentFile[]>> {
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: at },
    projectCache(ctx, opened),
  );
  return files.ok ? ok(files.value.filter(isTsdSource)) : files;
}

/** Một trong các TSD bản gốc `files` đang Đã ký tại `at` thì ERR-DOC-03 (sửa phải qua CR). */
async function editable(
  opened: OpenedProject,
  at: string,
  files: readonly DocumentFile[],
): Promise<Result<void>> {
  const statusOf = await statusResolver(opened, at);
  if (!statusOf.ok) return statusOf;
  const signed = files.find((f) => statusOf.value(f.meta) === 'signed');
  return signed ? err('ERR-DOC-03', { docId: signed.meta.id }) : ok();
}

/** Như `editable`, với TSD đọc tại `at`. */
async function editableAt(ctx: Ctx, opened: OpenedProject, at: string): Promise<Result<void>> {
  const files = await tsdFilesAt(ctx, opened, at);
  return files.ok ? editable(opened, at, files.value) : files;
}

async function write(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  files: readonly CommitFile[],
  message: string,
  action: string,
): Promise<Result<string>> {
  const done = await commit(
    opened.repo,
    { files, message, trailers: { 'Sdlc-Action': action }, author: author(actor) },
    ctx.commitOptions,
  );
  return done.ok ? ok(done.value.commit) : done;
}

/**
 * Lý do đã chuẩn hóa: mọi kiểu ngắt dòng (kể cả CR đơn lẻ, U+2028, U+2029) thành dấu cách vì lý do được
 * ghi vào ô bảng ADR; độ dài ngoài khoảng là SYS-02.
 */
function reasonOf(reason: string): Result<string> {
  const r = reason.replace(/[\r\n\u0085\u2028\u2029]+/g, ' ').trim();
  const n = [...r].length;
  return n < S3_REASON.min || n > S3_REASON.max ? err('SYS-02', { field: 'reason' }) : ok(r);
}

const langOf = (f: DocumentFile): Lang => (f.meta.language === 'en' ? 'en' : 'vi');

// ---------------------------------------------------------------------------------------------
// Ràng buộc kỹ thuật (FR-S3-01)

/** `listConstraints`. Cần quyền đọc. */
export async function getConstraints(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly TechConstraint[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  return d.ok ? ok(d.value.data.constraints) : d;
}

/**
 * `saveConstraints` (mục 5.1): chuẩn hóa, kiểm lược đồ (SYS-02) và mâu thuẫn hai loại (ERR-S3-02), rồi
 * thay toàn bộ `constraints.yaml` trong một commit. Cần quyền `document.edit`.
 */
export async function putConstraints(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  constraints: unknown,
): Promise<Result<{ constraints: readonly TechConstraint[] }>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const checked = checkConstraints(constraints);
  if (!checked.ok) return checked;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const can = await editableAt(ctx, opened, d.value.head);
  if (!can.ok) return can;
  const done = await write(
    ctx,
    opened,
    actor,
    [s3File('constraints', formatConstraints(checked.value), d.value.blobs.constraints)],
    'Sửa ràng buộc kỹ thuật',
    's3.constraints',
  );
  return done.ok ? ok({ constraints: checked.value }) : done;
}

// ---------------------------------------------------------------------------------------------
// Phương án kiến trúc và ADR (FR-S3-02, FR-S3-03)

/**
 * `listArchOptions`: phương án theo thứ tự trong `options.yaml`. Lược đồ `ArchOption` không có mã nên
 * `{optionId}` là `optionId(decisionKey, n)` với `n` là thứ tự trong quyết định, từ 1. Cần quyền đọc.
 */
export async function getArchOptions(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly ArchOptionView[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const titles = new Map(d.value.data.decisions.map((x) => [x.key, x.title]));
  return ok(
    optionRefs(d.value.data.options).map((r) => {
      const title = titles.get(r.option.decisionKey);
      return { ...r.option, id: r.id, ...(title !== undefined ? { decisionTitle: title } : {}) };
    }),
  );
}

/** Phương án của `listArchOptions`: kèm mã trong đường dẫn và tiêu đề quyết định (CR số 14 điểm 10). */
export interface ArchOptionView extends ArchOption {
  readonly id: string;
  readonly decisionTitle?: string;
}

/**
 * `saveOptionRatings` (BR-S3-23): thay toàn bộ mức đáp ứng NFR của một phương án. Phương án không có:
 * SYS-03; sai lược đồ hoặc NFR lặp lại: SYS-02. Cần quyền `document.edit`.
 */
export async function putOptionRatings(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  optionId: string,
  ratings: unknown,
): Promise<Result<ArchOption>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const next = withRatings(d.value.data.options, optionId, ratings);
  if (!next.ok) return next;
  const can = await editableAt(ctx, opened, d.value.head);
  if (!can.ok) return can;
  const done = await write(
    ctx,
    opened,
    actor,
    [s3File('options', formatOptions(d.value.data.decisions, next.value), d.value.blobs.options)],
    `Sửa mức đáp ứng NFR của phương án ${optionId}`,
    's3.options.ratings',
  );
  if (!done.ok) return done;
  const option = findOption(next.value, optionId)?.option;
  return option ? ok(option) : err('SYS-03', { optionId });
}

/** NFR còn hiệu lực có pha nhỏ hơn hoặc bằng `phase` (NFR không đọc được pha luôn được tính). */
function nfrsInPhase(rows: readonly AssignmentRow[], phase: number): string[] {
  return rows.filter((r) => r.kind === 'NFR' && (r.phase ?? 0) <= phase).map((r) => r.code);
}

/** Sổ ADR: TSD bản gốc đầu tiên có bảng `declares=ADR`. */
/**
 * TSD giữ sổ ADR: tệp có bảng `declares=ADR`; chưa tệp nào có thì TSD tổng quan (hoặc TSD đầu tiên),
 * nơi `insertAdr` thêm mục sổ ADR. Chưa có TSD nào thì không có.
 */
function adrRegister(snap: GateSnapshot): DocumentFile | undefined {
  const sources = tsdSources(snap);
  return (
    sources.find((f) => declaredTables(textOf(snap, f)).some((t) => t.kind === 'ADR')) ??
    sources.find((f) => /tong-quan|overview/i.test(f.path)) ??
    sources[0]
  );
}

const NO_REGISTER = { reason: 'chưa có TSD để ghi sổ ADR; chạy tác tử options để lập khung TSD' };

/**
 * `chooseArchOption` (mục 5.2, sơ đồ UC-13.2): dưới 2 phương án cùng quyết định là ERR-S3-01; thiếu mức
 * đáp ứng của NFR thuộc pha hiện tại là ERR-S3-04 kèm danh sách; chưa có sổ ADR là ERR-TRC-01; TSD Đã
 * ký là ERR-DOC-03. Đạt thì cấp mã ADR, rồi một commit cho `options.yaml` và sổ ADR (ADR Đã chọn).
 *
 * Quyết định đã có phương án được chọn: chọn lại đúng phương án đó là SYS-02; chọn phương án khác thì
 * ADR Đã chọn của lựa chọn trước (`choiceAdrs`) chuyển Bị thay thế, ghi mã ADR mới, trong cùng commit
 * (BR-S3-22; mỗi quyết định chỉ một ADR Đã chọn, hậu điều kiện của UC-13.2).
 */
export async function chooseOption(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  optionId: string,
  reasonText: string,
): Promise<Result<{ adr: string }>> {
  const allowed = authorizeArchitect(opened, actor);
  if (!allowed.ok) return allowed;
  const reason = reasonOf(reasonText);
  if (!reason.ok) return reason;
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  const d = await readS3Data(opened.repo, snap.value.commit);
  if (!d.ok) return d;
  const { data } = d.value;
  const nfrs = nfrsInPhase(assignmentOf(snap.value, data.rules), opened.project.value.currentPhase);
  const ref = findOption(data.options, optionId);
  const prevIndex = ref
    ? data.options.findIndex((o) => o.decisionKey === ref.option.decisionKey && o.chosen)
    : -1;
  if (ref && prevIndex === ref.index)
    return err('SYS-02', { field: 'optionId', reason: `${optionId} đã là phương án được chọn` });
  const picked = choose(data.options, optionId, nfrs);
  if (!picked.ok) return picked;
  const register = adrRegister(snap.value);
  if (!register) return err('ERR-TRC-01', NO_REGISTER);
  const can = await editable(opened, snap.value.commit, tsdSources(snap.value));
  if (!can.ok) return can;
  const key = picked.value.chosen.decisionKey;
  const decision = data.decisions.find((x) => x.key === key);
  const lang = langOf(register);
  const registerText = textOf(snap.value, register);
  // Quyết định đã có lựa chọn: ADR của lựa chọn trước chuyển Bị thay thế trong cùng commit (BR-S3-22).
  const prev = data.options[prevIndex];
  const replaced = prev ? choiceAdrs(registerText, decision, key, prev) : [];
  const content = adrFromChoice(
    decision,
    key,
    picked.value.chosen,
    picked.value.others,
    reason.value,
    lang,
    replaced,
  );
  const code = await allocateCode(opened.repo, author(actor), 'ADR', ctx.commitOptions);
  if (!code.ok) return code;
  let text = insertAdr(registerText, code.value.code, content, lang);
  for (const old of replaced) {
    if (!text.ok) break;
    text = setAdrStatus(text.value, old, 'superseded', lang, code.value.code);
  }
  if (!text.ok) return text;
  const done = await write(
    ctx,
    opened,
    actor,
    [
      s3File('options', formatOptions(data.decisions, picked.value.options), d.value.blobs.options),
      { path: register.path, content: text.value, baseBlobHash: register.blobHash },
    ],
    `Chọn phương án ${optionId}: ${code.value.code}`,
    's3.options.choose',
  );
  return done.ok ? ok({ adr: code.value.code }) : done;
}

const ADR_CODE = /^ADR-\d{3}$/;

/**
 * `supersedeAdr` (BR-S3-22): ADR phải ở Đã chọn (khác thì SYS-02); thêm ADR mới Đã chọn ghi lý do, đổi
 * ADR cũ sang Bị thay thế kèm mã ADR mới, trong một commit của sổ ADR. ADR không có: SYS-03; TSD Đã
 * ký: ERR-DOC-03.
 */
export async function replaceAdr(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  adr: string,
  reasonText: string,
): Promise<Result<{ adr: string }>> {
  const allowed = authorizeArchitect(opened, actor);
  if (!allowed.ok) return allowed;
  if (!ADR_CODE.test(adr)) return err('SYS-02', { field: 'adr' });
  const reason = reasonOf(reasonText);
  if (!reason.ok) return reason;
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  let found: { file: DocumentFile; title: string; nfrs: readonly string[] } | undefined;
  for (const file of tsdSources(snap.value)) {
    const row = readAdrRows(textOf(snap.value, file)).find((r) => r.code === adr);
    if (!row) continue;
    if (row.status !== 'chosen')
      return err('SYS-02', { field: 'adr', reason: `${adr} không ở trạng thái Đã chọn` });
    found = { file, title: row.title, nfrs: row.nfrs };
    break;
  }
  if (!found) return err('SYS-03', { adr });
  const can = await editable(opened, snap.value.commit, tsdSources(snap.value));
  if (!can.ok) return can;
  const { file } = found;
  const lang = langOf(file);
  const code = await allocateCode(opened.repo, author(actor), 'ADR', ctx.commitOptions);
  if (!code.ok) return code;
  const added = insertAdr(
    textOf(snap.value, file),
    code.value.code,
    adrReplacing({ code: adr, title: found.title, nfrs: found.nfrs }, reason.value, lang),
    lang,
  );
  if (!added.ok) return added;
  const text = setAdrStatus(added.value, adr, 'superseded', lang, code.value.code);
  if (!text.ok) return text;
  const done = await write(
    ctx,
    opened,
    actor,
    [{ path: file.path, content: text.value, baseBlobHash: file.blobHash }],
    `Thay ${adr} bằng ${code.value.code}`,
    's3.adr.supersede',
  );
  return done.ok ? ok({ adr: code.value.code }) : done;
}

// ---------------------------------------------------------------------------------------------
// Bảng gán (FR-S3-06)

export interface AssignmentTable {
  /** Mọi FR, NFR còn hiệu lực (kèm pha); `stats` chỉ tính pha nhỏ hơn hoặc bằng `phase`. */
  readonly rows: readonly AssignmentRow[];
  readonly stats: AssignmentStats;
}

/**
 * `getAssignment` (mục 5.3): dòng gán FR (theo quy tắc gán, chưa có thì theo bảng gán trong TSD) và NFR
 * (theo bảng gán NFR của TSD), cùng `AssignmentStats` của pha `phase` (mặc định pha hiện tại của dự
 * án). Cần quyền đọc.
 */
export async function getAssignmentTable(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  phase?: number,
): Promise<Result<AssignmentTable>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  if (phase !== undefined && (!Number.isInteger(phase) || phase < 0))
    return err('SYS-02', { field: 'phase' });
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  const data = s3DataFrom(snap.value.data);
  if (!data.ok) return data;
  const rows = assignmentOf(snap.value, data.value.rules);
  const tsd = tsdSources(snap.value);
  const cmps = tsd.flatMap((f) => readCmpRows(textOf(snap.value, f)));
  const adrs = new Set(tsd.flatMap((f) => readAdrRows(textOf(snap.value, f)).map((a) => a.code)));
  const stats = assignmentStats(rows, cmps, phase ?? opened.project.value.currentPhase, adrs);
  return ok({ rows, stats });
}

const CMP_CODE = /^CMP-[0-9]{2,3}$/;

/**
 * `saveFrAssignment` (DEF-P4-043; SCR-43 "sửa gán", Người soạn): đặt CMP của một FR (CMP chính rồi CMP
 * cùng tham gia). Ghi ghi đè `replace` vào `assignment-rules.yaml` (bỏ ghi đè khi trùng CMP mặc định
 * của nhóm); chưa có tệp quy tắc thì tạo từ bảng gán hiện tại (mỗi FR một ghi đè) để FR khác giữ
 * nguyên. Bảng gán FR và "Yêu cầu của từng CMP" trong TSD bản gốc được sinh lại cùng commit (CHK-S3-03).
 * FR không có: SYS-03; CMP sai dạng, trùng hoặc không có trong TSD: SYS-02; TSD Đã ký: ERR-DOC-03.
 */
export async function saveFrAssignment(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  fr: string,
  cmps: readonly string[],
): Promise<Result<AssignmentTable>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  if (cmps.some((c) => !CMP_CODE.test(c)) || new Set(cmps).size !== cmps.length)
    return err('SYS-02', { field: 'cmps' });
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  const rows = assignmentOf(snap.value, d.value.data.rules);
  if (!rows.some((r) => r.kind === 'FR' && r.code === fr)) return err('SYS-03', { fr });
  const sources = tsdSources(snap.value);
  const can = await editable(opened, snap.value.commit, sources);
  if (!can.ok) return can;
  const cmpRows = sources.flatMap((f) => readCmpRows(textOf(snap.value, f)));
  const known = new Set(cmpRows.map((c) => c.code));
  const unknown = cmps.filter((c) => !known.has(c));
  if (unknown.length > 0) return err('SYS-02', { field: 'cmps', value: unknown.join(', ') });
  const old: AssignmentRules = d.value.data.rules ?? {
    defaults: [],
    overrides: rows
      .filter((r) => r.kind === 'FR' && r.cmps.length > 0)
      .map((r) => ({ fr: r.code, mode: 'replace' as const, cmps: [...r.cmps] })),
  };
  const rest = { defaults: old.defaults, overrides: old.overrides.filter((o) => o.fr !== fr) };
  const base = cmpsOf(rest, fr);
  const same = base.length === cmps.length && base.every((c, i) => cmps[i] === c);
  const rules: AssignmentRules = same
    ? rest
    : { ...rest, overrides: [...rest.overrides, { fr, mode: 'replace', cmps: [...cmps] }] };
  const next = assignmentOf(snap.value, rules);
  const changed = placeAssignment(new Map(sources.map((f) => [f.path, textOf(snap.value, f)])), {
    ASSIGN_FR: renderFrTable(next),
    ASSIGN_CMP: renderCmpTable(next, cmpRows),
  });
  const files: CommitFile[] = [s3File('rules', formatRules(rules), d.value.blobs.rules)];
  for (const [path, content] of changed) {
    const f = sources.find((x) => x.path === path);
    files.push({ path, content, ...(f ? { baseBlobHash: f.blobHash } : {}) });
  }
  const done = await write(ctx, opened, actor, files, `Sửa gán ${fr}`, 's3.assignment');
  if (!done.ok) return done;
  const tsdAdrs = new Set(
    sources.flatMap((f) => readAdrRows(textOf(snap.value, f)).map((a) => a.code)),
  );
  const stats = assignmentStats(next, cmpRows, opened.project.value.currentPhase, tsdAdrs);
  return ok({ rows: next, stats });
}

// ---------------------------------------------------------------------------------------------
// Mô hình dữ liệu, đối chiếu API, mối đe dọa (FR-S3-07, FR-S3-09, FR-S3-11)

/** Thực thể của `entities.yaml` kèm thao tác tham chiếu trực tiếp ở đầu vào hoặc đầu ra. */
export interface DataModelEntity extends DddEntity {
  readonly usedBy: readonly string[];
}

export interface DataModel {
  readonly entities: readonly DataModelEntity[];
  /** Thực thể không được điểm cuối nào tham chiếu và không có CMP quản lý (CHK-S3-09). */
  readonly unused: readonly string[];
}

const NAME = /[A-Z][A-Za-z0-9]*/g;

/**
 * `getDataModel` (mục 5.6): thực thể đọc từ `entities.yaml` (chưa có thì rỗng) kèm `unused`. Dữ liệu
 * sai lược đồ là ERR-TRC-01. Cần quyền đọc.
 */
export async function getDataModelView(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<DataModel>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  const data = ddData(snap.value.data);
  if (!data.ok) return data;
  const used = referencedEntities(data.value);
  const cmps = new Set(
    tsdSources(snap.value).flatMap((f) => readCmpRows(textOf(snap.value, f)).map((c) => c.code)),
  );
  const entities = data.value.entities.map((e) => ({
    ...e,
    usedBy: data.value.endpoints
      .filter((ep) =>
        [ep.input, ep.output].some((s) => (s ?? '').match(NAME)?.includes(e.name) === true),
      )
      .map((ep) => ep.operation),
  }));
  return ok({
    entities,
    unused: data.value.entities
      .filter((e) => !cmps.has(e.cmp) && !used.has(e.name))
      .map((e) => e.name),
  });
}

/**
 * `compareApiSpec` (mục 5.4): khác biệt API giữa SRS và DDD ở pha hiện tại. `openapi.yaml` hoặc
 * `integrations.yaml` không đọc được là ERR-S3-03 kèm vị trí; không lưu kết quả. Cần quyền đọc.
 */
export async function diffApiSpec(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<ApiDiff[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  const oas = snap.value.texts.get(API_SPEC_FILES.openapi);
  if (oas !== undefined) {
    const parsed = parseOpenApi(oas, API_SPEC_FILES.openapi);
    if (!parsed.ok) return parsed;
  }
  const integrations = snap.value.texts.get(API_SPEC_FILES.integrations);
  if (integrations !== undefined) {
    const parsed = parseIntegrations(integrations, API_SPEC_FILES.integrations);
    if (!parsed.ok) return parsed;
  }
  return ok(apiDiffsOf(snap.value, opened.project.value.currentPhase));
}

/** Một API của SRS trong hợp đồng tích hợp (`integrations.yaml`) và các thao tác của nó. */
export interface IntegrationApiView {
  readonly api: string;
  readonly name: string;
  readonly component: string;
  readonly transport: string;
  readonly operations: readonly string[];
}

/**
 * `listIntegrationApis` (DEF-P4-044; SCR-45 "Danh sách điểm cuối theo mã API"): hợp đồng của
 * `integrations.yaml` theo mã API của SRS (`x-srs-api`), sắp theo mã. Không có tệp thì rỗng; không đọc
 * được là ERR-S3-03 kèm vị trí. Cần quyền đọc.
 */
export async function listIntegrationApis(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<{ contracts: IntegrationApiView[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const snap = await snapshotAtHead(ctx, opened);
  if (!snap.ok) return snap;
  const text = snap.value.texts.get(API_SPEC_FILES.integrations);
  if (text === undefined) return ok({ contracts: [] });
  const parsed = parseIntegrations(text, API_SPEC_FILES.integrations);
  if (!parsed.ok) return parsed;
  const contracts = parsed.value.contracts
    .map((c) => ({
      api: c['x-srs-api'],
      name: c.name,
      component: c.component,
      transport: c.transport,
      operations: c.operations.map((o) => o.operationId),
    }))
    .sort((a, b) => a.api.localeCompare(b.api, 'en', { numeric: true }));
  return ok({ contracts });
}

/** Một dòng của bảng mối đe dọa kèm mã tài liệu TSD chứa nó. */
export interface ThreatView extends ThreatRow {
  readonly docId: string;
}

/** `listThreats` (mục 5.6): bảng `THREAT` của các TSD bản gốc. Cần quyền đọc. */
export async function getThreats(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<{ threats: ThreatView[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await tsdFilesAt(ctx, opened, head.value);
  if (!files.ok) return files;
  const threats: ThreatView[] = [];
  for (const f of files.value) {
    const text = await readFileAt(opened.repo, head.value, f.path);
    if (!text.ok) return text;
    threats.push(...readThreats(text.value.content).map((t) => ({ ...t, docId: f.meta.id })));
  }
  return ok({ threats });
}
