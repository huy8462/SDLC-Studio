// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderScreen, SESSION } from '../test/render.js';
import { DomainPacks } from './DomainPacks.js';

afterEach(cleanup);

const PACK = {
  name: 'software-general',
  version: '1.0.0',
  formats: ['docx', 'html'],
  extraChecks: [],
  glossaryCount: 2,
  vagueWordCount: 2,
  title: { vi: 'Phần mềm chung', en: 'General software' },
  languages: ['vi', 'en'],
  source: 'packs/software-general',
  templates: [
    { id: 'brd@1', type: 'BRD', language: 'vi' },
    { id: 'srs@1', type: 'SRS', language: 'vi' },
  ],
  vagueWords: [
    { language: 'vi', word: 'nhanh', hint: 'Nêu thời gian và điều kiện đo' },
    { language: 'en', word: 'fast', hint: 'State the time and how it is measured' },
  ],
};
const GLOSSARY = [
  { vi: 'ký duyệt', en: 'sign-off', avoid: ['phê chuẩn', 'chấp thuận'] },
  { vi: 'cổng', en: 'gate' },
];
const PROJECT = {
  status: 200,
  body: {
    projectId: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    domainPack: 'software-general',
    sourceLanguage: 'vi',
  },
};

function open(lang: 'vi' | 'en', handlers: Record<string, unknown> = {}, tab = '') {
  return renderScreen(<DomainPacks />, {
    path: `/p/SDLC-STUDIO/settings/pack${tab}`,
    route: '/p/:projectId/settings/pack',
    lang,
    handlers: {
      'GET /session': SESSION,
      'GET /projects/SDLC-STUDIO': PROJECT,
      'GET /domain-packs': { status: 200, body: [PACK] },
      'GET /domain-packs/software-general/glossary': { status: 200, body: GLOSSARY },
      ...(handlers as object),
    },
  });
}

describe('SCR-21 gói miền (TSK-067)', () => {
  it('gói đang dùng, bốn thẻ có số đếm, đổi thẻ đọc bảng thuật ngữ', async () => {
    const r = open('vi');
    expect(await screen.findByText('Phần mềm chung (software-general)')).toBeTruthy();
    expect(screen.getByText('VI, EN')).toBeTruthy();
    expect(screen.getByText('packs/software-general')).toBeTruthy();
    const tabs = screen.getByRole('navigation', { name: 'Nội dung gói miền' });
    expect(tabs.textContent).toBe('Template2Bảng thuật ngữ2Từ mơ hồ2CHK bổ sung0');
    expect(screen.getByText('brd@1')).toBeTruthy();
    expect(screen.getAllByText('DOCX, HTML')).toHaveLength(2);
    fireEvent.click(within(tabs).getByRole('link', { name: /Bảng thuật ngữ/ }));
    expect(await screen.findByText('phê chuẩn, chấp thuận')).toBeTruthy();
    expect(r.server.calls.some((c) => c.path.endsWith('/glossary'))).toBe(true);
    fireEvent.click(within(tabs).getByRole('link', { name: /Từ mơ hồ/ }));
    expect(await screen.findByText('Nêu thời gian và điều kiện đo')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: /CHK bổ sung/ }));
    expect(await screen.findByText('Gói này không có kiểm tra bổ sung.')).toBeTruthy();
  });

  it('tiếng Anh: tiêu đề gói và nhãn theo ngôn ngữ giao diện', async () => {
    open('en', {}, '?tab=vague');
    expect(await screen.findByText('General software (software-general)')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Domain pack' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Rewrite suggestion' })).toBeTruthy();
    expect(screen.getByText('fast')).toBeTruthy();
  });

  it('chưa cài gói nào thì hiện trạng thái rỗng; gói của dự án không có thì báo', async () => {
    open('vi', { 'GET /domain-packs': { status: 200, body: [] } });
    expect(await screen.findByText('Chưa cài gói miền nào')).toBeTruthy();
    cleanup();
    open('vi', {
      'GET /projects/SDLC-STUDIO': { status: 200, body: { ...PROJECT.body, domainPack: 'bank' } },
    });
    expect(await screen.findByText('Không tìm thấy gói miền bank')).toBeTruthy();
  });

  it('lỗi tải hiện thông báo có mã', async () => {
    open('vi', { 'GET /domain-packs': { status: 500, body: { code: 'SYS-01', message: 'x' } } });
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });
});
