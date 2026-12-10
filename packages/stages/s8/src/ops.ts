/**
 * Mục OPS của tài liệu vận hành và kiểm tra `checkOpsDocs` (mục 3.3, 5.1 của DDD-08; FR-S8-01, 02, 14;
 * TSK-170).
 *
 * Vi phạm của `checkOpsDocs`:
 * - ERR-S8-08: mục loại thao tác không có bước nào hoặc không có bước quay lui.
 * - FR-S8-14: bước của mục loại thao tác có cột thao tác không có lệnh trong mã nội dòng và không có
 *   chuỗi trong dấu ngoặc kép (tên màn hình, nút).
 * - ERR-S8-06: chuỗi khớp mẫu thông tin bí mật (bộ mẫu dùng chung với giai đoạn 7).
 *
 * `saveSection` trên tài liệu vận hành và `commitUnit` của `compose-ops` dùng cùng `opsBlockingError`:
 * từ chối khi có ERR-S8-06 hoặc ERR-S8-08.
 */
import { columnOf, type SaveGuard } from '@sdlc-studio/core/docstore';
import { headCommit, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import type { Violation } from '@sdlc-studio/core/trace';
import { scanSecrets, textsUnder } from './s7-data.js';

import { type OpsKind, type TrialState } from './model.js';
import { OPS_DIR, RN_DIR } from './store.js';
import {
  attr,
  attributeTable,
  codesIn,
  contentHash,
  readItems,
  tableAfterMarker,
  type TextItem,
} from './text.js';

export interface OpsStep {
  readonly no: string;
  readonly action: string;
  readonly expected: string;
  readonly line: number;
}

export interface OpsItem {
  readonly code: string;
  readonly title: string;
  readonly part?: { readonly title: string; readonly index: number };
  readonly kind: OpsKind;
  readonly condition?: string;
  readonly cmps: readonly string[];
  readonly alerts: readonly string[];
  readonly steps: readonly OpsStep[];
  readonly rollback: readonly OpsStep[];
  readonly hash: string;
  readonly file: string;
  readonly line: number;
  /** Trạng thái chạy thử theo BR-S8-21 (chỉ mục loại thao tác; `listOpsItems` điền). */
  readonly trialState?: TrialState;
}

export type OpsIssueCode = 'ERR-S8-06' | 'ERR-S8-08' | 'FR-S8-14';

export interface OpsIssue {
  readonly code: OpsIssueCode;
  readonly file: string;
  readonly line: number;
  readonly item?: string;
  readonly message: string;
}

/** Tệp nguồn của tài liệu vận hành (không gồm release notes và `_data`). */
export const isOpsDoc = (path: string): boolean =>
  path.startsWith(`${OPS_DIR}/`) &&
  path.endsWith('.md') &&
  !path.startsWith(`${RN_DIR}/`) &&
  !path.startsWith(`${OPS_DIR}/_data/`);

const KIND = /^(loại|loại mục|type|kind)$/i;
const OPERATION = /thao tác|operation/i;
const CONDITION = /điều kiện|condition/i;
const CMP = /\bcmp\b|thành phần|component/i;
const ALERT = /cảnh báo|alert/i;
const ACTION_COL = /thao tác|lệnh|action|command/i;
const EXPECTED_COL = /kết quả|expected/i;
const NO_COL = /^(stt|số thứ tự|bước|#|no\.?|step)$/i;

function stepsOf(text: string, marker: 'steps' | 'rollback', base: number): OpsStep[] {
  const t = tableAfterMarker(text, marker);
  if (t === undefined) return [];
  const ai = Math.max(columnOf(t.header, ACTION_COL), t.header.length > 1 ? 1 : 0);
  const ei = columnOf(t.header, EXPECTED_COL);
  const ni = columnOf(t.header, NO_COL);
  return t.rows
    .filter((r) => r.cells.some((c) => c.trim() !== ''))
    .map((r, i) => ({
      no: ni >= 0 ? (r.cells[ni] ?? '').trim() : String(i + 1),
      action: (r.cells[ai] ?? '').trim(),
      expected: ei >= 0 ? (r.cells[ei] ?? '').trim() : '',
      line: base + r.line - 1,
    }));
}

/** Một mục OPS từ vùng văn bản của nó. Hàm thuần. */
export function opsItemOf(file: string, item: TextItem): OpsItem {
  const attrs = attributeTable(item.text);
  const kindText = attr(attrs, KIND);
  const kind: OpsKind =
    kindText !== undefined
      ? OPERATION.test(kindText)
        ? 'operation'
        : 'reference'
      : tableAfterMarker(item.text, 'steps')
        ? 'operation'
        : 'reference';
  const condition = attr(attrs, CONDITION);
  return {
    code: item.code,
    title: item.title,
    ...(item.part ? { part: item.part } : {}),
    kind,
    ...(condition ? { condition } : {}),
    cmps: codesIn(attr(attrs, CMP), 'CMP'),
    alerts: (attr(attrs, ALERT) ?? '')
      .split(/[,;]/)
      .map((s) => s.replace(/[`*]/g, '').trim())
      .filter((s) => s !== '' && !/^\(?(không|none|-)\)?$/i.test(s)),
    steps: stepsOf(item.text, 'steps', item.line),
    rollback: stepsOf(item.text, 'rollback', item.line),
    hash: contentHash(item.text),
    file,
    line: item.line,
  };
}

/** Mọi mục OPS của một tệp. Hàm thuần. */
export const parseOpsItems = (file: string, text: string): OpsItem[] =>
  readItems(text, 'OPS').map((i) => opsItemOf(file, i));

/** Cột thao tác có lệnh trong mã nội dòng hoặc tên màn hình, nút trong dấu ngoặc kép (FR-S8-14). */
export const concreteAction = (action: string): boolean =>
  /`[^`]+`/.test(action) || /"[^"]+"|“[^”]+”|«[^»]+»/.test(action);

/** Vi phạm của một tệp tài liệu vận hành. Hàm thuần. */
export function opsIssues(file: string, text: string): OpsIssue[] {
  const out: OpsIssue[] = [];
  const items = parseOpsItems(file, text);
  for (const it of items) {
    if (it.kind !== 'operation') continue;
    if (it.steps.length === 0 || it.rollback.length === 0)
      out.push({
        code: 'ERR-S8-08',
        file,
        line: it.line,
        item: it.code,
        message:
          it.steps.length === 0
            ? `${it.code}: mục thao tác chưa có bước nào`
            : `${it.code}: mục thao tác chưa có bước quay lui`,
      });
    for (const s of [...it.steps, ...it.rollback])
      if (!concreteAction(s.action))
        out.push({
          code: 'FR-S8-14',
          file,
          line: s.line,
          item: it.code,
          message: `${it.code} bước ${s.no}: thao tác chưa có lệnh trong mã nội dòng hoặc tên màn hình, nút trong dấu ngoặc kép`,
        });
  }
  const regions = readItems(text, 'OPS');
  for (const h of scanSecrets([{ path: file, text }])) {
    const it = regions.find((x) => h.line >= x.line && h.line <= x.end);
    out.push({
      code: 'ERR-S8-06',
      file,
      line: h.line,
      ...(it ? { item: it.code } : {}),
      message: `Có thể có thông tin bí mật (${h.rule})`,
    });
  }
  return out.sort((a, b) => a.line - b.line);
}

/** Lỗi chặn lưu đầu tiên (ERR-S8-06 trước ERR-S8-08); không có thì `undefined`. */
export function opsBlockingError(file: string, text: string): Result<void> {
  const issues = opsIssues(file, text);
  const secret = issues.find((i) => i.code === 'ERR-S8-06');
  if (secret) return err('ERR-S8-06', { file, line: secret.line });
  const steps = issues.find((i) => i.code === 'ERR-S8-08');
  if (steps) return err('ERR-S8-08', { file, line: steps.line, code: steps.item ?? '' });
  return ok(undefined);
}

/** Kiểm tra của `saveSection` trên tài liệu vận hành (mục 5.1 của DDD-08). */
export const opsSaveGuard: SaveGuard = (path, text) =>
  isOpsDoc(path) ? opsBlockingError(path, text) : ok(undefined);

/** Văn bản các tệp tài liệu vận hành tại `commit`. */
export async function readOpsTexts(
  repo: Repo,
  commit: string,
): Promise<Result<{ path: string; text: string }[]>> {
  const all = await textsUnder(repo, commit, [OPS_DIR]);
  return all.ok ? ok(all.value.filter((f) => isOpsDoc(f.path))) : all;
}

/** Tệp của ngôn ngữ `language` (`<tên>.<ngôn ngữ>.md`). */
export const ofLanguage = <T extends { path: string }>(
  files: readonly T[],
  language: string,
): T[] => files.filter((f) => f.path.endsWith(`.${language}.md`));

/** Mục OPS của bản ngôn ngữ gốc tại `commit`. */
export async function readOpsItems(
  repo: Repo,
  commit: string,
  language: string,
): Promise<Result<OpsItem[]>> {
  const files = await readOpsTexts(repo, commit);
  if (!files.ok) return files;
  return ok(ofLanguage(files.value, language).flatMap((f) => parseOpsItems(f.path, f.text)));
}

/** Vi phạm dạng `Violation` cho điểm cuối và CHK. */
export const issueViolation = (i: OpsIssue): Violation => ({
  kind: 'rule',
  code: i.code,
  docId: i.file,
  line: i.line,
  message: i.message,
});

/** `checkOpsDocs` (FR-S8-01, 02, 14): vi phạm trên mọi tệp tài liệu vận hành tại đầu nhánh. */
export async function checkOpsDocs(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<{ violations: Violation[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await readOpsTexts(opened.repo, head.value);
  if (!files.ok) return files;
  return ok({
    violations: files.value.flatMap((f) => opsIssues(f.path, f.text)).map(issueViolation),
  });
}
