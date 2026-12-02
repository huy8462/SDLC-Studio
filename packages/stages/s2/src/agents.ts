/**
 * Tác tử của giai đoạn 2 (mục 2.2 của DDD-02; TSK-084): đánh giá BRD (`brd-review`), phạm vi và danh
 * sách chức năng (`scope`), soạn SRS theo mục (`compose`), viết lại một mục (`rewrite`) và phần skill
 * riêng của tác tử review cổng 2. Nội dung skill đọc từ `skills/<tên>/SKILL.md` của gói.
 */
import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  revertPaths,
  type AgentDefinition,
  type DefinitionContext,
  type UnitWarning,
} from '@sdlc-studio/core/agent';
import { loadDocumentFiles, parseDocument } from '@sdlc-studio/core/docstore';
import { git, listFiles, worktreeChanges } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { keepInScope, parseRewriteTarget, rewriteScope, sectionsOutOfScope } from './rewrite.js';
import { isApproved, readS2Data, S2_DATA_DIR, S2_FILES } from './store.js';

export const S2_SKILLS = ['brd-review', 'scope', 'compose', 'rewrite', 'review'] as const;
export type S2Skill = (typeof S2_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 2. */
export function readSkill(name: S2Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

const SRS_DIR = 'docs/SRS';
const READ = ['Read', 'Glob', 'Grep'] as const;

/** Tệp dưới các thư mục `dirs` tại commit của lần chạy. */
async function filesUnder(ctx: DefinitionContext, dirs: string[]): Promise<Result<string[]>> {
  const listed = await listFiles(ctx.repo, ctx.commit, dirs);
  return listed.ok ? ok(listed.value.map((f) => f.path)) : listed;
}

/** Danh sách chức năng đã duyệt và chưa sửa sau khi duyệt (ERR-S2-01). */
export async function functionsApproved(ctx: DefinitionContext): Promise<Result<void>> {
  const read = await readS2Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  return isApproved(read.value.approval, read.value.functionsText)
    ? ok(undefined)
    : err('ERR-S2-01', {});
}

/** Mọi dòng đánh giá BRD đã được xử lý (khác trạng thái Mới). */
async function reviewLinesHandled(ctx: DefinitionContext): Promise<Result<void>> {
  const read = await readS2Data(ctx.repo, ctx.commit);
  if (!read.ok) return read;
  const open = read.value.data.brdReview.filter((l) => l.status === 'new').map((l) => l.id);
  return open.length === 0
    ? ok(undefined)
    : err('SYS-02', { file: S2_FILES.brdReview, reason: `dòng ${open.join(', ')} còn Mới` });
}

export const BRD_REVIEW_DEFINITION: AgentDefinition = {
  agentType: 'brd-review',
  stages: [2],
  compose: true,
  skill: readSkill('brd-review'),
  writeDirs: [],
  writeFiles: [S2_FILES.brdReview],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const files = await filesUnder(ctx, ['docs/BRD', S2_DATA_DIR]);
    if (!files.ok) return files;
    return ok(files.value.filter((p) => p.startsWith('docs/BRD/') || p === S2_FILES.brdReview));
  },
};

export const SCOPE_DEFINITION: AgentDefinition = {
  agentType: 'scope',
  stages: [2],
  compose: true,
  skill: readSkill('scope'),
  // `functions.yaml` và mục phạm vi của SRS tổng quan; skill cấm sửa mục khác.
  writeDirs: [SRS_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) => filesUnder(ctx, ['docs/BRD', SRS_DIR]),
  precondition: reviewLinesHandled,
};

export const S2_COMPOSE_DEFINITION: AgentDefinition = {
  agentType: 'compose',
  stages: [2],
  compose: true,
  skill: readSkill('compose'),
  writeDirs: [SRS_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) => filesUnder(ctx, ['docs/BRD', SRS_DIR]),
  precondition: functionsApproved,
};

/** Tệp SRS tại commit của lần chạy (cả hai ngôn ngữ). */
async function srsFiles(ctx: DefinitionContext) {
  const all = await loadDocumentFiles({ repo: ctx.repo, commit: ctx.commit });
  return all.ok ? ok(all.value.filter((f) => f.path.startsWith(`${SRS_DIR}/`))) : all;
}

async function scopeOf(ctx: DefinitionContext) {
  const target = parseRewriteTarget(ctx.target);
  if (!target) return err('SYS-02', { field: 'target' });
  const files = await srsFiles(ctx);
  if (!files.ok) return files;
  return rewriteScope(files.value, target.docId, target.sectionId);
}

async function baseText(ctx: DefinitionContext, path: string): Promise<string> {
  const out = await git(ctx.repo.root, ['show', `${ctx.commit}:${path}`]);
  return out.ok ? out.value.toString('utf8') : '';
}

/**
 * Kiểm phạm vi sửa của đơn vị trong cây phụ `dir` (BR-S2-22): tệp `.md` của SRS chỉ đổi trong các
 * mục được phép, mã của mục được chọn còn đủ; tệp dữ liệu chỉ được đổi `open-items.yaml`.
 *
 * DEF-P4-008 (ERR-S2-03 "giữ phần hợp lệ"): phần ngoài phạm vi bị hoàn nguyên ngay trong `dir` (mục
 * cấp 2 lấy lại văn bản cũ, tệp khác lấy lại bản cũ hoặc xóa nếu mới) rồi trả cảnh báo ERR-S2-03 kèm
 * danh sách phần bị loại; lõi commit phần còn lại, hoặc loại đơn vị khi không còn gì. Mất mã của mục
 * được chọn thì cả đơn vị bị loại (lỗi ERR-S2-03).
 */
export async function checkRewriteUnit(
  dir: string,
  ctx: DefinitionContext,
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- Result<void> của hàm cũ vẫn hợp lệ
): Promise<Result<void | UnitWarning>> {
  const scope = await scopeOf(ctx);
  if (!scope.ok) return scope;
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const dropped: string[] = [];
  const revert: string[] = [];
  const lost: string[] = [];
  for (const c of changes.value) {
    if (c.path === S2_FILES.openItems) continue;
    if (!c.path.endsWith('.md') || c.kind === 'deleted') {
      dropped.push(c.path);
      revert.push(c.path);
      continue;
    }
    let text = readFileSync(join(dir, c.path), 'utf8');
    const next = parseDocument(c.path, Buffer.from(text, 'utf8'));
    const before = await baseText(ctx, c.path);
    const base = parseDocument(c.path, Buffer.from(before, 'utf8'));
    // Tệp đọc không được thì bộ kiểm cấu trúc của lõi loại đơn vị với mã của bộ đọc.
    if (!next.ok) continue;
    const allowed = scope.value.allowed.get(c.path) ?? new Set<string>();
    const was = { text: before, sections: base.ok ? base.value.sections : [] };
    const now = { text, sections: next.value.sections };
    const out = sectionsOutOfScope(was, now, allowed);
    if (out.length > 0) {
      dropped.push(...out.map((s) => `${c.path}#${s}`));
      if (!base.ok || before === '') {
        revert.push(c.path);
        continue;
      }
      text = keepInScope(was, now, allowed);
      writeFileSync(join(dir, c.path), text);
    }
    if (c.path === scope.value.path) {
      const kept = parseDocument(c.path, Buffer.from(text, 'utf8'));
      const codes = new Set(kept.ok ? kept.value.declarations.map((d) => d.code) : []);
      lost.push(
        ...scope.value.codes.filter((x) => !codes.has(x)).map((x) => `${c.path}: mất mã ${x}`),
      );
    }
  }
  if (lost.length > 0) return err('ERR-S2-03', { sections: [...lost, ...dropped].join(', ') });
  if (dropped.length === 0) return ok(undefined);
  const reverted = await revertPaths(dir, revert);
  if (!reverted.ok) return reverted;
  return ok({ code: 'ERR-S2-03', detail: `sections: ${dropped.join(', ')}` });
}

export const REWRITE_DEFINITION: AgentDefinition = {
  agentType: 'rewrite',
  stages: [2],
  compose: true,
  skill: readSkill('rewrite'),
  writeDirs: [SRS_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: async (ctx) => {
    const scope = await scopeOf(ctx);
    return scope.ok ? filesUnder(ctx, ['docs/BRD', SRS_DIR]) : scope;
  },
  precondition: async (ctx) => {
    const approved = await functionsApproved(ctx);
    if (!approved.ok) return approved;
    const scope = await scopeOf(ctx);
    return scope.ok ? ok(undefined) : scope;
  },
  beforeUnit: (dir, _unit, ctx) => checkRewriteUnit(dir, ctx),
};

/** Tác tử review của cổng 2: định nghĩa dùng chung kèm skill riêng của giai đoạn 2. */
export const S2_REVIEW_DEFINITION: AgentDefinition = {
  ...REVIEW_DEFINITION,
  stages: [2],
  skill: `${REVIEW_SKILL}\n${readSkill('review')}`,
};

/** Tác tử của gói giai đoạn 2; đặt trước định nghĩa dùng chung trong sổ để được chọn trước. */
export const S2_AGENTS: readonly AgentDefinition[] = [
  BRD_REVIEW_DEFINITION,
  SCOPE_DEFINITION,
  S2_COMPOSE_DEFINITION,
  REWRITE_DEFINITION,
  S2_REVIEW_DEFINITION,
];
