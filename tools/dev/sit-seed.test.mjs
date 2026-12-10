// Bộ dựng dữ liệu mẫu DA-MAU (TSK-147): ánh xạ TC, UC sang trạng thái chuẩn; mỗi TC Bắt buộc và mỗi
// UC trong phạm vi UAT có trạng thái; gọi API báo lỗi kèm thân phản hồi.
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import {
  apiClient,
  readTestCases,
  readUcs,
  stateOf,
  STATES_FILE,
  statesMap,
  UAT_SCOPE,
  ucStateOf,
} from './sit-seed.mjs';

describe('trạng thái chuẩn của TC và UC', () => {
  it('điều kiện trước nói rõ thắng nhóm của mã TC', () => {
    expect(stateOf('TC-PRJ-001', 'Thư mục repo-da-mau là repo git trống, có quyền ghi')).toBe(0);
    expect(stateOf('TC-PRJ-020', 'Người dùng A trên DA-MAU')).toBe(1);
    expect(stateOf('TC-DOC-003', 'BRD ở Đã ký; cổng 2 đã nộp, Đã ký')).toBe(3);
    expect(stateOf('TC-GAT-010', 'Giai đoạn 5 đang soạn')).toBe(5);
    expect(stateOf('TC-S4-001', 'Người dùng A')).toBe(4);
    expect(stateOf('TC-CHG-001', '')).toBe(3);
  });

  it('UC theo nhóm: UC-1.1 trước khi có dự án, UC-16.x giai đoạn 6', () => {
    expect(ucStateOf('UC-1.1')).toBe(0);
    expect(ucStateOf('UC-1.3')).toBe(1);
    expect(ucStateOf('UC-11.3')).toBe(1);
    expect(ucStateOf('UC-16.4')).toBe(6);
    expect(ucStateOf('UC-4.2')).toBe(3);
  });

  it('bảng ánh xạ đã sinh khớp bộ TC: mọi TC Bắt buộc và 13 UC trong phạm vi có trạng thái', () => {
    const map = parse(readFileSync(STATES_FILE, 'utf8'));
    const tcs = [
      'aic',
      'chg',
      'doc',
      'evl',
      'gat',
      'prj',
      'pub',
      's1',
      's2',
      's3',
      's4',
      's5',
      's6',
      'trc',
    ].flatMap((m) =>
      readTestCases(
        readFileSync(new URL(`../../docs/TEST/test-case-${m}.vi.md`, import.meta.url), 'utf8'),
      ),
    );
    const ucs = readUcs(
      readFileSync(new URL('../../docs/TEST/kich-ban-uat.vi.md', import.meta.url), 'utf8'),
    );
    const fresh = statesMap(tcs, ucs, UAT_SCOPE);
    expect(map.testCases).toEqual(fresh.testCases);
    expect(Object.keys(map.testCases)).toHaveLength(
      tcs.filter((t) => t.priority === 'Bắt buộc').length,
    );
    expect(Object.keys(map.uat).sort()).toEqual([...UAT_SCOPE].sort());
  });
});

describe('apiClient', () => {
  it('gửi tiêu đề phiên; mã ngoài 200, 201 báo lỗi kèm thân', async () => {
    const seen = [];
    const fake = async (url, init) => {
      seen.push([url, init.method, init.headers.Cookie]);
      return new Response(JSON.stringify({ code: 'ERR-PRJ-01' }), {
        status: url.endsWith('/x') ? 409 : 200,
      });
    };
    const api = apiClient('http://127.0.0.1:1', { Cookie: 'sdlc_session=a' }, fake);
    expect((await api('GET', '/projects')).status).toBe(200);
    await expect(api('POST', '/x', {})).rejects.toThrow(/409: \{"code":"ERR-PRJ-01"\}/);
    expect(seen[0]).toEqual(['http://127.0.0.1:1/api/v1/projects', 'GET', 'sdlc_session=a']);
  });
});
