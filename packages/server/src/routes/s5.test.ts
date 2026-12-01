/** Điểm cuối giai đoạn 5: cấu hình công cụ kiểm tra (TSK-120; SCR-56). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { gitText } from '@sdlc-studio/core/git';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { TOOLS_FILE } from '@sdlc-studio/core/tools';
import { defaultNodeTools } from '@sdlc-studio/stage-s5';
import { afterEach, describe, expect, it } from 'vitest';

import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';
import { ROUTES } from './index.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

const P = '/api/v1/projects/SDLC-STUDIO/s5';
type Method = 'GET' | 'POST' | 'PUT';

async function call(op: string, method: Method, url: string, payload?: object, status = 200) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(r.statusCode, `${op}: ${r.body}`).toBe(status);
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return body as Record<string, unknown>;
}

async function fails(method: Method, url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body = r.json() as { code: string; details?: Record<string, unknown> };
  return { status: r.statusCode, code: body.code, details: body.details };
}

async function start(files: Record<string, string> = { 'README.md': '# Mẫu\n' }) {
  server = await createTestServer({}, ROUTES);
  const t = await setupProject(server, files);
  repos.push(t);
  return t;
}

const NODE = process.execPath;

describe('cấu hình công cụ kiểm tra (TSK-120)', () => {
  it('chưa có tệp: cấu hình mặc định; lưu 8 loại trong một commit; đọc lại', async () => {
    expect(Object.keys(ROUTES)).toEqual(
      expect.arrayContaining(['getToolConfig', 'saveToolConfig', 'testToolConfig']),
    );
    const t = await start();
    const first = await call('getToolConfig', 'GET', `${P}/tools`);
    expect(first).toEqual({
      tools: defaultNodeTools(),
      isDefault: true,
      missingBlocking: ['api_contract', 'migration'],
    });
    const before = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    const tools = [
      ...defaultNodeTools(),
      {
        checkType: 'api_contract',
        command: ['vitest', 'run', 'packages/server/src/contract.test.ts'],
        cwd: '.',
        timeoutSeconds: 600,
        resultMode: 'exit_code',
      },
      {
        checkType: 'migration',
        command: ['vitest', 'run', 'packages/core/docstore/migrate.test.ts'],
        cwd: '.',
        timeoutSeconds: 600,
        resultMode: 'exit_code',
      },
    ];
    const saved = await call('saveToolConfig', 'PUT', `${P}/tools`, { tools });
    expect(saved['missingBlocking']).toEqual([]);
    const after = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
    expect(after.ok && before.ok && Number(after.value) - Number(before.value)).toBe(1);
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: s5.tools');
    expect(readFileSync(join(t.repo.root, TOOLS_FILE), 'utf8')).toContain('checkType: migration');
    const again = await call('getToolConfig', 'GET', `${P}/tools`);
    expect(again).toEqual({ tools, isDefault: false, missingBlocking: [] });
  });

  it('thiếu loại Chặn vẫn lưu, kèm cảnh báo; cwd thoát repo, lệnh rỗng, bí mật: SYS-02', async () => {
    await start();
    const lint = {
      checkType: 'lint',
      command: ['eslint', '.'],
      cwd: '.',
      timeoutSeconds: 60,
      resultMode: 'exit_code',
    };
    const saved = await call('saveToolConfig', 'PUT', `${P}/tools`, { tools: [lint] });
    expect(saved['missingBlocking']).toEqual([
      'build',
      'unit_test',
      'api_contract',
      'migration',
      'sast',
      'secrets',
      'dependencies',
    ]);
    for (const [bad, field] of [
      [{ ...lint, cwd: '../ngoai' }, 'tools/0/cwd'],
      [{ ...lint, command: [] }, 'tools/0/command'],
      [{ ...lint, command: ['  '] }, 'tools/0/command'],
      [{ ...lint, command: ['eslint', '--token=abcdef'] }, 'tools/0/command'],
      [
        { ...lint, checkType: 'sast', resultMode: 'sarif', reportPath: 'r.sarif' },
        'tools/0/highLevel',
      ],
    ] as const) {
      const r = await fails('PUT', `${P}/tools`, { tools: [bad] });
      expect(r, JSON.stringify(bad)).toMatchObject({ status: 400, code: 'SYS-02' });
      expect(r.details?.['field']).toBe(field);
    }
    const dup = await fails('PUT', `${P}/tools`, { tools: [lint, lint] });
    expect(dup.details?.['field']).toBe('tools/1/checkType');
  });

  it('chạy thử một cấu hình: đạt, không đạt, không chạy được', async () => {
    await start({
      'README.md': '# Mẫu\n',
      'ok.mjs': 'process.exit(0)\n',
      'no.mjs': 'process.exit(3)\n',
    });
    const base = { checkType: 'build', cwd: '.', timeoutSeconds: 60, resultMode: 'exit_code' };
    const pass = await call('testToolConfig', 'POST', `${P}/tools/test`, {
      tool: { ...base, command: [NODE, 'ok.mjs'] },
    });
    expect(pass).toMatchObject({ outcome: 'pass', exitCode: 0, findings: [] });
    const fail = await call('testToolConfig', 'POST', `${P}/tools/test`, {
      tool: { ...base, command: [NODE, 'no.mjs'] },
    });
    expect(fail).toMatchObject({ outcome: 'fail', exitCode: 3 });
    const missing = await call('testToolConfig', 'POST', `${P}/tools/test`, {
      tool: { ...base, command: ['khong-co-lenh-nay-xyz'] },
    });
    expect(missing).toMatchObject({ outcome: 'not_run' });
    const escape = await fails('POST', `${P}/tools/test`, {
      tool: { ...base, command: [NODE, 'ok.mjs'], cwd: '..' },
    });
    expect(escape).toMatchObject({ status: 400, code: 'SYS-02' });
  });
});
