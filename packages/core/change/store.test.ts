import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseYamlValue } from '../kernel/index.js';
import { createTempRepo, fixtureFiles } from '../testing/index.js';
import { checkTrace } from '../trace/index.js';
import { crCodes, loadCrCodes } from './codes.js';
import { CR_FIELDS, type CrRecord } from './model.js';
import { CR_DECISION_SCHEMA, CR_SCHEMA, IMPACT_LINE_SCHEMA } from './schema.js';
import { formatCr, parseCrFile, readCrs } from './store.js';

const spec = parseYamlValue(
  readFileSync(
    fileURLToPath(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url)),
    'utf8',
  ),
);
const schemas = (spec.ok ? spec.value : {}) as {
  components: { schemas: Record<string, { properties: object; required?: string[] }> };
};

const SAMPLE_CR: CrRecord = {
  code: 'CR-01',
  title: 'Đổi quy tắc tạo dự án',
  description: 'Mã dự án cho phép dấu gạch dưới.',
  changedCodes: ['FR-PRJ-01'],
  createdBy: 'huy',
  createdAt: '2026-11-30T05:00:00Z',
  impact: [
    { stage: 2, docId: 'SRS-01', sectionId: '1', code: 'FR-PRJ-01', gate: 2, source: 'system' },
  ],
  systemImpact: [
    { stage: 2, docId: 'SRS-01', sectionId: '1', code: 'FR-PRJ-01', gate: 2, source: 'system' },
  ],
};

describe('tệp CR (TSK-068)', () => {
  it.each([
    ['Cr', CR_SCHEMA, CR_FIELDS.Cr],
    ['ImpactLine', IMPACT_LINE_SCHEMA, CR_FIELDS.ImpactLine],
    ['CrDecision', CR_DECISION_SCHEMA, CR_FIELDS.CrDecision],
  ] as const)(
    '%s khớp openapi.yaml (tệp CR không ghi `status` vì là giá trị tính)',
    (name, ours, fields) => {
      const theirs = schemas.components.schemas[name];
      expect(theirs, name).toBeDefined();
      const props = Object.keys(theirs?.properties ?? {});
      expect([...fields]).toEqual(props);
      const stored = props.filter((p) => !(name === 'Cr' && p === 'status'));
      expect(Object.keys(ours.properties)).toEqual(stored);
      const required = (theirs?.required ?? []).filter((p) => !(name === 'Cr' && p === 'status'));
      expect([...ours.required].sort()).toEqual(required.sort());
    },
  );

  it('đọc lại đúng tệp đã ghi; sai lược đồ hoặc tên tệp khác mã là ERR-TRC-01', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write({ '.sdlc/cr/CR-01.yaml': formatCr(SAMPLE_CR) });
      const crs = await readCrs(t.repo, head);
      expect(crs.ok && crs.value.map((c) => c.record)).toEqual([SAMPLE_CR]);
      const manual = parseCrFile(
        '.sdlc/cr/CR-01.yaml',
        formatCr({
          ...SAMPLE_CR,
          impact: [{ ...SAMPLE_CR.impact[0], source: 'manual_add' } as never],
        }),
      );
      expect(manual.ok).toBe(true);
      const wrongName = parseCrFile('.sdlc/cr/CR-02.yaml', formatCr(SAMPLE_CR));
      expect(!wrongName.ok && wrongName.error.code).toBe('ERR-TRC-01');
      const noCodes = parseCrFile(
        '.sdlc/cr/CR-01.yaml',
        formatCr({ ...SAMPLE_CR, changedCodes: [] }),
      );
      expect(!noCodes.ok && noCodes.error.params['file']).toBe('.sdlc/cr/CR-01.yaml');
      const empty = await readCrs(t.repo, await t.write({ 'x.txt': 'x\n' }));
      expect(empty.ok && empty.value.length).toBe(1);
    } finally {
      t.dispose();
    }
  });

  it('bộ nạp mã CR: tài liệu nhắc CR-01 không còn là tham chiếu treo', async () => {
    const path = '.sdlc/cr/CR-01.yaml';
    const text = formatCr(SAMPLE_CR);
    const loaded = crCodes(path, text, SAMPLE_CR);
    expect(loaded.codes).toEqual([
      { code: 'CR-01', type: 'CR', docId: path, sectionId: '', line: 1, status: 'active' },
    ]);
    expect(loaded.refs.map((r) => [r.to, r.line])).toEqual([['FR-PRJ-01', 5]]);
    const t = await createTempRepo();
    try {
      const files = fixtureFiles('clean');
      const srs = 'docs/SRS/srs-01.vi.md';
      const head = await t.write({
        ...files,
        [srs]: `${files[srs] ?? ''}\nFR-PRJ-01 đổi theo CR-01.\n`,
        [path]: text,
      });
      const without = await checkTrace({ repo: t.repo, commit: head });
      expect(without.ok && without.value.violations.map((v) => [v.kind, v.code])).toEqual([
        ['dangling', 'CR-01'],
      ]);
      const report = await checkTrace({ repo: t.repo, commit: head }, { loaders: [loadCrCodes] });
      expect(report.ok && report.value.violations).toEqual([]);
    } finally {
      t.dispose();
    }
  });
});
