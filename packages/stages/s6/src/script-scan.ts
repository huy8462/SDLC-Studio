/**
 * Kiểm kịch bản tự động khi tác tử `test-script` commit đơn vị (mục 9 của DDD-06; API-07, API-10;
 * FR-S6-07; TSK-136). Hàm thuần.
 *
 * - Tệp chỉ ở `docs/TEST/scripts/ui/<TC>.spec.ts` hoặc `docs/TEST/scripts/api/<TC>.yaml`, với `<TC>` là
 *   TC tự động của bộ test case; tệp ghi mã TC của nó (FR-S6-07).
 * - Tệp giao diện chỉ được nhập `@playwright/test`: mọi câu `import`, `export ... from`, `import(...)`,
 *   `require(...)` tới module khác, hoặc với đối số không phải chuỗi cố định, đều bị loại.
 * - Tệp API đúng lược đồ kịch bản API, `tc` trùng tên tệp.
 */
import { parseApiScript, SCRIPTS_DIR } from './api-script.js';
import type { TestCase } from './rules.js';

export const ALLOWED_UI_MODULE = '@playwright/test';

const UI_FILE = /^docs\/TEST\/scripts\/ui\/(TC(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?)\.spec\.ts$/;
const API_FILE = /^docs\/TEST\/scripts\/api\/(TC(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?)\.yaml$/;

/** Bỏ chú thích để câu lệnh trong chú thích không bị đếm (giữ chuỗi nguyên vẹn). */
function stripComments(text: string): string {
  let out = '';
  let i = 0;
  let quote: string | undefined;
  while (i < text.length) {
    const c = text[i] ?? '';
    const n = text[i + 1] ?? '';
    if (quote !== undefined) {
      out += c;
      if (c === '\\') {
        out += n;
        i += 2;
        continue;
      }
      if (c === quote) quote = undefined;
      i += 1;
    } else if (c === '/' && n === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
    } else if (c === '/' && n === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end < 0 ? text.length : end + 2;
      out += ' ';
    } else {
      if (c === '"' || c === "'" || c === '`') quote = c;
      out += c;
      i += 1;
    }
  }
  return out;
}

export interface ImportUse {
  /** Tên module, hoặc `undefined` khi đối số không phải chuỗi cố định. */
  readonly module?: string;
  readonly statement: string;
}

const STATIC =
  /(?:^|[;\s}])(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?(['"])([^'"\n]+)\1/g;
const CALLS = /\b(import|require)\s*\(\s*([^)]*?)\s*\)/g;

/** Mọi lần nhập module của một tệp TypeScript. */
export function scriptImports(text: string): ImportUse[] {
  const code = stripComments(text);
  const out: ImportUse[] = [];
  for (const m of code.matchAll(STATIC))
    out.push({ ...(m[2] === undefined ? {} : { module: m[2] }), statement: m[0].trim() });
  for (const m of code.matchAll(CALLS)) {
    const arg = m[2] ?? '';
    const lit = /^(['"`])([^'"`$]*)\1$/.exec(arg);
    out.push({ ...(lit?.[2] === undefined ? {} : { module: lit[2] }), statement: m[0] });
  }
  return out;
}

/** Mã TC của tệp kịch bản theo đường dẫn; không phải tệp kịch bản thì `undefined`. */
export function scriptTc(path: string): { tc: string; kind: 'ui' | 'api' } | undefined {
  const ui = UI_FILE.exec(path);
  if (ui?.[1]) return { tc: ui[1], kind: 'ui' };
  const api = API_FILE.exec(path);
  if (api?.[1]) return { tc: api[1], kind: 'api' };
  return undefined;
}

/**
 * Chỗ sai của một tệp kịch bản vừa ghi. `cases` là bộ test case; TC phải có và là TC tự động, loại
 * giao diện thì tệp `ui`, loại API thì tệp `api`.
 */
export function scriptProblems(
  path: string,
  text: string,
  cases: ReadonlyMap<string, Pick<TestCase, 'code' | 'kind' | 'run'>>,
): string[] {
  const at = scriptTc(path);
  if (at === undefined)
    return [`${path}: chỉ ghi ${SCRIPTS_DIR}/ui/<TC>.spec.ts hoặc ${SCRIPTS_DIR}/api/<TC>.yaml`];
  const tc = cases.get(at.tc);
  const problems: string[] = [];
  if (tc === undefined) problems.push(`${path}: ${at.tc} không có trong bộ test case`);
  else if (tc.run !== 'auto') problems.push(`${path}: ${at.tc} là TC thủ công`);
  else if (tc.kind === 'ui' && at.kind !== 'ui')
    problems.push(`${path}: ${at.tc} là TC giao diện, kịch bản phải ở scripts/ui`);
  else if (tc.kind === 'api' && at.kind !== 'api')
    problems.push(`${path}: ${at.tc} là TC API, kịch bản phải ở scripts/api`);
  if (at.kind === 'api') {
    const s = parseApiScript(text, at.tc);
    if (!s.ok)
      problems.push(
        `${path}: kịch bản API sai: ${String(s.error.params['reason'] ?? s.error.code)} ${String(s.error.params['path'] ?? '')}`.trim(),
      );
    return problems;
  }
  if (!text.includes(at.tc)) problems.push(`${path}: tệp phải ghi mã ${at.tc}`);
  for (const use of scriptImports(text)) {
    if (use.module === undefined)
      problems.push(`${path}: nhập module bằng biểu thức không cố định (${use.statement})`);
    else if (use.module !== ALLOWED_UI_MODULE)
      problems.push(`${path}: chỉ được nhập ${ALLOWED_UI_MODULE}, không nhập ${use.module}`);
  }
  return problems;
}
