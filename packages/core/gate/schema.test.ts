import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseYamlValue } from '../kernel/index.js';
import { COMPUTED_FIELDS, GATE_FIELDS } from './model.js';
import {
  CHECK_RESULT_SCHEMA,
  FLAG_SCHEMA,
  RETURN_RECORD_SCHEMA,
  REVIEW_SCHEMA,
  SIGNOFF_SCHEMA,
  SUBMISSION_SCHEMA,
  SUBMITTED_DOC_SCHEMA,
  validateReturn,
  validateSubmission,
  VIOLATION_SCHEMA,
} from './schema.js';

const spec = parseYamlValue(
  readFileSync(
    fileURLToPath(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url)),
    'utf8',
  ),
);
const schemas = (spec.ok ? spec.value : {}) as {
  components: { schemas: Record<string, { properties: object; required?: string[] }> };
};

describe('hồ sơ cổng khớp openapi.yaml (TSK-041)', () => {
  const cases: [string, { properties: object; required?: readonly string[] }][] = [
    ['Submission', SUBMISSION_SCHEMA],
    ['SubmittedDoc', SUBMITTED_DOC_SCHEMA],
    ['CheckResult', CHECK_RESULT_SCHEMA],
    ['Review', REVIEW_SCHEMA],
    ['Flag', FLAG_SCHEMA],
    ['Signoff', SIGNOFF_SCHEMA],
    ['ReturnRecord', RETURN_RECORD_SCHEMA],
    ['Violation', VIOLATION_SCHEMA],
  ];

  it.each(cases)('%s: cùng tên thuộc tính và cùng tính bắt buộc', (name, ours) => {
    const theirs = schemas.components.schemas[name];
    expect(theirs, name).toBeDefined();
    if (!theirs) return;
    const computed = COMPUTED_FIELDS[name] ?? [];
    expect(Object.keys(ours.properties)).toEqual(
      Object.keys(theirs.properties).filter((k) => !computed.includes(k)),
    );
    expect([...(ours.required ?? [])].sort()).toEqual([...(theirs.required ?? [])].sort());
  });

  it.each(Object.entries(GATE_FIELDS))('kiểu %s có đủ thuộc tính của openapi.yaml', (name, f) => {
    expect([...f]).toEqual(Object.keys(schemas.components.schemas[name]?.properties ?? {}));
  });

  it('lần nộp hợp lệ qua lược đồ; lý do trả lại dưới 10 ký tự bị từ chối', () => {
    const sub = {
      gate: 2,
      seq: 1,
      commit: 'a'.repeat(40),
      submittedBy: 'huy',
      submittedAt: '2026-11-30T05:00:00Z',
      documents: [{ docId: 'SRS-00', version: '0.2', previousVersion: '0.1' }],
      result: 'fail',
      checks: [
        {
          check: 'CHK-COR-01',
          kind: 'block',
          outcome: 'fail',
          violations: [{ kind: 'bad_format', code: 'FR-1', message: 'x' }],
        },
      ],
    };
    expect(validateSubmission(sub).ok).toBe(true);
    const bad = validateReturn({
      gate: 2,
      submissionSeq: 1,
      by: 'huy',
      signRole: 'Chủ sản phẩm',
      at: '2026-11-30T05:00:00Z',
      reason: 'ngắn',
    });
    expect(bad.ok).toBe(false);
  });
});
