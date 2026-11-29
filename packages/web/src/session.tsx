/**
 * Phiên làm việc của giao diện web (CMP-15, mục 5.15 của DDD-00).
 *
 * `sdlc serve` mở trình duyệt với mã khởi động dùng một lần ở phần sau dấu `#` (`#token=...`), nên
 * mã không đi vào nhật ký máy chủ hay tiêu đề Referer. Giao diện đọc mã, xóa nó khỏi thanh địa
 * chỉ, đổi lấy cookie phiên (`exchangeToken`) rồi mới đọc phiên (`getSession`). Không có phiên
 * hoặc phiên hết hạn (401) thì hiện hướng dẫn mở lại địa chỉ mà `sdlc serve` in ra.
 */
import { Alert } from '@mantine/core';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';

import type { ApiClient } from './api/client.js';
import { exchangeToken, useApi, useSession } from './api/endpoints.js';
import { AppShell, Screen } from './components/AppShell.js';
import { ErrorAlert, LoadingBlock } from './components/DataState.js';
import { initialLanguage } from './i18n.js';

/** Báo cho cả ứng dụng biết máy chủ vừa trả 401. */
export function createUnauthorizedSignal() {
  let fired = false;
  const listeners = new Set<() => void>();
  return {
    fire() {
      if (fired) return;
      fired = true;
      for (const l of listeners) l();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    get: () => fired,
  };
}
export type UnauthorizedSignal = ReturnType<typeof createUnauthorizedSignal>;

/** Lấy mã khởi động từ phần sau dấu `#` và xóa nó khỏi thanh địa chỉ. */
export function takeTokenFromHash(): string | undefined {
  if (typeof location === 'undefined' || location.hash.length < 2) return undefined;
  const token = new URLSearchParams(location.hash.slice(1)).get('token') ?? undefined;
  if (token !== undefined) history.replaceState(null, '', `${location.pathname}${location.search}`);
  return token;
}

// Mỗi mã chỉ đổi một lần, kể cả khi React chạy hiệu ứng hai lần ở chế độ phát triển.
const exchanges = new Map<string, Promise<boolean>>();
function exchangeOnce(api: ApiClient, token: string): Promise<boolean> {
  let p = exchanges.get(token);
  if (!p) {
    p = exchangeToken(api, token).then(
      () => true,
      () => false,
    );
    exchanges.set(token, p);
  }
  return p;
}

type Exchange = 'pending' | 'done' | 'failed';

function NoSession({ failed }: { readonly failed: boolean }) {
  const { t } = useTranslation();
  return (
    <AppShell>
      <Screen scr="SESSION" state="error" narrow>
        <Alert color="yellow" variant="light" role="alert" title={t('session.noSessionTitle')}>
          {failed ? t('session.exchangeFailed') : t('session.noSessionBody')}
        </Alert>
      </Screen>
    </AppShell>
  );
}

export interface SessionGateProps {
  readonly unauthorized: UnauthorizedSignal;
  readonly children: ReactNode;
}

/** Đổi mã khởi động, đọc phiên, chuyển hướng theo trạng thái thiết lập lần đầu. */
export function SessionGate({ unauthorized, children }: SessionGateProps) {
  const api = useApi();
  const [token] = useState(takeTokenFromHash);
  const [exchange, setExchange] = useState<Exchange>(token ? 'pending' : 'done');
  useEffect(() => {
    if (!token) return;
    let live = true;
    void exchangeOnce(api, token).then((ok) => {
      if (live) setExchange(ok ? 'done' : 'failed');
    });
    return () => {
      live = false;
    };
  }, [api, token]);

  if (exchange === 'pending') return <BootLoading />;
  return (
    <SessionReady unauthorized={unauthorized} exchangeFailed={exchange === 'failed'}>
      {children}
    </SessionReady>
  );
}

function BootLoading() {
  return (
    <AppShell>
      <Screen scr="SESSION" state="loading" narrow>
        <LoadingBlock rows={2} />
      </Screen>
    </AppShell>
  );
}

function SessionReady({
  unauthorized,
  exchangeFailed,
  children,
}: {
  readonly unauthorized: UnauthorizedSignal;
  readonly exchangeFailed: boolean;
  readonly children: ReactNode;
}) {
  const session = useSession();
  const location = useLocation();
  const lost = useSyncExternalStore(unauthorized.subscribe, unauthorized.get, unauthorized.get);
  const { i18n } = useTranslation();
  const sessionLanguage = session.data?.uiLanguage;
  useEffect(() => {
    // Chưa chọn ngôn ngữ ở thanh trên thì theo ngôn ngữ giao diện của người dùng cục bộ.
    const lng = initialLanguage(sessionLanguage);
    if (sessionLanguage !== undefined && i18n.language !== lng) void i18n.changeLanguage(lng);
  }, [i18n, sessionLanguage]);
  if (lost || (session.isError && session.error.status === 401)) {
    return <NoSession failed={exchangeFailed} />;
  }
  if (session.isError) {
    return (
      <AppShell>
        <Screen scr="SESSION" state="error" narrow>
          <ErrorAlert error={session.error} onRetry={() => void session.refetch()} />
        </Screen>
      </AppShell>
    );
  }
  if (session.isPending) return <BootLoading />;
  const atSetup = location.pathname === '/setup';
  if (!session.data.setupDone && !atSetup) return <Navigate to="/setup" replace />;
  if (session.data.setupDone && atSetup) return <Navigate to="/projects" replace />;
  return <>{children}</>;
}
