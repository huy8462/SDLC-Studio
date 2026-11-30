/**
 * Điểm mở (`OpenItem`; FR-DOC-09; mục 3.2 của DDD-01; TSK-034): tệp `open-items.yaml` trong thư
 * mục `_data` của từng loại tài liệu. Lõi đọc tệp cùng tên ở mọi loại tài liệu cho CHK-COR-07,
 * CHK-COR-11 và điểm cuối `listOpenItems`; gói giai đoạn 1 ghi tệp của BRD.
 *
 * Tệp có dạng `items: [OpenItem, ...]`. Tệp sai lược đồ trả ERR-TRC-01 kèm tên tệp và trường.
 */
import { listFiles, readBlobs } from '../git/index.js';
import { compileSchema, err, ok, parseYamlValue, type Result } from '../kernel/index.js';
import { DOC_TYPE_REGISTRY, type DocType } from './doc-types.js';
import type { Snapshot } from './store.js';

export const OPEN_ITEM_BLOCKING = ['blocks_srs', 'before_milestone', 'none'] as const;

/** Điểm mở (`OpenItem`). */
export interface OpenItem {
  readonly no: number;
  readonly content: string;
  readonly options: readonly string[];
  readonly recommendation?: string;
  readonly blocking: (typeof OPEN_ITEM_BLOCKING)[number];
  readonly decision?: string;
  readonly decidedOn?: string;
  readonly history?: readonly string[];
}

export const OPEN_ITEM_FIELDS: readonly (keyof OpenItem)[] = [
  'no',
  'content',
  'options',
  'recommendation',
  'blocking',
  'decision',
  'decidedOn',
  'history',
];

export const OPEN_ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['no', 'content', 'options', 'blocking'],
  properties: {
    no: { type: 'integer', minimum: 1 },
    content: { type: 'string', minLength: 1 },
    options: { type: 'array', minItems: 2, items: { type: 'string', minLength: 1 } },
    recommendation: { type: 'string' },
    blocking: { enum: OPEN_ITEM_BLOCKING },
    decision: { type: 'string' },
    decidedOn: { type: 'string', format: 'date' },
    history: { type: 'array', items: { type: 'string' } },
  },
} as const;

const validateFile = compileSchema<{ items: OpenItem[] }>({
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: { items: { type: 'array', items: OPEN_ITEM_SCHEMA } },
});

/** Tên tệp điểm mở trong thư mục `_data` của một loại tài liệu. */
export const OPEN_ITEMS_FILE = 'open-items.yaml';

/** Đường dẫn tệp điểm mở của một loại tài liệu. */
export function openItemsPath(type: DocType): string | undefined {
  const info = DOC_TYPE_REGISTRY.find((t) => t.type === type);
  return info ? `${info.dir}/_data/${OPEN_ITEMS_FILE}` : undefined;
}

/** Điểm mở của một tệp, kèm loại tài liệu chứa tệp. */
export interface OpenItemsFile {
  readonly type: DocType;
  readonly path: string;
  readonly items: readonly OpenItem[];
}

/** Một điểm mở "chưa có quyết định" khi trường `decision` trống. */
export function isOpenItemPending(item: Pick<OpenItem, 'decision'>): boolean {
  return item.decision === undefined || item.decision.trim() === '';
}

/** Đọc văn bản một tệp điểm mở. Hàm thuần. */
export function parseOpenItems(text: string, file: string): Result<OpenItem[]> {
  const value = parseYamlValue(text, file);
  if (!value.ok) return value;
  return openItemsFromValue(value.value, file);
}

/** Kiểm lược đồ của giá trị YAML đã đọc từ một tệp điểm mở. Hàm thuần. */
export function openItemsFromValue(value: unknown, file: string): Result<OpenItem[]> {
  const checked = validateFile(value ?? { items: [] }, { file });
  if (!checked.ok) return checked;
  const seen = new Set<number>();
  for (const item of checked.value.items) {
    if (seen.has(item.no)) {
      return err('ERR-TRC-01', { file, path: '/items', reason: `số ${item.no} lặp lại` });
    }
    seen.add(item.no);
  }
  return ok(checked.value.items);
}

/** Mọi tệp điểm mở của dự án tại một commit, theo thứ tự của sổ loại tài liệu. */
export async function loadOpenItems(snap: Snapshot): Promise<Result<OpenItemsFile[]>> {
  const listed = await listFiles(snap.repo, snap.commit, ['docs']);
  if (!listed.ok) return listed;
  const wanted: { type: DocType; path: string; blobHash: string }[] = [];
  for (const t of DOC_TYPE_REGISTRY) {
    const path = `${t.dir}/_data/${OPEN_ITEMS_FILE}`;
    const entry = listed.value.find((e) => e.path === path);
    if (entry) wanted.push({ type: t.type, path, blobHash: entry.blobHash });
  }
  const blobs = await readBlobs(
    snap.repo,
    wanted.map((w) => w.blobHash),
  );
  if (!blobs.ok) return blobs;
  const out: OpenItemsFile[] = [];
  for (const [i, w] of wanted.entries()) {
    const items = parseOpenItems(Buffer.from(blobs.value[i] ?? []).toString('utf8'), w.path);
    if (!items.ok) return items;
    out.push({ type: w.type, path: w.path, items: items.value });
  }
  return ok(out);
}
