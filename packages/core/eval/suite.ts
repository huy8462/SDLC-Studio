/**
 * Bộ nạp bộ đề đánh giá (mục 5.12 của DDD-00):
 *
 * ```text
 * <bộ đề>/
 *   suite.yaml                  tên, phiên bản, danh sách dự án mẫu
 *   <dự án mẫu>/repo/           các tệp của repo mẫu (chỉ dữ liệu mẫu, FR-EVL-04)
 *   <dự án mẫu>/expected.yaml   lỗi cài sẵn theo giai đoạn
 *   results/<runId>.yaml        kết quả từng lần chạy
 * ```
 *
 * Thiếu tệp: SYS-03 kèm tên tệp và tên dự án mẫu. Tệp sai lược đồ: SYS-02 kèm tên tệp.
 */
import { readFile, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import { err, findUp, ok, parseYamlValue, type Result, type Validator } from '../kernel/index.js';
import { validateExpected, validateSuite, type EvalExpected, type EvalSuite } from './model.js';

export const SUITE_FILE = 'suite.yaml';
export const EXPECTED_FILE = 'expected.yaml';
export const REPO_DIR = 'repo';
export const RESULTS_DIR = 'results';

/**
 * Bộ đề đi kèm bản cài đặt: thư mục `evals/` ở gốc repo, hoặc ở gốc gói npm đã đóng (TSK-033).
 * Không tìm thấy thì trả đường dẫn `evals` trong thư mục hiện tại để thông báo lỗi có tên tệp.
 */
export function bundledSuiteDir(): string {
  const file = findUp(import.meta.url, join('evals', SUITE_FILE));
  return file === undefined ? resolve('evals') : dirname(file);
}

/** Một dự án mẫu đã nạp. */
export interface EvalProject {
  readonly name: string;
  readonly dir: string;
  readonly repoDir: string;
  readonly expected: EvalExpected;
}

export interface LoadedSuite {
  readonly path: string;
  readonly suite: EvalSuite;
  readonly projects: readonly EvalProject[];
}

async function readYaml<T>(
  file: string,
  validate: Validator<T>,
  params: Record<string, string>,
): Promise<Result<T>> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return err('SYS-03', { file, ...params });
    return err('SYS-01', { file, reason: 'read' }, e);
  }
  const value = parseYamlValue(text, file);
  if (!value.ok) return err('SYS-02', { file, ...params, reason: 'yaml' }, value.error);
  const checked = validate(value.value, { code: 'SYS-02', file });
  if (!checked.ok) return err('SYS-02', { ...checked.error.params, ...params }, checked.error);
  return checked;
}

async function isDir(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/** Nạp bộ đề ở `suitePath`. */
export async function loadSuite(suitePath: string): Promise<Result<LoadedSuite>> {
  const path = resolve(suitePath);
  const suite = await readYaml(join(path, SUITE_FILE), validateSuite, {});
  if (!suite.ok) return suite;
  const projects: EvalProject[] = [];
  for (const name of suite.value.projects) {
    const dir = join(path, name);
    const repoDir = join(dir, REPO_DIR);
    if (!(await isDir(repoDir))) return err('SYS-03', { file: repoDir, project: name });
    const expected = await readYaml(join(dir, EXPECTED_FILE), validateExpected, { project: name });
    if (!expected.ok) return expected;
    if (expected.value.project !== name) {
      return err('SYS-02', { file: join(dir, EXPECTED_FILE), project: name, field: 'project' });
    }
    projects.push({ name, dir, repoDir, expected: expected.value });
  }
  return ok({ path, suite: suite.value, projects });
}
