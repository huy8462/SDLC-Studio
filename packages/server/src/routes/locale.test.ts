/** Nhóm điểm cuối ngôn ngữ, gói miền, trạng thái dịch (TSK-066) theo hợp đồng openapi.yaml. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { RunManager, type AgentRun } from '@sdlc-studio/core/agent';
import { fakeSpawn } from '@sdlc-studio/core/claude';
import { parseDocument } from '@sdlc-studio/core/docstore';
import { updateInstallConfig } from '@sdlc-studio/core/install';
import { ok } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { AGENT_REGISTRY } from '../agents.js';
import {
  createTestServer,
  matchesContract,
  setupProject,
  type TestServer,
} from '../__fixtures__/server.js';

let server: TestServer;
const repos: TempRepo[] = [];
afterEach(async () => {
  await server.dispose();
  for (const r of repos.splice(0)) r.dispose();
});

const MODEL = 'claude-opus-5-5';
const P = '/api/v1/projects/SDLC-STUDIO';
const SRC = 'docs/BRD/brd-01.vi.md';
const DST = 'docs/BRD/brd-01.en.md';

const BRD = (goal: string) => `---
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

${goal}

## 2. Phạm vi

Một người dùng.
`;

const EN = (hashes: Record<string, string>) => `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Sample project
language: en
version: "0.1"
translationOf: BRD-01
${Object.keys(hashes).length ? 'sourceHashes:\n' : ''}${Object.entries(hashes)
  .map(([k, v]) => `  "${k}": ${v}\n`)
  .join('')}---
# BRD-01. Sample project

## 1. Goals

Shorten documentation time.

## 2. Scope

### 2.1. Users

One user.
`;

const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  usage: { input_tokens: 10, output_tokens: 5 },
});
const say = (text: string) =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text }] },
  });

function hashes(text: string): Record<string, string> {
  const p = parseDocument(SRC, new TextEncoder().encode(text));
  if (!p.ok) throw new Error('parse');
  return Object.fromEntries(
    p.value.sections.filter((s) => s.level === 2).map((s) => [s.id, s.hash]),
  );
}

async function call(op: string, method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) {
  const r = await server.call({ method, url, ...(payload ? { payload } : {}) });
  const body: unknown = r.body === '' ? undefined : r.json();
  expect(matchesContract(op, r.statusCode, body).errors, `${op}: ${r.body}`).toBe('');
  return { status: r.statusCode, body: body as Record<string, unknown> & unknown[] };
}

describe('điểm cuối ngôn ngữ, gói miền, trạng thái dịch (TSK-066)', () => {
  it('setUiLanguage đổi ngôn ngữ giao diện ngay: phiên và thông báo lỗi theo ngôn ngữ mới', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, {}));
    expect(
      (await call('setUiLanguage', 'PUT', '/api/v1/settings/ui-language', { uiLanguage: 'en' }))
        .status,
    ).toBe(204);
    const session = await call('getSession', 'GET', '/api/v1/session');
    expect(session.body['uiLanguage']).toBe('en');
    const missing = await server.call({ method: 'GET', url: `${P}/documents/BRD-09` });
    expect((missing.json() as { message: string }).message).toBe(
      'The requested item was not found',
    );
    const bad = await server.call({
      method: 'PUT',
      url: '/api/v1/settings/ui-language',
      payload: { uiLanguage: 'fr' },
    });
    expect(bad.statusCode).toBe(400);
  });

  it('listDomainPacks, getGlossary của gói đi kèm; gói không có là SYS-03', async () => {
    server = await createTestServer();
    repos.push(await setupProject(server, {}));
    const packs = await call('listDomainPacks', 'GET', '/api/v1/domain-packs');
    expect(packs.body.map((p) => (p as { name: string }).name)).toContain('default');
    const g = await call('getGlossary', 'GET', '/api/v1/domain-packs/default/glossary');
    expect(g.body).toContainEqual({ vi: 'điểm mở', en: 'open item', avoid: ['vấn đề tồn đọng'] });
    const none = await server.call({
      method: 'GET',
      url: '/api/v1/domain-packs/khong-co/glossary',
    });
    expect(none.statusCode).toBe(404);
  });

  it('getTranslationStatus từng mục; getDocument bản dịch gắn dấu chưa cập nhật cho mục lệch', async () => {
    server = await createTestServer();
    const h = hashes(BRD('Rút ngắn thời gian.'));
    const t = await setupProject(server, { [SRC]: BRD('Rút ngắn thời gian.'), [DST]: EN(h) });
    repos.push(t);
    const st = (
      await call('getTranslationStatus', 'GET', `${P}/documents/BRD-01/translation?language=en`)
    ).body;
    expect(st['sections']).toEqual([
      expect.objectContaining({ sectionId: '1', status: 'in_sync' }),
      expect.objectContaining({ sectionId: '2', status: 'in_sync' }),
    ]);
    await t.write({
      [SRC]: BRD('Rút ngắn thời gian, giảm lỗi.').replace('Một người dùng.', 'Hai người.'),
    });
    const after = await call(
      'getTranslationStatus',
      'GET',
      `${P}/documents/BRD-01/translation?language=en`,
    );
    expect((after.body['sections'] as { status: string }[]).map((s) => s.status)).toEqual([
      'stale',
      'stale',
    ]);
    await t.write({ [SRC]: BRD('Rút ngắn thời gian, giảm lỗi.') });
    const view = await call('getDocument', 'GET', `${P}/documents/BRD-01?language=en`);
    const sections = view.body['sections'] as { id: string; translationStale?: boolean }[];
    expect(sections.map((s) => [s.id, s.translationStale ?? false])).toEqual([
      ['brd-01.-sample-project', false],
      ['1', true],
      ['2', false],
      ['2.1', false],
    ]);
    const self = await call(
      'getTranslationStatus',
      'GET',
      `${P}/documents/BRD-01/translation?language=vi`,
    );
    expect(self.body['sections']).toEqual([]);
    const none = await server.call({
      method: 'GET',
      url: `${P}/documents/BRD-09/translation?language=en`,
    });
    expect(none.statusCode).toBe(404);
  });

  it('translateDocument chạy tác tử dịch với bảng thuật ngữ; xong thì mọi mục in_sync', async () => {
    const manager = new RunManager({ clock: { now: () => new Date('2026-11-30T09:00:00Z') } });
    const inputs: string[] = [];
    server = await createTestServer({
      agents: { registry: AGENT_REGISTRY, manager },
      claude: {
        env: {},
        sleep: () => Promise.resolve(),
        spawn: fakeSpawn((command) => {
          inputs.push(command.input);
          const f = join(command.cwd, DST);
          mkdirSync(dirname(f), { recursive: true });
          writeFileSync(f, EN({}));
          return { lines: [say('<<unit-done: 1>>'), say('<<unit-done: 2>>'), RESULT] };
        }),
      },
    });
    const t = await setupProject(server, { [SRC]: BRD('Rút ngắn thời gian.') });
    repos.push(t);
    await updateInstallConfig(server.paths, (c) =>
      ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
    );
    const started = await call('translateDocument', 'POST', `${P}/documents/BRD-01/translation`, {
      language: 'en',
    });
    expect(started.status).toBe(201);
    expect(started.body).toMatchObject({ agentType: 'translate', target: 'BRD-01@en', stage: 1 });
    const final = (await manager.done(String(started.body['runId']))) as AgentRun;
    expect(final.outcome).toBe('completed');
    expect(final.units.map((u) => u.status)).toEqual(['committed']);
    expect(inputs[0]).toMatch(/glossary\.yaml/);
    expect(readFileSync(join(t.repo.root, DST), 'utf8')).toContain('sourceHashes:');
    const st = await call(
      'getTranslationStatus',
      'GET',
      `${P}/documents/BRD-01/translation?language=en`,
    );
    expect((st.body['sections'] as { status: string }[]).map((s) => s.status)).toEqual([
      'in_sync',
      'in_sync',
    ]);
    const noConn = await server.call({
      method: 'POST',
      url: `${P}/documents/BRD-01/translation`,
      payload: { language: 'vi' },
    });
    expect(noConn.statusCode).toBe(400);
  });
});
