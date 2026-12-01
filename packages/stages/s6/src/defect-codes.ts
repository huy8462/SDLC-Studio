/**
 * Bộ chuyển nạp mã DEF vào chỉ mục truy vết (mục 5.3 của DDD-00; mục 3.2 của DDD-06; TSK-134).
 *
 * Mỗi tệp `.sdlc/stages/S6/defects/DEF-*.yaml` khai báo một mã DEF. Trường `tc`, `requirement` và
 * `crCode` thành tham chiếu từ DEF lên TC, yêu cầu nguồn và CR (DEF là tầng dưới của TC trong chuỗi
 * truy vết). Vị trí khai báo là tệp YAML và dòng của khóa tương ứng. Tệp sai lược đồ là ERR-TRC-01.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs } from '@sdlc-studio/core/git';
import { ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import type { CodeLoader, LoadedCode, LoadedCodes, LoadedRef } from '@sdlc-studio/core/trace';

import { validateDefect } from './exec-model.js';
import { S6_EXEC_DIRS } from './exec-store.js';

const DEFECT_FILE = /^\.sdlc\/stages\/S6\/defects\/DEF-\d{3,}\.yaml$/;

function lineOf(lines: readonly string[], key: string): number {
  const i = lines.findIndex((l) => l.startsWith(`${key}:`));
  return i < 0 ? 1 : i + 1;
}

/** Đọc một tệp DEF. Hàm thuần. */
export function defectCodes(path: string, text: string): Result<LoadedCodes> {
  const parsed = parseYamlValue(text, path);
  if (!parsed.ok) return parsed;
  const d = validateDefect(parsed.value, { file: path });
  if (!d.ok) return d;
  const lines = text.split('\n');
  const def = d.value;
  const entry: LoadedCode = {
    code: def.code,
    type: 'DEF',
    docId: path,
    sectionId: '',
    line: lineOf(lines, 'code'),
    status: 'active',
  };
  const refs: LoadedRef[] = [];
  for (const key of ['tc', 'requirement', 'crCode'] as const) {
    const to = def[key];
    if (to !== undefined)
      refs.push({ from: def.code, to, docId: path, sectionId: '', line: lineOf(lines, key) });
  }
  return ok({ codes: [entry], refs });
}

/** Nạp mọi mã DEF của một commit. Chưa có thư mục DEF thì không có mã nào. */
export const loadDefectCodes: CodeLoader = async (snap) => {
  const listed = await listFiles(snap.repo, snap.commit, [S6_EXEC_DIRS.defects]);
  if (!listed.ok) return listed;
  const entries = listed.value.filter((e) => DEFECT_FILE.test(e.path));
  const blobs = await readBlobs(
    snap.repo,
    entries.map((e) => e.blobHash),
  );
  if (!blobs.ok) return blobs;
  const codes: LoadedCode[] = [];
  const refs: LoadedRef[] = [];
  for (const [i, entry] of entries.entries()) {
    const loaded = defectCodes(entry.path, Buffer.from(blobs.value[i] ?? []).toString('utf8'));
    if (!loaded.ok) return loaded;
    codes.push(...loaded.value.codes);
    refs.push(...loaded.value.refs);
  }
  return ok({ codes, refs });
};
