/**
 * Sổ loại tài liệu và thư mục của từng giai đoạn (mục 2.2 của DDD tổng quan, thực thể `Document`
 * ở mục 3.2 của DDD-00).
 */

export const DOC_TYPES = [
  'BRD',
  'SRS',
  'TSD',
  'DDD',
  'UIUX',
  'TEST',
  'RELEASE',
  'OPS',
  'UG',
] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const DOC_LANGUAGES = ['vi', 'en'] as const;
export type DocLanguage = (typeof DOC_LANGUAGES)[number];

export interface DocTypeInfo {
  readonly type: DocType;
  /** Giai đoạn 1..8 soạn loại tài liệu này. */
  readonly stage: number;
  /** Thư mục trong repo, dùng dấu `/`. */
  readonly dir: string;
}

export const DOC_TYPE_REGISTRY: readonly DocTypeInfo[] = [
  { type: 'BRD', stage: 1, dir: 'docs/BRD' },
  { type: 'SRS', stage: 2, dir: 'docs/SRS' },
  { type: 'TSD', stage: 3, dir: 'docs/TSD' },
  { type: 'DDD', stage: 3, dir: 'docs/DDD' },
  { type: 'UIUX', stage: 4, dir: 'docs/UIUX' },
  { type: 'TEST', stage: 6, dir: 'docs/TEST' },
  { type: 'RELEASE', stage: 7, dir: 'docs/RELEASE' },
  { type: 'OPS', stage: 8, dir: 'docs/OPS' },
  { type: 'UG', stage: 8, dir: 'docs/UG' },
];

/** Thư mục gốc chứa tài liệu của dự án. */
export const DOCS_ROOT = 'docs';

/** Tệp nguồn tài liệu: `<tên>.<vi|en>.md`. */
export const SOURCE_FILE_PATTERN = /\.(vi|en)\.md$/;

export function isSourceFile(path: string): boolean {
  return path.startsWith(`${DOCS_ROOT}/`) && SOURCE_FILE_PATTERN.test(path);
}

/** Loại tài liệu ứng với thư mục chứa tệp; tệp nằm ngoài các thư mục của sổ thì `undefined`. */
export function docTypeOfPath(path: string): DocTypeInfo | undefined {
  return DOC_TYPE_REGISTRY.find((t) => path.startsWith(`${t.dir}/`));
}

export function docTypeInfo(type: string): DocTypeInfo | undefined {
  return DOC_TYPE_REGISTRY.find((t) => t.type === type);
}
