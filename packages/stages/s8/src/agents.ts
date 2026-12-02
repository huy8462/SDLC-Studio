/**
 * Tác tử của giai đoạn 8 (mục 2.3 của DDD-08; TSK-170, TSK-171, TSK-173, TSK-174):
 *
 * | Loại | Skill | Ghi | Điều kiện trước |
 * |---|---|---|---|
 * | `compose-ops` | `ops-docs` | `docs/OPS` (trừ release notes) | Cổng 6 Đã ký |
 * | `compose-ug` | `user-guide` | `docs/UG` (cả kịch bản chụp) | Cổng 6 Đã ký |
 * | `release-notes` | `release-notes` | `docs/OPS/release-notes` | Có REL (ERR-S8-07); `target` là mã REL |
 * | `review` | `review-s8` | `review.json` | Bộ máy cổng gọi |
 *
 * Trước khi commit đơn vị: `compose-ops` kiểm `opsBlockingError` (ERR-S8-06, ERR-S8-08) trên các tệp
 * tài liệu vận hành của cây phụ; `release-notes` kiểm độ phủ mã FR, DEF của REL (BR-S8-25). Ba tác
 * tử soạn chạy lần lượt (BR-COR-27): mỗi tác tử là tác tử soạn của giai đoạn 8.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  type AgentDefinition,
  type DefinitionContext,
} from '@sdlc-studio/core/agent';
import { gateStates, readGateInputs } from '@sdlc-studio/core/gate';
import { listFiles } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE } from '@sdlc-studio/core/project';
import { RELEASE_DIR, TSD_DIR } from './s7-data.js';
import { readFileSync } from 'node:fs';

import { isOpsDoc, opsBlockingError } from './ops.js';
import { checkReleaseNotesUnit, releaseNotesPrecondition } from './release-notes.js';
import { ALERTS_FILE, OPS_DIR, RN_DIR, S8_STATE_DIR, UG_DIR } from './store.js';
import { SRS_DIR } from './ug.js';

export const S8_SKILLS = ['ops-docs', 'user-guide', 'release-notes', 'review-s8'] as const;
export type S8Skill = (typeof S8_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 8. */
export function readSkill(name: S8Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

const READ = ['Read', 'Glob', 'Grep'] as const;

const listed = async (ctx: DefinitionContext, dirs: string[]): Promise<Result<string[]>> => {
  const l = await listFiles(ctx.repo, ctx.commit, dirs);
  return l.ok ? ok(l.value.map((f) => f.path).filter((p) => !p.endsWith('.png'))) : l;
};

/** Cổng 6 Đã ký tại commit của lần chạy (điều kiện trước của hai tác tử soạn). */
export async function gate6Signed(
  ctx: Pick<DefinitionContext, 'repo' | 'commit' | 'project'>,
): Promise<Result<void>> {
  const inputs = await readGateInputs(ctx.repo, ctx.commit, ctx.project);
  if (!inputs.ok) return inputs;
  const g6 = gateStates(inputs.value).find((s) => s.gate === 6)?.status;
  const optional = ctx.project.gates.find((g) => g.gate === 6)?.required === false;
  return g6 === 'signed' || g6 === 'reopened' || optional
    ? ok(undefined)
    : err('ERR-GAT-01', { stage: 8, gate: 6, status: g6 ?? 'not_open' });
}

/** Tệp Markdown dưới `sub` của cây phụ `dir`. */
async function mdUnder(dir: string, sub: string): Promise<{ path: string; text: string }[]> {
  let names: string[] = [];
  try {
    names = (await readdir(join(dir, sub), { recursive: true })).map(String);
  } catch {
    return [];
  }
  const out: { path: string; text: string }[] = [];
  for (const n of names.filter((x) => x.endsWith('.md'))) {
    const path = `${sub}/${n.replace(/\\/g, '/')}`;
    out.push({ path, text: await readFile(join(dir, path), 'utf8') });
  }
  return out;
}

export const S8_COMPOSE_OPS: AgentDefinition = {
  agentType: 'compose-ops',
  stages: [8],
  compose: true,
  skill: readSkill('ops-docs'),
  writeDirs: [OPS_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) => listed(ctx, [TSD_DIR, RELEASE_DIR, OPS_DIR, ENVIRONMENTS_FILE, ALERTS_FILE]),
  precondition: gate6Signed,
  beforeUnit: async (dir) => {
    for (const f of await mdUnder(dir, OPS_DIR)) {
      if (!isOpsDoc(f.path)) continue;
      const r = opsBlockingError(f.path, f.text);
      if (!r.ok) return r;
    }
    return ok(undefined);
  },
};

export const S8_COMPOSE_UG: AgentDefinition = {
  agentType: 'compose-ug',
  stages: [8],
  compose: true,
  skill: readSkill('user-guide'),
  writeDirs: [UG_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) => listed(ctx, [SRS_DIR, UG_DIR, `${S8_STATE_DIR}/screenshots/index.yaml`]),
  precondition: gate6Signed,
};

export const S8_RELEASE_NOTES: AgentDefinition = {
  agentType: 'release-notes',
  stages: [8],
  compose: true,
  skill: readSkill('release-notes'),
  writeDirs: [RN_DIR],
  allowedTools: [...READ, 'Write', 'Edit'],
  inputs: (ctx) =>
    listed(ctx, [SRS_DIR, RN_DIR, '.sdlc/stages/S7/releases', '.sdlc/stages/S6/defects']),
  precondition: async (ctx) => {
    const r = await releaseNotesPrecondition(ctx.repo, ctx.commit, ctx.target ?? '');
    return r.ok ? ok(undefined) : r;
  },
  beforeUnit: async (dir, _unit, ctx) => {
    const r = await releaseNotesPrecondition(ctx.repo, ctx.commit, ctx.target ?? '');
    if (!r.ok) return r;
    return checkReleaseNotesUnit(dir, r.value);
  },
};

/**
 * Tác tử review của cổng 8 (TSK-174): định nghĩa dùng chung kèm skill `review-s8` (CHK-S8-08, 09).
 * Đầu vào thêm SRS (FR), chỉ mục ảnh và ảnh hướng dẫn tại commit lần nộp.
 */
export const S8_REVIEW_DEFINITION: AgentDefinition = {
  ...REVIEW_DEFINITION,
  stages: [8],
  skill: `${REVIEW_SKILL}\n${readSkill('review-s8')}`,
  inputs: async (ctx) => {
    const base = await REVIEW_DEFINITION.inputs(ctx);
    if (!base.ok) return base;
    const more = await listFiles(ctx.repo, ctx.commit, [
      SRS_DIR,
      `${UG_DIR}/images`,
      `${S8_STATE_DIR}/screenshots/index.yaml`,
    ]);
    if (!more.ok) return more;
    const extra = more.value.map((f) => f.path).filter((p) => !base.value.includes(p));
    return ok([...base.value, ...extra]);
  },
};

/** Tác tử của gói giai đoạn 8. */
export const S8_AGENTS: readonly AgentDefinition[] = [
  S8_COMPOSE_OPS,
  S8_COMPOSE_UG,
  S8_RELEASE_NOTES,
  S8_REVIEW_DEFINITION,
];
