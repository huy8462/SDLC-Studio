/** Đọc ghi hồ sơ giai đoạn 7 (TSK-159; mục 2.1, 3.2 của DDD-07). */
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import type {
  EvidencePack,
  PentestPermit,
  PerfResult,
  PerfScenario,
  Release,
  RollbackDrill,
  ScanRun,
  SecurityFinding,
} from './model.js';
import {
  formatS7,
  nextDrillSeq,
  nextId,
  readS7Data,
  s7DataFrom,
  s7Path,
  s7Writes,
  SCENARIOS_FILE,
} from './store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const BUILD = 'd114372';
const perf: PerfResult = {
  nfr: 'NFR-09',
  scenario: 'docs/RELEASE/perf/NFR-09.js',
  build: BUILD,
  environment: 'SIT cục bộ',
  sizing: '1 máy, 4 nhân, 16 GB',
  metric: 'http_req_duration.p(95)',
  comparator: 'lte',
  threshold: '2000',
  measured: '1800',
  passed: true,
  at: '2026-12-02T10:00:00Z',
};
const permit: PentestPermit = {
  id: 1,
  targetSystem: 'SDLC-STUDIO',
  addresses: ['127.0.0.1', 'localhost'],
  includesProduction: false,
  startsAt: '2026-12-01T01:00:00Z',
  endsAt: '2026-12-05T11:00:00Z',
  grantedBy: 'Huy',
  file: '.sdlc/stages/S7/permits/001-van-ban.pdf',
};
const scan: ScanRun = {
  id: 1,
  address: 'app.vidu.test',
  tool: 'zap',
  requestedBy: 'huy',
  requestedAt: '2026-12-02T10:00:00Z',
  outcome: 'refused',
  refusalCode: 'ERR-S7-01',
};
const finding: SecurityFinding = {
  id: 1,
  description: 'Thiếu tiêu đề Content-Security-Policy',
  level: 'medium',
  location: 'http://127.0.0.1:4700/',
  status: 'new',
  build: BUILD,
  source: 'tool',
  scan: 2,
};
const drill: RollbackDrill = {
  build: BUILD,
  environment: 'Diễn tập',
  performedBy: 'Huy',
  date: '2026-12-02',
  actualMinutes: 12,
  passed: true,
};
const release: Release = {
  code: 'REL-0.1.0',
  build: BUILD,
  frCodes: ['FR-S7-01', 'FR-S7-02'],
  status: 'planned',
};
const pack: EvidencePack = {
  rel: 'REL-0.1.0',
  components: [
    { key: 'scope', present: true, source: s7Path.release('REL-0.1.0') },
    { key: 'rollback_drill', present: false },
  ],
  commit: 'a'.repeat(40),
};
const scenario: PerfScenario = {
  nfr: 'NFR-09',
  script: 'NFR-09.js',
  targetLoad: 20,
  durationSeconds: 60,
  metric: 'http_req_duration.p(95)',
  comparator: 'lte',
  threshold: '2000',
  unit: 'ms',
};

const FILES: Record<string, string> = {
  [s7Path.perf(BUILD)]: formatS7.perf([perf]),
  [s7Path.permit(1)]: formatS7.permit(permit),
  [s7Path.scan(1)]: formatS7.scan(scan),
  [s7Path.finding(1)]: formatS7.finding(finding),
  [s7Path.checklist('REL-0.1.0')]: formatS7.checklist([
    { key: 'build', owner: 'Huy', done: true, note: 'd114372' },
  ]),
  [s7Path.drill(1)]: formatS7.drill(drill),
  [s7Path.evidence('REL-0.1.0')]: formatS7.evidence(pack),
  [s7Path.release('REL-0.1.0')]: formatS7.release(release),
  [SCENARIOS_FILE]: formatS7.scenarios([scenario]),
  // Kết quả thô và tệp đính kèm không phải hồ sơ: bị bỏ qua khi đọc.
  '.sdlc/stages/S7/perf/raw/d114372-NFR-09.json': '{}',
  '.sdlc/stages/S7/permits/001-van-ban.pdf': '%PDF-1.4',
};

describe('hồ sơ giai đoạn 7 (TSK-159)', () => {
  it('đọc ghi khứ hồi 9 thực thể giữ nguyên nội dung và văn bản', async () => {
    const t = await createTempRepo();
    repos.push(t);
    const head = await t.write(FILES);
    const read = await readS7Data(t.repo, head);
    expect(read.ok, JSON.stringify(!read.ok && read.error)).toBe(true);
    if (!read.ok) return;
    const d = read.value.data;
    expect(d.perf).toEqual([perf]);
    expect(d.permits).toEqual([permit]);
    expect(d.scans).toEqual([scan]);
    expect(d.findings).toEqual([finding]);
    expect(d.checklists).toEqual([
      { rel: 'REL-0.1.0', items: [{ key: 'build', owner: 'Huy', done: true, note: 'd114372' }] },
    ]);
    expect(d.drills).toEqual([{ seq: 1, ...drill }]);
    expect(d.evidence).toEqual([pack]);
    expect(d.releases).toEqual([release]);
    expect(d.scenarios).toEqual([scenario]);
    expect(formatS7.release(d.releases[0] as Release)).toBe(FILES[s7Path.release('REL-0.1.0')]);
    expect(formatS7.evidence(d.evidence[0] as EvidencePack)).toBe(
      FILES[s7Path.evidence('REL-0.1.0')],
    );
    expect(read.value.blobs.size).toBe(9);
    expect(nextId(d.scans)).toBe(2);
    expect(nextDrillSeq(d.drills)).toBe(2);
    expect(s7Path.permit(12)).toBe('.sdlc/stages/S7/permits/012.yaml');
  });

  it('tệp sai lược đồ hoặc tên tệp không khớp nội dung báo ERR-TRC-01 kèm tên tệp', () => {
    const cases: [string, unknown][] = [
      [s7Path.release('REL-0.2.0'), release],
      [s7Path.scan(2), scan],
      [s7Path.perf('khac'), { results: [perf] }],
      [s7Path.finding(1), { ...finding, level: 'urgent' }],
      [
        s7Path.checklist('REL-0.1.0'),
        {
          items: [
            { key: 'build', owner: 'A', done: false },
            { key: 'build', owner: 'B', done: true },
          ],
        },
      ],
    ];
    for (const [path, value] of cases) {
      const r = s7DataFrom(new Map([[path, value]]));
      expect(!r.ok && r.error.code, path).toBe('ERR-TRC-01');
      expect(!r.ok && r.error.params['file'], path).toBe(path);
    }
  });

  it('văn bản cho phép và lần quét không sửa được; tệp mới phải chưa có', async () => {
    const t = await createTempRepo();
    repos.push(t);
    const head = await t.write(FILES);
    const read = await readS7Data(t.repo, head);
    if (!read.ok) throw new Error(read.error.code);
    const edit = s7Writes(read.value, [
      { path: s7Path.permit(1), content: formatS7.permit({ ...permit, grantedBy: 'Khác' }) },
    ]);
    expect(!edit.ok && edit.error.code).toBe('SYS-02');
    expect(
      !s7Writes(read.value, [{ path: s7Path.scan(1), content: '' }]).ok,
      'lần quét đã ghi',
    ).toBe(true);
    const fresh = s7Writes(read.value, [
      { path: s7Path.scan(2), content: formatS7.scan({ ...scan, id: 2 }) },
      { path: s7Path.release('REL-0.1.0'), content: formatS7.release(release) },
    ]);
    expect(fresh.ok && fresh.value.map((f) => f.baseBlobHash === '')).toEqual([true, false]);
  });
});
