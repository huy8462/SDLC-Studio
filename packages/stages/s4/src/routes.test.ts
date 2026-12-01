/**
 * Thao tác của các điểm cuối giai đoạn 4 (TSK-102; mục 5.6, 5.9 của DDD-04): quyền, bộ quy chuẩn, thiết
 * kế màn hình, nhận xét (BR-S4-23), ảnh chụp với `browser.run` giả. Luồng đầy đủ qua HTTP ở
 * packages/server/src/routes/s4.test.ts.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BrowserJob } from '@sdlc-studio/core/browser';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths } from '@sdlc-studio/core/install';
import { FakeClock, ok } from '@sdlc-studio/core/kernel';
import { defaultGates, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  fixtureFiles,
  screenshotFiles,
  SRS,
  SRS_PATH,
  TOKENS_JSON,
} from './__fixtures__/project.js';
import type { DesignComment } from './model.js';
import {
  addComment,
  approveTokens,
  capture,
  designLeadSignRoles,
  EMPTY_DESIGN_TOKENS,
  failedScrs,
  getA11yViolations,
  getComments,
  getFlows,
  getScreenDesigns,
  getScreenshots,
  getTokens,
  parseScreenshotAsset,
  readScreenshotAsset,
  resolveComment,
  resolvedComment,
  screenshotUrl,
} from './routes.js';
import { readS4Data } from './store.js';

const actor = (roles: Actor['roles'], signRoles: string[] = []): Actor => ({
  userId: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles,
  signRoles,
});

const author = actor(['author']);
const lead = actor(['signer'], ['Trưởng thiết kế']);
const viewer = actor(['viewer']);

const code = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'ok' : r.error?.code);

const clock = new FakeClock('2026-12-01T08:00:00Z');
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const f of cleanup.splice(0)) f();
});

interface Fixture {
  readonly t: TempRepo;
  readonly opened: OpenedProject;
  readonly ctx: { paths: ReturnType<typeof installPaths>; clock: FakeClock };
}

async function fixture(
  files: Record<string, string> = fixtureFiles(),
  currentPhase = 2,
): Promise<Fixture> {
  const t = await createTempRepo();
  await t.write(files);
  const root = mkdtempSync(join(tmpdir(), 'sdlc điểm cuối s4 '));
  cleanup.push(() => {
    t.dispose();
    rmSync(root, { recursive: true, force: true });
  });
  const opened = {
    ref: { code: 'S4-THU' },
    repo: t.repo,
    project: { value: { code: 'S4-THU', gates: defaultGates(), currentPhase } },
  } as unknown as OpenedProject;
  return { t, opened, ctx: { paths: installPaths(root), clock } };
}

const commits = async (t: TempRepo) => {
  const r = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
  return r.ok ? Number(r.value.trim()) : -1;
};

describe('quyền của thao tác giai đoạn 4 (TSK-102; mục 5.9 của DDD-04)', () => {
  it('vai trò ký Trưởng thiết kế của cổng 4; không có thì mọi vai trò ký của cổng 4', () => {
    const gates = (roles: string[]) => [{ gate: 4, required: true, signRoles: roles }];
    expect(designLeadSignRoles({ gates: defaultGates() })).toEqual(['Trưởng thiết kế']);
    expect(designLeadSignRoles({ gates: gates(['Design lead', 'Business']) })).toEqual([
      'Design lead',
    ]);
    expect(designLeadSignRoles({ gates: gates(['Đơn vị nghiệp vụ']) })).toEqual([
      'Đơn vị nghiệp vụ',
    ]);
    expect(designLeadSignRoles({ gates: [] })).toEqual([]);
  });

  it('đọc cần quyền đọc; chụp ảnh, xử lý nhận xét cần người soạn; duyệt cần Trưởng thiết kế', async () => {
    const { opened, ctx } = await fixture();
    const none = actor([]);
    expect(code(await getTokens(opened, none))).toBe('ERR-PRJ-05');
    expect(code(await getFlows(opened, none))).toBe('ERR-PRJ-05');
    expect(code(await getScreenDesigns(ctx, opened, none))).toBe('ERR-PRJ-05');
    expect(code(await getScreenshots(ctx, opened, none))).toBe('ERR-PRJ-05');
    expect(code(await getA11yViolations(opened, none))).toBe('ERR-PRJ-05');
    expect(code(await getComments(opened, none))).toBe('ERR-PRJ-05');
    expect(code(await addComment(ctx, opened, none, { scr: 'SCR-01', content: 'Nhận xét' }))).toBe(
      'ERR-PRJ-05',
    );
    expect(code(await readScreenshotAsset(ctx, opened, none, 'repo/SCR-01/default@a.png'))).toBe(
      'ERR-PRJ-05',
    );
    expect(code(await capture(ctx, opened, viewer, []))).toBe('ERR-PRJ-05');
    expect(code(await resolveComment(ctx, opened, viewer, '1', { status: 'fixed' }))).toBe(
      'ERR-PRJ-05',
    );
    for (const who of [author, actor(['signer'], ['Đơn vị nghiệp vụ']), viewer])
      expect(code(await approveTokens(ctx, opened, who))).toBe('ERR-PRJ-05');
    // Mọi quyền được ghi nhận xét (người xem).
    expect(
      code(await addComment(ctx, opened, viewer, { scr: 'SCR-01', content: 'Nhãn nút khó đọc' })),
    ).toBe('ok');
  });
});

describe('bộ quy chuẩn giao diện (FR-S4-01, FR-S4-12)', () => {
  it('đã duyệt; sửa tokens.json thì về chờ duyệt; duyệt lại một commit; duyệt lần hai không commit', async () => {
    const { t, opened, ctx } = await fixture();
    const got = await getTokens(opened, viewer);
    if (!got.ok) throw new Error(got.error.code);
    expect(got.value.tokens.components).toEqual(['Nút']);
    expect(Object.keys(got.value.tokens.colors)).toEqual(['$type', 'primary', 'surface', 'text']);
    expect(got.value.approval?.approvedBy).toBe('u-thiet-ke');

    await t.write({ 'docs/UIUX/tokens.json': TOKENS_JSON.replace('#13699b', '#13699c') });
    const pending = await getTokens(opened, viewer);
    expect(pending.ok && pending.value.approval).toBeUndefined();

    const before = await commits(t);
    const approved = await approveTokens(ctx, opened, lead);
    if (!approved.ok) throw new Error(approved.error.code);
    expect(approved.value).toMatchObject({ approvedBy: 'huy', approvedAt: '2026-12-01T08:00:00Z' });
    expect(await commits(t)).toBe(before + 1);
    const head = await readS4Data(t.repo, 'HEAD');
    expect(head.ok && head.value.data.tokensApproved).toBe(true);
    const again = await approveTokens(ctx, opened, lead);
    expect(again.ok && again.value).toEqual(approved.value);
    expect(await commits(t)).toBe(before + 1);
    const log = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(log.ok && log.value).toContain('Sdlc-Action: s4.tokens.approve');
  });

  it('chưa có tokens.json: khung nhìn rỗng; duyệt là SYS-03', async () => {
    const { opened, ctx } = await fixture({ [SRS_PATH]: SRS });
    const got = await getTokens(opened, viewer);
    expect(got.ok && got.value).toEqual({ tokens: EMPTY_DESIGN_TOKENS });
    expect(code(await approveTokens(ctx, opened, lead))).toBe('SYS-03');
  });
});

describe('luồng và thiết kế màn hình (FR-S4-02, FR-S4-03, FR-S4-04)', () => {
  it('luồng theo flows.yaml; dòng thiết kế kèm trạng thái thiếu và khác biệt trường', async () => {
    const { opened, ctx } = await fixture(fixtureFiles({ planted: true }));
    const flows = await getFlows(opened, viewer);
    expect(flows.ok && flows.value.map((f) => [f.uc, f.nodes, f.edges.length])).toEqual([
      ['UC-1.1', ['SCR-01', 'SCR-02'], 1],
    ]);
    const designs = await getScreenDesigns(ctx, opened, viewer);
    if (!designs.ok) throw new Error(designs.error.code);
    const first = designs.value[0];
    expect(first).toMatchObject({
      scr: 'SCR-01',
      state: 'default',
      designed: true,
      fileExists: true,
      name: 'Hồ sơ',
      frCodes: ['FR-AB-01'],
      srsDocId: 'SRS-MAU',
      designStatus: 'missing_states',
      missingStates: ['role-nguoi-soan'],
      extraFields: ['Ghi chú'],
      missingFields: [],
    });
    expect(first?.requiredStates).toHaveLength(6);
    const scr02 = designs.value.filter((d) => d.scr === 'SCR-02');
    expect(scr02.map((d) => d.state)).toEqual([
      'default',
      'loading',
      'empty',
      'error',
      'role-moi-quyen',
    ]);
    expect(scr02.every((d) => d.designStatus === 'complete')).toBe(true);
  });

  it('SCR của SRS ở pha hiện tại chưa có dòng nào: một dòng default chưa thiết kế', async () => {
    const files = fixtureFiles();
    files[SRS_PATH] = SRS.replace(
      '| SCR-02 | Tra cứu |',
      '| SCR-03 | Báo cáo | Xem báo cáo | FR-AB-01 | Mọi quyền |\n| SCR-02 | Tra cứu |',
    );
    const { opened, ctx } = await fixture(files);
    const designs = await getScreenDesigns(ctx, opened, viewer);
    if (!designs.ok) throw new Error(designs.error.code);
    expect(designs.value.find((d) => d.scr === 'SCR-03')).toMatchObject({
      state: 'default',
      file: 'prototype/SCR-03/default.html',
      designed: false,
      fileExists: false,
      designStatus: 'not_designed',
      missingStates: ['default', 'loading', 'empty', 'error', 'role-moi-quyen'],
    });
    // SCR ở pha sau (SCR-02 thuộc pha 3) vẫn có dòng vì đã có trong screens.yaml.
    expect(designs.value.filter((d) => d.scr === 'SCR-02')).toHaveLength(5);
  });
});

describe('nhận xét (FR-S4-09, BR-S4-23)', () => {
  it('ghi, lọc, xử lý; ERR-S4-02, ERR-S4-03; to_cr cần CR tồn tại', async () => {
    const { t, opened, ctx } = await fixture();
    expect(code(await addComment(ctx, opened, viewer, { scr: 'SCR-01', content: '  ab  ' }))).toBe(
      'ERR-S4-02',
    );
    expect(
      code(await addComment(ctx, opened, viewer, { scr: 'SCR-01', content: 'x'.repeat(2001) })),
    ).toBe('ERR-S4-02');
    expect(
      code(await addComment(ctx, opened, viewer, { scr: 'SCR-09', content: 'Nhận xét' })),
    ).toBe('SYS-03');
    const added = await addComment(ctx, opened, viewer, {
      scr: 'SCR-02',
      content: '  Thêm ô lọc theo ngày  ',
    });
    expect(added.ok && added.value).toEqual({
      id: 2,
      scr: 'SCR-02',
      content: 'Thêm ô lọc theo ngày',
      author: 'huy',
      at: '2026-12-01T08:00:00Z',
      status: 'new',
    });
    const fresh = await getComments(opened, viewer, { status: 'new' });
    expect(fresh.ok && fresh.value.map((c) => c.id)).toEqual([2]);
    const bySrc = await getComments(opened, viewer, { scr: 'SCR-01' });
    expect(bySrc.ok && bySrc.value.map((c) => c.id)).toEqual([1]);
    expect(code(await getComments(opened, viewer, { status: 'xong' }))).toBe('SYS-02');

    // Không sửa: lý do 5 đến 1.000 ký tự (ERR-S4-03); nhận xét không đổi.
    for (const wontFixReason of [undefined, 'ngắn', 'x'.repeat(1001)])
      expect(
        code(
          await resolveComment(ctx, opened, author, '2', {
            status: 'wont_fix',
            ...(wontFixReason === undefined ? {} : { wontFixReason }),
          }),
        ),
      ).toBe('ERR-S4-03');
    expect(code(await resolveComment(ctx, opened, author, '2', { status: 'to_cr' }))).toBe(
      'SYS-02',
    );
    expect(
      code(await resolveComment(ctx, opened, author, '2', { status: 'to_cr', crCode: 'CR-07' })),
    ).toBe('SYS-03');
    expect(code(await resolveComment(ctx, opened, author, '9', { status: 'fixed' }))).toBe(
      'SYS-03',
    );
    expect(code(await resolveComment(ctx, opened, author, 'x', { status: 'fixed' }))).toBe(
      'SYS-02',
    );

    await t.write({
      '.sdlc/cr/CR-07.yaml': `code: CR-07
title: Thêm ô lọc
description: Thêm ô lọc theo ngày vào SCR-02
changedCodes: [SCR-02]
createdBy: huy
createdAt: "2026-12-01T07:00:00Z"
impact: []
systemImpact: []
`,
    });
    const toCr = await resolveComment(ctx, opened, author, '2', {
      status: 'to_cr',
      crCode: 'CR-07',
      wontFixReason: 'bỏ qua',
    });
    expect(toCr.ok && toCr.value).toMatchObject({ id: 2, status: 'to_cr', crCode: 'CR-07' });
    expect(toCr.ok && 'wontFixReason' in toCr.value).toBe(false);
    // Đã xử lý thì không xử lý lại.
    expect(code(await resolveComment(ctx, opened, author, '2', { status: 'fixed' }))).toBe(
      'SYS-02',
    );
    const all = await getComments(opened, viewer);
    expect(all.ok && all.value.map((c) => [c.id, c.status])).toEqual([
      [1, 'fixed'],
      [2, 'to_cr'],
    ]);
  });

  it('resolvedComment: hàm thuần, giữ phần chung và bỏ trường của cách xử lý khác', () => {
    const c: DesignComment = {
      id: 3,
      scr: 'SCR-01',
      content: 'Đổi màu nút',
      author: 'huy',
      at: '2026-12-01T08:00:00Z',
      status: 'new',
    };
    expect(resolvedComment(c, { status: 'wont_fix', wontFixReason: '  Đúng quy chuẩn  ' })).toEqual(
      ok({ ...c, status: 'wont_fix', wontFixReason: 'Đúng quy chuẩn' }),
    );
    expect(resolvedComment(c, { status: 'fixed', crCode: 'CR-01' })).toEqual(
      ok({ ...c, status: 'fixed' }),
    );
    expect(code(resolvedComment(c, { status: 'new' }))).toBe('SYS-02');
  });
});

describe('ảnh chụp và khả năng truy cập (FR-S4-07, FR-S4-08, BR-S4-22)', () => {
  const png = (s: string) => new TextEncoder().encode(`PNG ${s}`);
  const fakeBrowser = (failUrl?: string) => {
    const jobs: BrowserJob[] = [];
    const run = async (job: BrowserJob) => {
      jobs.push(job);
      if (failUrl !== undefined && job.url.endsWith(failUrl))
        return {
          ok: false as const,
          error: { code: 'ERR-S4-04', params: { url: job.url, reason: 'timeout' } },
        };
      return ok({
        images:
          job.job === 'screenshot'
            ? [{ path: 'a.png', hash: 'h', data: png(`${job.url}@${job.viewport?.width ?? 0}`) }]
            : [],
        a11yViolations: [],
        steps: [],
        blocked: [],
      });
    };
    return { jobs, run };
  };

  it('repo cho ảnh default, thư mục đệm chụp lại trạng thái khác; địa chỉ đọc được tệp', async () => {
    const base = await fixture();
    const content = await gitText(base.t.repo.root, ['rev-parse', 'HEAD']);
    if (!content.ok) throw new Error('rev-parse');
    await base.t.write(screenshotFiles(content.value.trim()));
    const b = fakeBrowser();
    const deps = { capture: { runBrowser: b.run } };
    const shots = await getScreenshots(base.ctx, base.opened, viewer, 'SCR-01', deps);
    if (!shots.ok) throw new Error(shots.error.code);
    const repo = shots.value.filter((s) => s.source === 'repo');
    expect(repo.map((s) => [s.file, s.current, s.commit])).toEqual([
      ['SCR-01/default@may-tinh.png', true, content.value.trim()],
      ['SCR-01/default@dien-thoai.png', true, content.value.trim()],
    ]);
    const cache = shots.value.filter((s) => s.source === 'cache');
    // 5 trạng thái khác default × 2 kích thước mặc định.
    expect(cache).toHaveLength(10);
    expect(b.jobs).toHaveLength(10);
    expect(new Set(cache.map((s) => s.state))).not.toContain('default');
    // Mở lại: thư mục đệm đã có, không chụp lại.
    const again = await getScreenshots(base.ctx, base.opened, viewer, 'SCR-01', deps);
    expect(again.ok && again.value).toHaveLength(12);
    expect(b.jobs).toHaveLength(10);

    const fromRepo = await readScreenshotAsset(
      base.ctx,
      base.opened,
      viewer,
      (repo[0]?.url ?? '').split('/screenshot-files/')[1] ?? '',
    );
    expect(fromRepo.ok && new TextDecoder().decode(fromRepo.value.data)).toBe(
      'PNG SCR-01 may-tinh',
    );
    const fromCache = await readScreenshotAsset(
      base.ctx,
      base.opened,
      viewer,
      (cache[0]?.url ?? '').split('/screenshot-files/')[1] ?? '',
    );
    expect(fromCache.ok && fromCache.value.contentType).toBe('image/png');
    expect(code(await readScreenshotAsset(base.ctx, base.opened, viewer, 'repo/../x.png'))).toBe(
      'SYS-03',
    );
    expect(
      code(await readScreenshotAsset(base.ctx, base.opened, viewer, 'repo/SCR-02/default@x.png')),
    ).toBe('SYS-03');
    expect(code(await getScreenshots(base.ctx, base.opened, viewer, 'scr-1', deps))).toBe('SYS-02');

    // Màn hình đổi sau lần chụp: ảnh của repo không còn hiện tại (BR-S4-22).
    await base.t.write({
      'docs/UIUX/prototype/SCR-01/default.html': (
        fixtureFiles()['docs/UIUX/prototype/SCR-01/default.html'] ?? ''
      ).replace('<h1>', '<h1 class="x">'),
    });
    const stale = await getScreenshots(base.ctx, base.opened, viewer, 'SCR-01', deps);
    expect(
      stale.ok && stale.value.filter((s) => s.source === 'repo').map((s) => s.current),
    ).toEqual([false, false]);
  });

  it('thiếu Chromium: trả phần đã có; chụp ảnh lỗi một trang thì ERR-S4-04 kèm mã SCR', async () => {
    const { t, opened, ctx } = await fixture();
    const missing = await getScreenshots(ctx, opened, viewer, undefined, {
      capture: {
        runBrowser: async () => ({ ok: false, error: { code: 'SYS-07', params: {} } }),
      },
    });
    expect(missing.ok && missing.value).toEqual([]);

    const b = fakeBrowser('SCR-02/error.html');
    const failed = await capture(ctx, opened, author, ['SCR-01', 'SCR-02'], {
      capture: { runBrowser: b.run },
    });
    expect(failed.ok ? '' : failed.error).toMatchObject({
      code: 'ERR-S4-04',
      params: { scr: 'SCR-02' },
    });
    // Phần chụp được vẫn được ghi.
    const head = await readS4Data(t.repo, 'HEAD');
    expect(head.ok && head.value.data.screenshots.map((s) => s.file)).toContain(
      'SCR-01/default@may-tinh.png',
    );
    expect(code(await capture(ctx, opened, author, ['scr-1']))).toBe('SYS-02');
    expect(code(await capture(ctx, opened, author, 'SCR-01'))).toBe('SYS-02');

    const done = await capture(ctx, opened, author, ['SCR-01'], { capture: { runBrowser: b.run } });
    if (!done.ok) throw new Error(done.error.code);
    expect(done.value.screenshots).toHaveLength(12);
    expect(done.value.violations).toEqual([]);
    const a11y = await getA11yViolations(opened, viewer);
    expect(a11y.ok && a11y.value).toEqual([]);
  });

  it('vi phạm của lần kiểm gần nhất, mã commit ngắn được đổi thành mã đầy đủ', async () => {
    const { t, opened } = await fixture();
    const head = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
    const full = head.ok ? head.value.trim() : '';
    const report = (at: string, rule: string) => `checkedAt: "${at}"
commit: "${full.slice(0, 7)}"
violations:
  - {scr: SCR-02, state: default, rule: ${rule}, impact: critical, element: img, commit: "${full.slice(0, 7)}"}
`;
    await t.write({
      '.sdlc/stages/S4/a11y/aaaaaaa.yaml': report('2026-11-30T08:00:00Z', 'cu'),
      '.sdlc/stages/S4/a11y/bbbbbbb.yaml': report('2026-11-30T09:00:00Z', 'image-alt'),
    });
    const got = await getA11yViolations(opened, viewer);
    expect(got.ok && got.value).toEqual([
      {
        scr: 'SCR-02',
        state: 'default',
        rule: 'image-alt',
        impact: 'critical',
        element: 'img',
        commit: full,
      },
    ]);
  });

  it('địa chỉ tệp ảnh: hàm thuần', () => {
    const c = 'a'.repeat(40);
    expect(screenshotUrl('P-1', 'repo', 'SCR-01/default@Máy tính.png')).toBe(
      '/api/v1/projects/P-1/s4/screenshot-files/repo/SCR-01/default%40M%C3%A1y%20t%C3%ADnh.png',
    );
    expect(parseScreenshotAsset(`cache/${c}/SCR-01/error@may-tinh.png`)).toEqual({
      source: 'cache',
      commit: c,
      file: 'SCR-01/error@may-tinh.png',
    });
    expect(parseScreenshotAsset('repo/SCR-01/default%40M%C3%A1y%20t%C3%ADnh.png')?.file).toBe(
      'SCR-01/default@Máy tính.png',
    );
    for (const bad of [
      'cache/abc/SCR-01/error@a.png',
      'repo/SCR-01/default.png',
      'repo/SCR-01/x/default@a.png',
      'repo/SCR-01/a%2Fb@a.png',
      'other/SCR-01/default@a.png',
      'repo/SCR-01/default@a.jpg',
      'repo/SCR-01/%ZZ@a.png',
    ])
      expect(parseScreenshotAsset(bad), bad).toBeUndefined();
    expect(
      failedScrs([
        { job: 'a11y', scr: 'SCR-10', state: 'default', code: 'ERR-S4-04' },
        { job: 'screenshot', scr: 'SCR-2', state: 'error', code: 'ERR-S4-04' },
        { job: 'a11y', scr: 'SCR-10', state: 'empty', code: 'ERR-S4-04' },
      ]),
    ).toEqual(['SCR-2', 'SCR-10']);
  });
});
