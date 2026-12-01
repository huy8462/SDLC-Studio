/**
 * Lệnh `sdlc serve [--port n] [--no-open]` (mục 5.17 của DDD-00; mục 7 của DDD tổng quan).
 *
 * Khởi động máy chủ web CMP-15 chỉ nghe trên 127.0.0.1: thử cổng trong `config.yaml` (mặc định
 * 4680) rồi tới 9 cổng kế tiếp (4681 đến 4689); `--port` thì chỉ thử đúng cổng đó. Ghi cổng và mã
 * tiến trình vào `<thư mục dữ liệu>/serve.lock`, in địa chỉ có mã khởi động dùng một lần, mở trình
 * duyệt (trừ khi có `--no-open`). Mã khởi động nằm sau dấu `#` nên không đi vào nhật ký hay tiêu đề
 * Referer. Dừng bằng Ctrl+C: đóng máy chủ, ghi các dòng lưu vết còn chờ, xóa `serve.lock`.
 */
import { execFile } from 'node:child_process';
import { readFile, rm, writeFile } from 'node:fs/promises';

import { createAppLogger } from '@sdlc-studio/core/audit';
import {
  DEFAULT_SERVER_PORT,
  installPaths,
  readInstallConfig,
  resolveDataDir,
  type DoctorDeps,
  type InstallPaths,
} from '@sdlc-studio/core/install';
import { buildApp, LISTEN_HOST, ROUTES, SessionStore } from '@sdlc-studio/server';
import type { Command } from 'commander';
import type { FastifyInstance } from 'fastify';

import type { CliIo } from '../output.js';
import { EXIT_FAILED, EXIT_VIOLATIONS } from './check.js';
import { defaultDoctorDeps } from './doctor.js';

/** Số cổng thử khi không chỉ định `--port`: cổng gốc và 9 cổng kế tiếp. */
export const PORT_ATTEMPTS = 10;

export interface ServeOptions {
  readonly port?: string;
  /** commander đặt `open: false` khi có `--no-open`. */
  readonly open?: boolean;
}

export interface ServeDeps {
  readonly paths?: InstallPaths;
  readonly version: string;
  readonly doctorDeps?: () => Promise<DoctorDeps>;
  readonly openBrowser?: (url: string) => void;
}

export interface RunningServer {
  readonly app: FastifyInstance;
  readonly port: number;
  /** Địa chỉ có mã khởi động. */
  readonly url: string;
  readonly sessions: SessionStore;
  close(): Promise<void>;
}

interface ServeLock {
  readonly port: number;
  readonly pid: number;
  readonly startedAt: string;
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Đọc `serve.lock`; tệp của tiến trình đã dừng coi như không có. */
export async function readServeLock(paths: InstallPaths): Promise<ServeLock | undefined> {
  try {
    const lock = JSON.parse(await readFile(paths.serveLock, 'utf8')) as ServeLock;
    return typeof lock.pid === 'number' && alive(lock.pid) ? lock : undefined;
  } catch {
    return undefined;
  }
}

/** Mở địa chỉ bằng trình duyệt mặc định, không qua shell. */
export function openInBrowser(url: string): void {
  const [file, args] =
    process.platform === 'win32'
      ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  const child = execFile(file, args, { windowsHide: true }, () => undefined);
  child.unref();
}

/** Phân tích `--port`: số nguyên 1024..65535. */
export function parsePort(value: string | undefined): number | undefined | 'invalid' {
  if (value === undefined) return undefined;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1024 && n <= 65535 ? n : 'invalid';
}

/**
 * Khởi động máy chủ. Trả lỗi dạng chuỗi (mã và lý do) khi không chạy được: đã có máy chủ đang
 * chạy, `config.yaml` hỏng, mọi cổng đều bận.
 */
export async function startServe(
  options: ServeOptions,
  deps: ServeDeps,
): Promise<{ ok: true; server: RunningServer } | { ok: false; message: string }> {
  const paths = deps.paths ?? installPaths(resolveDataDir());
  const requested = parsePort(options.port);
  if (requested === 'invalid') {
    return { ok: false, message: `SYS-02: --port phải là số từ 1024 đến 65535` };
  }
  const running = await readServeLock(paths);
  if (running !== undefined) {
    return {
      ok: false,
      message: `Máy chủ SDLC Studio đang chạy ở http://${LISTEN_HOST}:${running.port} (tiến trình ${running.pid}). Dừng nó trước khi chạy lại.`,
    };
  }
  const config = await readInstallConfig(paths);
  if (!config.ok) return { ok: false, message: `${config.error.code}: ${paths.config}` };
  const base = requested ?? config.value.serverPort ?? DEFAULT_SERVER_PORT;
  const ports =
    requested !== undefined
      ? [requested]
      : Array.from({ length: PORT_ATTEMPTS }, (_, i) => base + i).filter((p) => p <= 65535);

  const logger = createAppLogger(paths.appLog);
  const sessions = new SessionStore();
  for (const port of ports) {
    const app = await buildApp(
      {
        paths,
        port,
        version: deps.version,
        sessions,
        logger,
        doctorDeps: deps.doctorDeps ?? defaultDoctorDeps,
        warmCache: true,
      },
      ROUTES,
    );
    try {
      await app.listen({ host: LISTEN_HOST, port });
    } catch (e) {
      await app.close();
      if ((e as NodeJS.ErrnoException).code === 'EADDRINUSE') continue;
      throw e;
    }
    const lock: ServeLock = { port, pid: process.pid, startedAt: new Date().toISOString() };
    await writeFile(paths.serveLock, JSON.stringify(lock) + '\n', 'utf8');
    const url = `http://${LISTEN_HOST}:${port}/#token=${sessions.issueBootToken()}`;
    logger.info({ port }, 'server started');
    return {
      ok: true,
      server: {
        app,
        port,
        url,
        sessions,
        close: async () => {
          await app.close();
          await rm(paths.serveLock, { force: true });
          logger.info({ port }, 'server stopped');
        },
      },
    };
  }
  return { ok: false, message: `Không có cổng trống trong ${ports.join(', ')}` };
}

/** Thêm lệnh `serve` vào chương trình. */
export function registerServe(
  program: Command,
  io: CliIo,
  exit: (code: number) => void,
  version: string,
  deps: Partial<ServeDeps> = {},
): void {
  program
    .command('serve')
    .description('Chạy máy chủ web trên 127.0.0.1 và mở trình duyệt')
    .option('--port <n>', 'Cổng nghe; mặc định 4680, bận thì thử tới 4689')
    .option('--no-open', 'Không mở trình duyệt')
    .action(async (options: ServeOptions) => {
      let started: Awaited<ReturnType<typeof startServe>>;
      try {
        started = await startServe(options, { version, ...deps });
      } catch (e) {
        io.err(`SYS-01: ${e instanceof Error ? e.message : String(e)}\n`);
        exit(EXIT_FAILED);
        return;
      }
      if (!started.ok) {
        io.err(`${started.message}\n`);
        exit(EXIT_VIOLATIONS);
        return;
      }
      const { server } = started;
      io.out(
        `SDLC Studio đang chạy. Mở địa chỉ sau trong trình duyệt (mã dùng một lần, hết hạn sau 5 phút):\n\n  ${server.url}\n\nDừng máy chủ: Ctrl+C\n`,
      );
      if (options.open !== false) (deps.openBrowser ?? openInBrowser)(server.url);
      const stop = (): void => {
        void server.close().then(() => exit(0));
      };
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
    });
}
