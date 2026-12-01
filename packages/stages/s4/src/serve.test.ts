/**
 * Máy chủ tạm của prototype trên Chromium thật: CSS nội tuyến dùng biến token (mục 5.5 của DDD-04) phải
 * được áp dụng dưới CSP của prototype, nên ảnh chụp và kết quả axe tính trên đúng kiểu của thiết kế;
 * mã nội tuyến vẫn bị chặn.
 */
import { runBrowserJob } from '@sdlc-studio/core/browser';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { PROTOTYPE_HEADERS, servePrototype } from './serve.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

// Ô màu nội tuyến: nền và chữ cùng xám, tương phản thấp; nếu kiểu nội tuyến bị chặn thì chữ đen trên
// nền trắng và axe không báo `color-contrast`. Mã nội tuyến (nếu chạy) sẽ xóa ô `#chan`.
const PAGE = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><title>SCR-47</title>
<link rel="stylesheet" href="../assets/tokens.css">
<style>#khoi { width: 30px; height: 30px; background: var(--color-gray-5); }</style>
</head><body><main data-scr="SCR-47" data-state="default">
<h1>Màu</h1>
<div id="o" style="width:24px;height:24px;background:var(--color-gray-5)"></div>
<div id="khoi"></div>
<p id="chu" style="background:var(--color-gray-5);color:#808080">Chữ trên ô màu</p>
<div id="chan" style="width:10px;height:10px"></div>
<script>document.getElementById('chan').remove();</script>
</main></body></html>
`;

describe('servePrototype: CSP cho phép kiểu nội tuyến, không cho mã nội tuyến', () => {
  it('ô màu có kiểu nội tuyến được vẽ đúng kích thước và màu (axe thấy tương phản thấp)', async () => {
    expect(PROTOTYPE_HEADERS['Content-Security-Policy']).toContain(
      "style-src 'self' 'unsafe-inline'",
    );
    const t = await createTempRepo();
    repos.push(t);
    const commit = await t.write({
      'docs/UIUX/prototype/assets/tokens.css': ':root {\n  --color-gray-5: #7a7a7a;\n}\n',
      'docs/UIUX/prototype/SCR-47/default.html': PAGE,
    });
    const served = await servePrototype(t.repo, commit);
    if (!served.ok) throw new Error(served.error.code);
    try {
      const url = `${served.value.baseUrl}SCR-47/default.html`;
      const options = { allowOrigins: [served.value.origin] };
      const viewport = { width: 800, height: 600 };
      const boxes = await runBrowserJob(
        {
          url,
          viewport,
          job: 'script',
          steps: [
            { action: 'open' },
            { action: 'wait', selector: '#o', capture: true },
            { action: 'wait', selector: '#khoi', capture: true },
            { action: 'wait', selector: '#chan', capture: true },
          ],
        },
        options,
      );
      if (!boxes.ok) throw new Error(boxes.error.code);
      expect(boxes.value.steps.map((s) => s.pass)).toEqual([true, true, true, true]);
      const size = (step: number) => {
        const b = boxes.value.images.find((i) => i.step === step)?.box;
        return b === undefined ? undefined : [Math.round(b.width), Math.round(b.height)];
      };
      expect(size(1)).toEqual([24, 24]);
      expect(size(2)).toEqual([30, 30]);
      // Mã nội tuyến bị chặn: ô `#chan` còn nguyên.
      expect(size(3)).toEqual([10, 10]);

      const a11y = await runBrowserJob({ url, viewport, job: 'a11y' }, options);
      if (!a11y.ok) throw new Error(a11y.error.code);
      expect(a11y.value.a11yViolations.map((v) => [v.rule, v.target])).toContainEqual([
        'color-contrast',
        '#chu',
      ]);
    } finally {
      await served.value.close();
    }
  }, 60_000);
});
