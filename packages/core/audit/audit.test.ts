import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitText } from '../git/exec.js';
import {
  createTempRepo,
  removeDir,
  TEST_AUTHOR,
  tempDir,
  type TempRepo,
} from '../git/temp-repo.js';
import { FakeClock } from '../kernel/index.js';
import {
  appendInstallAudit,
  audit,
  AUDIT_FLUSH_MS,
  AuditBuffer,
  auditFilePath,
  commitWithAudit,
  withAudit,
} from './audit.js';
import { REDACTED, secretTail } from './redact.js';

const FAKE_KEY = `sk-ant-api03-${'Q1w_'.repeat(20)}WxYz`;
const actor = { userId: 'huy' };

let t: TempRepo;
beforeEach(async () => {
  t = await createTempRepo();
  await t.write({ '.sdlc/project/project.yaml': 'name: cũ\n' }, 'khởi tạo');
});
afterEach(() => t.dispose());

async function filesOfHead(): Promise<string[]> {
  const out = await gitText(t.repo.root, ['show', '--name-only', '--format=', 'HEAD']);
  return out.ok ? out.value.split('\n').filter((l) => l !== '') : [];
}

describe('audit (mục 5.14 của DDD-00, NFR-15)', () => {
  it('dòng JSONL có khóa theo thứ tự cố định và tệp theo tháng UTC', () => {
    const clock = new FakeClock('2026-11-30T23:59:59Z');
    const e = audit(actor, 'project_config', 'project.name', 'ok', {
      clock,
      baseCommit: 'abc123',
      oldValue: 'cũ',
      newValue: 'mới',
    });
    expect(e.path).toBe('.sdlc/audit/2026-11.jsonl');
    expect(e.line).toBe(
      '{"at":"2026-11-30T23:59:59Z","userId":"huy","action":"project_config","target":"project.name","result":"ok","baseCommit":"abc123","oldValue":"cũ","newValue":"mới"}\n',
    );
    expect(auditFilePath('2027-01-01T00:00:00Z')).toBe('.sdlc/audit/2027-01.jsonl');
  });

  it('không có giá trị bí mật trong dòng lưu vết', () => {
    const e = audit(actor, 'connection', 'connection.apiKey', 'ok', {
      oldValue: FAKE_KEY,
      newValue: secretTail(FAKE_KEY),
    });
    expect(e.line).not.toContain('sk-ant-');
    expect(e.record.newValue).toBe('WxYz');
    expect(JSON.parse(e.line)).toMatchObject({ oldValue: REDACTED, newValue: 'WxYz' });
  });

  it('thao tác ngoài danh sách của NFR-15 bị từ chối', () => {
    expect(() => audit(actor, 'document.save' as 'sign', 'x', 'ok')).toThrow(TypeError);
    expect(() => audit(actor, 'sign', 'x', 'maybe' as 'ok')).toThrow(TypeError);
  });

  it('commit của một thao tác chứa cả tệp thay đổi và dòng lưu vết', async () => {
    const clock = new FakeClock('2026-11-29T08:00:00Z');
    const e = audit(actor, 'project_config', 'project.name', 'ok', { clock, newValue: 'mới' });
    const done = await commitWithAudit(
      t.repo,
      {
        files: [{ path: '.sdlc/project/project.yaml', content: 'name: mới\n' }],
        message: 'Đổi tên dự án',
        trailers: { 'Sdlc-Action': 'project.update' },
        author: TEST_AUTHOR,
      },
      e,
    );
    expect(done.ok && done.value.created).toBe(true);
    expect((await filesOfHead()).sort()).toEqual([
      '.sdlc/audit/2026-11.jsonl',
      '.sdlc/project/project.yaml',
    ]);
    const text = await readFile(join(t.repo.root, '.sdlc/audit/2026-11.jsonl'), 'utf8');
    expect(text).toBe(e.line);

    // Thao tác thứ hai ghi thêm, không ghi đè dòng cũ.
    const e2 = audit(actor, 'roles', 'users.huy', 'ok', { clock });
    await commitWithAudit(
      t.repo,
      {
        files: [{ path: '.sdlc/project/users.yaml', content: 'users: []\n' }],
        message: 'Gán vai trò',
        author: TEST_AUTHOR,
      },
      e2,
    );
    expect(await readFile(join(t.repo.root, '.sdlc/audit/2026-11.jsonl'), 'utf8')).toBe(
      e.line + e2.line,
    );
  });

  it('thao tác không đổi gì thì không có commit và không có dòng lưu vết', async () => {
    const e = audit(actor, 'project_config', 'project.name', 'ok');
    const done = await commitWithAudit(
      t.repo,
      {
        files: [{ path: '.sdlc/project/project.yaml', content: 'name: cũ\n' }],
        message: 'Lưu lại như cũ',
        author: TEST_AUTHOR,
      },
      e,
    );
    expect(done.ok && done.value.created).toBe(false);
    const status = await gitText(t.repo.root, ['status', '--porcelain', '--untracked-files=all']);
    expect(status.ok && status.value).toBe('');
  });

  it('thao tác bị từ chối: dòng chờ đi cùng commit kế tiếp của dự án', async () => {
    const clock = new FakeClock('2026-11-29T08:00:00Z');
    const buffer = new AuditBuffer(clock);
    const denied = audit({ userId: 'khach' }, 'roles', 'users.huy', 'denied', { clock });
    buffer.add(t.repo, denied);
    expect(buffer.pendingCount(t.repo)).toBe(1);
    const e = audit(actor, 'project_config', 'project.name', 'ok', { clock });
    const done = await commitWithAudit(
      t.repo,
      {
        files: [{ path: '.sdlc/project/project.yaml', content: 'name: mới\n' }],
        message: 'Đổi tên',
        author: TEST_AUTHOR,
      },
      e,
      buffer,
    );
    expect(done.ok).toBe(true);
    expect(buffer.pendingCount(t.repo)).toBe(0);
    const text = await readFile(join(t.repo.root, '.sdlc/audit/2026-11.jsonl'), 'utf8');
    expect(text).toBe(denied.line + e.line);
  });

  it('dòng chờ quá 60 giây được ghi bằng commit audit.flush', async () => {
    const clock = new FakeClock('2026-11-29T08:00:00Z');
    const buffer = new AuditBuffer(clock);
    buffer.add(t.repo, audit({ userId: 'khach' }, 'sign', 'G1', 'denied', { clock }));
    expect(buffer.due()).toEqual([]);
    clock.advance(AUDIT_FLUSH_MS);
    expect(buffer.due()).toEqual([t.repo.root]);
    const done = await buffer.flush(t.repo, TEST_AUTHOR);
    expect(done.ok && done.value?.created).toBe(true);
    expect(await filesOfHead()).toEqual(['.sdlc/audit/2026-11.jsonl']);
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Action: audit.flush');
    expect(buffer.due()).toEqual([]);
    expect(await buffer.flush(t.repo, TEST_AUTHOR)).toEqual({ ok: true, value: undefined });
  });

  it('commit thất bại thì dòng chờ được trả lại hàng chờ', async () => {
    const clock = new FakeClock('2026-11-29T08:00:00Z');
    const buffer = new AuditBuffer(clock);
    buffer.add(t.repo, audit({ userId: 'khach' }, 'sign', 'G1', 'denied', { clock }));
    // Sửa tệp ngoài hệ thống để commit bị từ chối (ERR-DOC-02).
    const { writeFile } = await import('node:fs/promises');
    await writeFile(join(t.repo.root, '.sdlc/project/project.yaml'), 'name: sửa tay\n');
    const done = await commitWithAudit(
      t.repo,
      {
        files: [{ path: '.sdlc/project/project.yaml', content: 'name: mới\n' }],
        message: 'Đổi tên',
        author: TEST_AUTHOR,
      },
      audit(actor, 'project_config', 'project.name', 'ok', { clock }),
      buffer,
    );
    expect(done.ok || done.error.code).toBe('ERR-DOC-02');
    expect(buffer.pendingCount(t.repo)).toBe(1);
  });

  it('withAudit gộp nhiều dòng cùng tháng thành một phần ghi thêm', () => {
    const clock = new FakeClock('2026-11-29T08:00:00Z');
    const a = audit(actor, 'sign', 'G1', 'ok', { clock });
    const b = audit(actor, 'sign', 'G2', 'ok', { clock });
    const input = withAudit({ files: [], message: 'x', author: TEST_AUTHOR }, [a, b]);
    expect(input.appends).toEqual([{ path: '.sdlc/audit/2026-11.jsonl', text: a.line + b.line }]);
  });

  it('lưu vết ngoài dự án ghi thêm vào logs/audit.jsonl', async () => {
    const d = tempDir('sdlc dữ liệu ');
    try {
      const file = join(d, 'logs', 'audit.jsonl');
      const a = audit(actor, 'connection', 'connection.mode', 'ok', { newValue: 'api_key' });
      const b = audit(actor, 'connection', 'connection.apiKey', 'ok', {
        newValue: secretTail(FAKE_KEY),
      });
      expect((await appendInstallAudit(file, a)).ok).toBe(true);
      expect((await appendInstallAudit(file, b)).ok).toBe(true);
      expect(await readFile(file, 'utf8')).toBe(a.line + b.line);
    } finally {
      removeDir(d);
    }
  });
});
