/** Cấu hình công cụ kiểm tra (TSK-120): kiểm đầu vào, mặc định ADR-016, quyền. Luồng đầy đủ ở routes/s5.test.ts. */
import { readFileSync } from 'node:fs';

import type { Actor, OpenedProject } from '@sdlc-studio/core/project';
import { parseToolsFile } from '@sdlc-studio/core/tools';
import { describe, expect, it } from 'vitest';

import { getToolConfig, putToolConfig, testToolConfig } from './routes.js';
import { formatTools } from './store.js';
import {
  checkToolConfig,
  checkToolConfigs,
  COMMAND_MAX,
  defaultNodeTools,
  missingBlocking,
} from './tools-config.js';

const lint = {
  checkType: 'lint',
  command: ['eslint', '.'],
  cwd: '.',
  timeoutSeconds: 60,
  resultMode: 'exit_code',
};

const field = (r: { ok: boolean; error?: { params: Record<string, unknown> } }) =>
  r.ok ? 'ok' : r.error?.params['field'];

describe('cấu hình công cụ kiểm tra (TSK-120)', () => {
  it('mặc định ADR-016 hợp lệ, ghi rồi đọc lại như cũ; thiếu hợp đồng API và migration', () => {
    const tools = defaultNodeTools();
    expect(checkToolConfigs(tools)).toEqual({ ok: true, value: tools });
    const parsed = parseToolsFile(formatTools(tools));
    expect(parsed.ok && parsed.value.tools).toEqual(tools);
    expect(missingBlocking(tools)).toEqual(['api_contract', 'migration']);
    expect(tools.map((t) => t.command[0])).toEqual([
      'tsc',
      'vitest',
      'eslint',
      'semgrep',
      'gitleaks',
      'osv-scanner',
    ]);
    // Quét bí mật: mọi phát hiện đều chặn.
    expect(tools.find((t) => t.checkType === 'secrets')?.highLevel).toBe('note');
  });

  it('cấu hình của chính SDLC Studio đủ 8 loại Chặn', () => {
    const text = readFileSync(
      new URL('../../../../tools/dev/tools.sdlc-studio.yaml', import.meta.url),
      'utf8',
    );
    const parsed = parseToolsFile(text);
    expect(parsed.ok && missingBlocking(parsed.value.tools)).toEqual([]);
    expect(parsed.ok && checkToolConfigs(parsed.value.tools).ok).toBe(true);
  });

  it('chuẩn hóa: bỏ khoảng trắng, bỏ trường rỗng', () => {
    const r = checkToolConfigs([
      { ...lint, command: [' eslint ', '.'], cwd: ' . ', tool: '', reportPath: ' ' },
    ]);
    expect(r).toEqual({ ok: true, value: [lint] });
  });

  it('từ chối: lược đồ sai, lệnh rỗng hoặc quá dài, cwd thoát repo, bí mật, thiếu mức cao, trùng loại', () => {
    expect(field(checkToolConfigs('x'))).toBe('tools');
    expect(field(checkToolConfigs([{ ...lint, checkType: 'khac' }]))).toBe('tools/0/checkType');
    expect(field(checkToolConfigs([{ ...lint, timeoutSeconds: 0 }]))).toBe(
      'tools/0/timeoutSeconds',
    );
    expect(field(checkToolConfigs([{ ...lint, command: [] }]))).toBe('tools/0/command');
    expect(field(checkToolConfigs([{ ...lint, command: ['eslint', ''] }]))).toBe('tools/0/command');
    expect(field(checkToolConfigs([{ ...lint, command: ['x'.repeat(COMMAND_MAX + 1)] }]))).toBe(
      'tools/0/command',
    );
    expect(field(checkToolConfigs([{ ...lint, cwd: '/etc' }]))).toBe('tools/0/cwd');
    expect(field(checkToolConfigs([{ ...lint, cwd: 'a/../../b' }]))).toBe('tools/0/cwd');
    for (const secret of ['--token=abc', 'API_KEY=xyz', 'sk-ant-api03-abcdefghij'])
      expect(field(checkToolConfigs([{ ...lint, command: ['eslint', secret] }]))).toBe(
        'tools/0/command',
      );
    expect(field(checkToolConfigs([{ ...lint, command: ['claude', '-p'] }]))).toBe(
      'tools/0/command',
    );
    expect(
      field(checkToolConfigs([{ ...lint, resultMode: 'sarif', reportPath: '../r.sarif' }])),
    ).toBe('tools/0/reportPath');
    expect(field(checkToolConfigs([{ ...lint, resultMode: 'junit' }]))).toBe('tools/0/reportPath');
    expect(
      field(
        checkToolConfigs([
          { ...lint, checkType: 'dependencies', resultMode: 'sarif', command: ['osv', '{report}'] },
        ]),
      ),
    ).toBe('tools/0/highLevel');
    expect(field(checkToolConfigs([lint, { ...lint, command: ['biome'] }]))).toBe(
      'tools/1/checkType',
    );
    expect(field(checkToolConfig({ ...lint, cwd: '..' }))).toBe('tools/0/cwd');
    expect(checkToolConfig(lint)).toEqual({ ok: true, value: lint });
  });

  it('quyền: đọc cần project.read; lưu, chạy thử cần người soạn', async () => {
    const opened = {} as OpenedProject;
    const actor = (roles: Actor['roles']): Actor => ({
      userId: 'u',
      displayName: 'U',
      email: 'u@example.invalid',
      roles,
      signRoles: [],
    });
    const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);
    const viewer = actor(['viewer']);
    expect(code(await getToolConfig(opened, actor([])))).toBe('ERR-PRJ-05');
    expect(code(await putToolConfig({} as never, opened, viewer, [lint]))).toBe('ERR-PRJ-05');
    expect(code(await testToolConfig(opened, viewer, lint))).toBe('ERR-PRJ-05');
    // Người soạn: kiểm đầu vào trước khi đọc repo.
    const author = actor(['author']);
    expect(code(await putToolConfig({} as never, opened, author, [{ ...lint, cwd: '..' }]))).toBe(
      'SYS-02',
    );
    expect(code(await testToolConfig(opened, author, { ...lint, command: [] }))).toBe('SYS-02');
  });
});
