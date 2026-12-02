/**
 * Kiểm tra CHK-S7 của cổng 7 (mục 8 của DDD-07; mục 5.7; BR-S7-23, BR-S7-25; TSK-167).
 *
 * "Bản build nộp vào cổng" là `Release.build` của REL ở Dự kiến có phiên bản lớn nhất. Hồ sơ của giai
 * đoạn 7 nằm trong `.sdlc/`, ngoài ảnh chụp: hàm thu thập `s7-golive` đọc chúng tại commit nội dung
 * cùng môi trường, trạng thái cổng 8, DEF Hoãn, NFR hiệu năng của SRS, bảng THREAT của TSD, tệp
 * `mitigations.yaml` và khác biệt hạ tầng với TSD (bước 2 của `checkInfra`); hàm thu thập
 * `secrets-release` quét bí mật trên `docs/RELEASE/` (bộ mẫu có sẵn và Gitleaks khi có) cho CHK-S7-08.
 *
 * | Mã | Loại | Kiểm |
 * |---|---|---|
 * | 01 | Chặn | Mỗi NFR hiệu năng (dòng của `scenarios.yaml`, cộng NFR mà bảng NFR của SRS ghi loại hiệu năng) có kịch bản và `PerfResult` trên bản build |
 * | 02 | Chặn | `PerfResult` gần nhất của mỗi NFR trên bản build đạt |
 * | 03 | Chặn | Lần quét đã chạy: văn bản còn hiệu lực lúc bắt đầu và lúc kết thúc, địa chỉ trong phạm vi, production chỉ khi văn bản cho phép |
 * | 04 | Chặn | Không có phát hiện mức cao, rất cao ở Mới hoặc Đang xử lý trên bản build |
 * | 05 | Chặn | Có biên bản diễn tập rollback đạt trên bản build |
 * | 06 | Chặn | Mọi mục checklist của REL Hoàn thành (`ops_docs` theo cổng 8) |
 * | 07 | Chặn | Gói bằng chứng của REL đủ 9 thành phần, commit bằng commit nội dung của lần nộp |
 * | 08 | Chặn | 0 phát hiện bí mật trên `docs/RELEASE/` |
 * | 09 | Gắn cờ | Không có khác biệt giữa mô tả hạ tầng và TSD |
 * | 10 | Gắn cờ | Mỗi dòng THREAT có kết quả kiểm chứng trong `mitigations.yaml` |
 * | 11 | Gắn cờ | Không có phát hiện mức trung bình ở Mới, Đang xử lý; không có DEF Hoãn |
 * | 12 | Thống kê | NFR đo, đạt; lần quét, lần từ chối; phát hiện theo mức, trạng thái; thời gian diễn tập |
 *
 * Kết quả thu thập sai lược đồ làm CHK ném lỗi để bộ máy cổng báo "CHK không chạy được".
 */
import { Buffer } from 'node:buffer';

import type { CheckDefinition, Collector, GateSnapshot } from '@sdlc-studio/core/gate';
import { gateStates, readGateInputs } from '@sdlc-studio/core/gate';
import { allTables, columnOf } from '@sdlc-studio/core/docstore';
import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { compileSchema, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import { readEnvironments, readProject, type Environment } from '@sdlc-studio/core/project';
import type { Violation } from '@sdlc-studio/core/trace';

import { checklistOf } from './checklist.js';
import {
  compareInfra,
  gitleaksHits,
  INFRA_DIR,
  infraDocPath,
  readToolConfigs,
  scanSecrets,
  textsUnder,
  TSD_DIR,
  uniqueHits,
  type SecretHit,
} from './infra.js';
import {
  MITIGATIONS_FILE,
  mitigationGaps,
  parseMitigations,
  readThreatRows,
  type Mitigation,
  type ThreatRow,
} from './mitigations.js';
import { FINDING_LEVELS, FINDING_STATUSES, type Release } from './model.js';
import { hostOf, inScope } from './permits.js';
import { DEFECTS_DIR } from './releases.js';
import { looksProduction } from './scan.js';
import { permitValidity } from './states.js';
import {
  compareRel,
  EMPTY_S7_DATA,
  readS7Data,
  RELEASE_DIR,
  s7Path,
  type S7Data,
} from './store.js';

export const S7_GOLIVE_KIND = 's7-golive';
export const SECRETS_RELEASE_KIND = 'secrets-release';

export interface GoliveCollected {
  readonly data: S7Data;
  readonly environments: readonly Environment[];
  readonly project: { readonly code: string; readonly name: string };
  readonly gate8Signed: boolean;
  readonly deferredDefects: readonly string[];
  /** NFR mà bảng NFR của SRS ghi loại hiệu năng. */
  readonly perfNfrs: readonly string[];
  readonly threats: readonly ThreatRow[];
  readonly mitigations: readonly Mitigation[];
  /** Khác biệt hạ tầng với TSD (bước 2 của `checkInfra`). */
  readonly infraDiffs: readonly Violation[];
}

export interface SecretsCollected {
  readonly hits: readonly SecretHit[];
}

const EMPTY_GOLIVE: GoliveCollected = {
  data: EMPTY_S7_DATA,
  environments: [],
  project: { code: '', name: '' },
  gate8Signed: false,
  deferredDefects: [],
  perfNfrs: [],
  threats: [],
  mitigations: [],
  infraDiffs: [],
};

const arr = { type: 'array' } as const;
const validateGolive = compileSchema<GoliveCollected>({
  type: 'object',
  required: [
    'data',
    'environments',
    'project',
    'gate8Signed',
    'deferredDefects',
    'perfNfrs',
    'threats',
    'mitigations',
    'infraDiffs',
  ],
  properties: {
    data: {
      type: 'object',
      required: Object.keys(EMPTY_S7_DATA),
      properties: Object.fromEntries(Object.keys(EMPTY_S7_DATA).map((k) => [k, arr])),
    },
    environments: arr,
    project: {
      type: 'object',
      required: ['code', 'name'],
      properties: { code: { type: 'string' }, name: { type: 'string' } },
    },
    gate8Signed: { type: 'boolean' },
    deferredDefects: arr,
    perfNfrs: arr,
    threats: arr,
    mitigations: arr,
    infraDiffs: arr,
  },
});
const validateSecrets = compileSchema<SecretsCollected>({
  type: 'object',
  required: ['hits'],
  properties: { hits: arr },
});

function must<T>(r: Result<T>, kind: string): T {
  if (r.ok) return r.value;
  throw new Error(`${kind}: ${String(r.error.params['reason'] ?? r.error.code)}`);
}

/** Dữ liệu `s7-golive` của ảnh chụp; chưa thu thì rỗng. */
export function goliveOf(snap: GateSnapshot): GoliveCollected {
  const raw = snap.collected.get(S7_GOLIVE_KIND)?.result;
  return raw === undefined ? EMPTY_GOLIVE : must(validateGolive(raw, {}), S7_GOLIVE_KIND);
}

/** Dữ liệu `secrets-release`; chưa thu thì `undefined` (CHK-S7-08 báo chưa có dữ liệu). */
export function secretsOf(snap: GateSnapshot): SecretsCollected | undefined {
  const raw = snap.collected.get(SECRETS_RELEASE_KIND)?.result;
  return raw === undefined ? undefined : must(validateSecrets(raw, {}), SECRETS_RELEASE_KIND);
}

/** REL nộp vào cổng: REL Dự kiến có phiên bản lớn nhất. Hàm thuần. */
export function submittedRelease(releases: readonly Release[]): Release | undefined {
  return releases
    .filter((r) => r.status === 'planned')
    .sort((a, b) => compareRel(b.code, a.code))[0];
}

const TYPE_COL = /^(loại|nhóm|phân loại|type|category)$/i;
const CODE_COL = /^(mã|code|id)$/i;
const PERF = /hiệu năng|performance/i;

/**
 * Lời mô tả NFR đo bằng công cụ tải khi bảng NFR không có cột Loại: thời gian phản hồi theo phân vị hoặc
 * thông lượng (CR-016; SRS của SDLC-STUDIO không có cột Loại, NFR-09 là P95 thời gian phản hồi).
 */
const LOAD_TEXT = /\bp9[05]\b|\bp99\b|thời gian phản hồi|response time|thông lượng|throughput/i;

/**
 * NFR hiệu năng trong bảng NFR của SRS: cột Loại hoặc Nhóm là hiệu năng; bảng không có cột đó thì NFR
 * có lời mô tả khớp `LOAD_TEXT`. Hàm thuần.
 */
export function perfNfrsOf(texts: readonly string[]): string[] {
  const out = new Set<string>();
  for (const text of texts)
    for (const t of allTables(text)) {
      const ci = columnOf(t.header, CODE_COL);
      if (ci < 0) continue;
      const ti = columnOf(t.header, TYPE_COL);
      for (const r of t.rows) {
        const code = (r.cells[ci] ?? '').trim();
        if (!/^NFR-\d+$/.test(code)) continue;
        const perf =
          ti >= 0
            ? PERF.test(r.cells[ti] ?? '')
            : r.cells.some((c, i) => i !== ci && LOAD_TEXT.test(c));
        if (perf) out.add(code);
      }
    }
  return [...out].sort();
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

async function deferredDefects(repo: Repo, commit: string): Promise<Result<string[]>> {
  const listed = await listFiles(repo, commit, [DEFECTS_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((f) => f.path.endsWith('.yaml'));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out: string[] = [];
  for (const [i, f] of files.entries()) {
    const v = parseYamlValue(Buffer.from(blobs.value[i] ?? []).toString('utf8'), f.path);
    if (v.ok && isRecord(v.value) && v.value['status'] === 'deferred')
      out.push(String(v.value['code'] ?? f.path));
  }
  return ok(out.sort());
}

/** Hàm thu thập `s7-golive` tại commit nội dung của cổng 7. */
export const goliveCollector: Collector = async ({ repo, contentCommit, head }) => {
  // Trạng thái (REL, kết quả đo, quét, diễn tập, môi trường, hồ sơ ký cổng 8, DEF) đọc ở đầu nhánh;
  // tài liệu đọc ở commit nội dung (CR-016).
  const state = head ?? contentCommit;
  const project = await readProject(repo, state);
  if (!project.ok) return project;
  const p = project.value.value;
  const read = await readS7Data(repo, state);
  if (!read.ok) return read;
  const envs = await readEnvironments(repo, state);
  if (!envs.ok) return envs;
  const inputs = await readGateInputs(repo, state, p);
  if (!inputs.ok) return inputs;
  const g8 = gateStates(inputs.value).find((s) => s.gate === 8)?.status;
  const deferred = await deferredDefects(repo, state);
  if (!deferred.ok) return deferred;
  const lang = p.sourceLanguage;
  const docs = await textsUnder(repo, contentCommit, ['docs/SRS', TSD_DIR, RELEASE_DIR]);
  if (!docs.ok) return docs;
  const src = (dir: string) =>
    docs.value.filter((f) => f.path.startsWith(`${dir}/`) && f.path.endsWith(`.${lang}.md`));
  const threats = src(TSD_DIR).flatMap((f) => readThreatRows(f.path, f.text));
  const mit = parseMitigations(docs.value.find((f) => f.path === MITIGATIONS_FILE)?.text);
  if (!mit.ok) return mit;
  const infra = docs.value.find((f) => f.path === infraDocPath(lang));
  const code = docs.value.filter((f) => f.path.startsWith(`${INFRA_DIR}/`));
  return ok({
    data: read.value.data,
    environments: envs.value,
    project: { code: p.code, name: p.name },
    gate8Signed: g8 === 'signed',
    deferredDefects: deferred.value,
    perfNfrs: perfNfrsOf(src('docs/SRS').map((f) => f.text)),
    threats,
    mitigations: mit.value,
    infraDiffs: compareInfra(
      src(TSD_DIR).map((f) => f.text),
      infra,
      code,
    ),
  } satisfies GoliveCollected);
};

/** Hàm thu thập `secrets-release` (CHK-S7-08): bộ mẫu có sẵn và Gitleaks khi dự án cấu hình. */
export const secretsCollector: Collector = async ({ repo, contentCommit }) => {
  const release = await textsUnder(repo, contentCommit, [RELEASE_DIR]);
  if (!release.ok) return release;
  const tools = await readToolConfigs(repo, contentCommit);
  if (!tools.ok) return tools;
  const hits = uniqueHits([
    ...scanSecrets(release.value),
    ...(await gitleaksHits(repo.root, tools.value)),
  ]);
  return ok({ hits } satisfies SecretsCollected);
};

const v = (message: string, code?: string, docId?: string, line?: number): Violation => ({
  kind: 'rule',
  ...(docId === undefined ? {} : { docId }),
  ...(line === undefined ? {} : { line }),
  ...(code === undefined ? {} : { code }),
  message,
});

const one = (code: string, kind: 'block' | 'flag' | 'stat') => ({
  code,
  kind: () => kind,
  gates: [7] as const,
});

const NO_REL = 'chưa có REL ở trạng thái Dự kiến (bản build nộp vào cổng là bản build của REL đó)';

/** CHK cần bản build nộp vào cổng: chưa có REL Dự kiến thì một vi phạm. */
function withRelease(
  code: string,
  run: (g: GoliveCollected, rel: Release, snap: GateSnapshot) => Violation[],
): CheckDefinition {
  return {
    ...one(code, 'block'),
    needs: [S7_GOLIVE_KIND],
    run: (snap) => {
      const g = goliveOf(snap);
      const rel = submittedRelease(g.data.releases);
      return { violations: rel === undefined ? [v(NO_REL)] : run(g, rel, snap) };
    },
  };
}

/** NFR hiệu năng phải đo (CHK-S7-01). */
const perfNfrs = (g: GoliveCollected): string[] =>
  [...new Set([...g.data.scenarios.map((s) => s.nfr), ...g.perfNfrs])].sort();

const chk01 = withRelease('CHK-S7-01', (g, rel) => {
  const out: Violation[] = [];
  for (const nfr of perfNfrs(g)) {
    if (!g.data.scenarios.some((s) => s.nfr === nfr))
      out.push(v(`${nfr}: chưa có kịch bản tải trong scenarios.yaml`, nfr));
    else if (!g.data.perf.some((p) => p.nfr === nfr && p.build === rel.build))
      out.push(v(`${nfr}: chưa có kết quả đo trên bản build ${rel.build}`, nfr));
  }
  return out;
});

const chk02 = withRelease('CHK-S7-02', (g, rel) => {
  const out: Violation[] = [];
  for (const nfr of perfNfrs(g)) {
    const last = g.data.perf
      .filter((p) => p.nfr === nfr && p.build === rel.build)
      .sort((a, b) => a.at.localeCompare(b.at))
      .at(-1);
    if (last !== undefined && !last.passed)
      out.push(
        v(
          `${nfr}: lần đo gần nhất trên bản build ${rel.build} không đạt (${last.metric} = ${last.measured}, ngưỡng ${last.comparator} ${last.threshold})`,
          nfr,
          s7Path.perf(rel.build),
        ),
      );
  }
  return out;
});

/** CHK-S7-03 (chặn): mọi lần quét đã chạy tuân thủ văn bản cho phép. */
const chk03: CheckDefinition = {
  ...one('CHK-S7-03', 'block'),
  needs: [S7_GOLIVE_KIND],
  run: (snap) => {
    const g = goliveOf(snap);
    const out: Violation[] = [];
    for (const s of g.data.scans) {
      if (s.outcome === 'refused' || s.startedAt === undefined) continue;
      const where = s7Path.scan(s.id);
      const p = g.data.permits.find((x) => x.id === s.permit);
      if (p === undefined) {
        out.push(v(`Lần quét số ${s.id}: không có văn bản cho phép`, undefined, where));
        continue;
      }
      for (const [label, at] of [
        ['bắt đầu', s.startedAt],
        ['kết thúc', s.endedAt ?? s.startedAt],
      ] as const)
        if (permitValidity(p, new Date(at)) !== 'valid')
          out.push(
            v(
              `Lần quét số ${s.id}: văn bản số ${p.id} hết hiệu lực lúc ${label} (${at})`,
              undefined,
              where,
            ),
          );
      const host = hostOf(s.address) ?? '';
      if (!inScope(host, p.addresses))
        out.push(
          v(`Lần quét số ${s.id}: ${s.address} ngoài phạm vi văn bản số ${p.id}`, undefined, where),
        );
      if (looksProduction(host, g.environments) && !p.includesProduction)
        out.push(
          v(
            `Lần quét số ${s.id}: địa chỉ production mà văn bản số ${p.id} không cho phép`,
            undefined,
            where,
          ),
        );
    }
    return { violations: out };
  },
};

const OPEN = new Set(['new', 'in_progress']);

const chk04 = withRelease('CHK-S7-04', (g, rel) =>
  g.data.findings
    .filter(
      (f) =>
        (f.level === 'high' || f.level === 'critical') &&
        OPEN.has(f.status) &&
        f.build === rel.build,
    )
    .map((f) =>
      v(
        `Phát hiện số ${f.id} mức ${f.level} đang ${f.status}: ${f.description}`,
        undefined,
        s7Path.finding(f.id),
      ),
    ),
);

const chk05 = withRelease('CHK-S7-05', (g, rel) =>
  g.data.drills.some((d) => d.passed && d.build === rel.build)
    ? []
    : [v(`Chưa có biên bản diễn tập rollback đạt trên bản build ${rel.build}`)],
);

const chk06 = withRelease('CHK-S7-06', (g, rel) => {
  const stored = g.data.checklists.find((c) => c.rel === rel.code)?.items ?? [];
  return checklistOf(stored, g.gate8Signed)
    .filter((i) => !i.done)
    .map((i) =>
      v(
        i.key === 'ops_docs'
          ? `${rel.code}: mục ops_docs chưa Hoàn thành (cổng 8 chưa Đã ký)`
          : `${rel.code}: mục ${i.key} chưa Hoàn thành`,
        undefined,
        s7Path.checklist(rel.code),
      ),
    );
});

const chk07 = withRelease('CHK-S7-07', (g, rel, snap) => {
  const pack = g.data.evidence.find((e) => e.rel === rel.code);
  if (pack === undefined) return [v(`${rel.code}: chưa lập gói bằng chứng`)];
  const out = pack.components
    .filter((c) => !c.present)
    .map((c) =>
      v(
        `${rel.code}: gói bằng chứng thiếu thành phần ${c.key}`,
        undefined,
        s7Path.evidence(rel.code),
      ),
    );
  if (pack.components.length !== 9)
    out.push(v(`${rel.code}: gói bằng chứng có ${pack.components.length}/9 thành phần`));
  if (pack.commit !== snap.contentCommit)
    out.push(
      v(
        `${rel.code}: gói lập ở commit ${pack.commit.slice(0, 7)}, khác commit nội dung ${snap.contentCommit.slice(0, 7)}; hãy lập lại gói`,
        undefined,
        s7Path.evidence(rel.code),
      ),
    );
  return out;
});

/** CHK-S7-08 (chặn): không có bí mật trong `docs/RELEASE/`. */
const chk08: CheckDefinition = {
  ...one('CHK-S7-08', 'block'),
  needs: [SECRETS_RELEASE_KIND],
  run: (snap) => {
    const s = secretsOf(snap);
    if (s === undefined) return { violations: [v('chưa có dữ liệu secrets-release')] };
    return {
      violations: s.hits.map((h) =>
        v(`Có thể có thông tin bí mật (${h.rule})`, undefined, h.file, h.line),
      ),
    };
  },
};

const chk09: CheckDefinition = {
  ...one('CHK-S7-09', 'flag'),
  needs: [S7_GOLIVE_KIND],
  run: (snap) => ({ violations: goliveOf(snap).infraDiffs }),
};

const chk10: CheckDefinition = {
  ...one('CHK-S7-10', 'flag'),
  needs: [S7_GOLIVE_KIND],
  run: (snap) => {
    const g = goliveOf(snap);
    const why = {
      missing: 'chưa có dòng trong mitigations.yaml',
      no_result: 'chưa có kết quả kiểm chứng',
      no_verifier: 'kiểm chứng bằng mô tả chưa có người xác nhận',
    };
    return {
      violations: mitigationGaps(g.threats, g.mitigations).map((x) =>
        v(
          `Mối đe dọa STT ${x.threat.no} (${x.threat.threat}): ${why[x.reason]}`,
          undefined,
          x.threat.file,
          x.threat.line,
        ),
      ),
    };
  },
};

const chk11: CheckDefinition = {
  ...one('CHK-S7-11', 'flag'),
  needs: [S7_GOLIVE_KIND],
  run: (snap) => {
    const g = goliveOf(snap);
    const rel = submittedRelease(g.data.releases);
    const out = g.data.findings
      .filter(
        (f) =>
          f.level === 'medium' &&
          OPEN.has(f.status) &&
          (rel === undefined || f.build === rel.build),
      )
      .map((f) =>
        v(
          `Phát hiện số ${f.id} mức medium đang ${f.status}: ${f.description}`,
          undefined,
          s7Path.finding(f.id),
        ),
      );
    for (const d of g.deferredDefects) out.push(v(`${d}: DEF ở trạng thái Hoãn`, d));
    return { violations: out };
  },
};

/** Văn bản thống kê của CHK-S7-12. Hàm thuần. */
export function goliveStatsText(g: GoliveCollected): string {
  const rel = submittedRelease(g.data.releases);
  const build = rel?.build;
  const nfrs = perfNfrs(g);
  const measured = nfrs.filter((n) => g.data.perf.some((p) => p.nfr === n && p.build === build));
  const passed = measured.filter(
    (n) =>
      g.data.perf
        .filter((p) => p.nfr === n && p.build === build)
        .sort((a, b) => a.at.localeCompare(b.at))
        .at(-1)?.passed === true,
  );
  const refused = g.data.scans.filter((s) => s.outcome === 'refused').length;
  const count = <K extends string>(
    keys: readonly K[],
    pick: (f: S7Data['findings'][number]) => K,
  ) =>
    keys
      .map((k) => [k, g.data.findings.filter((f) => pick(f) === k).length] as const)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${k} ${n}`)
      .join(', ') || '(không có)';
  const drill = [...g.data.drills].reverse().find((d) => d.build === build);
  return (
    `bản build ${build ?? '(chưa có REL Dự kiến)'}; NFR hiệu năng ${nfrs.length}, đã đo ${measured.length}, đạt ${passed.length}; ` +
    `lần quét ${g.data.scans.length - refused}, lần từ chối ${refused}; ` +
    `phát hiện ${g.data.findings.length}, theo mức: ${count(FINDING_LEVELS, (f) => f.level)}; ` +
    `theo trạng thái: ${count(FINDING_STATUSES, (f) => f.status)}; ` +
    `diễn tập rollback: ${drill === undefined ? 'chưa có' : `${drill.actualMinutes} phút, ${drill.passed ? 'đạt' : 'không đạt'}`}`
  );
}

const chk12: CheckDefinition = {
  ...one('CHK-S7-12', 'stat'),
  needs: [S7_GOLIVE_KIND],
  run: (snap) => ({ violations: [], value: goliveStatsText(goliveOf(snap)) }),
};

/** 12 CHK-S7 của cổng 7. */
export const S7_CHECKS: readonly CheckDefinition[] = [
  chk01,
  chk02,
  chk03,
  chk04,
  chk05,
  chk06,
  chk07,
  chk08,
  chk09,
  chk10,
  chk11,
  chk12,
];
