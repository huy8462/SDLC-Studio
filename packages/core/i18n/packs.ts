/**
 * Nạp gói miền (thực thể `DomainPackInfo`, `GlossaryTerm` ở mục 4 của DDD-00; mục 5.9; FR-PUB-08;
 * TSK-064). Gói miền là thư mục `packs/<tên>/` chỉ có dữ liệu: `pack.yaml`, `glossary.yaml`,
 * `vague-words.yaml`, khung tài liệu và khung xuất bản. Tệp sai lược đồ làm gói không được nạp
 * (ERR-TRC-01 nêu tệp và chỗ sai); danh sách gói của bản cài đặt bỏ qua gói đó và ghi lý do.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { compileSchema, err, findUp, ok, parseYamlValue, type Result } from '../kernel/index.js';

export interface GlossaryTerm {
  readonly vi: string;
  readonly en: string;
  readonly avoid?: readonly string[];
  /** Từ tiếng Anh không dùng (CHK-COR-10 ở bản tiếng Anh). */
  readonly avoidEn?: readonly string[];
}

export interface VagueWordEntry {
  readonly word: string;
  readonly hint?: string;
}

export interface DomainPackInfo {
  readonly name: string;
  readonly title?: { readonly vi: string; readonly en?: string };
  readonly languages?: readonly ('vi' | 'en')[];
  /** Thư mục gói, tương đối với thư mục cha của `packs/`, ví dụ `packs/default`. */
  readonly source?: string;
  readonly templates?: readonly {
    readonly id: string;
    readonly type: string;
    readonly language: string;
  }[];
  readonly vagueWords?: readonly {
    readonly language: string;
    readonly word: string;
    readonly hint?: string;
  }[];
  readonly version: string;
  readonly documentTypes: readonly string[];
  readonly formats: readonly string[];
  readonly glossaryCount: number;
  readonly vagueWordCount: number;
  readonly extraChecks: readonly string[];
}

export interface PackTemplate {
  readonly id: string;
  readonly type: string;
  readonly language: 'vi' | 'en';
  readonly file: string;
}

interface PackFile {
  readonly schemaVersion: 1;
  readonly name: string;
  readonly version: string;
  readonly title: { readonly vi: string; readonly en?: string };
  readonly languages: readonly ('vi' | 'en')[];
  readonly templates: readonly PackTemplate[];
  readonly formats: readonly string[];
  readonly riskLevels: readonly {
    readonly id: string;
    readonly gates: readonly number[];
    readonly signRoles?: readonly { readonly gate: number; readonly roles: readonly string[] }[];
  }[];
  readonly glossary: string;
  readonly vagueWords: string;
  readonly extraChecks: readonly string[];
}

export interface DomainPack {
  readonly dir: string;
  readonly info: DomainPackInfo;
  readonly title: PackFile['title'];
  readonly languages: PackFile['languages'];
  readonly templates: readonly PackTemplate[];
  readonly glossary: readonly GlossaryTerm[];
  readonly vagueWords: Readonly<Partial<Record<'vi' | 'en', readonly VagueWordEntry[]>>>;
}

const LANG = { enum: ['vi', 'en'] };
const TEXT = { type: 'string', minLength: 1 };
const WORDS = { type: 'array', items: TEXT };

const checkPack = compileSchema<PackFile>({
  type: 'object',
  required: [
    'schemaVersion',
    'name',
    'version',
    'title',
    'languages',
    'templates',
    'formats',
    'glossary',
    'vagueWords',
    'extraChecks',
  ],
  additionalProperties: false,
  properties: {
    schemaVersion: { const: 1 },
    name: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]*$' },
    version: TEXT,
    title: {
      type: 'object',
      required: ['vi'],
      additionalProperties: false,
      properties: { vi: TEXT, en: TEXT },
    },
    languages: { type: 'array', minItems: 1, items: LANG },
    templates: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'type', 'language', 'file'],
        additionalProperties: false,
        properties: { id: TEXT, type: TEXT, language: LANG, file: TEXT },
      },
    },
    formats: { type: 'array', items: { enum: ['html', 'docx', 'xlsx'] } },
    riskLevels: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'gates'],
        additionalProperties: false,
        properties: {
          id: TEXT,
          gates: { type: 'array', items: { type: 'integer', minimum: 1, maximum: 8 } },
          signRoles: {
            type: 'array',
            items: {
              type: 'object',
              required: ['gate', 'roles'],
              additionalProperties: false,
              properties: {
                gate: { type: 'integer', minimum: 1, maximum: 8 },
                roles: { type: 'array', minItems: 1, items: TEXT },
              },
            },
          },
        },
      },
    },
    glossary: TEXT,
    vagueWords: TEXT,
    extraChecks: { type: 'array', items: { type: 'string', pattern: '^CHK-[A-Z0-9-]+$' } },
  },
});

const checkGlossary = compileSchema<{ terms: GlossaryTerm[] }>({
  type: 'object',
  required: ['terms'],
  additionalProperties: false,
  properties: {
    terms: {
      type: 'array',
      items: {
        type: 'object',
        required: ['vi', 'en'],
        additionalProperties: false,
        properties: { vi: TEXT, en: TEXT, avoid: WORDS, avoidEn: WORDS },
      },
    },
  },
});

const WORD_LIST = {
  type: 'array',
  items: {
    type: 'object',
    required: ['word'],
    additionalProperties: false,
    properties: { word: TEXT, hint: TEXT },
  },
};
const checkVague = compileSchema<Partial<Record<'vi' | 'en', VagueWordEntry[]>>>({
  type: 'object',
  additionalProperties: false,
  properties: { vi: WORD_LIST, en: WORD_LIST },
});

function readYaml(dir: string, file: string): Result<unknown> {
  const path = join(dir, file);
  if (!existsSync(path)) return err('SYS-03', { path });
  return parseYamlValue(readFileSync(path, 'utf8'), path);
}

/** Nạp một gói miền ở thư mục `dir` (có `pack.yaml`), kiểm lược đồ của ba tệp dữ liệu. */
export function loadDomainPack(dir: string): Result<DomainPack> {
  const raw = readYaml(dir, 'pack.yaml');
  if (!raw.ok) return raw;
  const pack = checkPack(raw.value, { file: join(dir, 'pack.yaml') });
  if (!pack.ok) return pack;
  const p = pack.value;
  const g = readYaml(dir, p.glossary);
  if (!g.ok) return g;
  const glossary = checkGlossary(g.value, { file: join(dir, p.glossary) });
  if (!glossary.ok) return glossary;
  const v = readYaml(dir, p.vagueWords);
  if (!v.ok) return v;
  const vague = checkVague(v.value, { file: join(dir, p.vagueWords) });
  if (!vague.ok) return vague;
  for (const t of p.templates) {
    if (!existsSync(join(dir, t.file))) return err('SYS-03', { path: join(dir, t.file) });
  }
  const documentTypes = [...new Set(p.templates.map((t) => t.type))].sort();
  return ok({
    dir,
    title: p.title,
    languages: p.languages,
    templates: p.templates,
    glossary: glossary.value.terms,
    vagueWords: vague.value,
    info: {
      name: p.name,
      version: p.version,
      documentTypes,
      formats: p.formats,
      glossaryCount: glossary.value.terms.length,
      vagueWordCount: (vague.value.vi?.length ?? 0) + (vague.value.en?.length ?? 0),
      extraChecks: p.extraChecks,
      title: p.title,
      languages: p.languages,
      source: `packs/${basename(dir)}`,
      templates: p.templates.map((t) => ({ id: t.id, type: t.type, language: t.language })),
      vagueWords: (['vi', 'en'] as const).flatMap((language) =>
        (vague.value[language] ?? []).map((w) => ({ language, ...w })),
      ),
    },
  });
}

/** Thư mục `packs/` đi kèm bản cài đặt (gốc repo hoặc gốc gói npm đã đóng). */
export function bundledPacksDir(): string | undefined {
  const pack = findUp(import.meta.url, 'packs/default/pack.yaml');
  return pack === undefined ? undefined : dirname(dirname(pack));
}

/** Các gói miền trong thư mục `root`: gói nạp được, và gói bị bỏ kèm lỗi. */
export function listDomainPacks(root: string | undefined = bundledPacksDir()): {
  readonly packs: DomainPack[];
  readonly rejected: { readonly dir: string; readonly code: string; readonly reason: string }[];
} {
  const packs: DomainPack[] = [];
  const rejected: { dir: string; code: string; reason: string }[] = [];
  if (root === undefined || !existsSync(root)) return { packs, rejected };
  for (const name of readdirSync(root).sort()) {
    const dir = join(root, name);
    if (!existsSync(join(dir, 'pack.yaml'))) continue;
    const r = loadDomainPack(dir);
    if (r.ok) packs.push(r.value);
    else rejected.push({ dir, code: r.error.code, reason: String(r.error.params['reason'] ?? '') });
  }
  return { packs, rejected };
}
