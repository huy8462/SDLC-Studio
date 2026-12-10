/**
 * Kiểm tra CHK-S8 của cổng 8 (mục 8 của DDD-08; BR-S8-21, BR-S8-22, BR-S8-25, BR-S8-26; TSK-174).
 *
 * Hàm thu thập `s8-docs` đọc tại commit nội dung: độ phủ hướng dẫn sử dụng, mục OPS kèm trạng thái chạy
 * thử, cảnh báo, các mục cấp 2 của tài liệu vận hành, REL gần nhất (phiên bản lớn nhất) cùng danh sách
 * đã đổi, ảnh, bước lỗi, mã thiếu của release notes theo ngôn ngữ và mục cần cập nhật.
 *
 * | Mã | Loại | Kiểm |
 * |---|---|---|
 * | 01 | Chặn | `missingScreens` rỗng |
 * | 02 | Chặn | `missingErrors` rỗng |
 * | 03 | Chặn | Mỗi cảnh báo có `ops` là mã OPS tồn tại và mục đó có ít nhất một bước |
 * | 04 | Chặn | REL gần nhất: mỗi bước có ảnh của mục UG dẫn tới SCR đã đổi có đủ ảnh mỗi ngôn ngữ trên bản build của REL, tệp ảnh có, không còn bước lỗi |
 * | 05 | Chặn | Mỗi mục OPS loại thao tác có kết quả chạy thử còn hiệu lực |
 * | 06 | Chặn | REL gần nhất: release notes mỗi ngôn ngữ nêu đủ FR, DEF |
 * | 07 | Chặn | Tài liệu vận hành đủ 8 mục cấp 2, mỗi mục có nội dung khác chữ mẫu |
 * | 08 | Gắn cờ | Tác tử review: mục UG mô tả hành vi không FR nào nêu (ở đây đếm số mục UG) |
 * | 09 | Gắn cờ | Tác tử review: bước không khớp ảnh (ở đây đếm số bước có ảnh) |
 * | 10 | Thống kê | Mục OPS theo loại, chạy thử còn hiệu lực, mục UG, ảnh theo ngôn ngữ, mục cần cập nhật theo trạng thái |
 */
import type { CheckDefinition, Collector, GateSnapshot } from '@sdlc-studio/core/gate';
import { listFiles } from '@sdlc-studio/core/git';
import { compileSchema, ok } from '@sdlc-studio/core/kernel';
import { readProject } from '@sdlc-studio/core/project';
import { repoPathOf } from '@sdlc-studio/core/publish';
import type { Violation } from '@sdlc-studio/core/trace';
import { compareRel, readReleases, textsUnder, type Release } from './s7-data.js';

import {
  LANGUAGES,
  OPS_PARTS,
  type Alert,
  type CaptureStepFailure,
  type GuideShot,
  type UpdateItem,
} from './model.js';
import { isOpsDoc, ofLanguage, parseOpsItems, type OpsItem } from './ops.js';
import { releaseNotesGaps } from './release-notes.js';
import { readS8Data, s8Path, UG_DIR } from './store.js';
import { partHeadings } from './text.js';
import { trialState } from './trials.js';
import { readUgSources, ugCoverage, type UgCoverage, type UgItem } from './ug.js';

export const S8_DOCS_KIND = 's8-docs';

export interface OpsDocParts {
  readonly file: string;
  /** Mục cấp 2 thiếu hoặc chỉ có chữ mẫu, theo tên của FR-S8-01. */
  readonly missing: readonly string[];
  readonly sampleOnly: readonly string[];
}

export interface S8Collected {
  readonly coverage: UgCoverage;
  readonly ops: readonly OpsItem[];
  readonly alerts: readonly Alert[];
  readonly opsDocs: readonly OpsDocParts[];
  readonly ugItems: readonly UgItem[];
  readonly languages: readonly string[];
  /** REL gần nhất (phiên bản lớn nhất); không có REL thì `undefined`. */
  readonly release?: Release;
  /** REL gần nhất là REL đầu tiên (mọi SCR coi là đã đổi). */
  readonly firstRelease: boolean;
  readonly updates: readonly UpdateItem[];
  readonly screenshots: readonly GuideShot[];
  readonly failures: readonly CaptureStepFailure[];
  /** Tệp ảnh có trong repo (đường dẫn trong repo). */
  readonly imageFiles: readonly string[];
  /** Mã thiếu của release notes REL gần nhất theo ngôn ngữ; tệp chưa có thì `null`. */
  readonly releaseNotes: Readonly<Record<string, readonly string[] | null>>;
}

const arr = { type: 'array' } as const;
const validateCollected = compileSchema<S8Collected>({
  type: 'object',
  required: [
    'coverage',
    'ops',
    'alerts',
    'opsDocs',
    'ugItems',
    'languages',
    'firstRelease',
    'updates',
    'screenshots',
    'failures',
    'imageFiles',
    'releaseNotes',
  ],
  properties: {
    coverage: {
      type: 'object',
      required: ['missingScreens', 'missingErrors', 'errorHelp', 'itemIssues'],
      properties: { missingScreens: arr, missingErrors: arr, errorHelp: arr, itemIssues: arr },
    },
    ops: arr,
    alerts: arr,
    opsDocs: arr,
    ugItems: arr,
    languages: arr,
    release: { type: 'object' },
    firstRelease: { type: 'boolean' },
    updates: arr,
    screenshots: arr,
    failures: arr,
    imageFiles: arr,
    releaseNotes: { type: 'object' },
  },
});

/** Dữ liệu `s8-docs` của ảnh chụp; chưa thu thì `undefined`. */
export function s8Of(snap: GateSnapshot): S8Collected | undefined {
  const raw = snap.collected.get(S8_DOCS_KIND)?.result;
  if (raw === undefined) return undefined;
  const r = validateCollected(raw, {});
  if (!r.ok)
    throw new Error(`${S8_DOCS_KIND}: ${String(r.error.params['reason'] ?? r.error.code)}`);
  return r.value;
}

const norm = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim();
const SAMPLE = /^>\s*(hướng dẫn|guidance)\b/i;

/** Mục cấp 2 thiếu hoặc chỉ có chữ mẫu của một tài liệu vận hành (CHK-S8-07). Hàm thuần. */
export function opsDocParts(file: string, text: string): OpsDocParts {
  const heads = partHeadings(text);
  const lines = text.split('\n');
  const missing: string[] = [];
  const sampleOnly: string[] = [];
  OPS_PARTS.forEach((p) => {
    const at = heads.findIndex((h) => norm(h.title) === norm(p.vi) || norm(h.title) === norm(p.en));
    const h = heads[at];
    if (h === undefined) {
      missing.push(p.vi);
      return;
    }
    const end = heads[at + 1]?.line ?? lines.length + 1;
    const body = lines
      .slice(h.line, end - 1)
      .map((l) => l.trim())
      .filter((l) => l !== '' && !/^<!--/.test(l));
    // Dòng tiếp nối của khối chữ mẫu (bắt đầu bằng `>` sau dòng "Hướng dẫn") cũng là chữ mẫu.
    let inSample = false;
    const real = body.filter((l) => {
      if (SAMPLE.test(l)) {
        inSample = true;
        return false;
      }
      if (inSample && l.startsWith('>')) return false;
      inSample = false;
      return !/hướng dẫn:/i.test(l);
    });
    if (real.length === 0) sampleOnly.push(p.vi);
  });
  return { file, missing, sampleOnly };
}

/** Hàm thu thập `s8-docs` tại commit nội dung của cổng 8. */
export const s8Collector: Collector = async ({ repo, contentCommit, head }) => {
  // Trạng thái (cảnh báo, chạy thử, ảnh, mục cần cập nhật, REL) đọc ở đầu nhánh; tài liệu ở commit nội
  // dung (CR-016).
  const state = head ?? contentCommit;
  const project = await readProject(repo, state);
  if (!project.ok) return project;
  const p = project.value.value;
  const lang = p.sourceLanguage;
  const ug = await readUgSources(repo, contentCommit, lang, p.currentPhase ?? 99);
  if (!ug.ok) return ug;
  const s8 = await readS8Data(repo, state);
  if (!s8.ok) return s8;
  const s7 = await readReleases(repo, state);
  if (!s7.ok) return s7;
  const docs = await textsUnder(repo, contentCommit, ['docs/OPS']);
  if (!docs.ok) return docs;
  const opsFiles = ofLanguage(
    docs.value.filter((f) => isOpsDoc(f.path)),
    lang,
  );
  const ops = opsFiles
    .flatMap((f) => parseOpsItems(f.path, f.text))
    .map((i) =>
      i.kind === 'operation'
        ? { ...i, trialState: trialState(s8.value.data.trials, i.code, i.hash) }
        : i,
    );
  const releases = [...s7.value].sort((a, b) => compareRel(a.code, b.code));
  const release = releases.at(-1);
  const releaseNotes: Record<string, string[] | null> = {};
  if (release)
    for (const l of LANGUAGES) {
      const f = docs.value.find((x) => x.path === s8Path.releaseNotes(release.code, l));
      releaseNotes[l] = f === undefined ? null : releaseNotesGaps(f.text, release);
    }
  const images = await listFiles(repo, contentCommit, [`${UG_DIR}/images`]);
  if (!images.ok) return images;
  return ok({
    coverage: ugCoverage(ug.value.items, ug.value.help, ug.value.srs),
    ops,
    alerts: s8.value.data.alerts,
    opsDocs: opsFiles.map((f) => opsDocParts(f.path, f.text)),
    ugItems: ug.value.items,
    languages: [...LANGUAGES],
    ...(release ? { release } : {}),
    firstRelease: releases.length <= 1,
    updates: release
      ? (s8.value.data.updates.find((u) => u.rel === release.code)?.items ?? [])
      : [],
    screenshots: s8.value.data.screenshots,
    failures: s8.value.data.failures,
    imageFiles: images.value.map((f) => f.path),
    releaseNotes,
  } satisfies S8Collected);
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
  gates: [8] as const,
  needs: [S8_DOCS_KIND],
});

const NO_DATA = 'chưa có dữ liệu s8-docs';

function withData(
  code: string,
  kind: 'block' | 'flag' | 'stat',
  run: (c: S8Collected) => { violations: Violation[]; value?: string },
): CheckDefinition {
  return {
    ...one(code, kind),
    run: (snap) => {
      const c = s8Of(snap);
      return c === undefined ? { violations: [v(NO_DATA)] } : run(c);
    },
  };
}

const chk01 = withData('CHK-S8-01', 'block', (c) => ({
  violations: c.coverage.missingScreens.map((s) =>
    v(`${s}: chưa có mục UG nào có bước dẫn tới`, s),
  ),
}));

const chk02 = withData('CHK-S8-02', 'block', (c) => ({
  violations: c.coverage.missingErrors.map((e) =>
    v(`${e}: chưa có dòng xử lý lỗi đủ nguyên nhân và cách xử lý trong hướng dẫn`, e),
  ),
}));

const chk03 = withData('CHK-S8-03', 'block', (c) => ({
  violations: c.alerts.flatMap((a) => {
    if (a.ops === undefined) return [v(`Cảnh báo ${a.name}: chưa gắn mục OPS xử lý`)];
    const item = c.ops.find((o) => o.code === a.ops);
    if (item === undefined)
      return [v(`Cảnh báo ${a.name}: ${a.ops} không có trong tài liệu vận hành`, a.ops)];
    return item.steps.length === 0
      ? [v(`Cảnh báo ${a.name}: ${a.ops} chưa có bước nào`, a.ops, item.file, item.line)]
      : [];
  }),
}));

/** Bước có ảnh cần kiểm ở CHK-S8-04 (BR-S8-22, BR-S8-26). Hàm thuần. */
export function stepsNeedingShots(
  c: S8Collected,
): { item: UgItem; step: UgItem['steps'][number] }[] {
  const changed = new Set(c.updates.flatMap((u) => u.cause).filter((x) => x.startsWith('SCR-')));
  return c.ugItems.flatMap((item) =>
    item.steps
      .filter(
        (s) => s.image !== undefined && (c.firstRelease || s.scrs.some((x) => changed.has(x))),
      )
      .map((step) => ({ item, step })),
  );
}

const chk04 = withData('CHK-S8-04', 'block', (c) => {
  const rel = c.release;
  if (rel === undefined) return { violations: [] };
  const out: Violation[] = [];
  const files = new Set(c.imageFiles);
  for (const { item, step } of stepsNeedingShots(c)) {
    const at = `${item.code} bước ${step.no}`;
    for (const l of c.languages)
      if (
        !c.screenshots.some(
          (s) =>
            s.ug === item.code && s.step === step.no && s.uiLanguage === l && s.build === rel.build,
        )
      )
        out.push(
          v(
            `${at}: thiếu ảnh ngôn ngữ ${l} trên bản build ${rel.build}`,
            step.scrs[0],
            item.file,
            step.line,
          ),
        );
    if (step.image !== undefined && !files.has(repoPathOf(item.file, step.image)))
      out.push(v(`${at}: tệp ảnh ${step.image} không có`, step.scrs[0], item.file, step.line));
    for (const f of c.failures.filter(
      (x) => x.ug === item.code && x.step === step.no && x.build === rel.build,
    ))
      out.push(
        v(
          `${at}: không chụp được ở ngôn ngữ ${f.uiLanguage} (${f.error})`,
          step.scrs[0],
          item.file,
          step.line,
        ),
      );
  }
  return { violations: out };
});

const chk05 = withData('CHK-S8-05', 'block', (c) => ({
  violations: c.ops
    .filter((o) => o.kind === 'operation' && o.trialState !== 'passed')
    .map((o) =>
      v(
        o.trialState === 'rerun_needed'
          ? `${o.code}: nội dung đã đổi sau lần chạy thử đạt (đã lệch mã băm), cần chạy thử lại`
          : o.trialState === 'failed'
            ? `${o.code}: lần chạy thử gần nhất không đạt`
            : `${o.code}: chưa chạy thử`,
        o.code,
        o.file,
        o.line,
      ),
    ),
}));

const chk06 = withData('CHK-S8-06', 'block', (c) => {
  const rel = c.release;
  if (rel === undefined) return { violations: [] };
  const out: Violation[] = [];
  for (const l of c.languages) {
    const gaps = c.releaseNotes[l];
    const file = s8Path.releaseNotes(rel.code, l);
    if (gaps === null || gaps === undefined)
      out.push(v(`${rel.code}: chưa có release notes ngôn ngữ ${l}`, rel.code, file));
    else
      for (const g of gaps) out.push(v(`${rel.code} (${l}): release notes chưa nêu ${g}`, g, file));
  }
  return { violations: out };
});

const chk07 = withData('CHK-S8-07', 'block', (c) => {
  if (c.opsDocs.length === 0)
    return { violations: [v(`Chưa có tài liệu vận hành trong ${'docs/OPS'}`)] };
  return {
    violations: c.opsDocs.flatMap((d) => [
      ...d.missing.map((m) => v(`Thiếu mục "${m}"`, undefined, d.file)),
      ...d.sampleOnly.map((m) => v(`Mục "${m}" chỉ có chữ mẫu`, undefined, d.file)),
    ]),
  };
});

const chk08 = withData('CHK-S8-08', 'flag', (c) => ({
  violations: [],
  value: String(c.ugItems.length),
}));

const chk09 = withData('CHK-S8-09', 'flag', (c) => ({
  violations: [],
  value: String(
    c.ugItems.reduce((n, i) => n + i.steps.filter((s) => s.image !== undefined).length, 0),
  ),
}));

/** Văn bản thống kê của CHK-S8-10. Hàm thuần. */
export function s8StatsText(c: S8Collected): string {
  const op = c.ops.filter((o) => o.kind === 'operation');
  const valid = op.filter((o) => o.trialState === 'passed').length;
  const byLang = c.languages
    .map(
      (l) =>
        `${l} ${c.screenshots.filter((s) => s.uiLanguage === l && (!c.release || s.rel === c.release.code)).length}`,
    )
    .join(', ');
  const st = (k: string) => c.updates.filter((u) => u.status === k).length;
  return (
    `mục OPS: thao tác ${op.length}, tham khảo ${c.ops.length - op.length}; chạy thử còn hiệu lực ${valid}; ` +
    `mục UG ${c.ugItems.length}; ảnh theo ngôn ngữ: ${byLang}; ` +
    `mục cần cập nhật: chờ ${st('pending')}, đã cập nhật ${st('updated')}, không cần đổi ${st('no_change')}`
  );
}

const chk10 = withData('CHK-S8-10', 'stat', (c) => ({ violations: [], value: s8StatsText(c) }));

/** 10 CHK-S8 của cổng 8. */
export const S8_CHECKS: readonly CheckDefinition[] = [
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
];
