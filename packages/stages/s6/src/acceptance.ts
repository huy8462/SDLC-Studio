/**
 * Biên bản nghiệm thu (mục 5.6, 8 của DDD-06; FR-S6-15, FR-S6-16; BR-S6-03, BR-S6-06; TSK-137).
 *
 * `composeAcceptanceReport(build)` sinh tệp `docs/TEST/bien-ban-nghiem-thu.<ngôn ngữ gốc>.md` (template
 * `acceptance@1`, `build` ở phần đầu YAML) từ dữ liệu, không qua tác tử, trong một commit
 * `s6.acceptance.compose`. Năm mục: phạm vi (đợt, UC, FR, tỷ lệ đạt SIT, số lỗi lọt); bản build (các đợt
 * SIT trên bản build); kết quả theo UC (từ `UatResult`); DEF còn mở và quyết định (mọi DEF chưa Đã
 * đóng, kể cả Hoãn, BR-S6-06); kết luận để trống cho người ký điền (chỉ có một chú thích, nên CHK-S6-07
 * báo thiếu cho tới khi điền). Còn DEF mức Nghiêm trọng hoặc Cao chưa đóng: ERR-S6-02, trừ DEF Hoãn
 * có lý do và người quyết định (BR-S6-06; DEF-P4-015).
 *
 * Lập lại khi tệp đã có: giữ mã, phiên bản và bảng ghi nhận thay đổi của tệp, thay phần còn lại. Tài
 * liệu Đã ký: ERR-DOC-03.
 */
import { Buffer } from 'node:buffer';

import { parseDocument, type Document } from '@sdlc-studio/core/docstore';
import { commit, headCommit, readBlobs, listFiles } from '@sdlc-studio/core/git';
import { err, ok, stringifyYaml, timestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  listProjectDocuments,
  statusResolver,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { isBlocking, leakedDefects } from './defects.js';
import { BUILD_PATTERN, type Defect, type TestRun, type UatResult } from './exec-model.js';
import { readS6Exec, runCode } from './exec-store.js';
import { passRate } from './outcome.js';
import type { TestCase } from './rules.js';
import { testCasesAt } from './routes.js';
import { executionOpen } from './sit.js';
import { uatScriptsAt, type UatScript } from './uat.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;
type Lang = 'vi' | 'en';

const BUILD = new RegExp(BUILD_PATTERN);
export const ACCEPTANCE_TEMPLATE = 'acceptance@1';
export const ACCEPTANCE_ID = 'TEST-NGHIEM-THU';
export const acceptancePath = (lang: Lang): string => `docs/TEST/bien-ban-nghiem-thu.${lang}.md`;
/** Tệp biên bản nghiệm thu (mọi ngôn ngữ). */
export const ACCEPTANCE_DOC = /^docs\/TEST\/bien-ban-nghiem-thu\.(vi|en)\.md$/;

const L = {
  vi: {
    title: 'Biên bản nghiệm thu',
    changelog: 'Bảng ghi nhận thay đổi',
    changelogHead:
      '| Phiên bản cũ | Ngày thay đổi | Vị trí thay đổi | Mô tả thay đổi | Lý do thay đổi | Phiên bản mới |',
    first: (date: string, build: string) =>
      `| (chưa có) | ${date} | Toàn bộ | Lập từ kết quả SIT và UAT | Nghiệm thu bản build ${build} | 0.1 |`,
    s: [
      '1. Phạm vi',
      '2. Bản build',
      '3. Kết quả theo UC',
      '4. DEF còn mở và quyết định',
      '5. Kết luận',
    ],
    phase: (n: number) => `Đợt: pha ${n}.`,
    ucs: 'UC',
    frs: 'FR',
    none: '(không có)',
    rate: (r: string, pass: number, total: number) =>
      `Tỷ lệ đạt SIT trên bản build: ${r} (${pass} trên ${total} TC đã chạy).`,
    noRate: 'Tỷ lệ đạt SIT trên bản build: chưa có TC nào đã chạy.',
    leaks: (n: number, codes: string) => `Số lỗi lọt từ SIT sang UAT: ${n}${codes}.`,
    build: (b: string) => `Bản build nghiệm thu: \`${b}\`.`,
    runsHead: '| Đợt | Môi trường | Người chạy | Bắt đầu | Kết thúc | Số TC |',
    noRuns: 'Chưa có đợt chạy SIT nào trên bản build này.',
    ucHead: '| UC | Kịch bản | Số bước | Đạt | Không đạt | Chưa ghi | Người ghi |',
    noUc: 'Chưa có kịch bản UAT.',
    defHead: '| Mã | Mức | Trạng thái | Yêu cầu | Quyết định |',
    noDef: 'Không có DEF còn mở.',
    conclusion: '<!-- Người ký cổng 6 điền kết luận nghiệm thu ở đây. -->',
    decided: (reason: string, by: string) => `${reason} (${by})`,
    outOfScope: (cr: string) => `ngoài yêu cầu, ${cr}`,
  },
  en: {
    title: 'Acceptance record',
    changelog: 'Change log',
    changelogHead: '| Old version | Date | Location | Description | Reason | New version |',
    first: (date: string, build: string) =>
      `| (none) | ${date} | Whole document | Composed from SIT and UAT results | Acceptance of build ${build} | 0.1 |`,
    s: [
      '1. Scope',
      '2. Build',
      '3. Results by UC',
      '4. Open defects and decisions',
      '5. Conclusion',
    ],
    phase: (n: number) => `Iteration: phase ${n}.`,
    ucs: 'UC',
    frs: 'FR',
    none: '(none)',
    rate: (r: string, pass: number, total: number) =>
      `SIT pass rate on the build: ${r} (${pass} of ${total} TCs run).`,
    noRate: 'SIT pass rate on the build: no TC has run.',
    leaks: (n: number, codes: string) => `Defects leaked from SIT to UAT: ${n}${codes}.`,
    build: (b: string) => `Build under acceptance: \`${b}\`.`,
    runsHead: '| Run | Environment | Run by | Started | Ended | TCs |',
    noRuns: 'No SIT run on this build yet.',
    ucHead: '| UC | Script | Steps | Pass | Fail | Not recorded | Recorded by |',
    noUc: 'No UAT script yet.',
    defHead: '| Code | Severity | Status | Requirement | Decision |',
    noDef: 'No open defect.',
    conclusion: '<!-- The gate 6 signer writes the acceptance conclusion here. -->',
    decided: (reason: string, by: string) => `${reason} (${by})`,
    outOfScope: (cr: string) => `out of scope, ${cr}`,
  },
} as const;

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

/** `dd/MM/yyyy` theo giờ UTC của thời điểm. */
const dateOf = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export interface AcceptanceInput {
  readonly lang: Lang;
  readonly build: string;
  readonly phase: number;
  readonly date: string;
  readonly runs: readonly TestRun[];
  readonly defects: readonly Defect[];
  readonly uat: readonly UatResult[];
  readonly scripts: readonly UatScript[];
  readonly tcs: readonly Pick<TestCase, 'code' | 'sources'>[];
  /** Phần đầu YAML và bảng ghi nhận thay đổi của tệp đã có, để giữ khi lập lại. */
  readonly previous?: { readonly version: string; readonly changelog?: string };
}

/** Văn bản biên bản nghiệm thu. Hàm thuần. */
export function acceptanceText(input: AcceptanceInput): string {
  const t = L[input.lang];
  const { build } = input;
  const rate = passRate(input.runs, build);
  const total = rate.pass + rate.fail + rate.flaky;
  const leaked = leakedDefects(input.defects, input.runs, input.tcs);
  const frs = [...new Set(input.scripts.flatMap((s) => s.steps.flatMap((x) => x.frs)))].sort();
  const runs = input.runs.filter((r) => r.build === build);
  const open = input.defects.filter((d) => d.status !== 'closed');
  const meta = {
    sdlc: 1,
    id: ACCEPTANCE_ID,
    type: 'TEST',
    stage: 6,
    title: t.title,
    language: input.lang,
    version: input.previous?.version ?? '0.1',
    template: ACCEPTANCE_TEMPLATE,
    build,
  };
  const changelog =
    input.previous?.changelog ??
    [
      `## ${t.changelog}`,
      '',
      '<!-- sdlc:changelog -->',
      t.changelogHead,
      '|---|---|---|---|---|---|',
      t.first(input.date, build),
    ].join('\n');
  const ucRows = input.scripts.map((s) => {
    const r = input.uat.find((u) => u.uc === s.uc && u.build === build);
    const pass = r?.steps.filter((x) => x.outcome === 'pass').length ?? 0;
    const fail = r?.steps.filter((x) => x.outcome === 'fail').length ?? 0;
    return `| ${s.uc} | ${cell(s.title)} | ${s.steps.length} | ${pass} | ${fail} | ${
      s.steps.length - pass - fail
    } | ${r?.recordedBy ?? ''} |`;
  });
  const defRows = open.map((d) => {
    const req =
      d.outOfScope && d.crCode !== undefined ? t.outOfScope(d.crCode) : (d.requirement ?? '');
    const decision =
      d.decisionReason !== undefined ? t.decided(cell(d.decisionReason), d.decidedBy ?? '') : '';
    return `| ${d.code} | ${d.severity} | ${d.status} | ${req} | ${decision} |`;
  });
  const rateText =
    rate.rate === undefined
      ? t.noRate
      : t.rate(
          `${input.lang === 'vi' ? rate.rate.toFixed(1).replace('.', ',') : rate.rate.toFixed(1)} %`,
          rate.pass,
          total,
        );
  const lines = [
    '---',
    stringifyYaml(meta).trimEnd(),
    '---',
    `# ${t.title}`,
    '',
    changelog.trimEnd(),
    '',
    `## ${t.s[0]}`,
    '',
    t.phase(input.phase),
    '',
    `- ${t.ucs}: ${input.scripts.map((s) => s.uc).join(', ') || t.none}`,
    `- ${t.frs}: ${frs.join(', ') || t.none}`,
    '',
    rateText,
    '',
    t.leaks(leaked.length, leaked.length > 0 ? ` (${leaked.join(', ')})` : ''),
    '',
    `## ${t.s[1]}`,
    '',
    t.build(build),
    '',
    ...(runs.length === 0
      ? [t.noRuns]
      : [
          t.runsHead,
          '|---|---|---|---|---|---|',
          ...runs.map(
            (r) =>
              `| ${runCode(r.seq)} | ${cell(r.environment)} | ${r.runBy} | ${r.startedAt} | ${
                r.endedAt ?? ''
              } | ${r.results.length} |`,
          ),
        ]),
    '',
    `## ${t.s[2]}`,
    '',
    ...(ucRows.length === 0 ? [t.noUc] : [t.ucHead, '|---|---|---|---|---|---|---|', ...ucRows]),
    '',
    `## ${t.s[3]}`,
    '',
    ...(defRows.length === 0 ? [t.noDef] : [t.defHead, '|---|---|---|---|---|', ...defRows]),
    '',
    `## ${t.s[4]}`,
    '',
    t.conclusion,
    '',
  ];
  return lines.join('\n');
}

/** Bảng ghi nhận thay đổi của tệp đã có: từ tiêu đề mục tới trước tiêu đề cấp 2 kế tiếp. */
export function changelogOf(text: string): string | undefined {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^##\s+(Bảng ghi nhận thay đổi|Change log)\s*$/.test(l));
  if (start < 0) return undefined;
  let end = start + 1;
  while (end < lines.length && !/^##\s/.test(lines[end] ?? '')) end += 1;
  return lines.slice(start, end).join('\n').trimEnd();
}

/** Ô "Kết luận" của biên bản có nội dung (bỏ chú thích HTML và khoảng trắng). */
export function sectionFilled(body: string): boolean {
  return body.replace(/<!--[\s\S]*?-->/g, '').trim() !== '';
}

/** DEF Hoãn có lý do và người quyết định (BR-S6-06): đi vào biên bản, không chặn lập biên bản. */
export const decidedDeferral = (
  d: Pick<Defect, 'status' | 'decisionReason' | 'decidedBy'>,
): boolean =>
  d.status === 'deferred' && d.decisionReason !== undefined && d.decidedBy !== undefined;

/** `composeAcceptanceReport` (FR-S6-15, FR-S6-16). */
export async function composeAcceptanceReport(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  rawBuild: unknown,
): Promise<Result<Document>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const build = typeof rawBuild === 'string' ? rawBuild.trim() : '';
  if (!BUILD.test(build)) return err('SYS-02', { field: 'build' });
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const open = await executionOpen(opened, head.value);
  if (!open.ok) return open;
  const [exec, scripts, tcs] = await Promise.all([
    readS6Exec(opened.repo, head.value),
    uatScriptsAt(ctx, opened, head.value),
    testCasesAt(ctx, opened, head.value),
  ]);
  if (!exec.ok) return exec;
  if (!scripts.ok) return scripts;
  if (!tcs.ok) return tcs;
  // DEF-P4-015 (BR-S6-06): DEF Hoãn có lý do và người quyết định không chặn lập biên bản, được liệt kê
  // ở mục 4 kèm quyết định; DEF Nghiêm trọng hoặc Cao đang mở (Mới, Đang sửa, Chờ kiểm thử lại) vẫn
  // chặn với ERR-S6-02.
  const blocking = exec.value.data.defects
    .filter((d) => isBlocking(d) && !decidedDeferral(d))
    .map((d) => d.code);
  if (blocking.length > 0) return err('ERR-S6-02', { defects: blocking.join(', ') });

  const lang: Lang = opened.project.value.sourceLanguage === 'en' ? 'en' : 'vi';
  const path = acceptancePath(lang);
  const listed = await listFiles(opened.repo, head.value, [path]);
  if (!listed.ok) return listed;
  const entry = listed.value.find((f) => f.path === path);
  let previous: AcceptanceInput['previous'];
  if (entry !== undefined) {
    const blob = await readBlobs(opened.repo, [entry.blobHash]);
    if (!blob.ok) return blob;
    const bytes = blob.value[0] ?? new Uint8Array();
    const doc = parseDocument(path, bytes);
    if (!doc.ok) return doc;
    const meta = doc.value.meta;
    if (meta === undefined) return err('ERR-TRC-01', { file: path, line: 1 });
    const statusOf = await statusResolver(opened, head.value);
    if (!statusOf.ok) return statusOf;
    if (statusOf.value(meta) === 'signed') return err('ERR-DOC-03', { docId: meta.id });
    const changelog = changelogOf(Buffer.from(bytes).toString('utf8'));
    previous = {
      version: meta.version,
      ...(changelog === undefined ? {} : { changelog }),
    };
  }
  const text = acceptanceText({
    lang,
    build,
    phase: opened.project.value.currentPhase,
    date: dateOf(timestamp(ctx.clock)),
    runs: exec.value.data.runs,
    defects: exec.value.data.defects,
    uat: exec.value.data.uat,
    scripts: scripts.value,
    tcs: tcs.value,
    ...(previous === undefined ? {} : { previous }),
  });
  const done = await commit(
    opened.repo,
    {
      files: [{ path, content: text, baseBlobHash: entry?.blobHash ?? '' }],
      message: `Lập biên bản nghiệm thu bản build ${build}`,
      trailers: { 'Sdlc-Action': 's6.acceptance.compose' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  if (!done.ok) return done;
  const docs = await listProjectDocuments(ctx, opened, actor, { stage: 6, language: lang });
  if (!docs.ok) return docs;
  const doc = docs.value.find((d) => d.docId === ACCEPTANCE_ID && d.language === lang);
  return doc ? ok(doc) : err('SYS-03', { docId: ACCEPTANCE_ID });
}
