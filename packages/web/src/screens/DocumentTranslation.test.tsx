// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { DocumentView } from './DocumentView.js';

vi.mock('../lib/mermaid-client.js', () => ({
  renderMermaid: vi.fn(async () => ({ svg: '<svg></svg>', css: '' })),
}));

afterEach(cleanup);

const H = (n: number) => String(n).repeat(64).slice(0, 64);
const SOURCE = [
  '---',
  'sdlc: 1',
  'id: SRS-01',
  'translationOf: SRS-01',
  '---',
  '# SRS-01. Sample specification',
  '',
  '## 1. Functional requirements',
  '',
  'Text one.',
  '',
  '## 2. Rules',
  '',
  'Text two.',
  '',
].join('\n');
const META = {
  docId: 'SRS-01',
  type: 'SRS',
  stage: 2,
  version: '0.1',
  title: 'Đặc tả mẫu',
  status: 'draft',
  contentCommit: 'a'.repeat(40),
};
const VI = { ...META, language: 'vi' };
const EN = { ...META, language: 'en', title: 'Sample specification', translationOf: 'SRS-01' };
const EN_VIEW = {
  document: EN,
  sections: [
    {
      id: 'srs-01',
      title: 'SRS-01. Sample specification',
      level: 1,
      lineStart: 6,
      lineEnd: 15,
      hash: H(1),
    },
    {
      id: '1',
      title: '1. Functional requirements',
      level: 2,
      lineStart: 8,
      lineEnd: 11,
      hash: H(2),
    },
    {
      id: '2',
      title: '2. Rules',
      level: 2,
      lineStart: 12,
      lineEnd: 15,
      hash: H(3),
      translationStale: true,
    },
  ],
  blob: H(4),
  violationCounts: { bad_format: 0, duplicate: 0, dangling: 0, orphan: 0, rule: 0 },
  openItems: [],
  source: SOURCE,
};
const BASE = '/projects/SDLC-STUDIO';
const STATUS = [
  { sectionId: '1', title: '1. Functional requirements', status: 'in_sync', sourceHash: H(5) },
  { sectionId: '2', title: '2. Rules', status: 'stale', sourceHash: H(6) },
];

function open(lang: 'vi' | 'en', handlers: Record<string, unknown> = {}) {
  return renderScreen(<DocumentView />, {
    path: '/p/SDLC-STUDIO/doc/SRS-01?lang=en',
    route: '/p/:projectId/doc/:docId',
    lang,
    handlers: {
      'GET /session': SESSION,
      [`GET ${BASE}/documents/SRS-01`]: { status: 200, body: EN_VIEW },
      [`GET ${BASE}/documents`]: { status: 200, body: [VI, EN] },
      [`POST ${BASE}/trace/check`]: {
        status: 200,
        body: { commit: 'a', violations: [], coverage: [] },
      },
      [`GET ${BASE}/documents/SRS-01/translation`]: {
        status: 200,
        body: { stage: 2, sections: STATUS },
      },
      ...(handlers as object),
    },
  });
}

describe('SCR-07 bản dịch chưa cập nhật (TSK-067)', () => {
  it('thẻ ngôn ngữ, dấu cần cập nhật và dấu ở mục lệch; dịch lại mở tiến độ tác tử', async () => {
    const r = open('vi', {
      [`POST ${BASE}/documents/SRS-01/translation`]: (body: unknown) => ({
        status: 201,
        body: { runId: 'R-1', agentType: 'translate', stage: 2, status: 'queued', body },
      }),
    });
    const tabs = await screen.findByRole('navigation', { name: 'Ngôn ngữ của tài liệu' });
    expect(await screen.findByText('chưa cập nhật')).toBeTruthy();
    expect(tabs.textContent).toContain('English');
    expect(await screen.findByTestId('translation-behind')).toBeTruthy();
    expect(screen.getByText('Cần cập nhật')).toBeTruthy();
    const rules = screen.getByRole('region', { name: '2. Rules' });
    expect(rules.textContent).toContain('Mục này chưa cập nhật theo bản gốc');
    const first = screen.getByRole('region', { name: '1. Functional requirements' });
    expect(first.textContent).not.toContain('chưa cập nhật theo bản gốc');
    fireEvent.click(screen.getByRole('button', { name: 'Dịch lại bằng tác tử' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/runs/R-1'),
    );
    const post = r.server.calls.find((c) => c.method === 'POST' && c.path.endsWith('/translation'));
    expect(post?.body).toEqual({ language: 'en' });
  });

  it('tiếng Anh: cùng các dấu theo ngôn ngữ giao diện', async () => {
    open('en');
    expect(await screen.findByText('not up to date')).toBeTruthy();
    expect(await screen.findByText('Needs update')).toBeTruthy();
    expect(screen.getByText('This section is behind the original')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Translate again with the agent' })).toBeTruthy();
  });

  it('bản dịch đã đồng bộ thì không có dấu và không có nút dịch lại', async () => {
    open('vi', {
      [`GET ${BASE}/documents/SRS-01`]: {
        status: 200,
        body: {
          ...EN_VIEW,
          sections: EN_VIEW.sections.map((s) => ({ ...s, translationStale: false })),
        },
      },
      [`GET ${BASE}/documents/SRS-01/translation`]: {
        status: 200,
        body: { stage: 2, sections: STATUS.map((s) => ({ ...s, status: 'in_sync' })) },
      },
    });
    await screen.findByRole('region', { name: '2. Rules' });
    await waitFor(() => expect(screen.queryByText('chưa cập nhật')).toBeNull());
    expect(screen.queryByTestId('translation-behind')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Dịch lại bằng tác tử' })).toBeNull();
  });

  it('chưa có bản dịch thì có nút dịch sang ngôn ngữ còn lại', async () => {
    const r = open('vi', {
      [`GET ${BASE}/documents`]: { status: 200, body: [VI] },
      [`POST ${BASE}/documents/SRS-01/translation`]: {
        status: 409,
        body: { code: 'ERR-AIC-06', message: 'x' },
      },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Dịch sang English bằng tác tử' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(r.server.calls.some((c) => c.method === 'GET' && c.path.endsWith('/translation'))).toBe(
      false,
    );
  });
});
