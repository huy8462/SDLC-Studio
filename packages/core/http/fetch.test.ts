import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeClock } from '../kernel/index.js';
import { checkLink, hostAllowed, isPrivateAddress, type CheckLinkOptions } from './fetch.js';

const clock = new FakeClock('2026-11-30T08:00:00Z');

let server: Server;
let base: string;
let hits: { method: string; url: string; ua: string }[];
let fail503 = 0;

beforeEach(async () => {
  hits = [];
  fail503 = 0;
  server = createServer((req, res) => {
    hits.push({
      method: req.method ?? '',
      url: req.url ?? '',
      ua: req.headers['user-agent'] ?? '',
    });
    const url = req.url ?? '/';
    const hop = /^\/r\/(\d+)\/(\d+)$/.exec(url);
    if (hop) {
      // /r/<còn lại>/<đích>: chuyển hướng <còn lại> lần rồi tới /ok.
      const left = Number(hop[1]);
      res.writeHead(302, { Location: left <= 1 ? '/ok' : `/r/${left - 1}/0` });
      return res.end();
    }
    if (url === '/ok') return res.writeHead(200).end('ok');
    if (url === '/no-head') return res.writeHead(req.method === 'HEAD' ? 405 : 200).end();
    if (url === '/missing') return res.writeHead(404).end();
    if (url === '/flaky') {
      fail503 += 1;
      return res.writeHead(fail503 <= 2 ? 503 : 200).end();
    }
    if (url === '/down') return res.writeHead(503).end();
    if (url === '/slow') return; // không trả lời
    if (url === '/to-private') {
      res.writeHead(301, { Location: 'http://10.1.2.3/x' });
      return res.end();
    }
    res.writeHead(500).end();
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
});

/** Máy chủ thử ở 127.0.0.1: chỉ cho địa chỉ này, còn lại theo dải nội bộ như mặc định. */
const LOCAL: CheckLinkOptions = {
  clock,
  isBlocked: (a) => a !== '127.0.0.1' && isPrivateAddress(a),
  sleep: async () => {},
  timeoutMs: 300,
};

describe('dải nội bộ và danh sách cho phép (API-06)', () => {
  it('nhận biết địa chỉ nội bộ, kể cả IPv6 và IPv4 ánh xạ', () => {
    for (const a of [
      '127.0.0.1',
      '10.0.0.5',
      '172.16.3.4',
      '172.31.255.255',
      '192.168.1.1',
      '169.254.169.254',
      '0.0.0.0',
      '::1',
      '::',
      'fd00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '[::1]',
    ]) {
      expect(isPrivateAddress(a), a).toBe(true);
    }
    for (const a of ['8.8.8.8', '172.32.0.1', '1.1.1.1', '2606:4700:4700::1111']) {
      expect(isPrivateAddress(a), a).toBe(false);
    }
    expect(hostAllowed('docs.example.com', ['example.com'])).toBe(true);
    expect(hostAllowed('badexample.com', ['example.com'])).toBe(false);
    expect(hostAllowed('any.org', undefined)).toBe(true);
  });

  it('đích 127.0.0.1, 10.x, 169.254.x, localhost bị từ chối trước khi gửi yêu cầu', async () => {
    for (const url of [
      'http://127.0.0.1:1/x',
      'http://10.0.0.1/x',
      'http://169.254.169.254/latest/meta-data',
      'http://[::1]/x',
      'http://localhost:1/x',
    ]) {
      const r = await checkLink(url, { clock, sleep: async () => {} });
      expect(r, url).toMatchObject({ pass: false, failure: 'blocked', redirects: 0 });
      expect(r.finalStatus).toBeUndefined();
    }
    const port = new URL(base).port;
    // Máy chủ thử chạy ở 127.0.0.1 nên mặc định cũng bị chặn, không có yêu cầu nào tới.
    expect((await checkLink(`http://localhost:${port}/ok`, { clock })).failure).toBe('blocked');
    expect(hits).toEqual([]);
  });

  it('đích ngoài danh sách cho phép, giao thức khác http(s), địa chỉ sai', async () => {
    expect(await checkLink(`${base}/ok`, { ...LOCAL, allowHosts: ['example.com'] })).toMatchObject({
      pass: false,
      failure: 'not_allowed',
    });
    expect((await checkLink('ftp://example.com/x', LOCAL)).failure).toBe('invalid_url');
    expect((await checkLink('không phải địa chỉ', LOCAL)).failure).toBe('invalid_url');
    expect(hits).toEqual([]);
  });
});

describe('checkLink với máy chủ thử cục bộ (API-06)', () => {
  it('200 thì đạt; gửi HEAD với User-Agent cố định; ghi thời điểm kiểm tra', async () => {
    const r = await checkLink(`${base}/ok`, LOCAL);
    expect(r).toEqual({
      url: `${base}/ok`,
      checkedAt: '2026-11-30T08:00:00Z',
      finalStatus: 200,
      pass: true,
      redirects: 0,
    });
    expect(hits).toEqual([{ method: 'HEAD', url: '/ok', ua: 'SDLC-Studio-link-check/1' }]);
  });

  it('HEAD bị từ chối thì gửi lại bằng GET; 404 thì không đạt', async () => {
    expect(await checkLink(`${base}/no-head`, LOCAL)).toMatchObject({
      pass: true,
      finalStatus: 200,
    });
    expect(hits.map((h) => h.method)).toEqual(['HEAD', 'GET']);
    expect(await checkLink(`${base}/missing`, LOCAL)).toMatchObject({
      pass: false,
      finalStatus: 404,
    });
  });

  it('5 lần chuyển hướng thì đạt; 6 lần thì dừng ở lần thứ 6, không đạt', async () => {
    expect(await checkLink(`${base}/r/5/0`, LOCAL)).toMatchObject({ pass: true, redirects: 5 });
    hits = [];
    const six = await checkLink(`${base}/r/6/0`, LOCAL);
    expect(six).toMatchObject({
      pass: false,
      redirects: 5,
      finalStatus: 302,
      failure: 'too_many_redirects',
    });
    expect(hits).toHaveLength(6);
  });

  it('chuyển hướng tới địa chỉ nội bộ bị chặn', async () => {
    expect(await checkLink(`${base}/to-private`, LOCAL)).toMatchObject({
      pass: false,
      failure: 'blocked',
      redirects: 1,
    });
  });

  it('5xx thử lại tối đa 2 lần, cách 5 giây; quá thời gian thì không có mã phản hồi', async () => {
    const waits: number[] = [];
    const sleep = async (ms: number) => void waits.push(ms);
    expect(await checkLink(`${base}/flaky`, { ...LOCAL, sleep })).toMatchObject({
      pass: true,
      finalStatus: 200,
    });
    expect(waits).toEqual([5000, 5000]);
    waits.length = 0;
    expect(await checkLink(`${base}/down`, { ...LOCAL, sleep })).toMatchObject({
      pass: false,
      finalStatus: 503,
    });
    expect(waits).toEqual([5000, 5000]);
    hits = [];
    const slow = await checkLink(`${base}/slow`, { ...LOCAL, timeoutMs: 100 });
    expect(slow).toMatchObject({ pass: false, failure: 'timeout' });
    expect(slow.finalStatus).toBeUndefined();
    expect(hits).toHaveLength(3);
  });
});
