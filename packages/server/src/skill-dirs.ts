/**
 * Thư mục skill của các gói giai đoạn có trong bản cài đặt (FR-EVL-03; TSK-029, TSK-073), để
 * `runEval` ghi mã băm vào `skillVersions`. Dùng chung cho `sdlc eval` và `startEvalRun`.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Thư mục skill theo tên `s<n>`. Trong repo là `packages/stages/s<n>/skills`; trong gói npm đã đóng
 * (TSK-033) là `node_modules/@sdlc-studio/stage-s<n>/skills`. `packagesDir` là `packages/` hoặc
 * `node_modules/@sdlc-studio/`, tức thư mục chứa gói server (và gói cli).
 */
export function stageSkillDirs(
  packagesDir: string = fileURLToPath(new URL('../../', import.meta.url)),
): Record<string, string> {
  const stagesDir = join(packagesDir, 'stages');
  const inRepo = existsSync(stagesDir);
  const parent = inRepo ? stagesDir : packagesDir;
  const out: Record<string, string> = {};
  for (const e of readdirSync(parent, { withFileTypes: true })) {
    const name = inRepo ? e.name : /^stage-(s\d+)$/.exec(e.name)?.[1];
    const skills = join(parent, e.name, 'skills');
    if (name !== undefined && e.isDirectory() && existsSync(skills)) out[name] = skills;
  }
  return out;
}
