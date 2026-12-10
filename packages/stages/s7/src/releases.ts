/**
 * Bản phát hành REL (FR-S7-13, FR-S7-19; mục 2.1, 5.6 của DDD-07; BR-S7-24; TSK-166).
 *
 * - `createRelease(version, build, frCodes?, defCodes?)`: Người soạn. Mã `REL-<version>` duy nhất
 *   (trùng: SYS-02). Bỏ trống `frCodes` thì lấy FR của các TSK Đã nhận (`.sdlc/stages/S5/tasks`) chưa
 *   nằm trong REL nào trước đó; bỏ trống `defCodes` thì lấy DEF Đã đóng (`.sdlc/stages/S6/defects`) chưa
 *   nằm trong REL nào ("kể từ REL trước"). Trạng thái Dự kiến; một commit.
 * - `recordDeployment`: người ký giữ vai trò Vận hành của cổng 7; cổng 7 khác Đã ký thì ERR-S7-08.
 *   `rolledBack` đúng: Đã rollback; không thì `success` quyết định Đã triển khai hay Triển khai thất
 *   bại; chuyển trái sơ đồ ở mục 4 là ERR-DOC-01. Hệ thống chỉ ghi kết quả người dùng nhập, không tự
 *   triển khai.
 * - `loadReleaseCodes`: bộ nạp mã REL cho chỉ mục truy vết; REL là một tầng, liên kết lên FR và DEF.
 */
import { Buffer } from 'node:buffer';

import { commit, headCommit, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, toTimestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import type { CodeLoader, LoadedCode, LoadedRef } from '@sdlc-studio/core/trace';

import { gateStatusReader, type GateStatusOf } from './gates.js';
import { BUILD, CODE, validateRelease, type Release } from './model.js';
import { authorizeOps } from './roles.js';
import { canMoveRelease, releaseStatusAfter } from './states.js';
import { formatS7, readS7Data, s7Path, s7Writes, S7_STATE_DIR } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const TASKS_DIR = '.sdlc/stages/S5/tasks';
export const DEFECTS_DIR = '.sdlc/stages/S6/defects';
const CODE_RE = new RegExp(CODE);
const BUILD_RE = new RegExp(BUILD);
const VERSION_RE = /^[0-9]+\.[0-9]+\.[0-9]+$/;

/** So mã theo tiền tố rồi số (FR-S7-2 trước FR-S7-10). */
export function compareCode(a: string, b: string): number {
  const split = (s: string) => /^(.*?)(\d+(?:\.\d+)?)$/.exec(s) ?? [s, s, '0'];
  const [, pa = '', na = '0'] = split(a);
  const [, pb = '', nb = '0'] = split(b);
  return pa.localeCompare(pb) || Number(na) - Number(nb) || a.localeCompare(b);
}

async function yamlUnder(repo: Repo, commitRef: string, dir: string): Promise<Result<unknown[]>> {
  const listed = await listFiles(repo, commitRef, [dir]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => f.path.endsWith('.yaml'));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out: unknown[] = [];
  for (const [i, f] of files.entries()) {
    const v = parseYamlValue(Buffer.from(blobs.value[i] ?? []).toString('utf8'), f.path);
    if (v.ok) out.push(v.value);
  }
  return ok(out);
}

/** FR của các TSK Đã nhận và DEF Đã đóng tại `commit`. */
export async function deliveredCodes(
  repo: Repo,
  commitRef: string,
): Promise<Result<{ frCodes: string[]; defCodes: string[] }>> {
  const tasks = await yamlUnder(repo, commitRef, TASKS_DIR);
  if (!tasks.ok) return tasks;
  const defects = await yamlUnder(repo, commitRef, DEFECTS_DIR);
  if (!defects.ok) return defects;
  const fr = new Set<string>();
  for (const t of tasks.value) {
    if (!isRecord(t) || t['status'] !== 'accepted' || !Array.isArray(t['frCodes'])) continue;
    for (const c of t['frCodes']) if (typeof c === 'string' && c.startsWith('FR-')) fr.add(c);
  }
  const def = new Set<string>();
  for (const d of defects.value)
    if (isRecord(d) && d['status'] === 'closed' && typeof d['code'] === 'string')
      def.add(d['code']);
  return ok({ frCodes: [...fr].sort(compareCode), defCodes: [...def].sort(compareCode) });
}

/** Mã mặc định của REL mới: mã đã giao chưa nằm trong REL nào trước đó (BR-S7-24). Hàm thuần. */
export function defaultScope(
  delivered: { readonly frCodes: readonly string[]; readonly defCodes: readonly string[] },
  previous: readonly Release[],
): { frCodes: string[]; defCodes: string[] } {
  const fr = new Set(previous.flatMap((r) => r.frCodes));
  const def = new Set(previous.flatMap((r) => r.defCodes ?? []));
  return {
    frCodes: delivered.frCodes.filter((c) => !fr.has(c)),
    defCodes: delivered.defCodes.filter((c) => !def.has(c)),
  };
}

export interface CreateReleaseInput {
  readonly version?: unknown;
  readonly build?: unknown;
  readonly frCodes?: unknown;
  readonly defCodes?: unknown;
}

const codeList = (v: unknown, field: string): Result<string[] | undefined> => {
  if (v === undefined || (Array.isArray(v) && v.length === 0)) return ok(undefined);
  if (!Array.isArray(v) || v.some((c) => typeof c !== 'string' || !CODE_RE.test(c)))
    return err('SYS-02', { field });
  return ok([...new Set(v as string[])].sort(compareCode));
};

/**
 * Tệp thêm vào commit tạo REL (sự kiện `createRelease` của CMP-27 gọi CMP-28: danh sách mục OPS, UG cần
 * cập nhật ở mục 5.6 của DDD-08; TSK-173). Gói giai đoạn 7 không phụ thuộc gói giai đoạn 8: máy chủ
 * truyền hàm này vào.
 */
export type ReleaseCreatedHook = (
  repo: Repo,
  head: string,
  release: Release,
  previous: readonly Release[],
) => Promise<Result<{ path: string; content: string }[]>>;

/** `createRelease` (FR-S7-13). */
export async function createRelease(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: CreateReleaseInput,
  onCreated?: ReleaseCreatedHook,
): Promise<Result<Release>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!VERSION_RE.test(version)) return err('SYS-02', { field: 'version' });
  const build = typeof input.build === 'string' ? input.build.trim() : '';
  if (!BUILD_RE.test(build)) return err('SYS-02', { field: 'build' });
  const frs = codeList(input.frCodes, 'frCodes');
  if (!frs.ok) return frs;
  const defs = codeList(input.defCodes, 'defCodes');
  if (!defs.ok) return defs;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const code = `REL-${version}`;
  if (read.value.data.releases.some((r) => r.code === code))
    return err('SYS-02', { field: 'version', value: code, reason: 'mã REL đã có' });
  let scope = { frCodes: frs.value ?? [], defCodes: defs.value ?? [] };
  if (frs.value === undefined || defs.value === undefined) {
    const delivered = await deliveredCodes(opened.repo, head.value);
    if (!delivered.ok) return delivered;
    const d = defaultScope(delivered.value, read.value.data.releases);
    scope = { frCodes: frs.value ?? d.frCodes, defCodes: defs.value ?? d.defCodes };
  }
  const release: Release = {
    code,
    build,
    frCodes: scope.frCodes,
    ...(scope.defCodes.length > 0 ? { defCodes: scope.defCodes } : {}),
    status: 'planned',
  };
  const extra = onCreated
    ? await onCreated(opened.repo, head.value, release, read.value.data.releases)
    : ok([]);
  if (!extra.ok) return extra;
  const files = s7Writes(read.value, [
    { path: s7Path.release(code), content: formatS7.release(release) },
  ]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: [...files.value, ...extra.value.map((f) => ({ ...f, baseBlobHash: '' }))],
      message: `Tạo ${code} cho bản build ${build}: ${release.frCodes.length} FR, ${scope.defCodes.length} DEF`,
      trailers: { 'Sdlc-Action': 's7.release.create' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(release) : done;
}

export interface DeploymentInput {
  readonly deployedAt?: unknown;
  readonly success?: unknown;
  readonly rolledBack?: unknown;
  readonly result?: unknown;
}

export interface ReleaseDeps {
  readonly gateStatus?: GateStatusOf;
}

/** `recordDeployment` (FR-S7-19; BR-S7-24). */
export async function recordDeployment(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  rel: string,
  input: DeploymentInput,
  deps: ReleaseDeps = {},
): Promise<Result<Release>> {
  const allowed = authorizeOps(actor, opened.project.value);
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const release = read.value.data.releases.find((r) => r.code === rel);
  if (release === undefined) return err('SYS-03', { rel });
  const gate7 = await (deps.gateStatus ?? gateStatusReader(opened))(7);
  if (!gate7.ok) return gate7;
  if (gate7.value !== 'signed') return err('ERR-S7-08', { rel, gate: 7, status: gate7.value });
  if (typeof input.success !== 'boolean') return err('SYS-02', { field: 'success' });
  if (typeof input.rolledBack !== 'boolean') return err('SYS-02', { field: 'rolledBack' });
  const at = typeof input.deployedAt === 'string' ? Date.parse(input.deployedAt) : NaN;
  if (!Number.isFinite(at)) return err('SYS-02', { field: 'deployedAt' });
  const result = typeof input.result === 'string' ? input.result.trim() : '';
  if (result.length > 5000) return err('SYS-02', { field: 'result' });
  const to = releaseStatusAfter({ success: input.success, rolledBack: input.rolledBack });
  if (!canMoveRelease(release.status, to, 'recordDeployment'))
    return err('ERR-DOC-01', { code: rel, from: release.status, to });
  const next: Release = {
    ...release,
    status: to,
    deployedAt: toTimestamp(new Date(at)),
    deployedBy: actor.userId,
    ...(result === '' ? {} : { result }),
  };
  const valid = validateRelease(next, { file: s7Path.release(rel) });
  if (!valid.ok) return valid;
  const files = s7Writes(read.value, [
    { path: s7Path.release(rel), content: formatS7.release(next) },
  ]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `${rel}: ${release.status} → ${to}`,
      trailers: { 'Sdlc-Action': 's7.release.deployment' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(next) : done;
}

/** `listReleases` (FR-S7-13): REL theo thứ tự phiên bản. */
export async function listReleases(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly Release[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  return read.ok ? ok(read.value.data.releases) : read;
}

const RELEASE_FILE = /^\.sdlc\/stages\/S7\/releases\/REL-\d+\.\d+\.\d+\.yaml$/;

/**
 * Bộ nạp mã REL vào chỉ mục truy vết (mục 2.1 của DDD-07): mỗi `releases/REL-*.yaml` khai báo một
 * mã REL; `frCodes`, `defCodes` thành tham chiếu lên FR, DEF. Tệp sai lược đồ: ERR-TRC-01.
 */
export const loadReleaseCodes: CodeLoader = async (snap) => {
  const listed = await listFiles(snap.repo, snap.commit, [`${S7_STATE_DIR}/releases`]);
  if (!listed.ok) return listed;
  const entries = listed.value.filter((e) => RELEASE_FILE.test(e.path));
  const blobs = await readBlobs(
    snap.repo,
    entries.map((e) => e.blobHash),
  );
  if (!blobs.ok) return blobs;
  const codes: LoadedCode[] = [];
  const refs: LoadedRef[] = [];
  for (const [i, entry] of entries.entries()) {
    const text = Buffer.from(blobs.value[i] ?? []).toString('utf8');
    const parsed = parseYamlValue(text, entry.path);
    if (!parsed.ok) return parsed;
    const r = validateRelease(parsed.value, { file: entry.path });
    if (!r.ok) return r;
    const lines = text.split('\n');
    const lineOf = (re: RegExp, from = 0) => {
      const i2 = lines.findIndex((l, k) => k >= from && re.test(l));
      return i2 < 0 ? 1 : i2 + 1;
    };
    codes.push({
      code: r.value.code,
      type: 'REL',
      docId: entry.path,
      sectionId: '',
      line: lineOf(/^code:/),
      status: 'active',
    });
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const key of ['frCodes', 'defCodes'] as const) {
      const start = lineOf(new RegExp(`^${key}:`)) - 1;
      for (const to of r.value[key] ?? [])
        refs.push({
          from: r.value.code,
          to,
          docId: entry.path,
          sectionId: '',
          line: lineOf(new RegExp(`^\\s*-\\s*['"]?${esc(to)}['"]?\\s*$`), start),
        });
    }
  }
  return ok({ codes, refs });
};
