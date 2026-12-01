/**
 * Dữ liệu của gói miền cho CHK-COR (`DomainData`; TSK-044): danh mục từ mơ hồ, từ không dùng của
 * bảng thuật ngữ, mục bắt buộc của template. Gói miền chỉ có dữ liệu (mục 5.9 của DDD-00); hàm
 * `readDomainData` đọc thư mục gói trên đĩa sau khi `loadDomainPack` (TSK-064) kiểm lược đồ.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { DOC_LANGUAGES, type DocLanguage } from '../../docstore/index.js';
import { loadDomainPack } from '../../i18n/index.js';
import { err, ok, parseYamlValue, type Result } from '../../kernel/index.js';
import { templateSpecFromText } from './cor-template.js';
import type { AvoidWord, DomainData, TemplateSpec, VagueWord } from './registry.js';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' && v.trim() !== '' ? v : undefined);

/** Dữ liệu của gói từ giá trị YAML đã đọc. Hàm thuần; mục sai dạng bị bỏ qua. */
export function domainDataFrom(input: {
  readonly vagueWords?: unknown;
  readonly glossary?: unknown;
  readonly templates?: readonly { readonly id: string; readonly text: string }[];
}): DomainData {
  const vagueWords: Partial<Record<DocLanguage, VagueWord[]>> = {};
  if (isRecord(input.vagueWords)) {
    for (const lang of DOC_LANGUAGES) {
      const list = input.vagueWords[lang];
      if (!Array.isArray(list)) continue;
      vagueWords[lang] = list.flatMap((x: unknown) => {
        const word = isRecord(x) ? str(x['word']) : str(x);
        const hint = isRecord(x) ? str(x['hint']) : undefined;
        return word ? [{ word, ...(hint ? { hint } : {}) }] : [];
      });
    }
  }
  const avoidWords: AvoidWord[] = [];
  const terms = isRecord(input.glossary) ? input.glossary['terms'] : undefined;
  for (const t of Array.isArray(terms) ? terms : []) {
    if (!isRecord(t)) continue;
    for (const [lang, key] of [
      ['vi', 'avoid'],
      ['en', 'avoidEn'],
    ] as const) {
      const list = t[key];
      const use = str(t[lang]);
      for (const w of Array.isArray(list) ? list : []) {
        const word = str(w);
        if (word) avoidWords.push({ word, language: lang, ...(use ? { use } : {}) });
      }
    }
  }
  const templates: Record<string, TemplateSpec> = {};
  for (const t of input.templates ?? []) templates[t.id] = templateSpecFromText(t.id, t.text);
  return { vagueWords, avoidWords, templates };
}

async function readYaml(path: string): Promise<Result<unknown>> {
  try {
    return parseYamlValue(await readFile(path, 'utf8'), path);
  } catch {
    return err('SYS-03', { path });
  }
}

/** Đọc dữ liệu của gói miền ở thư mục `dir` (có `pack.yaml`). */
export async function readDomainData(dir: string): Promise<Result<DomainData>> {
  // Gói sai lược đồ không được nạp (TSK-064).
  const valid = loadDomainPack(dir);
  if (!valid.ok) return valid;
  const pack = await readYaml(join(dir, 'pack.yaml'));
  if (!pack.ok) return pack;
  const p = isRecord(pack.value) ? pack.value : {};
  const optional = async (name: unknown) =>
    typeof name === 'string' ? readYaml(join(dir, name)) : ok(undefined);
  const vague = await optional(p['vagueWords']);
  if (!vague.ok) return vague;
  const glossary = await optional(p['glossary']);
  if (!glossary.ok) return glossary;
  const templates: { id: string; text: string }[] = [];
  for (const t of Array.isArray(p['templates']) ? p['templates'] : []) {
    if (!isRecord(t) || typeof t['id'] !== 'string' || typeof t['file'] !== 'string') continue;
    try {
      templates.push({ id: t['id'], text: await readFile(join(dir, t['file']), 'utf8') });
    } catch {
      return err('SYS-03', { path: join(dir, t['file']) });
    }
  }
  return ok(domainDataFrom({ vagueWords: vague.value, glossary: glossary.value, templates }));
}
