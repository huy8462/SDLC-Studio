import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readFileAt } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { CODE_KINDS, formatCode, isCounterKey, matchesKind, parseCode } from './code-kinds.js';
import { allocateCode, COUNTERS_PATH, formatCounters, readCounters } from './codes.js';
import { SAMPLE_DOC, SAMPLE_PATH } from './sample-doc.js';

const ACTOR = { name: 'Trần Thị Soạn', email: 'soan@example.invalid' };

describe('sổ loại mã (mục 5.3 của DDD-00)', () => {
  it('có đủ 19 loại và mỗi loại khớp mã mẫu của mình', () => {
    expect(CODE_KINDS.map((k) => k.prefix)).toEqual(
      'BO BRQ FR NFR BR UC SCR API ERR ADR CMP TSK TC DEF REL OPS UG CHK CR'.split(' '),
    );
    const samples: [string, string, boolean][] = [
      ['BO', 'BO-01', true],
      ['BRQ', 'BRQ-COR-21', true],
      ['BRQ', 'BRQ-01', true],
      ['FR', 'FR-PRJ-01', true],
      ['FR', 'FR-01', false],
      ['FR', 'FR-PRJ-1', false],
      ['UC', 'UC-4.4', true],
      ['SCR', 'SCR-101', true],
      ['ADR', 'ADR-005', true],
      ['ADR', 'ADR-05', false],
      ['TSK', 'TSK-1234', true],
      ['TC', 'TC-PRJ-001', true],
      ['REL', 'REL-1.2.3', true],
      ['XYZ', 'XYZ-01', false],
    ];
    for (const [kind, code, expected] of samples)
      expect(matchesKind(code, kind), code).toBe(expected);
  });

  it('tách và dựng mã theo tiền tố đầy đủ', () => {
    expect(parseCode('FR-PRJ-07')).toMatchObject({ counterKey: 'FR-PRJ', number: 7 });
    expect(parseCode('UC-4.12')).toMatchObject({ counterKey: 'UC-4', number: 12 });
    expect(parseCode('FR-07')).toBeUndefined();
    expect(formatCode('FR-PRJ', 7)).toBe('FR-PRJ-07');
    expect(formatCode('UC-4', 5)).toBe('UC-4.5');
    expect(formatCode('ADR', 23)).toBe('ADR-023');
    expect(formatCode('FR-PRJ', 100)).toBeUndefined();
    expect(['FR-PRJ', 'BO', 'BRQ', 'BRQ-COR', 'UC-4'].every(isCounterKey)).toBe(true);
    expect(['FR', 'BO-AB', 'XYZ', 'REL', 'fr-prj', ''].some(isCounterKey)).toBe(false);
  });
});

describe('allocateCode (FR-DOC-05, BR-COR-05)', () => {
  let t: TempRepo;
  beforeEach(async () => {
    t = await createTempRepo();
    await t.write({ [SAMPLE_PATH]: SAMPLE_DOC });
  });
  afterEach(() => t.dispose());

  it('BR-COR-05: hai lần cấp liên tiếp cho hai mã khác nhau, tăng dần, mỗi lần một commit', async () => {
    const a = await allocateCode(t.repo, ACTOR, 'FR-PRJ');
    const b = await allocateCode(t.repo, ACTOR, 'FR-PRJ');
    // Tài liệu mẫu đã khai báo FR-PRJ-01 và FR-PRJ-02 nên số kế tiếp là 3.
    expect(a.ok && a.value.code).toBe('FR-PRJ-03');
    expect(b.ok && b.value.code).toBe('FR-PRJ-04');
    expect(a.ok && b.ok && a.value.commit !== b.value.commit).toBe(true);
    const file = await readFileAt(t.repo, 'HEAD', COUNTERS_PATH);
    expect(file.ok && file.value.content).toBe(formatCounters({ 'FR-PRJ': 4 }));
  });

  it('BR-COR-05: hai lần cấp chạy đồng thời không bao giờ trả cùng một mã', async () => {
    const results = await Promise.all([
      allocateCode(t.repo, ACTOR, 'BO'),
      allocateCode(t.repo, ACTOR, 'BO'),
      allocateCode(t.repo, ACTOR, 'BO'),
    ]);
    const codes = results.map((r) => (r.ok ? r.value.code : r.error.code)).sort();
    expect(codes).toEqual(['BO-01', 'BO-02', 'BO-03']);
  });

  it('mỗi tiền tố có bộ đếm riêng; tệp bộ đếm sắp khóa theo bảng chữ cái', async () => {
    await allocateCode(t.repo, ACTOR, 'UC-1');
    await allocateCode(t.repo, ACTOR, 'BR-COR');
    const uc = await allocateCode(t.repo, ACTOR, 'UC-2');
    expect(uc.ok && uc.value.code).toBe('UC-2.1');
    const head = await readCounters(t.repo, 'HEAD');
    expect(head.ok && head.value.counters).toEqual({ 'BR-COR': 1, 'UC-1': 2, 'UC-2': 1 });
    expect(head.ok && Object.keys(head.value.counters)).toEqual(['BR-COR', 'UC-1', 'UC-2']);
  });

  it('tiền tố không có trong sổ bị từ chối với SYS-02 và không tạo commit', async () => {
    for (const prefix of ['XYZ', 'FR', 'REL', 'BO-AB']) {
      const r = await allocateCode(t.repo, ACTOR, prefix);
      expect(!r.ok && r.error.code, prefix).toBe('SYS-02');
    }
    const file = await readFileAt(t.repo, 'HEAD', COUNTERS_PATH);
    expect(!file.ok && file.error.code).toBe('SYS-03');
  });
});
