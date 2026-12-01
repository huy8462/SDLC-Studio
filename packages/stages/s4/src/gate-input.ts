/**
 * Dữ liệu mà các CHK-S4 đọc từ ảnh chụp của bộ máy cổng (mục 8 của DDD-04; TSK-099).
 *
 * Ảnh chụp của lõi (`GateSnapshot`) có tài liệu, chỉ mục, tệp `_data`, tệp đặc tả của `docs/UIUX`
 * (`tokens.json`, `flows.yaml`, `screens.yaml`) và kết quả thu thập, nhưng không có tệp HTML, CSS của
 * prototype, các bản ghi trong `.sdlc/stages/S4` (nhận xét, chỉ mục ảnh) và lịch sử commit của từng
 * thư mục màn hình (BR-S4-22). Phần này đọc chúng từ git tại đúng `snap.commit` (nội dung của một
 * commit không đổi, nên CHK vẫn cho cùng kết quả trên cùng ảnh chụp) và nhớ theo ảnh chụp.
 *
 * Nơi gọi có sẵn dữ liệu (thao tác của gói, kiểm thử) nạp trước bằng `loadS4GateInput` hoặc
 * `primeS4GateInput`; khi chưa nạp, CHK đọc đồng bộ (`readS4GateInputSync`), vì hàm `run` của CHK là
 * hàm đồng bộ.
 */
import { Buffer } from 'node:buffer';

import type { GateSnapshot } from '@sdlc-studio/core/gate';
import { gitSync, gitText, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';

import { readSrsCatalog, type SrsCatalog, type SrsText } from './rules.js';
import {
  PROTOTYPE_DIR,
  S4_FILES,
  S4_STATE_DIR,
  s4DataFrom,
  UIUX_DIR,
  type S4Data,
} from './store.js';

export interface S4GateInput {
  readonly commit: string;
  readonly srs: SrsCatalog;
  readonly data: S4Data;
  /** Văn bản tệp `.html`, `.css` của prototype, theo đường dẫn tính từ `docs/UIUX`. */
  readonly prototype: ReadonlyMap<string, string>;
  /** Commit gần nhất chạm thư mục `prototype/<SCR>/` hoặc `tokens.json`, theo mã SCR (mục 5.3). */
  readonly lastTouch: ReadonlyMap<string, string>;
}

/** Một commit của lịch sử và các tệp nó chạm tới. */
export interface TouchedCommit {
  readonly commit: string;
  readonly files: readonly string[];
}

/** Thư mục và tệp mà lịch sử của BR-S4-22 xét. */
export const LAST_TOUCH_PATHS: readonly string[] = [PROTOTYPE_DIR, S4_FILES.tokens];

const LOG_ARGS = (commit: string) => [
  'log',
  '--format=%x1e%H',
  '--name-only',
  '--no-renames',
  commit,
  '--',
  ...LAST_TOUCH_PATHS,
];

/** Đọc đầu ra của `git log --format=%x1e%H --name-only`. Hàm thuần. */
export function parseNameLog(text: string): TouchedCommit[] {
  return text
    .split('\x1e')
    .map((b) => b.split('\n').map((l) => l.trim()))
    .filter((ls) => /^[0-9a-f]{40}$/.test(ls[0] ?? ''))
    .map(([commit = '', ...files]) => ({ commit, files: files.filter((f) => f !== '') }));
}

/**
 * Commit gần nhất chạm tới thư mục `prototype/<SCR>/` hoặc `tokens.json` của từng SCR có thư mục
 * trong lịch sử (`log` mới nhất trước). Hàm thuần.
 */
export function lastTouchFrom(log: readonly TouchedCommit[]): Map<string, string> {
  const prefix = `${PROTOTYPE_DIR}/`;
  let tokens: number | undefined;
  const firstOf = new Map<string, number>();
  for (const [i, c] of log.entries())
    for (const f of c.files) {
      if (f === S4_FILES.tokens) tokens ??= i;
      else if (f.startsWith(prefix)) {
        const dir = f.slice(prefix.length).split('/')[0] ?? '';
        if (/^SCR-\d+$/.test(dir) && !firstOf.has(dir)) firstOf.set(dir, i);
      }
    }
  const out = new Map<string, string>();
  for (const [scr, i] of firstOf) {
    const at = tokens === undefined ? i : Math.min(i, tokens);
    out.set(scr, log[at]?.commit ?? '');
  }
  return out;
}

/** Tệp cần đọc nội dung trong cây của commit. */
export function isWantedPath(path: string): boolean {
  if (path.startsWith(`${PROTOTYPE_DIR}/`)) return /\.(html|css)$/.test(path);
  return /\.(ya?ml|json)$/.test(path);
}

/** Dựng dữ liệu cho CHK từ phần đã đọc. Hàm thuần; sai lược đồ là ERR-TRC-01 của `s4DataFrom`. */
export function s4GateInputFrom(input: {
  readonly commit: string;
  readonly srs: SrsCatalog;
  readonly texts: ReadonlyMap<string, string>;
  readonly paths: readonly string[];
  readonly log: readonly TouchedCommit[];
}): Result<S4GateInput> {
  const data = s4DataFrom(input.texts, input.paths);
  if (!data.ok) return data;
  const prototype = new Map<string, string>();
  for (const [path, text] of input.texts)
    if (path.startsWith(`${PROTOTYPE_DIR}/`) && /\.(html|css)$/.test(path))
      prototype.set(path.slice(UIUX_DIR.length + 1), text);
  return ok({
    commit: input.commit,
    srs: input.srs,
    data: data.value,
    prototype,
    lastTouch: lastTouchFrom(input.log),
  });
}

/** Bản gốc (không phải bản dịch) của các tài liệu SRS trong ảnh chụp, theo đường dẫn. */
export function srsTextsOf(snap: Pick<GateSnapshot, 'files' | 'texts'>): SrsText[] {
  return snap.files
    .filter((f) => f.meta.type === 'SRS' && !f.meta.translationOf)
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map((f) => ({ path: f.path, text: snap.texts.get(f.path) ?? '', docId: f.meta.id }));
}

/** Đọc tại `commit` bằng các hàm git của lõi. */
export async function readS4GateInput(
  repo: Repo,
  commit: string,
  srs: readonly SrsText[],
): Promise<Result<S4GateInput>> {
  const listed = await listFiles(repo, commit, [UIUX_DIR, S4_STATE_DIR]);
  if (!listed.ok) return listed;
  const wanted = listed.value.filter((e) => isWantedPath(e.path));
  const blobs = await readBlobs(
    repo,
    wanted.map((e) => e.blobHash),
  );
  if (!blobs.ok) return blobs;
  const texts = new Map(
    wanted.map((e, i) => [e.path, Buffer.from(blobs.value[i] ?? []).toString('utf8')]),
  );
  const log = await gitText(repo.root, LOG_ARGS(commit));
  if (!log.ok) return log;
  return s4GateInputFrom({
    commit,
    srs: readSrsCatalog(srs),
    texts,
    paths: listed.value.map((e) => e.path),
    log: parseNameLog(log.value),
  });
}

/** Đọc đầu ra của `git cat-file --batch` theo thứ tự yêu cầu. */
function parseBatch(out: Buffer, count: number): (Buffer | undefined)[] {
  const res: (Buffer | undefined)[] = [];
  let at = 0;
  for (let i = 0; i < count; i++) {
    const nl = out.indexOf(10, at);
    if (nl < 0) break;
    const head = out.subarray(at, nl).toString('utf8').split(' ');
    at = nl + 1;
    if (head[1] === 'missing' || head.length < 3) {
      res.push(undefined);
      continue;
    }
    const size = Number(head[2]);
    res.push(out.subarray(at, at + size));
    at += size + 1;
  }
  return res;
}

/**
 * Đọc đồng bộ tại `commit` (dùng trong hàm `run` của CHK khi chưa nạp trước). Lỗi git là SYS-01,
 * máy không có git là SYS-07.
 */
export function readS4GateInputSync(
  repo: Pick<Repo, 'root'>,
  commit: string,
  srs: readonly SrsText[],
): Result<S4GateInput> {
  const tree = gitSync(repo.root, [
    'ls-tree',
    '-r',
    '-z',
    '--format=%(objecttype) %(objectname) %(path)',
    commit,
    '--',
    UIUX_DIR,
    S4_STATE_DIR,
  ]);
  if (!tree.ok) return tree;
  const entries: { blobHash: string; path: string }[] = [];
  for (const record of tree.value.toString('utf8').split('\0')) {
    const m = /^blob ([0-9a-f]+) (.+)$/s.exec(record);
    if (m?.[1] && m[2]) entries.push({ blobHash: m[1], path: m[2] });
  }
  const wanted = entries.filter((e) => isWantedPath(e.path));
  const texts = new Map<string, string>();
  if (wanted.length > 0) {
    const out = gitSync(repo.root, ['cat-file', '--batch'], {
      input: wanted.map((e) => `${e.blobHash}\n`).join(''),
    });
    if (!out.ok) return out;
    const blobs = parseBatch(out.value, wanted.length);
    for (const [i, e] of wanted.entries()) {
      const b = blobs[i];
      if (b === undefined) return err('SYS-03', { blob: e.blobHash });
      texts.set(e.path, b.toString('utf8'));
    }
  }
  const log = gitSync(repo.root, LOG_ARGS(commit));
  if (!log.ok) return log;
  return s4GateInputFrom({
    commit,
    srs: readSrsCatalog(srs),
    texts,
    paths: entries.map((e) => e.path).sort(),
    log: parseNameLog(log.value.toString('utf8')),
  });
}

const INPUTS = new WeakMap<object, S4GateInput>();

/** Gắn dữ liệu đã đọc vào ảnh chụp, để CHK không phải đọc lại. */
export function primeS4GateInput(snap: object, input: S4GateInput): void {
  INPUTS.set(snap, input);
}

/** Đọc (bất đồng bộ) và gắn dữ liệu vào ảnh chụp. */
export async function loadS4GateInput(
  snap: Pick<GateSnapshot, 'repo' | 'commit' | 'files' | 'texts'>,
): Promise<Result<S4GateInput>> {
  const hit = INPUTS.get(snap);
  if (hit) return ok(hit);
  const read = await readS4GateInput(snap.repo, snap.commit, srsTextsOf(snap));
  if (read.ok) INPUTS.set(snap, read.value);
  return read;
}

/**
 * Dữ liệu của CHK cho ảnh chụp: bản đã nạp, không thì đọc đồng bộ tại `snap.commit`. Lỗi đọc thành
 * ngoại lệ để bộ máy cổng báo "CHK không chạy được".
 */
export function s4GateInputOf(
  snap: Pick<GateSnapshot, 'repo' | 'commit' | 'files' | 'texts'>,
): S4GateInput {
  const hit = INPUTS.get(snap);
  if (hit) return hit;
  const read = readS4GateInputSync(snap.repo, snap.commit, srsTextsOf(snap));
  if (!read.ok)
    throw new Error(`${read.error.code} ${JSON.stringify(read.error.params ?? {})}`.trim());
  INPUTS.set(snap, read.value);
  return read.value;
}
