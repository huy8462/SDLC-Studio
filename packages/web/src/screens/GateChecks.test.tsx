// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { filterChecks, GateChecks, outcomeKey, violationHref } from './GateChecks.js';
import { SignoffHistory, visibleSignoffs } from './SignoffHistory.js';

afterEach(cleanup);

const CHECKS = [
  { check: 'CHK-COR-01', kind: 'block', outcome: 'pass', violations: [] },
  {
    check: 'CHK-COR-06',
    kind: 'block',
    outcome: 'fail',
    violations: [
      {
        kind: 'rule',
        check: 'CHK-COR-06',
        docId: 'SRS-01',
        sectionId: '3/fr-01',
        line: 12,
        message: 'Thiếu bản tiếng Anh',
      },
    ],
  },
  {
    check: 'CHK-COR-10',
    kind: 'flag',
    outcome: 'fail',
    violations: [{ kind: 'rule', check: 'CHK-COR-10', docId: 'SRS-02', message: 'Từ «phê chuẩn»' }],
  },
  { check: 'CHK-COR-11', kind: 'stat', outcome: 'stat', value: '4', violations: [] },
] as const;

const SUBMISSION = (seq: number, result: 'pass' | 'fail') => ({
  gate: 2,
  seq,
  commit: `${seq}bc4482aaaaaa`,
  submittedBy: 'minh-an',
  submittedAt: '2026-11-28T12:00:00Z',
  documents: [{ docId: 'SRS-01', version: '0.4', previousVersion: '0.3' }],
  result,
  checks: CHECKS,
});

const G = '/projects/SDLC-STUDIO/gates/2';

describe('SCR-10 Kết quả CHK', () => {
  it('hàm lọc và đường dẫn vi phạm', () => {
    expect(filterChecks(CHECKS as never, 'block').map((c) => c.check)).toEqual([
      'CHK-COR-01',
      'CHK-COR-06',
    ]);
    expect(outcomeKey(CHECKS[2] as never)).toBe('flagged');
    expect(violationHref('/p/A', 'SRS-01', '3/fr-01')).toBe('/p/A/doc/SRS-01#s-3-fr-01');
    expect(violationHref('/p/A', 'SRS-01')).toBe('/p/A/doc/SRS-01');
  });

  it('không có số lần nộp: xem lần mới nhất; lọc theo loại; vi phạm dẫn về mục', async () => {
    renderScreen(<GateChecks />, {
      path: '/p/SDLC-STUDIO/gate/2/checks',
      route: '/p/:projectId/gate/:n/checks/:seq?',
      handlers: {
        'GET /session': SESSION,
        [`GET ${G}/submissions`]: {
          status: 200,
          body: [SUBMISSION(3, 'fail'), SUBMISSION(2, 'pass')],
        },
        [`GET ${G}/submissions/3`]: { status: 200, body: SUBMISSION(3, 'fail') },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default'),
    );
    expect(screen.getByText('Có kiểm tra loại Chặn không đạt')).toBeTruthy();
    expect(document.querySelectorAll('[data-check]')).toHaveLength(4);
    expect(document.querySelector('[data-check="CHK-COR-10"]')?.textContent).toContain('Gắn cờ');
    expect(document.querySelector('[data-check="CHK-COR-11"]')?.textContent).toContain('4');
    const link = screen.getByRole('link', { name: 'SRS-01 · dòng 12' });
    expect(link.getAttribute('href')).toBe('/p/SDLC-STUDIO/doc/SRS-01#s-3-fr-01');

    fireEvent.click(screen.getByRole('radio', { name: 'Thống kê' }));
    await waitFor(() => expect(document.querySelectorAll('[data-check]')).toHaveLength(1));
    expect(screen.getByText('Hiện 1 trên 4 kiểm tra')).toBeTruthy();
    expect(screen.getByText('Không có vi phạm nào.')).toBeTruthy();
  });

  it('cổng chưa có lần nộp: trạng thái rỗng', async () => {
    renderScreen(<GateChecks />, {
      path: '/p/SDLC-STUDIO/gate/2/checks',
      route: '/p/:projectId/gate/:n/checks/:seq?',
      handlers: { 'GET /session': SESSION, [`GET ${G}/submissions`]: { status: 200, body: [] } },
    });
    await screen.findByText('Cổng chưa có lần nộp');
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('empty');
  });

  it('lần nộp không có: hiện lỗi của máy chủ', async () => {
    renderScreen(<GateChecks />, {
      path: '/p/SDLC-STUDIO/gate/2/checks/9',
      route: '/p/:projectId/gate/:n/checks/:seq?',
      handlers: {
        'GET /session': SESSION,
        [`GET ${G}/submissions`]: { status: 200, body: [SUBMISSION(3, 'fail')] },
        [`GET ${G}/submissions/9`]: {
          status: 403,
          body: { code: 'ERR-PRJ-05', message: 'forbidden' },
        },
      },
    });
    await screen.findByText('Bạn không có quyền thực hiện thao tác này');
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('error');
  });
});

const SIGNOFF = (role: string, validity: string, at: string, authorIsSigner = false) => ({
  gate: 2,
  submissionSeq: 3,
  signer: 'minh-an',
  signRole: role,
  signedAt: at,
  commit: '3bc4482aaaaaa',
  documents: [{ docId: 'SRS-01', version: '0.4' }],
  checks: [],
  flags: [],
  authorIsSigner,
  validity,
});

describe('SCR-12 Lịch sử hồ sơ ký', () => {
  const LIST = [
    SIGNOFF('Đơn vị nghiệp vụ', 'invalid', '2026-11-24T09:55:00Z'),
    SIGNOFF('Trưởng nhóm BA', 'valid', '2026-11-27T10:20:00Z', true),
  ];

  it('mới nhất trước, lọc theo hiệu lực', () => {
    expect(visibleSignoffs(LIST as never, 'all').map((s) => s.signRole)).toEqual([
      'Trưởng nhóm BA',
      'Đơn vị nghiệp vụ',
    ]);
    expect(visibleSignoffs(LIST as never, 'invalid')).toHaveLength(1);
    // FR-GAT-14: lọc theo phiên bản tài liệu
    const two = [
      { ...LIST[0], documents: [{ docId: 'SRS-01', version: '0.2' }] },
      { ...LIST[1], documents: [{ docId: 'SRS-01', version: '0.3' }] },
    ];
    expect(visibleSignoffs(two as never, 'all', '0.3').map((s) => s.signRole)).toEqual([
      'Trưởng nhóm BA',
    ]);
    expect(visibleSignoffs(two as never, 'all', ' 0.2 ').map((s) => s.signRole)).toEqual([
      'Đơn vị nghiệp vụ',
    ]);
    expect(visibleSignoffs(two as never, 'all', '9.9')).toHaveLength(0);
  });

  it('hiện hiệu lực và cờ người soạn là người ký; lọc theo hiệu lực', async () => {
    renderScreen(<SignoffHistory />, {
      path: '/p/SDLC-STUDIO/gate/2/signoffs',
      route: '/p/:projectId/gate/:n/signoffs',
      handlers: {
        'GET /session': SESSION,
        [`GET ${G}/signoffs`]: { status: 200, body: LIST },
      },
    });
    await waitFor(() => expect(document.querySelectorAll('[data-validity]')).toHaveLength(2));
    expect(screen.getByText('Người soạn là người ký')).toBeTruthy();
    expect(screen.getAllByText('Mất hiệu lực').length).toBeGreaterThanOrEqual(1);
    fireEvent.change(screen.getByLabelText('Hiệu lực'), { target: { value: 'valid' } });
    await waitFor(() => expect(document.querySelectorAll('[data-validity]')).toHaveLength(1));
    expect(document.querySelector('[data-validity="valid"]')?.textContent).toContain(
      'Trưởng nhóm BA',
    );
  });

  it('chưa có hồ sơ ký: trạng thái rỗng', async () => {
    renderScreen(<SignoffHistory />, {
      path: '/p/SDLC-STUDIO/gate/2/signoffs',
      route: '/p/:projectId/gate/:n/signoffs',
      handlers: { 'GET /session': SESSION, [`GET ${G}/signoffs`]: { status: 200, body: [] } },
    });
    await screen.findByText('Cổng chưa có hồ sơ ký');
  });
});
