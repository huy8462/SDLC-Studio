import { readFileSync } from 'node:fs';

import { Command } from 'commander';

interface PackageJson {
  version: string;
}

/** Đọc số phiên bản từ package.json của gói cli (nằm cạnh thư mục src và dist). */
export function readVersion(): string {
  const url = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(readFileSync(url, 'utf8')) as PackageJson;
  return pkg.version;
}

/** Dựng chương trình `sdlc`. Các lệnh con được thêm ở các TSK sau. */
export function createProgram(version: string = readVersion()): Command {
  return new Command('sdlc')
    .description('SDLC Studio: chạy quy trình SDLC tám giai đoạn cùng Claude')
    .version(version, '-v, --version', 'In số phiên bản');
}
