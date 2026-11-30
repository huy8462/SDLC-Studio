import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { describe, expect, it } from 'vitest';

import {
  CLAIM_SCHEMA,
  DATA_POINT_SCHEMA,
  FIELDS,
  IDEA_SCHEMA,
  LINK_CHECK_SCHEMA,
  QUESTION_SCHEMA,
  SOURCE_SCHEMA,
  type IdeaBrief,
} from './model.js';
import {
  EMPTY_S1_DATA,
  formatMarketReview,
  formatS1File,
  MARKET_REVIEW_PATH,
  readMarketReview,
  readS1Data,
  S1_FILES,
  s1DataFrom,
  s1File,
  type S1Data,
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

const IDEA: IdeaBrief = {
  problem: 'Quy trình SDLC rời rạc giữa các công cụ',
  users: 'Một người làm sản phẩm phần mềm',
  outcome: 'Tài liệu ký theo cổng, truy vết đầy đủ',
  constraints: 'Chạy trên máy cá nhân, chỉ dùng Claude',
};

const DATA: S1Data = {
  idea: IDEA,
  questions: [
    { id: 1, content: 'Ai là người dùng chính?', status: 'answered', answer: 'Huy' },
    { id: 2, content: 'Có cần đa ngôn ngữ?', status: 'undecided', openItem: 1 },
  ],
  sources: [
    { no: 1, kind: 'url', ref: 'https://example.com/report', status: 'used' },
    { no: 2, kind: 'owner', ref: 'Phỏng vấn chủ sản phẩm', status: 'unused' },
  ],
  dataPoints: [
    {
      id: 1,
      value: '42',
      unit: '%',
      sourceNo: 1,
      retrievedOn: '2026-11-28',
      excerpt: '42 % nhóm dùng từ ba công cụ trở lên',
      needsFix: false,
    },
  ],
  claims: [
    { id: 1, content: 'Thị trường đang tăng', kind: 'derived', sourceNos: [1], needsFix: false },
    { id: 2, content: 'Người dùng thích làm một mình', kind: 'unverified', needsFix: false },
  ],
  openItems: [
    { no: 1, content: 'Đa ngôn ngữ', options: ['Có', 'Không'], blocking: 'none' } as never,
  ],
};

describe('lược đồ dữ liệu giai đoạn 1 khớp openapi.yaml (TSK-076)', () => {
  it.each([
    ['IdeaBrief', IDEA_SCHEMA],
    ['ClarifyQuestion', QUESTION_SCHEMA],
    ['Source', SOURCE_SCHEMA],
    ['LinkCheck', LINK_CHECK_SCHEMA],
    ['DataPoint', DATA_POINT_SCHEMA],
    ['Claim', CLAIM_SCHEMA],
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
});

describe('đọc ghi dữ liệu giai đoạn 1 (TSK-076)', () => {
  it('chưa có tệp nào: danh sách rỗng, không có phiếu ý tưởng', () => {
    expect(s1DataFrom(new Map())).toEqual({ ok: true, value: EMPTY_S1_DATA });
  });

  it('ghi rồi đọc lại tại commit đúng như cũ, kèm mã băm blob', async () => {
    const t = await createTempRepo();
    try {
      const files = Object.fromEntries(
        (Object.keys(S1_FILES) as (keyof typeof S1_FILES)[]).map((k) => {
          const f = s1File(k, (DATA[k] ?? []) as never);
          return [f.path, f.content];
        }),
      );
      const review = { reviewer: 'huy', at: '2026-11-30T08:00:00Z', contentCommit: 'a'.repeat(40) };
      const head = await t.write({ ...files, [MARKET_REVIEW_PATH]: formatMarketReview(review) });
      const read = await readS1Data(t.repo, head);
      if (!read.ok) throw new Error(JSON.stringify(read.error));
      expect(read.value.data).toEqual(DATA);
      expect(read.ok && Object.keys(read.value.blobs).sort()).toEqual(Object.keys(S1_FILES).sort());
      const r = await readMarketReview(t.repo, head);
      expect(r.ok && r.value.review).toEqual(review);
      // Thứ tự khóa cố định.
      expect(
        formatS1File('idea', { constraints: 'c', problem: 'p', users: 'u', outcome: 'o' }),
      ).toBe('problem: p\nusers: u\noutcome: o\nconstraints: c\n');
    } finally {
      t.dispose();
    }
  });

  it('sai lược đồ hoặc số lặp lại là ERR-TRC-01 kèm tên tệp', () => {
    const bad = s1DataFrom(
      new Map([[S1_FILES.sources, { items: [{ no: 1, kind: 'web', ref: 'x', status: 'used' }] }]]),
    );
    expect(!bad.ok && [bad.error.code, bad.error.params['file']]).toEqual([
      'ERR-TRC-01',
      S1_FILES.sources,
    ]);
    const dup = s1DataFrom(
      new Map([[S1_FILES.claims, { items: [DATA.claims[0], DATA.claims[0]] }]]),
    );
    expect(!dup.ok && dup.error.params['reason']).toBe('số 1 lặp lại');
    const date = s1DataFrom(
      new Map([
        [S1_FILES.dataPoints, { items: [{ ...DATA.dataPoints[0], retrievedOn: '28/11/2026' }] }],
      ]),
    );
    expect(!date.ok && date.error.params['file']).toBe(S1_FILES.dataPoints);
    const attach = s1DataFrom(
      new Map([[S1_FILES.idea, { ...IDEA, attachments: ['../secret.txt'] }]]),
    );
    expect(attach.ok).toBe(false);
  });
});
