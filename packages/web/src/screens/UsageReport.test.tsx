// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { completedRate, millions, rangeError, UsageReport } from './UsageReport.js';

afterEach(() => cleanup());

const P = '/projects/SDLC-STUDIO/reports/usage';
const row = (over: object) => ({
  runs: 1,
  completed: 1,
  durationSeconds: 600,
  inputTokens: 1_000_000,
  outputTokens: 0,
  pricedRuns: 1,
  subscriptionRuns: 0,
  unpricedRuns: 0,
  cost: '3.00',
  ...over,
});
const REPORT = {
  rows: [
    row({ stage: 1 }),
    row({ stage: 2, runs: 2, completed: 1, cost: '3.00', pricedRuns: 1, unpricedRuns: 1 }),
    row({ agentType: 'compose', runs: 2, cost: '6.00', pricedRuns: 2 }),
    row({ agentType: 'review', cost: undefined, pricedRuns: 0, unpricedRuns: 1, completed: 0 }),
    row({
      runs: 3,
      completed: 2,
      durationSeconds: 3900,
      inputTokens: 3_000_000,
      cost: '6.00',
      pricedRuns: 2,
      unpricedRuns: 1,
    }),
  ],
  totalCost: '6.00',
  unpricedRuns: 1,
};
const CONNECTION = { mode: 'api_key', models: ['m'], currency: 'USD' };

describe('SCR-17 Báo cáo thời gian và chi phí (TSK-116)', () => {
  it('hàm thuần: khoảng ngày, triệu token, tỷ lệ hoàn tất', () => {
    expect(rangeError('', '')).toBe(false);
    expect(rangeError('2026-12-02', '2026-12-01')).toBe(true);
    expect(rangeError('2026-12-01', '2026-12-01')).toBe(false);
    expect(millions(1_234_567, 'vi')).toBe('1,23');
    expect(millions(1_234_567, 'en')).toBe('1.23');
    expect(completedRate({ ...row({}), runs: 3, completed: 2 })).toBe('67 %');
  });

  it('ô tổng, bảng theo giai đoạn có dòng tổng, bảng theo loại tác tử, ghi chú chưa có đơn giá', async () => {
    const r = renderScreen(<UsageReport />, {
      path: '/p/SDLC-STUDIO/reports/usage',
      route: '/p/:projectId/reports/usage',
      handlers: {
        'GET /session': SESSION,
        'GET /connection': { status: 200, body: CONNECTION },
        [`GET ${P}`]: { status: 200, body: REPORT },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
    );
    expect(screen.getByTestId('total-time').textContent).toBe('1 giờ 05 phút');
    await waitFor(() => expect(screen.getByTestId('total-cost').textContent).toBe('6,00 USD'));
    expect(screen.getByTestId('unpriced-note').textContent).toContain('1 lần chạy');
    const stageRows = [...document.querySelectorAll('tr[data-stage]')].map((tr) =>
      tr.getAttribute('data-stage'),
    );
    expect(stageRows).toEqual(['1', '2']);
    expect(screen.getAllByText('Tổng').length).toBeGreaterThan(0);
    const review = document.querySelector('tr[data-agent="review"]');
    expect(review?.textContent).toContain('Tác tử review');
    expect(review?.textContent).toContain('–');
    expect(screen.getAllByText('Chi phí (USD)')).toHaveLength(2);
    expect(r.server.calls.find((c) => c.path === P)).toBeDefined();
  });

  it('thuê bao ghi "Thuê bao"; chưa có lần chạy là trạng thái rỗng; khoảng ngày sai không gọi máy chủ', async () => {
    const sub = row({ cost: undefined, pricedRuns: 0, subscriptionRuns: 1 });
    const r = renderScreen(<UsageReport />, {
      path: '/p/SDLC-STUDIO/reports/usage?from=2026-12-01',
      route: '/p/:projectId/reports/usage',
      handlers: {
        'GET /session': SESSION,
        'GET /connection': { status: 404 },
        [`GET ${P}`]: {
          status: 200,
          body: {
            rows: [{ ...sub, stage: 1 }, { ...sub, agentType: 'compose' }, sub],
            unpricedRuns: 0,
          },
        },
      },
    });
    await waitFor(() => expect(screen.getByTestId('total-cost').textContent).toBe('Thuê bao'));
    expect(screen.queryByTestId('unpriced-note')).toBeNull();
    fireEvent.change(screen.getByLabelText('Đến ngày'), { target: { value: '2026-11-01' } });
    await waitFor(() =>
      expect(screen.getByText('Ngày bắt đầu phải không sau ngày kết thúc')).toBeDefined(),
    );
    expect(r.server.calls.filter((c) => c.path === P)).toHaveLength(1);
  });

  it('chưa có lần chạy nào: trạng thái rỗng', async () => {
    renderScreen(<UsageReport />, {
      path: '/p/SDLC-STUDIO/reports/usage',
      route: '/p/:projectId/reports/usage',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: {
          status: 200,
          body: { rows: [row({ runs: 0, cost: undefined })], unpricedRuns: 0 },
        },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('empty'),
    );
    expect(screen.getByText('Chưa có lần chạy tác tử nào')).toBeDefined();
  });

  it('DEF-P4-049: bảng theo giai đoạn có nhóm con theo loại tác tử', async () => {
    const report = {
      ...REPORT,
      rows: [
        ...REPORT.rows.slice(0, -1),
        row({ stage: 1, agentType: 'compose' }),
        row({ stage: 2, agentType: 'compose' }),
        row({ stage: 2, agentType: 'review', cost: undefined, pricedRuns: 0, unpricedRuns: 1 }),
        REPORT.rows.at(-1),
      ],
    };
    renderScreen(<UsageReport />, {
      path: '/p/SDLC-STUDIO/reports/usage',
      route: '/p/:projectId/reports/usage',
      handlers: {
        'GET /session': SESSION,
        'GET /connection': { status: 200, body: CONNECTION },
        [`GET ${P}`]: { status: 200, body: report },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
    );
    const rows = [...document.querySelectorAll('tr[data-stage]')].map((tr) => [
      tr.getAttribute('data-stage'),
      tr.getAttribute('data-agent'),
    ]);
    expect(rows).toEqual([
      ['1', null],
      ['1', 'compose'],
      ['2', null],
      ['2', 'compose'],
      ['2', 'review'],
    ]);
    // Bảng theo loại tác tử chỉ có dòng không kèm giai đoạn.
    expect(document.querySelectorAll('tr[data-agent]:not([data-stage])')).toHaveLength(2);
  });
});
