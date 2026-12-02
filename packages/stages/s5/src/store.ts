/**
 * Đọc và ghi tệp dữ liệu của giai đoạn 5 (mục 2.1, mục 3.2 của DDD-05; TSK-119).
 *
 * Tệp: `.sdlc/stages/S5/plans/<đợt>.yaml` (`WorkPlan`), `plans/<đợt>.revision.yaml` (bản sửa đổi đang
 * soạn), `tasks/TSK-<nnn>.yaml` (`Task`), `checks/TSK-<nnn>/<số>.yaml` (`TaskCheckResult`),
 * `.sdlc/project/tools.yaml` (`ToolConfig`).
 *
 * Đọc tại một commit (`readS5Data`) hoặc từ văn bản theo đường dẫn (`s5DataFrom`, hàm thuần). Sai cú
 * pháp hoặc sai lược đồ là ERR-TRC-01 kèm tên tệp và vị trí. Ghi với thứ tự khóa cố định (`FIELDS`),
 * để hai lần lưu cùng dữ liệu cho cùng tệp.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';
import { parseToolsFile, TOOLS_FILE, type ToolConfig } from '@sdlc-studio/core/tools';

import {
  FIELDS,
  validateCheckResult,
  validateRevisionDraft,
  validateTask,
  validateWorkPlan,
  type RevisionDraft,
  type Task,
  type TaskCheckResult,
  type WorkPlan,
} from './model.js';
import { TASKS_DIR } from './task-codes.js';

export const S5_DIR = '.sdlc/stages/S5';
export const PLANS_DIR = `${S5_DIR}/plans`;
export const CHECKS_DIR = `${S5_DIR}/checks`;

export const planPath = (batch: string) => `${PLANS_DIR}/${batch}.yaml`;
export const revisionPath = (batch: string) => `${PLANS_DIR}/${batch}.revision.yaml`;
export const taskPath = (code: string) => `${TASKS_DIR}/${code}.yaml`;
export const checkPath = (task: string, n: number) => `${CHECKS_DIR}/${task}/${n}.yaml`;

const PLAN_FILE = /^\.sdlc\/stages\/S5\/plans\/([^/]+)\.yaml$/;
const REVISION_FILE = /^\.sdlc\/stages\/S5\/plans\/([^/]+)\.revision\.yaml$/;
const TASK_FILE = /^\.sdlc\/stages\/S5\/tasks\/(TSK-[0-9]{3,})\.yaml$/;
const CHECK_FILE = /^\.sdlc\/stages\/S5\/checks\/(TSK-[0-9]{3,})\/([0-9]+)\.yaml$/;

/** Dòng đầu của tệp do sản phẩm ghi. */
export const FILE_HEADERS = {
  plan: '# WorkPlan theo DDD-05 mục 3.2. Ghi bằng SDLC Studio (giai đoạn 5).\n',
  revision: '# Bản sửa đổi kế hoạch đang soạn theo DDD-05 mục 3.2. Ghi bằng SDLC Studio.\n',
  task: '# Task theo DDD-05 mục 3.2. Ghi bằng SDLC Studio (giai đoạn 5).\n',
  check: '# TaskCheckResult theo DDD-05 mục 3.2. Ghi bằng SDLC Studio.\n',
  tools: '# ToolConfig theo DDD-05 mục 3.2; sửa trên SCR-56.\n',
} as const;

export interface S5Data {
  /** Kế hoạch theo đợt. */
  readonly plans: ReadonlyMap<string, WorkPlan>;
  /** Bản sửa đổi đang soạn theo đợt. */
  readonly revisions: ReadonlyMap<string, RevisionDraft>;
  /** TSK theo mã, tăng dần. */
  readonly tasks: ReadonlyMap<string, Task>;
  /** Kết quả kiểm tra theo TSK, theo số tăng dần. */
  readonly checks: ReadonlyMap<string, readonly (TaskCheckResult & { readonly seq: number })[]>;
  readonly tools: readonly ToolConfig[];
}

const byKey = <V>(m: Map<string, V>) =>
  new Map([...m].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** Dữ liệu giai đoạn 5 từ văn bản theo đường dẫn (tệp khác bị bỏ qua). Hàm thuần. */
export function s5DataFrom(texts: ReadonlyMap<string, string>): Result<S5Data> {
  const plans = new Map<string, WorkPlan>();
  const revisions = new Map<string, RevisionDraft>();
  const tasks = new Map<string, Task>();
  const checks = new Map<string, (TaskCheckResult & { seq: number })[]>();
  for (const [path, text] of texts) {
    const rev = REVISION_FILE.exec(path);
    const plan = rev ? null : PLAN_FILE.exec(path);
    const task = TASK_FILE.exec(path);
    const check = CHECK_FILE.exec(path);
    if (!rev && !plan && !task && !check) continue;
    const value = parseYamlValue(text, path);
    if (!value.ok) return value;
    if (rev) {
      const r = validateRevisionDraft(value.value, path);
      if (!r.ok) return r;
      if (r.value.batch !== rev[1])
        return err('ERR-TRC-01', { file: path, path: '/batch', reason: `đợt phải là ${rev[1]}` });
      revisions.set(r.value.batch, r.value);
    } else if (plan) {
      const p = validateWorkPlan(value.value, path);
      if (!p.ok) return p;
      if (p.value.batch !== plan[1])
        return err('ERR-TRC-01', { file: path, path: '/batch', reason: `đợt phải là ${plan[1]}` });
      plans.set(p.value.batch, p.value);
    } else if (task) {
      const t = validateTask(value.value, path);
      if (!t.ok) return t;
      if (t.value.code !== task[1])
        return err('ERR-TRC-01', { file: path, path: '/code', reason: `mã phải là ${task[1]}` });
      tasks.set(t.value.code, t.value);
    } else if (check) {
      const c = validateCheckResult(value.value, { file: path });
      if (!c.ok) return c;
      if (c.value.task !== check[1])
        return err('ERR-TRC-01', { file: path, path: '/task', reason: `TSK phải là ${check[1]}` });
      const list = checks.get(c.value.task) ?? [];
      list.push({ ...c.value, seq: Number(check[2]) });
      checks.set(c.value.task, list);
    }
  }
  const tools = parseToolsFile(texts.get(TOOLS_FILE));
  if (!tools.ok) return tools;
  for (const list of checks.values()) list.sort((a, b) => a.seq - b.seq);
  return ok({
    plans: byKey(plans),
    revisions: byKey(revisions),
    tasks: byKey(tasks),
    checks: byKey(checks),
    tools: tools.value.tools,
  });
}

/** Dữ liệu đã đọc theo repo và mã commit đầy đủ (bất biến); giữ vài commit gần nhất (TSK-151). */
const S5_CACHE = new Map<string, S5Data>();
const S5_CACHE_SIZE = 8;
const FULL_SHA = /^[0-9a-f]{40}$/;

/**
 * Mọi tệp dữ liệu giai đoạn 5 tại `commit`. Thư mục chưa có thì danh sách rỗng. `commit` là mã đầy đủ
 * thì kết quả được đệm: SCR-53 đọc cùng commit nhiều lần cho một lần mở (đối chiếu thiết kế, kế hoạch).
 */
export async function readS5Data(repo: Repo, commit: string): Promise<Result<S5Data>> {
  const key = FULL_SHA.test(commit) ? `${repo.root}\0${commit}` : undefined;
  const hit = key === undefined ? undefined : S5_CACHE.get(key);
  if (hit !== undefined) return ok(hit);
  const read = await readS5DataAt(repo, commit);
  if (read.ok && key !== undefined) {
    S5_CACHE.set(key, read.value);
    if (S5_CACHE.size > S5_CACHE_SIZE) S5_CACHE.delete(S5_CACHE.keys().next().value ?? '');
  }
  return read;
}

async function readS5DataAt(repo: Repo, commit: string): Promise<Result<S5Data>> {
  const listed = await listFiles(repo, commit, [S5_DIR, TOOLS_FILE]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => f.path.endsWith('.yaml'));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const texts = new Map(
    files.map((f, i) => [f.path, Buffer.from(blobs.value[i] ?? []).toString('utf8')] as const),
  );
  return s5DataFrom(texts);
}

function ordered(value: object, fields: readonly string[]): Record<string, unknown> {
  const v = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) if (v[f] !== undefined) out[f] = v[f];
  return out;
}

const planObject = (p: WorkPlan) => ({
  ...ordered(p, FIELDS.WorkPlan),
  ...(p.deferred ? { deferred: p.deferred.map((d) => ordered(d, FIELDS.DeferredItem)) } : {}),
  ...(p.revisions ? { revisions: p.revisions.map((r) => ordered(r, FIELDS.PlanRevision)) } : {}),
});

const taskObject = (t: Task) => {
  const o = ordered(t, FIELDS.Task);
  if (t.steps) o['steps'] = t.steps.map((s) => ordered(s, FIELDS.TaskStep));
  return o;
};

/** Nội dung `plans/<đợt>.yaml`. */
export function formatPlan(plan: WorkPlan): string {
  // Ghi lại theo thứ tự FIELDS (deferred, revisions đã thay giá trị nhưng giữ vị trí khóa).
  return FILE_HEADERS.plan + stringifyYaml(ordered(planObject(plan), FIELDS.WorkPlan));
}

/** Nội dung `tasks/TSK-<nnn>.yaml`. */
export function formatTask(task: Task): string {
  return FILE_HEADERS.task + stringifyYaml(taskObject(task));
}

/** Nội dung `plans/<đợt>.revision.yaml`. */
export function formatRevision(draft: RevisionDraft): string {
  const o = ordered(draft, FIELDS.RevisionDraft);
  o['tasks'] = draft.tasks.map(taskObject);
  return FILE_HEADERS.revision + stringifyYaml(o);
}

/** Nội dung `checks/TSK-<nnn>/<số>.yaml`. */
export function formatCheckResult(result: TaskCheckResult): string {
  const o = ordered(result, FIELDS.TaskCheckResult);
  o['findings'] = result.findings.map((f) => ordered(f, FIELDS.ToolFinding));
  return FILE_HEADERS.check + stringifyYaml(o);
}

/** Nội dung `.sdlc/project/tools.yaml`. */
export function formatTools(tools: readonly ToolConfig[]): string {
  return (
    FILE_HEADERS.tools + stringifyYaml({ tools: tools.map((t) => ordered(t, FIELDS.ToolConfig)) })
  );
}
