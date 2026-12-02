/**
 * Đọc kết quả công cụ ra `ToolFinding` và kết quả đạt, không đạt (TSK-118; mục 5.4 của DDD-05;
 * BR-S5-24; API-09):
 *
 * - `exit_code`: đạt khi mã thoát bằng 0.
 * - `sarif` (SARIF 2.1.0): mỗi `result` là một phát hiện (mức, tệp và dòng, quy tắc, thông điệp); không
 *   đạt khi có phát hiện ở mức `highLevel` trở lên (mặc định `error`). Thiếu `level` thì theo SARIF là
 *   `warning`; `none` tính là `note`.
 * - `junit` (JUnit XML): mỗi `testcase` có `failure` hoặc `error` là một phát hiện mức `error`; đạt khi
 *   không có.
 * - `json_map`: mảng ở gốc hoặc ở `jsonPath` là danh sách khác biệt; đạt khi rỗng.
 *
 * Báo cáo vắng hoặc không đọc được thì không đạt, kèm một phát hiện mô tả lý do. Hàm thuần.
 */
import { FINDING_LEVELS, type FindingLevel, type ToolConfig, type ToolFinding } from './model.js';

export interface ReadOutcome {
  readonly outcome: 'pass' | 'fail';
  readonly findings: readonly ToolFinding[];
}

/** Số phát hiện tối đa giữ trong kết quả; phần còn lại gộp thành một dòng. */
export const MAX_FINDINGS = 200;

const rank = (l: FindingLevel) => FINDING_LEVELS.indexOf(l);

function cap(findings: ToolFinding[]): ToolFinding[] {
  if (findings.length <= MAX_FINDINGS) return findings;
  const rest = findings.length - MAX_FINDINGS;
  const top = [...findings].sort((a, b) => rank(b.level) - rank(a.level)).slice(0, MAX_FINDINGS);
  return [...top, { level: 'note', description: `Còn ${rest} phát hiện không hiện` }];
}

const unreadable = (reason: string): ReadOutcome => ({
  outcome: 'fail',
  findings: [{ level: 'error', description: reason }],
});

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function sarifLevel(v: unknown): FindingLevel {
  if (v === 'error' || v === 'warning' || v === 'note') return v;
  if (v === 'none') return 'note';
  return 'warning';
}

function sarifLocation(result: Record<string, unknown>): string | undefined {
  const loc = Array.isArray(result['locations']) ? result['locations'][0] : undefined;
  const phys = isRecord(loc) ? loc['physicalLocation'] : undefined;
  if (!isRecord(phys)) return undefined;
  const art = phys['artifactLocation'];
  const uri = isRecord(art) && typeof art['uri'] === 'string' ? art['uri'] : undefined;
  if (uri === undefined) return undefined;
  const region = phys['region'];
  const line =
    isRecord(region) && typeof region['startLine'] === 'number' ? region['startLine'] : undefined;
  const file = uri.replace(/^file:\/\/\/?/, '');
  return line === undefined ? file : `${file}:${line}`;
}

/** SARIF 2.1.0. */
export function readSarif(text: string, highLevel: FindingLevel = 'error'): ReadOutcome {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return unreadable('Báo cáo SARIF không phải JSON hợp lệ');
  }
  if (!isRecord(doc) || !Array.isArray(doc['runs'])) return unreadable('Báo cáo SARIF thiếu runs');
  const findings: ToolFinding[] = [];
  for (const run of doc['runs']) {
    if (!isRecord(run) || !Array.isArray(run['results'])) continue;
    for (const r of run['results']) {
      if (!isRecord(r)) continue;
      const msg =
        isRecord(r['message']) && typeof r['message']['text'] === 'string'
          ? r['message']['text']
          : '';
      const rule = typeof r['ruleId'] === 'string' ? r['ruleId'] : undefined;
      const location = sarifLocation(r);
      findings.push({
        level: sarifLevel(r['level']),
        ...(location !== undefined ? { location } : {}),
        description: rule ? `${rule}: ${msg}` : msg || '(không có thông điệp)',
      });
    }
  }
  const high = findings.some((f) => rank(f.level) >= rank(highLevel));
  return { outcome: high ? 'fail' : 'pass', findings: cap(findings) };
}

const ENTITIES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (m, e: string) => {
    if (e.startsWith('#x') || e.startsWith('#X'))
      return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? m;
  });

function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`).exec(tag);
  return m ? decode(m[2] ?? m[3] ?? '') : undefined;
}

/** JUnit XML (tệp của `vitest --reporter=junit`, Surefire, pytest). */
export function readJunit(text: string): ReadOutcome {
  if (!/<testsuites?[\s>]/.test(text)) return unreadable('Báo cáo JUnit thiếu testsuite');
  const findings: ToolFinding[] = [];
  const cases = /<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g;
  for (const m of text.matchAll(cases)) {
    const head = m[1] ?? '';
    const body = m[3] ?? '';
    const fail = /<(failure|error)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/.exec(body);
    if (!fail) continue;
    const name = attr(head, 'name') ?? '(không tên)';
    const file = attr(head, 'file') ?? attr(head, 'classname');
    const message =
      attr(fail[2] ?? '', 'message') ?? decode((fail[4] ?? '').trim()).split('\n')[0] ?? '';
    findings.push({
      level: 'error',
      ...(file ? { location: file } : {}),
      description: message ? `${name}: ${message}` : name,
    });
  }
  return { outcome: findings.length === 0 ? 'pass' : 'fail', findings: cap(findings) };
}

/** JSON có ánh xạ: mảng khác biệt ở gốc hoặc ở `jsonPath`. */
export function readJsonMap(text: string, jsonPath?: string): ReadOutcome {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return unreadable('Báo cáo JSON không hợp lệ');
  }
  let node: unknown = doc;
  for (const key of jsonPath ? jsonPath.split('.') : [])
    node = isRecord(node) ? node[key] : undefined;
  if (!Array.isArray(node))
    return unreadable(`Báo cáo JSON không có mảng ở ${jsonPath ? jsonPath : 'gốc'}`);
  const findings = node.map((item): ToolFinding => {
    if (!isRecord(item)) return { level: 'error', description: String(item) };
    const text = item['description'] ?? item['message'];
    const loc = item['location'] ?? item['path'];
    const level = item['level'];
    return {
      level: level === 'note' || level === 'warning' ? level : 'error',
      ...(typeof loc === 'string' ? { location: loc } : {}),
      description: typeof text === 'string' ? text : JSON.stringify(item),
    };
  });
  return { outcome: findings.length === 0 ? 'pass' : 'fail', findings: cap(findings) };
}

/** Kết quả theo `resultMode` của cấu hình; `report` là nội dung tệp báo cáo (vắng: `undefined`). */
export function readResult(
  config: Pick<ToolConfig, 'resultMode' | 'highLevel' | 'jsonPath'>,
  exitCode: number,
  report: string | undefined,
): ReadOutcome {
  if (config.resultMode === 'exit_code')
    return exitCode === 0
      ? { outcome: 'pass', findings: [] }
      : { outcome: 'fail', findings: [{ level: 'error', description: `Mã thoát ${exitCode}` }] };
  if (report === undefined)
    return unreadable(`Công cụ kết thúc với mã thoát ${exitCode} nhưng không ghi tệp báo cáo`);
  if (config.resultMode === 'sarif') return readSarif(report, config.highLevel);
  if (config.resultMode === 'junit') return readJunit(report);
  return readJsonMap(report, config.jsonPath);
}

/**
 * Tỷ lệ phủ dòng (phần trăm, một chữ số thập phân) từ tệp `json-summary` của Istanbul
 * (`{"total": {"lines": {"pct": 83.5}}}`); tệp sai dạng thì `undefined` (TSK-151). Hàm thuần.
 */
export function readCoverageSummary(text: string | undefined): number | undefined {
  if (text === undefined) return undefined;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return undefined;
  }
  const pct = (v as { total?: { lines?: { pct?: unknown } } } | null)?.total?.lines?.pct;
  return typeof pct === 'number' && Number.isFinite(pct) && pct >= 0 && pct <= 100
    ? Math.round(pct * 10) / 10
    : undefined;
}
