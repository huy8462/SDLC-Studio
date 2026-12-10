/** Chụp ảnh hướng dẫn từ bản build (TSK-172; mục 5.4 của DDD-08; BR-S8-23, BR-S8-26). */
import type { BrowserJob, BrowserRunOutput, RunBrowserOptions } from '@sdlc-studio/core/browser';
import { MemorySecretStore } from '@sdlc-studio/core/install';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  SRS_DOC,
  SRS_PATH,
  UG_DOC,
  UG_PATH,
  author,
  release,
  s8Fixture,
} from './__fixtures__/repo.js';
import {
  captureGuideScreens,
  fetchRunningVersion,
  listGuideScreenshots,
  sampleAccountKey,
  secretAccounts,
} from './capture.js';
import { blankPng, BORDER_PX, drawHighlight, HIGHLIGHT_RGB, pixelAt } from './highlight.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

/** Kịch bản 4 bước chụp cho bước 1 đến 4 của mục UG-01. */
const SCRIPT = `steps:
  - action: click
    selector: "#login"
    capture: true
    step: 1
  - action: click
    selector: "#home"
    capture: true
    step: 2
  - action: click
    selector: "#menu"
    capture: true
    step: 3
  - action: click
    selector: "#footer"
    capture: true
    step: 4
`;

const FILES = {
  [SRS_PATH]: SRS_DOC,
  [UG_PATH]: UG_DOC,
  'docs/UG/_data/capture/UG-01.yaml': SCRIPT,
  '.sdlc/stages/S7/releases/REL-0.1.0.yaml': release('REL-0.1.0', 'b1', ['FR-01']),
};

const box = { x: 20, y: 30, width: 40, height: 10 };

/** Trình duyệt giả: mỗi bước có `capture` cho một ảnh; `failAt` là chỉ số bước không đạt. */
function fakeBrowser(failAt?: number) {
  const calls: { job: BrowserJob; options: RunBrowserOptions }[] = [];
  const run = async (
    job: BrowserJob,
    options: RunBrowserOptions,
  ): Promise<Result<BrowserRunOutput>> => {
    calls.push({ job, options });
    const steps = (job.steps ?? []).map((s, index) => ({
      index,
      action: s.action,
      pass: index !== failAt,
      url: job.url,
      ...(index === failAt ? { error: 'Không thấy phần tử' } : {}),
    }));
    const upTo = failAt ?? steps.length;
    return ok({
      images: steps.slice(0, upTo).map((s) => ({
        path: `${s.index}.png`,
        hash: 'h',
        step: s.index,
        box,
        data: blankPng(120, 80),
      })),
      a11yViolations: [],
      steps,
      blocked: [],
    });
  };
  return { calls, run };
}

describe('captureGuideScreens (FR-S8-08, FR-S8-09, FR-S8-13)', () => {
  it('production hoặc môi trường không dùng dữ liệu mẫu bị từ chối trước khi mở trình duyệt (ERR-S8-03)', async () => {
    const { ctx, opened } = await s8Fixture(repos, FILES);
    const b = fakeBrowser();
    let asked = 0;
    const deps = { runBrowser: b.run, fetchVersion: async () => (asked++, ok('b1')) };
    for (const environment of ['Production', 'UAT']) {
      const r = await captureGuideScreens(
        ctx,
        opened,
        author,
        { rel: 'REL-0.1.0', environment },
        deps,
      );
      expect(!r.ok && r.error.code).toBe('ERR-S8-03');
    }
    expect(b.calls).toHaveLength(0);
    expect(asked).toBe(0);
  });

  it('bản build đang chạy khác bản build của REL: ERR-S8-04 kèm hai mã', async () => {
    const { ctx, opened } = await s8Fixture(repos, FILES);
    const b = fakeBrowser();
    const r = await captureGuideScreens(
      ctx,
      opened,
      author,
      { rel: 'REL-0.1.0', environment: 'SIT' },
      { runBrowser: b.run, fetchVersion: async () => ok('b9') },
    );
    expect(!r.ok && r.error).toMatchObject({
      code: 'ERR-S8-04',
      params: { running: 'b9', expected: 'b1' },
    });
    expect(b.calls).toHaveLength(0);
  });

  it('2 ngôn ngữ x 4 bước chụp = 8 ảnh, một commit; tài khoản mẫu của vai trò từ kho bí mật', async () => {
    const { ctx, opened } = await s8Fixture(repos, FILES);
    const b = fakeBrowser();
    const secrets = new MemorySecretStore();
    await secrets.set(
      sampleAccountKey('SDLC-STUDIO', 'Người soạn'),
      JSON.stringify({ username: 'soan', password: 'mk-mau' }),
    );
    expect(sampleAccountKey('SDLC-STUDIO', 'Người soạn')).toBe(
      'sdlc-studio/sample-account/SDLC-STUDIO.nguoi-soan',
    );
    const progress: string[] = [];
    const r = await captureGuideScreens(
      ctx,
      opened,
      author,
      { rel: 'REL-0.1.0', environment: 'SIT' },
      { runBrowser: b.run, fetchVersion: async () => ok('b1'), account: secretAccounts(secrets) },
      (m) => progress.push(m),
    );
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.failures).toEqual([]);
    expect(b.calls.map((c) => c.job.uiLanguage)).toEqual(['vi', 'en']);
    expect(b.calls[0]?.options.account).toEqual({ username: 'soan', password: 'mk-mau' });
    expect(b.calls[0]?.job.viewport).toEqual({ width: 1440, height: 900 });
    expect(r.value.screenshots).toHaveLength(8);
    expect(r.value.screenshots[0]).toMatchObject({
      scr: 'SCR-01',
      ug: 'UG-01',
      step: 1,
      uiLanguage: 'vi',
      build: 'b1',
      rel: 'REL-0.1.0',
      environment: 'SIT',
      highlight: box,
      file: 'docs/UG/images/REL-0.1.0/vi/UG-01-1.png',
    });
    expect(progress).toEqual(['UG-01 vi (1/2)', 'UG-01 en (2/2)']);
    const listed = await listGuideScreenshots(opened, author, 'REL-0.1.0');
    expect(listed.ok && listed.value.screenshots).toHaveLength(8);
    expect(listed.ok && new Set(listed.value.screenshots.map((s) => s.uiLanguage))).toEqual(
      new Set(['vi', 'en']),
    );
    const other = await listGuideScreenshots(opened, author, 'REL-9.9.9');
    expect(other.ok && other.value.screenshots).toEqual([]);
  });

  it('bước không thực hiện được sau 1 lần gọi lại: ghi bước lỗi ERR-S8-05 và vẫn ghi ảnh đã chụp', async () => {
    const { ctx, opened } = await s8Fixture(repos, FILES);
    const b = fakeBrowser(1);
    const r = await captureGuideScreens(
      ctx,
      opened,
      author,
      { rel: 'REL-0.1.0', environment: 'SIT' },
      { runBrowser: b.run, fetchVersion: async () => ok('b1'), languages: ['vi'] },
    );
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(b.calls).toHaveLength(2);
    expect(r.value.failures).toEqual([
      {
        ug: 'UG-01',
        step: 2,
        build: 'b1',
        uiLanguage: 'vi',
        error: 'ERR-S8-05: Không thấy phần tử',
      },
    ]);
    expect(r.value.screenshots.map((s) => s.step)).toEqual([1]);
    const listed = await listGuideScreenshots(opened, author);
    expect(listed.ok && listed.value.failures).toHaveLength(1);
  });
});

describe('đánh dấu vùng (BR-S8-26)', () => {
  it('khung màu nằm ngoài hộp của phần tử; bản gốc không đổi', () => {
    const png = blankPng(120, 80);
    const out = drawHighlight(png, box, 3);
    expect(pixelAt(out, box.x - 1, box.y + 5).slice(0, 3)).toEqual([...HIGHLIGHT_RGB]);
    expect(pixelAt(out, box.x + box.width + BORDER_PX - 1, box.y + 5).slice(0, 3)).toEqual([
      ...HIGHLIGHT_RGB,
    ]);
    expect(pixelAt(out, box.x + 5, box.y + 5).slice(0, 3)).toEqual([255, 255, 255]);
    expect(pixelAt(png, box.x - 1, box.y + 5).slice(0, 3)).toEqual([255, 255, 255]);
  });
});

describe('fetchRunningVersion (CR-016)', () => {
  it('đọc trường version của thân; bản cài SDLC Studio chưa có phiên (401) thì đọc tiêu đề X-Sdlc-Version', async () => {
    const { createServer } = await import('node:http');
    const srv = createServer((req, res) => {
      if (req.url === '/a/api/v1/session') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end('{"version":"b7"}');
      } else {
        res.writeHead(401, { 'content-type': 'application/json', 'x-sdlc-version': '0.4.0' });
        res.end('{"code":"SYS-04"}');
      }
    });
    await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
    try {
      const port = (srv.address() as { port: number }).port;
      expect(await fetchRunningVersion(`http://127.0.0.1:${port}/a`)).toEqual(ok('b7'));
      expect(await fetchRunningVersion(`http://127.0.0.1:${port}`)).toEqual(ok('0.4.0'));
    } finally {
      srv.close();
    }
  });
});
