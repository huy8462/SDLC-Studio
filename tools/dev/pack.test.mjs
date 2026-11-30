// Bộ đóng gói (TSK-033): thư mục gói có đủ gói của workspace, tệp dữ liệu, điểm vào lệnh `sdlc`.
// Cần bản build (CI chạy `npm run build` trước `npm test`); chưa build thì bỏ qua.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, describe, expect, it } from 'vitest';

import { npmCommand, PACKAGE_NAME, stage } from './pack.mjs';

const BUILT = existsSync(
  fileURLToPath(new URL('../../packages/web/dist/index.html', import.meta.url)),
);
const out = mkdtempSync(join(tmpdir(), 'sdlc-pack-'));
afterAll(() => rmSync(out, { recursive: true, force: true }));

describe.skipIf(!BUILT)('pack.mjs', () => {
  it('dựng thư mục gói đủ thành phần', () => {
    const dir = stage(out);
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    expect(manifest.name).toBe(PACKAGE_NAME);
    expect(manifest.bin).toEqual({ sdlc: 'bin/sdlc.js' });
    expect(manifest.bundleDependencies).toContain('@sdlc-studio/cli');
    expect(Object.keys(manifest.dependencies)).toContain('fastify');
    // Thư viện của giao diện web đã nằm trong bản build, không cài lại.
    expect(Object.keys(manifest.dependencies)).not.toContain('react');
    for (const f of [
      'bin/sdlc.js',
      'docs/DDD/api/openapi.yaml',
      'evals/suite.yaml',
      'packs/default/pack.yaml',
      'node_modules/@sdlc-studio/web/dist/index.html',
      'node_modules/@sdlc-studio/stage-s2/skills/compose/SKILL.md',
      'node_modules/@sdlc-studio/core/dist/kernel/index.js',
    ]) {
      expect(existsSync(join(dir, f)), f).toBe(true);
    }
    expect(existsSync(join(dir, 'evals/results'))).toBe(false);
    expect(existsSync(join(dir, 'node_modules/@sdlc-studio/stage-s2/skills/skills.test.ts'))).toBe(
      false,
    );
  });
});

describe('npmCommand', () => {
  it('Windows: chạy npm.cmd qua shell, bọc nháy đối số có dấu cách', () => {
    expect(
      npmCommand(['pack', '--pack-destination', 'C:\\SDLC Studio\\dist-pack'], 'win32'),
    ).toEqual({
      file: 'npm.cmd',
      args: ['pack', '--pack-destination', '"C:\\SDLC Studio\\dist-pack"'],
      shell: true,
    });
  });

  it('Linux, macOS: không qua shell, giữ nguyên đối số', () => {
    expect(npmCommand(['pack', '/tmp/a b'], 'linux')).toEqual({
      file: 'npm',
      args: ['pack', '/tmp/a b'],
      shell: false,
    });
  });
});
