/**
 * Trình diễn giải kịch bản API của TC (mục 3.3, 5.3 của DDD-06; API-10; TSK-135).
 *
 * Một kịch bản `docs/TEST/scripts/api/<TC>.yaml` là dữ liệu, không phải mã:
 *
 * ```yaml
 * tc: TC-PRJ-001
 * steps:
 *   - method: POST
 *     path: /api/v1/projects
 *     headers: {Accept: application/json}
 *     body: {code: DEMO}
 *     expect:
 *       status: 201
 *       body:
 *         - {path: $.code, equals: DEMO}
 *         - {path: $.items[0].name, contains: Demo}
 *         - {path: $.error, exists: false}
 * ```
 *
 * Mỗi bước một lời gọi `http.callSut`, không gọi lại. Bước không đạt (mã phản hồi khác, phép so sai,
 * quá thời gian chờ) thì TC Không đạt và các bước sau không chạy. Môi trường không kết nối được (lỗi
 * mạng) thì dừng cả đợt chạy (ERR-S6-07; SRS-06 UC luồng 2b). Bằng chứng mỗi bước là yêu cầu và phản
 * hồi đã che thông tin xác thực.
 */
import {
  callSut,
  failureEvidence,
  SUT_METHODS,
  type CallSutOptions,
  type SutEvidence,
} from '@sdlc-studio/core/http';
import { compileSchema, err, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import type { Environment } from '@sdlc-studio/core/project';

import type { StepResult } from './exec-model.js';
import { TC_CODE } from './model.js';

export const SCRIPTS_DIR = 'docs/TEST/scripts';
export const apiScriptPath = (tc: string): string => `${SCRIPTS_DIR}/api/${tc}.yaml`;
export const uiScriptPath = (tc: string): string => `${SCRIPTS_DIR}/ui/${tc}.spec.ts`;

export interface BodyExpectation {
  /** Đường dẫn JSON dạng `$.a.b[0].c`. */
  readonly path: string;
  readonly equals?: unknown;
  readonly contains?: string;
  readonly exists?: boolean;
}

export interface ApiStep {
  readonly method: (typeof SUT_METHODS)[number];
  readonly path: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: unknown;
  readonly expect?: {
    readonly status?: number;
    readonly body?: readonly BodyExpectation[];
  };
}

export interface ApiScript {
  readonly tc: string;
  readonly steps: readonly ApiStep[];
}

const validateApiScript = compileSchema<ApiScript>({
  type: 'object',
  additionalProperties: false,
  required: ['tc', 'steps'],
  properties: {
    tc: { type: 'string', pattern: TC_CODE },
    steps: {
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['method', 'path'],
        properties: {
          method: { enum: [...SUT_METHODS] },
          path: { type: 'string', minLength: 1, maxLength: 2000 },
          headers: { type: 'object', additionalProperties: { type: 'string' } },
          body: {},
          expect: {
            type: 'object',
            additionalProperties: false,
            properties: {
              status: { type: 'integer', minimum: 100, maximum: 599 },
              body: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['path'],
                  properties: {
                    path: { type: 'string', pattern: '^\\$' },
                    equals: {},
                    contains: { type: 'string' },
                    exists: { type: 'boolean' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
});

/** Đọc một kịch bản API; sai lược đồ hoặc mã TC khác tên tệp là ERR-TRC-01. */
export function parseApiScript(text: string, tc: string): Result<ApiScript> {
  const file = apiScriptPath(tc);
  const v = parseYamlValue(text, file);
  if (!v.ok) return v;
  const s = validateApiScript(v.value, { file });
  if (!s.ok) return s;
  if (s.value.tc !== tc)
    return err('ERR-TRC-01', { file, path: '/tc', reason: `mã TC phải là ${tc}` });
  return s;
}

const MISSING = Symbol('missing');

/** Giá trị tại đường dẫn JSON `$.a.b[0]` (chỉ khóa và chỉ số). Không có: `MISSING`. */
export function valueAt(data: unknown, path: string): unknown {
  const parts = [...path.slice(1).matchAll(/\.([^.[\]]+)|\[(\d+)\]|\["([^"]*)"\]/g)];
  const consumed = parts.map((p) => p[0]).join('');
  if (consumed !== path.slice(1)) return MISSING;
  let cur: unknown = data;
  for (const p of parts) {
    const key = p[1] ?? p[3];
    if (key !== undefined) {
      if (typeof cur !== 'object' || cur === null || Array.isArray(cur) || !(key in cur))
        return MISSING;
      cur = (cur as Record<string, unknown>)[key];
    } else {
      const i = Number(p[2]);
      if (!Array.isArray(cur) || i >= cur.length) return MISSING;
      cur = cur[i];
    }
  }
  return cur;
}

const show = (v: unknown): string => (v === MISSING ? '(không có)' : JSON.stringify(v));

const deepEqual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Lý do phép so trên thân phản hồi sai; đúng thì `undefined`. */
export function bodyProblem(body: unknown, e: BodyExpectation): string | undefined {
  const v = valueAt(body, e.path);
  if (e.exists !== undefined && (v !== MISSING) !== e.exists)
    return `${e.path}: ${e.exists ? 'phải có' : 'không được có'}, nhận ${show(v)}`;
  if (e.equals !== undefined && !deepEqual(v, e.equals))
    return `${e.path}: mong đợi ${JSON.stringify(e.equals)}, nhận ${show(v)}`;
  if (e.contains !== undefined) {
    const text = typeof v === 'string' ? v : v === MISSING ? '' : JSON.stringify(v);
    if (!text.includes(e.contains))
      return `${e.path}: mong đợi chứa "${e.contains}", nhận ${show(v)}`;
  }
  return undefined;
}

export interface ApiRun {
  readonly outcome: 'pass' | 'fail';
  readonly steps: readonly StepResult[];
  /** Bằng chứng theo bước (cùng thứ tự với `steps`). */
  readonly evidence: readonly SutEvidence[];
  /** Môi trường không kết nối được: đợt chạy phải dừng. */
  readonly unreachable?: boolean;
}

/** Chạy một kịch bản API trên môi trường. */
export async function runApiScript(
  environment: Environment,
  script: ApiScript,
  options: CallSutOptions & { readonly signal?: AbortSignal } = {},
): Promise<ApiRun> {
  const steps: StepResult[] = [];
  const evidence: SutEvidence[] = [];
  const fail = (step: number, message: string, unreachable = false): ApiRun => ({
    outcome: 'fail',
    steps: [...steps, { step, outcome: 'fail', message }],
    evidence,
    ...(unreachable ? { unreachable } : {}),
  });
  for (const [i, s] of script.steps.entries()) {
    const step = i + 1;
    if (options.signal?.aborted) return fail(step, 'Đợt chạy bị dừng');
    const r = await callSut(
      environment,
      {
        method: s.method,
        path: s.path,
        ...(s.headers ? { headers: s.headers } : {}),
        ...(s.body === undefined ? {} : { body: s.body }),
      },
      options,
    );
    if (!r.ok) {
      const ev = failureEvidence(r.error);
      if (ev) evidence.push(ev);
      const reason = r.error.params['reason'];
      if (reason === 'timeout') return fail(step, 'Quá thời gian chờ 30 giây');
      if (reason === 'network') return fail(step, 'Không kết nối được môi trường', true);
      return fail(step, `${r.error.code}: ${JSON.stringify(r.error.params)}`);
    }
    evidence.push(r.value.evidence);
    const want = s.expect?.status;
    if (want !== undefined && r.value.status !== want)
      return fail(step, `Mã phản hồi ${r.value.status}, mong đợi ${want}`);
    for (const e of s.expect?.body ?? []) {
      const p = bodyProblem(r.value.body, e);
      if (p !== undefined) return fail(step, p);
    }
    steps.push({ step, outcome: 'pass' });
  }
  return { outcome: 'pass', steps, evidence };
}
