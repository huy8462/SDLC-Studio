/**
 * Bộ sinh DOCX của trình xuất bản (mục 5.8 của DDD-00; FR-PUB-01, FR-PUB-03, FR-PUB-04; TSK-060).
 *
 * Dùng thư viện `docx`. Kiểu chữ, kiểu tiêu đề, kiểu bảng, lề trang lấy từ
 * `templates/<loại>/template.docx.json` của gói miền (thiếu thì ERR-PUB-01, sai lược đồ cũng
 * ERR-PUB-01 kèm lý do). Sơ đồ nhúng dạng PNG (CMP-19). Tài liệu chưa ở Đã ký: đầu mọi trang có
 * nhãn "Bản nháp"; chân mọi trang ghi sáu thông tin của FR-PUB-03 và số trang.
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ParagraphChild,
} from 'docx';

import { renderDiagrams } from '../browser/index.js';
import { compileSchema, err, ok, parseYamlValue, type Result } from '../kernel/index.js';
import { coverFields, LABELS, readTemplate, writeAtomic } from './html.js';
import {
  diagramsOf,
  docTitle,
  exportFileName,
  type PubBlock,
  type PubDoc,
  type Run,
} from './model.js';

/** Kiểu trình bày DOCX của một loại tài liệu (`template.docx.json`). */
export interface DocxTemplate {
  readonly schemaVersion: 1;
  readonly page: {
    readonly marginCm: {
      readonly top: number;
      readonly bottom: number;
      readonly left: number;
      readonly right: number;
    };
  };
  readonly font: { readonly family: string; readonly sizePt: number };
  readonly headings: Readonly<
    Record<'1' | '2' | '3' | '4', { readonly sizePt: number; readonly color: string }>
  >;
  readonly table: {
    readonly headerFill: string;
    readonly borderColor: string;
    readonly sizePt: number;
  };
  readonly code: { readonly family: string; readonly sizePt: number; readonly fill: string };
  readonly draft: { readonly color: string };
}

const HEX = { type: 'string', pattern: '^[0-9A-Fa-f]{6}$' } as const;
const PT = { type: 'number', minimum: 6, maximum: 40 } as const;
const HEADING = {
  type: 'object',
  additionalProperties: false,
  required: ['sizePt', 'color'],
  properties: { sizePt: PT, color: HEX },
} as const;

export const DOCX_TEMPLATE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'page', 'font', 'headings', 'table', 'code', 'draft'],
  properties: {
    schemaVersion: { const: 1 },
    page: {
      type: 'object',
      additionalProperties: false,
      required: ['marginCm'],
      properties: {
        marginCm: {
          type: 'object',
          additionalProperties: false,
          required: ['top', 'bottom', 'left', 'right'],
          properties: Object.fromEntries(
            ['top', 'bottom', 'left', 'right'].map((k) => [
              k,
              { type: 'number', minimum: 0.5, maximum: 6 },
            ]),
          ),
        },
      },
    },
    font: {
      type: 'object',
      additionalProperties: false,
      required: ['family', 'sizePt'],
      properties: { family: { type: 'string', minLength: 1 }, sizePt: PT },
    },
    headings: {
      type: 'object',
      additionalProperties: false,
      required: ['1', '2', '3', '4'],
      properties: { 1: HEADING, 2: HEADING, 3: HEADING, 4: HEADING },
    },
    table: {
      type: 'object',
      additionalProperties: false,
      required: ['headerFill', 'borderColor', 'sizePt'],
      properties: { headerFill: HEX, borderColor: HEX, sizePt: PT },
    },
    code: {
      type: 'object',
      additionalProperties: false,
      required: ['family', 'sizePt', 'fill'],
      properties: { family: { type: 'string', minLength: 1 }, sizePt: PT, fill: HEX },
    },
    draft: {
      type: 'object',
      additionalProperties: false,
      required: ['color'],
      properties: { color: HEX },
    },
  },
} as const;
const validateDocxTemplate = compileSchema<DocxTemplate>(DOCX_TEMPLATE_SCHEMA);

/** Đọc và kiểm `template.docx.json`; thiếu hoặc sai lược đồ thì ERR-PUB-01. */
export function readDocxTemplate(packDir: string, type: string): Result<DocxTemplate> {
  const text = readTemplate(packDir, type, 'docx');
  if (!text.ok) return text;
  const value = parseYamlValue(text.value);
  if (!value.ok) return err('ERR-PUB-01', { type, format: 'docx', reason: 'json' });
  const valid = validateDocxTemplate(value.value, {
    code: 'ERR-PUB-01',
    file: 'template.docx.json',
  });
  return valid;
}

const halfPt = (pt: number) => Math.round(pt * 2);
const twip = (cm: number) => Math.round((cm / 2.54) * 1440);

/** Kích thước ảnh PNG (điểm ảnh) đọc từ khối IHDR. */
export function pngSize(png: Uint8Array): { width: number; height: number } {
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return png.byteLength >= 24
    ? { width: v.getUint32(16), height: v.getUint32(20) }
    : { width: 1, height: 1 };
}

/** Chiều rộng tối đa của sơ đồ trong trang (điểm ảnh 96 dpi, khoảng 16 cm). */
export const MAX_IMAGE_PX = 600;

function runsOf(runs: readonly Run[], t: DocxTemplate, size?: number): ParagraphChild[] {
  return runs.map((r) => {
    const text = new TextRun({
      text: r.text,
      ...(r.bold ? { bold: true } : {}),
      ...(r.italic ? { italics: true } : {}),
      ...(r.code ? { font: t.code.family } : {}),
      ...(size !== undefined ? { size: halfPt(size) } : {}),
      ...(r.href !== undefined ? { style: 'Hyperlink' } : {}),
    });
    return r.href !== undefined && /^(https?:|mailto:)/i.test(r.href)
      ? new ExternalHyperlink({ link: r.href, children: [text] })
      : text;
  });
}

function table(
  header: readonly (readonly Run[])[],
  rows: readonly (readonly (readonly Run[])[])[],
  t: DocxTemplate,
): Table {
  const border = { style: BorderStyle.SINGLE, size: 4, color: t.table.borderColor };
  const cell = (runs: readonly Run[], head: boolean) =>
    new TableCell({
      children: [
        new Paragraph({
          children: runsOf(
            head ? runs.map((r) => ({ ...r, bold: true as const })) : runs,
            t,
            t.table.sizePt,
          ),
        }),
      ],
      ...(head
        ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: t.table.headerFill } }
        : {}),
      borders: { top: border, bottom: border, left: border, right: border },
    });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, children: header.map((h) => cell(h, true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((c) => cell(c, false)) })),
    ],
  });
}

const HEADINGS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
  HeadingLevel.HEADING_6,
] as const;

function blocks(
  b: PubBlock,
  t: DocxTemplate,
  pngs: ReadonlyMap<string, Uint8Array>,
): (Paragraph | Table)[] {
  switch (b.kind) {
    case 'heading':
      return [
        new Paragraph({
          heading: HEADINGS[Math.min(6, Math.max(1, b.level)) - 1] ?? HeadingLevel.HEADING_6,
          children: runsOf(b.runs, t),
        }),
      ];
    case 'paragraph':
      return [new Paragraph({ children: runsOf(b.runs, t) })];
    case 'quote':
      return [new Paragraph({ style: 'Quote', children: runsOf(b.runs, t) })];
    case 'list':
      return b.items.map(
        (i) =>
          new Paragraph({
            children: runsOf(i.runs, t),
            ...(b.ordered
              ? { numbering: { reference: 'ordered', level: Math.min(i.depth, 4) } }
              : { bullet: { level: Math.min(i.depth, 4) } }),
          }),
      );
    case 'table':
      return [table(b.header, b.rows, t), new Paragraph({ children: [] })];
    case 'code':
      return b.text.split('\n').map(
        (line) =>
          new Paragraph({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: t.code.fill },
            spacing: { before: 0, after: 0 },
            children: [
              new TextRun({ text: line, font: t.code.family, size: halfPt(t.code.sizePt) }),
            ],
          }),
      );
    case 'image': {
      const png = pngs.get(`img:${b.src}`);
      if (png === undefined)
        return [
          new Paragraph({
            children: [new TextRun({ text: `[${b.alt || b.src}]`, italics: true })],
          }),
        ];
      // Ảnh hướng dẫn (FR-S8-12): rộng tối đa bằng vùng in, giữ tỷ lệ.
      const size = pngSize(png);
      const w = Math.min(MAX_IMAGE_PX, size.width || MAX_IMAGE_PX);
      const h = size.width > 0 ? Math.round((w * size.height) / size.width) : w;
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              type: 'png',
              data: png,
              transformation: { width: w, height: h },
              altText: { name: b.src, description: b.alt || b.src, title: b.alt || b.src },
            }),
          ],
        }),
      ];
    }
    case 'diagram': {
      const png = pngs.get(b.id);
      if (png === undefined) return [];
      // PNG vẽ ở tỷ lệ 2: kích thước hiển thị bằng nửa số điểm ảnh, không quá bề rộng trang.
      const size = pngSize(png);
      const w = Math.min(MAX_IMAGE_PX, Math.round(size.width / 2));
      const h = Math.round((w * size.height) / size.width);
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              type: 'png',
              data: png,
              transformation: { width: w, height: h },
              altText: { name: b.id, description: b.id, title: b.id },
            }),
          ],
        }),
      ];
    }
  }
}

/** Dựng tệp DOCX (byte) từ `PubDoc`. */
export async function renderDocx(
  doc: PubDoc,
  t: DocxTemplate,
  pngs: ReadonlyMap<string, Uint8Array> = new Map(),
): Promise<Uint8Array> {
  const m = doc.meta;
  const l = LABELS[m.language];
  const fields = coverFields(m);
  const small = halfPt(9);
  const header = new Header({
    children: m.draft
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: l.draft, bold: true, allCaps: true, color: t.draft.color }),
            ],
          }),
        ]
      : [],
  });
  const footer = new Footer({
    children: [
      new Paragraph({
        children: [
          new TextRun({ text: fields.map(([k, v]) => `${k}: ${v}`).join(' · '), size: small }),
          new TextRun({ text: ' · ', size: small }),
          new TextRun({ children: [PageNumber.CURRENT], size: small }),
        ],
      }),
    ],
  });
  const heading = (level: '1' | '2' | '3' | '4') => ({
    run: { size: halfPt(t.headings[level].sizePt), bold: true, color: t.headings[level].color },
    paragraph: { spacing: { before: 240, after: 120 } },
  });
  const document = new Document({
    creator: 'SDLC Studio',
    title: docTitle(m),
    description: `${m.docId} ${m.version} ${m.language} ${m.commit}`,
    styles: {
      default: {
        document: { run: { font: t.font.family, size: halfPt(t.font.sizePt) } },
        heading1: heading('1'),
        heading2: heading('2'),
        heading3: heading('3'),
        heading4: heading('4'),
      },
    },
    numbering: {
      config: [
        {
          reference: 'ordered',
          levels: [0, 1, 2, 3, 4].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: twip(t.page.marginCm.top),
              bottom: twip(t.page.marginCm.bottom),
              left: twip(t.page.marginCm.left),
              right: twip(t.page.marginCm.right),
            },
          },
        },
        headers: { default: header },
        footers: { default: footer },
        children: [
          new Paragraph({
            heading: HeadingLevel.TITLE,
            children: [new TextRun(docTitle(m))],
          }),
          table(
            [[{ text: l.docId }], [{ text: m.docId }]],
            fields.slice(1).map(([k, v]) => [[{ text: k }], [{ text: v }]]),
            t,
          ),
          new Paragraph({ children: [] }),
          ...doc.blocks.flatMap((b) => blocks(b, t, pngs)),
        ],
      },
    ],
  });
  return new Uint8Array(await Packer.toBuffer(document));
}

export interface DocxExportOptions {
  readonly packDir: string;
  readonly outDir: string;
  /** Vẽ sơ đồ thành PNG qua CMP-19; kiểm thử thay bằng bản giả. */
  readonly render?: (
    diagrams: readonly { id: string; source: string }[],
  ) => Promise<Result<readonly { id: string; png?: Uint8Array }[]>>;
  /** Ảnh PNG theo đường dẫn ghi trong tài liệu (đã đổi theo ngôn ngữ bản xuất). */
  readonly images?: ReadonlyMap<string, Uint8Array>;
}

/** Xuất một tài liệu ra DOCX: kiểu của gói miền, sơ đồ PNG, ghi tệp qua tệp tạm. */
export async function exportDocx(
  doc: PubDoc,
  options: DocxExportOptions,
): Promise<Result<{ fileName: string; path: string }>> {
  const t = readDocxTemplate(options.packDir, doc.meta.type);
  if (!t.ok) return t;
  const diagrams = diagramsOf(doc);
  const pngs = new Map<string, Uint8Array>();
  for (const [src, png] of options.images ?? []) pngs.set(`img:${src}`, png);
  if (diagrams.length > 0) {
    const drawn = await (options.render ?? ((d) => renderDiagrams(d, { png: true })))(diagrams);
    if (!drawn.ok) return drawn;
    for (const d of drawn.value) if (d.png) pngs.set(d.id, d.png);
  }
  let bytes: Uint8Array;
  try {
    bytes = await renderDocx(doc, t.value, pngs);
  } catch (e) {
    return err('ERR-PUB-02', { reason: e instanceof Error ? e.message : String(e) });
  }
  const fileName = exportFileName(doc.meta, 'docx');
  const written = writeAtomic(options.outDir, fileName, bytes);
  return written.ok ? ok({ fileName, path: written.value }) : written;
}
