// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { formatPercent, ProjectOverview, totalCoverage, truncPercent } from './ProjectOverview.js';

afterEach(cleanup);

const gates = Array.from({ length: 8 }, (_, i) => ({
  gate: i + 1,
  status: i < 2 ? 'signed' : i === 2 ? 'drafting' : 'not_open',
  part: 'whole',
}));
const OVERVIEW = {
  project: { code: 'SDLC-STUDIO', name: 'SDLC Studio', mainBranch: 'main' },
  gates,
  coverage: [
    { upper: 'BO', lower: 'BRQ', total: 8, covered: 8, percent: '100.0' },
    { upper: 'FR', lower: 'BR', total: 219, covered: 84, percent: '38.3' },
    { upper: 'TC', lower: 'DEF', total: 0, covered: 0 },
  ],
  crNew: 1,
  crApproved: 0,
  crInProgress: 2,
};

describe('SCR-04 Tổng quan dự án', () => {
  it('tỷ lệ cắt xuống 1 chữ số thập phân (BR-COR-21)', () => {
    expect(truncPercent(84, 219)).toBe(38.3);
    expect(truncPercent(2, 3)).toBe(66.6);
    expect(truncPercent(0, 0)).toBeUndefined();
    expect(totalCoverage(OVERVIEW.coverage)).toEqual({ covered: 92, total: 227 });
    expect(formatPercent(98.6, 'vi')).toBe('98,6 %');
    expect(formatPercent(98.6, 'en')).toBe('98.6%');
    expect(formatPercent(undefined, 'vi')).toBe('Không áp dụng');
  });

  it('DEF-P4-003: tỷ lệ luôn 1 chữ số thập phân theo ngôn ngữ, "Không áp dụng" khi tổng bằng 0', () => {
    expect(formatPercent(75, 'vi')).toBe('75,0 %');
    expect(formatPercent(100, 'vi')).toBe('100,0 %');
    expect(formatPercent(100, 'en')).toBe('100.0%');
    expect(formatPercent(truncPercent(1999, 2000), 'vi')).toBe('99,9 %');
    expect(formatPercent(truncPercent(39, 41), 'vi')).toBe('95,1 %');
    expect(formatPercent(truncPercent(1, 0), 'en')).toBe('Not applicable');
  });

  it('8 ô giai đoạn kèm trạng thái cổng, tỷ lệ truy vết, số CR đang mở', async () => {
    renderScreen(<ProjectOverview />, {
      path: '/p/SDLC-STUDIO',
      route: '/p/:projectId',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO/overview': { status: 200, body: OVERVIEW },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
    );
    expect(document.querySelectorAll('[data-stage]')).toHaveLength(8);
    expect(screen.getAllByText('Đã ký')).toHaveLength(2);
    expect(screen.getByTestId('trace-percent').textContent).toBe('40,5 %');
    expect(screen.getByText('38,3 %')).toBeTruthy();
    // Số CR đang mở; "3" của thanh điều hướng (nhóm giai đoạn 3) nằm ngoài `main`.
    expect(within(screen.getByRole('main')).getByText('3')).toBeTruthy();
    expect(screen.getByText('2 / 8')).toBeTruthy();
    expect(screen.getByText('SDLC-STUDIO · nhánh main')).toBeTruthy();
  });

  it('dự án chưa có mã nào: trạng thái rỗng', async () => {
    renderScreen(<ProjectOverview />, {
      path: '/p/A',
      route: '/p/:projectId',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/A/overview': {
          status: 200,
          body: { ...OVERVIEW, coverage: [{ upper: 'BO', lower: 'BRQ', total: 0, covered: 0 }] },
        },
      },
    });
    await screen.findByText('Dự án chưa có tài liệu nào');
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('empty');
  });

  it('không có quyền: hiện ERR-PRJ-05 của máy chủ, không thay bằng ERR-PRJ-06', async () => {
    renderScreen(<ProjectOverview />, {
      path: '/p/A',
      route: '/p/:projectId',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/A/overview': { status: 403, body: { code: 'ERR-PRJ-05', message: 'x' } },
      },
    });
    await screen.findByText('Bạn không có quyền thực hiện thao tác này');
    expect(document.querySelector('[data-err="ERR-PRJ-05"]')).toBeTruthy();
  });
});
