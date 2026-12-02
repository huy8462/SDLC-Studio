/** CHK-S7 của cổng 7 (TSK-167; mục 8 của DDD-07). */
import {
  buildGateSnapshot,
  collectForGate,
  createRegistry,
  runGate,
  type CheckResult,
  type GateSnapshot,
} from '@sdlc-studio/core/gate';
import { FakeClock } from '@sdlc-studio/core/kernel';
import {
  defaultGates,
  defaultParams,
  ENVIRONMENTS_FILE,
  formatProject,
  PROJECT_FILE,
  type Project,
} from '@sdlc-studio/core/project';
import { createTempRepo, TEST_AUTHOR, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { ENVS } from './__fixtures__/repo.js';
import {
  goliveStatsText,
  perfNfrsOf,
  S7_CHECKS,
  S7_GOLIVE_KIND,
  SECRETS_RELEASE_KIND,
  submittedRelease,
  type GoliveCollected,
} from './checks.js';
import {
  CHECKLIST_KEYS,
  EVIDENCE_KEYS,
  type EvidencePack,
  type PerfResult,
  type Release,
  type ScanRun,
  type SecurityFinding,
} from './model.js';
import { s7Pack } from './pack.js';
import { EMPTY_S7_DATA, type S7Data } from './store.js';

const registry = createRegistry(S7_CHECKS);
const COMMIT = 'c'.repeat(40);
const B = 'b7';

const REL: Release = { code: 'REL-0.1.0', build: B, frCodes: ['FR-01'], status: 'planned' };

const finding = (id: number, over: Partial<SecurityFinding> = {}): SecurityFinding => ({
  id,
  description: `Phát hiện ${id}`,
  level: 'high',
  location: '/x',
  status: 'new',
  build: B,
  source: 'tool',
  ...over,
});

/** Dữ liệu đạt mọi CHK chặn với cổng 8 đã ký. */
const GOOD: S7Data = {
  ...EMPTY_S7_DATA,
  releases: [REL],
  scenarios: [{ nfr: 'NFR-09', script: 'nfr-09.js' } as S7Data['scenarios'][number]],
  perf: [
    {
      nfr: 'NFR-09',
      scenario: 'nfr-09.js',
      build: B,
      environment: 'SIT',
      sizing: '2 vCPU',
      metric: 'p95',
      comparator: 'lte',
      threshold: '500ms',
      measured: '410ms',
      passed: true,
      at: '2026-12-02T08:00:00Z',
    },
  ],
  permits: [
    {
      id: 1,
      targetSystem: 'SDLC-STUDIO',
      addresses: ['sit.example.vn'],
      startsAt: '2026-12-01T00:00:00Z',
      endsAt: '2026-12-10T00:00:00Z',
      includesProduction: false,
      grantedBy: 'Lan',
      file: 'permits/001-van-ban.pdf',
    },
  ],
  scans: [
    {
      id: 1,
      permit: 1,
      address: 'http://sit.example.vn:4700',
      tool: 'zap',
      requestedBy: 'an',
      requestedAt: '2026-12-02T01:00:00Z',
      outcome: 'completed',
      startedAt: '2026-12-02T01:00:00Z',
      endedAt: '2026-12-02T02:00:00Z',
      build: B,
    },
    {
      id: 2,
      address: 'https://studio.example.vn',
      tool: 'zap',
      requestedBy: 'an',
      requestedAt: '2026-12-02T03:00:00Z',
      outcome: 'refused',
      refusalCode: 'ERR-S7-04',
    },
  ],
  findings: [finding(1, { status: 'resolved' }), finding(2, { level: 'low' })],
  drills: [
    {
      seq: 1,
      build: B,
      environment: 'SIT',
      performedBy: 'vh',
      date: '2026-12-02',
      actualMinutes: 12,
      passed: true,
    },
  ],
  checklists: [
    {
      rel: REL.code,
      items: CHECKLIST_KEYS.filter((k) => k !== 'ops_docs').map((key) => ({ key, done: true })),
    } as unknown as S7Data['checklists'][number],
  ],
  evidence: [
    {
      rel: REL.code,
      components: EVIDENCE_KEYS.map((key) => ({ key, present: true })),
      commit: COMMIT,
    },
  ],
};

type Env = GoliveCollected['environments'][number];
const SIT = {
  name: 'SIT',
  kind: 'sit',
  address: 'http://sit.example.vn:4700',
  isProduction: false,
  usesSampleData: true,
} as Env;

function golive(data: Partial<S7Data> = {}, over: Partial<GoliveCollected> = {}): GoliveCollected {
  return {
    data: { ...GOOD, ...data },
    environments: [SIT],
    project: { code: 'SDLC-STUDIO', name: 'SDLC Studio' },
    gate8Signed: true,
    deferredDefects: [],
    perfNfrs: [],
    threats: [],
    mitigations: [],
    infraDiffs: [],
    ...over,
  };
}

function run(g: GoliveCollected, secrets: unknown = { hits: [] }): Map<string, CheckResult> {
  const collected = new Map([
    [S7_GOLIVE_KIND, { kind: S7_GOLIVE_KIND, commit: COMMIT, at: '', result: g }],
    [SECRETS_RELEASE_KIND, { kind: SECRETS_RELEASE_KIND, commit: COMMIT, at: '', result: secrets }],
  ]);
  const snap = { contentCommit: COMMIT, collected, docs: [] } as unknown as GateSnapshot;
  const rs = S7_CHECKS.map((c) => {
    const r = c.run(snap, { gate: 7 } as never);
    return [c.code, { check: c.code, kind: c.kind({} as never), ...r }] as const;
  });
  return new Map(rs as never);
}

const failing = (rs: Map<string, CheckResult>, kind = 'block') =>
  [...rs.values()].filter((r) => r.kind === kind && r.violations.length > 0).map((r) => r.check);

describe('CHK-S7', () => {
  it('dữ liệu đủ thì không CHK chặn hay gắn cờ nào vi phạm; CHK-S7-12 thống kê', () => {
    const rs = run(golive());
    expect(failing(rs)).toEqual([]);
    expect(failing(rs, 'flag')).toEqual([]);
    expect(rs.get('CHK-S7-12')?.value).toContain('lần quét 1, lần từ chối 1');
    expect(goliveStatsText(golive())).toContain('diễn tập rollback: 12 phút, đạt');
  });

  it('tiêu chí của kế hoạch: NFR không đạt chặn CHK-S7-02; phát hiện mức cao đang mở chặn CHK-S7-04', () => {
    const perf = [{ ...(GOOD.perf[0] as PerfResult), measured: '900ms', passed: false }];
    const rs = run(golive({ perf, findings: [finding(1), finding(2, { level: 'medium' })] }));
    expect(failing(rs)).toEqual(['CHK-S7-02', 'CHK-S7-04']);
    expect(rs.get('CHK-S7-02')?.violations[0]?.message).toContain('NFR-09');
    expect(failing(rs, 'flag')).toEqual(['CHK-S7-11']);
    // Phát hiện mức cao trên bản build cũ không chặn bản build nộp vào cổng.
    expect(failing(run(golive({ findings: [finding(1, { build: 'b6' })] })))).toEqual([]);
  });

  it('tiêu chí chấp nhận 5 của SRS-07: 1 NFR không đạt, 1 phát hiện mức cao mở, checklist còn 1 mục: đúng 3 vi phạm', () => {
    const perf = [{ ...(GOOD.perf[0] as PerfResult), measured: '900ms', passed: false }];
    const checklist = GOOD.checklists[0] as S7Data['checklists'][number];
    const items = checklist.items.map((i, n) => (n === 0 ? { ...i, done: false } : i));
    const rs = run(golive({ perf, findings: [finding(1)], checklists: [{ ...checklist, items }] }));
    expect(failing(rs)).toEqual(['CHK-S7-02', 'CHK-S7-04', 'CHK-S7-06']);
    expect(
      [...rs.values()].filter((r) => r.kind === 'block').flatMap((r) => r.violations),
    ).toHaveLength(3);
  });

  it('thiếu REL Dự kiến, thiếu kết quả đo, diễn tập, checklist, gói bằng chứng lệch commit', () => {
    expect(failing(run(golive({ releases: [] })))).toEqual([
      'CHK-S7-01',
      'CHK-S7-02',
      'CHK-S7-04',
      'CHK-S7-05',
      'CHK-S7-06',
      'CHK-S7-07',
    ]);
    const rs = run(
      golive(
        {
          perf: [],
          drills: [],
          evidence: [{ ...(GOOD.evidence[0] as EvidencePack), commit: 'd'.repeat(40) }],
        },
        { gate8Signed: false, perfNfrs: ['NFR-10'] },
      ),
    );
    expect(failing(rs)).toEqual(['CHK-S7-01', 'CHK-S7-05', 'CHK-S7-06', 'CHK-S7-07']);
    expect(rs.get('CHK-S7-01')?.violations.map((x) => x.code)).toEqual(['NFR-09', 'NFR-10']);
    expect(rs.get('CHK-S7-06')?.violations[0]?.message).toContain('ops_docs');
    expect(rs.get('CHK-S7-07')?.violations[0]?.message).toContain('hãy lập lại gói');
  });

  it('CHK-S7-03: quét ngoài phạm vi, ngoài thời hạn hoặc production không được phép', () => {
    const scan = GOOD.scans[0] as ScanRun;
    const rs = run(
      golive(
        {
          scans: [
            { ...scan, address: 'http://other.example.vn' },
            { ...scan, id: 3, endedAt: '2026-12-11T00:00:00Z' },
          ],
        },
        {
          environments: [
            SIT,
            {
              name: 'P',
              kind: 'production',
              address: 'http://other.example.vn',
              isProduction: true,
            } as Env,
          ],
        },
      ),
    );
    expect(rs.get('CHK-S7-03')?.violations.map((x) => x.message)).toEqual([
      'Lần quét số 1: http://other.example.vn ngoài phạm vi văn bản số 1',
      'Lần quét số 1: địa chỉ production mà văn bản số 1 không cho phép',
      'Lần quét số 3: văn bản số 1 hết hiệu lực lúc kết thúc (2026-12-11T00:00:00Z)',
    ]);
  });

  it('CHK-S7-08 bí mật; CHK-S7-09, 10, 11 gắn cờ; dữ liệu thu thập sai lược đồ thì CHK ném lỗi', () => {
    const rs = run(
      golive(
        {},
        {
          deferredDefects: ['DEF-003'],
          infraDiffs: [{ kind: 'rule', message: 'Thiếu cổng 443' }],
          threats: [
            {
              no: '1',
              threat: 'Lộ khóa',
              file: 'docs/TSD/TSD.vi.md',
              line: 3,
            } as GoliveCollected['threats'][number],
          ],
        },
      ),
      { hits: [{ rule: 'aws-key', file: 'docs/RELEASE/a.md', line: 2 }] },
    );
    expect(failing(rs)).toEqual(['CHK-S7-08']);
    expect(failing(rs, 'flag')).toEqual(['CHK-S7-09', 'CHK-S7-10', 'CHK-S7-11']);
    expect(() => run({ data: {} } as never)).toThrow(S7_GOLIVE_KIND);
  });

  it('hàm thuần: REL nộp vào cổng, NFR hiệu năng của SRS', () => {
    expect(
      submittedRelease([
        REL,
        { ...REL, code: 'REL-0.10.0', build: 'b10' },
        { ...REL, code: 'REL-0.9.0', status: 'deployed' },
      ])?.code,
    ).toBe('REL-0.10.0');
    const srs = [
      '| Mã | Yêu cầu | Loại |',
      '|---|---|---|',
      '| NFR-01 | p95 dưới 500 ms | Hiệu năng |',
      '| NFR-02 | Mã hóa | Bảo mật |',
    ].join('\n');
    expect(perfNfrsOf([srs])).toEqual(['NFR-01']);
    // CR-016: bảng không có cột Loại (SRS của SDLC-STUDIO): NFR về thời gian phản hồi P95 là hiệu năng.
    const noType = [
      '| Mã | Yêu cầu | Chỉ tiêu đo |',
      '|---|---|---|',
      '| NFR-09 | Thời gian phản hồi của màn hình xem | P95 tối đa 2 giây |',
      '| NFR-10 | Thời gian chạy kiểm tra truy vết | Tối đa 30 giây |',
      '| NFR-11 | Thông lượng | 50 yêu cầu mỗi giây |',
    ].join('\n');
    expect(perfNfrsOf([noType])).toEqual(['NFR-09', 'NFR-11']);
  });
});

describe('gói giai đoạn 7 với bộ máy cổng', () => {
  let t: TempRepo | undefined;
  afterEach(() => t?.dispose());

  it('hàm thu thập chạy trên repo thật: chưa có REL Dự kiến thì các CHK cần bản build chặn', async () => {
    t = await createTempRepo();
    const project: Project = {
      schemaVersion: 1,
      code: 'SDLC-STUDIO',
      name: 'SDLC Studio',
      description: 'Dự án mẫu',
      riskLevel: 'medium',
      domainPack: 'default',
      domainPackVersion: '0.1',
      sourceLanguage: 'vi',
      mainBranch: 'main',
      currentPhase: 1,
      createdAt: '2026-11-29T12:00:00Z',
      gates: defaultGates(),
      agentModels: [],
      params: defaultParams(),
    };
    await t.write({
      [PROJECT_FILE]: formatProject(project),
      [ENVIRONMENTS_FILE]: ENVS,
      'docs/SRS/SRS-00.vi.md': [
        '---',
        'sdlc: 1',
        'id: SRS-00',
        'type: SRS',
        'stage: 2',
        'title: SRS',
        'language: vi',
        'version: "0.1"',
        '---',
        '# SRS',
        '',
        '| Mã | Yêu cầu | Nhóm |',
        '|---|---|---|',
        '| NFR-09 | p95 | Hiệu năng |',
        '',
      ].join('\n'),
      'docs/RELEASE/ghi-chu.vi.md':
        '---\nsdlc: 1\nid: REL-NOTE\ntype: RELEASE\nstage: 7\ntitle: Ghi chú\nlanguage: vi\nversion: "0.1"\n---\n# Ghi chú\n',
    });
    const pack = s7Pack();
    expect(pack.layers).toEqual(['REL']);
    const clock = new FakeClock('2026-12-02T08:00:00Z');
    const c = await collectForGate(t.repo, 7, registry, pack.collectors, TEST_AUTHOR, { clock });
    expect(c.ok, JSON.stringify(!c.ok && c.error)).toBe(true);
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 7);
    if (!snap.ok) throw new Error(JSON.stringify(snap.error));
    const rs = runGate(
      snap.value,
      { gate: 7, currentPhase: 1, project, domain: {}, layers: pack.layers },
      registry,
    );
    const byCode = new Map(rs.map((r) => [r.check, r]));
    expect(byCode.get('CHK-S7-01')?.violations[0]?.message).toContain('chưa có REL');
    expect(byCode.get('CHK-S7-03')?.violations).toEqual([]);
    expect(byCode.get('CHK-S7-12')?.value).toContain('NFR hiệu năng 1, đã đo 0');

    // CR-016: REL ghi sau lần sửa tài liệu cuối (commit nội dung không đổi) vẫn được thu thập.
    await t.write({
      '.sdlc/stages/S7/releases/REL-0.1.0.yaml':
        'code: REL-0.1.0\nbuild: b7\nfrCodes:\n  - FR-01\nstatus: planned\n',
    });
    const again = await collectForGate(t.repo, 7, registry, pack.collectors, TEST_AUTHOR, {
      clock,
    });
    expect(again.ok).toBe(true);
    const snap2 = await buildGateSnapshot(t.repo, 'HEAD', 7);
    if (!snap2.ok) throw new Error(JSON.stringify(snap2.error));
    expect(snap2.value.contentCommit).toBe(snap.value.contentCommit);
    const rs2 = runGate(
      snap2.value,
      { gate: 7, currentPhase: 1, project, domain: {}, layers: pack.layers },
      registry,
    );
    const chk01 = rs2.find((r) => r.check === 'CHK-S7-01');
    expect(chk01?.violations.map((x) => x.message)).toEqual([
      'NFR-09: chưa có kịch bản tải trong scenarios.yaml',
    ]);
  });
});
