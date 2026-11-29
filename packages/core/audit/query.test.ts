import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  createTempRepo,
  removeDir,
  TEST_AUTHOR,
  tempDir,
  type TempRepo,
} from '../git/temp-repo.js';
import { FakeClock } from '../kernel/index.js';
import { audit, commitWithAudit } from './audit.js';
import { logModelCall, readModelCalls } from './model-calls.js';
import { checkAuditHistory, listAudit } from './query.js';

let t: TempRepo;
const dirs: string[] = [];
const scratch = (): string => {
  const d = tempDir('sdlc dữ liệu ');
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) removeDir(d);
});
beforeEach(async () => {
  t = await createTempRepo();
  await t.write({ 'README.md': 'dự án thử\n' }, 'khởi tạo');
});
afterEach(() => t.dispose());

/** Ghi một thao tác có lưu vết tại thời điểm `at`. */
async function op(at: string, action: 'sign' | 'roles' | 'project_config', n: number) {
  const clock = new FakeClock(at);
  const done = await commitWithAudit(
    t.repo,
    {
      files: [{ path: `.sdlc/project/x-${n}.yaml`, content: `n: ${n}\n` }],
      message: `Thao tác ${n}`,
      author: TEST_AUTHOR,
    },
    audit({ userId: 'huy' }, action, `muc-${n}`, 'ok', { clock }),
  );
  expect(done.ok).toBe(true);
}

describe('listAudit (điểm cuối listAudit, CMP-14)', () => {
  beforeEach(async () => {
    await op('2026-10-31T23:00:00Z', 'sign', 1);
    await op('2026-11-01T00:00:00Z', 'roles', 2);
    await op('2026-11-15T12:00:00Z', 'sign', 3);
    await op('2026-11-30T23:59:59Z', 'project_config', 4);
    await op('2026-12-01T00:00:01Z', 'sign', 5);
  });

  it('không lọc: mọi bản ghi theo thứ tự thời gian, qua nhiều tệp tháng', async () => {
    const r = await listAudit(t.repo);
    expect(r.ok && r.value.map((x) => x.target)).toEqual([
      'muc-1',
      'muc-2',
      'muc-3',
      'muc-4',
      'muc-5',
    ]);
  });

  it('lọc theo khoảng thời gian trả đúng số dòng (tính cả hai đầu)', async () => {
    const nov = await listAudit(t.repo, { from: '2026-11-01', to: '2026-11-30' });
    expect(nov.ok && nov.value.length).toBe(3);
    const fromMid = await listAudit(t.repo, { from: '2026-11-15' });
    expect(fromMid.ok && fromMid.value.length).toBe(3);
    const toOct = await listAudit(t.repo, { to: '2026-10-31' });
    expect(toOct.ok && toOct.value.length).toBe(1);
    const none = await listAudit(t.repo, { from: '2027-01-01' });
    expect(none.ok && none.value.length).toBe(0);
  });

  it('lọc theo thao tác', async () => {
    const r = await listAudit(t.repo, { action: 'sign', from: '2026-11-01' });
    expect(r.ok && r.value.map((x) => x.target)).toEqual(['muc-3', 'muc-5']);
  });

  it('ngày sai dạng: SYS-02', async () => {
    const r = await listAudit(t.repo, { from: '2026-13-01' });
    expect(r.ok || r.error.code).toBe('SYS-02');
    const r2 = await listAudit(t.repo, { to: '30/11/2026' });
    expect(r2.ok || r2.error.code).toBe('SYS-02');
  });

  it('chưa có lưu vết: danh sách rỗng', async () => {
    const fresh = await createTempRepo();
    try {
      await fresh.write({ 'a.md': 'x\n' });
      const r = await listAudit(fresh.repo);
      expect(r.ok && r.value).toEqual([]);
    } finally {
      fresh.dispose();
    }
  });
});

describe('checkAuditHistory (sdlc doctor)', () => {
  it('chỉ ghi thêm: đạt', async () => {
    await op('2026-11-01T00:00:00Z', 'sign', 1);
    await op('2026-11-02T00:00:00Z', 'sign', 2);
    const r = await checkAuditHistory(t.repo);
    expect(r.ok && r.value).toEqual({ ok: true, files: [] });
  });

  it('một dòng lưu vết bị sửa trong lịch sử git: báo tệp', async () => {
    await op('2026-11-01T00:00:00Z', 'sign', 1);
    const file = join(t.repo.root, '.sdlc/audit/2026-11.jsonl');
    const text = await readFile(file, 'utf8');
    await writeFile(file, text.replace('"sign"', '"roles"'));
    const { git } = await import('../git/exec.js');
    await git(t.repo.root, ['add', '-A']);
    await git(t.repo.root, ['commit', '-q', '-m', 'sửa tay'], {
      config: { 'user.name': 'x', 'user.email': 'x@example.invalid' },
    });
    const r = await checkAuditHistory(t.repo);
    expect(r.ok && r.value).toEqual({ ok: false, files: ['.sdlc/audit/2026-11.jsonl'] });
  });
});

describe('logModelCall (ModelCallLog, FR-AIC-10)', () => {
  it('ghi một dòng mỗi lần gọi, không có nội dung tài liệu, đọc lại đúng', async () => {
    const d = scratch();
    {
      const file = join(d, 'logs', 'model-calls.jsonl');
      const clock = new FakeClock('2026-11-29T08:00:00Z');
      await logModelCall(
        file,
        { model: 'claude-opus-5-5', projectCode: 'SDLC', stage: 0, mode: 'subscription' },
        clock,
      );
      await logModelCall(
        file,
        { model: 'claude-opus-5-5', projectCode: 'SDLC', stage: 2, runId: 'r-1', mode: 'api_key' },
        clock,
      );
      expect(await readFile(file, 'utf8')).toBe(
        '{"at":"2026-11-29T08:00:00Z","model":"claude-opus-5-5","projectCode":"SDLC","stage":0,"mode":"subscription"}\n' +
          '{"at":"2026-11-29T08:00:00Z","model":"claude-opus-5-5","projectCode":"SDLC","stage":2,"runId":"r-1","mode":"api_key"}\n',
      );
      const back = await readModelCalls(file);
      expect(back.ok && back.value.map((x) => x.stage)).toEqual([0, 2]);
    }
  });

  it('giai đoạn ngoài 0..8 hoặc cách kết nối lạ bị từ chối', async () => {
    const file = join(scratch(), 'm.jsonl');
    await expect(
      logModelCall(file, { model: 'm', projectCode: 'P', stage: 9, mode: 'api_key' }),
    ).rejects.toThrow(RangeError);
    await expect(
      logModelCall(file, { model: 'm', projectCode: 'P', stage: 1, mode: 'oauth' as 'api_key' }),
    ).rejects.toThrow(TypeError);
  });

  it('chưa có tệp: danh sách rỗng', async () => {
    const r = await readModelCalls(join(scratch(), 'khong-co.jsonl'));
    expect(r.ok && r.value).toEqual([]);
  });
});
