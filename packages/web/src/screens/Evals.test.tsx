// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { EvalRun } from '../api/endpoints.js';
import { renderScreen, SESSION, type Handlers } from '../test/render.js';
import { delta, Evals, overallDetection, overallImpact, skillVersionLabel } from './Evals.js';

afterEach(cleanup);

const OLD: EvalRun = {
  runId: '20261128T100000Z-aaaaaa',
  at: '2026-11-28T10:00:00Z',
  suiteVersion: '0.1.0',
  appVersion: '0.1.0',
  skillVersions: {},
  stages: [
    { stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' },
    {
      stage: 1,
      seededTotal: 1,
      seededFound: 1,
      detectionPercent: '100.0',
      impactExpected: 8,
      impactMatched: 8,
      impactPercent: '100.0',
      extraLines: 0,
    },
    { stage: 2, seededTotal: 2, seededFound: 2, detectionPercent: '100.0' },
  ],
};
const NEW: EvalRun = {
  ...OLD,
  runId: '20261129T100000Z-bbbbbb',
  at: '2026-11-29T10:00:00Z',
  stages: [
    { stage: 0, seededTotal: 3, seededFound: 3, detectionPercent: '100.0' },
    {
      stage: 1,
      seededTotal: 1,
      seededFound: 1,
      detectionPercent: '100.0',
      impactExpected: 12,
      impactMatched: 11,
      impactPercent: '91.6',
      extraLines: 2,
    },
    { stage: 2, seededTotal: 2, seededFound: 1, detectionPercent: '50.0' },
    { stage: 3, seededTotal: 1, seededFound: 0, note: 'Cổng của giai đoạn này chưa có CHK' },
  ],
};

function open(handlers: Handlers, lang: 'vi' | 'en' = 'vi', path = '/evals') {
  return renderScreen(<Evals />, {
    path,
    route: '/evals',
    lang,
    handlers: { 'GET /session': SESSION, ...handlers },
  });
}

const state = () => document.querySelector('main')?.getAttribute('data-state');

describe('hàm thuần của SCR-23 (TSK-074)', () => {
  it('tỷ lệ chung, tác động chung, chênh lệch theo điểm', () => {
    expect(overallDetection(NEW)).toBe(83.3);
    expect(overallImpact(NEW)).toEqual({ percent: 91.6, extra: 2, expected: 12 });
    expect(overallImpact({ ...NEW, stages: [] })).toEqual({ extra: 0, expected: 0 });
    expect(delta('91.6', '100.0')).toBe(-8.4);
    expect(delta('50.0', undefined)).toBeUndefined();
  });
});

describe('SCR-23 bộ đề đánh giá (TSK-074)', () => {
  it('so lần mới nhất với lần trước theo giai đoạn; chọn lần cũ hơn', async () => {
    open({ 'GET /evals': { status: 200, body: [NEW, OLD] } });
    await waitFor(() => expect(state()).toBe('default'));
    expect(document.querySelector('main')?.getAttribute('data-scr')).toBe('SCR-23');
    expect(screen.getByTestId('eval-detection').textContent).toBe('83,3 %');
    expect(screen.getByTestId('eval-impact').textContent).toBe('91,6 %');
    expect(screen.getByText('lần trước 100,0 %') /* DEF-P4-003 */).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'So sánh lần #2 với lần #1' })).toBeTruthy();
    const s1 = document.querySelector('tr[data-stage="1"]');
    expect(s1?.textContent).toContain('11/12 dòng (91,6 %), 2 dòng thừa');
    expect(s1?.textContent).toContain('Giảm 8,4 điểm');
    expect(s1?.className).toContain('bad');
    expect(document.querySelector('tr[data-stage="2"]')?.textContent).toContain('Giảm 50 điểm');
    expect(document.querySelector('tr[data-stage="0"]')?.textContent).toContain('Không đổi');
    expect(document.querySelector('tr[data-stage="3"]')?.textContent).toContain(
      'Cổng của giai đoạn này chưa có CHK',
    );
    fireEvent.click(screen.getByRole('link', { name: '#1' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Kết quả lần #1' })).toBeTruthy(),
    );
    expect(screen.getByText('Lần chạy đang xem')).toBeTruthy();
  });

  it('rỗng: hướng dẫn chạy lần đầu; bấm chạy gọi startEvalRun', async () => {
    let runs: EvalRun[] = [];
    const r = open({
      'GET /evals': () =>
        Promise.resolve(
          new Response(JSON.stringify(runs), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      'POST /evals': (body: unknown) => {
        expect(body).toEqual({ suitePath: '' });
        runs = [OLD];
        return { status: 201, body: OLD };
      },
    });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('Chưa chạy bộ đề đánh giá')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Chạy bộ đề đánh giá' }));
    await waitFor(() => expect(state()).toBe('default'));
    expect(r.server.calls.some((c) => c.method === 'POST')).toBe(true);
    expect(screen.getByRole('heading', { name: 'Kết quả lần #1' })).toBeTruthy();
  });

  it('tiếng Anh; lỗi tải: trạng thái lỗi', async () => {
    open({ 'GET /evals': { status: 200, body: [NEW, OLD] } }, 'en');
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByRole('heading', { level: 1, name: 'Evaluation suite' })).toBeTruthy();
    expect(screen.getByText('Run #2 compared with run #1')).toBeTruthy();
    cleanup();
    open({ 'GET /evals': { status: 500, body: {} } });
    await waitFor(() => expect(state()).toBe('error'));
  });

  it('DEF-P4-032: bảng các lần chạy có cột Phiên bản skill', async () => {
    const withSkills: EvalRun = {
      ...NEW,
      skillVersions: {
        s2: '1.1',
        s1: 'abcdef0123456789abcdef',
      } as unknown as EvalRun['skillVersions'],
    };
    open({ 'GET /evals': { status: 200, body: [withSkills, OLD] } });
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByRole('columnheader', { name: 'Phiên bản skill' })).toBeTruthy();
    const cells = screen.getAllByTestId('skill-versions').map((c) => c.textContent);
    expect(cells).toEqual(['s1 abcdef0, s2 1.1', '–']);
    expect(skillVersionLabel('1.0')).toBe('1.0');
  });
});
