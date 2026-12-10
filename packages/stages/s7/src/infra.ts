/**
 * Mô tả hạ tầng (FR-S7-03, FR-S7-14; mục 5.1 của DDD-07; TSK-160): quét bí mật trên `docs/RELEASE/`
 * và đối chiếu mô tả hạ tầng với TSD.
 *
 * Bước 1, quét bí mật: bộ mẫu có sẵn (cặp khóa, giá trị như `password: abc123`, khóa riêng, mã truy cập
 * có tiền tố quen thuộc, địa chỉ có mật khẩu) luôn chạy; dự án cấu hình công cụ `secrets` là Gitleaks
 * trong `tools.yaml` thì chạy thêm `gitleaks detect --no-git` trên `docs/RELEASE` qua `tools.run`
 * (CMP-18), không chạy được thì chỉ dùng bộ mẫu. Phát hiện chỉ ghi tệp, dòng và tên mẫu, không ghi giá
 * trị (ERR-S7-09).
 *
 * Bước 2, đối chiếu với TSD (CHK-S7-09, Gắn cờ). Mô tả hạ tầng là `docs/RELEASE/ha-tang.<ngôn ngữ
 * gốc>.md` cùng các tệp dưới `docs/RELEASE/infra/`:
 * - bảng triển khai: bảng có cột mã và cột "Triển khai tại"; mỗi CMP của bảng `declares=CMP` của TSD
 *   phải có dòng với ô "Triển khai tại" không trống, CMP lạ cũng là khác biệt;
 * - bảng công nghệ: bảng có cột tên (hoặc "Công nghệ") và cột "Phiên bản". Công nghệ có vai trò lúc chạy
 *   là dòng của bảng công nghệ trong TSD không nằm dưới tiêu đề về công cụ phát triển; mỗi công nghệ
 *   đó phải xuất hiện trong bảng công nghệ hoặc trong `package.json`, tệp Compose dưới `infra/`, với
 *   cùng phiên bản chính khi cả hai bên ghi số. Dòng của bảng công nghệ không có trong TSD là khác biệt.
 */
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { DefinitionContext, UnitWarning } from '@sdlc-studio/core/agent';
import { allTables, columnOf, declaredTables, isBlankCell } from '@sdlc-studio/core/docstore';
import {
  headCommit,
  listFiles,
  readBlobs,
  worktreeChanges,
  type Repo,
} from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import { parseToolsFile, runTool, TOOLS_FILE, type ToolConfig } from '@sdlc-studio/core/tools';
import type { Violation } from '@sdlc-studio/core/trace';

import { RELEASE_DIR } from './store.js';

export const INFRA_DIR = `${RELEASE_DIR}/infra`;
export const TSD_DIR = 'docs/TSD';
export const INFRA_CHECK = 'CHK-S7-09';
/** Tệp mô tả hạ tầng theo ngôn ngữ gốc. */
export const infraDocPath = (language: string): string => `${RELEASE_DIR}/ha-tang.${language}.md`;

// ---------------------------------------------------------------- bước 1: quét bí mật

/** Một phát hiện: tệp, dòng, tên mẫu. Không có giá trị. */
export interface SecretHit {
  readonly file: string;
  readonly line: number;
  readonly rule: string;
}

/** Giá trị coi là chỗ giữ chỗ, không phải bí mật: biến, tham chiếu kho bí mật, dấu che. */
const PLACEHOLDER =
  /^(\$|<|\{\{|\*{3}|%|secretRef|secrets\.|process\.env|env\.|xxx|\.\.\.|null|none|true|false|changeme$)/i;

const KEY_VALUE =
  /\b(password|passwd|pwd|secret|client[_-]?secret|token|access[_-]?token|auth[_-]?token|api[_-]?key|access[_-]?key|private[_-]?key)\b["']?\s*[:=]\s*["']?([^\s"'`,;|}#]+)/i;

const PATTERNS: readonly { readonly rule: string; readonly re: RegExp }[] = [
  { rule: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { rule: 'aws-access-key', re: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { rule: 'github-token', re: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
  { rule: 'model-api-key', re: /\bsk-(ant-)?[A-Za-z0-9_-]{20,}\b/ },
  { rule: 'slack-token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  { rule: 'jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  { rule: 'url-credentials', re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:[^\s@/]+@/i },
];

/** Quét bằng bộ mẫu có sẵn; mỗi dòng tối đa một phát hiện. */
export function scanSecrets(files: readonly { path: string; text: string }[]): SecretHit[] {
  const hits: SecretHit[] = [];
  for (const f of files) {
    f.text.split('\n').forEach((line, i) => {
      const kv = KEY_VALUE.exec(line);
      const value = kv?.[2] ?? '';
      if (kv && value.length >= 6 && !PLACEHOLDER.test(value)) {
        hits.push({ file: f.path, line: i + 1, rule: `${kv[1]?.toLowerCase() ?? 'secret'}-value` });
        return;
      }
      const p = PATTERNS.find((x) => x.re.test(line));
      if (p) hits.push({ file: f.path, line: i + 1, rule: p.rule });
    });
  }
  return hits;
}

/** Lệnh Gitleaks quét một thư mục không qua lịch sử git, xuất SARIF ra `{report}`. */
export function gitleaksDirConfig(config: ToolConfig, dir: string): ToolConfig {
  return {
    ...config,
    command: [
      config.command[0] ?? 'gitleaks',
      'detect',
      '--no-git',
      '--no-banner',
      '--source',
      dir,
      '--report-format',
      'sarif',
      '--report-path',
      '{report}',
    ],
    cwd: '.',
    resultMode: 'sarif',
  };
}

const isGitleaks = (c: ToolConfig) =>
  c.checkType === 'secrets' && /gitleaks/i.test(c.tool ?? c.command[0] ?? '');

/** `file:line` của SARIF thành phát hiện, đường dẫn tương đối với gốc repo. */
function hitOf(location: string | undefined): SecretHit | undefined {
  const m = /^(.*?):(\d+)$/.exec(location ?? '');
  if (!m?.[1]) return undefined;
  let file = m[1].replaceAll('\\', '/').replace(/^\.\//, '');
  if (!file.startsWith(`${RELEASE_DIR}/`)) file = `${RELEASE_DIR}/${file}`;
  return { file, line: Number(m[2]), rule: 'gitleaks' };
}

export interface SecretScanDeps {
  /** Thay `tools.run` trong test. */
  readonly runTool?: typeof runTool;
  readonly env?: NodeJS.ProcessEnv;
}

/**
 * Phát hiện của Gitleaks trên `docs/RELEASE` của cây `root`; công cụ chưa cấu hình hoặc không chạy
 * được thì rỗng (bộ mẫu có sẵn vẫn chạy).
 */
export async function gitleaksHits(
  root: string,
  tools: readonly ToolConfig[],
  deps: SecretScanDeps = {},
): Promise<SecretHit[]> {
  const config = tools.find(isGitleaks);
  if (config === undefined) return [];
  const run = await (deps.runTool ?? runTool)(gitleaksDirConfig(config, RELEASE_DIR), {
    root,
    ...(deps.env === undefined ? {} : { env: deps.env }),
  });
  if (run.outcome === 'not_run') return [];
  return run.findings.flatMap((f) => {
    const h = hitOf(f.location);
    return h ? [h] : [];
  });
}

/** Gộp, bỏ trùng theo tệp và dòng, sắp theo tệp rồi dòng. */
export function uniqueHits(hits: readonly SecretHit[]): SecretHit[] {
  const seen = new Map<string, SecretHit>();
  for (const h of hits) if (!seen.has(`${h.file}:${h.line}`)) seen.set(`${h.file}:${h.line}`, h);
  return [...seen.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

/** ERR-S7-09 kèm tệp, dòng của phát hiện đầu và danh sách mọi vị trí; không kèm giá trị. */
export function secretError(hits: readonly SecretHit[]) {
  const first = hits[0];
  return err('ERR-S7-09', {
    file: first?.file ?? '',
    line: first?.line ?? 0,
    locations: hits.map((h) => `${h.file}:${h.line} (${h.rule})`).join(', '),
  });
}

/** Cấu hình công cụ của dự án tại `commit` (rỗng khi chưa có `tools.yaml`). */
export async function readToolConfigs(repo: Repo, commit: string): Promise<Result<ToolConfig[]>> {
  const listed = await listFiles(repo, commit, [TOOLS_FILE]);
  if (!listed.ok) return listed;
  const entry = listed.value.find((f) => f.path === TOOLS_FILE);
  if (entry === undefined) return ok([]);
  const blobs = await readBlobs(repo, [entry.blobHash]);
  if (!blobs.ok) return blobs;
  const parsed = parseToolsFile(Buffer.from(blobs.value[0] ?? []).toString('utf8'));
  return parsed.ok ? ok([...parsed.value.tools]) : parsed;
}

const isText = (b: Uint8Array) => !b.includes(0);

/**
 * Bước 1 trên các tệp của một đơn vị commit trong cây phụ `dir` (tác tử `compose`): có phát hiện thì
 * ERR-S7-09, bộ điều phối loại đơn vị.
 */
export async function checkUnitSecrets(
  dir: string,
  ctx: DefinitionContext,
  deps: SecretScanDeps = {},
  // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- kiểu của `beforeUnit`
): Promise<Result<void | UnitWarning>> {
  const changes = await worktreeChanges(dir);
  if (!changes.ok) return changes;
  const files = changes.value
    .filter((c) => c.kind !== 'deleted')
    .map((c) => c.path)
    .flatMap((path) => {
      const bytes = readFileSync(join(dir, path));
      return isText(bytes) ? [{ path, text: Buffer.from(bytes).toString('utf8') }] : [];
    });
  if (files.length === 0) return ok(undefined);
  const tools = await readToolConfigs(ctx.repo, ctx.commit);
  const extra = tools.ok ? await gitleaksHits(dir, tools.value, deps) : [];
  const unitFiles = new Set(files.map((f) => f.path));
  const hits = uniqueHits([...scanSecrets(files), ...extra.filter((h) => unitFiles.has(h.file))]);
  return hits.length > 0 ? secretError(hits) : ok(undefined);
}

// ---------------------------------------------------------------- bước 2: đối chiếu với TSD

const cellOf = (cells: readonly string[], i: number) => (i < 0 ? '' : (cells[i] ?? '').trim());

const CMP_CODE_COL = /^(mã|code|id|cmp|thành phần|component)$/i;
const CMP_NAME_COL = /^(tên|name)$/i;
const DEPLOY_COL = /^(triển khai tại|nơi triển khai|deployed (at|to|on)|deployment)$/i;
const TECH_NAME_COL = /^(tên|name|công nghệ|technology)$/i;
const VERSION_COL = /^(phiên bản|phiên bản chính|version|major version)$/i;
/** Tiêu đề mục công cụ phát triển trong TSD: công nghệ dưới đó không có vai trò lúc chạy. */
const DEV_HEADING = /(công cụ phát triển|phát triển của|development tool|dev tool|build tool)/i;

export interface TsdCmp {
  readonly code: string;
  readonly name: string;
}

export interface TsdTech {
  readonly name: string;
  readonly major?: number;
  readonly runtime: boolean;
  readonly line: number;
}

/** CMP của bảng `declares=CMP`. */
export function tsdCmps(text: string): TsdCmp[] {
  return declaredTables(text)
    .filter((t) => t.kind === 'CMP')
    .flatMap((t) => {
      const ci = Math.max(0, columnOf(t.header, CMP_CODE_COL));
      const ni = columnOf(t.header, CMP_NAME_COL);
      return t.rows
        .map((r) => ({ code: cellOf(r.cells, ci), name: cellOf(r.cells, ni) }))
        .filter((c) => /^CMP-\d{2}$/.test(c.code));
    });
}

/** Số phiên bản chính: số nguyên đầu tiên của ô ("24 (bản hỗ trợ dài hạn) trở lên" là 24). */
export function majorOf(version: string): number | undefined {
  const m = /(\d+)/.exec(version);
  return m ? Number(m[1]) : undefined;
}

/** Tách ô ghi nhiều tên ("i18next và react-i18next", "unified, remark-parse") kèm phiên bản tương ứng. */
function splitTech(name: string, version: string): { name: string; major?: number }[] {
  const sep = /\s*,\s*|\s+(?:và|and)\s+/i;
  const names = name
    .replace(/\([^)]*\)/g, '')
    .split(sep)
    .map((n) => n.trim())
    .filter(Boolean);
  const versions = version.split(sep).map((v) => v.trim());
  return names.map((n, i) => {
    const major = majorOf(versions.length === names.length ? (versions[i] ?? '') : version);
    return major === undefined ? { name: n } : { name: n, major };
  });
}

/** Tiêu đề gần nhất phía trên dòng `line` (đếm từ 1). */
function headingAbove(lines: readonly string[], line: number): string {
  for (let i = line - 2; i >= 0; i--) {
    const l = lines[i] ?? '';
    if (/^#{1,6}\s/.test(l)) return l;
  }
  return '';
}

const isTechTable = (h: readonly string[]) =>
  columnOf(h, TECH_NAME_COL) >= 0 &&
  columnOf(h, VERSION_COL) >= 0 &&
  columnOf(h, DEPLOY_COL) < 0 &&
  columnOf(h, CMP_CODE_COL) < 0;

/**
 * Công nghệ của TSD: bảng `declares=TECH`, hoặc bảng có cột tên, phiên bản và giấy phép (như bộ đọc
 * của giai đoạn 3). Bảng dưới tiêu đề về công cụ phát triển thì không có vai trò lúc chạy.
 */
export function tsdTechs(text: string): TsdTech[] {
  const lines = text.split('\n');
  const declared = declaredTables(text).filter((t) => t.kind === 'TECH');
  const tables =
    declared.length > 0
      ? declared
      : allTables(text).filter(
          (t) => isTechTable(t.header) && columnOf(t.header, /^(giấy phép|license|licence)$/i) >= 0,
        );
  return tables.flatMap((t) => {
    const runtime = !DEV_HEADING.test(headingAbove(lines, t.line));
    const ni = columnOf(t.header, TECH_NAME_COL);
    const vi = columnOf(t.header, VERSION_COL);
    return t.rows
      .filter((r) => !isBlankCell(cellOf(r.cells, ni)))
      .flatMap((r) =>
        splitTech(cellOf(r.cells, ni), cellOf(r.cells, vi)).map((x) => ({
          ...x,
          runtime,
          line: r.line,
        })),
      );
  });
}

/** Công nghệ nêu trong mô tả hạ tầng. */
export interface InfraMention {
  readonly name: string;
  readonly major?: number;
  readonly file: string;
  readonly line?: number;
  /** Dòng của bảng công nghệ (khác với phụ thuộc đọc từ tệp mô tả dạng mã). */
  readonly fromTable: boolean;
}

/** Khóa so tên: chữ thường, chỉ chữ và số. */
const keyOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Hai tên cùng một công nghệ: cùng khóa, khác hậu tố `js` (`node` và `Node.js`), hoặc cùng phạm vi gói. */
export function sameTech(a: string, b: string): boolean {
  const ka = keyOf(a);
  const kb = keyOf(b);
  if (ka === '' || kb === '') return false;
  if (ka === kb || `${ka}js` === kb || `${kb}js` === ka) return true;
  const scope = (n: string) => /^@([^/]+)\//.exec(n.trim().toLowerCase())?.[1];
  const sa = scope(a);
  const sb = scope(b);
  return (sa !== undefined && keyOf(sa) === kb) || (sb !== undefined && keyOf(sb) === ka);
}

/** Bảng triển khai của mô tả hạ tầng: mã CMP sang ô "Triển khai tại" và dòng. */
export function deployRows(text: string): { code: string; where: string; line: number }[] {
  return allTables(text)
    .filter((t) => columnOf(t.header, DEPLOY_COL) >= 0)
    .flatMap((t) => {
      const ci = Math.max(0, columnOf(t.header, CMP_CODE_COL));
      const di = columnOf(t.header, DEPLOY_COL);
      return t.rows.flatMap((r) =>
        [...cellOf(r.cells, ci).matchAll(/CMP-\d{2}/g)].map((m) => ({
          code: m[0],
          where: cellOf(r.cells, di),
          line: r.line,
        })),
      );
    });
}

/** Dòng của bảng công nghệ trong mô tả hạ tầng. */
export function techRows(file: string, text: string): InfraMention[] {
  return allTables(text)
    .filter((t) => isTechTable(t.header))
    .flatMap((t) => {
      const ni = columnOf(t.header, TECH_NAME_COL);
      const vi = columnOf(t.header, VERSION_COL);
      return t.rows
        .filter((r) => !isBlankCell(cellOf(r.cells, ni)))
        .flatMap((r) =>
          splitTech(cellOf(r.cells, ni), cellOf(r.cells, vi)).map((x) => ({
            ...x,
            file,
            line: r.line,
            fromTable: true,
          })),
        );
    });
}

/** Phụ thuộc trong tệp mô tả dạng mã: `package.json` (dependencies, engines) và `image:` của Compose. */
export function codeMentions(file: string, text: string): InfraMention[] {
  const out: InfraMention[] = [];
  const add = (name: string, version: string, line?: number) => {
    const major = majorOf(version);
    out.push({
      name,
      file,
      fromTable: false,
      ...(major === undefined ? {} : { major }),
      ...(line === undefined ? {} : { line }),
    });
  };
  if (/(^|\/)package\.json$/.test(file)) {
    try {
      const pkg = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
      for (const key of ['dependencies', 'optionalDependencies'])
        for (const [n, v] of Object.entries(pkg[key] ?? {})) add(n, String(v));
      for (const [n, v] of Object.entries(pkg['engines'] ?? {})) add(n, String(v));
    } catch {
      // Tệp hỏng: không có phụ thuộc nào để đối chiếu.
    }
    return out;
  }
  text.split('\n').forEach((l, i) => {
    const m = /^\s*image:\s*["']?([^\s"':@]+\/)?([^\s"':@]+)(?::([^\s"'@]+))?/.exec(l);
    if (m?.[2]) add(m[2], m[3] ?? '', i + 1);
  });
  return out;
}

const docIdOf = (text: string) => /^id:\s*["']?([^\s"']+)/m.exec(text)?.[1];

const flag = (message: string, extra: Partial<Violation> = {}): Violation => ({
  kind: 'rule',
  check: INFRA_CHECK,
  ...extra,
  message,
});

/**
 * Khác biệt giữa mô tả hạ tầng và TSD (hàm thuần). `infra` là tệp mô tả hạ tầng (`undefined` khi chưa
 * có); `code` là các tệp dưới `docs/RELEASE/infra/`.
 */
export function compareInfra(
  tsd: readonly string[],
  infra: { path: string; text: string } | undefined,
  code: readonly { path: string; text: string }[] = [],
): Violation[] {
  if (infra === undefined)
    return [flag('Chưa có tệp mô tả hạ tầng (ha-tang.<ngôn ngữ>.md) trong docs/RELEASE')];
  const docId = docIdOf(infra.text);
  const at = (line?: number): Partial<Violation> => ({
    ...(docId === undefined ? {} : { docId }),
    ...(line === undefined ? {} : { line }),
  });
  const out: Violation[] = [];

  const cmps = tsd.flatMap(tsdCmps);
  const known = new Set(cmps.map((c) => c.code));
  const deployed = deployRows(infra.text);
  for (const c of cmps) {
    if (deployed.some((d) => d.code === c.code && !isBlankCell(d.where))) continue;
    out.push(
      flag(
        `${c.code}${c.name ? ` (${c.name})` : ''} chưa có dòng "Triển khai tại" trong mô tả hạ tầng`,
        {
          ...at(),
          code: c.code,
        },
      ),
    );
  }
  for (const d of deployed)
    if (!known.has(d.code))
      out.push(
        flag(`${d.code} có trong mô tả hạ tầng nhưng không có trong TSD`, {
          ...at(d.line),
          code: d.code,
        }),
      );

  const techs = tsd.flatMap(tsdTechs);
  const mentions = [
    ...techRows(infra.path, infra.text),
    ...code.flatMap((f) => codeMentions(f.path, f.text)),
  ];
  for (const t of techs.filter((x) => x.runtime)) {
    const found = mentions.filter((m) => sameTech(m.name, t.name));
    if (found.length === 0) {
      out.push(flag(`Công nghệ ${t.name} của TSD chưa có trong mô tả hạ tầng`, at()));
      continue;
    }
    const wrong = found.find(
      (m) => t.major !== undefined && m.major !== undefined && m.major !== t.major,
    );
    if (wrong && !found.some((m) => m.major === t.major))
      out.push(
        flag(
          `${t.name}: phiên bản chính ${String(wrong.major)} trong ${wrong.file} khác TSD (${String(t.major)})`,
          wrong.file === infra.path ? at(wrong.line) : { ...at(), line: wrong.line ?? 0 },
        ),
      );
  }
  for (const m of mentions.filter((x) => x.fromTable))
    if (!techs.some((t) => sameTech(m.name, t.name)))
      out.push(flag(`Công nghệ ${m.name} không có trong bảng công nghệ của TSD`, at(m.line)));
  return out;
}

// ---------------------------------------------------------------- điểm cuối

export async function textsUnder(
  repo: Repo,
  commit: string,
  dirs: readonly string[],
): Promise<Result<{ path: string; text: string }[]>> {
  const listed = await listFiles(repo, commit, dirs);
  if (!listed.ok) return listed;
  const blobs = await readBlobs(
    repo,
    listed.value.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    listed.value.flatMap((f, i) => {
      const b = blobs.value[i] ?? new Uint8Array();
      return isText(b) ? [{ path: f.path, text: Buffer.from(b).toString('utf8') }] : [];
    }),
  );
}

/**
 * `checkInfra` (FR-S7-03, FR-S7-14): quét bí mật trên `docs/RELEASE/` tại đầu nhánh (có phát hiện thì
 * ERR-S7-09 kèm tệp và dòng), rồi trả các khác biệt với TSD (CHK-S7-09).
 */
export async function checkInfra(
  opened: OpenedProject,
  actor: Actor,
  deps: SecretScanDeps = {},
): Promise<Result<{ violations: Violation[] }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const release = await textsUnder(opened.repo, head.value, [RELEASE_DIR]);
  if (!release.ok) return release;
  const tools = await readToolConfigs(opened.repo, head.value);
  if (!tools.ok) return tools;
  const hits = uniqueHits([
    ...scanSecrets(release.value),
    ...(await gitleaksHits(opened.repo.root, tools.value, deps)),
  ]);
  if (hits.length > 0) return secretError(hits);

  const language = opened.project.value.sourceLanguage;
  const tsd = await textsUnder(opened.repo, head.value, [TSD_DIR]);
  if (!tsd.ok) return tsd;
  const tsdTexts = tsd.value.filter((f) => f.path.endsWith(`.${language}.md`)).map((f) => f.text);
  const infra = release.value.find((f) => f.path === infraDocPath(language));
  const code = release.value.filter((f) => f.path.startsWith(`${INFRA_DIR}/`));
  return ok({ violations: compareInfra(tsdTexts, infra, code) });
}
