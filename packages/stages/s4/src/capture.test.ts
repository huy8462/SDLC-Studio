/**
 * Chụp ảnh từng màn hình, trạng thái, kích thước và kiểm tra khả năng truy cập (TSK-100; mục 5.3, 5.4
 * của DDD-04; BR-S4-22, BR-S4-24) trên Chromium thật với dự án mẫu 2 SCR trong repo tạm.
 */
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { runBrowserJob } from '@sdlc-studio/core/browser';
import { buildGateSnapshot, createRegistry, runGate } from '@sdlc-studio/core/gate';
import { readFileAt } from '@sdlc-studio/core/git';
import { err, FakeClock, ok } from '@sdlc-studio/core/kernel';
import {
  createTempRepo,
  removeDir,
  TEST_AUTHOR,
  tempDir,
  type TempRepo,
} from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { fixtureFiles, screenshotFiles } from './__fixtures__/project.js';
import {
  capturePlan,
  captureScreens,
  ensureScreenshotCache,
  mergeA11yReport,
  mergeScreenshotIndex,
  readScreenshotCache,
  runCapture,
  sameCommit,
  selectDesigns,
  shotJobs,
  viewportFileName,
  type CaptureDeps,
} from './capture.js';
import { S4_CHECKS } from './checks.js';
import type { A11yViolation, ScreenDesign, Screenshot } from './model.js';
import type { RunBrowser } from './pack.js';
import { servePrototype, type ServedPrototype } from './serve.js';
import { readS4Data, screenshotCachePath } from './store.js';

const repos: TempRepo[] = [];
const dirs: string[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
  for (const d of dirs.splice(0)) removeDir(d);
});

async function repoWith(options: Parameters<typeof fixtureFiles>[0] = {}) {
  const t = await createTempRepo();
  repos.push(t);
  const content = await t.write(fixtureFiles(options));
  const dataDir = tempDir('sdlc dữ liệu ');
  dirs.push(dataDir);
  return { t, content, dataDir };
}

const clock = new FakeClock(new Date('2026-12-01T08:00:00Z'));
const VIEWPORTS = [
  { name: 'may-tinh', width: 1440, height: 900 },
  { name: 'dien-thoai', width: 390, height: 844 },
];
const STATES1 = [
  'default',
  'loading',
  'empty',
  'error',
  'role-nguoi-soan',
  'role-moi-quyen-chi-xem',
];
const STATES2 = ['default', 'loading', 'empty', 'error', 'role-moi-quyen'];

/** Chiều rộng ghi trong khối IHDR của tệp PNG. */
function pngWidth(data: Uint8Array): number {
  expect([...data.subarray(1, 4)]).toEqual([0x50, 0x4e, 0x47]);
  return new DataView(data.buffer, data.byteOffset).getUint32(16);
}

/** Đếm lời gọi `browser.run` (gọi bản thật). */
function counting(): { run: RunBrowser; jobs: string[] } {
  const jobs: string[] = [];
  return {
    jobs,
    run: (job, options) => {
      jobs.push(`${job.job} ${job.ref ?? ''} ${job.url.replace(/^.*\/prototype\/[^/]+\//, '')}`);
      return runBrowserJob(job, options);
    },
  };
}

/**
 * Máy chủ tạm của prototype có một trang không bao giờ trả lời: mọi đường dẫn khác chuyển tiếp tới
 * máy chủ thật của gói.
 */
function hangingServe(hangPath: string): NonNullable<CaptureDeps['serve']> {
  return async (repo, commit) => {
    const real = await servePrototype(repo, commit);
    if (!real.ok) return real;
    const target = new URL(real.value.origin);
    const server: Server = createServer((req, res) => {
      if ((req.url ?? '').endsWith(hangPath)) return; // không trả lời
      const fwd = request(
        { host: target.hostname, port: target.port, path: req.url, method: req.method },
        (up) => {
          res.writeHead(up.statusCode ?? 502, up.headers);
          up.pipe(res);
        },
      );
      fwd.on('error', () => res.destroy());
      fwd.end();
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const served: ServedPrototype = {
      origin,
      baseUrl: real.value.baseUrl.replace(real.value.origin, origin),
      close: async () => {
        server.closeAllConnections();
        await new Promise<void>((r) => server.close(() => r()));
        await real.value.close();
      },
    };
    return ok(served);
  };
}

const design = (scr: string, state: string): ScreenDesign => ({
  scr,
  state,
  file: `prototype/${scr}/${state}.html`,
  fields: [],
  noDataLoad: false,
});

const shot = (
  scr: string,
  state: string,
  viewport: string,
  commit = 'a'.repeat(40),
): Screenshot => ({
  scr,
  state,
  viewport,
  commit,
  file: `${scr}/${state}@${viewport}.png`,
  takenAt: '2026-11-30T10:00:00Z',
});

const violation = (scr: string, state: string, rule: string): A11yViolation => ({
  scr,
  state,
  rule,
  impact: 'serious',
  element: 'p',
  commit: 'b'.repeat(40),
});

describe('lập kế hoạch và gộp chỉ mục (hàm thuần)', () => {
  const designs = [
    design('SCR-01', 'default'),
    design('SCR-01', 'error'),
    design('SCR-02', 'default'),
    design('SCR-02', 'role-moi-quyen'),
  ];

  it('chọn cặp theo SCR và trạng thái; SCR không có trong screens.yaml là SYS-02', () => {
    const pick = (r: ReturnType<typeof selectDesigns>) =>
      r.ok ? r.value.map((d) => `${d.scr}/${d.state}`) : r.error.code;
    expect(pick(selectDesigns(designs))).toHaveLength(4);
    expect(pick(selectDesigns(designs, { screens: ['SCR-02'] }))).toEqual([
      'SCR-02/default',
      'SCR-02/role-moi-quyen',
    ]);
    expect(pick(selectDesigns(designs, { states: 'default' }))).toEqual([
      'SCR-01/default',
      'SCR-02/default',
    ]);
    expect(pick(selectDesigns(designs, { states: 'others', screens: ['SCR-01'] }))).toEqual([
      'SCR-01/error',
    ]);
    const bad = selectDesigns(designs, { screens: ['SCR-01', 'SCR-99'] });
    expect(bad.ok ? undefined : bad.error).toMatchObject({
      code: 'SYS-02',
      params: { field: 'screens', reason: 'unknown', value: 'SCR-99' },
    });
  });

  it('mỗi cặp ở mỗi kích thước một ảnh; ảnh default vào repo, ảnh khác vào thư mục đệm', () => {
    const jobs = shotJobs(designs.slice(0, 2), VIEWPORTS);
    expect(jobs.map((j) => [j.file, j.inRepo])).toEqual([
      ['SCR-01/default@may-tinh.png', true],
      ['SCR-01/default@dien-thoai.png', true],
      ['SCR-01/error@may-tinh.png', false],
      ['SCR-01/error@dien-thoai.png', false],
    ]);
    expect(viewportFileName('Máy tính/lớn')).toBe('Máy tính-lớn');
    expect(sameCommit('abcdef1', 'abcdef1234')).toBe(true);
    expect(sameCommit('abcdef1', 'abcdef2')).toBe(false);
    expect(sameCommit('abc', 'abc')).toBe(false);
  });

  it('kế hoạch: không lọc thì kiểm mọi cặp và bấm thử luồng; lọc SCR thì không bấm luồng', () => {
    const data = {
      screens: designs,
      flows: [{ uc: 'UC-1.1', nodes: ['SCR-01', 'SCR-02'], edges: [] }],
    };
    const all = capturePlan(data, {}, VIEWPORTS);
    if (!all.ok) throw new Error(all.error.code);
    expect(all.value).toMatchObject({ full: true, scrs: ['SCR-01', 'SCR-02'] });
    expect(all.value.shots).toHaveLength(8);
    expect(all.value.a11y).toHaveLength(4);
    expect(all.value.flows).toHaveLength(1);
    const one = capturePlan(data, { screens: ['SCR-02'], a11y: false }, VIEWPORTS);
    if (!one.ok) throw new Error(one.error.code);
    expect(one.value).toMatchObject({ full: false, scrs: ['SCR-02'] });
    expect(one.value.a11y).toBeUndefined();
    expect(one.value.flows).toBeUndefined();
    const defaults = capturePlan(data, { states: 'default' }, VIEWPORTS);
    expect(defaults.ok && defaults.value.full).toBe(false);
  });

  it('chỉ mục repo: ảnh mới thay dòng cùng tệp, bỏ ảnh trạng thái khác của SCR vừa chụp, giữ SCR khác', () => {
    const existing = {
      viewports: [{ name: 'may-tinh', label: 'Máy tính', width: 1440, height: 900 }],
      screenshots: [
        shot('SCR-02', 'default', 'may-tinh', '1111111'),
        shot('SCR-01', 'error', 'may-tinh', '1111111'),
        shot('SCR-01', 'default', 'may-tinh', '1111111'),
        shot('SCR-03', 'error', 'cu', '1111111'),
      ],
    };
    const fresh = [shot('SCR-01', 'default', 'dien-thoai'), shot('SCR-01', 'default', 'may-tinh')];
    const { index, removed } = mergeScreenshotIndex(existing, fresh, ['SCR-01'], VIEWPORTS);
    expect(removed).toEqual(['SCR-01/error@may-tinh.png']);
    expect(index.viewports).toEqual([
      { name: 'may-tinh', label: 'Máy tính', width: 1440, height: 900 },
      { name: 'dien-thoai', width: 390, height: 844 },
    ]);
    expect(index.screenshots.map((s) => [s.file, s.commit])).toEqual([
      ['SCR-01/default@may-tinh.png', 'a'.repeat(40)],
      ['SCR-01/default@dien-thoai.png', 'a'.repeat(40)],
      ['SCR-02/default@may-tinh.png', '1111111'],
      ['SCR-03/error@cu.png', '1111111'],
    ]);
  });

  it('kết quả a11y: lần kiểm đủ thay cả tệp; lần kiểm một phần chỉ thay cặp đã kiểm lại', () => {
    const commit = 'b'.repeat(40);
    const existing = {
      checkedAt: '2026-11-30T10:00:00Z',
      commit: commit.slice(0, 7),
      checked: 11,
      violations: [
        violation('SCR-01', 'default', 'color-contrast'),
        violation('SCR-02', 'default', 'image-alt'),
        violation('SCR-02', 'error', 'label'),
      ],
    };
    const base = { contentCommit: commit, takenAt: '2026-12-01T08:00:00Z', checked: 1 };
    const partial = mergeA11yReport(existing, {
      ...base,
      full: false,
      pairs: [{ scr: 'SCR-02', state: 'default' }],
      violations: [],
    });
    expect(partial.violations.map((v) => `${v.scr}/${v.state}`)).toEqual([
      'SCR-01/default',
      'SCR-02/error',
    ]);
    expect(partial).toMatchObject({ commit, checked: 11, summary: { serious: 2 } });
    const full = mergeA11yReport(existing, {
      ...base,
      full: true,
      checked: 11,
      pairs: [],
      violations: [violation('SCR-02', 'error', 'label')],
    });
    expect(full).toMatchObject({ checked: 11, summary: { serious: 1, critical: 0 } });
    // Commit nội dung mới (một SCR vừa sửa): lần kiểm một phần giữ vi phạm của các SCR khác từ tệp
    // mới nhất, chỉ thay cặp đã kiểm lại; cặp không còn trong thiết kế bị bỏ.
    const other = mergeA11yReport(
      { ...existing, commit: 'c'.repeat(7) },
      {
        ...base,
        full: false,
        pairs: [{ scr: 'SCR-02', state: 'default' }],
        violations: [],
        current: [design('SCR-01', 'default'), design('SCR-02', 'default')],
      },
    );
    expect(other.commit).toBe(commit);
    expect(other.violations.map((v) => `${v.scr}/${v.state}`)).toEqual(['SCR-01/default']);
    expect(other.checked).toBeUndefined();
    expect(
      mergeA11yReport(undefined, { ...base, full: false, pairs: [], violations: [] }).violations,
    ).toEqual([]);
  });

  it('ensureScreenshotCache: yêu cầu cùng lúc không chụp trùng và không mất dòng chỉ mục của nhau', async () => {
    const { t, content, dataDir } = await repoWith();
    const jobs: string[] = [];
    const deps = {
      clock,
      dataDir,
      viewports: VIEWPORTS,
      runBrowser: (async (job) => {
        jobs.push(job.url.replace(/^.*\/prototype\/[^/]+\//, ''));
        await new Promise((r) => setTimeout(r, 5));
        return ok({
          images: [{ path: 'a.png', hash: 'h', data: new Uint8Array([137, 80, 78, 71]) }],
          a11yViolations: [],
          steps: [],
          blocked: [],
        });
      }) satisfies RunBrowser,
    };
    const [all, again, one] = await Promise.all([
      ensureScreenshotCache(t.repo, {}, deps),
      ensureScreenshotCache(t.repo, {}, deps),
      ensureScreenshotCache(t.repo, { screens: ['SCR-02'] }, deps),
    ]);
    if (!all.ok || !again.ok || !one.ok) throw new Error('lỗi');
    // SCR-01: 5 trạng thái khác, SCR-02: 4; mỗi trạng thái 2 kích thước; mỗi ảnh chụp đúng một lần.
    expect(jobs).toHaveLength(18);
    expect(new Set(jobs).size).toBe(9);
    // Yêu cầu giống hệt dùng chung kết quả, hoặc (nếu tới sau khi xong) đọc thư mục đệm đã đủ.
    expect(again.value.screenshots).toHaveLength(18);
    expect(again.value === all.value || again.value.captured === 0).toBe(true);
    // Ba yêu cầu đọc commit nội dung song song nên thứ tự vào hàng đợi không cố định: yêu cầu chỉ
    // SCR-02 hoặc tới sau (không chụp gì), hoặc tới trước (chụp đủ 8 ảnh của SCR-02).
    expect([0, 8]).toContain(one.value.captured);
    expect(one.value.screenshots).toHaveLength(8);
    const cache = await readScreenshotCache(dataDir, content);
    expect(cache.screenshots).toHaveLength(18);
  });

  it('runCapture: cặp có việc a11y lỗi không tính là đã kiểm, nên vi phạm cũ của cặp đó được giữ', async () => {
    const { t, content } = await repoWith();
    const served: ServedPrototype = {
      origin: 'http://127.0.0.1:9',
      baseUrl: 'http://127.0.0.1:9/prototype/LOCAL/',
      close: async () => undefined,
    };
    const run = await runCapture(
      t.repo,
      content,
      {
        shots: [],
        a11y: [design('SCR-01', 'default'), design('SCR-02', 'default')],
        scrs: ['SCR-01', 'SCR-02'],
        full: false,
      },
      VIEWPORTS,
      {
        serve: async () => ok(served),
        runBrowser: async (job) =>
          job.ref === 'SCR-01'
            ? err('ERR-S4-04', { reason: 'timeout' })
            : ok({ images: [], a11yViolations: [], steps: [], blocked: [] }),
      },
    );
    if (!run.ok) throw new Error(run.error.code);
    expect(run.value.a11y?.pairs).toEqual([{ scr: 'SCR-02', state: 'default' }]);
    expect(run.value.a11y?.checked).toBe(1);
    expect(run.value.failed.map((f) => [f.job, f.scr, f.code])).toEqual([
      ['a11y', 'SCR-01', 'ERR-S4-04'],
    ]);
    const a11y = run.value.a11y;
    if (a11y === undefined) throw new Error('thiếu a11y');
    const merged = mergeA11yReport(
      {
        checkedAt: '2026-11-30T10:00:00Z',
        commit: content,
        violations: [
          { ...violation('SCR-01', 'default', 'image-alt'), impact: 'critical' as const },
          violation('SCR-02', 'default', 'label'),
        ],
      },
      { contentCommit: content, takenAt: '2026-12-01T08:00:00Z', full: false, ...a11y },
    );
    expect(merged.violations.map((v) => `${v.scr}/${v.rule}`)).toEqual(['SCR-01/image-alt']);
  });
});

describe('captureScreens trên Chromium thật (2 SCR mẫu)', () => {
  it('ảnh default ở mọi kích thước và index.yaml vào repo trong một commit, ảnh khác vào thư mục đệm; a11y và luồng theo commit nội dung; cổng 4 tính đủ ảnh', async () => {
    const { t, content, dataDir } = await repoWith({ a11yIssue: true });
    const c = counting();
    const out = await captureScreens(
      t.repo,
      {},
      { clock, dataDir, projectId: 'P-1', author: TEST_AUTHOR, runBrowser: c.run },
    );
    if (!out.ok) throw new Error(JSON.stringify(out.error));
    const r = out.value;
    // 11 cặp × 2 kích thước ảnh, 11 lần kiểm a11y, 1 luồng.
    expect(c.jobs.filter((j) => j.startsWith('screenshot'))).toHaveLength(22);
    expect(c.jobs.filter((j) => j.startsWith('a11y'))).toHaveLength(11);
    expect(c.jobs.filter((j) => j.startsWith('script'))).toEqual(['script UC-1.1 ']);
    expect(r).toMatchObject({ created: true, contentCommit: content, failed: [] });
    expect(r.screenshots).toHaveLength(22);
    expect(r.flows?.flows).toEqual([{ uc: 'UC-1.1', steps: 1, pass: true }]);
    // BR-S4-24: ảnh thiếu alt là vi phạm critical.
    expect(r.violations.filter((v) => v.impact === 'critical')).toEqual([
      {
        scr: 'SCR-02',
        state: 'default',
        rule: 'image-alt',
        impact: 'critical',
        element: 'img',
        commit: content,
      },
    ]);

    // Repo: đúng 4 ảnh default, chỉ mục, a11y và luồng theo commit nội dung, trong một commit.
    const head = await readS4Data(t.repo, 'HEAD');
    if (!head.ok) throw new Error(head.error.code);
    expect(head.value.data.screenshotImages).toEqual([
      'SCR-01/default@dien-thoai.png',
      'SCR-01/default@may-tinh.png',
      'SCR-02/default@dien-thoai.png',
      'SCR-02/default@may-tinh.png',
    ]);
    expect(head.value.data.viewports.map((v) => v.name)).toEqual(['may-tinh', 'dien-thoai']);
    expect(head.value.data.screenshots).toEqual(
      ['SCR-01', 'SCR-02'].flatMap((scr) =>
        ['may-tinh', 'dien-thoai'].map((vp) => ({
          scr,
          state: 'default',
          viewport: vp,
          commit: content,
          file: `${scr}/default@${vp}.png`,
          takenAt: '2026-12-01T08:00:00Z',
        })),
      ),
    );
    expect(head.value.data.a11yReports[0]).toMatchObject({
      commit: content,
      checked: 11,
      summary: { critical: 1 },
    });
    expect(head.value.data.flowChecks[0]).toEqual({
      checkedAt: '2026-12-01T08:00:00Z',
      commit: content,
      flows: [{ uc: 'UC-1.1', steps: 1, pass: true }],
    });
    for (const [scr, vp, width] of [
      ['SCR-01', 'may-tinh', 1440],
      ['SCR-02', 'dien-thoai', 390],
    ] as const) {
      const png = await readFileAt(
        t.repo,
        'HEAD',
        `.sdlc/stages/S4/screenshots/${scr}/default@${vp}.png`,
      );
      if (!png.ok) throw new Error(png.error.code);
      expect(pngWidth(png.value.bytes)).toBe(width);
    }

    // Thư mục đệm: 18 ảnh trạng thái khác (SCR-01: 5 × 2, SCR-02: 4 × 2), không có ảnh default.
    const cache = await readScreenshotCache(dataDir, content, { projectId: 'P-1' });
    expect(cache.screenshots).toHaveLength(18);
    expect(cache.screenshots.some((s) => s.state === 'default')).toBe(false);
    expect(
      existsSync(screenshotCachePath(dataDir, 'P-1', content, 'SCR-01/error@dien-thoai.png')),
    ).toBe(true);
    expect(
      readdirSync(join(dataDir, 'cache', 'P-1', 's4', 'screenshots', content, 'SCR-02')).sort(),
    ).toEqual(
      STATES2.filter((s) => s !== 'default')
        .flatMap((s) => [`${s}@dien-thoai.png`, `${s}@may-tinh.png`])
        .sort(),
    );

    // Cổng 4 tại đầu nhánh: kết quả thu thập là của commit nội dung; CHK-S4-04, 08 đạt, CHK-S4-06
    // báo đúng vi phạm critical.
    const registry = createRegistry(S4_CHECKS);
    const gate = async () => {
      const snap = await buildGateSnapshot(t.repo, 'HEAD', 4);
      if (!snap.ok) throw new Error(snap.error.code);
      expect(snap.value.contentCommit).toBe(content);
      return new Map(
        runGate(snap.value, { gate: 4, currentPhase: 2, domain: {} }, registry).map((x) => [
          x.check,
          x,
        ]),
      );
    };
    const before = await gate();
    expect(before.get('CHK-S4-04')?.violations).toEqual([]);
    expect(before.get('CHK-S4-08')).toMatchObject({ violations: [], value: '4/4' });
    expect(before.get('CHK-S4-06')?.violations.map((v) => v.message)).toEqual([
      'SCR-02 (default): image-alt, phần tử img (critical)',
    ]);

    // Tiêu chí chấp nhận 5: xóa 1 ảnh trong repo làm CHK-S4-08 không đạt.
    await t.commit({ deletes: ['.sdlc/stages/S4/screenshots/SCR-01/default@dien-thoai.png'] });
    const after = await gate();
    expect(after.get('CHK-S4-08')?.value).toBe('3/4');
    expect(after.get('CHK-S4-08')?.violations.map((v) => v.message)).toEqual([
      'SCR-01: chỉ mục có ảnh ở kích thước dien-thoai nhưng tệp ảnh không có trong repo',
    ]);
  }, 180_000);

  it('trang không mở được trong thời gian chờ: ERR-S4-04 cho đúng cặp đó, các cặp khác vẫn chụp; lọc SCR giữ ảnh của SCR khác', async () => {
    const { t, content, dataDir } = await repoWith();
    // Chỉ mục cũ: ảnh default của cả 2 SCR ở commit cũ.
    await t.write(screenshotFiles('1234567'.padEnd(40, '0')));
    const out = await captureScreens(
      t.repo,
      { screens: ['SCR-02'] },
      {
        clock,
        dataDir,
        author: TEST_AUTHOR,
        serve: hangingServe('/SCR-02/error.html'),
        openTimeoutMs: 2000,
      },
    );
    if (!out.ok) throw new Error(JSON.stringify(out.error));
    const r = out.value;
    expect(r.failed.map((f) => [f.job, f.scr, f.state, f.viewport ?? '', f.code]).sort()).toEqual([
      ['a11y', 'SCR-02', 'error', '', 'ERR-S4-04'],
      ['screenshot', 'SCR-02', 'error', 'dien-thoai', 'ERR-S4-04'],
      ['screenshot', 'SCR-02', 'error', 'may-tinh', 'ERR-S4-04'],
    ]);
    // 5 trạng thái × 2 kích thước, trừ 2 ảnh không chụp được.
    expect(r.screenshots).toHaveLength(8);
    expect(r.screenshots.every((s) => s.scr === 'SCR-02' && s.commit === content)).toBe(true);
    expect(r.flows).toBeUndefined();

    const head = await readS4Data(t.repo, 'HEAD');
    if (!head.ok) throw new Error(head.error.code);
    expect(head.value.data.screenshots.map((s) => [s.file, s.commit])).toEqual([
      ['SCR-01/default@may-tinh.png', '1234567'],
      ['SCR-01/default@dien-thoai.png', '1234567'],
      ['SCR-02/default@may-tinh.png', content],
      ['SCR-02/default@dien-thoai.png', content],
    ]);
    // Lần kiểm một phần: tệp a11y của commit nội dung không ghi số cặp đã kiểm.
    expect(head.value.data.a11yReports[0]).toMatchObject({ commit: content, violations: [] });
    expect(head.value.data.a11yReports[0]?.checked).toBeUndefined();
    expect(head.value.data.flowChecks).toEqual([]);
    const cache = await readScreenshotCache(dataDir, content);
    expect(cache.screenshots.map((s) => s.file).sort()).toEqual(
      ['empty', 'loading', 'role-moi-quyen']
        .flatMap((s) => [`SCR-02/${s}@dien-thoai.png`, `SCR-02/${s}@may-tinh.png`])
        .sort(),
    );
  }, 120_000);

  it('thư mục đệm: chụp lại ảnh còn thiếu của commit nội dung, ảnh đã có không chụp lại, không ghi vào repo', async () => {
    const { t, content, dataDir } = await repoWith();
    const c = counting();
    const deps = { clock, dataDir, runBrowser: c.run };
    const first = await ensureScreenshotCache(t.repo, { screens: ['SCR-01'] }, deps);
    if (!first.ok) throw new Error(JSON.stringify(first.error));
    expect(first.value).toMatchObject({ contentCommit: content, captured: 10, failed: [] });
    expect(first.value.screenshots.map((s) => s.state).sort()).toEqual(
      STATES1.filter((s) => s !== 'default')
        .flatMap((s) => [s, s])
        .sort(),
    );
    expect(c.jobs).toHaveLength(10);

    const again = await ensureScreenshotCache(t.repo, { screens: ['SCR-01'] }, deps);
    expect(again.ok && again.value.captured).toBe(0);
    expect(c.jobs).toHaveLength(10);

    // Xóa một ảnh của thư mục đệm: chỉ ảnh đó được chụp lại.
    rmSync(screenshotCachePath(dataDir, 'local', content, 'SCR-01/empty@may-tinh.png'));
    const refill = await ensureScreenshotCache(t.repo, { screens: ['SCR-01'] }, deps);
    expect(refill.ok && refill.value).toMatchObject({ captured: 1 });
    expect(c.jobs.slice(10)).toEqual(['screenshot SCR-01 SCR-01/empty.html']);
    expect(refill.ok && refill.value.screenshots).toHaveLength(10);

    const head = await readS4Data(t.repo, 'HEAD');
    expect(head.ok && head.value.data.screenshots).toEqual([]);
  }, 120_000);

  it('thiếu Chromium (SYS-07): cả lần chụp lỗi, không commit, không ghi thư mục đệm', async () => {
    const { t, content, dataDir } = await repoWith();
    const out = await captureScreens(
      t.repo,
      {},
      {
        clock,
        dataDir,
        author: TEST_AUTHOR,
        runBrowser: async () => ({
          ok: false,
          error: { code: 'SYS-07', params: { tool: 'chromium', hint: 'sdlc setup browsers' } },
        }),
      },
    );
    expect(out.ok ? '' : out.error.code).toBe('SYS-07');
    const head = await readS4Data(t.repo, 'HEAD');
    expect(head.ok && head.value.data.screenshots).toEqual([]);
    expect(existsSync(join(dataDir, 'cache'))).toBe(false);
    expect((await readScreenshotCache(dataDir, content)).screenshots).toEqual([]);
  });
});
