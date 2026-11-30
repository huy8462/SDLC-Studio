/**
 * Bộ chuyển nạp mã CR vào chỉ mục truy vết (mục 5.3 của DDD-00; TSK-068).
 *
 * Mỗi tệp `.sdlc/cr/CR-<nn>.yaml` khai báo một mã CR, nên tài liệu nhắc "CR-01" không còn là
 * tham chiếu treo (CHK-COR-03). Mã bị thay đổi (`changedCodes`) thành tham chiếu từ CR tới mã đó.
 * Vị trí khai báo là tệp YAML và dòng của khóa tương ứng.
 */
import { ok, type Result } from '../kernel/index.js';
import type { CodeLoader, LoadedCode, LoadedCodes, LoadedRef } from '../trace/index.js';
import { readCrs } from './store.js';
import type { CrRecord } from './model.js';

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function lineOf(lines: readonly string[], pattern: RegExp, from = 1): number {
  for (let i = from - 1; i < lines.length; i += 1) if (pattern.test(lines[i] ?? '')) return i + 1;
  return from;
}

/** Mã và tham chiếu của một CR. Hàm thuần. */
export function crCodes(path: string, text: string, cr: CrRecord): LoadedCodes {
  const lines = text.split('\n');
  const entry: LoadedCode = {
    code: cr.code,
    type: 'CR',
    docId: path,
    sectionId: '',
    line: lineOf(lines, /^code:/),
    status: 'active',
  };
  const start = lineOf(lines, /^changedCodes:/);
  const refs: LoadedRef[] = cr.changedCodes.map((to) => ({
    from: cr.code,
    to,
    docId: path,
    sectionId: '',
    line: lineOf(lines, new RegExp(`^\\s*-\\s*['"]?${escape(to)}['"]?\\s*$`), start),
  }));
  return { codes: [entry], refs };
}

/** Nạp mọi mã CR của một commit. */
export const loadCrCodes: CodeLoader = async (snap): Promise<Result<LoadedCodes>> => {
  const crs = await readCrs(snap.repo, snap.commit);
  if (!crs.ok) return crs;
  const codes: LoadedCode[] = [];
  const refs: LoadedRef[] = [];
  for (const c of crs.value) {
    const loaded = crCodes(c.path, c.text, c.record);
    codes.push(...loaded.codes);
    refs.push(...loaded.refs);
  }
  return ok({ codes, refs });
};
