import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MemorySecretStore } from '../install/secret-store.js';
import type { Environment } from '../project/environments.js';
import { callSut, environmentSecretKey, failureEvidence, maskHeaders, sutUrl } from './call-sut.js';

let server: Server;
let base: string;
let hits: { method: string; url: string; headers: IncomingHttpHeaders; body: string }[];

beforeEach(async () => {
  hits = [];
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (c: Buffer) => (body += c.toString('utf8')));
    req.on('end', () => {
      hits.push({ method: req.method ?? '', url: req.url ?? '', headers: req.headers, body });
      const url = req.url ?? '/';
      if (url.endsWith('/slow')) return; // không trả lời
      if (url.endsWith('/redirect')) return res.writeHead(302, { Location: '/x' }).end();
      if (url.endsWith('/echo-auth'))
        return res
          .writeHead(200, { 'Content-Type': 'text/plain', 'Set-Cookie': 'sid=abc' })
          .end(`auth=${req.headers.authorization ?? ''}`);
      if (url.endsWith('/missing')) return res.writeHead(404).end('{"error":"none"}');
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ got: body ? (JSON.parse(body) as unknown) : null }));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
});

const env = (extra: Partial<Environment> = {}): Environment => ({
  name: 'SIT',
  kind: 'sit',
  address: base,
  isProduction: false,
  usesSampleData: true,
  ...extra,
});

describe('http.callSut (API-10, TSK-133)', () => {
  it('BR-S6-04: địa chỉ tuyệt đối khác nguồn gốc bị từ chối, không gửi gì', async () => {
    for (const path of [
      'http://example.com/x',
      '//example.com/x',
      'x',
      '/\\example.com',
      '/a\nb',
    ]) {
      const r = await callSut(env(), { method: 'GET', path });
      expect(r.ok ? '' : r.error.code).toBe('SYS-02');
    }
    expect(hits).toHaveLength(0);
  });

  it('BR-S6-04: giữ phần đường dẫn của địa chỉ gốc, không cho ra ngoài', () => {
    const u = sutUrl('http://h:8080/app', '/api/x');
    expect(u.ok && u.value.href).toBe('http://h:8080/app/api/x');
    expect(sutUrl('http://h:8080/app', '/../admin').ok).toBe(false);
    expect(sutUrl('http://h:8080/app/', '/').ok).toBe(true);
  });

  it('môi trường production hoặc không có địa chỉ: ERR-S6-01', async () => {
    const p = await callSut(env({ kind: 'production', isProduction: true }), {
      method: 'GET',
      path: '/',
    });
    expect(p.ok ? '' : p.error.code).toBe('ERR-S6-01');
    const n = await callSut(
      { name: 'X', kind: 'sit', isProduction: false, usesSampleData: false },
      { method: 'GET', path: '/' },
    );
    expect(n.ok ? '' : n.error.code).toBe('ERR-S6-01');
    expect(hits).toHaveLength(0);
  });

  it('gửi thân JSON, đọc phản hồi JSON, trả mã và thời gian', async () => {
    const r = await callSut(env(), { method: 'POST', path: '/items', body: { a: 1 } });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.status).toBe(201);
    expect(r.value.body).toEqual({ got: { a: 1 } });
    expect(r.value.durationMs).toBeGreaterThanOrEqual(0);
    expect(hits[0]?.headers['content-type']).toBe('application/json');
    expect(r.value.evidence.request.body).toBe('{"a":1}');
  });

  it('BR-S6-04: tiêu đề Authorization lấy từ kho bí mật, không có trong bằng chứng', async () => {
    const secrets = new MemorySecretStore();
    const token = 'Bearer sut-secret-token-123456';
    await secrets.set(environmentSecretKey('sit-local'), token);
    const r = await callSut(
      env({ secretRef: 'sit-local' }),
      { method: 'GET', path: '/echo-auth', headers: { 'X-Api-Key': 'k-1234567890' } },
      { secrets },
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(hits[0]?.headers.authorization).toBe(token);
    const evidence = JSON.stringify(r.value.evidence);
    expect(evidence).not.toContain('sut-secret-token');
    expect(evidence).not.toContain('k-1234567890');
    expect(evidence).not.toContain('sid=abc');
    expect(r.value.evidence.request.headers['authorization']).toBe('***');
    expect(r.value.evidence.response?.body).toBe('auth=***');
  });

  it('kho bí mật dạng JSON nhiều tiêu đề; thiếu bí mật là ERR-S6-07', async () => {
    const secrets = new MemorySecretStore();
    await secrets.set(
      environmentSecretKey('sit-cookie'),
      JSON.stringify({ Cookie: 'session=abcdefgh12345' }),
    );
    const r = await callSut(
      env({ secretRef: 'sit-cookie' }),
      { method: 'GET', path: '/x' },
      {
        secrets,
      },
    );
    expect(r.ok).toBe(true);
    expect(hits[0]?.headers.cookie).toBe('session=abcdefgh12345');
    const missing = await callSut(
      env({ secretRef: 'none' }),
      { method: 'GET', path: '/x' },
      { secrets },
    );
    expect(missing.ok ? '' : missing.error.code).toBe('ERR-S6-07');
  });

  it('không theo chuyển hướng, không gọi lại khi 404', async () => {
    const r = await callSut(env(), { method: 'GET', path: '/redirect' });
    expect(r.ok && r.value.status).toBe(302);
    const m = await callSut(env(), { method: 'GET', path: '/missing' });
    expect(m.ok && m.value.status).toBe(404);
    expect(hits.map((h) => h.url)).toEqual(['/redirect', '/missing']);
  });

  it('quá thời gian: ERR-S6-07, có bằng chứng yêu cầu, chỉ một lần gọi', async () => {
    const r = await callSut(env(), { method: 'GET', path: '/slow' }, { timeoutMs: 200 });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.code).toBe('ERR-S6-07');
    expect(r.error.params['reason']).toBe('timeout');
    expect(failureEvidence(r.error)?.request.url).toBe(`${base}/slow`);
    expect(hits).toHaveLength(1);
  });

  it('máy chủ không chạy: ERR-S6-07 network', async () => {
    const dead = env({ address: 'http://127.0.0.1:1' });
    const r = await callSut(dead, { method: 'GET', path: '/' });
    expect(r.ok ? '' : r.error.params['reason']).toBe('network');
  });

  it('maskHeaders che tiêu đề xác thực và tên giống bí mật', () => {
    expect(
      maskHeaders({ Authorization: 'a', 'X-Csrf-Token': 'b', Accept: 'json', 'Set-Cookie': 'c' }),
    ).toEqual({ authorization: '***', 'x-csrf-token': '***', accept: 'json', 'set-cookie': '***' });
  });
});
