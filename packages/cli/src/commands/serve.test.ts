import { request } from 'node:http';
import { networkInterfaces } from 'node:os';
import { existsSync, readFileSync } from 'node:fs';

import { installPaths, MemorySecretStore } from '@sdlc-studio/core/install';
import { removeDir, tempDir } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { parsePort, startServe, type RunningServer } from './serve.js';

const dirs: string[] = [];
const servers: RunningServer[] = [];
afterEach(async () => {
  for (const s of servers.splice(0)) await s.close();
  for (const d of dirs.splice(0)) removeDir(d);
});

function home() {
  const d = tempDir('sdlc serve ');
  dirs.push(d);
  return installPaths(d);
}

const doctorDeps = async () => ({ dataDir: '/tmp', secretStore: new MemorySecretStore() });

/** Gửi một yêu cầu HTTP thật; trả mã phản hồi hoặc mã lỗi kết nối. */
function get(host: string, port: number, path: string, headers: Record<string, string> = {}) {
  return new Promise<{ status?: number; error?: string; body?: string }>((resolve) => {
    const req = request({ host, port, path, headers, timeout: 3000 }, (res) => {
      let body = '';
      res.on('data', (c: Buffer) => (body += c.toString('utf8')));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on('error', (e: NodeJS.ErrnoException) => resolve({ error: e.code ?? e.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ error: 'TIMEOUT' });
    });
    req.end();
  });
}

describe('sdlc serve (mục 5.17 của DDD-00)', () => {
  it('in địa chỉ có mã khởi động, ghi serve.lock, chỉ nghe 127.0.0.1', async () => {
    const paths = home();
    const port = 46800 + Math.floor(Math.random() * 100);
    const r = await startServe({ port: String(port) }, { paths, version: '0.0.0', doctorDeps });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    servers.push(r.server);
    expect(r.server.url).toMatch(
      new RegExp(`^http://127\\.0\\.0\\.1:${port}/#token=[A-Za-z0-9_-]{43}$`),
    );
    expect(JSON.parse(readFileSync(paths.serveLock, 'utf8'))).toMatchObject({
      port,
      pid: process.pid,
    });

    const page = await get('127.0.0.1', port, '/', { host: `127.0.0.1:${port}` });
    expect(page.status).toBe(200);
    const api = await get('127.0.0.1', port, '/api/v1/session', { host: `127.0.0.1:${port}` });
    expect(api.status).toBe(401);
    const forged = await get('127.0.0.1', port, '/', { host: `evil.example:${port}` });
    expect(forged.status).toBe(403);

    // Địa chỉ mạng nội bộ của máy (nếu có) không kết nối được.
    const lan = Object.values(networkInterfaces())
      .flat()
      .find((i) => i && i.family === 'IPv4' && !i.internal);
    if (lan) {
      const remote = await get(lan.address, port, '/');
      expect(remote.status).toBeUndefined();
      expect(remote.error).toBeDefined();
    }

    // Lần chạy thứ hai khi máy chủ đang chạy bị từ chối.
    const second = await startServe({}, { paths, version: '0.0.0', doctorDeps });
    expect(second.ok).toBe(false);

    await r.server.close();
    servers.pop();
    expect(existsSync(paths.serveLock)).toBe(false);
  });

  it('cổng bận thì thử cổng kế tiếp', async () => {
    const paths = home();
    const base = 46900 + Math.floor(Math.random() * 50);
    const first = await startServe({ port: String(base) }, { paths, version: '0', doctorDeps });
    if (!first.ok) throw new Error(first.message);
    servers.push(first.server);
    // Bản cài đặt thứ hai (thư mục dữ liệu khác) có cổng gốc trùng cổng đang bận.
    const other = home();
    const { writeFileSync } = await import('node:fs');
    writeFileSync(
      other.config,
      `schemaVersion: 1\nprojects: []\nserverHost: 127.0.0.1\nserverPort: ${base}\n`,
    );
    const second = await startServe({}, { paths: other, version: '0', doctorDeps });
    if (!second.ok) throw new Error(second.message);
    servers.push(second.server);
    expect(second.server.port).toBe(base + 1);
  });

  it('--port sai: SYS-02', () => {
    expect(parsePort('80')).toBe('invalid');
    expect(parsePort('abc')).toBe('invalid');
    expect(parsePort('4690')).toBe(4690);
    expect(parsePort(undefined)).toBeUndefined();
  });
});
