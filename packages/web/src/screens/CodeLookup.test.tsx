// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { CodeLookup } from './CodeLookup.js';

afterEach(cleanup);

const entry = (code: string, extra: Record<string, unknown> = {}) => ({
  code,
  type: code.split('-')[0],
  docId: 'SRS-00',
  language: 'vi',
  sectionId: '4.1',
  line: 12,
  status: 'active',
  ...extra,
});
const NEIGHBORS = {
  entry: entry('FR-PRJ-01', { phase: 0 }),
  upper: [entry('BRQ-COR-21', { docId: 'BRD-00', sectionId: '5' })],
  lower: [entry('SCR-03', { sectionId: '7' }), entry('UC-1.1', { sectionId: '3' })],
};
const BASE = '/projects/SDLC-STUDIO/trace/codes';

function open(path: string, handlers: Record<string, unknown> = {}) {
  return renderScreen(<CodeLookup />, {
    path,
    route: '/p/:projectId/trace/codes/:code?',
    handlers: {
      'GET /session': SESSION,
      [`GET ${BASE}/FR-PRJ-01`]: { status: 200, body: NEIGHBORS },
      [`GET ${BASE}`]: { status: 200, body: [entry('FR-PRJ-01'), entry('SCR-03')] },
      ...(handlers as object),
    } as never,
  });
}

const state = () => document.querySelector('main')?.getAttribute('data-state');

describe('SCR-14 Tra cứu theo mã (FR-TRC-07)', () => {
  it('mã đang tra, tầng trên, tầng dưới; mỗi mã dẫn về tài liệu khai báo', async () => {
    open('/p/SDLC-STUDIO/trace/codes/FR-PRJ-01');
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByText('Yêu cầu chức năng')).toBeTruthy();
    expect(screen.getByText('Còn hiệu lực')).toBeTruthy();
    const upper = screen.getByRole('region', { name: 'Tầng trên' });
    expect(upper.textContent).toContain('BRQ-COR-21');
    const lower = screen.getByRole('region', { name: 'Tầng dưới' });
    expect(lower.textContent).toContain('SCR-03');
    expect(screen.getByRole('link', { name: 'BRD-00 · mục 5' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/doc/BRD-00#s-5',
    );
    expect((screen.getByLabelText('Mã cần tra') as HTMLInputElement).value).toBe('FR-PRJ-01');
  });

  it('gõ cụm từ thì tìm; gõ đúng mã thì mở mã đó', async () => {
    const r = open('/p/SDLC-STUDIO/trace/codes');
    expect(state()).toBe('default');
    fireEvent.change(screen.getByLabelText('Mã cần tra'), { target: { value: 'tạo dự án' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tra cứu' }));
    await screen.findByRole('region', { name: 'Kết quả tìm' });
    expect(r.server.calls.some((c) => c.path === BASE)).toBe(true);
    fireEvent.change(screen.getByLabelText('Mã cần tra'), { target: { value: 'fr-prj-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tra cứu' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(
        '/p/SDLC-STUDIO/trace/codes/FR-PRJ-01',
      ),
    );
  });

  it('mã không có: trạng thái rỗng; lỗi máy chủ: trạng thái lỗi', async () => {
    open('/p/SDLC-STUDIO/trace/codes/FR-PRJ-99', {
      [`GET ${BASE}/FR-PRJ-99`]: { status: 404, body: { code: 'SYS-03', message: 'x' } },
    });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('Không tìm thấy mã')).toBeTruthy();
    cleanup();
    open('/p/SDLC-STUDIO/trace/codes/FR-PRJ-98', {
      [`GET ${BASE}/FR-PRJ-98`]: { status: 500, body: {} },
    });
    await waitFor(() => expect(state()).toBe('error'));
  });

  it('nút Tạo CR từ mã này và bảng CR liên quan (TSK-072)', async () => {
    const cr = (code: string, changedCodes: string[], status: string) => ({
      code,
      title: `Tiêu đề ${code}`,
      description: 'Mô tả đủ dài.',
      changedCodes,
      createdBy: 'minh-an',
      createdAt: '2026-11-28T14:05:00Z',
      impact: [],
      systemImpact: [],
      status,
    });
    open('/p/SDLC-STUDIO/trace/codes/FR-PRJ-01', {
      'GET /projects/SDLC-STUDIO/crs': {
        status: 200,
        body: [cr('CR-02', ['FR-PRJ-01'], 'new'), cr('CR-01', ['FR-DOC-07'], 'closed')],
      },
    });
    await waitFor(() => expect(state()).toBe('default'));
    expect(screen.getByRole('link', { name: 'Tạo CR từ mã này' }).getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/cr/new?code=FR-PRJ-01',
    );
    const related = await screen.findByTestId('related-crs');
    expect(related.textContent).toContain('CR-02');
    expect(related.textContent).toContain('Mới');
    expect(related.textContent).not.toContain('CR-01');
  });
});
