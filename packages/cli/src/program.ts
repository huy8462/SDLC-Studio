import { readFileSync } from 'node:fs';

import type { DoctorDeps } from '@sdlc-studio/core/install';
import { Command } from 'commander';

import { registerCheck } from './commands/check.js';
import { registerEval } from './commands/eval.js';
import { registerGate } from './commands/gate.js';
import { registerDoctor } from './commands/doctor.js';
import { registerMigrate } from './commands/migrate.js';
import { registerPlan } from './commands/plan.js';
import { registerReport } from './commands/report.js';
import { registerServe } from './commands/serve.js';
import { registerSetup } from './commands/setup.js';
import { processIo, type CliIo } from './output.js';

interface PackageJson {
  version: string;
}

/** Đọc số phiên bản từ package.json của gói cli (nằm cạnh thư mục src và dist). */
export function readVersion(): string {
  const url = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(readFileSync(url, 'utf8')) as PackageJson;
  return pkg.version;
}

export interface ProgramOptions {
  readonly version?: string;
  readonly io?: CliIo;
  /** Nhận mã thoát của lệnh con. Mặc định đặt `process.exitCode`. */
  readonly exit?: (code: number) => void;
  /** Phụ thuộc của `sdlc doctor`; kiểm thử thay bằng bản giả. */
  readonly doctorDeps?: () => Promise<DoctorDeps>;
}

/** Dựng chương trình `sdlc` với các lệnh con (mục 5.17 của DDD-00). */
export function createProgram(options: ProgramOptions = {}): Command {
  const io = options.io ?? processIo;
  const exit =
    options.exit ??
    ((code: number): void => {
      process.exitCode = code;
    });
  const version = options.version ?? readVersion();
  const program = new Command('sdlc')
    .description('SDLC Studio: chạy quy trình SDLC tám giai đoạn cùng Claude')
    .version(version, '-v, --version', 'In số phiên bản');
  registerCheck(program, io, exit);
  registerGate(program, io, exit);
  registerMigrate(program, io, exit);
  registerReport(program, io, exit);
  registerPlan(program, io, exit);
  registerEval(program, io, exit, version);
  registerDoctor(program, io, exit, options.doctorDeps);
  registerServe(program, io, exit, version);
  registerSetup(program, io, exit);
  return program;
}
