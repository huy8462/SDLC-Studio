/**
 * Tác tử của giai đoạn 7 (mục 2.2 của DDD-07; TSK-160): `compose` soạn mô tả hạ tầng, quy trình CI/CD,
 * kịch bản tải và kế hoạch rollback trong `docs/RELEASE` từ TSD, `environments.yaml` và NFR hiệu năng của
 * SRS. Mỗi tài liệu là một đơn vị commit; trước khi commit, đơn vị được quét bí mật (bước 1 của
 * `checkInfra`) và bị loại với ERR-S7-09 khi có phát hiện.
 *
 * Không tác tử nào được chạy công cụ quét hay công cụ tải: hai việc đó chỉ đi qua CMP-27 và CMP-18.
 */
import { readFileSync } from 'node:fs';

import type { AgentDefinition, DefinitionContext } from '@sdlc-studio/core/agent';
import { listFiles } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE, readEnvironments } from '@sdlc-studio/core/project';

import { checkUnitSecrets, TSD_DIR, type SecretScanDeps } from './infra.js';
import { RELEASE_DIR } from './store.js';

export const S7_SKILLS = ['infra-release'] as const;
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

/** Tác tử của gói giai đoạn 7; tác tử review cổng 7 thêm ở M4.4. */
export const S7_AGENTS: readonly AgentDefinition[] = [S7_COMPOSE_DEFINITION];
