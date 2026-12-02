/** Kiểm tra tài liệu vận hành (TSK-170; mục 5.1 của DDD-08; FR-S8-01, 02, 14). */
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { OPS_DOC, OPS_NO_ROLLBACK, OPS_PATH, author, s8Fixture } from './__fixtures__/repo.js';
import {
  checkOpsDocs,
  concreteAction,
  isOpsDoc,
  opsBlockingError,
  opsIssues,
  opsSaveGuard,
  parseOpsItems,
} from './ops.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

describe('mục OPS', () => {
  it('đọc mục thao tác và tham khảo, bước và bước quay lui, mã băm', () => {
    const items = parseOpsItems(OPS_PATH, OPS_DOC);
    expect(items.map((i) => [i.code, i.kind])).toEqual([
      ['OPS-01', 'operation'],
      ['OPS-02', 'reference'],
    ]);
    const [op] = items;
    expect(op).toMatchObject({
      title: 'Khởi động máy chủ',
      condition: 'Sau khi cài đặt',
      cmps: ['CMP-02'],
      alerts: ['Máy chủ dừng'],
      part: { index: 2 },
    });
    expect(op?.steps.map((s) => s.no)).toEqual(['1', '2']);
    expect(op?.rollback).toHaveLength(1);
    expect(op?.hash).toMatch(/^[0-9a-f]{64}$/);
    // Mã băm đổi khi nội dung mục đổi, không đổi khi phần khác của tệp đổi.
    const edited = parseOpsItems(OPS_PATH, OPS_DOC.replace('Sau khi cài đặt', 'Sau khi nâng cấp'));
    expect(edited[0]?.hash).not.toBe(op?.hash);
    const other = parseOpsItems(
      OPS_PATH,
      OPS_DOC.replace('Sao lưu hằng ngày.', 'Sao lưu hằng tuần.'),
    );
    expect(other[0]?.hash).toBe(op?.hash);
  });

  it('thao tác cụ thể: lệnh trong mã nội dòng hoặc tên nút trong ngoặc kép (FR-S8-14)', () => {
    expect(concreteAction('Chạy `sdlc serve`')).toBe(true);
    expect(concreteAction('Bấm "Lưu"')).toBe(true);
    expect(concreteAction('Khởi động lại máy chủ')).toBe(false);
  });

  it('mục thao tác không có bước quay lui báo ERR-S8-08; saveSection từ chối lưu', () => {
    expect(opsIssues(OPS_PATH, OPS_DOC)).toEqual([]);
    const issues = opsIssues(OPS_PATH, OPS_NO_ROLLBACK);
    expect(issues).toMatchObject([{ code: 'ERR-S8-08', item: 'OPS-01' }]);
    expect(issues[0]?.message).toContain('bước quay lui');
    const blocked = opsSaveGuard(OPS_PATH, OPS_NO_ROLLBACK);
    expect(!blocked.ok && blocked.error).toMatchObject({
      code: 'ERR-S8-08',
      params: { code: 'OPS-01' },
    });
    // Ngoài tài liệu vận hành (release notes, tệp khác) thì không kiểm.
    expect(opsSaveGuard('docs/OPS/release-notes/REL-0.1.0.vi.md', OPS_NO_ROLLBACK).ok).toBe(true);
    expect(opsSaveGuard('docs/SRS/SRS-01.vi.md', OPS_NO_ROLLBACK).ok).toBe(true);
    expect(isOpsDoc('docs/OPS/_data/x.md')).toBe(false);
  });

  it('chuỗi khớp mẫu bí mật báo ERR-S8-06 trước ERR-S8-08 và gắn vào mục chứa', () => {
    const secret = OPS_NO_ROLLBACK.replace(
      'Chạy `sdlc serve`',
      'Chạy `sdlc serve --token ghp_abcdefghijklmnopqrstuvwxyz0123456789`',
    );
    const issues = opsIssues(OPS_PATH, secret);
    expect(issues.map((i) => i.code).sort()).toEqual(['ERR-S8-06', 'ERR-S8-08']);
    expect(issues.find((i) => i.code === 'ERR-S8-06')?.item).toBe('OPS-01');
    const r = opsBlockingError(OPS_PATH, secret);
    expect(!r.ok && r.error.code).toBe('ERR-S8-06');
  });

  it('bước không có lệnh hay tên nút là vi phạm FR-S8-14 nhưng không chặn lưu', () => {
    const vague = OPS_DOC.replace('Chạy `sdlc stop`', 'Dừng máy chủ');
    expect(opsIssues(OPS_PATH, vague)).toMatchObject([{ code: 'FR-S8-14', item: 'OPS-01' }]);
    expect(opsBlockingError(OPS_PATH, vague).ok).toBe(true);
  });

  it('checkOpsDocs trả vi phạm của mọi tệp tài liệu vận hành tại đầu nhánh', async () => {
    const { opened } = await s8Fixture(repos, {
      [OPS_PATH]: OPS_NO_ROLLBACK,
      'docs/OPS/release-notes/REL-0.1.0.vi.md': '# RN\n',
    });
    const r = await checkOpsDocs(opened, author);
    expect(r.ok && r.value.violations).toMatchObject([
      { kind: 'rule', code: 'ERR-S8-08', docId: OPS_PATH },
    ]);
  });
});
