// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { RESOURCES } from '../i18n.js';
import { renderScreen } from '../test/render.js';
import { AppShell, PageHeader, Screen } from './AppShell.js';

afterEach(cleanup);

function Shell() {
  return (
    <AppShell
      user={{ displayName: 'Minh An' }}
      project={{ code: 'SDLC-STUDIO', name: 'SDLC Studio' }}
    >
      <Screen scr="SCR-04" state="default">
        <PageHeader title="x" />
      </Screen>
    </AppShell>
  );
}

/** Mọi chuỗi của khung trang trong một ngôn ngữ. */
const shellStrings = (lang: 'vi' | 'en') => {
  const r = RESOURCES[lang].translation;
  return [r.app.name, r.app.allRoles, r.nav.overview, r.nav.settings, r.nav.users, r.nav.config];
};

describe('khung trang', () => {
  it('đổi ngôn ngữ đổi toàn bộ chuỗi của khung trang', async () => {
    const r = renderScreen(<Shell />, {
      path: '/p/SDLC-STUDIO',
      handlers: { 'PUT /settings/ui-language': { status: 204 } },
    });
    const vi = shellStrings('vi');
    const en = shellStrings('en');
    const text = () => document.body.textContent ?? '';
    for (const s of vi.slice(1)) expect(text()).toContain(s);
    expect(document.documentElement.lang).toBe('vi');
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: RESOURCES.vi.translation.app.langToggleTitle }),
      );
    });
    for (const s of en.slice(1)) expect(text()).toContain(s);
    for (const s of vi.slice(1)) expect(text()).not.toContain(s);
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('sdlc.uiLanguage')).toBe('en');
    // Có người dùng cục bộ thì lựa chọn được lưu vào cấu hình (FR-PUB-09).
    await waitFor(() =>
      expect(r.server.calls.find((c) => c.method === 'PUT')?.body).toEqual({ uiLanguage: 'en' }),
    );
    localStorage.clear();
  });

  it('phần tử gốc của màn hình mang data-scr và data-state', () => {
    renderScreen(<Shell />, { path: '/p/SDLC-STUDIO' });
    const main = document.querySelector('main');
    expect(main?.getAttribute('data-scr')).toBe('SCR-04');
    expect(main?.getAttribute('data-state')).toBe('default');
  });

  it('thanh điều hướng của dự án trỏ tới SCR-04, SCR-09, SCR-25 đến SCR-29, SCR-31 đến SCR-37, SCR-39 đến SCR-46, SCR-47 đến SCR-52, SCR-57 đến SCR-60, SCR-62 đến SCR-80, SCR-13, SCR-14, SCR-22, SCR-17, SCR-18, SCR-05, SCR-19, SCR-20, SCR-21', () => {
    renderScreen(<Shell />, { path: '/p/SDLC-STUDIO' });
    const hrefs = [...document.querySelectorAll('nav a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/p/SDLC-STUDIO',
      '/p/SDLC-STUDIO/cr',
      '/p/SDLC-STUDIO/export',
      '/p/SDLC-STUDIO/stage/1/idea',
      '/p/SDLC-STUDIO/stage/1/clarify',
      '/p/SDLC-STUDIO/stage/1/market',
      '/p/SDLC-STUDIO/stage/1/objectives',
      '/p/SDLC-STUDIO/stage/1/open-items',
      '/p/SDLC-STUDIO/stage/2/brd-review',
      '/p/SDLC-STUDIO/stage/2/functions',
      '/p/SDLC-STUDIO/stage/2/spec',
      '/p/SDLC-STUDIO/stage/2/screens',
      '/p/SDLC-STUDIO/stage/2/api',
      '/p/SDLC-STUDIO/stage/2/diagrams',
      '/p/SDLC-STUDIO/stage/2/quality',
      '/p/SDLC-STUDIO/stage/3/constraints',
      '/p/SDLC-STUDIO/stage/3/options',
      '/p/SDLC-STUDIO/stage/3/adrs',
      '/p/SDLC-STUDIO/stage/3/architecture',
      '/p/SDLC-STUDIO/stage/3/assignment',
      '/p/SDLC-STUDIO/stage/3/data-model',
      '/p/SDLC-STUDIO/stage/3/api-spec',
      '/p/SDLC-STUDIO/stage/3/threats',
      '/p/SDLC-STUDIO/stage/4/tokens',
      '/p/SDLC-STUDIO/stage/4/flows',
      '/p/SDLC-STUDIO/stage/4/screens',
      '/p/SDLC-STUDIO/stage/4/prototype',
      '/p/SDLC-STUDIO/stage/4/screenshots',
      '/p/SDLC-STUDIO/stage/4/a11y',
      '/p/SDLC-STUDIO/stage/5/plans',
      '/p/SDLC-STUDIO/stage/5/trace',
      '/p/SDLC-STUDIO/stage/5/tools',
      '/p/SDLC-STUDIO/stage/6/test-plan',
      '/p/SDLC-STUDIO/stage/6/test-cases',
      '/p/SDLC-STUDIO/stage/6/coverage',
      '/p/SDLC-STUDIO/stage/6/runs',
      '/p/SDLC-STUDIO/stage/6/defects',
      '/p/SDLC-STUDIO/stage/6/uat',
      '/p/SDLC-STUDIO/stage/6/acceptance',
      '/p/SDLC-STUDIO/stage/7/environments',
      '/p/SDLC-STUDIO/stage/7/pipeline',
      '/p/SDLC-STUDIO/stage/7/performance',
      '/p/SDLC-STUDIO/stage/7/permits',
      '/p/SDLC-STUDIO/stage/7/findings',
      '/p/SDLC-STUDIO/stage/7/checklist',
      '/p/SDLC-STUDIO/stage/7/rollback',
      '/p/SDLC-STUDIO/stage/7/evidence',
      '/p/SDLC-STUDIO/stage/7/releases',
      '/p/SDLC-STUDIO/stage/8/ops',
      '/p/SDLC-STUDIO/stage/8/alerts',
      '/p/SDLC-STUDIO/stage/8/trials',
      '/p/SDLC-STUDIO/stage/8/user-guide',
      '/p/SDLC-STUDIO/stage/8/gallery',
      '/p/SDLC-STUDIO/stage/8/release-notes',
      '/p/SDLC-STUDIO/stage/8/updates',
      '/p/SDLC-STUDIO/trace/matrix',
      '/p/SDLC-STUDIO/trace/codes',
      '/p/SDLC-STUDIO/runs',
      '/p/SDLC-STUDIO/reports/usage',
      '/p/SDLC-STUDIO/reports/gates',
      '/evals',
      '/p/SDLC-STUDIO/settings',
      '/p/SDLC-STUDIO/settings/users',
      '/p/SDLC-STUDIO/settings/claude',
      '/p/SDLC-STUDIO/settings/pack',
    ]);
  });

  it('DEF-P4-046: nhóm giai đoạn 5 có mục SCR-53 và SCR-55 kèm tên song ngữ', () => {
    renderScreen(<Shell />, { path: '/p/SDLC-STUDIO' });
    const a = document.querySelector('nav a[href="/p/SDLC-STUDIO/stage/5/trace"]');
    expect(a?.textContent).toBe(RESOURCES.vi.translation.nav.codeTrace);
    expect(RESOURCES.en.translation.nav.codeTrace).toBe('FR to source code trace');
    expect(document.querySelector('nav a[href="/p/SDLC-STUDIO/stage/5/plans"]')).not.toBeNull();
  });
});
