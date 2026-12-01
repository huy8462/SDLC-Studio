import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { fixtureFiles, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { createTestServer, setupProject, type TestServer } from './__fixtures__/server.js';
import { warmProjects } from './warm.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

describe('làm nóng bộ đệm phân tích (TSK-114)', () => {
  it('sau khi làm nóng, bộ đệm của dự án có kết quả phân tích của mọi tệp nguồn', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, fixtureFiles('clean')));
    const dir = join(server.paths.cacheDir, 'SDLC-STUDIO');
    const before = existsSync(dir) ? readdirSync(dir).length : 0;
    await warmProjects({ paths: server.paths });
    expect(readdirSync(dir).length).toBeGreaterThan(before);
    expect(readdirSync(dir).length).toBeGreaterThanOrEqual(2);
  });
});
