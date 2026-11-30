/**
 * Kiểm tra truy vết (FR-TRC-02, FR-TRC-03; `checkTrace` ở mục 5.3 của DDD-00).
 *
 * Bốn loại vi phạm: mã sai định dạng (CHK-COR-01), mã trùng (CHK-COR-02), tham chiếu tới mã không
 * tồn tại (CHK-COR-03), mã mồ côi (CHK-COR-04). Danh sách sắp theo check, docId, line, code nên
 * hai lần chạy trên cùng commit cho kết quả giống từng byte (NFR-11).
 */
import { codeKind, kindPrefixOf, matchesKind, type Snapshot } from '../docstore/index.js';
import { git, headCommit } from '../git/index.js';

const FULL_HASH = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
import { err, ok, type Result } from '../kernel/index.js';
import { coverage, LAYER_PAIRS } from './coverage.js';
import { buildIndex, type BuildOptions } from './index-build.js';
import type { CodeEntry, Index, TraceReport, Violation } from './model.js';

const cmp = (a: string | number, b: string | number): number => (a < b ? -1 : a > b ? 1 : 0);

function at(entry: {
  docId: string;
  sectionId: string;
  line: number;
}): Pick<Violation, 'docId' | 'sectionId' | 'line'> {
  return { docId: entry.docId, sectionId: entry.sectionId, line: entry.line };
}

/** Bốn loại vi phạm trên một chỉ mục đã dựng. Hàm thuần. */
export function findViolations(index: Index): Violation[] {
  const out: Violation[] = [];

  // CHK-COR-01: mã khai báo không khớp định dạng của loại ghi ở chỉ thị.
  const malformed = new Set<CodeEntry>();
  for (const c of index.codes) {
    if (matchesKind(c.code, c.type)) continue;
    malformed.add(c);
    const kind = codeKind(c.type);
    out.push({
      kind: 'bad_format',
      check: 'CHK-COR-01',
      code: c.code,
      ...at(c),
      message: kind
        ? `Mã "${c.code}" không đúng định dạng của loại ${c.type}; định dạng mong đợi: ${kind.format}`
        : `Mã "${c.code}" khai báo với loại ${c.type} không có trong sổ loại mã`,
    });
  }

  // CHK-COR-02: một mã có hai vị trí khai báo trong cùng ngôn ngữ.
  const first = new Map<string, CodeEntry>();
  for (const c of [...index.codes].sort((a, b) => cmp(a.docId, b.docId) || a.line - b.line)) {
    const key = `${c.language}\0${c.code}`;
    const earlier = first.get(key);
    if (!earlier) {
      first.set(key, c);
      continue;
    }
    out.push({
      kind: 'duplicate',
      check: 'CHK-COR-02',
      code: c.code,
      ...at(c),
      message: `Mã ${c.code} được khai báo ở hai vị trí: ${earlier.docId} dòng ${earlier.line} và ${c.docId} dòng ${c.line}`,
    });
  }

  // CHK-COR-03: mã đích của một tham chiếu không có khai báo trong dự án.
  const declared = new Map<string, Set<string>>();
  for (const c of index.codes) {
    let set = declared.get(c.language);
    if (!set) declared.set(c.language, (set = new Set()));
    set.add(c.code);
  }
  for (const r of index.refs) {
    if (declared.get(r.language)?.has(r.to)) continue;
    out.push({
      kind: 'dangling',
      check: 'CHK-COR-03',
      code: r.to,
      ...at(r),
      message: `Tham chiếu tới mã ${r.to} không có khai báo trong dự án`,
    });
  }

  // CHK-COR-04: mã còn hiệu lực của tầng có liên kết lên bắt buộc mà không có liên kết nào với
  // loại cho phép. Liên kết được khai báo ở một trong hai đầu: dòng của mã tầng dưới dẫn mã tầng
  // trên (chiều lên), hoặc dòng của mã tầng trên dẫn mã tầng dưới (chiều xuống); cả hai đều nối
  // hai mã. Xét trên bản ngôn ngữ gốc; mã sai định dạng đã bị báo ở CHK-COR-01.
  const linked = new Map<string, Set<string>>();
  const connect = (code: string, other: string): void => {
    let kinds = linked.get(code);
    if (!kinds) linked.set(code, (kinds = new Set()));
    kinds.add(kindPrefixOf(other));
  };
  for (const link of index.links) {
    connect(link.from, link.to);
    connect(link.to, link.from);
  }
  for (const c of first.values()) {
    if (c.language !== index.sourceLanguage || c.status !== 'active' || malformed.has(c)) continue;
    const kind = codeKind(c.type);
    if (!kind || kind.requiredUp.length === 0) continue;
    const have = linked.get(c.code) ?? new Set<string>();
    const missing = kind.requiredUp.filter((group) => !group.some((k) => have.has(k)));
    if (missing.length === 0) continue;
    out.push({
      kind: 'orphan',
      check: 'CHK-COR-04',
      code: c.code,
      ...at(c),
      message: `Mã ${c.code} (loại ${c.type}) thiếu liên kết lên ${missing.map((g) => g.join(' hoặc ')).join(' và ')}`,
    });
  }

  return out.sort(
    (a, b) =>
      cmp(a.check ?? '', b.check ?? '') ||
      cmp(a.docId ?? '', b.docId ?? '') ||
      (a.line ?? 0) - (b.line ?? 0) ||
      cmp(a.code ?? '', b.code ?? '') ||
      cmp(a.message, b.message),
  );
}

/** Kết quả kiểm tra của một chỉ mục: vi phạm và tỷ lệ phủ của từng cặp tầng. */
export function reportOf(index: Index): TraceReport {
  return {
    commit: index.commit,
    violations: findViolations(index),
    coverage: LAYER_PAIRS.map((p) => coverage(index, p.upper, p.lower)),
  };
}

/**
 * Bộ nhớ kết quả kiểm tra theo commit trong một tiến trình (máy chủ web). Kết quả của một commit
 * không đổi nên mở lại tổng quan hay tài liệu ở cùng commit không phải dựng lại chỉ mục (NFR-09).
 * Nơi giữ bộ nhớ phải luôn gọi với cùng `loaders` và `sourceLanguage`.
 */
export interface ReportMemo {
  get(key: string): TraceReport | undefined;
  set(key: string, report: TraceReport): void;
}

/** Bộ nhớ giữ tối đa `limit` kết quả gần nhất. */
export function createReportMemo(limit = 4): ReportMemo {
  const map = new Map<string, TraceReport>();
  return {
    get(key) {
      const hit = map.get(key);
      if (hit !== undefined) {
        map.delete(key);
        map.set(key, hit);
      }
      return hit;
    },
    set(key, report) {
      map.delete(key);
      map.set(key, report);
      while (map.size > limit) map.delete(map.keys().next().value as string);
    },
  };
}

export interface CheckOptions extends BuildOptions {
  readonly reports?: ReportMemo;
}

/**
 * Kiểm tra truy vết của một commit (API-03). `snap.commit` nhận cả tên tham chiếu (`HEAD`, tên
 * nhánh); kết quả luôn ghi mã commit đầy đủ. Commit không có thì SYS-03.
 */
export async function checkTrace(
  snap: Snapshot,
  options: CheckOptions = {},
): Promise<Result<TraceReport>> {
  // HEAD đọc từ tệp ref, mã commit đã có trong bộ nhớ thì không cần hỏi git (NFR-09).
  const head = snap.commit === 'HEAD' ? await headCommit(snap.repo) : undefined;
  const known = head?.ok ? head.value : FULL_HASH.test(snap.commit) ? snap.commit : undefined;
  const memo0 =
    known === undefined ? undefined : options.reports?.get(`${snap.repo.root}\0${known}`);
  if (memo0 !== undefined) return ok(memo0);
  let commit = known;
  if (commit === undefined || !head?.ok) {
    const resolved = await git(snap.repo.root, [
      'rev-parse',
      '--verify',
      '--quiet',
      `${snap.commit}^{commit}`,
    ]);
    if (!resolved.ok) return err('SYS-03', { commit: snap.commit }, resolved.error.cause);
    commit = resolved.value.toString('utf8').trim();
  }
  const key = `${snap.repo.root}\0${commit}`;
  const memo = options.reports?.get(key);
  if (memo !== undefined) return ok(memo);
  const index = await buildIndex({ repo: snap.repo, commit }, options);
  if (!index.ok) return index;
  const report = reportOf(index.value);
  options.reports?.set(key, report);
  return ok(report);
}
