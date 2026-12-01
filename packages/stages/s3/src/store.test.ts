import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { describe, expect, it } from 'vitest';

import {
  CONSTRAINT_SCHEMA,
  DIFF_SCHEMA,
  FIELDS,
  OPTION_SCHEMA,
  optionId,
  parseOptionId,
  RATING_SCHEMA,
  STATS_SCHEMA,
  type ArchOption,
} from './model.js';
import {
  EMPTY_S3_DATA,
  formatConstraints,
  formatOpenItems,
  formatOptions,
  formatRules,
  normName,
  readS3Data,
  S3_FILES,
  s3DataFrom,
  type S3Data,
} from './store.js';

const spec = parseYamlValue(
  readFileSync(
    fileURLToPath(new URL('../../../../docs/DDD/api/openapi.yaml', import.meta.url)),
    'utf8',
  ),
);
const schemas = (spec.ok ? spec.value : {}) as {
  components: {
    schemas: Record<
      string,
      { properties: Record<string, { type?: string; enum?: string[] }>; required?: string[] }
    >;
  };
};

const OPTION_A: ArchOption = {
  decisionKey: 'architecture-style',
  name: 'Một khối mô-đun',
  description: 'Lõi TypeScript, lưu trong git',
  pros: 'Một ngôn ngữ',
  cons: 'DOCX ít tính năng',
  ratings: [{ nfr: 'NFR-16', level: 'meets', reason: 'Một gói npm' }],
  chosen: true,
};

const DATA: S3Data = {
  constraints: [
    { kind: 'must_use', name: 'Git cục bộ', version: '2.40 trở lên', note: 'API-02' },
    { kind: 'must_not_use', name: 'Mô hình ngoài Anthropic' },
  ],
  decisions: [
    { key: 'architecture-style', title: 'Kiểu kiến trúc', context: 'Một người dùng, tự cài' },
  ],
  options: [
    OPTION_A,
    {
      ...OPTION_A,
      name: 'Nhiều dịch vụ',
      chosen: false,
      ratings: [{ nfr: 'NFR-16', level: 'fails', reason: 'Phải cài container' }],
    },
  ],
  rules: {
    defaults: [{ group: 'PRJ', cmps: ['CMP-05'] }],
    overrides: [{ fr: 'FR-PRJ-03', mode: 'add', cmps: ['CMP-02'] }],
  },
  openItems: [
    { no: 1, content: 'Định dạng đặc tả API', options: ['OpenAPI', 'AsyncAPI'], blocking: 'none' },
  ],
};

describe('lược đồ dữ liệu giai đoạn 3 khớp openapi.yaml (TSK-090)', () => {
  it.each([
    ['TechConstraint', CONSTRAINT_SCHEMA],
    ['ArchOption', OPTION_SCHEMA],
    ['NfrRating', RATING_SCHEMA],
    ['ApiDiff', DIFF_SCHEMA],
    ['AssignmentStats', STATS_SCHEMA],
  ] as const)('%s', (name, ours) => {
    const theirs = schemas.components.schemas[name];
    expect(theirs, name).toBeDefined();
    // `id`, `decisionTitle` của ArchOption chỉ có ở `listArchOptions`, không lưu (CR số 14 điểm 10).
    const viewOnly: readonly string[] = name === 'ArchOption' ? ['id', 'decisionTitle'] : [];
    const props = Object.keys(theirs?.properties ?? {}).filter((p) => !viewOnly.includes(p));
    expect([...FIELDS[name]]).toEqual(props);
    expect(Object.keys(ours.properties)).toEqual(props);
    expect([...ours.required].sort()).toEqual([...(theirs?.required ?? [])].sort());
    for (const [p, def] of Object.entries(theirs?.properties ?? {})) {
      const mine = (ours.properties as Record<string, { enum?: readonly string[] }>)[p];
      if (def.enum) expect([...(mine?.enum ?? [])], `${name}.${p}`).toEqual(def.enum);
    }
  });

  it('mã phương án trong đường dẫn', () => {
    expect(optionId('architecture-style', 2)).toBe('architecture-style.2');
    expect(parseOptionId('architecture-style.2')).toEqual({
      decisionKey: 'architecture-style',
      n: 2,
    });
    expect(parseOptionId('Architecture.0')).toBeUndefined();
    expect(parseOptionId('x')).toBeUndefined();
  });
});

describe('đọc ghi dữ liệu giai đoạn 3 (TSK-090)', () => {
  it('chưa có tệp nào: danh sách rỗng, chưa có quy tắc gán', () => {
    expect(s3DataFrom(new Map())).toEqual({ ok: true, value: EMPTY_S3_DATA });
  });

  it('ghi rồi đọc lại tại commit giữ nguyên dữ liệu', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write({
        [S3_FILES.constraints]: formatConstraints(DATA.constraints),
        [S3_FILES.options]: formatOptions(DATA.decisions, DATA.options),
        [S3_FILES.rules]: formatRules(DATA.rules ?? { defaults: [], overrides: [] }),
        [S3_FILES.openItems]: formatOpenItems(DATA.openItems),
      });
      const read = await readS3Data(t.repo, head);
      if (!read.ok) throw new Error(JSON.stringify(read.error));
      expect(read.value.data).toEqual(DATA);
      expect(Object.keys(read.value.blobs).sort()).toEqual(Object.keys(S3_FILES).sort());
      expect(formatConstraints([{ name: 'A', kind: 'available' }])).toBe(
        'items:\n- kind: available\n  name: A\n',
      );
    } finally {
      t.dispose();
    }
  });

  it('sai lược đồ là ERR-TRC-01 kèm tên tệp', () => {
    const bad = s3DataFrom(
      new Map([[S3_FILES.constraints, { items: [{ kind: 'forbidden', name: 'X' }] }]]),
    );
    expect(!bad.ok && [bad.error.code, bad.error.params['file']]).toEqual([
      'ERR-TRC-01',
      S3_FILES.constraints,
    ]);
    const long = s3DataFrom(
      new Map([[S3_FILES.constraints, { items: [{ kind: 'must_use', name: 'x'.repeat(101) }] }]]),
    );
    expect(long.ok).toBe(false);
    const level = s3DataFrom(
      new Map([
        [
          S3_FILES.options,
          { items: [{ ...OPTION_A, ratings: [{ nfr: 'NFR-01', level: 'ok', reason: 'x' }] }] },
        ],
      ]),
    );
    expect(level.ok).toBe(false);
  });

  it('một quyết định có hai phương án được chọn là ERR-TRC-01', () => {
    const two = s3DataFrom(new Map([[S3_FILES.options, { items: [OPTION_A, OPTION_A] }]]));
    expect(!two.ok && two.error.params['reason']).toMatch(/hơn một phương án/);
  });

  it('chuẩn hóa tên: bỏ khoảng trắng thừa, không phân biệt hoa thường', () => {
    expect(normName('  Git   Cục Bộ ')).toBe(normName('git cục bộ'));
  });
});
