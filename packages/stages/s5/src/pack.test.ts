import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import type { RunToolOptions, ToolConfig, ToolRun } from '@sdlc-studio/core/tools';

import { taskChecksCollector } from './pack.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const TOOLS = [
  'tools:',
  '  - checkType: unit_test',
  '    tool: npm test',
  '    command: [npm, test]',
  '    cwd: .',
  '    timeoutSeconds: 60',
  '    resultMode: exit_code',
  '',
].join('\n');

describe('thu thập task-checks của cổng 5 (TSK-151)', () => {
  it('cây tạm dùng chung node_modules của cây chính khi tệp khóa giống nhau: không chạy npm ci', async () => {
    const t = await createTempRepo();
    repos.push(t);
    const head = await t.write({
      'package.json': '{"name":"x"}\n',
      'package-lock.json': '{"lockfileVersion":3}\n',
      '.gitignore': 'node_modules/\n',
      '.sdlc/project/tools.yaml': TOOLS,
    });
    mkdirSync(join(t.repo.root, 'node_modules', 'pad'), { recursive: true });
    writeFileSync(join(t.repo.root, 'node_modules', 'pad', 'index.js'), '');
    const seen: { tool: string; hasDeps: boolean }[] = [];
    const run = (config: ToolConfig, o: RunToolOptions): Promise<ToolRun> => {
      seen.push({
        tool: config.tool ?? '',
        hasDeps: existsSync(join(o.root, 'node_modules', 'pad')),
      });
      return Promise.resolve({
        tool: config.tool ?? '',
        outcome: 'pass',
        findings: [],
        durationMs: 1,
        output: '',
      });
    };
    const collected = await taskChecksCollector({ run })({
      repo: t.repo,
      gate: 5,
      contentCommit: head,
    });
    expect(collected.ok).toBe(true);
    expect(seen).toEqual([{ tool: 'npm test', hasDeps: true }]);
    // Gỡ cây tạm không đụng node_modules của cây chính.
    expect(existsSync(join(t.repo.root, 'node_modules', 'pad', 'index.js'))).toBe(true);
    // Tệp khóa của cây chính khác commit nội dung: không dùng chung, cài bằng npm ci.
    writeFileSync(join(t.repo.root, 'package-lock.json'), '{"lockfileVersion":3,"x":1}\n');
    seen.length = 0;
    await taskChecksCollector({ run })({ repo: t.repo, gate: 5, contentCommit: head });
    expect(seen.map((x) => [x.tool, x.hasDeps])).toEqual([
      ['npm ci', false],
      ['npm test', false],
    ]);
  });
});
