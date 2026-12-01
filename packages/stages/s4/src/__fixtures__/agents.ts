/**
 * Khung kiểm thử tác tử giai đoạn 4 với bộ nối Claude giả (TSK-101): repo tạm có tệp mẫu, bản cài đặt
 * tạm có kết nối giả, dự án với cổng 1 đến 3 không bắt buộc (giai đoạn 4 mở).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  REVIEW_DEFINITION,
  RunManager,
  startRun,
  type AgentDeps,
  type AgentRun,
  type RunProject,
  type StartInput,
} from '@sdlc-studio/core/agent';
import { fakeSpawn, type ClaudeCommand, type FakeScript } from '@sdlc-studio/core/claude';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore, updateInstallConfig } from '@sdlc-studio/core/install';
import { FakeClock, ok } from '@sdlc-studio/core/kernel';
import { actorOf, defaultGates, defaultParams, type Project } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';

import { S4_AGENTS } from '../agents.js';

export const MODEL = 'mo-hinh-thu';

/** Dòng tin của phiên giả: một đoạn văn bản của tác tử. */
export const say = (text: string): string =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text }] },
  });

/** Dòng kết thúc tốt đẹp của phiên giả. */
export const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  result: 'xong',
  usage: { input_tokens: 10, output_tokens: 5 },
});

/** Ghi tệp vào thư mục `cwd` như tác tử. */
export function writeIn(cwd: string, files: Readonly<Record<string, string>>): void {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, p)), { recursive: true });
    writeFileSync(join(cwd, p), content);
  }
}

export const author = actorOf(
  { id: 'huy', displayName: 'Huy', uiLanguage: 'vi' },
  [{ userId: 'huy', permissions: ['admin', 'author', 'signer', 'viewer'] }],
);
export const viewer = actorOf({ id: 'xem', displayName: 'Xem', uiLanguage: 'vi' }, [
  { userId: 'xem', permissions: ['viewer'] },
]);

export type Script = (cwd: string, command: ClaudeCommand) => FakeScript;

export interface AgentFixture {
  readonly t: TempRepo;
  readonly project: RunProject;
  readonly commands: ClaudeCommand[];
  deps(script: Script): AgentDeps;
  /** Chạy tác tử giai đoạn 4; lỗi khởi chạy thì ném mã lỗi. */
  run(input: Omit<StartInput, 'stage'>, script: Script): Promise<AgentRun>;
  dispose(): void;
}

/** Repo tạm có `files` (một commit), kết nối giả, sổ tác tử của giai đoạn 4 và review dùng chung. */
export async function agentFixture(files: Readonly<Record<string, string>>): Promise<AgentFixture> {
  const t = await createTempRepo();
  await t.write(files);
  const root = mkdtempSync(join(tmpdir(), 'sdlc tác tử s4 '));
  const paths = installPaths(root);
  await updateInstallConfig(paths, (c) =>
    ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
  );
  const clock = new FakeClock('2026-12-01T08:00:00Z');
  const manager = new RunManager({ clock });
  const project: Project = {
    schemaVersion: 1,
    code: 'S4-THU',
    name: 'Dự án thử',
    riskLevel: 'medium',
    domainPack: 'default',
    domainPackVersion: '0.1',
    sourceLanguage: 'vi',
    mainBranch: 'main',
    currentPhase: 2,
    createdAt: '2026-12-01T00:00:00Z',
    gates: defaultGates().map((g) => (g.gate < 4 ? { ...g, required: false } : g)),
    agentModels: [],
    params: defaultParams(),
  };
  const commands: ClaudeCommand[] = [];
  let n = 0;
  const deps = (script: Script): AgentDeps => ({
    paths,
    clock,
    registry: [...S4_AGENTS, REVIEW_DEFINITION],
    manager,
    session: {
      secretStore: new MemorySecretStore(),
      modelCallLog: paths.modelCallLog,
      env: {},
      sleep: () => Promise.resolve(),
      spawn: fakeSpawn((command) => {
        commands.push(command);
        return script(command.cwd, command);
      }),
    },
    random: () => `t${String((n += 1)).padStart(3, '0')}`,
  });
  const p: RunProject = { code: project.code, repo: t.repo, project };
  return {
    t,
    project: p,
    commands,
    deps,
    run: async (input, script) => {
      const started = await startRun(deps(script), p, author, { stage: 4, ...input });
      if (!started.ok) throw new Error(started.error.code);
      return started.value.done;
    },
    dispose: () => {
      t.dispose();
      rmSync(root, { recursive: true, force: true });
    },
  };
}

/** Bối cảnh định nghĩa tác tử tại HEAD của repo tạm. */
export async function ctxAtHead(
  t: TempRepo,
  extra: { target?: string; instruction?: string } = {},
): Promise<{
  repo: TempRepo['repo'];
  project: Project;
  stage: number;
  commit: string;
  target?: string;
  instruction?: string;
}> {
  const commit = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
  if (!commit.ok) throw new Error(commit.error.code);
  return { repo: t.repo, project: {} as Project, stage: 4, commit: commit.value, ...extra };
}

/** Mã lỗi của một kết quả, `ok` khi đạt. */
export const code = (r: { ok: boolean; error?: { code: string } } | undefined): string =>
  r?.ok ? 'ok' : (r?.error?.code ?? '');

/** `mã: tham số` của một kết quả, để so lý do loại. */
export const reason = (
  r: { ok: boolean; error?: { code: string; params: Record<string, unknown> } } | undefined,
): string =>
  r?.ok
    ? 'ok'
    : `${r?.error?.code ?? ''}: ${String(r?.error?.params['reason'] ?? r?.error?.params['files'] ?? '')}`;
