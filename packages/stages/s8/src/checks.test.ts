/** CHK-S8 của cổng 8 (TSK-174; mục 8 của DDD-08). */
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
  formatProject,
  PROJECT_FILE,
  type Project,
} from '@sdlc-studio/core/project';
import { TEST_AUTHOR, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  OPS_DOC,
  OPS_PATH,
  SRS_DOC,
  SRS_PATH,
  UG_DOC,
  UG_PATH,
  release,
  s8Fixture,
} from './__fixtures__/repo.js';
import {
  opsDocParts,
  S8_CHECKS,
  S8_DOCS_KIND,
  s8StatsText,
  stepsNeedingShots,
  type S8Collected,
} from './checks.js';
import type { GuideShot } from './model.js';
import { parseOpsItems } from './ops.js';
import { s8Pack } from './pack.js';
import { parseUgItems } from './ug.js';

const registry = createRegistry(S8_CHECKS);
const COMMIT = 'c'.repeat(40);
const REL = { code: 'REL-0.1.0', build: 'b1', frCodes: ['FR-01'], status: 'planned' as const };
const ug = parseUgItems(UG_PATH, UG_DOC);
const opsItems = parseOpsItems(OPS_PATH, OPS_DOC).map((o) =>
  o.kind === 'operation' ? { ...o, trialState: 'passed' as const } : o,
);
const shot = (step: number, uiLanguage: 'vi' | 'en'): GuideShot => ({
  scr: step === 1 ? 'SCR-01' : 'SCR-02',
  viewport: '1440x900',
  file: `docs/UG/images/REL-0.1.0/${uiLanguage}/UG-01-${step}.png`,
  takenAt: '2026-12-02T10:00:00Z',
  build: 'b1',
  uiLanguage,
  ug: 'UG-01',
  step,
  environment: 'SIT',
  rel: 'REL-0.1.0',
});

function collected(over: Partial<S8Collected> = {}): S8Collected {
  return {
    coverage: { missingScreens: [], missingErrors: [], errorHelp: [], itemIssues: [] },
    ops: opsItems,
    alerts: [
      { name: 'Máy chủ dừng', meaning: 'm', level: 'critical', emitter: 'e', ops: 'OPS-01' },
    ],
    opsDocs: [opsDocParts(OPS_PATH, OPS_DOC)],
    ugItems: ug,
    languages: ['vi', 'en'],
    release: REL,
    firstRelease: true,
    updates: [],
    screenshots: [shot(1, 'vi'), shot(2, 'vi'), shot(1, 'en'), shot(2, 'en')],
    failures: [],
    imageFiles: [
      'docs/UG/images/REL-0.1.0/vi/UG-01-1.png',
      'docs/UG/images/REL-0.1.0/vi/UG-01-2.png',
    ],
    releaseNotes: { vi: [], en: [] },
    ...over,
  };
}

function run(c: S8Collected): Map<string, CheckResult> {
  const map = new Map([[S8_DOCS_KIND, { kind: S8_DOCS_KIND, commit: COMMIT, at: '', result: c }]]);
  const snap = { contentCommit: COMMIT, collected: map, docs: [] } as unknown as GateSnapshot;
  return new Map(
    S8_CHECKS.map((d) => {
      const r = d.run(snap, { gate: 8 } as never);
      return [d.code, { check: d.code, kind: d.kind({} as never), ...r }] as never;
    }),
  );
}

const failing = (rs: Map<string, CheckResult>) =>
  [...rs.values()].filter((r) => r.kind === 'block' && r.violations.length > 0).map((r) => r.check);

describe('CHK-S8', () => {
  it('dữ liệu đủ thì không CHK chặn nào vi phạm; CHK-S8-08 đến 10 thống kê', () => {
    const rs = run(collected());
    expect(failing(rs)).toEqual([]);
    expect(rs.get('CHK-S8-08')?.value).toBe('1');
    expect(rs.get('CHK-S8-09')?.value).toBe('2');
    expect(rs.get('CHK-S8-10')?.value).toBe(s8StatsText(collected()));
    expect(rs.get('CHK-S8-10')?.value).toBe(
      'mục OPS: thao tác 1, tham khảo 1; chạy thử còn hiệu lực 1; mục UG 1; ảnh theo ngôn ngữ: vi 2, en 2; ' +
        'mục cần cập nhật: chờ 0, đã cập nhật 0, không cần đổi 0',
    );
  });

  it('thiếu ảnh tiếng Anh của một bước chặn CHK-S8-04; bước lỗi cũng chặn', () => {
    const rs = run(collected({ screenshots: [shot(1, 'vi'), shot(2, 'vi'), shot(1, 'en')] }));
    expect(failing(rs)).toEqual(['CHK-S8-04']);
    expect(rs.get('CHK-S8-04')?.violations.map((v) => v.message)).toEqual([
      'UG-01 bước 2: thiếu ảnh ngôn ngữ en trên bản build b1',
    ]);
    const fail = run(
      collected({
        failures: [{ ug: 'UG-01', step: 1, build: 'b1', uiLanguage: 'en', error: 'ERR-S8-05: x' }],
      }),
    );
    expect(fail.get('CHK-S8-04')?.violations[0]?.message).toContain(
      'không chụp được ở ngôn ngữ en',
    );
  });

  it('tiêu chí chấp nhận 4 của SRS-08: 1 SCR thiếu UG, 1 cảnh báo thiếu bước xử lý, 1 ảnh của SCR đã đổi từ bản build cũ: đúng 3 vi phạm', () => {
    const rs = run(
      collected({
        coverage: { missingScreens: ['SCR-03'], missingErrors: [], errorHelp: [], itemIssues: [] },
        alerts: [{ name: 'Đầy đĩa', meaning: 'm', level: 'warning', emitter: 'e' }],
        firstRelease: false,
        updates: [
          {
            rel: 'REL-0.1.0',
            target: 'UG-01',
            cause: ['SCR-02'],
            status: 'pending',
            baseHash: 'h',
          },
        ],
        screenshots: [
          shot(1, 'vi'),
          { ...shot(2, 'vi'), build: 'b0' },
          shot(1, 'en'),
          shot(2, 'en'),
        ],
      }),
    );
    expect(failing(rs)).toEqual(['CHK-S8-01', 'CHK-S8-03', 'CHK-S8-04']);
    expect(
      [...rs.values()].filter((r) => r.kind === 'block').flatMap((r) => r.violations),
    ).toHaveLength(3);
  });

  it('tiêu chí chấp nhận 8 của SRS-08: release notes thiếu 1 DEF của REL: CHK-S8-06 đúng 1 vi phạm', () => {
    const rs = run(collected({ releaseNotes: { vi: ['DEF-P4-001'], en: [] } }));
    expect(failing(rs)).toEqual(['CHK-S8-06']);
    expect(rs.get('CHK-S8-06')?.violations).toHaveLength(1);
  });

  it('REL sau REL đầu: chỉ bước có SCR đã đổi cần ảnh mới', () => {
    const c = collected({
      firstRelease: false,
      updates: [
        { rel: 'REL-0.1.0', target: 'UG-01', cause: ['SCR-02'], status: 'pending', baseHash: 'h' },
      ],
    });
    expect(stepsNeedingShots(c).map((s) => s.step.no)).toEqual([2]);
  });

  it('kết quả chạy thử đã lệch mã băm chặn CHK-S8-05', () => {
    const stale = opsItems.map((o) =>
      o.kind === 'operation' ? { ...o, trialState: 'rerun_needed' as const } : o,
    );
    const rs = run(collected({ ops: stale }));
    expect(failing(rs)).toEqual(['CHK-S8-05']);
    expect(rs.get('CHK-S8-05')?.violations[0]?.message).toContain('đã lệch mã băm');
  });

  it('cảnh báo chưa gắn mục OPS (CHK-S8-03), release notes thiếu mã (CHK-S8-06), mục chỉ chữ mẫu (CHK-S8-07)', () => {
    const rs = run(
      collected({
        alerts: [{ name: 'Đầy đĩa', meaning: 'm', level: 'warning', emitter: 'e' }],
        releaseNotes: { vi: ['FR-01'], en: null },
        opsDocs: [
          opsDocParts(
            OPS_PATH,
            OPS_DOC.replace('Sao lưu hằng ngày.', '> Hướng dẫn: lịch sao lưu.'),
          ),
        ],
        coverage: {
          missingScreens: ['SCR-03'],
          missingErrors: ['ERR-A-02'],
          errorHelp: [],
          itemIssues: [],
        },
      }),
    );
    expect(failing(rs)).toEqual(['CHK-S8-01', 'CHK-S8-02', 'CHK-S8-03', 'CHK-S8-06', 'CHK-S8-07']);
    expect(rs.get('CHK-S8-06')?.violations.map((v) => v.message)).toEqual([
      'REL-0.1.0 (vi): release notes chưa nêu FR-01',
      'REL-0.1.0: chưa có release notes ngôn ngữ en',
    ]);
    expect(rs.get('CHK-S8-07')?.violations.map((v) => v.message)).toEqual([
      'Mục "Sao lưu và phục hồi" chỉ có chữ mẫu',
    ]);
  });
});

describe('hàm thu thập s8-docs', () => {
  const repos: TempRepo[] = [];
  afterEach(() => {
    for (const r of repos.splice(0)) r.dispose();
  });

  it('chạy trên repo thật: độ phủ, chạy thử, release notes của REL gần nhất', async () => {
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
    const { t } = await s8Fixture(repos, {
      [PROJECT_FILE]: formatProject(project),
      [SRS_PATH]: SRS_DOC,
      [UG_PATH]: UG_DOC,
      [OPS_PATH]: OPS_DOC,
      '.sdlc/stages/S7/releases/REL-0.1.0.yaml': release('REL-0.1.0', 'b1', ['FR-01']),
      'docs/OPS/release-notes/REL-0.1.0.vi.md':
        '---\nsdlc: 1\nid: OPS-RN-010\ntype: OPS\nstage: 8\ntitle: Release notes\nlanguage: vi\nversion: "0.1"\n---\n# RN\n\nFR-01\n',
    });
    const pack = s8Pack();
    expect(pack.layers).toEqual(['OPS', 'UG']);
    const c = await collectForGate(t.repo, 8, registry, pack.collectors, TEST_AUTHOR, {
      clock: new FakeClock('2026-12-02T08:00:00Z'),
    });
    expect(c.ok, JSON.stringify(!c.ok && c.error)).toBe(true);
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 8);
    if (!snap.ok) throw new Error(JSON.stringify(snap.error));
    const rs = runGate(
      snap.value,
      { gate: 8, currentPhase: 1, project, domain: {}, layers: pack.layers },
      registry,
    );
    const byCode = new Map(rs.map((r) => [r.check, r]));
    expect(byCode.get('CHK-S8-01')?.violations.map((v) => v.code)).toEqual(['SCR-03']);
    expect(byCode.get('CHK-S8-05')?.violations[0]?.message).toBe('OPS-01: chưa chạy thử');
    expect(byCode.get('CHK-S8-06')?.violations.map((v) => v.message)).toEqual([
      'REL-0.1.0: chưa có release notes ngôn ngữ en',
    ]);
    expect(byCode.get('CHK-S8-08')?.value).toBe('1');

    // CR-016: REL tạo sau lần sửa tài liệu cuối vẫn được thu thập (trạng thái đọc ở đầu nhánh).
    await t.write({
      '.sdlc/stages/S7/releases/REL-0.2.0.yaml': release('REL-0.2.0', 'b2', ['FR-01']),
    });
    const again = await collectForGate(t.repo, 8, registry, pack.collectors, TEST_AUTHOR, {
      clock: new FakeClock('2026-12-02T09:00:00Z'),
    });
    expect(again.ok).toBe(true);
    const snap2 = await buildGateSnapshot(t.repo, 'HEAD', 8);
    if (!snap2.ok) throw new Error(JSON.stringify(snap2.error));
    expect(snap2.value.contentCommit).toBe(snap.value.contentCommit);
    const rs2 = runGate(
      snap2.value,
      { gate: 8, currentPhase: 1, project, domain: {}, layers: pack.layers },
      registry,
    );
    expect(rs2.find((r) => r.check === 'CHK-S8-06')?.violations.map((x) => x.message)).toContain(
      'REL-0.2.0: chưa có release notes ngôn ngữ vi',
    );
  });
});
