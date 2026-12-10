/**
 * Bộ sinh HTML của trình xuất bản (mục 5.8 của DDD-00; FR-PUB-01, FR-PUB-03, FR-PUB-04; TSK-059).
 *
 * Một tệp duy nhất: CSS nhúng, sơ đồ nhúng dạng SVG (vẽ qua CMP-19). Khung trang là
 * `templates/<loại>/template.html.hbs` của gói miền; thiếu khung thì ERR-PUB-01. Khung dùng cú pháp
 * con của Handlebars: `{{tên}}` (có thoát ký tự) và `{{{tên}}}` (HTML đã dựng).
 */
import { dataUri } from './images.js';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { renderDiagrams } from '../browser/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import {
  diagramsOf,
  docTitle,
  exportFileName,
  type PubBlock,
  type PubDoc,
  type PubMeta,
  type Run,
} from './model.js';

/** Đường dẫn khung của loại tài liệu và định dạng trong gói miền. */
export const templatePath = (packDir: string, type: string, format: 'html' | 'docx'): string =>
  join(packDir, 'templates', type, format === 'html' ? 'template.html.hbs' : 'template.docx.json');

/** Đọc khung; không có thì ERR-PUB-01. */
export function readTemplate(
  packDir: string,
  type: string,
  format: 'html' | 'docx',
): Result<string> {
  const path = templatePath(packDir, type, format);
  if (!existsSync(path)) return err('ERR-PUB-01', { type, format });
  return ok(readFileSync(path, 'utf8'));
}

export const escapeHtml = (s: string): string =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/** Điền khung: `{{{x}}}` chèn nguyên, `{{x}}` thoát ký tự; tên không có thì chuỗi rỗng. */
export function fillTemplate(template: string, values: Readonly<Record<string, string>>): string {
  return template
    .replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (_, k: string) => values[k] ?? '')
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k: string) => escapeHtml(values[k] ?? ''));
}

/** Nhãn của trang đầu theo ngôn ngữ của tài liệu. */
export const LABELS = {
  vi: {
    docId: 'Mã tài liệu',
    version: 'Phiên bản',
    status: 'Trạng thái',
    language: 'Ngôn ngữ',
    commit: 'Commit nguồn',
    exportedAt: 'Thời điểm xuất',
    draft: 'Bản nháp',
    languageName: { vi: 'Tiếng Việt', en: 'Tiếng Anh' },
    statusName: {
      draft: 'Đang soạn',
      awaiting_sign: 'Chờ ký',
      signed: 'Đã ký',
      needs_update: 'Cần cập nhật',
      retired: 'Ngừng dùng',
    },
  },
  en: {
    docId: 'Document ID',
    version: 'Version',
    status: 'Status',
    language: 'Language',
    commit: 'Source commit',
    exportedAt: 'Exported at',
    draft: 'Draft',
    languageName: { vi: 'Vietnamese', en: 'English' },
    statusName: {
      draft: 'Drafting',
      awaiting_sign: 'Awaiting sign-off',
      signed: 'Signed',
      needs_update: 'Needs update',
      retired: 'Retired',
    },
  },
} as const;

/** Sáu thông tin của trang đầu (FR-PUB-03), theo thứ tự, ở dạng [nhãn, giá trị]. */
export function coverFields(meta: PubMeta): [string, string][] {
  const l = LABELS[meta.language];
  return [
    [l.docId, meta.docId],
    [l.version, meta.version],
    [l.status, l.statusName[meta.status]],
    [l.language, l.languageName[meta.language]],
    [l.commit, meta.commit],
    [l.exportedAt, meta.exportedAt],
  ];
}

function runsHtml(runs: readonly Run[]): string {
  return runs
    .map((r) => {
      let h = escapeHtml(r.text).replaceAll('\n', '<br>');
      if (r.code) h = `<code>${h}</code>`;
      if (r.italic) h = `<em>${h}</em>`;
      if (r.bold) h = `<strong>${h}</strong>`;
      // Chỉ liên kết http(s), mailto và neo trong trang; liên kết khác giữ chữ.
      if (r.href !== undefined && /^(https?:|mailto:|#)/i.test(r.href)) {
        h = `<a href="${escapeHtml(r.href)}">${h}</a>`;
      }
      return h;
    })
    .join('');
}

function blockHtml(
  b: PubBlock,
  svgs: ReadonlyMap<string, string>,
  images: ReadonlyMap<string, Uint8Array> = new Map(),
): string {
  switch (b.kind) {
    case 'heading': {
      const level = Math.min(6, b.level + 1); // h1 dành cho tiêu đề ở trang đầu.
      return `<h${level}>${runsHtml(b.runs)}</h${level}>`;
    }
    case 'paragraph':
      return `<p>${runsHtml(b.runs)}</p>`;
    case 'quote':
      return `<blockquote>${runsHtml(b.runs)}</blockquote>`;
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      const items = b.items.map((i) => `<li class="d${i.depth}">${runsHtml(i.runs)}</li>`).join('');
      return `<${tag}>${items}</${tag}>`;
    }
    case 'table': {
      const head = b.header.map((c) => `<th scope="col">${runsHtml(c)}</th>`).join('');
      const rows = b.rows
        .map((r) => `<tr>${r.map((c) => `<td>${runsHtml(c)}</td>`).join('')}</tr>`)
        .join('');
      return `<table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
    }
    case 'code':
      return `<pre><code>${escapeHtml(b.text)}</code></pre>`;
    case 'image': {
      // Ảnh trong repo nhúng dạng dữ liệu nội tuyến (FR-S8-12); ảnh ngoài không nhúng (bản xuất một
      // tệp, không gọi mạng): giữ chữ thay thế.
      const png = images.get(b.src);
      return png === undefined
        ? `<p class="img">[${escapeHtml(b.alt || b.src)}]</p>`
        : `<figure class="img"><img src="${dataUri(png)}" alt="${escapeHtml(b.alt || b.src)}" style="max-width:100%"></figure>`;
    }
    case 'diagram':
      return `<figure class="diagram" data-diagram="${escapeHtml(b.id)}">${svgs.get(b.id) ?? ''}</figure>`;
  }
}

/** Phần thân của tài liệu. */
export function bodyHtml(
  doc: PubDoc,
  svgs: ReadonlyMap<string, string>,
  images: ReadonlyMap<string, Uint8Array> = new Map(),
): string {
  return doc.blocks.map((b) => blockHtml(b, svgs, images)).join('\n');
}

export const PUB_CSS = `
:root{color-scheme:light}
body{font-family:Arial,'Noto Sans',sans-serif;font-size:11pt;line-height:1.5;color:#1d232b;margin:0 auto;max-width:60rem;padding:2rem 1.5rem}
h1{font-size:20pt}h2{font-size:15pt;margin-top:2rem}h3{font-size:12.5pt}h4,h5,h6{font-size:11pt}
table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #b4bcc6;padding:.35rem .5rem;text-align:left;vertical-align:top}th{background:#eef1f4}
pre{background:#f6f8fa;padding:.75rem;overflow:auto}code{font-family:Consolas,monospace;font-size:10pt}
figure.diagram{margin:1rem 0;text-align:center}figure.diagram svg{max-width:100%;height:auto}
li.d1{margin-left:1.5rem}li.d2{margin-left:3rem}li.d3{margin-left:4.5rem}
.cover{border-bottom:2px solid #13699b;margin-bottom:2rem;padding-bottom:1rem}
.cover dl{display:grid;grid-template-columns:max-content 1fr;gap:.25rem 1rem;margin:0}.cover dt{font-weight:bold}
.draft{position:fixed;top:0;left:0;right:0;background:#fff6e0;color:#6b4500;border-bottom:1px solid #d99a00;text-align:center;font-weight:bold;padding:.25rem;letter-spacing:.1em;text-transform:uppercase}
body.is-draft{padding-top:3rem}
footer.pub{border-top:1px solid #d0d6dd;margin-top:3rem;padding-top:.5rem;font-size:9pt;color:#4d5763}
@media print{body{max-width:none;padding:0}body.is-draft{padding-top:2rem}footer.pub{position:fixed;bottom:0;left:0;right:0;background:#fff}}
`;

/** Dựng HTML một tệp theo khung của gói miền. */
export function renderHtml(
  doc: PubDoc,
  template: string,
  svgs: ReadonlyMap<string, string> = new Map(),
  images: ReadonlyMap<string, Uint8Array> = new Map(),
): string {
  const m = doc.meta;
  const l = LABELS[m.language];
  const fields = coverFields(m);
  const cover = `<header class="cover"><h1>${escapeHtml(docTitle(m))}</h1><dl>${fields
    .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
    .join('')}</dl></header>`;
  const footer = `<footer class="pub">${fields.map(([k, v]) => `${escapeHtml(k)}: ${escapeHtml(v)}`).join(' · ')}</footer>`;
  return fillTemplate(template, {
    lang: m.language,
    title: docTitle(m),
    bodyClass: m.draft ? 'is-draft' : '',
    style: PUB_CSS,
    draftBanner: m.draft ? `<div class="draft" role="note">${escapeHtml(l.draft)}</div>` : '',
    cover,
    body: bodyHtml(doc, svgs, images),
    footer,
  });
}

/**
 * Ghi tệp ra thư mục `dir` qua tệp tạm rồi đổi tên: lỗi giữa chừng không để lại tệp dở.
 */
export function writeAtomic(dir: string, name: string, data: string | Uint8Array): Result<string> {
  const path = join(dir, name);
  const temp = join(dir, `.${name}.${process.pid}.${Date.now()}.tmp`);
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(temp, data);
    renameSync(temp, path);
    return ok(path);
  } catch (e) {
    rmSync(temp, { force: true });
    return err('ERR-PUB-02', { file: name, reason: e instanceof Error ? e.message : String(e) });
  }
}

export interface HtmlExportOptions {
  readonly packDir: string;
  readonly outDir: string;
  /** Vẽ sơ đồ qua CMP-19; kiểm thử thay bằng bản giả. */
  readonly render?: (
    diagrams: readonly { id: string; source: string }[],
  ) => Promise<Result<readonly { id: string; svg: string }[]>>;
  /** Ảnh PNG theo đường dẫn ghi trong tài liệu (đã đổi theo ngôn ngữ bản xuất). */
  readonly images?: ReadonlyMap<string, Uint8Array>;
}

/** Xuất một tài liệu ra HTML: khung, vẽ sơ đồ, ghi tệp. Trả tên tệp và đường dẫn. */
export async function exportHtml(
  doc: PubDoc,
  options: HtmlExportOptions,
): Promise<Result<{ fileName: string; path: string }>> {
  const template = readTemplate(options.packDir, doc.meta.type, 'html');
  if (!template.ok) return template;
  const diagrams = diagramsOf(doc);
  let svgs = new Map<string, string>();
  if (diagrams.length > 0) {
    const drawn = await (options.render ?? ((d) => renderDiagrams(d)))(diagrams);
    if (!drawn.ok) return drawn;
    svgs = new Map(drawn.value.map((d) => [d.id, d.svg]));
  }
  const fileName = exportFileName(doc.meta, 'html');
  const written = writeAtomic(
    options.outDir,
    fileName,
    renderHtml(doc, template.value, svgs, options.images),
  );
  return written.ok ? ok({ fileName, path: written.value }) : written;
}
