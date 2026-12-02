/** Tác tử `compose` của giai đoạn 7 (TSK-160; mục 2.2 của DDD-07) với bộ nối giả. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  RunManager,
  startRun,
  type AgentDefinition,
  type AgentRun,
  type RunProject,
} from '@sdlc-studio/core/agent';
import { fakeSpawn, type ClaudeCommand, type FakeScript } from '@sdlc-studio/core/claude';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore, updateInstallConfig } from '@sdlc-studio/core/install';
import { FakeClock, ok } from '@sdlc-studio/core/kernel';
import {
  actorOf,
  defaultGates,
  defaultParams,
  ENVIRONMENTS_FILE,
  type Project,
} from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { readSkill, S7_AGENTS, S7_COMPOSE_DEFINITION } from './agents.js';
import { INFRA, TSD } from './__fixtures__/infra.js';

const MODEL = 'mo-hinh-thu';

const say = (text: string) =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text }] },
  });
const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  result: 'xong',
  usage: { input_tokens: 10, output_tokens: 5 },
});

function writeIn(cwd: string, files: Readonly<Record<string, string>>): void {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, p)), { recursive: true });
    writeFileSync(join(cwd, p), content);
  }
}

const actor = actorOf({ id: 'huy', displayName: 'Huy', uiLanguage: 'vi' }, [
  { userId: 'huy', permissions: ['admin', 'author', 'signer', 'viewer'] },
]);

const ENVS = `environments:
  - name: Hiệu năng
    kind: performance
    address: http://127.0.0.1:4700
    isProduction: false
    usesSampleData: true
`;

const doc = (id: string, title: string, body: string) => `---
sdlc: 1
id: ${id}
type: RELEASE
stage: 7
title: ${title}
language: vi
version: "0.1"
---
# ${title}

${body}
`;

/** Bốn đơn vị của tác tử: tên và tệp ghi. */
const UNITS: Readonly<Record<string, Record<string, string>>> = {
  'ha-tang': {
    'docs/RELEASE/ha-tang.vi.md': INFRA,
    'docs/RELEASE/infra/local/compose.yaml': 'services:\n  app:\n    image: node:24-alpine\n',
  },
  'ci-cd': {
    'docs/RELEASE/ci-cd.vi.md': doc(
      'REL-CICD',
      'Quy trình CI/CD',
      '## 1. Các bước\n\nLấy mã, build.',
    ),
    'docs/RELEASE/infra/ci/ci.yml':
      'jobs:\n  build:\n    env:\n      TOKEN: ${{ secrets.CI_TOKEN }}\n',
  },
  perf: {
    'docs/RELEASE/perf/NFR-09.js': '// NFR-09\nexport default function () {}\n',
    'docs/RELEASE/perf/scenarios.yaml': 'scenarios: []\n',
  },
  rollback: {
    'docs/RELEASE/rollback.vi.md': doc(
      'REL-RB',
      'Kế hoạch rollback',
      '## 1. Điều kiện kích hoạt\n\nTỷ lệ lỗi trên 5%.',
    ),
  },
};

const cleanup: { t: TempRepo; root: string }[] = [];
afterEach(() => {
  for (const f of cleanup.splice(0)) {
    f.t.dispose();
    rmSync(f.root, { recursive: true, force: true });
  }
});

async function fixture(files: Readonly<Record<string, string>>) {
  const t = await createTempRepo();
  await t.write(files);
  const root = mkdtempSync(join(tmpdir(), 'sdlc tác tử s7 '));
  cleanup.push({ t, root });
  const paths = installPaths(root);
  await updateInstallConfig(paths, (c) =>
    ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
  );
  const clock = new FakeClock('2026-12-02T08:00:00Z');
  const manager = new RunManager({ clock });
  const project: Project = {
    schemaVersion: 1,
    code: 'S7-THU',
    name: 'Dự án thử',
    riskLevel: 'high',
    domainPack: 'default',
    domainPackVersion: '0.1',
    sourceLanguage: 'vi',
    mainBranch: 'main',
    currentPhase: 0,
    createdAt: '2026-12-01T00:00:00Z',
    // Cổng 1 đến 6 không bắt buộc: giai đoạn 7 mở.
    gates: defaultGates().map((g) => (g.gate < 7 ? { ...g, required: false } : g)),
    agentModels: [],
    params: defaultParams(),
  };
  const commands: ClaudeCommand[] = [];
  let n = 0;
  const p: RunProject = { code: project.code, repo: t.repo, project };
  const run = async (
    script: (cwd: string) => FakeScript,
    registry: readonly AgentDefinition[] = S7_AGENTS,
  ): Promise<AgentRun> => {
    const started = await startRun(
      {
        paths,
        clock,
        registry,
        manager,
        session: {
          secretStore: new MemorySecretStore(),
          modelCallLog: paths.modelCallLog,
          env: {},
          sleep: () => Promise.resolve(),
          spawn: fakeSpawn((command) => {
            commands.push(command);
            return script(command.cwd);
          }),
        },
        random: () => `t${String((n += 1)).padStart(3, '0')}`,
      },
      p,
      actor,
      { stage: 7, agentType: 'compose' },
    );
    if (!started.ok) throw new Error(JSON.stringify(started.error));
    return started.value.done;
  };
  return { t, run, commands, project: p, deps: { paths, clock, manager } };
}

const BASE = { 'docs/TSD/tsd.vi.md': TSD, [ENVIRONMENTS_FILE]: ENVS };

describe('tác tử compose của giai đoạn 7 (TSK-160)', () => {
  it('ghi đủ 4 loại tài liệu vào docs/RELEASE, mỗi đơn vị một commit', async () => {
    const f = await fixture(BASE);
    const commits: string[] = [];
    for (const [name, files] of Object.entries(UNITS)) {
      const done = await f.run((cwd) => {
        writeIn(cwd, files);
        return { lines: [say(`<<unit-done: ${name}>>`), RESULT] };
      });
      expect(done.outcome).toBe('completed');
      expect(done.units[0]?.rejectDetail).toBeUndefined();
      expect(done.units.map((u) => [u.name, u.status, [...u.files].sort()])).toEqual([
        [name, 'committed', Object.keys(files).sort()],
      ]);
      commits.push(done.units[0]?.commit ?? '');
    }
    expect(new Set(commits).size).toBe(4);
    // Commit của từng đơn vị chỉ chứa tệp của đơn vị đó.
    for (const [i, files] of Object.values(UNITS).entries()) {
      const shown = await gitText(f.t.repo.root, [
        'show',
        '--name-only',
        '--format=',
        commits[i] ?? '',
      ]);
      expect(shown.ok && shown.value.trim().split('\n').sort()).toEqual(Object.keys(files).sort());
    }
    // Đầu vào của phiên: TSD, môi trường.
    const prompt = JSON.stringify(f.commands[0]);
    expect(prompt).toContain('docs/TSD/tsd.vi.md');
    expect(prompt).toContain(ENVIRONMENTS_FILE);
  });

  it('đơn vị có bí mật bị loại với ERR-S7-09, không kèm giá trị; tệp không vào nhánh chính', async () => {
    const f = await fixture(BASE);
    const done = await f.run((cwd) => {
      writeIn(cwd, {
        'docs/RELEASE/infra/local/compose.yaml': 'services:\n  db:\n    password: abc123\n',
      });
      return { lines: [say('<<unit-done: ha-tang>>'), RESULT] };
    });
    expect(done.units).toHaveLength(1);
    expect(done.units[0]).toMatchObject({
      name: 'ha-tang',
      status: 'rejected',
      rejectReason: 'ERR-S7-09',
    });
    expect(JSON.stringify(done)).not.toContain('abc123');
    const shown = await gitText(f.t.repo.root, ['ls-files', 'docs/RELEASE']);
    expect(shown.ok && shown.value.trim()).toBe('');
  });

  it('chưa khai báo môi trường: không chạy (SYS-02)', async () => {
    const f = await fixture({ 'docs/TSD/tsd.vi.md': TSD });
    await expect(f.run(() => ({ lines: [RESULT] }))).rejects.toThrow('SYS-02');
  });

  it('định nghĩa: giai đoạn 7, chỉ ghi docs/RELEASE, không chạy lệnh', () => {
    expect(S7_COMPOSE_DEFINITION).toMatchObject({
      agentType: 'compose',
      stages: [7],
      compose: true,
      writeDirs: ['docs/RELEASE'],
      allowedTools: ['Read', 'Glob', 'Grep', 'Write', 'Edit'],
    });
    expect(S7_COMPOSE_DEFINITION.skill).toBe(readSkill('infra-release'));
  });
});
