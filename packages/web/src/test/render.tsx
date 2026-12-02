/**
 * Dựng màn hình trong jsdom cho kiểm thử: nhà cung cấp như ứng dụng thật, bộ định tuyến trong bộ
 * nhớ và máy chủ giả trả lời theo "PHƯƠNG THỨC /đường-dẫn". Chỉ dùng trong test.
 */
import { render, type RenderResult } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

import { createApiClient } from '../api/client.js';
import { createQueryClient, Providers } from '../App.js';
import { createI18n, type Language } from '../i18n.js';

/** Mantine cần vài API trình duyệt mà jsdom không có. */
export function installDomShims(): void {
  if (typeof window === 'undefined') return;
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollIntoView ??= () => undefined;
}

export type Reply =
  | { status: number; body?: unknown }
  | (() => Promise<Response>)
  | (() => { status: number; body?: unknown });
export type Handlers = Record<string, Reply | ((body: unknown) => Reply)>;

export interface Call {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

/** Máy chủ giả: khóa là "GET /projects" (đường dẫn sau /api/v1, không có chuỗi truy vấn). */
export function fakeServer(handlers: Handlers) {
  const calls: Call[] = [];
  /** "PHƯƠNG THỨC /đường-dẫn?truy-vấn" của từng lời gọi, để test kiểm chuỗi truy vấn. */
  const urls: string[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://127.0.0.1');
    const method = init?.method ?? 'GET';
    const path = url.pathname.replace(/^\/api\/v1/, '');
    // Thân multipart ghi thành đối tượng: trường chuỗi giữ nguyên, trường tệp thành `{ name }`.
    const body =
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as unknown)
        : init?.body instanceof FormData
          ? Object.fromEntries(
              [...init.body.entries()].map(([k, v]) => [
                k,
                typeof v === 'string' ? v : { name: v.name },
              ]),
            )
          : undefined;
    calls.push({ method, path, body });
    urls.push(`${method} ${path}${url.search}`);
    const h = handlers[`${method} ${path}`];
    if (h === undefined) {
      return new Response(JSON.stringify({ code: 'SYS-03', message: 'not found' }), {
        status: 404,
      });
    }
    const reply =
      typeof h === 'function' && h.length === 1 ? (h as (b: unknown) => Reply)(body) : h;
    // Hàm không tham số trả `Response` hoặc một `Reply` dạng đối tượng (trả lời đổi theo lần gọi).
    const out: unknown =
      typeof reply === 'function' ? await (reply as () => Promise<unknown> | unknown)() : reply;
    if (out instanceof Response) return out;
    const r = out as { status: number; body?: unknown };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), {
      status: r.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof globalThis.fetch;
  return { fetch, calls, urls };
}

/** Hiện đường dẫn hiện tại để test kiểm chuyển hướng. */
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

export interface RenderOptions {
  readonly path: string;
  readonly route?: string;
  readonly handlers?: Handlers;
  readonly lang?: Language;
  readonly extraRoutes?: Record<string, ReactNode>;
}

export function renderScreen(ui: ReactNode, opts: RenderOptions) {
  installDomShims();
  const server = fakeServer(opts.handlers ?? {});
  const api = createApiClient({ fetch: server.fetch, timeoutMs: 1000 });
  const i18n = createI18n(opts.lang ?? 'vi');
  const queryClient = createQueryClient();
  const result: RenderResult = render(
    <Providers api={api} i18n={i18n} queryClient={queryClient}>
      <MemoryRouter initialEntries={[opts.path]}>
        <Routes>
          <Route path={opts.route ?? opts.path} element={ui} />
          {Object.entries(opts.extraRoutes ?? {}).map(([p, el]) => (
            <Route key={p} path={p} element={el} />
          ))}
          <Route path="*" element={null} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </Providers>,
  );
  return { ...result, server, i18n, queryClient };
}

export const SESSION = {
  status: 200,
  body: {
    user: { id: 'minh-an', displayName: 'Minh An', uiLanguage: 'vi' },
    uiLanguage: 'vi',
    setupDone: true,
    version: '0.0.0',
  },
} as const;
