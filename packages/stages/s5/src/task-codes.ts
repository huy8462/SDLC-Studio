/**
 * Bộ chuyển nạp mã TSK vào chỉ mục truy vết (mục 5.3 của DDD-00; mục 3.2 của DDD-05; CR-007).
 *
 * Mỗi tệp `.sdlc/stages/S5/tasks/TSK-*.yaml` khai báo một mã TSK. Trường `frCodes`, `defCodes` và
 * `cmp` thành tham chiếu từ mã TSK tới FR, DEF, CMP (TSK-119); chỉ mục lập liên kết từ các tham chiếu này như với tham chiếu
 * trong vùng khai báo của tệp Markdown. Vị trí khai báo là tệp YAML và dòng của khóa tương ứng.
 */
import { listFiles, readBlobs } from '@sdlc-studio/core/git';
import { err, ok, parseYamlValue, type Result } from '@sdlc-studio/core/kernel';
import type { CodeLoader, LoadedCode, LoadedCodes, LoadedRef } from '@sdlc-studio/core/trace';

export const TASKS_DIR = '.sdlc/stages/S5/tasks';
const TASK_FILE = /^\.sdlc\/stages\/S5\/tasks\/[^/]+\.yaml$/;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Dòng (từ 1) đầu tiên khớp `pattern`, tìm từ dòng `from`; không thấy thì trả `from`. */
function lineOf(lines: readonly string[], pattern: RegExp, from = 1): number {
  for (let i = from - 1; i < lines.length; i += 1) {
    if (pattern.test(lines[i] ?? '')) return i + 1;
  }
  return from;
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Đọc một tệp task. Hàm thuần. */
export function taskCodes(path: string, text: string): Result<LoadedCodes> {
  const parsed = parseYamlValue(text, path);
  if (!parsed.ok) return parsed;
  const task = parsed.value;
  const bad = (reason: string): Result<LoadedCodes> =>
    err('ERR-TRC-01', { file: path, line: 1, reason });
  if (!isRecord(task) || typeof task['code'] !== 'string') {
    return bad('tệp task thiếu trường `code`');
  }
  const frCodes = task['frCodes'] ?? [];
  if (!Array.isArray(frCodes) || frCodes.some((c) => typeof c !== 'string')) {
    return bad('trường `frCodes` phải là danh sách mã');
  }
  const defCodes = task['defCodes'] ?? [];
  if (!Array.isArray(defCodes) || defCodes.some((c) => typeof c !== 'string')) {
    return bad('trường `defCodes` phải là danh sách mã');
  }
  const cmp = task['cmp'];
  if (cmp !== undefined && cmp !== null && typeof cmp !== 'string') {
    return bad('trường `cmp` phải là một mã CMP');
  }
  const lines = text.split('\n');
  const code = task['code'];
  const entry: LoadedCode = {
    code,
    type: 'TSK',
    docId: path,
    sectionId: '',
    line: lineOf(lines, /^code:/),
    status: 'active',
  };
  const refs: LoadedRef[] = [];
  const ref = (to: string, line: number): void => {
    refs.push({ from: code, to, docId: path, sectionId: '', line });
  };
  if (typeof cmp === 'string' && cmp !== '') ref(cmp, lineOf(lines, /^cmp:/));
  const listStart = lineOf(lines, /^frCodes:/);
  for (const fr of frCodes as string[]) {
    ref(fr, lineOf(lines, new RegExp(`^\\s*-\\s*['"]?${escape(fr)}['"]?\\s*$`), listStart));
  }
  const defStart = lineOf(lines, /^defCodes:/);
  for (const def of defCodes as string[]) {
    ref(def, lineOf(lines, new RegExp(`^\\s*-\\s*['"]?${escape(def)}['"]?\\s*$`), defStart));
  }
  return ok({ codes: [entry], refs });
}

/** Nạp mọi mã TSK của một commit. Dự án chưa có thư mục task thì không có mã nào. */
export const loadTaskCodes: CodeLoader = async (snap) => {
  const listed = await listFiles(snap.repo, snap.commit, [TASKS_DIR]);
  if (!listed.ok) return listed;
  const entries = listed.value.filter((e) => TASK_FILE.test(e.path));
  const blobs = await readBlobs(
    snap.repo,
    entries.map((e) => e.blobHash),
  );
  if (!blobs.ok) return blobs;
  const codes: LoadedCode[] = [];
  const refs: LoadedRef[] = [];
  for (const [i, entry] of entries.entries()) {
    const text = Buffer.from(blobs.value[i] ?? new Uint8Array()).toString('utf8');
    const loaded = taskCodes(entry.path, text);
    if (!loaded.ok) return loaded;
    codes.push(...loaded.value.codes);
    refs.push(...loaded.value.refs);
  }
  return ok({ codes, refs });
};
