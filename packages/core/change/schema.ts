/**
 * Lược đồ JSON Schema của tệp CR (TSK-068), dùng khi đọc `.sdlc/cr/CR-<nn>.yaml`. Tên thuộc tính và
 * tính bắt buộc trùng `components.schemas` của `openapi.yaml` (test ở `store.test.ts`); tệp không
 * có `status` vì đó là giá trị tính.
 */
import { compileSchema } from '../kernel/index.js';
import { IMPACT_SOURCES, type CrRecord } from './model.js';

const DATETIME = {
  type: 'string',
  pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z$',
} as const;
const GATE = { type: 'integer', minimum: 1, maximum: 8 } as const;
const USER = { type: 'string', minLength: 1 } as const;
export const CODE_PATTERN = '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$';

export const IMPACT_LINE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['stage', 'docId', 'gate', 'source'],
  properties: {
    stage: GATE,
    docId: { type: 'string', minLength: 1 },
    sectionId: { type: 'string' },
    code: { type: 'string', minLength: 1 },
    gate: GATE,
    source: { type: 'string', enum: IMPACT_SOURCES },
    reason: { type: 'string', minLength: 5, maxLength: 500 },
  },
} as const;

export const CR_DECISION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['by', 'at', 'approved'],
  properties: {
    by: USER,
    at: DATETIME,
    approved: { type: 'boolean' },
    reason: { type: 'string', minLength: 10, maxLength: 2000 },
    reopenedGates: { type: 'array', items: GATE },
  },
} as const;

export const CR_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'code',
    'title',
    'description',
    'changedCodes',
    'createdBy',
    'createdAt',
    'impact',
    'systemImpact',
  ],
  properties: {
    code: { type: 'string', pattern: '^CR-[0-9]{2,}$' },
    title: { type: 'string', minLength: 1, maxLength: 150 },
    description: { type: 'string', minLength: 10, maxLength: 5000 },
    changedCodes: {
      type: 'array',
      minItems: 1,
      items: { type: 'string', pattern: CODE_PATTERN },
    },
    createdBy: USER,
    createdAt: DATETIME,
    impact: { type: 'array', items: IMPACT_LINE_SCHEMA },
    systemImpact: { type: 'array', items: IMPACT_LINE_SCHEMA },
    decision: CR_DECISION_SCHEMA,
  },
} as const;

export const validateCr = compileSchema<CrRecord>(CR_SCHEMA);
