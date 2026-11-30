import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { describe, expect, it } from 'vitest';

import {
  APPROVAL_SCHEMA,
  EXAMPLE_SCHEMA,
  FIELDS,
  FUNCTION_SCHEMA,
  REVIEW_LINE_SCHEMA,
} from './model.js';
import {
  APPROVAL_PATH,
  EMPTY_S2_DATA,
  formatApproval,
  formatS2File,
  isApproved,
  listHash,
  readS2Data,
  S2_FILES,
  s2DataFrom,
  s2File,
  type S2Data,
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

const DATA: S2Data = {
  brdReview: [
    {
      id: 1,
      kind: 'missing_info',
      brqCodes: ['BRQ-COR-01'],
      content: 'BRQ-COR-01 chưa nói ai được tạo dự án',
      status: 'answered',
      answer: 'Chỉ quản trị',
    },
    {
      id: 2,
      kind: 'conflict',
      brqCodes: ['BRQ-S1-02', 'BRQ-S1-03'],
      content: 'Hai BRQ mâu thuẫn',
      status: 'cr',
      crCode: 'CR-14',
    },
  ],
  functions: [
    { no: 1, name: 'Tạo dự án', phase: 0 },
    { no: 2, name: 'Cổng 1', phase: 1, note: 'Kèm ký' },
  ],
  examples: [
    {
      br: 'BR-S2-21',
      expression: 'A / B * 100',
      variables: { A: 39, B: 41 },
      rounding: 'truncate',
      decimals: 1,
      result: '95.1',
    },
  ],
  openItems: [{ no: 3, content: 'Đơn vị', options: ['Ngày', 'Giờ'], blocking: 'none' } as never],
};

describe('lược đồ dữ liệu giai đoạn 2 khớp openapi.yaml (TSK-082)', () => {
  it.each([
    ['BrdReviewLine', REVIEW_LINE_SCHEMA],
    ['FunctionItem', FUNCTION_SCHEMA],
    ['FunctionListApproval', APPROVAL_SCHEMA],
    ['NumericExample', EXAMPLE_SCHEMA],
  ] as const)('%s', (name, ours) => {
    const theirs = schemas.components.schemas[name];
    expect(theirs, name).toBeDefined();
    const props = Object.keys(theirs?.properties ?? {});
    expect([...FIELDS[name]]).toEqual(props);
    expect(Object.keys(ours.properties)).toEqual(props);
    expect([...ours.required].sort()).toEqual([...(theirs?.required ?? [])].sort());
    for (const [p, def] of Object.entries(theirs?.properties ?? {})) {
      const mine = (ours.properties as Record<string, { enum?: readonly string[] }>)[p];
      if (def.enum) expect([...(mine?.enum ?? [])], `${name}.${p}`).toEqual(def.enum);
    }
  });

  it('VagueWordHit', () => {
    const theirs = schemas.components.schemas['VagueWordHit'];
    expect([...FIELDS.VagueWordHit]).toEqual(Object.keys(theirs?.properties ?? {}));
  });
});

describe('đọc ghi dữ liệu giai đoạn 2 (TSK-082)', () => {
  it('chưa có tệp nào: danh sách rỗng', () => {
    expect(s2DataFrom(new Map())).toEqual({ ok: true, value: EMPTY_S2_DATA });
  });

  it('ghi rồi đọc lại tại commit; duyệt danh sách theo mã băm của functions.yaml', async () => {
    const t = await createTempRepo();
    try {
      const files = Object.fromEntries(
        (Object.keys(S2_FILES) as (keyof typeof S2_FILES)[]).map((k) => {
          const f = s2File(k, DATA[k] as never);
          return [f.path, f.content];
        }),
      );
      const functionsText = files[S2_FILES.functions] as string;
      const approval = {
        approvedBy: 'huy',
        approvedAt: '2026-11-30T08:00:00Z',
        listHash: listHash(functionsText),
      };
      const head = await t.write({ ...files, [APPROVAL_PATH]: formatApproval(approval) });
      const read = await readS2Data(t.repo, head);
      if (!read.ok) throw new Error(JSON.stringify(read.error));
      expect(read.value.data).toEqual(DATA);
      expect(Object.keys(read.value.blobs).sort()).toEqual(Object.keys(S2_FILES).sort());
      expect(read.value.approval).toEqual(approval);
      expect(isApproved(read.value.approval, read.value.functionsText)).toBe(true);
      // Sửa danh sách sau khi duyệt thì coi là chưa duyệt.
      const edited = formatS2File('functions', [...DATA.functions, { no: 3, name: 'X', phase: 2 }]);
      expect(isApproved(approval, edited)).toBe(false);
      expect(isApproved(undefined, functionsText)).toBe(false);
      expect(formatS2File('functions', [{ phase: 1, name: 'A', no: 1 }])).toBe(
        'items:\n- no: 1\n  name: A\n  phase: 1\n',
      );
    } finally {
      t.dispose();
    }
  });

  it('sai lược đồ hoặc số lặp lại là ERR-TRC-01 kèm tên tệp', () => {
    const bad = s2DataFrom(
      new Map([[S2_FILES.brdReview, { items: [{ ...DATA.brdReview[0], brqCodes: [] }] }]]),
    );
    expect(!bad.ok && [bad.error.code, bad.error.params['file']]).toEqual([
      'ERR-TRC-01',
      S2_FILES.brdReview,
    ]);
    const dup = s2DataFrom(
      new Map([[S2_FILES.functions, { items: [DATA.functions[0], DATA.functions[0]] }]]),
    );
    expect(!dup.ok && dup.error.params['reason']).toBe('số 1 lặp lại');
    const longName = s2DataFrom(
      new Map([[S2_FILES.functions, { items: [{ no: 1, name: 'x'.repeat(151), phase: 1 }] }]]),
    );
    expect(longName.ok).toBe(false);
  });
});
