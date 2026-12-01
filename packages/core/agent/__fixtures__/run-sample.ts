/**
 * Dữ liệu mẫu cho kiểm thử của CMP-06: thư mục dữ liệu tạm có kết nối Claude, repo tạm có dự án,
 * định nghĩa tác tử soạn giai đoạn 1 và bản giả của tiến trình `claude` ghi tệp vào cây phụ.
 * Chỉ dùng trong test.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { ClaudeCommand, ClaudeConnection } from '../../claude/index.js';
import { fakeSpawn, type FakeScript } from '../../claude/fake.js';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '../../git/temp-repo.js';
import {
  installPaths,
  MemorySecretStore,
  updateInstallConfig,
  type InstallPaths,
} from '../../install/index.js';
import { FakeClock, ok } from '../../kernel/index.js';
import { sampleProject, sampleUsers } from '../../project/__fixtures__/samples.js';
import { actorOf, type Project } from '../../project/model.js';
import type { AgentDefinition } from '../definition.js';
import { RunManager } from '../run.js';
import type { AgentDeps, RunProject } from '../start.js';

export const MODEL = 'claude-opus-5-5';

export const BRD = `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Dự án mẫu
language: vi
version: "0.1"
---
# BRD-01. Dự án mẫu

## 1. Mục tiêu

Rút ngắn thời gian lập tài liệu.
`;

export const COMPOSE: AgentDefinition = {
  agentType: 'compose',
  stages: [1],
  compose: true,
  skill: '# Skill soạn BRD\n',
  writeDirs: ['docs/BRD'],
  allowedTools: ['Read', 'Write', 'Edit'],
  inputs: () => Promise.resolve(ok(['docs/BRD/brd-01.vi.md'])),
};

export const actor = actorOf(
  sampleUsers.users[0] ?? { id: 'huy', displayName: 'Huy', uiLanguage: 'vi' },
  sampleUsers.roles,
);
export const viewer = actorOf({ id: 'xem', displayName: 'Xem', uiLanguage: 'vi' }, [
  { userId: 'xem', permissions: ['viewer'] },
]);

/** Dòng `assistant` có văn bản. */
export const say = (text: string): string =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text }] },
  });

export const RESULT = (input = 120_000, output = 30_000): string =>
  JSON.stringify({
    type: 'result',
    subtype: 'success',
    is_error: false,
    terminal_reason: 'completed',
    result: 'xong',
    usage: { input_tokens: input, output_tokens: output },
  });

export interface AgentFixture {
  readonly t: TempRepo;
  readonly paths: InstallPaths;
  readonly clock: FakeClock;
  readonly manager: RunManager;
  readonly project: RunProject;
  deps(
    script: (cwd: string, n: number, command: ClaudeCommand) => FakeScript,
    extra?: Partial<AgentDeps>,
  ): AgentDeps;
  dispose(): void;
}

export async function agentFixture(
  connection: Partial<ClaudeConnection> = {},
  project: Partial<Project> = {},
): Promise<AgentFixture> {
  const t = await createTempRepo();
  await t.write({ 'docs/BRD/brd-01.vi.md': BRD });
  const root = mkdtempSync(join(tmpdir(), 'sdlc tác tử '));
  const paths = installPaths(root);
  await updateInstallConfig(paths, (c) =>
    ok({
      ...c,
      connection: { mode: 'subscription', models: [MODEL], currency: 'USD', ...connection },
    }),
  );
  const clock = new FakeClock('2026-11-30T08:00:00Z');
  const manager = new RunManager({ clock });
  let n = 0;
  return {
    t,
    paths,
    clock,
    manager,
    project: { code: 'SDLC-STUDIO', repo: t.repo, project: sampleProject(project) },
    deps: (script, extra = {}) => ({
      paths,
      clock,
      registry: [COMPOSE],
      manager,
      session: {
        secretStore: new MemorySecretStore(),
        modelCallLog: paths.modelCallLog,
        env: {},
        sleep: () => Promise.resolve(),
        spawn: fakeSpawn((command) => script(command.cwd, n++, command)),
      },
      random: () => `t${String(n).padStart(3, '0')}`,
      ...extra,
    }),
    dispose: () => {
      t.dispose();
      rmSync(root, { recursive: true, force: true });
    },
  };
}

/** Ghi tệp vào cây phụ `cwd` như tác tử. */
export function writeIn(cwd: string, files: Readonly<Record<string, string>>): void {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, p)), { recursive: true });
    writeFileSync(join(cwd, p), content);
  }
}

export { TEST_AUTHOR };
