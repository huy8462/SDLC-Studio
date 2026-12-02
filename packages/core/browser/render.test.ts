import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findUp } from '../kernel/index.js';
import { closeBrowser, isMissingBrowser, mermaidBlocks, renderDiagrams } from './render.js';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];

/** Sơ đồ đầu tiên của DDD-00 trong repo SDLC-Studio. */
function dddDiagram() {
  const root = findUp(import.meta.url, 'docs/DDD');
  if (root === undefined) throw new Error('Không thấy docs/DDD');
  const text = readFileSync(join(root, 'DDD-00-loi-va-nen-tang-web.vi.md'), 'utf8');
  return mermaidBlocks(text, 'DDD-00');
}

describe('CMP-19 vẽ sơ đồ (TSK-058)', () => {
  it('tách khối mermaid theo thứ tự', () => {
    const md =
      'a\n```mermaid\nflowchart LR\n  A-->B\n```\nb\n```mermaid\nsequenceDiagram\n  A->>B: x\n```\n';
    expect(mermaidBlocks(md, 'X').map((d) => [d.id, d.source.split('\n')[0]])).toEqual([
      ['X#1', 'flowchart LR'],
      ['X#2', 'sequenceDiagram'],
    ]);
  });

  it('sơ đồ của DDD-00 vẽ thành SVG và PNG', async () => {
    const diagrams = dddDiagram().slice(0, 2);
    expect(diagrams.length).toBe(2);
    const r = await renderDiagrams(diagrams, { png: true });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.map((d) => d.id)).toEqual(['DDD-00#1', 'DDD-00#2']);
    for (const d of r.value) {
      expect(d.svg.startsWith('<svg')).toBe(true);
      expect([...(d.png ?? []).slice(0, 4)]).toEqual(PNG_MAGIC);
    }
  });

  it('lỗi cú pháp: ERR-PUB-02 kèm sơ đồ và dòng', async () => {
    const r = await renderDiagrams([
      { id: 'A#1', source: 'flowchart LR\n  A-->B' },
      { id: 'A#2', source: 'flowchart LR\n  A-->B\n  B--> -->' },
    ]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.code).toBe('ERR-PUB-02');
    expect(r.error.params).toMatchObject({ diagram: 'A#2', line: 3 });
  });

  it('máy chưa có Chromium: ERR-PUB-02 gợi ý sdlc setup browsers', async () => {
    const r = await renderDiagrams([{ id: 'A#1', source: 'flowchart LR\n A-->B' }], {
      launch: () =>
        Promise.reject(new Error("browserType.launch: Executable doesn't exist at /x/chrome")),
    });
    expect(r).toMatchObject({
      ok: false,
      error: { code: 'ERR-PUB-02', params: { reason: 'no_browser', hint: 'sdlc setup browsers' } },
    });
    expect(isMissingBrowser(new Error('boom'))).toBe(false);
    expect(await renderDiagrams([])).toEqual({ ok: true, value: [] });
  });
});

describe('closeBrowser (TSK-149)', () => {
  it('đóng xong thì trả closed; lỗi khi đóng cũng coi là xong', async () => {
    expect(await closeBrowser({ close: () => Promise.resolve() })).toBe('closed');
    expect(await closeBrowser({ close: () => Promise.reject(new Error('x')) })).toBe('closed');
  });

  it('trình duyệt không đóng được thì thôi chờ sau thời hạn, không treo', async () => {
    const started = Date.now();
    expect(await closeBrowser({ close: () => new Promise<void>(() => undefined) }, 50)).toBe(
      'timeout',
    );
    expect(Date.now() - started).toBeLessThan(2_000);
  });
});
