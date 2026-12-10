/**
 * Phần dữ liệu của giai đoạn 7 mà gói giai đoạn 8 đọc (REL, TSD, mẫu bí mật). Gói giai đoạn không nhập
 * lẫn nhau (ADR-011, quy tắc ranh giới của eslint) nên các hàm nhỏ ở đây chép lại từ gói giai đoạn 7
 * (`infra.ts`, `store.ts`, `model.ts`); chỉ đọc, không ghi tệp của giai đoạn 7 (CR-016).
 */
import { Buffer } from 'node:buffer';

import { columnOf, declaredTables } from '@sdlc-studio/core/docstore';
import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { compileSchema, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';

export const TSD_DIR = 'docs/TSD';
export const RELEASE_DIR = 'docs/RELEASE';
export const S7_RELEASES_DIR = '.sdlc/stages/S7/releases';
export const releasePath = (rel: string): string => `${S7_RELEASES_DIR}/${rel}.yaml`;

/** Bản phát hành của giai đoạn 7 (thực thể `Release` của DDD-07), phần giai đoạn 8 dùng. */
export interface Release {
  readonly code: string;
  readonly build: string;
  readonly frCodes: readonly string[];
  readonly defCodes?: readonly string[];
  readonly status: string;
}

const validateRelease = compileSchema<Release>({
  type: 'object',
  required: ['code', 'build', 'frCodes', 'status'],
  properties: {
    code: { type: 'string', pattern: '^REL-[0-9]+\\.[0-9]+\\.[0-9]+$' },
    build: { type: 'string', minLength: 1 },
    frCodes: { type: 'array', items: { type: 'string' } },
    defCodes: { type: 'array', items: { type: 'string' } },
    status: { type: 'string' },
  },
});

/** Thứ tự phiên bản của mã REL (so từng số). */
export function compareRel(a: string, b: string): number {
  const nums = (s: string) => s.slice(4).split('.').map(Number);
  const x = nums(a);
  const y = nums(b);
  for (let i = 0; i < 3; i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const isText = (b: Uint8Array) => !b.includes(0);

/** Tệp văn bản dưới các thư mục (hoặc đúng tệp) `dirs` tại `commit`. */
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

/** REL tại `commit`, theo thứ tự phiên bản. Tệp sai lược đồ: ERR-TRC-01 kèm tên tệp. */
export async function readReleases(repo: Repo, commit: string): Promise<Result<Release[]>> {
  const files = await textsUnder(repo, commit, [S7_RELEASES_DIR]);
  if (!files.ok) return files;
  const out: Release[] = [];
  for (const f of files.value.filter((x) => /\/REL-[0-9.]+\.yaml$/.test(x.path))) {
    const v = parseYamlValue(f.text, f.path);
    if (!v.ok) return v;
    const r = validateRelease(v.value, { file: f.path });
    if (!r.ok) return r;
    out.push(r.value);
  }
  return ok(out.sort((a, b) => compareRel(a.code, b.code)));
}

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

/** Quét bằng bộ mẫu như giai đoạn 7 (ERR-S7-09); mỗi dòng tối đa một phát hiện. */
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

const CMP_CODE_COL = /^(mã|code|id|cmp|thành phần|component)$/i;
const CMP_NAME_COL = /^(tên|name)$/i;
const cellOf = (cells: readonly string[], i: number) => (i < 0 ? '' : (cells[i] ?? '').trim());

/** CMP của bảng `declares=CMP` trong TSD. */
export function tsdCmps(text: string): { code: string; name: string }[] {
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
