/** Yêu cầu quét chủ động (TSK-163; mục 5.3 của DDD-07; FR-S7-07, FR-S7-15, FR-S7-16). */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { gitText } from '@sdlc-studio/core/git';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { TOOLS_FILE, type ActiveScanInput, type runActiveScan } from '@sdlc-studio/core/tools';
import { afterEach, describe, expect, it } from 'vitest';

import { author, s7Fixture, security } from './__fixtures__/repo.js';
import { changeFindingStatus } from './findings.js';
import { addPermit } from './permits.js';
import { listScans, requestScan } from './scan.js';
import { readS7Data } from './store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const TOOLS = `tools:
  - checkType: active_scan
    tool: zap
    command: [zap.sh, -cmd, -autorun, '{plan}']
    cwd: .
    timeoutSeconds: 3600
    resultMode: exit_code
`;
const PDF = { fileName: 'cho-phep.pdf', data: new Uint8Array([1, 2, 3]) };
const META = {
  targetSystem: 'SDLC-STUDIO',
  addresses: ['sit.example.vn', 'studio.example.vn', '10.0.0.0/24'],
  includesProduction: false,
  startsAt: '2026-12-02T08:00:00Z',
  endsAt: '2026-12-02T18:00:00Z',
  grantedBy: 'Huy',
};

const sarif = (results: { ruleId: string; uri: string; level?: string }[]) =>
  JSON.stringify({
    version: '2.1.0',
    runs: [
      {
        tool: { driver: { name: 'ZAP', rules: [{ id: '10038', help: { text: 'Đặt CSP' } }] } },
        results: results.map((r) => ({
          ruleId: r.ruleId,
          level: r.level ?? 'warning',
          message: { text: `Quy tắc ${r.ruleId}` },
          locations: [{ physicalLocation: { artifactLocation: { uri: r.uri } } }],
        })),
      },
    ],
  });

/** Công cụ quét giả: trả SARIF theo hàng đợi, ghi lại lời gọi. */
function fakeScan(
  outputs: { outcome?: 'completed' | 'stopped_at_deadline' | 'failed'; sarif?: string }[],
  calls: ActiveScanInput[] = [],
): typeof runActiveScan {
  return async (_c, input) => {
    calls.push(input);
    const o = outputs.shift() ?? {};
    return {
      tool: 'zap',
      outcome: o.outcome ?? 'completed',
      ...(o.sarif === undefined ? {} : { sarif: o.sarif }),
      startedAt: '2026-12-02T10:00:00.000Z',
      endedAt: '2026-12-02T10:05:00.000Z',
    };
  };
}

async function setup(withPermit = true, files: Record<string, string> = { [TOOLS_FILE]: TOOLS }) {
  const f = await s7Fixture(repos, files);
  if (withPermit) {
    const p = await addPermit(f.ctx, f.opened, security, META, PDF);
    if (!p.ok) throw new Error(JSON.stringify(p.error));
  }
  return f;
}

const commits = async (t: TempRepo) => {
  const n = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
  return n.ok ? Number(n.value.trim()) : -1;
};

const input = (address: string, build = 'b1') => ({ address, tool: 'zap', build });

describe('requestScan: năm kiểm tra, mỗi lần gọi một ScanRun và một commit', () => {
  it('bước 1: chưa có văn bản thì ERR-S7-01, lần từ chối không có permit', async () => {
    const { t, ctx, opened } = await setup(false);
    const before = await commits(t);
    const r = await requestScan(ctx, opened, security, input('http://sit.example.vn:4700'), {
      runActiveScan: fakeScan([]),
    });
    expect(!r.ok && r.error).toMatchObject({ code: 'ERR-S7-01', params: { scan: 1 } });
    expect(await commits(t)).toBe(before + 1);
    const scans = await listScans(opened, author);
    expect(scans.ok && scans.value[0]).toMatchObject({
      id: 1,
      outcome: 'refused',
      refusalCode: 'ERR-S7-01',
      requestedBy: 'an',
      requestedAt: '2026-12-02T10:00:00Z',
    });
    expect(scans.ok && scans.value[0]?.permit).toBeUndefined();
  });

  it('bước 2: tên miền con ngoài phạm vi thì ERR-S7-02; IP đã phân giải được ghi', async () => {
    const { ctx, opened } = await setup();
    const calls: ActiveScanInput[] = [];
    const r = await requestScan(ctx, opened, security, input('a.sit.example.vn'), {
      runActiveScan: fakeScan([], calls),
      resolveHost: async () => ['10.0.0.9', '10.0.0.8'],
    });
    expect(!r.ok && r.error.code).toBe('ERR-S7-02');
    expect(calls).toHaveLength(0);
    const scans = await listScans(opened, author);
    expect(scans.ok && scans.value.at(-1)).toMatchObject({
      outcome: 'refused',
      refusalCode: 'ERR-S7-02',
      resolvedAddresses: ['10.0.0.9', '10.0.0.8'],
    });
  });

  it('bước 3: ngoài thời gian (18:01) thì ERR-S7-03; 18:00 vẫn chạy', async () => {
    const { ctx, clock, opened } = await setup();
    clock.set(new Date('2026-12-02T18:01:00Z'));
    const late = await requestScan(ctx, opened, security, input('http://sit.example.vn:4700'), {
      runActiveScan: fakeScan([]),
    });
    expect(!late.ok && late.error.code).toBe('ERR-S7-03');
    clock.set(new Date('2026-12-02T18:00:00Z'));
    const edge = await requestScan(ctx, opened, security, input('http://sit.example.vn:4700'), {
      runActiveScan: fakeScan([{ sarif: sarif([]) }]),
    });
    expect(edge.ok, JSON.stringify(!edge.ok && edge.error)).toBe(true);
  });

  it('bước 4: địa chỉ production hoặc không khớp môi trường nào cần includesProduction', async () => {
    const { ctx, opened } = await setup();
    const prod = await requestScan(ctx, opened, security, input('https://studio.example.vn'), {
      runActiveScan: fakeScan([]),
    });
    expect(!prod.ok && prod.error.code).toBe('ERR-S7-04');
    const unknown = await requestScan(ctx, opened, security, input('10.0.0.5'), {
      runActiveScan: fakeScan([]),
    });
    expect(!unknown.ok && unknown.error.code).toBe('ERR-S7-04');
    // Văn bản có includesProduction thì được quét.
    await addPermit(ctx, opened, security, { ...META, includesProduction: true }, PDF);
    const calls: ActiveScanInput[] = [];
    const ok2 = await requestScan(ctx, opened, security, input('https://studio.example.vn'), {
      runActiveScan: fakeScan([{ sarif: sarif([]) }], calls),
    });
    expect(ok2.ok && ok2.value.permit).toBe(2);
    expect(calls[0]).toEqual({
      target: 'https://studio.example.vn',
      permitId: 2,
      mustStopAt: '2026-12-02T18:00:00Z',
    });
  });

  it('bước 5: công cụ chưa cấu hình thì ERR-S7-06, lần quét failed vẫn ghi', async () => {
    const { ctx, opened } = await setup(true, {});
    const r = await requestScan(ctx, opened, security, input('http://sit.example.vn:4700'), {
      runActiveScan: fakeScan([]),
    });
    expect(!r.ok && r.error.code).toBe('ERR-S7-06');
    const scans = await listScans(opened, author);
    expect(scans.ok && scans.value.at(-1)).toMatchObject({ outcome: 'failed', permit: 1 });
  });

  it('người không giữ vai trò An toàn thông tin: ERR-PRJ-05, không ghi lần quét', async () => {
    const { t, ctx, opened } = await setup();
    const before = await commits(t);
    const r = await requestScan(ctx, opened, author, input('http://sit.example.vn:4700'), {
      runActiveScan: fakeScan([]),
    });
    expect(!r.ok && r.error.code).toBe('ERR-PRJ-05');
    expect(await commits(t)).toBe(before);
  });
});

describe('requestScan: phát hiện từ công cụ (mục 5.4)', () => {
  it('tạo, gộp trùng, quét lại trên bản build mới thì phát hiện Đang xử lý chuyển Đã xử lý', async () => {
    const { t, ctx, opened } = await setup();
    const sit = 'http://sit.example.vn:4700';
    const out = [
      {
        sarif: sarif([
          { ruleId: '10038', uri: `${sit}/` },
          { ruleId: '40012', uri: `${sit}/a`, level: 'error' },
        ]),
      },
      { sarif: sarif([{ ruleId: '10038', uri: `${sit}/` }]) },
    ];
    const run = fakeScan(out);
    const first = await requestScan(ctx, opened, security, input(sit, 'b1'), {
      runActiveScan: run,
    });
    expect(first.ok && first.value).toMatchObject({ id: 1, outcome: 'completed', permit: 1 });
    let read = await readS7Data(t.repo, 'HEAD');
    expect(
      read.ok && read.value.data.findings.map((f) => [f.id, f.rule, f.level, f.status]),
    ).toEqual([
      [1, '10038', 'medium', 'new'],
      [2, '40012', 'high', 'new'],
    ]);
    expect(read.ok && read.value.data.findings[0]?.recommendation).toBe('Đặt CSP');
    const moved = await changeFindingStatus(ctx, opened, author, '2', {
      to: 'in_progress',
      def: 'DEF-007',
    });
    expect(moved.ok && moved.value).toMatchObject({ status: 'in_progress', def: 'DEF-007' });
    const second = await requestScan(ctx, opened, security, input(sit, 'b2'), {
      runActiveScan: run,
    });
    expect(second.ok).toBe(true);
    read = await readS7Data(t.repo, 'HEAD');
    expect(
      read.ok && read.value.data.findings.map((f) => [f.id, f.status, f.build, f.scan]),
    ).toEqual([
      [1, 'new', 'b2', 2],
      [2, 'resolved', 'b2', 2],
    ]);
  });

  it('dừng tại hạn: stopped_at_deadline, phát hiện đã có vẫn ghi, không đóng phát hiện cũ', async () => {
    const { t, ctx, opened } = await setup();
    const sit = 'http://sit.example.vn:4700';
    const r = await requestScan(ctx, opened, security, input(sit), {
      runActiveScan: fakeScan([
        { outcome: 'stopped_at_deadline', sarif: sarif([{ ruleId: '10038', uri: sit }]) },
      ]),
    });
    expect(r.ok && r.value.outcome).toBe('stopped_at_deadline');
    const read = await readS7Data(t.repo, 'HEAD');
    expect(read.ok && read.value.data.findings).toHaveLength(1);
  });
});

describe('cây phụ thuộc: runActiveScan chỉ được gọi từ requestScan (mục 5.3)', () => {
  it('ngoài tools/active-scan.ts, tools/index.ts và stages/s7/src/scan.ts không tệp nào nhắc tới runActiveScan', () => {
    const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../../..');
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (['node_modules', 'dist', '.git', 'coverage'].includes(name)) continue;
        const p = path.join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx|mts|mjs|js)$/.test(name) && !/\.test\.tsx?$/.test(name)) {
          if (readFileSync(p, 'utf8').includes('runActiveScan'))
            hits.push(path.relative(root, p).split(path.sep).join('/'));
        }
      }
    };
    walk(path.join(root, 'packages'));
    walk(path.join(root, 'tools'));
    expect(hits.sort()).toEqual([
      'packages/core/tools/active-scan.ts',
      'packages/stages/s7/src/scan.ts',
    ]);
  });
});
