import { readFileSync } from 'node:fs';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { parseYamlValue } from '../kernel/index.js';
import { createFixtureRepo } from './fixture-repo.js';
import { buildIndex } from './index-build.js';
import { TRACE_FIELDS, VIOLATION_KINDS, type Index } from './model.js';

describe('buildIndex trên dự án mẫu nhỏ (FR-TRC-01)', () => {
  let t: Awaited<ReturnType<typeof createFixtureRepo>>;
  let index: Index;
  beforeAll(async () => {
    t = await createFixtureRepo('clean');
    const built = await buildIndex({ repo: t.repo, commit: t.head });
    if (!built.ok) throw new Error(built.error.code);
    index = built.value;
  });
  afterAll(() => t.dispose());

  // Đếm tay trên __fixtures__/clean: BRD có 2 BO + 3 BRQ; SRS có 3 FR + 1 BR + 1 UC.
  it('có đúng 10 mã, kèm tài liệu, mục, dòng', () => {
    expect(index.codes.map((c) => c.code)).toEqual([
      'BO-01',
      'BO-02',
      'BR-PRJ-01',
      'BRQ-COR-01',
      'BRQ-COR-02',
      'BRQ-COR-03',
      'FR-PRJ-01',
      'FR-PRJ-02',
      'FR-PRJ-03',
      'UC-1.1',
    ]);
    expect(index.codes.find((c) => c.code === 'FR-PRJ-03')).toEqual({
      code: 'FR-PRJ-03',
      type: 'FR',
      docId: 'SRS-01',
      language: 'vi',
      sectionId: '1',
      line: 22,
      status: 'active',
      phase: 1,
    });
    expect(index.codes.find((c) => c.code === 'UC-1.1')).toMatchObject({
      docId: 'SRS-01',
      sectionId: '3/uc-1.1.-tao-du-an',
      line: 33,
    });
  });

  // Tham chiếu: BRD 4 (cột BO); SRS 3 (văn xuôi, khoảng "đến 03") + 3 (cột Nguồn) + 2 (cột FR) + 2 (UC).
  it('có đúng 14 tham chiếu, trong đó 3 ở văn xuôi', () => {
    expect(index.refs).toHaveLength(14);
    expect(index.refs.filter((r) => r.from === undefined).map((r) => r.to)).toEqual([
      'BRQ-COR-01',
      'BRQ-COR-02',
      'BRQ-COR-03',
    ]);
  });

  // Liên kết: mọi tham chiếu nằm trong vùng khai báo, 14 - 3 = 11.
  it('có đúng 11 liên kết với chiều tính theo tầng', () => {
    expect(index.links.map((l) => `${l.from}>${l.to}:${l.direction}`)).toEqual([
      'BR-PRJ-01>FR-PRJ-01:up',
      'BR-PRJ-01>FR-PRJ-02:up',
      'BRQ-COR-01>BO-01:up',
      'BRQ-COR-02>BO-01:up',
      'BRQ-COR-02>BO-02:up',
      'BRQ-COR-03>BO-02:up',
      'FR-PRJ-01>BRQ-COR-01:up',
      'FR-PRJ-02>BRQ-COR-01:up',
      'FR-PRJ-03>BRQ-COR-02:up',
      'UC-1.1>BR-PRJ-01:same',
      'UC-1.1>FR-PRJ-01:up',
    ]);
    expect(index.links[0]).toMatchObject({ docId: 'SRS-01', line: 29 });
  });

  it('ngôn ngữ gốc đọc từ project.yaml; liên kết chỉ lập trên bản ngôn ngữ gốc', async () => {
    const en = await t.write({ '.sdlc/project/project.yaml': 'sourceLanguage: en\n' });
    const built = await buildIndex({ repo: t.repo, commit: en });
    expect(built.ok && built.value.sourceLanguage).toBe('en');
    expect(built.ok && built.value.links).toEqual([]);
    expect(built.ok && built.value.codes).toHaveLength(10);
  });

  it('một tệp nguồn hỏng làm cả lần dựng dừng với ERR-TRC-01 kèm tên tệp', async () => {
    const bad = await t.write({ 'docs/SRS/srs-02.vi.md': '# Thiếu phần đầu YAML\n' });
    const built = await buildIndex({ repo: t.repo, commit: bad });
    expect(!built.ok && built.error).toMatchObject({
      code: 'ERR-TRC-01',
      params: { file: 'docs/SRS/srs-02.vi.md' },
    });
  });
});

describe('khoảng mã chỉ mở ra các mã có khai báo (mục 3.5 của DDD tổng quan, CR-007)', () => {
  it('mã nằm giữa hai đầu khoảng mà không có khai báo thì không thành tham chiếu; hai đầu vẫn được kiểm', async () => {
    const t = await createFixtureRepo('clean');
    try {
      const srs = 'docs/SRS/srs-01.vi.md';
      const text = readFileSync(new URL(`./__fixtures__/clean/${srs}`, import.meta.url), 'utf8');
      // BRQ-COR-04 và 05 không có khai báo: 04 nằm giữa khoảng, 05 là đầu khoảng được viết ra.
      const head = await t.write({ [srs]: `${text}\nXem BRQ-COR-02 đến BRQ-COR-05.\n` });
      const built = await buildIndex({ repo: t.repo, commit: head });
      if (!built.ok) throw new Error(built.error.code);
      const added = built.value.refs.filter((r) => r.docId === 'SRS-01' && r.line > 36);
      expect(added.map((r) => r.to)).toEqual(['BRQ-COR-02', 'BRQ-COR-03', 'BRQ-COR-05']);
    } finally {
      t.dispose();
    }
  });
});

describe('kiểu của chỉ mục khớp lược đồ trong openapi.yaml (điều kiện hoàn thành chung số 5)', () => {
  const openapi = parseYamlValue(
    readFileSync(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url), 'utf8'),
  );
  interface Schema {
    properties: Record<string, { enum?: string[] }>;
  }
  const schemas = (
    openapi.ok ? (openapi.value as { components: { schemas: Record<string, Schema> } }) : undefined
  )?.components.schemas;
  // Thực thể không thao tác nào dùng tới (ví dụ `Link`) không có trong openapi.yaml (mục 6.4 của DDD
  // tổng quan, TSK-111): lấy tên thuộc tính từ nguồn sinh `docs/DDD/_data/entities.yaml`.
  const data = parseYamlValue(
    readFileSync(new URL('../../../docs/DDD/_data/entities.yaml', import.meta.url), 'utf8'),
  );
  const entities = (
    data.ok
      ? (data.value as { entities: { name: string; fields: { name: string }[] }[] })
      : undefined
  )?.entities;
  const propertyNames = (name: string) =>
    schemas?.[name]
      ? Object.keys(schemas[name].properties)
      : (entities?.find((e) => e.name === name)?.fields.map((f) => f.name) ?? []);

  it.each(Object.keys(TRACE_FIELDS) as (keyof typeof TRACE_FIELDS)[])(
    'tên thuộc tính của %s trùng lược đồ',
    (name) => {
      expect([...TRACE_FIELDS[name]].sort()).toEqual(propertyNames(name).sort());
    },
  );

  it('loại vi phạm trùng enum của lược đồ', () => {
    expect([...VIOLATION_KINDS]).toEqual(schemas?.['Violation']?.properties['kind']?.enum);
  });
});
