import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { CliIo } from '../output.js';
import { diagramsOf, runDiagram, runSetupBrowsers } from './setup.js';

function io() {
  const out: string[] = [];
  const err: string[] = [];
  const sink: CliIo = { out: (t) => void out.push(t), err: (t) => void err.push(t) };
  return { sink, out, err };
}

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
function tmp() {
  const d = mkdtempSync(join(tmpdir(), 'sdlc so do '));
  dirs.push(d);
  return d;
}

describe('sdlc setup browsers, sdlc diagram (TSK-058)', () => {
  it('setup browsers chạy trình cài của playwright-core', async () => {
    const calls: string[][] = [];
    const a = io();
    const code = await runSetupBrowsers(a.sink, {
      run: (file, args) => {
        calls.push([file, ...args]);
        return Promise.resolve(0);
      },
    });
    expect(code).toBe(0);
    expect(calls[0]?.slice(-2)).toEqual(['install', 'chromium']);
    expect(calls[0]?.[1]).toMatch(/playwright-core[\\/]cli\.js$/);
    const b = io();
    expect(await runSetupBrowsers(b.sink, { run: () => Promise.resolve(1) })).toBe(2);
    expect(b.err.join('')).toContain('ERR-PUB-02');
  });

  it('diagram vẽ tệp .mmd thành SVG và PNG', async () => {
    const d = tmp();
    const file = join(d, 'luong.mmd');
    writeFileSync(file, 'flowchart LR\n  A[Soạn] --> B[Nộp]\n');
    const a = io();
    expect(await runDiagram(file, { out: join(d, 'anh') }, a.sink)).toBe(0);
    expect(readFileSync(join(d, 'anh', 'luong-1.svg'), 'utf8').startsWith('<svg')).toBe(true);
    expect(existsSync(join(d, 'anh', 'luong-1.png'))).toBe(true);
  }, 60_000);

  it('lỗi cú pháp nêu sơ đồ và dòng; thiếu Chromium thì hướng dẫn cài', async () => {
    const d = tmp();
    const file = join(d, 'tai-lieu.md');
    writeFileSync(file, '# A\n\n```mermaid\nflowchart LR\n  A-->B\n  B--> -->\n```\n');
    expect(diagramsOf(file, readFileSync(file, 'utf8')).map((x) => x.id)).toEqual(['tai-lieu#1']);
    const a = io();
    expect(await runDiagram(file, { out: d }, a.sink)).toBe(2);
    expect(a.err.join('')).toMatch(/^ERR-PUB-02: Sơ đồ tai-lieu#1, dòng 3: /);
    const b = io();
    const code = await runDiagram(file, { out: d }, b.sink, {
      render: { launch: () => Promise.reject(new Error("Executable doesn't exist")) },
    });
    expect(code).toBe(2);
    expect(b.err.join('')).toContain('sdlc setup browsers');
    const c = io();
    expect(await runDiagram(join(d, 'khong-co.mmd'), {}, c.sink)).toBe(2);
  }, 60_000);
});
