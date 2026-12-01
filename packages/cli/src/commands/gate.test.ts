import { gitText } from '@sdlc-studio/core/git';
import { createFixtureRepo, createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createProgram } from '../program.js';

async function sdlc(...args: string[]) {
  let out = '';
  let err = '';
  let code: number | undefined;
  const program = createProgram({
    version: '0.0.0',
    io: { out: (s) => (out += s), err: (s) => (err += s) },
    exit: (c) => (code = c),
  });
  await program.parseAsync(['node', 'sdlc', ...args]);
  return { code, out, err };
}

const brd = (language: 'vi' | 'en') => `---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: Dự án mẫu
language: ${language}
version: "0.1"
---
# BRD-01. Dự án mẫu

## Bảng ghi nhận thay đổi

<!-- sdlc:changelog -->
| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |
|---|---|---|---|---|---|
| (chưa có) | 28/11/2026 | Toàn bộ | Lập | Khởi tạo | 0.1 |

## 1. Mục tiêu kinh doanh

Ghi vấn đề tồn đọng.

<!-- sdlc:table declares=BO -->
| Mã | Mục tiêu | Chỉ số đo | Ngưỡng |
|---|---|---|---|
| BO-01 | Rút ngắn thời gian lập tài liệu | Số giờ lập một BRD | Dưới 8 giờ |

## 2. Phạm vi

### 2.1. Trong phạm vi

- Lập BRD.

### 2.2. Ngoài phạm vi

- Lập SRS.

## 3. Yêu cầu nghiệp vụ

<!-- sdlc:table declares=BRQ -->
| Mã | Yêu cầu | BO | Ưu tiên | Pha |
|---|---|---|---|---|
| BRQ-COR-01 | Lập BRD theo template | BO-01 | Bắt buộc | 1 |
`;

describe('sdlc gate, sdlc collect (API-04, FR-GAT-15; TSK-049)', () => {
  let good: TempRepo;
  let clean: TempRepo & { readonly head: string };
  beforeAll(async () => {
    good = await createTempRepo();
    await good.write({ 'docs/BRD/brd-01.vi.md': brd('vi'), 'docs/BRD/brd-01.en.md': brd('en') });
    // CHK-S1-02 cần kết quả kiểm tra đường dẫn của commit nội dung (dự án chưa có nguồn nào).
    const collected = await sdlc('collect', '1', good.repo.root);
    expect(collected.out).toContain('Đã thu thập link-check cho cổng 1');
    clean = await createFixtureRepo('clean');
  });
  afterAll(() => {
    good.dispose();
    clean.dispose();
  });

  it('mọi CHK Chặn đạt: mã thoát 0; không ghi gì vào repo; bỏ CHK Gắn cờ', async () => {
    const before = await gitText(good.repo.root, ['rev-parse', 'HEAD']);
    const run = await sdlc('gate', '1', good.repo.root);
    expect(run.err).toBe('');
    expect(run.code).toBe(0);
    expect(run.out).toContain('Cổng 1 tại commit');
    expect(run.out).toMatch(/^CHK-COR-11\s+Thống kê\s+Thống kê\s+0\s+0$/m);
    // CHK-COR-10 (Gắn cờ) có vi phạm "vấn đề tồn đọng" nhưng không được in.
    expect(run.out).not.toContain('CHK-COR-10');
    expect(run.out).not.toContain('CHK-COR-09');
    const after = await gitText(good.repo.root, ['rev-parse', 'HEAD']);
    expect(after).toEqual(before);
    const status = await gitText(good.repo.root, ['status', '--porcelain']);
    expect(status.ok && status.value).toBe('');
  });

  it('có CHK Chặn không đạt: mã thoát 1; JSON có cổng, commit, kết quả, danh sách CHK', async () => {
    const run = await sdlc('gate', '2', clean.repo.root, '--format', 'json');
    expect(run.code).toBe(1);
    const json = JSON.parse(run.out) as {
      gate: number;
      commit: string;
      result: string;
      checks: { check: string; kind: string; outcome: string }[];
    };
    expect(Object.keys(json)).toEqual(['commit', 'checks', 'gate', 'result']);
    expect(json).toMatchObject({ gate: 2, commit: clean.head, result: 'fail' });
    // 10 CHK-COR loại Chặn, Thống kê và 9 CHK-S2 loại Chặn, Thống kê (TSK-083).
    expect(json.checks.map((c) => c.check)).toHaveLength(19);
    expect(json.checks.filter((c) => c.outcome === 'fail').map((c) => c.check)).toEqual([
      'CHK-COR-06',
      'CHK-COR-08',
      // Bộ mẫu `clean` dành cho kiểm tra truy vết: bảng FR không có cột BRQ nguồn, BR không có nhãn.
      'CHK-S2-02',
      'CHK-S2-06',
    ]);
    const again = await sdlc('gate', '2', clean.repo.root, '--format', 'json');
    expect(again.out).toBe(run.out);
  });

  it('không chạy được: mã thoát 2', async () => {
    expect((await sdlc('gate', '9', good.repo.root)).code).toBe(2);
    expect((await sdlc('gate', '1', good.repo.root, '--format', 'xml')).code).toBe(2);
    const missing = await sdlc('gate', '1', `${good.repo.root}/khong-co`);
    expect(missing.code).toBe(2);
    expect(missing.err).not.toBe('');
  });

  it('collect: cổng không có CHK cần thu thập thì không tạo commit', async () => {
    const before = await gitText(good.repo.root, ['rev-parse', 'HEAD']);
    const run = await sdlc('collect', '2', good.repo.root);
    expect(run.code).toBe(0);
    expect(run.out).toContain('không có CHK cần thu thập');
    expect(await gitText(good.repo.root, ['rev-parse', 'HEAD'])).toEqual(before);
    expect((await sdlc('collect', '0', good.repo.root)).code).toBe(2);
  });
});
