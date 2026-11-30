/**
 * Tác tử của giai đoạn 1 (mục 2.2 của DDD-01; TSK-078): hỏi làm rõ (`clarify`), nghiên cứu thị
 * trường (`research`), soạn BRD và business case (`compose`), và phần skill riêng của tác tử review
 * cổng 1. Nội dung skill đọc từ `skills/<tên>/SKILL.md` của gói (đi kèm bản cài đặt).
 */
import { readFileSync } from 'node:fs';

import {
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  type AgentDefinition,
  type DefinitionContext,
} from '@sdlc-studio/core/agent';
import { gitText, listFiles, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { checkIdea, requireAnswered, reviewValid } from './rules.js';
import { ATTACHMENTS_DIR, readMarketReview, readS1Data, S1_DATA_DIR, S1_FILES } from './store.js';

export const S1_SKILLS = ['clarify', 'research', 'compose', 'review'] as const;
export type S1Skill = (typeof S1_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 1. */
export function readSkill(name: S1Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

/** Tệp báo cáo thị trường (mọi ngôn ngữ) trong `docs/BRD`. */
export const MARKET_REPORT = /^docs\/BRD\/bao-cao-thi-truong\.(vi|en)\.md$/;

/** Tệp mà báo cáo thị trường gồm: văn bản và danh mục nguồn, số liệu, nhận định. */
export const MARKET_REPORT_PATHS: readonly string[] = [
  'docs/BRD/bao-cao-thi-truong.vi.md',
  'docs/BRD/bao-cao-thi-truong.en.md',
  S1_FILES.sources,
  S1_FILES.dataPoints,
  S1_FILES.claims,
];

/**
 * Commit nội dung của báo cáo thị trường tại `ref`: commit gần nhất chạm văn bản báo cáo hoặc danh
 * mục nguồn, số liệu, nhận định. Chưa có báo cáo thì `undefined`.
 */
export async function marketReportCommit(
  repo: Repo,
  ref: string,
): Promise<Result<string | undefined>> {
  const out = await gitText(repo.root, [
    'log',
    '-1',
    '--format=%H',
    ref,
    '--',
    ...MARKET_REPORT_PATHS,
  ]);
  if (!out.ok) return out;
  const commit = out.value.trim();
  return ok(commit === '' ? undefined : commit);
}

/** Tệp hiện có dưới `docs/BRD/_data` (kể cả tệp đính kèm) và báo cáo thị trường. */
async function existing(ctx: DefinitionContext, report: boolean): Promise<Result<string[]>> {
  const listed = await listFiles(ctx.repo, ctx.commit, ['docs/BRD']);
  if (!listed.ok) return listed;
  return ok(
    listed.value
      .map((f) => f.path)
      .filter((p) => p.startsWith(`${S1_DATA_DIR}/`) || (report && MARKET_REPORT.test(p))),
  );
}

/** Phiếu ý tưởng hợp lệ (ERR-S1-01). */
async function ideaReady(ctx: DefinitionContext): Promise<Result<void>> {
  const read = await readS1Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  const idea = read.value.data.idea;
  if (idea === undefined) return err('ERR-S1-01', { field: 'problem' });
  const checked = checkIdea(idea);
  return checked.ok ? ok(undefined) : checked;
}

/** Không còn câu hỏi chưa trả lời (ERR-S1-02). */
async function answered(ctx: DefinitionContext): Promise<Result<void>> {
  const read = await readS1Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  return requireAnswered(read.value.data.questions);
}

/** Đã rà soát xong báo cáo thị trường và báo cáo chưa đổi sau đó (ERR-S1-05). */
async function marketReviewed(ctx: DefinitionContext): Promise<Result<void>> {
  const review = await readMarketReview(ctx.repo, ctx.commit);
  if (!review.ok) return review;
  const commit = await marketReportCommit(ctx.repo, ctx.commit);
  if (!commit.ok) return commit;
  return commit.value !== undefined && reviewValid(review.value.review, commit.value)
    ? ok(undefined)
    : err('ERR-S1-05', {});
}

const READ = ['Read', 'Glob', 'Grep'] as const;

export const CLARIFY_DEFINITION: AgentDefinition = {
  agentType: 'clarify',
  stages: [1],
  compose: true,
  skill: readSkill('clarify'),
  writeDirs: [],
  writeFiles: [S1_FILES.questions],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await existing(ctx, false);
    if (!files.ok) return files;
    return ok(
      files.value.filter(
        (p) =>
          p === S1_FILES.idea || p === S1_FILES.questions || p.startsWith(`${ATTACHMENTS_DIR}/`),
      ),
    );
  },
  precondition: ideaReady,
};

export const RESEARCH_DEFINITION: AgentDefinition = {
  agentType: 'research',
  stages: [1],
  compose: true,
  skill: readSkill('research'),
  writeDirs: [],
  writeFiles: [
    'docs/BRD/bao-cao-thi-truong.vi.md',
    S1_FILES.sources,
    S1_FILES.dataPoints,
    S1_FILES.claims,
  ],
  // Tác tử duy nhất được tìm kiếm và đọc trang web (FR-S1-15).
  allowedTools: [...READ, 'Write', 'Edit', 'WebSearch', 'WebFetch'],
  inputs: async (ctx) => {
    const files = await existing(ctx, true);
    if (!files.ok) return files;
    return ok(files.value.filter((p) => p !== S1_FILES.openItems));
  },
  precondition: async (ctx) => {
    const idea = await ideaReady(ctx);
    return idea.ok ? answered(ctx) : idea;
  },
};

export const COMPOSE_DEFINITION: AgentDefinition = {
  agentType: 'compose',
  stages: [1],
  compose: true,
  skill: readSkill('compose'),
  // BRD tổng quan, BRD chi tiết sau khi tách, business case và `open-items.yaml`; skill cấm sửa
  // phiếu ý tưởng, câu hỏi, báo cáo thị trường.
  writeDirs: ['docs/BRD'],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const listed = await listFiles(ctx.repo, ctx.commit, ['docs/BRD']);
    return listed.ok ? ok(listed.value.map((f) => f.path)) : listed;
  },
  precondition: async (ctx) => {
    const a = await answered(ctx);
    return a.ok ? marketReviewed(ctx) : a;
  },
};

/** Tác tử review của cổng 1: định nghĩa dùng chung kèm skill riêng của giai đoạn 1. */
export const S1_REVIEW_DEFINITION: AgentDefinition = {
  ...REVIEW_DEFINITION,
  stages: [1],
  skill: `${REVIEW_SKILL}\n${readSkill('review')}`,
};

/** Tác tử của gói giai đoạn 1; đặt trước định nghĩa dùng chung trong sổ để được chọn trước. */
export const S1_AGENTS: readonly AgentDefinition[] = [
  CLARIFY_DEFINITION,
  RESEARCH_DEFINITION,
  COMPOSE_DEFINITION,
  S1_REVIEW_DEFINITION,
];
