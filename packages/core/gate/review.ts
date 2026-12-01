/**
 * Tác tử review của cổng (mục 5.4 bước 6, 7 của DDD-00; FR-GAT-06, FR-GAT-07; TSK-057).
 *
 * Định nghĩa `review` dùng chung cho mọi giai đoạn: phiên riêng trên cây phụ bắt đầu từ commit của
 * lần nộp, đầu vào chỉ là tệp của `docs(g)` tại commit đó, skill review và danh sách CHK loại Gắn
 * cờ; không có lịch sử của phiên soạn. Tệp duy nhất được ghi là `review.json` (lược đồ `Flag[]`
 * không có `id`), không chép sang nhánh chính: `finish` đọc tệp, kiểm lược đồ rồi gọi
 * `recordReview`. Tác tử ghi tệp khác thì đơn vị bị loại (ERR-PRJ-05) và tài liệu không đổi. Lần
 * chạy lỗi thì không có tệp review, cổng ở Đang soạn; người soạn chạy lại bằng `runReview`.
 *
 * Tệp này nằm ngoài `gate/index.ts` vì dùng bộ điều phối tác tử (CMP-06), mà bộ điều phối lại đọc
 * trạng thái cổng; nó được xuất qua `@sdlc-studio/core/agent`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { startRun, type AgentDeps, type RunProject, type StartedRun } from '../agent/start.js';
import type { AgentDefinition, DefinitionContext } from '../agent/definition.js';
import { listFiles } from '../git/index.js';
import { compileSchema, err, ok, type Result } from '../kernel/index.js';
import type { Actor } from '../project/model.js';
import type { Flag } from './model.js';
import { FLAG_SCHEMA } from './schema.js';
import { stageDirs } from './snapshot.js';
import { readGateInputs } from './stage-open.js';
import { recordReview } from './submit.js';

export const REVIEW_AGENT = 'review';
export const REVIEW_FILE = 'review.json';

/** Điểm gắn cờ mà tác tử ghi: như `Flag` nhưng chưa có số, chưa có cách xử lý. */
export type AgentFlag = Omit<Flag, 'id' | 'resolution' | 'resolvedBy'>;

const F = FLAG_SCHEMA.properties;
export const AGENT_FLAGS_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['check', 'docId', 'content'],
    properties: {
      check: F.check,
      docId: F.docId,
      sectionId: F.sectionId,
      line: F.line,
      content: F.content,
    },
  },
} as const;
const validateAgentFlags = compileSchema<AgentFlag[]>(AGENT_FLAGS_SCHEMA);

/** `target` của lần chạy review: `G<cổng>#<lần nộp>`. */
export const reviewTarget = (gate: number, seq: number): string => `G${gate}#${seq}`;

export function parseReviewTarget(
  target: string | undefined,
): { gate: number; seq: number } | undefined {
  const m = /^G([1-8])#([1-9][0-9]*)$/.exec(target ?? '');
  return m?.[1] && m[2] ? { gate: Number(m[1]), seq: Number(m[2]) } : undefined;
}

export const REVIEW_SKILL = `# Skill review của cổng

Bạn là người review độc lập. Đọc các tài liệu đầu vào và tìm điểm cần người ký chú ý theo các CHK
loại Gắn cờ trong chỉ dẫn: chỗ mơ hồ, mâu thuẫn, thiếu ví dụ hoặc thiếu căn cứ.

- Không sửa tài liệu nào. Tệp duy nhất được ghi là \`review.json\` ở thư mục gốc.
- \`review.json\` là một mảng JSON; mỗi phần tử có \`check\` (mã CHK), \`docId\`, \`sectionId\` (nếu
  có), \`line\` (số dòng, từ 1, nếu có) và \`content\` (nhận xét, tối đa 2.000 ký tự). Chỉ dùng đúng
  các trường này; không thêm \`id\` hay trường khác, số thứ tự do SDLC Studio đánh.
- Không có điểm nào thì ghi mảng rỗng \`[]\`.
`;

/** Trạng thái lần nộp cho review: phải đạt CHK và chưa có tệp review (ERR-GAT-02). */
async function reviewable(
  ctx: Pick<DefinitionContext, 'repo'>,
  gate: number,
  seq: number,
): Promise<Result<{ commit: string }>> {
  const inputs = await readGateInputs(ctx.repo, 'HEAD', { gates: [] });
  if (!inputs.ok) return inputs;
  const records = inputs.value.find((i) => i.gate === gate)?.records;
  const sub = records?.submissions.find((s) => s.seq === seq);
  if (records === undefined || sub === undefined) return err('SYS-03', { gate, seq });
  if (sub.result !== 'pass' || records.reviews.has(seq)) return err('ERR-GAT-02', { gate, seq });
  return ok({ commit: sub.commit });
}

function targetOf(ctx: Pick<DefinitionContext, 'target'>): Result<{ gate: number; seq: number }> {
  const t = parseReviewTarget(ctx.target);
  return t === undefined ? err('SYS-02', { target: ctx.target ?? '' }) : ok(t);
}

/**
 * Trường mà sản phẩm tự gán cho điểm gắn cờ. Tác tử hay chép cả các trường này theo hình dạng `Flag`
 * (test trên Windows, cổng 2: mỗi điểm có thêm `id`), nên bỏ đi trước khi kiểm lược đồ thay vì loại
 * cả lần review.
 */
const ASSIGNED_FIELDS: ReadonlySet<string> = new Set(['id', 'resolution', 'resolvedBy']);

function dropAssigned(data: unknown): unknown {
  if (!Array.isArray(data)) return data;
  return data.map((item: unknown) => {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) return item;
    return Object.fromEntries(Object.entries(item).filter(([k]) => !ASSIGNED_FIELDS.has(k)));
  });
}

/**
 * Đọc và kiểm `review.json` trong cây phụ. Không có tệp hoặc sai lược đồ thì SYS-01. Các trường do
 * sản phẩm gán (`id`, `resolution`, `resolvedBy`) được bỏ qua.
 */
export function readAgentFlags(dir: string): Result<AgentFlag[]> {
  const path = join(dir, REVIEW_FILE);
  if (!existsSync(path)) return err('SYS-01', { file: REVIEW_FILE, reason: 'missing' });
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch {
    return err('SYS-01', { file: REVIEW_FILE, reason: 'json' });
  }
  return validateAgentFlags(dropAssigned(data), { code: 'SYS-01', file: REVIEW_FILE });
}

/** Định nghĩa tác tử review dùng chung. */
export const REVIEW_DEFINITION: AgentDefinition = {
  agentType: REVIEW_AGENT,
  stages: 'any',
  compose: false,
  skill: REVIEW_SKILL,
  writeDirs: [],
  writeFiles: [REVIEW_FILE],
  keepOut: [REVIEW_FILE],
  allowedTools: ['Read', 'Glob', 'Grep', 'Write'],
  precondition: async (ctx) => {
    const t = targetOf(ctx);
    if (!t.ok) return t;
    const r = await reviewable(ctx, t.value.gate, t.value.seq);
    return r.ok ? ok(undefined) : r;
  },
  // Đầu vào chỉ là tệp của `docs(g)` tại commit lần nộp (cây phụ bắt đầu từ commit đó).
  inputs: async (ctx) => {
    const t = targetOf(ctx);
    if (!t.ok) return t;
    const files = await listFiles(ctx.repo, ctx.commit, stageDirs(t.value.gate));
    return files.ok ? ok(files.value.map((f) => f.path)) : files;
  },
  finish: async (dir, run, ctx) => {
    const t = targetOf(ctx);
    if (!t.ok) return t;
    const flags = readAgentFlags(dir);
    if (!flags.ok) return flags;
    const recorded = await recordReview(
      ctx.repo,
      t.value.gate,
      t.value.seq,
      run.runId,
      flags.value,
      ctx.author ?? { name: 'SDLC Studio', email: 'sdlc-studio@localhost' },
      ctx.commitOptions,
    );
    return recorded.ok ? ok(undefined) : recorded;
  },
};

/**
 * `runReview`: chạy tác tử review cho lần nộp `seq` của cổng `gate` (sau khi nộp đạt, hoặc người
 * soạn chạy lại khi lần trước lỗi). `flagChecks` là mã các CHK loại Gắn cờ của cổng, đưa vào chỉ
 * dẫn của phiên.
 */
export async function runReview(
  deps: AgentDeps,
  p: RunProject,
  actor: Actor,
  input: { readonly gate: number; readonly seq: number; readonly flagChecks: readonly string[] },
): Promise<Result<StartedRun>> {
  const r = await reviewable(p, input.gate, input.seq);
  if (!r.ok) return r;
  // Một tác tử review mỗi cổng mỗi lúc: lần chạy thứ hai sẽ không ghi được tệp review.
  const holder = deps.manager.activeAgent(p.code, input.gate, REVIEW_AGENT);
  if (holder !== undefined) return err('ERR-AIC-06', { stage: input.gate, runId: holder });
  const instruction = [
    `Review lần nộp ${input.seq} của cổng ${input.gate}.`,
    input.flagChecks.length > 0
      ? `CHK loại Gắn cờ: ${input.flagChecks.join(', ')}.`
      : 'Cổng không có CHK loại Gắn cờ tất định; review theo skill.',
    `Ghi kết quả vào ${REVIEW_FILE}.`,
  ].join('\n');
  return startRun(deps, p, actor, {
    stage: input.gate,
    agentType: REVIEW_AGENT,
    target: reviewTarget(input.gate, input.seq),
    instruction,
    at: r.value.commit,
  });
}
