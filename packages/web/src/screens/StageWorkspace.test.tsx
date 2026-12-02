// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { groupDocs, StageWorkspace } from './StageWorkspace.js';

afterEach(cleanup);

const doc = (docId: string, language: 'vi' | 'en', status: string, stage = 2) => ({
  docId,
  type: 'SRS',
  stage,
  language,
  ...(language === 'en' ? { translationOf: docId } : {}),
  version: '0.3',
  title: `${docId} ${language}`,
  status,
  contentCommit: 'abcdef1234567',
});

const WS = {
  stage: 2,
  gate: {
    gate: 2,
    status: 'awaiting_sign',
    part: 'whole',
    lastSubmission: 3,
    missingSignRoles: ['Trưởng nhóm BA'],
  },
  inputs: [doc('BRD-01', 'vi', 'signed', 1), doc('BRD-01', 'en', 'signed', 1)],
  documents: [
    doc('SRS-00', 'en', 'awaiting_sign'),
    doc('SRS-00', 'vi', 'awaiting_sign'),
    doc('SRS-09', 'vi', 'retired'),
  ],
  agentTypes: ['compose', 'review'],
};

const P = '/projects/SDLC-STUDIO/stages/2';

describe('SCR-06 Không gian làm việc của giai đoạn', () => {
  it('gộp hai bản ngôn ngữ, lấy bản gốc', () => {
    const rows = groupDocs(WS.documents as never);
    expect(rows.map((r) => [r.doc.docId, r.doc.language, r.languages])).toEqual([
      ['SRS-00', 'vi', ['en', 'vi']],
      ['SRS-09', 'vi', ['vi']],
    ]);
  });

  it('trạng thái cổng, đầu vào Đã ký, tài liệu kèm trạng thái; nộp rồi sang SCR-10', async () => {
    const r = renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/2',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 200, body: WS },
        'POST /projects/SDLC-STUDIO/gates/2/submissions': {
          status: 201,
          body: { gate: 2, seq: 4 },
        },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
    );
    expect(screen.getByText('Trưởng nhóm BA')).toBeTruthy();
    expect(screen.getByText('#3')).toBeTruthy();
    expect(screen.getAllByText('Chờ ký').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Ngừng dùng')).toBeTruthy();
    expect(document.querySelector('[data-doc="BRD-01"]')?.textContent).toContain('Đã ký');
    expect(document.querySelector('[data-doc="SRS-00"]')?.textContent).toContain('EN, VI');
    expect(screen.getByText('Tác tử soạn')).toBeTruthy();
    expect(screen.getByText('Xem kết quả CHK').getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/gate/2/checks/3',
    );
    expect(screen.queryByTestId('not-open')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Nộp vào cổng' }));
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/gate/2/checks/4'),
    );
    const post = r.server.calls.find((c) => c.method === 'POST');
    // Tài liệu đã ngừng dùng không được nộp.
    expect(post?.body).toEqual({ documents: ['SRS-00'] });
  });

  it('cổng 5 không có tài liệu vẫn nộp được, gửi danh sách tài liệu rỗng (TSK-141)', async () => {
    const r = renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/5',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO/stages/5': {
          status: 200,
          body: {
            ...WS,
            stage: 5,
            gate: { gate: 5, status: 'draft', part: 'whole', missingSignRoles: [] },
            inputs: [],
            documents: [],
            agentTypes: [],
          },
        },
        'POST /projects/SDLC-STUDIO/gates/5/submissions': {
          status: 201,
          body: { gate: 5, seq: 1 },
        },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).not.toBe('loading'),
    );
    const button = screen.getByRole('button', { name: 'Nộp vào cổng' }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/gate/5/checks/1'),
    );
    expect(r.server.calls.find((c) => c.method === 'POST')?.body).toEqual({ documents: [] });
  });

  it('lần nộp gần nhất bị trả lại: hiện vai trò, người trả lại và lý do (FR-GAT-08)', async () => {
    renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/2',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: {
          status: 200,
          body: { ...WS, gate: { gate: 2, status: 'drafting', part: 'whole', lastSubmission: 3 } },
        },
        'GET /projects/SDLC-STUDIO/gates/2/submissions': {
          status: 200,
          body: [
            {
              gate: 2,
              seq: 3,
              commit: 'a'.repeat(40),
              submittedBy: 'huy',
              submittedAt: '2026-12-01T00:00:00Z',
              documents: [],
              result: 'pass',
              checks: [],
              returned: {
                gate: 2,
                submissionSeq: 3,
                by: 'nguoi-dung-b',
                signRole: 'Trưởng nhóm BA',
                at: '2026-12-01T01:00:00Z',
                reason: 'Thiếu BO-3 ở mục 2',
              },
            },
          ],
        },
      },
    });
    const box = await screen.findByTestId('returned');
    expect(box.textContent).toContain('Lần nộp #3 bị trả lại (Trưởng nhóm BA)');
    expect(box.textContent).toContain('nguoi-dung-b: Thiếu BO-3 ở mục 2');
  });

  it('giai đoạn Chưa mở hiện lý do, cổng còn thiếu và khóa nút nộp', async () => {
    renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/5',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO/gates': {
          status: 200,
          body: [
            { gate: 3, status: 'signed', part: 'whole' },
            { gate: 4, status: 'drafting', part: 'whole' },
          ],
        },
        'GET /projects/SDLC-STUDIO/stages/5': {
          status: 200,
          body: {
            ...WS,
            stage: 5,
            gate: { gate: 5, status: 'not_open', part: 'whole' },
            inputs: [],
            documents: [],
            agentTypes: [],
          },
        },
      },
    });
    const alert = await screen.findByTestId('not-open');
    expect(alert.textContent).toContain('Giai đoạn mở khi Cổng 3, Cổng 4 Đã ký.');
    expect((await screen.findByTestId('missing-gates')).textContent).toBe(
      'Cổng còn thiếu: Cổng 4.',
    );
    expect(
      (screen.getByRole('button', { name: 'Nộp vào cổng' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText('Chưa có')).toBeTruthy();
  });

  it('lỗi nộp hiện mã ERR của máy chủ', async () => {
    renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/2',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 200, body: { ...WS, gate: { ...WS.gate, status: 'drafting' } } },
        'POST /projects/SDLC-STUDIO/gates/2/submissions': {
          status: 422,
          body: { code: 'ERR-GAT-06', message: 'reopened' },
        },
      },
    });
    await screen.findByTestId('gate-card');
    fireEvent.click(screen.getByRole('button', { name: 'Nộp vào cổng' }));
    expect(await screen.findByText('Có cổng phía trước đang mở lại')).toBeTruthy();
  });

  it('nút Chạy của tác tử soạn gọi startRun rồi sang SCR-22; đang có lần chạy thì khóa', async () => {
    const r = renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/2',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 200, body: WS },
        'POST /projects/SDLC-STUDIO/runs': {
          status: 201,
          body: { runId: 'R20261130-090000-abcd' },
        },
      },
    });
    const run = await screen.findByRole('button', { name: 'Chạy Tác tử soạn' });
    expect(screen.queryByRole('button', { name: 'Chạy Tác tử review' })).toBeNull();
    fireEvent.click(run);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(
        '/p/SDLC-STUDIO/runs/R20261130-090000-abcd',
      ),
    );
    expect(r.server.calls.find((c) => c.path.endsWith('/runs'))?.body).toEqual({
      stage: 2,
      agentType: 'compose',
    });
    cleanup();
    renderScreen(<StageWorkspace />, {
      path: '/p/SDLC-STUDIO/stage/2',
      route: '/p/:projectId/stage/:n',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: {
          status: 200,
          body: { ...WS, activeRun: { runId: 'R20261130-090000-abcd', agentType: 'compose' } },
        },
      },
    });
    const locked = await screen.findByRole('button', { name: 'Chạy Tác tử soạn' });
    expect((locked as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Xem tiến độ').getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/runs/R20261130-090000-abcd',
    );
  });
});
