/** Phát hiện bảo mật (TSK-164; mục 4, 5.4 của DDD-07; FR-S7-08). */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { author, s7Fixture, security, viewer } from './__fixtures__/repo.js';
import { changeFindingStatus, listFindings, mergeScanFindings, sarifFindings } from './findings.js';
import type { ScanRun, SecurityFinding } from './model.js';
import { formatS7, s7Path } from './store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const F = (id: number, extra: Partial<SecurityFinding> = {}): SecurityFinding => ({
  id,
  description: `Phát hiện ${id}`,
  level: 'high',
  location: '/x',
  status: 'new',
  build: 'b1',
  source: 'tool',
  scan: 1,
  rule: `R${id}`,
  ...extra,
});
const scan = (id: number, extra: Partial<ScanRun> = {}): ScanRun => ({
  id,
  permit: 1,
  address: 'http://sit.example.vn:4700',
  tool: 'zap',
  requestedBy: 'an',
  requestedAt: '2026-12-02T10:00:00Z',
  outcome: 'completed',
  build: 'b2',
  ...extra,
});

describe('sarifFindings', () => {
  it('mức theo severity, security-severity rồi mức SARIF; vị trí tệp:dòng hoặc URL', () => {
    const r = sarifFindings(
      JSON.stringify({
        version: '2.1.0',
        runs: [
          {
            tool: { driver: { rules: [{ id: 'A', properties: { 'security-severity': '9.1' } }] } },
            results: [
              { ruleId: 'A', message: { text: 'a' } },
              {
                ruleId: 'B',
                level: 'note',
                properties: { severity: 'High' },
                message: { text: 'b' },
              },
              {
                ruleId: 'C',
                level: 'note',
                message: { text: 'c' },
                locations: [
                  {
                    physicalLocation: {
                      artifactLocation: { uri: 'src/x.ts' },
                      region: { startLine: 4 },
                    },
                  },
                ],
              },
            ],
          },
        ],
      }),
    );
    expect(r.ok && r.value.map((f) => [f.rule, f.level, f.location])).toEqual([
      ['A', 'critical', '(không rõ vị trí)'],
      ['B', 'high', '(không rõ vị trí)'],
      ['C', 'low', 'src/x.ts:4'],
    ]);
    expect(sarifFindings('[]').ok).toBe(false);
  });

  it('chỉ lần quét chạy trọn trên địa chỉ đó mới đóng phát hiện Đang xử lý', () => {
    const old = [F(1, { status: 'in_progress' }), F(2, { status: 'in_progress', scan: 9 })];
    const scans = [scan(1, { build: 'b1' }), scan(9, { address: 'http://khac.vn' })];
    const done = mergeScanFindings(old, [], { scan: scan(3), scans, nextId: 3 });
    expect(done.map((f) => [f.id, f.status])).toEqual([[1, 'resolved']]);
    const stopped = mergeScanFindings(old, [], {
      scan: scan(3, { outcome: 'stopped_at_deadline' }),
      scans,
      nextId: 3,
    });
    expect(stopped).toEqual([]);
  });
});

describe('changeFindingStatus (sơ đồ trạng thái ở mục 4)', () => {
  async function setup() {
    const files = Object.fromEntries(
      [F(1), F(2, { level: 'medium' })].map((f) => [s7Path.finding(f.id), formatS7.finding(f)]),
    );
    return s7Fixture(repos, files);
  }

  it('Chấp nhận rủi ro đòi lý do và vai trò An toàn thông tin; mở lại xóa lý do', async () => {
    const { ctx, opened } = await setup();
    const denied = await changeFindingStatus(ctx, opened, author, '1', {
      to: 'risk_accepted',
      acceptReason: 'Chỉ có ở môi trường nội bộ',
    });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
    const noReason = await changeFindingStatus(ctx, opened, security, '1', { to: 'risk_accepted' });
    expect(!noReason.ok && noReason.error).toMatchObject({
      code: 'SYS-02',
      params: { field: 'acceptReason' },
    });
    const ok1 = await changeFindingStatus(ctx, opened, security, '1', {
      to: 'risk_accepted',
      acceptReason: 'Chỉ có ở môi trường nội bộ',
    });
    expect(ok1.ok && ok1.value).toMatchObject({ status: 'risk_accepted', acceptedBy: 'an' });
    const back = await changeFindingStatus(ctx, opened, author, '1', { to: 'in_progress' });
    expect(back.ok && back.value.status).toBe('in_progress');
    expect(back.ok && back.value.acceptReason).toBeUndefined();
  });

  it('chuyển sai sơ đồ ERR-DOC-01; không có phát hiện SYS-03; người xem không đổi được', async () => {
    const { ctx, opened } = await setup();
    const bad = await changeFindingStatus(ctx, opened, author, '2', { to: 'resolved' });
    expect(!bad.ok && bad.error.code).toBe('ERR-DOC-01');
    const none = await changeFindingStatus(ctx, opened, author, '9', { to: 'in_progress' });
    expect(!none.ok && none.error.code).toBe('SYS-03');
    const v = await changeFindingStatus(ctx, opened, viewer, '2', { to: 'in_progress' });
    expect(!v.ok && v.error.code).toBe('ERR-PRJ-05');
    const list = await listFindings(opened, viewer, { severity: 'medium' });
    expect(list.ok && list.value.map((f) => f.id)).toEqual([2]);
  });
});
