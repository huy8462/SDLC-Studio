/** Đo hiệu năng theo NFR (TSK-161; mục 5.2 của DDD-07): công cụ tải giả. */
import { gitText } from '@sdlc-studio/core/git';
import { FakeClock } from '@sdlc-studio/core/kernel';
import { ENVIRONMENTS_FILE, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { TOOLS_FILE, type LoadInput, type LoadRun, type runLoad } from '@sdlc-studio/core/tools';
import { afterEach, describe, expect, it } from 'vitest';

import { chooseScenarios, listPerfResults, runPerfTest } from './perf.js';
import { readS7Data, SCENARIOS_FILE } from './store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const writer: Actor = {
  userId: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles: ['author'],
  signRoles: [],
};
const viewer: Actor = { ...writer, userId: 'lan', roles: ['viewer'] };

const ENVS = `environments:
  - name: Hiệu năng
    kind: performance
    address: http://127.0.0.1:4700
    isProduction: false
    usesSampleData: true
    sizing: 1 máy, 4 nhân, 16 GB
  - name: Production
    kind: production
    address: https://studio.vidu.test
    isProduction: true
    usesSampleData: false
  - name: Chưa có địa chỉ
    kind: dev
    isProduction: false
    usesSampleData: false
`;
const TOOLS = `tools:
  - checkType: load_test
    tool: k6
    command: [k6, run, --summary-export, '{report}', '{script}']
    cwd: .
    timeoutSeconds: 600
    resultMode: exit_code
`;
const SCENARIOS = `scenarios:
  - nfr: NFR-09
    script: NFR-09.js
    targetLoad: 20
    durationSeconds: 60
    metric: http_req_duration.p(95)
    comparator: lte
    threshold: '2000'
    unit: ms
  - nfr: NFR-10
    script: NFR-10.js
    targetLoad: 5
    durationSeconds: 30
    metric: http_reqs.rate
    comparator: gte
    threshold: '50'
    unit: yêu cầu/giây
`;

async function fixture(files: Record<string, string> = {}) {
  const t = await createTempRepo();
  repos.push(t);
  await t.write({
    [ENVIRONMENTS_FILE]: ENVS,
    [TOOLS_FILE]: TOOLS,
    [SCENARIOS_FILE]: SCENARIOS,
    ...files,
  });
  const ctx = { clock: new FakeClock('2026-12-02T10:00:00Z'), commitOptions: {} } as never;
  const opened = { ref: { code: 'DEMO' }, repo: t.repo } as unknown as OpenedProject;
  return { t, ctx, opened };
}

/** Công cụ tải giả: giá trị đo theo NFR của kịch bản. */
const fakeLoad =
  (values: Record<string, number | undefined>, calls: LoadInput[] = []): typeof runLoad =>
  async (_config, input): Promise<LoadRun> => {
    calls.push(input);
    const nfr = /(NFR-\d+)\.js$/.exec(input.script)?.[1] ?? '';
    const v = values[nfr];
    return v === undefined
      ? { tool: 'k6', outcome: 'not_run', reason: 'Không tìm thấy lệnh k6', durationMs: 1 }
      : {
          tool: 'k6',
          outcome: 'measured',
          measured: String(v),
          summary: `{"metrics":{"x":${v}}}`,
          durationMs: 1,
        };
  };

describe('runPerfTest (TSK-161; FR-S7-04, FR-S7-05, BR-S7-23)', () => {
  it('đo từng kịch bản, ghi PerfResult kèm bản build, môi trường, cấu hình, kết quả thô, một commit', async () => {
    const { t, ctx, opened } = await fixture();
    const calls: LoadInput[] = [];
    const r = await runPerfTest(
      ctx,
      opened,
      writer,
      { build: 'd114372', environment: 'Hiệu năng' },
      { runLoad: fakeLoad({ 'NFR-09': 1800, 'NFR-10': 40.5 }, calls) },
    );
    expect(r.ok, JSON.stringify(!r.ok && r.error)).toBe(true);
    if (!r.ok) return;
    expect(r.value.map((x) => [x.nfr, x.measured, x.passed])).toEqual([
      ['NFR-09', '1800', true],
      ['NFR-10', '40.5', false],
    ]);
    expect(r.value[0]).toMatchObject({
      scenario: 'docs/RELEASE/perf/NFR-09.js',
      build: 'd114372',
      environment: 'Hiệu năng',
      sizing: '1 máy, 4 nhân, 16 GB',
      comparator: 'lte',
      threshold: '2000',
      at: '2026-12-02T10:00:00Z',
    });
    expect(calls[0]).toEqual({
      script: 'docs/RELEASE/perf/NFR-09.js',
      baseUrl: 'http://127.0.0.1:4700',
      vus: 20,
      durationSeconds: 60,
      metric: 'http_req_duration.p(95)',
    });
    const read = await readS7Data(t.repo, 'HEAD');
    expect(read.ok && read.value.data.perf).toEqual(r.value);
    const files = await gitText(t.repo.root, ['show', '--name-only', '--format=', 'HEAD']);
    const changed = files.ok ? files.value.split('\n') : [];
    expect(changed.filter((f) => f.includes('/perf/raw/'))).toHaveLength(2);
    // Lần đo sau cùng bản build ghi thêm vào cùng tệp.
    const again = await runPerfTest(
      ctx,
      opened,
      writer,
      { build: 'd114372', environment: 'Hiệu năng', nfrs: ['NFR-10'] },
      { runLoad: fakeLoad({ 'NFR-10': 55 }) },
    );
    expect(again.ok && again.value.map((x) => x.passed)).toEqual([true]);
    const listed = await listPerfResults(opened, viewer, 'd114372');
    expect(listed.ok && listed.value.map((x) => x.nfr)).toEqual(['NFR-09', 'NFR-10', 'NFR-10']);
    const other = await listPerfResults(opened, viewer, 'khac');
    expect(other.ok && other.value).toEqual([]);
  });

  it('môi trường production bị từ chối ERR-S7-06 trước khi gọi công cụ', async () => {
    const { ctx, opened } = await fixture();
    const calls: LoadInput[] = [];
    const r = await runPerfTest(
      ctx,
      opened,
      writer,
      { build: 'd114372', environment: 'Production' },
      { runLoad: fakeLoad({ 'NFR-09': 1 }, calls) },
    );
    expect(!r.ok && r.error).toEqual({
      code: 'ERR-S7-06',
      params: { environment: 'Production', reason: 'production' },
    });
    expect(calls).toEqual([]);
  });

  it('công cụ chưa cấu hình: ERR-S7-06; công cụ không chạy được: kết quả đo được vẫn ghi', async () => {
    const none = await fixture({ [TOOLS_FILE]: 'tools: []\n' });
    const r = await runPerfTest(none.ctx, none.opened, writer, {
      build: 'd114372',
      environment: 'Hiệu năng',
    });
    expect(!r.ok && r.error.code).toBe('ERR-S7-06');
    const { t, ctx, opened } = await fixture();
    const half = await runPerfTest(
      ctx,
      opened,
      writer,
      { build: 'd114372', environment: 'Hiệu năng' },
      { runLoad: fakeLoad({ 'NFR-09': 1500 }) },
    );
    expect(!half.ok && half.error).toMatchObject({
      code: 'ERR-S7-06',
      params: { tool: 'k6', nfr: 'NFR-10', saved: 1 },
    });
    const read = await readS7Data(t.repo, 'HEAD');
    expect(read.ok && read.value.data.perf.map((p) => p.nfr)).toEqual(['NFR-09']);
  });

  it('kiểm đầu vào và quyền', async () => {
    const { ctx, opened } = await fixture();
    const run = (actor: Actor, body: object) =>
      runPerfTest(ctx, opened, actor, body, { runLoad: fakeLoad({}) });
    const code = (r: Awaited<ReturnType<typeof run>>) => (r.ok ? 'ok' : r.error.code);
    expect(code(await run(viewer, { build: 'b1', environment: 'Hiệu năng' }))).toBe('ERR-PRJ-05');
    expect(code(await run(writer, { build: 'có dấu cách', environment: 'Hiệu năng' }))).toBe(
      'SYS-02',
    );
    expect(code(await run(writer, { build: 'b1', environment: 'Không có' }))).toBe('SYS-02');
    expect(code(await run(writer, { build: 'b1', environment: 'Chưa có địa chỉ' }))).toBe('SYS-02');
    expect(
      code(await run(writer, { build: 'b1', environment: 'Hiệu năng', nfrs: ['NFR-99'] })),
    ).toBe('SYS-02');
  });

  it('chọn kịch bản theo NFR', () => {
    const all = [{ nfr: 'NFR-09' }, { nfr: 'NFR-10' }] as never;
    expect(chooseScenarios(all, undefined).ok).toBe(true);
    expect(chooseScenarios([], undefined).ok).toBe(false);
    expect(chooseScenarios(all, 'NFR-09').ok).toBe(false);
    const one = chooseScenarios(all, ['NFR-10']);
    expect(one.ok && one.value).toEqual([{ nfr: 'NFR-10' }]);
  });
});
