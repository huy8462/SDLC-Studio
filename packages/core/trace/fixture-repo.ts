/**
 * Dự án mẫu nhỏ cho kiểm thử của chỉ mục và kiểm tra truy vết, đặt ở `__fixtures__/`:
 * `clean` không có vi phạm; `broken` cài sẵn 1 mã trùng, 1 mã mồ côi, 1 tham chiếu tới mã không
 * tồn tại. Chỉ dùng trong kiểm thử.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createTempRepo, type TempRepo } from '../git/temp-repo.js';

export type FixtureName = 'clean' | 'broken';

export function fixtureDir(name: FixtureName): string {
  return fileURLToPath(new URL(`./__fixtures__/${name}/`, import.meta.url));
}

/** Các tệp của một dự án mẫu: đường dẫn trong repo -> nội dung (xuống dòng LF). */
export function fixtureFiles(name: FixtureName): Record<string, string> {
  const root = fixtureDir(name);
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true })
      .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
      .sort();
  return Object.fromEntries(
    walk(root).map((file) => [
      relative(root, file).replaceAll('\\', '/'),
      readFileSync(file, 'utf8').replaceAll('\r\n', '\n'),
    ]),
  );
}

/** Tạo repo tạm chứa một dự án mẫu trong đúng một commit. */
export async function createFixtureRepo(
  name: FixtureName,
): Promise<TempRepo & { readonly head: string }> {
  const t = await createTempRepo();
  const head = await t.write(fixtureFiles(name));
  return { ...t, head };
}
