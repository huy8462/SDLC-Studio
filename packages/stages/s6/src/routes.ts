/**
 * Thao tác của các điểm cuối giai đoạn 6, phần thiết kế test (mục 5.2, 5.7, 6 của DDD-06; TSK-108).
 * Mỗi hàm kiểm quyền ở dòng đầu (CMP-05), đọc dữ liệu tại đầu nhánh và ghi bằng commit của lõi. Máy chủ
 * ánh xạ `operationId` tới các hàm này (`packages/server/src/routes/stages.ts`).
 *
 * Quyền (mục 5.7): đọc cần `project.read`; sửa kết quả mong đợi cần `document.edit` (người soạn); duyệt
 * bộ test case cần người ký giữ vai trò ký Trưởng nhóm kiểm thử của cổng 6 (`gate.approve` với vai trò
 * ký của cổng 6 có chữ "kiểm thử"/"test"; cổng 6 không có vai trò nào như vậy thì mọi vai trò ký của
 * cổng 6). Từ chối: ERR-PRJ-05.
 *
 * Duyệt (FR-S6-19): ghi người duyệt, thời điểm và commit đầu nhánh (commit của bộ test case) vào
 * `.sdlc/stages/S6/tc-approval.yaml`; duyệt lại (để duyệt TC thêm hoặc đổi sau lần duyệt trước) đặt mốc
 * commit mới nhưng giữ nguyên lịch sử sửa `expectedEdits` (FR-S6-19, BR-S6-05): CHK-S6-08 và SCR-58 vẫn
 * thấy mọi lần sửa trước lần duyệt lại.
 *
 * Sửa kết quả mong đợi sau khi duyệt (BR-S6-05): lý do 10 đến 2.000 ký tự; sửa ô "Kết quả mong đợi" của
 * TC trong tài liệu TEST ngôn ngữ gốc (commit thứ nhất), rồi thêm một `ExpectedEdit` mang mã commit sửa
 * đó vào bản ghi duyệt (commit thứ hai). Hai commit vì `ExpectedEdit.commit` là commit sửa, chỉ biết sau
 * khi commit. Commit thứ hai đọc lại bản ghi duyệt tại đầu nhánh mới và thử lại khi xung đột (ERR-DOC-02,
 * ví dụ một lần sửa TC khác hoặc một lần duyệt chen giữa) để lý do không bị mất; vẫn hỏng thì CHK-S6-08
 * vẫn gắn cờ ô đã đổi so với commit duyệt.
 */
import { Buffer } from 'node:buffer';

import {
  columnOf,
  declaredTables,
  loadDocumentFiles,
  type DocumentFile,
} from '@sdlc-studio/core/docstore';
import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { commit, headCommit, readBlobs, type CommitFile } from '@sdlc-studio/core/git';
import { err, ok, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  projectCache,
  statusResolver,
  type Actor,
  type OpenedProject,
  type Project,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { coverageOf, withLastResults, type TestCoverageRow } from './coverage.js';
import { readS6Exec } from './exec-store.js';
import {
  EDIT_REASON_MAX,
  EDIT_REASON_MIN,
  TC_CODE,
  type ExpectedEdit,
  type TestCaseApproval,
} from './model.js';
import { readTestCases, TC_COLUMNS, type TestCase } from './rules.js';
import { appendExpectedEdit, formatTcApproval, readS6Data, s6File, type S6Read } from './store.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

const TEST_LEAD = /kiểm thử|test/i;
const TC_PATTERN = new RegExp(TC_CODE);

/**
 * Vai trò ký được duyệt bộ test case: vai trò ký Trưởng nhóm kiểm thử của cổng 6; cổng 6 không có vai
 * trò nào mang chữ "kiểm thử" thì mọi vai trò ký của cổng 6. Hàm thuần.
 */
export function testLeadSignRoles(project: Pick<Project, 'gates'>): string[] {
  const roles = project.gates.find((g) => g.gate === 6)?.signRoles ?? [];
  const leads = roles.filter((r) => TEST_LEAD.test(r));
  return leads.length > 0 ? leads : [...roles];
}

async function dataAtHead(opened: OpenedProject): Promise<Result<S6Read & { head: string }>> {
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS6Data(opened.repo, head.value);
  return read.ok ? ok({ head: head.value, ...read.value }) : read;
}

/** Một tài liệu TEST ngôn ngữ gốc kèm văn bản. */
interface TestFile {
  readonly file: DocumentFile;
  readonly text: string;
}

/** Tài liệu TEST ngôn ngữ gốc tại `at`, theo đường dẫn (như `expectedValues` của CHK-S6-08). */
async function testFilesAt(
  ctx: Ctx,
  opened: OpenedProject,
  at: string,
): Promise<Result<TestFile[]>> {
  const files = await loadDocumentFiles(
    { repo: opened.repo, commit: at },
    projectCache(ctx, opened),
  );
  if (!files.ok) return files;
  const tests = files.value
    .filter((f) => f.meta.type === 'TEST' && !f.meta.translationOf)
    .sort((a, b) => a.path.localeCompare(b.path));
  const blobs = await readBlobs(
    opened.repo,
    tests.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    tests.map((file, i) => ({
      file,
      text: Buffer.from(blobs.value[i] ?? []).toString('utf8'),
    })),
  );
}

/** Mọi TC của các tài liệu TEST ngôn ngữ gốc tại `at`, theo thứ tự tệp rồi dòng; mã trùng lấy lần đầu. */
export async function testCasesAt(
  ctx: Ctx,
  opened: OpenedProject,
  at: string,
): Promise<Result<TestCase[]>> {
  const files = await testFilesAt(ctx, opened, at);
  if (!files.ok) return files;
  const seen = new Set<string>();
  const out: TestCase[] = [];
  for (const f of files.value)
    for (const tc of readTestCases(f.text)) {
      if (seen.has(tc.code)) continue;
      seen.add(tc.code);
      out.push(tc);
    }
  return ok(out);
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

const LINE_BREAK = /\r\n|[\r\n\u0085\u2028\u2029]/g;

/**
 * Lý do sửa đã chuẩn hóa (ngắt dòng thành dấu cách, bỏ khoảng trắng hai đầu); độ dài tính theo ký tự
 * ngoài khoảng 10 đến 2.000 là SYS-02. Hàm thuần.
 */
export function editReasonOf(reason: string): Result<string> {
  const r = reason.normalize('NFC').replace(LINE_BREAK, ' ').trim();
  const n = [...r].length;
  return n < EDIT_REASON_MIN || n > EDIT_REASON_MAX
    ? err('SYS-02', { field: 'reason', min: EDIT_REASON_MIN, max: EDIT_REASON_MAX })
    : ok(r);
}

/** Giá trị ghi vào một ô bảng: ngắt dòng thành `<br>`, thoát `|`. Hàm thuần. */
export function cellText(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .replace(LINE_BREAK, '<br>')
    .replace(/(?<!\\)\|/g, '\\|');
}

/** Vị trí các dấu `|` phân ô của một dòng bảng (bỏ qua ký tự sau `\`). */
function pipePositions(line: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === '\\') i += 1;
    else if (line[i] === '|') out.push(i);
  }
  return out;
}

/** Thay ô thứ `index` (từ 0) của một dòng bảng, giữ nguyên các ô khác. */
function replaceCell(line: string, index: number, text: string): string | undefined {
  const pipes = pipePositions(line);
  const starts = line.trimStart().startsWith('|') ? pipes : [-1, ...pipes];
  const from = starts[index];
  if (from === undefined) return undefined;
  const to = starts[index + 1] ?? line.length;
  return `${line.slice(0, from + 1)} ${text} ${line.slice(to)}`;
}

/** Kết quả sửa ô kết quả mong đợi của một TC trong văn bản. */
export interface ExpectedCellEdit {
  readonly text: string;
  /** Giá trị cũ và mới như bộ đọc bảng TC đọc được (để so với CHK-S6-08). */
  readonly oldValue: string;
  readonly newValue: string;
}

const cleanCell = (s: string) => s.normalize('NFC').replace(/\*\*/g, '').replace(/`/g, '').trim();

/**
 * Sửa ô "Kết quả mong đợi" của TC `tc` (bảng `declares=TC` đầu tiên có TC đó). Không có TC: SYS-03;
 * bảng không có cột Kết quả mong đợi: SYS-02. Hàm thuần.
 */
export function setExpectedCell(text: string, tc: string, value: string): Result<ExpectedCellEdit> {
  const oldCase = readTestCases(text).find((c) => c.code === tc);
  if (!oldCase) return err('SYS-03', { tc });
  const lines = text.split('\n');
  for (const table of declaredTables(text.normalize('NFC'))) {
    if (table.kind !== 'TC') continue;
    const header = table.header.map(cleanCell);
    const codeAt = Math.max(0, columnOf(header, TC_COLUMNS.code));
    const row = table.rows.find((r) => cleanCell(r.cells[codeAt] ?? '') === tc);
    if (!row) continue;
    const at = columnOf(header, TC_COLUMNS.expected);
    if (at < 0)
      return err('SYS-02', {
        field: 'tc',
        reason: `bảng TC của ${tc} không có cột Kết quả mong đợi`,
      });
    const line = replaceCell(lines[row.line - 1] ?? '', at, cellText(value));
    if (line === undefined)
      return err('SYS-02', { field: 'tc', reason: `dòng của ${tc} thiếu ô Kết quả mong đợi` });
    lines[row.line - 1] = line;
    const next = lines.join('\n');
    const newCase = readTestCases(next).find((c) => c.code === tc);
    return ok({ text: next, oldValue: oldCase.expected, newValue: newCase?.expected ?? '' });
  }
  return err('SYS-03', { tc });
}

// ---------------------------------------------------------------------------------------------
// Duyệt bộ test case (FR-S6-19)

/**
 * `getTestCaseApproval`: bản ghi duyệt và lịch sử sửa kết quả mong đợi. Chưa duyệt lần nào: SYS-03.
 * Cần quyền đọc.
 */
export async function getTcApproval(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<TestCaseApproval>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const approval = d.value.data.approval;
  return approval ? ok(approval) : err('SYS-03', { document: 'tc-approval' });
}

/**
 * `approveTestCases`: người ký giữ vai trò Trưởng nhóm kiểm thử của cổng 6 duyệt bộ test case tại đầu
 * nhánh. Chưa có TC nào trong tài liệu TEST: SYS-02.
 */
export async function approveTcSet(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<TestCaseApproval>> {
  const allowed = authorize(actor, 'gate.approve', {
    signRoles: testLeadSignRoles(opened.project.value),
  });
  if (!allowed.ok) return allowed;
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const tests = await testFilesAt(ctx, opened, d.value.head);
  if (!tests.ok) return tests;
  if (!tests.value.some((t) => readTestCases(t.text).length > 0))
    return err('SYS-02', { field: 'testCases', reason: 'chưa có test case nào' });
  const approval: TestCaseApproval = {
    approvedBy: actor.userId,
    approvedAt: timestamp(ctx.clock),
    commit: d.value.head,
    // Duyệt lại giữ lịch sử sửa đã ghi (mục 4, 5.2 của DDD-06): không làm mất cờ CHK-S6-08.
    expectedEdits: d.value.data.approval?.expectedEdits ?? [],
  };
  const done = await write(
    ctx,
    opened,
    actor,
    [s6File('approval', formatTcApproval(approval), d.value.blobs.approval)],
    'Duyệt bộ test case',
    's6.testcases.approve',
  );
  return done.ok ? ok(approval) : done;
}

/**
 * `editExpectedResult` (mục 5.2, BR-S6-05): chỉ sau khi duyệt (chưa duyệt thì SYS-02, sửa trực tiếp
 * bằng `saveSection`). Mã TC sai dạng, lý do ngoài 10 đến 2.000 ký tự, kết quả mới trống hoặc không đổi:
 * SYS-02; TC không có: SYS-03; tài liệu TEST Đã ký: ERR-DOC-03. Cần quyền `document.edit`.
 */
export async function editExpectedValue(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  tc: string,
  expected: string,
  reasonText: string,
): Promise<Result<ExpectedEdit>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  if (!TC_PATTERN.test(tc)) return err('SYS-02', { field: 'tc' });
  const reason = editReasonOf(reasonText);
  if (!reason.ok) return reason;
  if (cellText(expected) === '') return err('SYS-02', { field: 'expected' });
  const d = await dataAtHead(opened);
  if (!d.ok) return d;
  const approval = d.value.data.approval;
  if (!approval)
    return err('SYS-02', {
      field: 'tc',
      reason: 'bộ test case chưa được duyệt: sửa trực tiếp trong tài liệu',
    });
  const tests = await testFilesAt(ctx, opened, d.value.head);
  if (!tests.ok) return tests;
  const target = tests.value.find((t) => readTestCases(t.text).some((c) => c.code === tc));
  if (!target) return err('SYS-03', { tc });
  const statusOf = await statusResolver(opened, d.value.head);
  if (!statusOf.ok) return statusOf;
  if (statusOf.value(target.file.meta) === 'signed')
    return err('ERR-DOC-03', { docId: target.file.meta.id });
  const edited = setExpectedCell(target.text, tc, expected);
  if (!edited.ok) return edited;
  if (edited.value.newValue === edited.value.oldValue)
    return err('SYS-02', { field: 'expected', reason: 'kết quả mong đợi không đổi' });
  const changed = await write(
    ctx,
    opened,
    actor,
    [{ path: target.file.path, content: edited.value.text, baseBlobHash: target.file.blobHash }],
    `Sửa kết quả mong đợi của ${tc}`,
    's6.expected.edit',
  );
  if (!changed.ok) return changed;
  const edit: ExpectedEdit = {
    tc,
    commit: changed.value,
    oldValue: edited.value.oldValue,
    newValue: edited.value.newValue,
    reason: reason.value,
    editedBy: actor.userId,
    editedAt: timestamp(ctx.clock),
  };
  const recorded = await recordExpectedEdit(ctx, opened, actor, edit, {
    approval,
    blob: d.value.blobs.approval,
  });
  return recorded.ok ? ok(edit) : recorded;
}

/** Số lần thử ghi một lần sửa vào bản ghi duyệt khi bản ghi đổi giữa chừng. */
const RECORD_ATTEMPTS = 5;

/**
 * Thêm `edit` vào bản ghi duyệt. Lần đầu dùng bản ghi đã đọc; xung đột (ERR-DOC-02, bản ghi bị một yêu
 * cầu khác ghi giữa hai commit) thì đọc lại bản ghi tại đầu nhánh mới và thử lại, tối đa
 * `RECORD_ATTEMPTS` lần.
 */
async function recordExpectedEdit(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  edit: ExpectedEdit,
  first: { approval: TestCaseApproval; blob: string | undefined },
): Promise<Result<string>> {
  let base = first;
  for (let attempt = 1; ; attempt += 1) {
    const done = await write(
      ctx,
      opened,
      actor,
      [s6File('approval', formatTcApproval(appendExpectedEdit(base.approval, edit)), base.blob)],
      `Ghi lần sửa kết quả mong đợi của ${edit.tc}`,
      's6.expected.record',
    );
    if (done.ok || done.error.code !== 'ERR-DOC-02' || attempt >= RECORD_ATTEMPTS) return done;
    const again = await dataAtHead(opened);
    if (!again.ok) return again;
    base = {
      approval: again.value.data.approval ?? base.approval,
      blob: again.value.blobs.approval,
    };
  }
}

// ---------------------------------------------------------------------------------------------
// Ma trận độ phủ (FR-S6-06)

/**
 * `getTestCoverage`: ma trận độ phủ FR, BR, SCR, API theo TC tại đầu nhánh, cho đợt `phase` (vắng thì
 * pha hiện tại của dự án). Bảng ngưỡng sai lược đồ: ERR-TRC-01. Cần quyền đọc.
 */
export async function getCoverageMatrix(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  phase?: number,
): Promise<Result<{ rows: TestCoverageRow[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const snap = await buildGateSnapshot(opened.repo, head.value, 6, projectCache(ctx, opened));
  if (!snap.ok) return snap;
  const rows = coverageOf(snap.value, phase ?? opened.project.value.currentPhase);
  if (!rows.ok) return rows;
  const exec = await readS6Exec(opened.repo, head.value);
  if (!exec.ok) return exec;
  return ok({ rows: withLastResults(rows.value, exec.value.data.runs) });
}
