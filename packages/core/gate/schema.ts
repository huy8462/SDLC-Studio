/**
 * Lược đồ JSON Schema của hồ sơ cổng (TSK-041), dùng để kiểm tệp YAML trong `.sdlc/gates` và
 * `.sdlc/signoffs` khi đọc. Tên thuộc tính và tính bắt buộc trùng `components.schemas` của
 * `openapi.yaml` (test ở `schema.test.ts`).
 */
import { compileSchema, type Validator } from '../kernel/index.js';
import {
  CHECK_KINDS,
  CHECK_OUTCOMES,
  FLAG_RESOLUTIONS,
  type ResolutionsFile,
  type ReturnRecord,
  type Review,
  type Signoff,
  type Submission,
} from './model.js';

const COMMIT = { type: 'string', pattern: '^[0-9a-f]{40}$' } as const;
const DATETIME = {
  type: 'string',
  pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z$',
} as const;
const GATE = { type: 'integer', minimum: 1, maximum: 8 } as const;
const SEQ = { type: 'integer', minimum: 1 } as const;
const USER = { type: 'string', minLength: 1 } as const;
const SIGN_ROLE = { type: 'string', minLength: 1, maxLength: 50 } as const;

export const VIOLATION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'message'],
  properties: {
    kind: { type: 'string', enum: ['bad_format', 'duplicate', 'dangling', 'orphan', 'rule'] },
    check: { type: 'string' },
    code: { type: 'string' },
    docId: { type: 'string' },
    sectionId: { type: 'string' },
    line: { type: 'integer' },
    message: { type: 'string' },
  },
} as const;

export const SUBMITTED_DOC_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['docId', 'version'],
  properties: {
    docId: { type: 'string', minLength: 1 },
    version: { type: 'string', pattern: '^\\d+\\.\\d+$' },
    previousVersion: { type: 'string', pattern: '^\\d+\\.\\d+$' },
  },
} as const;

export const CHECK_RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['check', 'kind', 'outcome', 'violations'],
  properties: {
    check: { type: 'string', minLength: 1 },
    kind: { type: 'string', enum: CHECK_KINDS },
    outcome: { type: 'string', enum: CHECK_OUTCOMES },
    value: { type: 'string' },
    violations: { type: 'array', items: VIOLATION_SCHEMA },
  },
} as const;

export const SUBMISSION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'gate',
    'seq',
    'commit',
    'submittedBy',
    'submittedAt',
    'documents',
    'result',
    'checks',
  ],
  properties: {
    gate: GATE,
    seq: SEQ,
    commit: COMMIT,
    submittedBy: USER,
    submittedAt: DATETIME,
    // Rỗng với cổng không có tài liệu (cổng 5); `submitToGate` kiểm các cổng khác.
    documents: { type: 'array', items: SUBMITTED_DOC_SCHEMA },
    result: { type: 'string', enum: ['pass', 'fail'] },
    checks: { type: 'array', items: CHECK_RESULT_SCHEMA },
    crCodes: { type: 'array', items: { type: 'string' } },
  },
} as const;

export const FLAG_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'check', 'docId', 'content'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    check: { type: 'string', minLength: 1 },
    docId: { type: 'string', minLength: 1 },
    sectionId: { type: 'string' },
    line: { type: 'integer', minimum: 1 },
    content: { type: 'string', minLength: 1, maxLength: 2000 },
    resolution: { type: 'string', enum: FLAG_RESOLUTIONS },
    resolvedBy: USER,
  },
} as const;

export const REVIEW_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['runId', 'flags'],
  properties: {
    runId: { type: 'string', minLength: 1 },
    flags: { type: 'array', items: FLAG_SCHEMA },
  },
} as const;

export const RESOLUTIONS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['resolutions'],
  properties: {
    resolutions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['flagId', 'resolution', 'resolvedBy', 'at'],
        properties: {
          flagId: { type: 'integer', minimum: 1 },
          resolution: { type: 'string', enum: FLAG_RESOLUTIONS },
          resolvedBy: USER,
          at: DATETIME,
        },
      },
    },
  },
} as const;

export const SIGNOFF_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'gate',
    'submissionSeq',
    'signer',
    'signRole',
    'signedAt',
    'commit',
    'documents',
    'checks',
    'flags',
    'authorIsSigner',
  ],
  properties: {
    gate: GATE,
    submissionSeq: SEQ,
    signer: USER,
    signRole: SIGN_ROLE,
    signedAt: DATETIME,
    commit: COMMIT,
    documents: { type: 'array', items: SUBMITTED_DOC_SCHEMA },
    checks: { type: 'array', items: CHECK_RESULT_SCHEMA },
    flags: { type: 'array', items: FLAG_SCHEMA },
    authorIsSigner: { type: 'boolean' },
    note: { type: 'string', maxLength: 2000 },
  },
} as const;

export const RETURN_RECORD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['gate', 'submissionSeq', 'by', 'signRole', 'at', 'reason'],
  properties: {
    gate: GATE,
    submissionSeq: SEQ,
    by: USER,
    signRole: SIGN_ROLE,
    at: DATETIME,
    reason: { type: 'string', minLength: 10, maxLength: 2000 },
  },
} as const;

export const validateSubmission: Validator<Submission> = compileSchema(SUBMISSION_SCHEMA);
export const validateReview: Validator<Review> = compileSchema(REVIEW_SCHEMA);
export const validateResolutions: Validator<ResolutionsFile> = compileSchema(RESOLUTIONS_SCHEMA);
export const validateSignoff: Validator<Signoff> = compileSchema(SIGNOFF_SCHEMA);
export const validateReturn: Validator<ReturnRecord> = compileSchema(RETURN_RECORD_SCHEMA);
