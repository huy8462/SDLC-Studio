/**
 * Tác tử của giai đoạn 7 (mục 2.2 của DDD-07; TSK-160): `compose` soạn mô tả hạ tầng, quy trình CI/CD,
 * kịch bản tải và kế hoạch rollback trong `docs/RELEASE` từ TSD, `environments.yaml` và NFR hiệu năng của
 * SRS. Mỗi tài liệu là một đơn vị commit; trước khi commit, đơn vị được quét bí mật (bước 1 của
 * `checkInfra`) và bị loại với ERR-S7-09 khi có phát hiện.
 *
 * Không tác tử nào được chạy công cụ quét hay công cụ tải: hai việc đó chỉ đi qua CMP-27 và CMP-18.
 */
import { readFileSync } from 'node:fs';

import {
  REVIEW_DEFINITION,
  REVIEW_SKILL,
  type AgentDefinition,
  type DefinitionContext,
} from '@sdlc-studio/core/agent';
import { listFiles } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE, readEnvironments } from '@sdlc-studio/core/project';

import { checkUnitSecrets, TSD_DIR, type SecretScanDeps } from './infra.js';
import { RELEASE_DIR } from './store.js';

export const S7_SKILLS = ['infra-release', 'review-s7'] as const;
export type S7Skill = (typeof S7_SKILLS)[number];

/** Nội dung `skills/<tên>/SKILL.md` của gói giai đoạn 7. */
export function readSkill(name: S7Skill): string {
  return readFileSync(new URL(`../skills/${name}/SKILL.md`, import.meta.url), 'utf8');
}

const READ = ['Read', 'Glob', 'Grep'] as const;

/** Đầu vào: TSD, SRS (NFR hiệu năng), `environments.yaml` và tệp đã có trong `docs/RELEASE`. */
async function composeInputs(ctx: DefinitionContext): Promise<Result<string[]>> {
  const listed = await listFiles(ctx.repo, ctx.commit, [
    TSD_DIR,
    'docs/SRS',
    RELEASE_DIR,
    ENVIRONMENTS_FILE,
  ]);
  return listed.ok ? ok(listed.value.map((f) => f.path)) : listed;
}

/** Đã khai báo ít nhất một môi trường (SCR-65) trước khi soạn mô tả hạ tầng. */
async function environmentsDeclared(ctx: DefinitionContext): Promise<Result<void>> {
  const envs = await readEnvironments(ctx.repo, ctx.commit);
  if (!envs.ok) return envs;
  return envs.value.length > 0
    ? ok(undefined)
    : err('SYS-02', { file: ENVIRONMENTS_FILE, reason: 'chưa khai báo môi trường' });
}

/** Định nghĩa `compose` với bộ chạy công cụ thay được (test). */
export function s7ComposeDefinition(deps: SecretScanDeps = {}): AgentDefinition {
  return {
    agentType: 'compose',
    stages: [7],
    compose: true,
    skill: readSkill('infra-release'),
    writeDirs: [RELEASE_DIR],
    allowedTools: [...READ, 'Write', 'Edit'],
    inputs: composeInputs,
    precondition: environmentsDeclared,
    beforeUnit: (dir, _unit, ctx) => checkUnitSecrets(dir, ctx, deps),
  };
}

export const S7_COMPOSE_DEFINITION: AgentDefinition = s7ComposeDefinition();

/**
 * Tác tử review của cổng 7 (TSK-167): định nghĩa dùng chung kèm skill `review-s7` (CHK-S7-09 đến 11).
 * Đầu vào thêm TSD (chỉ đọc) và hồ sơ `.sdlc/stages/S7` (phát hiện, lần quét, REL) tại commit lần nộp.
 */
export const S7_REVIEW_DEFINITION: AgentDefinition = {
  ...REVIEW_DEFINITION,
  stages: [7],
  skill: `${REVIEW_SKILL}\n${readSkill('review-s7')}`,
  inputs: async (ctx) => {
    const base = await REVIEW_DEFINITION.inputs(ctx);
    if (!base.ok) return base;
    const more = await listFiles(ctx.repo, ctx.commit, [TSD_DIR, '.sdlc/stages/S7']);
    if (!more.ok) return more;
    const extra = more.value
      .map((f) => f.path)
      .filter((p) => !p.startsWith('.sdlc/stages/S7/collected/') && !base.value.includes(p));
    return ok([...base.value, ...extra]);
  },
};

/** Tác tử của gói giai đoạn 7. */
export const S7_AGENTS: readonly AgentDefinition[] = [S7_COMPOSE_DEFINITION, S7_REVIEW_DEFINITION];
