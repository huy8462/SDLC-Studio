/**
 * 11 CHK-S4 của cổng 4 (TSK-099): dự án mẫu trong repo tạm, tiêu chí chấp nhận 2 của SRS-04, và kết
 * quả trên prototype của chính SDLC Studio so với `tools/uiux/verify.py`.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  buildGateSnapshot,
  COR_CHECKS,
  createRegistry,
  gateResult,
  runGate,
  type CheckContext,
  type CheckResult,
  type GateSnapshot,
} from '@sdlc-studio/core/gate';
import { openRepo } from '@sdlc-studio/core/git';
import { stringifyYaml } from '@sdlc-studio/core/kernel';
import { defaultParams, type Project } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { fixtureFiles, screenshotFiles, TOKENS_JSON } from './__fixtures__/project.js';
import {
  A11Y_KIND,
  FLOWS_KIND,
  flowStaticViolations,
  S4_CHECKS,
  type A11yCollected,
  type FlowsCollected,
} from './checks.js';
import {
  lastTouchFrom,
  loadS4GateInput,
  parseNameLog,
  readS4GateInputSync,
  s4GateInputOf,
  srsTextsOf,
} from './gate-input.js';
import { s4Pack } from './pack.js';

const registry = createRegistry(S4_CHECKS);
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const ctx = (currentPhase = 2, extra: Partial<CheckContext> = {}): CheckContext => ({
  gate: 4,
  currentPhase,
  domain: {},
  ...extra,
});

function collected(kind: string, commit: string, result: unknown): Record<string, string> {
  return {
    [`.sdlc/stages/S4/collected/${kind}.yaml`]: stringifyYaml({
      kind,
      commit,
      at: '2026-11-30T11:00:00Z',
      result,
    }),
  };
}

const passingFlows = (commit: string): FlowsCollected => ({
  checkedAt: '2026-11-30T11:00:00Z',
  commit,
  flows: [{ uc: 'UC-1.1', steps: 1, pass: true }],
});

const cleanA11y = (commit: string): A11yCollected => ({
  checkedAt: '2026-11-30T11:00:00Z',
  commit,
  checked: 11,
  violations: [
    {
      scr: 'SCR-02',
      state: 'default',
      rule: 'region',
      impact: 'moderate',
      element: 'p',
      commit,
    },
  ],
  failed: [],
});

interface Setup {
  readonly t: TempRepo;
  readonly content: string;
  readonly snap: GateSnapshot;
}

/** Repo tạm với dự án mẫu; ảnh chụp, kết quả thu thập ở commit sau (chỉ chạm `.sdlc`). */
async function setup(
  options: Parameters<typeof fixtureFiles>[0] = {},
  extra: (content: string) => Record<string, string> = (c) => ({
    ...screenshotFiles(c),
    ...collected(FLOWS_KIND, c, passingFlows(c)),
    ...collected(A11Y_KIND, c, cleanA11y(c)),
  }),
  mutate: (files: Record<string, string>) => void = () => undefined,
): Promise<Setup> {
  const t = await createTempRepo();
  repos.push(t);
  const files = fixtureFiles(options);
  mutate(files);
  const content = await t.write(files);
  await t.write(extra(content));
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 4);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  return { t, content, snap: snap.value };
}

async function rebuild(t: TempRepo): Promise<GateSnapshot> {
  const snap = await buildGateSnapshot(t.repo, 'HEAD', 4);
  if (!snap.ok) throw new Error(JSON.stringify(snap.error));
  return snap.value;
}

const byCheck = (rs: readonly CheckResult[]) => new Map(rs.map((r) => [r.check, r]));
const messages = (r: CheckResult | undefined) => r?.violations.map((v) => v.message) ?? [];

describe('11 CHK-S4 trên dự án mẫu', () => {
  it('dự án mẫu đúng quy ước: mọi CHK Chặn đạt; thống kê và số ảnh giao tác tử review', async () => {
    const { snap, content } = await setup();
    expect(snap.contentCommit).toBe(content);
    const rs = runGate(snap, ctx(), registry);
    expect(rs.map((r) => r.check)).toEqual(S4_CHECKS.map((c) => c.code));
    expect(rs.filter((r) => r.violations.length > 0).map((r) => [r.check, messages(r)])).toEqual(
      [],
    );
    expect(gateResult(rs)).toBe('pass');
    const m = byCheck(rs);
    expect(m.get('CHK-S4-08')?.value).toBe('4/4');
    // 11 thiết kế × 2 kích thước mặc định.
    expect(m.get('CHK-S4-09')).toMatchObject({ kind: 'flag', value: '22' });
    expect(m.get('CHK-S4-11')).toMatchObject({
      kind: 'stat',
      outcome: 'stat',
      value:
        'SCR 2; thiết kế 11; tệp màn hình 11; luồng 1; cạnh 1; ảnh 4; khả năng truy cập: ' +
        'critical 0, serious 0, moderate 1, minor 0; nhận xét: mới 0, đã sửa 1, thành CR 0, không sửa 0',
    });
  });

  it('tiêu chí chấp nhận 2: thiếu một màn hình, thừa một trường, một màu ngoài bộ quy chuẩn → đúng 3 vi phạm', async () => {
    const { snap } = await setup({ planted: true });
    const rs = runGate(snap, ctx(), registry);
    const failing = rs.filter((r) => r.violations.length > 0);
    expect(failing.map((r) => [r.check, messages(r)])).toEqual([
      ['CHK-S4-01', ['SCR-01: thiếu thiết kế ở trạng thái role-nguoi-soan']],
      ['CHK-S4-03', ['SCR-01: trường thừa: Ghi chú']],
      ['CHK-S4-05', ['prototype/SCR-02/default.html:13: color: #ff0000 (màu viết trực tiếp)']],
    ]);
    const v05 = failing[2]?.violations[0];
    expect(v05).toMatchObject({
      check: 'CHK-S4-05',
      code: 'SCR-02',
      docId: 'docs/UIUX/prototype/SCR-02/default.html',
      line: 13,
    });
    expect(gateResult(rs)).toBe('fail');
  });

  it('CHK-S4-01 chỉ xét SCR thuộc pha hiện tại (BR-S4-21)', async () => {
    const { snap } = await setup({}, undefined, (f) => {
      delete f['docs/UIUX/prototype/SCR-02/loading.html'];
    });
    // SCR-02 thuộc pha 3 (pha của FR-AB-02).
    expect(messages(byCheck(runGate(snap, ctx(2), registry)).get('CHK-S4-01'))).toEqual([]);
    expect(messages(byCheck(runGate(snap, ctx(3), registry)).get('CHK-S4-01'))).toEqual([
      'SCR-02: thiếu thiết kế ở trạng thái loading',
    ]);
  });

  it('CHK-S4-02: data-scr không có trong SRS, lệch tên tệp, screens.yaml lệch tệp', async () => {
    const { t } = await setup();
    await t.write({
      'docs/UIUX/prototype/SCR-09/default.html':
        '<main data-scr="SCR-09" data-state="default"></main>',
      'docs/UIUX/prototype/SCR-02/empty.html':
        '<main data-scr="SCR-01" data-state="empty"><p data-field="Họ tên"></p></main>',
      'docs/UIUX/prototype/SCR-02/ghi-chu.html': '<div>không có main</div>',
    });
    const rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    // Sắp theo docId: tệp màn hình trong prototype rồi screens.yaml.
    expect(messages(rs.get('CHK-S4-02'))).toEqual([
      'prototype/SCR-02/empty.html: data-scr hoặc data-state (SCR-01, empty) lệch tên tệp',
      'prototype/SCR-02/ghi-chu.html: không có phần tử main mang data-scr',
      'prototype/SCR-09/default.html: mã SCR-09 không có trong SRS',
      'prototype/SCR-02/empty.html: screens.yaml ghi SCR-02 nhưng tệp mang SCR-01',
    ]);
  });

  it('CHK-S4-03: trường thiếu và trường thừa của trạng thái default', async () => {
    const { t } = await setup();
    await t.write({
      'docs/UIUX/prototype/SCR-01/default.html':
        '<main data-scr="SCR-01" data-state="default"><p data-field=" họ tên "></p><p data-field="Mã số"></p></main>',
    });
    const rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(messages(rs.get('CHK-S4-03'))).toEqual([
      'SCR-01: trường thiếu: Thư điện tử',
      'SCR-01: trường thừa: Mã số',
    ]);
  });

  it('CHK-S4-04, CHK-S4-06 cần dữ liệu thu thập của commit nội dung hiện tại', async () => {
    const { snap } = await setup({}, (c) => screenshotFiles(c));
    const rs = byCheck(runGate(snap, ctx(), registry));
    expect(messages(rs.get('CHK-S4-04'))).toEqual(['Chưa có kết quả đo cho commit này (flows)']);
    expect(messages(rs.get('CHK-S4-06'))).toEqual(['Chưa có kết quả đo cho commit này (a11y)']);
  });

  it('CHK-S4-04: cạnh không bấm được và phần tĩnh (liên kết data-action, UC thiếu luồng)', async () => {
    const { snap } = await setup({ brokenLink: true }, (c) => ({
      ...screenshotFiles(c),
      ...collected(A11Y_KIND, c, cleanA11y(c)),
      ...collected(FLOWS_KIND, c, {
        ...passingFlows(c),
        flows: [
          {
            uc: 'UC-1.1',
            steps: 0,
            pass: false,
            edge: { from: 'SCR-01', to: 'SCR-02', action: 'Tra cứu' },
            message: 'Timeout 10000ms exceeded',
          },
        ],
      }),
    }));
    const rs = byCheck(runGate(snap, ctx(), registry));
    expect(messages(rs.get('CHK-S4-04'))).toEqual([
      'UC-1.1: SCR-01 không có liên kết «Tra cứu» tới SCR-02',
      'UC-1.1: không bấm được cạnh SCR-01 → SCR-02 «Tra cứu»',
    ]);
    expect(rs.get('CHK-S4-04')?.violations[0]).toMatchObject({
      code: 'UC-1.1',
      docId: 'docs/UIUX/flows.yaml',
    });
  });

  it('CHK-S4-05: tokens.css sửa tay, bộ quy chuẩn đổi sau khi duyệt (FR-S4-12)', async () => {
    const { t } = await setup();
    await t.write({
      'docs/UIUX/tokens.json': TOKENS_JSON.replace('#13699b', '#0e5682'),
    });
    const rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(messages(rs.get('CHK-S4-05'))).toEqual([
      'tokens.json đã đổi sau lần duyệt; bộ quy chuẩn về trạng thái chờ duyệt',
      'prototype/assets/tokens.css khác kết quả sinh từ tokens.json (không sửa tay; sinh lại)',
    ]);
  });

  it('CHK-S4-06: vi phạm serious, critical (BR-S4-24) và trang không mở được (ERR-S4-04)', async () => {
    const { snap } = await setup({}, (c) => ({
      ...screenshotFiles(c),
      ...collected(FLOWS_KIND, c, passingFlows(c)),
      ...collected(A11Y_KIND, c, {
        ...cleanA11y(c),
        violations: [
          {
            scr: 'SCR-01',
            state: 'default',
            rule: 'image-alt',
            impact: 'critical',
            element: 'img',
            commit: c,
          },
          {
            scr: 'SCR-01',
            state: 'error',
            rule: 'color-contrast',
            impact: 'serious',
            element: 'p',
            commit: c,
          },
          {
            scr: 'SCR-02',
            state: 'default',
            rule: 'region',
            impact: 'moderate',
            element: 'p',
            commit: c,
          },
        ],
        failed: [{ scr: 'SCR-02', state: 'empty', code: 'ERR-S4-04', message: 'timeout' }],
      }),
    }));
    const rs = byCheck(runGate(snap, ctx(), registry));
    expect(messages(rs.get('CHK-S4-06'))).toEqual([
      'SCR-01 (default): image-alt, phần tử img (critical)',
      'SCR-01 (error): color-contrast, phần tử p (serious)',
      'SCR-02 (empty): không mở được màn hình (ERR-S4-04): timeout',
    ]);
  });

  it('CHK-S4-07: nhận xét ở trạng thái Mới (BR-S4-06)', async () => {
    const { t } = await setup();
    await t.write({
      '.sdlc/stages/S4/comments.yaml': `items:
  - {id: 1, scr: SCR-01, content: "Đổi nhãn nút lưu", author: u1, at: "2026-11-30T09:00:00Z", status: fixed}
  - {id: 2, scr: SCR-02, content: "Thiếu cột ngày tạo", author: u1, at: "2026-11-30T09:10:00Z", status: new}
`,
    });
    const rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(rs.get('CHK-S4-07')?.violations).toEqual([
      {
        kind: 'rule',
        check: 'CHK-S4-07',
        docId: '.sdlc/stages/S4/comments.yaml',
        code: 'SCR-02',
        message: 'SCR-02: nhận xét số 2 chưa xử lý: Thiếu cột ngày tạo',
      },
    ]);
  });

  it('CHK-S4-08 (BR-S4-22): ảnh cũ sau khi sửa màn hình không được tính; thiếu kích thước; thiếu tệp ảnh', async () => {
    const { t, content } = await setup();
    const changed = await t.write({
      'docs/UIUX/prototype/SCR-01/default.html': (
        fixtureFiles()['docs/UIUX/prototype/SCR-01/default.html'] ?? ''
      ).replace('<h1>', '<h1 class="moi">'),
    });
    let rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(messages(rs.get('CHK-S4-08'))).toEqual([
      `SCR-01: ảnh ở kích thước dien-thoai chụp tại commit ${content.slice(0, 7)}, màn hình đã đổi ở commit ${changed.slice(0, 7)}; cần chụp lại`,
      `SCR-01: ảnh ở kích thước may-tinh chụp tại commit ${content.slice(0, 7)}, màn hình đã đổi ở commit ${changed.slice(0, 7)}; cần chụp lại`,
    ]);
    expect(rs.get('CHK-S4-08')?.value).toBe('2/4');
    // Chụp lại SCR-01 ở commit mới: SCR-02 vẫn tính theo commit cũ của nó.
    const shots = screenshotFiles(changed, ['SCR-01']);
    const INDEX = '.sdlc/stages/S4/screenshots/index.yaml';
    const old = screenshotFiles(content, ['SCR-02'])[INDEX] ?? '';
    await t.write({
      '.sdlc/stages/S4/screenshots/index.yaml':
        (shots[INDEX] ?? '') + old.slice(old.indexOf('screenshots:\n') + 'screenshots:\n'.length),
    });
    rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(rs.get('CHK-S4-08')).toMatchObject({ outcome: 'pass', value: '4/4' });
    // Dự án cấu hình 3 kích thước: thiếu một ảnh cho mỗi SCR.
    const project = {
      params: {
        ...defaultParams(),
        viewports: [
          ...defaultParams().viewports,
          { name: 'may-tinh-bang', width: 820, height: 1180 },
        ],
      },
    } as unknown as Project;
    rs = byCheck(runGate(await rebuild(t), ctx(2, { project }), registry));
    expect(messages(rs.get('CHK-S4-08'))).toEqual([
      'SCR-01: thiếu ảnh trạng thái mặc định ở kích thước may-tinh-bang',
      'SCR-02: thiếu ảnh trạng thái mặc định ở kích thước may-tinh-bang',
    ]);
    expect(rs.get('CHK-S4-09')?.value).toBe('33');
  });

  it('CHK-S4-10 (gắn cờ): thông báo lỗi lệch bảng ERR, mã ERR lạ, trạng thái lỗi không có data-err', async () => {
    const { t } = await setup();
    await t.write({
      'docs/UIUX/prototype/SCR-01/error.html':
        '<main data-scr="SCR-01" data-state="error"><span data-err="ERR-AB-01">Họ tên  trống</span><span data-err="ERR-XX-09">?</span><p data-field="Họ tên"></p></main>',
      'docs/UIUX/prototype/SCR-02/error.html': '<main data-scr="SCR-02" data-state="error"></main>',
    });
    const rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(rs.get('CHK-S4-10')).toMatchObject({ kind: 'flag', outcome: 'fail' });
    expect(messages(rs.get('CHK-S4-10'))).toEqual([
      'prototype/SCR-01/error.html: ERR-XX-09 không có trong bảng ERR của SRS',
      'prototype/SCR-01/error.html: thông báo của ERR-AB-01 là "Họ tên trống", bảng ERR ghi "Cần nhập họ tên"',
      'prototype/SCR-02/error.html: trạng thái lỗi không có thông báo ERR (data-err)',
    ]);
  });

  it('dữ liệu sai lược đồ: CHK không chạy được (loại Chặn)', async () => {
    const { t } = await setup();
    await t.write({ 'docs/UIUX/screens.yaml': 'screens:\n  - {scr: SCR-01}\n' });
    const rs = byCheck(runGate(await rebuild(t), ctx(), registry));
    expect(rs.get('CHK-S4-01')?.violations[0]?.message).toMatch(/^CHK không chạy được: ERR-TRC-01/);
  });
});

describe('dữ liệu của CHK đọc tại commit của ảnh chụp', () => {
  it('đọc đồng bộ và bất đồng bộ cho cùng kết quả; nạp trước thì CHK không đọc lại', async () => {
    const { snap } = await setup();
    const sync = readS4GateInputSync(snap.repo, snap.commit, srsTextsOf(snap));
    const loaded = await loadS4GateInput(snap);
    if (!sync.ok || !loaded.ok) throw new Error('đọc lỗi');
    expect(loaded.value.data).toEqual(sync.value.data);
    expect([...loaded.value.prototype]).toEqual([...sync.value.prototype]);
    expect([...loaded.value.lastTouch]).toEqual([...sync.value.lastTouch]);
    expect(s4GateInputOf(snap)).toBe(loaded.value);
  });

  it('commit gần nhất chạm thư mục của SCR hoặc tokens.json (mục 5.3)', () => {
    const h = (c: string) => c.repeat(40);
    const log = parseNameLog(
      `\x1e${h('c')}\n\ndocs/UIUX/prototype/SCR-02/default.html\n\x1e${h('b')}\n\ndocs/UIUX/tokens.json\n\x1e${h('a')}\n\ndocs/UIUX/prototype/SCR-01/default.html\ndocs/UIUX/prototype/SCR-02/default.html\n`,
    );
    expect(log.map((l) => l.commit[0])).toEqual(['c', 'b', 'a']);
    expect(lastTouchFrom(log)).toEqual(
      new Map([
        ['SCR-02', h('c')],
        ['SCR-01', h('b')],
      ]),
    );
  });
});

describe('gói giai đoạn 4 đăng ký với cổng 4', () => {
  it('11 CHK-S4 ở cổng 4, tầng SCR, hai hàm thu thập flows và a11y', () => {
    const pack = s4Pack();
    expect(pack.stage).toBe(4);
    expect(pack.docTypes).toEqual(['UIUX']);
    expect(pack.layers).toEqual(['SCR']);
    expect(pack.checks.map((c) => c.code)).toEqual(
      Array.from({ length: 11 }, (_, i) => `CHK-S4-${String(i + 1).padStart(2, '0')}`),
    );
    expect(pack.checks.every((c) => c.gates !== 'all' && c.gates.includes(4))).toBe(true);
    expect(pack.checks.filter((c) => c.needs).map((c) => [c.code, c.needs])).toEqual([
      ['CHK-S4-04', [FLOWS_KIND]],
      ['CHK-S4-06', [A11Y_KIND]],
    ]);
    expect(Object.keys(pack.collectors).sort()).toEqual([A11Y_KIND, FLOWS_KIND].sort());
  });
});

// ---------------------------------------------------------------- SDLC Studio so với verify.py

const hasPython = spawnSync('python3', ['--version']).status === 0;

/** Kết quả của `tools/uiux/verify.py`: số vi phạm và dòng chi tiết của từng CHK, dòng thống kê. */
function verifyBaseline(): {
  counts: Map<string, number>;
  items: Map<string, string[]>;
  stat: string;
} {
  const run = spawnSync('python3', ['tools/uiux/verify.py'], { cwd: ROOT, encoding: 'utf8' });
  const counts = new Map<string, number>();
  const items = new Map<string, string[]>();
  let cur = '';
  let stat = '';
  for (const line of run.stdout.split('\n')) {
    const m = /^\s+(CHK-S4-\d\d) \([^)]+\): (ĐẠT|(\d+) vi phạm)/.exec(line);
    if (m?.[1]) {
      cur = m[1];
      counts.set(cur, m[3] === undefined ? 0 : Number(m[3]));
      items.set(cur, []);
      continue;
    }
    const s = /CHK-S4-11 \(Thống kê\): (.*)$/.exec(line);
    if (s?.[1]) stat = s[1];
    const d = /^\s+- (.*)$/.exec(line);
    if (d?.[1] && cur) items.get(cur)?.push(d[1]);
  }
  return { counts, items, stat };
}

describe.skipIf(!hasPython)(
  'prototype của SDLC Studio: cùng kết quả với tools/uiux/verify.py',
  () => {
    let snap: GateSnapshot;
    let results: Map<string, CheckResult>;
    beforeAll(async () => {
      const repo = await openRepo(ROOT);
      if (!repo.ok) throw new Error('repo');
      const s = await buildGateSnapshot(repo.value, 'HEAD', 4);
      if (!s.ok) throw new Error(JSON.stringify(s.error));
      snap = s.value;
      // Pha 9: xét mọi SCR như verify.py.
      results = byCheck(runGate(snap, ctx(9), createRegistry(COR_CHECKS, S4_CHECKS)));
    });

    it('CHK-S4-01, 02, 03, 05 (phần quét giá trị), 10 và phần tĩnh của CHK-S4-04 có cùng số vi phạm', () => {
      const base = verifyBaseline();
      const approval = /chưa được Trưởng thiết kế duyệt|đổi sau lần duyệt/;
      const ours = new Map([
        ['CHK-S4-01', messages(results.get('CHK-S4-01'))],
        ['CHK-S4-02', messages(results.get('CHK-S4-02'))],
        ['CHK-S4-03', messages(results.get('CHK-S4-03'))],
        ['CHK-S4-04', flowStaticViolations(s4GateInputOf(snap), 9).map((v) => v.message)],
        ['CHK-S4-05', messages(results.get('CHK-S4-05')).filter((m) => !approval.test(m))],
        ['CHK-S4-10', messages(results.get('CHK-S4-10'))],
      ]);
      for (const [chk, list] of ours) expect(list.length, chk).toBe(base.counts.get(chk));
      // Vi phạm CHK-S4-03 của verify.py ghi tên trường viết thường: cùng SCR, cùng trường.
      const norm = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^\p{L}\p{N}-]+/gu, ' ')
          .trim();
      expect(ours.get('CHK-S4-03')?.map(norm)).toEqual(
        base.items.get('CHK-S4-03')?.map((s) => norm(s.replace(/\[|\]|'/g, ''))),
      );
      // CHK-S4-11 của verify.py: "<n> SCR, <n> thiết kế, <n> tệp màn hình, <n> luồng, <n> cạnh".
      const nums = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
      const value = results.get('CHK-S4-11')?.value ?? '';
      expect(nums(value).slice(0, 5)).toEqual(nums(base.stat));
    });

    it('kết quả gốc trên repo SDLC Studio (cổng 4, pha 9, chưa thu thập)', () => {
      const baseline = Object.fromEntries(
        [...results.values()]
          .filter((r) => r.check.startsWith('CHK-S4-'))
          .map((r) => [
            r.check,
            `${r.outcome}${r.value ? ` ${r.value}` : ''}: ${r.violations.length}`,
          ]),
      );
      expect(baseline).toEqual({
        'CHK-S4-01': 'pass: 0',
        'CHK-S4-02': 'pass: 0',
        'CHK-S4-03': 'fail: 1',
        'CHK-S4-04': 'fail: 1',
        'CHK-S4-05': 'fail: 1',
        'CHK-S4-06': 'fail: 1',
        'CHK-S4-07': 'pass: 0',
        'CHK-S4-08': 'fail 152/154: 2',
        'CHK-S4-09': 'pass 768: 0',
        'CHK-S4-10': 'pass: 0',
        'CHK-S4-11': expect.stringMatching(
          /^stat SCR 77; thiết kế 384; tệp màn hình 384; luồng 68; cạnh 108; ảnh 154; /,
        ),
      });
      expect(messages(results.get('CHK-S4-03'))).toEqual(['SCR-01: trường thiếu: Thư điện tử']);
      expect(messages(results.get('CHK-S4-05'))).toEqual([
        'Bộ quy chuẩn giao diện chưa được Trưởng thiết kế duyệt',
      ]);
      // SCR-03 không đổi ở commit 9246230 nên ảnh ghi commit đó không phải commit gần nhất của màn hình.
      expect(messages(results.get('CHK-S4-08'))).toEqual([
        expect.stringMatching(/^SCR-03: ảnh ở kích thước dien-thoai chụp tại commit 9246230/),
        expect.stringMatching(/^SCR-03: ảnh ở kích thước may-tinh chụp tại commit 9246230/),
      ]);
      expect([...results.keys()].filter((k) => k.startsWith('CHK-COR-'))).toHaveLength(11);
    });
  },
);
