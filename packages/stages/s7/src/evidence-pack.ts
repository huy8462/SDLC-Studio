/**
 * Gói bằng chứng go-live (FR-S7-12; mục 3.2, 5.5 của DDD-07; CHK-S7-07; TSK-165).
 *
 * `buildEvidencePack(rel)`: Người soạn. Gom 9 thành phần vào một tệp ZIP xác định ở
 * `<thư mục dữ liệu>/exports/<mã dự án>/evidence/<REL>.zip` (ngoài repo), ghi `EvidencePack` vào
 * `.sdlc/stages/S7/evidence/<REL>.yaml` kèm commit nội dung của cổng 7 tại đầu nhánh và mã băm SHA-256
 * của tệp nén, bằng một commit. Thành phần thiếu ghi `present = false`; gói vẫn được lập để người dùng
 * thấy còn thiếu gì (CHK-S7-07 chặn). Ghi tệp nén không được: ERR-PUB-02.
 *
 * | Khóa | Nguồn trong gói | Có khi |
 * |---|---|---|
 * | `scope` | REL (FR, DEF) | luôn có |
 * | `signoffs` | lần nộp và hồ sơ ký của cổng 1 đến 6, 8 | mọi cổng bắt buộc trong số đó Đã ký |
 * | `acceptance` | biên bản nghiệm thu bản xuất DOCX (không xuất được thì bản Markdown) | có biên bản |
 * | `performance` | báo cáo hiệu năng, `PerfResult` của bản build | có kết quả đo trên bản build |
 * | `security` | báo cáo bảo mật, văn bản cho phép, lần quét, phát hiện | có báo cáo, hoặc lần quét chạy được, hoặc phát hiện từ báo cáo ngoài |
 * | `open_defects` | DEF chưa Đã đóng và quyết định | luôn có (danh sách có thể rỗng) |
 * | `checklist` | checklist go-live của REL | REL đã có checklist lưu |
 * | `rollback_plan` | kế hoạch rollback | có tài liệu |
 * | `rollback_drill` | biên bản diễn tập đạt gần nhất trên bản build của REL | có |
 *
 * `getEvidencePack(rel)`: bản ghi đã lập (SYS-03 khi chưa có). `downloadEvidencePack(rel)`: tệp nén;
 * không có tệp hoặc mã băm lệch bản ghi: SYS-03.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { contentCommitOf, gatePaths } from '@sdlc-studio/core/gate';
import { commit, headCommit, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import { zipFiles, type ZipEntry } from '@sdlc-studio/core/publish';

import { checklistOf } from './checklist.js';
import { gateStatusReader, type GateStatusOf } from './gates.js';
import {
  EVIDENCE_KEYS,
  validateEvidencePack,
  type EvidenceComponent,
  type EvidenceKey,
  type EvidencePack,
} from './model.js';
import { DEFECTS_DIR } from './releases.js';
import { formatS7, readS7Data, RELEASE_DIR, s7Path, s7Writes } from './store.js';

type Ctx = Pick<ProjectContext, 'paths' | 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });
const utf8 = (s: string) => new Uint8Array(Buffer.from(s, 'utf8'));

/** Cổng có hồ sơ ký trong gói (cổng 7 là cổng đang nộp). */
export const SIGNOFF_GATES = [1, 2, 3, 4, 5, 6, 8] as const;

export interface EvidenceDeps {
  readonly gateStatus?: GateStatusOf;
  /** Bản xuất DOCX của biên bản nghiệm thu (máy chủ cung cấp; không có thì dùng bản Markdown). */
  readonly acceptanceDocx?: (docId: string) => Promise<Result<Uint8Array>>;
}

/** Đường dẫn tệp nén của gói bằng chứng. */
export const evidenceZipPath = (
  ctx: Pick<ProjectContext, 'paths'>,
  projectCode: string,
  rel: string,
): string => join(ctx.paths.exportsDir, projectCode, 'evidence', `${rel}.zip`);

async function filesUnder(
  repo: Repo,
  commitRef: string,
  dirs: readonly string[],
): Promise<Result<{ path: string; data: Uint8Array }[]>> {
  const listed = await listFiles(repo, commitRef, dirs);
  if (!listed.ok) return listed;
  const blobs = await readBlobs(
    repo,
    listed.value.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    listed.value.map((f, i) => ({ path: f.path, data: blobs.value[i] ?? new Uint8Array() })),
  );
}

const base = (p: string) => p.slice(p.lastIndexOf('/') + 1);

/** `buildEvidencePack` (FR-S7-12). */
export async function buildEvidencePack(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  rel: string,
  deps: EvidenceDeps = {},
): Promise<Result<EvidencePack>> {
  const allowed = authorize(actor, 'document.edit');
  if (!allowed.ok) return allowed;
  const project = opened.project.value;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const data = read.value.data;
  const release = data.releases.find((r) => r.code === rel);
  if (release === undefined) return err('SYS-03', { rel });
  const lang = project.sourceLanguage;
  const gateStatus = deps.gateStatus ?? gateStatusReader(opened);

  const entries: ZipEntry[] = [];
  const components = new Map<EvidenceKey, EvidenceComponent>();
  const put = (key: EvidenceKey, present: boolean, source?: string) =>
    components.set(key, { key, present, ...(source === undefined ? {} : { source }) });
  const add = (dir: EvidenceKey, path: string, bytes: Uint8Array) =>
    entries.push({ path: `${dir}/${path}`, data: bytes });

  // scope
  add('scope', `${rel}.yaml`, utf8(formatS7.release(release)));
  put('scope', true, s7Path.release(rel));

  // signoffs
  const required = new Set(project.gates.filter((g) => g.required).map((g) => g.gate));
  const missing: number[] = [];
  for (const g of SIGNOFF_GATES) {
    const files = await filesUnder(opened.repo, head.value, [
      gatePaths.signoffs(g),
      gatePaths.submissions(g),
    ]);
    if (!files.ok) return files;
    for (const f of files.value) add('signoffs', f.path.replace(/^\.sdlc\//, ''), f.data);
    if (!required.has(g)) continue;
    const s = await gateStatus(g);
    if (!s.ok) return s;
    if (s.value !== 'signed') missing.push(g);
  }
  put(
    'signoffs',
    missing.length === 0,
    missing.length === 0 ? '.sdlc/signoffs' : `Chưa ký: cổng ${missing.join(', ')}`,
  );

  // Tài liệu của giai đoạn 6, 7 ở ngôn ngữ gốc.
  const docs = await filesUnder(opened.repo, head.value, ['docs/TEST', RELEASE_DIR]);
  if (!docs.ok) return docs;
  const doc = (path: string) => docs.value.find((f) => f.path === path);

  // acceptance
  const accPath = `docs/TEST/bien-ban-nghiem-thu.${lang}.md`;
  const acc = doc(accPath);
  if (acc === undefined) put('acceptance', false);
  else {
    const docx = deps.acceptanceDocx ? await deps.acceptanceDocx(accPath) : undefined;
    if (docx?.ok === true) {
      add('acceptance', `bien-ban-nghiem-thu.${lang}.docx`, docx.value);
      put('acceptance', true, `${accPath} (DOCX)`);
    } else {
      add('acceptance', base(accPath), acc.data);
      put('acceptance', true, accPath);
    }
  }

  // performance
  const perf = data.perf.filter((p) => p.build === release.build);
  const perfDoc = doc(`${RELEASE_DIR}/bao-cao-hieu-nang.${lang}.md`);
  if (perfDoc) add('performance', base(perfDoc.path), perfDoc.data);
  if (perf.length > 0) add('performance', `${release.build}.yaml`, utf8(formatS7.perf(perf)));
  put('performance', perf.length > 0, perf.length > 0 ? s7Path.perf(release.build) : undefined);

  // security
  const secDoc = doc(`${RELEASE_DIR}/bao-cao-bao-mat.${lang}.md`);
  if (secDoc) add('security', base(secDoc.path), secDoc.data);
  const permitFiles = await filesUnder(opened.repo, head.value, ['.sdlc/stages/S7/permits']);
  if (!permitFiles.ok) return permitFiles;
  for (const f of permitFiles.value) add('security', `permits/${base(f.path)}`, f.data);
  for (const s of data.scans)
    add('security', `scans/${base(s7Path.scan(s.id))}`, utf8(formatS7.scan(s)));
  for (const f of data.findings)
    add('security', `findings/${base(s7Path.finding(f.id))}`, utf8(formatS7.finding(f)));
  const ran = data.scans.some(
    (s) => s.outcome === 'completed' || s.outcome === 'stopped_at_deadline',
  );
  const external = data.findings.some((f) => f.source === 'external_report');
  put(
    'security',
    secDoc !== undefined || ran || external,
    secDoc?.path ?? (ran || external ? '.sdlc/stages/S7/scans' : undefined),
  );

  // open_defects
  const defects = await filesUnder(opened.repo, head.value, [DEFECTS_DIR]);
  if (!defects.ok) return defects;
  const open = defects.value.filter((f) => {
    const v = parseYamlValue(Buffer.from(f.data).toString('utf8'), f.path);
    return v.ok && (v.value as { status?: unknown } | null)?.status !== 'closed';
  });
  for (const f of open) add('open_defects', base(f.path), f.data);
  add(
    'open_defects',
    'danh-sach.yaml',
    utf8(stringifyYaml({ openDefects: open.map((f) => base(f.path).replace(/\.yaml$/, '')) })),
  );
  put('open_defects', true, DEFECTS_DIR);

  // checklist
  const stored = data.checklists.find((c) => c.rel === rel);
  const g8 = await gateStatus(8);
  if (!g8.ok) return g8;
  if (stored) {
    add(
      'checklist',
      `${rel}.yaml`,
      utf8(formatS7.checklist(checklistOf(stored.items, g8.value === 'signed'))),
    );
    put('checklist', true, s7Path.checklist(rel));
  } else put('checklist', false);

  // rollback_plan
  const rb = doc(`${RELEASE_DIR}/rollback.${lang}.md`);
  if (rb) add('rollback_plan', base(rb.path), rb.data);
  put('rollback_plan', rb !== undefined, rb?.path);

  // rollback_drill
  const drill = [...data.drills].reverse().find((d) => d.passed && d.build === release.build);
  if (drill) {
    const { seq, ...d } = drill;
    add('rollback_drill', base(s7Path.drill(seq)), utf8(formatS7.drill(d)));
    put('rollback_drill', true, s7Path.drill(seq));
  } else put('rollback_drill', false);

  const content = await contentCommitOf(opened.repo, head.value, 7);
  if (!content.ok) return content;
  const list = EVIDENCE_KEYS.map((k) => components.get(k) ?? { key: k, present: false });
  entries.push({
    path: 'manifest.yaml',
    data: utf8(
      stringifyYaml({ rel, build: release.build, commit: content.value, components: list }),
    ),
  });
  let zip: Uint8Array;
  try {
    zip = zipFiles(entries);
  } catch (e) {
    return err('ERR-PUB-02', { reason: (e as Error).message });
  }
  const file = evidenceZipPath(ctx, project.code, rel);
  try {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, zip);
  } catch (e) {
    return err('ERR-PUB-02', { reason: (e as Error).message });
  }
  const pack: EvidencePack = {
    rel,
    components: list,
    commit: content.value,
    fileHash: createHash('sha256').update(zip).digest('hex'),
  };
  const valid = validateEvidencePack(pack, { file: s7Path.evidence(rel) });
  if (!valid.ok) return valid;
  const files = s7Writes(read.value, [
    { path: s7Path.evidence(rel), content: formatS7.evidence(pack) },
  ]);
  if (!files.ok) return files;
  const missingKeys = list.filter((c) => !c.present).map((c) => c.key);
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `Lập gói bằng chứng ${rel}: ${9 - missingKeys.length}/9 thành phần${missingKeys.length > 0 ? `, thiếu ${missingKeys.join(', ')}` : ''}`,
      trailers: { 'Sdlc-Action': 's7.evidence.build' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(pack) : done;
}

/** `getEvidencePack`: bản ghi gói đã lập tại đầu nhánh. */
export async function getEvidencePack(
  opened: OpenedProject,
  actor: Actor,
  rel: string,
): Promise<Result<EvidencePack>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const pack = read.value.data.evidence.find((e) => e.rel === rel);
  return pack === undefined ? err('SYS-03', { rel }) : ok(pack);
}

/** `downloadEvidencePack`: tệp nén của gói (mã băm phải khớp bản ghi). */
export async function downloadEvidencePack(
  ctx: Pick<ProjectContext, 'paths'>,
  opened: OpenedProject,
  actor: Actor,
  rel: string,
): Promise<Result<{ data: Uint8Array; fileName: string; contentType: string }>> {
  const pack = await getEvidencePack(opened, actor, rel);
  if (!pack.ok) return pack;
  let data: Uint8Array;
  try {
    data = new Uint8Array(await readFile(evidenceZipPath(ctx, opened.project.value.code, rel)));
  } catch {
    return err('SYS-03', { rel, file: 'evidence' });
  }
  const hash = createHash('sha256').update(data).digest('hex');
  if (pack.value.fileHash !== undefined && hash !== pack.value.fileHash)
    return err('SYS-03', { rel, reason: 'tệp nén khác bản ghi; hãy lập lại gói' });
  return ok({
    data,
    fileName: `${opened.project.value.code}-${rel}-bang-chung.zip`,
    contentType: 'application/zip',
  });
}
