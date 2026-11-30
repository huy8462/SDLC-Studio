/** Gốc của ứng dụng: chủ đề, ngôn ngữ, bộ đệm dữ liệu, lớp gọi API, phiên, định tuyến. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { i18n as I18n } from 'i18next';
import { useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';

import { createApiClient, type ApiClient } from './api/client.js';
import { ApiContext } from './api/endpoints.js';
import { createI18n } from './i18n.js';
import { createUnauthorizedSignal, SessionGate, type UnauthorizedSignal } from './session.js';
import { theme } from './theme.js';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      // Lỗi hiện ngay với nút "Thử lại" (ERR-PRJ-06); không tự thử lại ngầm.
      queries: { retry: false, refetchOnWindowFocus: false, staleTime: 5_000 },
      mutations: { retry: false },
    },
  });
}

export interface ProvidersProps {
  readonly api: ApiClient;
  readonly i18n: I18n;
  readonly queryClient: QueryClient;
  readonly children: ReactNode;
}

/**
 * Các nhà cung cấp chung. MantineProvider không tự chèn thẻ `<style>` (bị CSP `default-src 'self'`
 * chặn): biến CSS của chủ đề nằm trong `styles/tokens.generated.css`.
 */
export function Providers({ api, i18n, queryClient, children }: ProvidersProps) {
  return (
    <MantineProvider
      theme={theme}
      forceColorScheme="light"
      withCssVariables={false}
      withGlobalClasses={false}
    >
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <ApiContext.Provider value={api}>{children}</ApiContext.Provider>
        </QueryClientProvider>
      </I18nextProvider>
    </MantineProvider>
  );
}

export function App({ children }: { readonly children: ReactNode }) {
  const [state] = useState(() => {
    const unauthorized: UnauthorizedSignal = createUnauthorizedSignal();
    const api = createApiClient({ onUnauthorized: () => unauthorized.fire() });
    return { unauthorized, api, i18n: createI18n(), queryClient: createQueryClient() };
  });
  return (
    <Providers api={state.api} i18n={state.i18n} queryClient={state.queryClient}>
      <SessionGate unauthorized={state.unauthorized}>{children}</SessionGate>
    </Providers>
  );
}
