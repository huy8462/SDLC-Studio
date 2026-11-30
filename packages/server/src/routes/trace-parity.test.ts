/**
 * Tiêu chí chấp nhận 2 của SRS-00 (TSK-022 bước 3): phản hồi của `checkTrace` giống từng byte với
 * đầu ra `sdlc check --format json` trên cùng commit, ở dự án mẫu cài 3 lỗi và dự án mẫu sạch.
 *
 * Gói `server` không được nhập gói `cli` (luật phụ thuộc ở eslint.config.js), nên test nạp lệnh
 * `check` bằng nhập động theo đường dẫn tệp, chỉ trong kiểm thử.
 */
import { fixtureFiles, type FixtureName, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { createTestServer, setupProject, type TestServer } from '../__fixtures__/server.js';

interface CheckModule {
  runCheck(
    repo: string,
    options: { format?: string; commit?: string },
    io: { out(t: string): void; err(t: string): void },
  ): Promise<number>;
}

const CLI_CHECK = new URL('../../../cli/src/commands/check.ts', import.meta.url).href;

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

async function cliJson(repo: string, commit?: string): Promise<{ code: number; out: string }> {
  const { runCheck } = (await import(CLI_CHECK)) as CheckModule;
  let out = '';
  const code = await runCheck(
    repo,
    { format: 'json', ...(commit ? { commit } : {}) },
    {
      out: (t) => (out += t),
      err: () => undefined,
    },
  );
  return { code, out };
}

describe('checkTrace giống từng byte với sdlc check --format json (tiêu chí chấp nhận 2)', () => {
  for (const name of ['broken', 'clean'] as FixtureName[]) {
    it(`dự án mẫu ${name}`, async () => {
      server = await createTestServer();
      const t = await setupProject(server, fixtureFiles(name));
      repos.push(t);
      const r = await server.call({
        method: 'POST',
        url: '/api/v1/projects/SDLC-STUDIO/trace/check',
        payload: {},
      });
      expect(r.statusCode).toBe(200);
      expect(r.headers['content-type']).toContain('application/json');
      const cli = await cliJson(t.repo.root);
      expect(cli.code).toBe(name === 'broken' ? 1 : 0);
      expect(Buffer.from(r.rawPayload).equals(Buffer.from(cli.out, 'utf8'))).toBe(true);
      const report = JSON.parse(r.body) as { commit: string; violations: { kind: string }[] };
      if (name === 'broken') {
        expect(report.violations.map((v) => v.kind).sort()).toEqual([
          'dangling',
          'duplicate',
          'orphan',
        ]);
      }

      // Cùng commit chỉ định rõ.
      const byCommit = await server.call({
        method: 'POST',
        url: '/api/v1/projects/SDLC-STUDIO/trace/check',
        payload: { commit: report.commit },
      });
      expect(byCommit.body).toBe((await cliJson(t.repo.root, report.commit)).out);
    });
  }
});
