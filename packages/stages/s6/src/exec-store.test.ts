import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { afterEach, describe, expect, it } from 'vitest';

import { defectCodes, loadDefectCodes } from './defect-codes.js';
import type { Defect, TestRun, UatResult } from './exec-model.js';
import {
  defectPath,
  evidenceDir,
  formatDefect,
  formatTestRun,
  formatUatResult,
  nextDefectCode,
  nextRunSeq,
  readS6Exec,
  runPath,
  s6ExecFrom,
  uatPath,
} from './exec-store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const BUILD = '3716475a1b2c';

const run: TestRun = {
  seq: 1,
  build: BUILD,
  environment: 'SIT cục bộ',
  runBy: 'huy',
  startedAt: '2026-12-02T01:00:00Z',
  endedAt: '2026-12-02T01:05:00Z',
  results: [
    {
      tc: 'TC-PRJ-001',
      build: BUILD,
      outcome: 'fail',
      steps: [
        { step: 1, outcome: 'pass' },
        { step: 2, outcome: 'fail', message: 'mã phản hồi 500, mong đợi 201' },
      ],
      evidence: ['.sdlc/stages/S6/evidence/SIT-001/TC-PRJ-001/step-2.yaml'],
      def: 'DEF-001',
      manual: false,
    },
    { tc: 'TC-PRJ-002', build: BUILD, outcome: 'not_run', steps: [], manual: true },
  ],
};

const defect: Defect = {
  code: 'DEF-001',
  tc: 'TC-PRJ-001',
  requirement: 'FR-PRJ-01',
  outOfScope: false,
  build: BUILD,
  severity: 'high',
  reproSteps: '1. Tạo dự án mã trùng\n2. Nhấn Lưu',
  status: 'new',
  source: 'sit',
  history: [{ at: '2026-12-02T01:06:00Z', by: 'huy', from: '', to: 'new' }],
};

const uat: UatResult = {
  uc: 'UC-1.1',
  build: BUILD,
  steps: [
    { step: 1, outcome: 'pass' },
    { step: 2, outcome: 'fail', message: 'Không thấy thông báo lỗi' },
  ],
  recordedBy: 'huy',
  recordedAt: '2026-12-02T02:00:00Z',
};

const yaml = (text: string): unknown => {
  const v = parseYamlValue(text);
  if (!v.ok) throw new Error('YAML hỏng');
  return v.value;
};

describe('dữ liệu thực thi giai đoạn 6 (TSK-134)', () => {
  it('đọc ghi khứ hồi: đợt SIT, DEF, UAT ghi rồi đọc lại đúng giá trị và đúng văn bản', async () => {
    const t = await createTempRepo();
    repos.push(t);
    const head = await t.write({
      [runPath(1)]: formatTestRun(run),
      [defectPath('DEF-001')]: formatDefect(defect),
      [uatPath('UC-1.1', BUILD)]: formatUatResult(uat),
    });
    const read = await readS6Exec(t.repo, head);
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.value.data).toEqual({ runs: [run], defects: [defect], uat: [uat] });
    expect(read.value.blobs.size).toBe(3);
    expect(formatTestRun(read.value.data.runs[0] as TestRun)).toBe(formatTestRun(run));
    expect(runPath(1)).toBe('.sdlc/stages/S6/runs/SIT-001.yaml');
    expect(evidenceDir(12, 'TC-PRJ-001')).toBe('.sdlc/stages/S6/evidence/SIT-012/TC-PRJ-001');
  });

  it('thứ tự khóa cố định khi ghi', () => {
    const text = formatDefect({ ...defect, history: [] });
    const keys = text
      .split('\n')
      .filter((l) => /^[a-zA-Z]+:/.test(l))
      .map((l) => l.split(':')[0]);
    expect(keys).toEqual([
      'code',
      'tc',
      'requirement',
      'outOfScope',
      'build',
      'severity',
      'reproSteps',
      'status',
      'source',
      'history',
    ]);
  });

  it('BR-S6-02: DEF thiếu requirement và không outOfScope bị lược đồ từ chối; outOfScope cần crCode', () => {
    const noReq: Omit<Defect, 'requirement'> = { ...defect };
    delete (noReq as { requirement?: string }).requirement;
    const bad = s6ExecFrom(new Map([[defectPath('DEF-001'), noReq]]));
    expect(bad.ok ? '' : bad.error.code).toBe('ERR-TRC-01');
    const outNoCr = s6ExecFrom(new Map([[defectPath('DEF-001'), { ...noReq, outOfScope: true }]]));
    expect(outNoCr.ok).toBe(false);
    const outCr = s6ExecFrom(
      new Map([[defectPath('DEF-001'), { ...noReq, outOfScope: true, crCode: 'CR-015' }]]),
    );
    expect(outCr.ok).toBe(true);
  });

  it('DEF Hoãn hoặc Không phải lỗi cần lý do và người quyết định (ERR-S6-03 ở lược đồ)', () => {
    const deferred = { ...defect, status: 'deferred' };
    expect(s6ExecFrom(new Map([[defectPath('DEF-001'), deferred]])).ok).toBe(false);
    const decided = {
      ...deferred,
      decisionReason: 'Để sang bản phát hành sau theo trưởng nhóm',
      decidedBy: 'huy',
    };
    expect(s6ExecFrom(new Map([[defectPath('DEF-001'), decided]])).ok).toBe(true);
  });

  it('BR-S6-04: mọi kết quả ghi bản build; bước UAT Không đạt phải có nhận xét', () => {
    const noBuild = { ...run, results: [{ ...run.results[1], build: undefined }] };
    expect(s6ExecFrom(new Map([[runPath(1), yaml(JSON.stringify(noBuild))]])).ok).toBe(false);
    const silent = { ...uat, steps: [{ step: 1, outcome: 'fail' }] };
    expect(s6ExecFrom(new Map([[uatPath('UC-1.1', BUILD), silent]])).ok).toBe(false);
  });

  it('tên tệp phải khớp nội dung', () => {
    const r = s6ExecFrom(new Map([[runPath(2), run]]));
    expect(r.ok ? undefined : r.error.params).toMatchObject({ path: '/seq' });
    const d = s6ExecFrom(new Map([[defectPath('DEF-002'), defect]]));
    expect(d.ok ? undefined : d.error.params).toMatchObject({ path: '/code' });
    const u = s6ExecFrom(new Map([[uatPath('UC-1.2', BUILD), uat]]));
    expect(u.ok).toBe(false);
  });

  it('số đợt và mã DEF kế tiếp không cấp lại số đã dùng', () => {
    expect(nextRunSeq([])).toBe(1);
    expect(nextRunSeq([{ seq: 1 }, { seq: 4 }])).toBe(5);
    expect(nextDefectCode([])).toBe('DEF-001');
    expect(nextDefectCode([{ code: 'DEF-009' }])).toBe('DEF-010');
    expect(nextDefectCode([{ code: 'DEF-002' }], 7)).toBe('DEF-008');
  });

  it('DEF là một tầng của chỉ mục truy vết: tham chiếu lên TC, yêu cầu, CR', async () => {
    const one = defectCodes(defectPath('DEF-001'), formatDefect(defect));
    expect(one.ok && one.value.codes.map((c) => [c.code, c.type, c.line])).toEqual([
      ['DEF-001', 'DEF', 1],
    ]);
    expect(one.ok && one.value.refs.map((r) => [r.from, r.to])).toEqual([
      ['DEF-001', 'TC-PRJ-001'],
      ['DEF-001', 'FR-PRJ-01'],
    ]);
    const t = await createTempRepo();
    repos.push(t);
    const head = await t.write({
      [defectPath('DEF-001')]: formatDefect(defect),
      [defectPath('DEF-002')]: formatDefect({
        ...defect,
        code: 'DEF-002',
        outOfScope: true,
        crCode: 'CR-015',
      }),
    });
    const loaded = await loadDefectCodes({ repo: t.repo, commit: head } as never);
    expect(loaded.ok && loaded.value.codes.map((c) => c.code)).toEqual(['DEF-001', 'DEF-002']);
    expect(loaded.ok && loaded.value.refs.map((r) => r.to)).toContain('CR-015');
    const broken = await t.write({ [defectPath('DEF-003')]: 'code: DEF-003\n' });
    const bad = await loadDefectCodes({ repo: t.repo, commit: broken } as never);
    expect(bad.ok ? '' : bad.error.code).toBe('ERR-TRC-01');
  });
});
