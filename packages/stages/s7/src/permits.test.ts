/** Văn bản cho phép pentest (TSK-163; mục 5.3 của DDD-07; BR-S7-21, BR-S7-22). */
import { gitText } from '@sdlc-studio/core/git';
import type { TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { author, s7Fixture, security, viewer } from './__fixtures__/repo.js';
import {
  addPermit,
  attachmentPath,
  checkPermit,
  hostOf,
  inScope,
  isScopeEntry,
  listPermits,
} from './permits.js';
import { permitValidity } from './states.js';
import { readS7Data, s7Path } from './store.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const PDF = {
  fileName: 'cho-phep.pdf',
  data: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x0d, 0x0a]),
};
const META = {
  targetSystem: 'SDLC-STUDIO',
  addresses: ['sit.example.vn', '10.0.0.0/24'],
  includesProduction: false,
  startsAt: '2026-12-02T08:00:00Z',
  endsAt: '2026-12-02T18:00:00Z',
  grantedBy: 'Huy (chủ sản phẩm)',
};

describe('phạm vi của văn bản (BR-S7-22)', () => {
  it('ví dụ của kế hoạch: tên miền con không thuộc phạm vi; 10.0.0.5 thuộc 10.0.0.0/24', () => {
    expect(inScope('sit.example.vn', META.addresses)).toBe(true);
    expect(inScope(hostOf('SIT.Example.VN.') ?? '', META.addresses)).toBe(true);
    expect(inScope('a.sit.example.vn', META.addresses)).toBe(false);
    expect(inScope('10.0.0.5', META.addresses)).toBe(true);
    expect(inScope('10.0.1.5', META.addresses)).toBe(false);
    expect(inScope('2001:db8::5', ['2001:db8::/64'])).toBe(true);
    expect(inScope('10.0.0.5', ['10.0.0.5'])).toBe(true);
    // Dải CIDR không làm tên miền thuộc phạm vi.
    expect(inScope('example.vn', ['10.0.0.0/8'])).toBe(false);
  });

  it('địa chỉ dạng URL lấy phần máy; phần tử phạm vi hợp lệ', () => {
    expect(hostOf('http://sit.example.vn:4700/app')).toBe('sit.example.vn');
    expect(hostOf('http://[2001:db8::5]:80/')).toBe('2001:db8::5');
    expect(isScopeEntry('sit.example.vn')).toBe(true);
    expect(isScopeEntry('10.0.0.0/33')).toBe(false);
    expect(isScopeEntry('-bad-.vn')).toBe(false);
    expect(isScopeEntry('http://x.vn')).toBe(false);
  });

  it('hiệu lực hai đầu tính cả (BR-S7-21): tới 18:00 thì 18:00 còn, 18:01 hết', () => {
    const p = { ...META, file: 'x' };
    expect(permitValidity(p, new Date('2026-12-02T18:00:00Z'))).toBe('valid');
    expect(permitValidity(p, new Date('2026-12-02T18:01:00Z'))).toBe('expired');
    expect(permitValidity(p, new Date('2026-12-02T07:59:00Z'))).toBe('not_yet');
  });
});

describe('checkPermit (ERR-S7-05)', () => {
  it.each([
    ['thiếu tệp', META, undefined, 'file'],
    ['phạm vi rỗng', { ...META, addresses: [] }, PDF, 'addresses'],
    ['địa chỉ sai', { ...META, addresses: ['a b'] }, PDF, 'addresses'],
    ['kết thúc trước bắt đầu', { ...META, endsAt: META.startsAt }, PDF, 'endsAt'],
    ['thiếu người cho phép', { ...META, grantedBy: ' ' }, PDF, 'grantedBy'],
  ])('%s', (_n, meta, file, field) => {
    const r = checkPermit(meta, file);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ code: 'ERR-S7-05', params: { field } });
  });

  it('tên tệp đính kèm', () => {
    expect(attachmentPath(3, 'Văn bản.PDF')).toBe('.sdlc/stages/S7/permits/003-van-ban.pdf');
    expect(attachmentPath(3, 'x.exe')).toBe('.sdlc/stages/S7/permits/003-van-ban.bin');
  });
});

describe('addPermit, listPermits (FR-S7-06)', () => {
  it('ghi văn bản và tệp bằng một commit; không sửa được sau khi ghi', async () => {
    const { t, ctx, opened } = await s7Fixture(repos);
    const r = await addPermit(ctx, opened, security, JSON.stringify(META), PDF);
    expect(r.ok, JSON.stringify(!r.ok && r.error)).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({ id: 1, file: '.sdlc/stages/S7/permits/001-van-ban.pdf' });
    const files = await gitText(t.repo.root, ['show', '--name-only', '--format=', 'HEAD']);
    expect(files.ok && files.value.trim().split('\n').sort()).toEqual([
      '.sdlc/stages/S7/permits/001-van-ban.pdf',
      s7Path.permit(1),
    ]);
    const bytes = await gitText(t.repo.root, ['cat-file', '-s', `HEAD:${r.value.file}`]);
    expect(bytes.ok && bytes.value.trim()).toBe('6');
    const second = await addPermit(ctx, opened, security, META, PDF);
    expect(second.ok && second.value.id).toBe(2);
    const list = await listPermits(opened, viewer);
    expect(list.ok && list.value.map((p) => p.id)).toEqual([1, 2]);
    const read = await readS7Data(t.repo, 'HEAD');
    expect(read.ok && read.value.data.permits[0]?.addresses).toEqual(META.addresses);
  });

  it('người không giữ vai trò An toàn thông tin của cổng 7 nhận ERR-PRJ-05', async () => {
    const { ctx, opened } = await s7Fixture(repos);
    const r = await addPermit(ctx, opened, author, META, PDF);
    expect(!r.ok && r.error.code).toBe('ERR-PRJ-05');
  });

  it('dự án mức Trung bình (cổng 7 chỉ có Vận hành): người giữ Vận hành được ghi', async () => {
    const gates = [{ gate: 7, required: true, signRoles: ['Vận hành'] }];
    const { ctx, opened } = await s7Fixture(repos, {}, { gates });
    const vh = { ...security, signRoles: ['Vận hành'] };
    expect((await addPermit(ctx, opened, vh, META, PDF)).ok).toBe(true);
    expect((await addPermit(ctx, opened, security, META, PDF)).ok).toBe(false);
  });
});
