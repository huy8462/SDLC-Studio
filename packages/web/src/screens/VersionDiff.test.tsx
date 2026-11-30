// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { SectionDiff } from '../api/endpoints.js';
import { renderScreen, SESSION } from '../test/render.js';
import { codeChanges, lineCounts, VersionDiff } from './VersionDiff.js';

afterEach(cleanup);

const BASE = '/projects/SDLC-STUDIO/documents/SRS-04';
const VERSIONS = {
  status: 200,
  body: {
    versions: [
      { version: '0.1', commit: 'a'.repeat(40), at: '2026-11-28T03:00:00Z', authorName: 'An' },
      {
        version: '0.2',
        commit: 'b'.repeat(40),
        at: '2026-11-29T03:00:00Z',
        authorName: 'An',
        change: {
          oldVersion: '0.1',
          date: '29/11/2026',
          location: 'Mục 4',
          description: 'Thêm FR',
          reason: 'Cổng 2',
          newVersion: '0.2',
        },
      },
    ],
  },
};
const SECTIONS: SectionDiff[] = [
  { id: '1', title: '1. Phạm vi', level: 2, status: 'same' },
  {
    id: '4',
    title: '4. Yêu cầu chức năng',
    level: 2,
    status: 'changed',
    lines: [
      { kind: ' ', text: '| FR-S4-13 | Cũ | BRQ-S4-18 |' },
      { kind: '+', text: '| FR-S4-14 | Mỗi nhận xét có một nhãn | BRQ-S4-19 |' },
    ],
  },
  {
    id: '7-2',
    title: '7.2. Bảng trường',
    level: 3,
    status: 'changed',
    lines: [
      { kind: '-', text: '| 2 | Cách xử lý | Chọn một |' },
      { kind: '+', text: '| 2 | Nhãn | Chọn một |' },
      { kind: '+', text: '| 3 | Cách xử lý | Chọn một |' },
    ],
  },
  {
    id: '9',
    title: '9. Phụ lục',
    level: 2,
    status: 'removed',
    lines: [{ kind: '-', text: 'ERR-DOC-09 bỏ' }],
  },
];

function open(handlers: Record<string, unknown> = {}, search = '') {
  return renderScreen(<VersionDiff />, {
    path: `/p/SDLC-STUDIO/doc/SRS-04/diff${search}`,
    route: '/p/:projectId/doc/:docId/diff',
    handlers: {
      'GET /session': SESSION,
      'GET /projects/SDLC-STUDIO/documents': { status: 200, body: [] },
      [`GET ${BASE}/versions`]: VERSIONS,
      [`GET ${BASE}/diff`]: { status: 200, body: { sections: SECTIONS } },
      ...(handlers as object),
    } as never,
  });
}

const state = () => document.querySelector('main')?.getAttribute('data-state');

describe('SCR-08 So sánh phiên bản (FR-DOC-08)', () => {
  it('đếm dòng sửa, thêm, bớt và mã thêm, bỏ', () => {
    expect(lineCounts(SECTIONS[2] as SectionDiff)).toEqual({ edited: 1, added: 1, removed: 0 });
    expect(lineCounts(SECTIONS[1] as SectionDiff)).toEqual({ edited: 0, added: 1, removed: 0 });
    expect(codeChanges(SECTIONS)).toEqual({
      added: ['FR-S4-14', 'BRQ-S4-19'],
      removed: ['ERR-DOC-09'],
    });
  });

  it('mặc định so phiên bản cuối với bản đang soạn; thẻ cho mục khác nhau', async () => {
    const r = open();
    await waitFor(() => expect(state()).toBe('default'));
    await screen.findByText('4. Yêu cầu chức năng');
    const diffCall = r.server.calls.find((c) => c.path.endsWith('/diff'));
    expect(diffCall).toBeTruthy();
    expect((screen.getByLabelText('Phiên bản cũ') as HTMLSelectElement).value).toBe('0.2');
    expect((screen.getByLabelText('Phiên bản mới') as HTMLSelectElement).value).toBe('draft');
    expect(screen.getByTestId('stat-sections').textContent).toContain('3');
    expect(screen.getByTestId('stat-sections').textContent).toContain('trên 4 mục');
    expect(screen.getByTestId('stat-added').textContent).toContain('FR-S4-14');
    expect(screen.getByText('Sửa 1 dòng, thêm 1 dòng')).toBeTruthy();
    expect(screen.getByText('Mục bị bỏ')).toBeTruthy();
    expect(screen.getByText('Thêm 1 dòng')).toBeTruthy();
    expect(screen.queryByText('1. Phạm vi')).toBeNull();
    expect(document.querySelectorAll('.diff-add')).toHaveLength(3);
    expect(document.querySelectorAll('.diff-del')).toHaveLength(2);
  });

  it('chọn phiên bản mới là 0.2 thì phiên bản cũ về 0.1 và không có 0.2', async () => {
    open();
    await waitFor(() => expect(state()).toBe('default'));
    fireEvent.change(screen.getByLabelText('Phiên bản mới'), { target: { value: '0.2' } });
    await waitFor(() =>
      expect((screen.getByLabelText('Phiên bản cũ') as HTMLSelectElement).value).toBe('0.1'),
    );
    const options = [...(screen.getByLabelText('Phiên bản cũ') as HTMLSelectElement).options];
    expect(options.map((o) => o.value)).toEqual(['0.1']);
    expect(options[0]?.textContent).toBe('0.1 · 28/11/2026');
  });

  it('một phiên bản: trạng thái rỗng', async () => {
    open({
      [`GET ${BASE}/versions`]: {
        status: 200,
        body: { versions: VERSIONS.body.versions.slice(0, 1) },
      },
    });
    await waitFor(() => expect(state()).toBe('empty'));
    expect(screen.getByText('Tài liệu mới có một phiên bản')).toBeTruthy();
  });

  it('không tải được: trạng thái lỗi ERR-PRJ-06', async () => {
    open({ [`GET ${BASE}/versions`]: { status: 500, body: {} } });
    await waitFor(() => expect(state()).toBe('error'));
    expect(document.querySelector('[data-err]')).toBeTruthy();
  });
});
