import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  actor,
  agentFixture,
  RESULT,
  say,
  writeIn,
  type AgentFixture,
} from '../agent/__fixtures__/run-sample.js';
import { startRun } from '../agent/start.js';
import { parseDocument } from '../docstore/index.js';
import { bundledPacksDir } from './packs.js';
import {
  parseTranslateTarget,
  translateDefinition,
  translateTarget,
  withSourceHashes,
} from './translate.js';
import { documentTranslationStatus } from './translation.js';

const PACKS = bundledPacksDir();
if (PACKS === undefined) throw new Error('Không thấy packs/');
const PACK = join(PACKS, 'default');
const DEF = translateDefinition((name) => (name === 'default' ? PACK : undefined));

const SOURCE = (goal: string) => `---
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

Một người dùng, chạy trên máy cá nhân.
`;

const EN = (goal: string, hashes = '') => `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Sample project
language: en
version: "0.1"
translationOf: BRD-01
${hashes}---
# BRD-01. Sample project

## 1. Goals

${goal}

## 2. Scope

One user, running on a personal machine.
`;

const SRC = 'docs/BRD/brd-01.vi.md';
const DST = 'docs/BRD/brd-01.en.md';

let f: AgentFixture | undefined;
afterEach(() => {
  f?.dispose();
  f = undefined;
});
const fx = (): AgentFixture => {
  if (!f) throw new Error('fixture');
  return f;
};

function hashesOf(text: string, path: string): Record<string, string> {
  const p = parseDocument(path, new TextEncoder().encode(text));
  if (!p.ok) throw new Error(JSON.stringify(p.error));
  return Object.fromEntries(
    p.value.sections.filter((s) => s.level === 2).map((s) => [s.id, s.hash]),
  );
}

const status = async () => {
  const r = await documentTranslationStatus({ repo: fx().t.repo, commit: 'HEAD' }, 'BRD-01', 'en');
  return r.ok ? r.value.map((s) => `${s.sectionId}:${s.status}`) : r.error.code;
};

async function run(target: string, script: (cwd: string) => string[]) {
  const commands: { input: string; args: readonly string[] }[] = [];
  const deps = fx().deps(
    (cwd, _n, command) => {
      commands.push({ input: command.input, args: command.args });
      return { lines: [...script(cwd), RESULT()] };
    },
    { registry: [DEF] },
  );
  const started = await startRun(deps, fx().project, actor, {
    stage: 1,
    agentType: 'translate',
    target,
  });
  if (!started.ok) return { error: started.error.code, commands };
  return { final: await started.value.done, commands };
}

describe('tác tử dịch (TSK-065)', () => {
  it('đối tượng `<mã>@<ngôn ngữ>[#mục,...]`; ghi sourceHashes vào phần đầu YAML', () => {
    expect(translateTarget({ docId: 'SRS-00', language: 'en' })).toBe('SRS-00@en');
    expect(translateTarget({ docId: 'SRS-00', language: 'en', sections: ['1', '4'] })).toBe(
      'SRS-00@en#1,4',
    );
    expect(parseTranslateTarget('SRS-00@en#1, 4')).toEqual({
      docId: 'SRS-00',
      language: 'en',
      sections: ['1', '4'],
    });
    for (const bad of ['SRS-00', 'srs@en', 'SRS-00@fr', undefined]) {
      expect(parseTranslateTarget(bad)).toBeUndefined();
    }
    const out = withSourceHashes(EN('Goals.'), 'BRD-01', { 10: 'c', 2: 'b', 1: 'a' });
    expect(out.ok && out.value).toContain('sourceHashes:\n  "1": a\n  "2": b\n  "10": c\n---\n#');
    expect(out.ok && out.value).toContain('version: "0.1"');
    expect(withSourceHashes('không có phần đầu', 'BRD-01', {}).ok).toBe(false);
  });

  it('dịch mục chưa có: đầu vào luôn có glossary.yaml; mã băm mục gốc đi cùng commit của đơn vị', async () => {
    f = await agentFixture();
    await fx().t.write({ [SRC]: SOURCE('Rút ngắn thời gian lập tài liệu.') });
    expect(await status()).toEqual(['1:missing', '2:missing']);
    const r = await run('BRD-01@en', (cwd) => {
      writeIn(cwd, { [DST]: EN('Shorten documentation time.') });
      return [say('<<unit-done: 1>>'), say('<<unit-done: 2>>')];
    });
    expect(r.final?.outcome).toBe('completed');
    expect(r.final?.units).toEqual([
      expect.objectContaining({ name: '1', status: 'committed', files: [DST] }),
    ]);
    const input = r.commands[0]?.input ?? '';
    expect(input).toContain('Tác tử: translate.');
    expect(input).toContain(`- ${SRC}`);
    expect(input).toContain(`- ${join(PACK, 'glossary.yaml')}`);
    const args = r.commands[0]?.args ?? [];
    expect(args[args.indexOf('--add-dir') + 1]).toBe(PACK);
    const written = readFileSync(join(fx().t.repo.root, DST), 'utf8');
    const meta = parseDocument(DST, new TextEncoder().encode(written));
    expect(meta.ok && meta.value.meta?.sourceHashes).toEqual(
      hashesOf(SOURCE('Rút ngắn thời gian lập tài liệu.'), SRC),
    );
    expect(await status()).toEqual(['1:in_sync', '2:in_sync']);
  });

  it('sửa một mục gốc: chỉ mục đó stale; dịch lại chỉ ghi mã băm của mục đó', async () => {
    f = await agentFixture();
    const hashes = hashesOf(SOURCE('Rút ngắn thời gian.'), SRC);
    const yaml = `sourceHashes:\n${Object.entries(hashes)
      .map(([k, v]) => `  "${k}": ${v}`)
      .join('\n')}\n`;
    await fx().t.write({ [SRC]: SOURCE('Rút ngắn thời gian.'), [DST]: EN('Shorten time.', yaml) });
    expect(await status()).toEqual(['1:in_sync', '2:in_sync']);
    await fx().t.write({ [SRC]: SOURCE('Rút ngắn thời gian, giảm lỗi.') });
    expect(await status()).toEqual(['1:stale', '2:in_sync']);
    const r = await run('BRD-01@en', (cwd) => {
      writeIn(cwd, { [DST]: EN('Shorten time, reduce errors.', yaml) });
      return [say('<<unit-done: 1>>')];
    });
    expect(r.final?.units.map((u) => u.status)).toEqual(['committed']);
    expect(await status()).toEqual(['1:in_sync', '2:in_sync']);
  });

  it('mục stale mà tác tử xác nhận bản dịch vẫn đúng (không sửa tệp): hết stale khi phiên hoàn tất', async () => {
    f = await agentFixture();
    const hashes = hashesOf(SOURCE('Rút ngắn thời gian.'), SRC);
    const yaml = `sourceHashes:\n${Object.entries(hashes)
      .map(([k, v]) => `  "${k}": ${v}`)
      .join('\n')}\n`;
    await fx().t.write({ [SRC]: SOURCE('Rút ngắn thời gian.'), [DST]: EN('Shorten time.', yaml) });
    await fx().t.write({ [SRC]: SOURCE('Rút ngắn  thời gian.') });
    expect(await status()).toEqual(['1:stale', '2:in_sync']);
    const r = await run('BRD-01@en', () => []);
    expect(r.final?.outcome).toBe('completed');
    expect(r.final?.units.map((u) => [u.name, u.status])).toEqual([['BRD-01@en', 'committed']]);
    expect(await status()).toEqual(['1:in_sync', '2:in_sync']);
  });

  it('ghi vào bản gốc thì đơn vị bị loại (ERR-PRJ-05); đối tượng sai, ngôn ngữ gốc, tài liệu không có: từ chối', async () => {
    f = await agentFixture();
    await fx().t.write({ [SRC]: SOURCE('Rút ngắn thời gian.') });
    const r = await run('BRD-01@en', (cwd) => {
      writeIn(cwd, { [DST]: EN('Shorten time.') });
      writeFileSync(join(cwd, SRC), SOURCE('Sửa bản gốc.'));
      return [say('<<unit-done: 1>>')];
    });
    expect(r.final?.units).toEqual([
      expect.objectContaining({ name: '1', status: 'rejected', rejectReason: 'ERR-PRJ-05' }),
    ]);
    expect(await status()).toEqual(['1:missing', '2:missing']);
    expect((await run('BRD-01', () => [])).error).toBe('SYS-02');
    expect((await run('BRD-01@vi', () => [])).error).toBe('SYS-02');
    expect((await run('BRD-09@en', () => [])).error).toBe('SYS-03');
  });
});
