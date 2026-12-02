/** Mô hình và kho hồ sơ của giai đoạn 8 (TSK-169; mục 3, 4 của DDD-08), nhóm ký cổng 8. */
import { parseDocument } from '@sdlc-studio/core/docstore';
import { indexFromFiles } from '@sdlc-studio/core/trace';
import { defaultGates } from '@sdlc-studio/core/project';
import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { describe, expect, it } from 'vitest';

import { OPS_DOC, OPS_PATH, business, ops } from './__fixtures__/repo.js';
import { normalizeName, type Alert, type TrialRun } from './model.js';
import {
  authorizeOps8,
  businessSignRoles8,
  opsSignRoles8,
  signGroupOfDoc,
  signGroupsOf,
  flagBlocks8,
} from './roles.js';
import { ALERTS_FILE, formatS8, nextTrialSeq, s8DataFrom, s8Path, s8Writes } from './store.js';

const alert: Alert = {
  name: 'Máy chủ dừng',
  meaning: 'm',
  level: 'critical',
  emitter: 'e',
  ops: 'OPS-01',
};
const trial: TrialRun = {
  ops: 'OPS-01',
  contentHash: 'a'.repeat(64),
  runBy: 'vh',
  date: '2026-12-01',
  environment: 'SIT',
  build: 'b1',
  passed: true,
};
const yaml = (text: string, path: string) => {
  const v = parseYamlValue(text, path);
  if (!v.ok) throw new Error(v.error.code);
  return v.value;
};

describe('kho hồ sơ giai đoạn 8', () => {
  it('ghi rồi đọc lại đúng; số thứ tự chạy thử theo tên tệp', () => {
    const data = new Map<string, unknown>([
      [ALERTS_FILE, yaml(formatS8.alerts([alert]), ALERTS_FILE)],
      [s8Path.trial(2), yaml(formatS8.trial(trial), s8Path.trial(2))],
      [
        s8Path.trial(1),
        yaml(formatS8.trial({ ...trial, passed: false, note: 'x' }), s8Path.trial(1)),
      ],
      ['docs/khac.yaml', { bất: 'kỳ' }],
    ]);
    const r = s8DataFrom(data);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    expect(r.value.alerts).toEqual([alert]);
    expect(r.value.trials.map((t) => [t.seq, t.passed])).toEqual([
      [1, false],
      [2, true],
    ]);
    expect(nextTrialSeq(r.value.trials)).toBe(3);
    expect(s8Path.trial(3)).toBe('.sdlc/stages/S8/trials/003.yaml');
  });

  it('sai lược đồ hoặc REL của mục khác tên tệp: ERR-TRC-01 kèm tên tệp', () => {
    const bad = s8DataFrom(new Map([[ALERTS_FILE, { alerts: [{ ...alert, level: 'fatal' }] }]]));
    expect(!bad.ok && bad.error).toMatchObject({
      code: 'ERR-TRC-01',
      params: { file: ALERTS_FILE },
    });
    const path = s8Path.updates('REL-0.2.0');
    const item = {
      rel: 'REL-0.1.0',
      target: 'UG-01',
      cause: ['SCR-01'],
      status: 'pending',
      baseHash: 'h',
    };
    const wrong = s8DataFrom(new Map([[path, { items: [item] }]]));
    expect(!wrong.ok && wrong.error).toMatchObject({ code: 'ERR-TRC-01', params: { file: path } });
  });

  it('không sửa kết quả chạy thử đã ghi; tệp mới đòi chưa tồn tại', () => {
    const blobs = new Map([[s8Path.trial(1), 'b'.repeat(40)]]);
    const edit = s8Writes({ blobs }, [{ path: s8Path.trial(1), content: 'x' }]);
    expect(!edit.ok && edit.error.code).toBe('SYS-02');
    const add = s8Writes({ blobs }, [{ path: s8Path.trial(2), content: 'x' }]);
    expect(add.ok && add.value[0]?.baseBlobHash).toBe('');
  });

  it('tên cảnh báo chuẩn hóa: bỏ khoảng trắng thừa, không phân biệt hoa thường', () => {
    expect(normalizeName('  Máy chủ   DỪNG ')).toBe(normalizeName('máy chủ dừng'));
  });

  it('mục OPS có mã OPS-01 vào chỉ mục truy vết', () => {
    const parsed = parseDocument(OPS_PATH, new TextEncoder().encode(OPS_DOC));
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
    const file = { path: OPS_PATH, blobHash: 'b', meta: parsed.value.meta, parsed: parsed.value };
    const index = indexFromFiles('c', [file as never], 'vi');
    expect(index.codes.filter((c) => c.type === 'OPS').map((c) => c.code)).toEqual([
      'OPS-01',
      'OPS-02',
    ]);
  });
});

describe('hai nhóm ký của cổng 8 (FR-S8-17)', () => {
  const project = { gates: defaultGates() };

  it('Vận hành ký tài liệu vận hành và release notes; nhóm nghiệp vụ ký hướng dẫn sử dụng', () => {
    expect(opsSignRoles8(project)).toEqual(['Vận hành']);
    expect(businessSignRoles8(project)).toEqual(['Đơn vị nghiệp vụ']);
    expect(signGroupsOf(project, 'Vận hành')).toEqual(['ops']);
    expect(signGroupsOf(project, 'Đơn vị nghiệp vụ')).toEqual(['business']);
    expect(signGroupOfDoc('docs/OPS/release-notes/REL-0.1.0.vi.md')).toBe('ops');
    expect(signGroupOfDoc('UG-HD')).toBe('business');
    expect(signGroupOfDoc('docs/SRS/SRS-01.vi.md')).toBeUndefined();
    expect(authorizeOps8(ops, project).ok).toBe(true);
    expect(authorizeOps8(business, project).ok).toBe(false);
  });

  it('cổng 8 chỉ có một vai trò ký thì vai trò đó ký cả hai nhóm', () => {
    const one = {
      gates: defaultGates().map((g) => (g.gate === 8 ? { ...g, signRoles: ['Vận hành'] } : g)),
    };
    expect(signGroupsOf(one, 'Vận hành')).toEqual(['ops', 'business']);
    expect(flagBlocks8(one)({ docId: 'UG-HD' }, 'Vận hành')).toBe(true);
  });

  it('cờ chưa xử lý chỉ chặn vai trò thuộc nhóm của tài liệu (CR-016)', () => {
    const blocks = flagBlocks8(project);
    expect(blocks({ docId: 'UG-HD' }, 'Vận hành')).toBe(false);
    expect(blocks({ docId: 'UG-HD' }, 'Đơn vị nghiệp vụ')).toBe(true);
    expect(blocks({ docId: 'OPS-VH' }, 'Đơn vị nghiệp vụ')).toBe(false);
    expect(blocks({ docId: 'OPS-VH' }, 'Vận hành')).toBe(true);
    expect(blocks({ docId: 'SRS-01' }, 'Vận hành')).toBe(true);
  });
});
