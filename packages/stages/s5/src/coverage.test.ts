/** Bảng phủ thiết kế (TSK-121; BR-S5-26, BR-S5-27): mô hình nhỏ và bốn đợt của SDLC-Studio. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { createTempRepo } from '@sdlc-studio/core/testing';
import type { Index } from '@sdlc-studio/core/trace';
import { describe, expect, it } from 'vitest';

import {
  coveragePercent,
  designItems,
  designKind,
  designModel,
  expandCodes,
  planCoverage,
  planPhase,
  sizeWarnings,
} from './coverage.js';
import type { Task, WorkPlan } from './model.js';
import { s5DataFrom } from './store.js';

const code = (c: string, type: string, phase?: number) => ({
  code: c,
  type,
  docId: 'SRS-01',
  language: 'vi' as const,
  sectionId: '1',
  line: 1,
  status: 'active' as const,
  ...(phase === undefined ? {} : { phase }),
});
const link = (from: string, to: string) => ({
  from,
  to,
  docId: 'SRS-01',
  line: 1,
  direction: 'down' as const,
});

const INDEX: Index = {
  commit: 'c',
  sourceLanguage: 'vi',
  codes: [
    code('FR-A-01', 'FR', 0),
    code('FR-A-02', 'FR', 1),
    code('SCR-01', 'SCR', 0),
    code('SCR-02', 'SCR'),
    code('API-01', 'API'),
  ],
  refs: [],
  links: [link('SCR-02', 'FR-A-02'), link('FR-A-01', 'API-01')],
};
const ENTITIES = {
  entities: [
    { name: 'Item', fields: [{ name: 'tags', type: 'list:Tag' }] },
    { name: 'Tag', fields: [{ name: 'name', type: 'string' }] },
    { name: 'Report', fields: [] },
    { name: 'AuditLine', fields: [] },
  ],
};
const ENDPOINTS = {
  endpoints: [
    { operation: 'getItem', fr: 'FR-A-01', input: '', output: 'Item' },
    // FR đầu tiên có pha quyết định pha của điểm cuối.
    { operation: 'runReport', fr: 'FR-A-02, FR-A-01', input: '{from:date}', output: 'Report' },
    { operation: 'ping', fr: '', output: '{ok:boolean!}' },
  ],
};
const model = designModel(INDEX, ENTITIES, ENDPOINTS);

const task = (over: Partial<Task> & Pick<Task, 'code' | 'batch'>): Task => ({
  description: 'TSK',
  layer: 'backend',
  cmp: 'CMP-01',
  frCodes: ['FR-A-01'],
  doneCriteria: 'Xong',
  needsReview: false,
  status: 'ready',
  returnCount: 0,
  ...over,
});
const P0 = { batch: 'P0', frCodes: ['FR-A-01'] };
const P1 = { batch: 'P1', frCodes: ['FR-A-02'] };

describe('bảng phủ thiết kế (TSK-121)', () => {
  it('mô hình: pha của FR, điểm cuối, SCR, API; thực thể theo kiểu một mức; loại của designRefs', () => {
    expect(expandCodes('FR-A-01..03, FR-B-07')).toEqual([
      'FR-A-01',
      'FR-A-02',
      'FR-A-03',
      'FR-B-07',
    ]);
    expect(model.endpoints.map((e) => [e.op, e.phase, [...e.entities]])).toEqual([
      ['getItem', 0, ['Item', 'Tag']],
      ['runReport', 1, ['Report']],
      ['ping', 0, []],
    ]);
    expect([...model.unreferenced]).toEqual(['AuditLine']);
    expect([...model.screens]).toEqual([
      ['SCR-01', 0],
      ['SCR-02', 1],
    ]);
    expect([...model.integrations]).toEqual([['API-01', 0]]);
    expect(['Tag', 'ping', 'SCR-02', 'API-01', 'X'].map((r) => designKind(model, r))).toEqual([
      'entity',
      'endpoint',
      'screen',
      'integration',
      undefined,
    ]);
    expect(planPhase(P1, model)).toBe(1);
    expect(planPhase({ frCodes: ['FR-KHAC-01'] }, model)).toBeUndefined();
  });

  it('tập mục của đợt; thực thể không qua điểm cuối tính vào đợt có TSK khai báo', () => {
    const tasks = [task({ code: 'TSK-001', batch: 'P0', designRefs: ['AuditLine'] })];
    expect(designItems(P0, tasks, model).map((i) => `${i.kind}:${i.ref}`)).toEqual([
      'entity:AuditLine',
      'entity:Item',
      'entity:Tag',
      'endpoint:getItem',
      'endpoint:ping',
      'screen:SCR-01',
      'integration:API-01',
    ]);
    expect(designItems(P1, tasks, model).map((i) => i.ref)).toEqual([
      'Report',
      'runReport',
      'SCR-02',
    ]);
    expect(designItems({ batch: 'P9', frCodes: [] }, tasks, model)).toEqual([]);
  });

  it('phủ bởi TSK của đợt, TSK Đã nhận của đợt khác, hoặc mục để lại; làm tròn 1 chữ số', () => {
    const tasks = [
      task({ code: 'TSK-001', batch: 'P1', designRefs: ['runReport'] }),
      // Bị gộp: không tính.
      task({ code: 'TSK-002', batch: 'P1', designRefs: ['Report'], status: 'not_applicable' }),
      // Đợt khác nhưng chưa nhận: không tính.
      task({ code: 'TSK-003', batch: 'P0', designRefs: ['Report'] }),
      task({ code: 'TSK-004', batch: 'P2', designRefs: ['Report'], status: 'accepted' }),
    ];
    const c = planCoverage({ ...P1, deferred: [] }, tasks, model);
    expect(c.rows).toEqual([
      { kind: 'entity', ref: 'Report', tasks: [], earlier: ['TSK-004'], covered: true },
      { kind: 'endpoint', ref: 'runReport', tasks: ['TSK-001'], earlier: [], covered: true },
      { kind: 'screen', ref: 'SCR-02', tasks: [], earlier: [], covered: false },
    ]);
    expect([c.covered, c.total, c.coveragePercent]).toEqual([2, 3, 66.7]);
    const deferred = planCoverage(
      { ...P1, deferred: [{ ref: 'SCR-02', reason: 'Để sang pha sau' }] },
      tasks,
      model,
    );
    expect(deferred.rows[2]).toMatchObject({ deferred: 'Để sang pha sau', covered: true });
    expect(deferred.coveragePercent).toBe(100);
    expect(coveragePercent(0, 0)).toBe(100);
    expect(coveragePercent(2, 3)).toBe(66.7);
    expect(coveragePercent(1, 8)).toBe(12.5);
  });

  it('DEF-P4-005: còn mục chưa phủ thì tỷ lệ không làm tròn lên 100', () => {
    expect(coveragePercent(1999, 2000)).toBe(99.9);
    expect(coveragePercent(19999, 20000)).toBe(99.9);
    expect(coveragePercent(2000, 2000)).toBe(100);
  });

  it('cảnh báo cỡ TSK: hơn 10 bước hoặc hơn 15 tệp khác nhau (BR-S5-27)', () => {
    const step = (order: number, files: string[]) => ({
      order,
      action: 'Làm',
      files,
      verify: 'Đạt',
    });
    const tasks = [
      task({
        code: 'TSK-001',
        batch: 'P0',
        steps: Array.from({ length: 11 }, (_, i) => step(i + 1, ['a.ts'])),
      }),
      task({
        code: 'TSK-002',
        batch: 'P0',
        steps: [
          step(
            1,
            Array.from({ length: 16 }, (_, i) => `f${i}.ts`),
          ),
        ],
      }),
      task({
        code: 'TSK-003',
        batch: 'P0',
        steps: Array.from({ length: 10 }, (_, i) => step(i + 1, [`f${i}.ts`, 'a.ts'])),
      }),
    ];
    expect(sizeWarnings(tasks)).toEqual([
      { task: 'TSK-001', steps: 11, files: 1 },
      { task: 'TSK-002', steps: 1, files: 16 },
    ]);
  });
});

// ---------------------------------------------------------------- bốn đợt của SDLC-Studio

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const walk = (dir: string): string[] =>
  readdirSync(root + dir).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(root + p).isDirectory() ? walk(p) : [p];
  });

describe('bảng phủ của kế hoạch P0 đến P4 của SDLC-Studio', () => {
  it('cùng số mục, cùng tỷ lệ phủ như `python3 tools/plan/gen.py --check`', async () => {
    const t = await createTempRepo();
    try {
      const files: Record<string, string> = {};
      for (const d of ['docs/SRS', 'docs/TSD', 'docs/DDD', '.sdlc/stages/S5'])
        for (const p of walk(d)) files[p] = readFileSync(root + p, 'utf8').replaceAll('\r\n', '\n');
      await t.write(files);
      const snap = await buildGateSnapshot(t.repo, 'HEAD', 5);
      if (!snap.ok) throw new Error(JSON.stringify(snap.error));
      const m = designModel(
        snap.value.index,
        snap.value.data.get('docs/DDD/_data/entities.yaml'),
        snap.value.data.get('docs/DDD/_data/endpoints.yaml'),
      );
      const s5 = s5DataFrom(new Map(Object.entries(files)));
      if (!s5.ok) throw new Error(JSON.stringify(s5.error));
      const all = [...s5.value.tasks.values()];
      const result = Object.fromEntries(
        [...s5.value.plans.values()].map((plan: WorkPlan) => {
          // Như sau khi nạp kế hoạch (TSK-123): TSK của các đợt khác đã nhận.
          const tasks = all.map((x) =>
            x.batch === plan.batch ? x : { ...x, status: 'accepted' as const },
          );
          const c = planCoverage(plan, tasks, m);
          return [plan.batch, `${c.total} ${c.coveragePercent}`];
        }),
      );
      expect(result).toEqual({
        P0: '64 100', // CR-016: getTraceReport (DEF-P4-012)
        P1: '133 100',
        P2: '66 100', // CR-016: listIntegrationApis (DEF-P4-044), saveFrAssignment (DEF-P4-043)
        P3: '68 100',
        P4: '85 100', // CR-016: PerfScenario, listPerfScenarios (TSK-161); PentestImport, getEvidencePack (M4.4); OpsItem, OpsStep, UgItem, UgStep, listOpsItems, listUgItems (M4.5); downloadGuideScreenshot (M4.6)
      });
      expect(sizeWarnings(all)).toEqual([]);
    } finally {
      t.dispose();
    }
  }, 60_000);
});
