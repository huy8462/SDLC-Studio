// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ClarifyQuestion } from '../../api/s1.js';
import { renderScreen, SESSION, type Handlers } from '../../test/render.js';
import { Clarify, progressOf } from './Clarify.js';
import { attachmentOk, IdeaBrief, invalidFields } from './IdeaBrief.js';

afterEach(cleanup);

const API = '/projects/SDLC-STUDIO';
const IDEA_PATH = '/p/SDLC-STUDIO/stage/1/idea';
const CLARIFY_PATH = '/p/SDLC-STUDIO/stage/1/clarify';
const EMPTY_IDEA = { problem: '', users: '', outcome: '', constraints: '', attachments: [] };
const VALID = {
  problem: 'Tài liệu và mã nguồn rời nhau',
  users: 'Người làm sản phẩm một mình',
  outcome: 'Đi hết 8 giai đoạn có truy vết',
  constraints: 'Chỉ dùng Claude, chạy trên máy',
};
const RUN = {
  runId: 'run-1',
  stage: 1,
  agentType: 'clarify',
  startedAt: '2026-11-30T08:00:00Z',
  startedBy: 'minh-an',
  outcome: 'running',
};

function openIdea(handlers: Handlers) {
  return renderScreen(<IdeaBrief />, {
    path: IDEA_PATH,
    route: '/p/:projectId/stage/1/idea',
    handlers: { 'GET /session': SESSION, ...handlers },
  });
}

function fill(values: Record<string, string>) {
  const labels: Record<string, RegExp> = {
    problem: /^Vấn đề/,
    users: /^Người dùng dự kiến/,
    outcome: /^Kết quả mong muốn/,
    constraints: /^Ràng buộc đã biết/,
  };
  for (const [k, v] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(labels[k] ?? /x/), { target: { value: v } });
  }
}

describe('quy tắc của SCR-25, SCR-26', () => {
  it('trường phiếu ý tưởng cần 10 đến 5.000 ký tự sau khi bỏ khoảng trắng', () => {
    expect(invalidFields(VALID)).toEqual([]);
    // DEF-P4-033: "Không có" là giá trị hợp lệ của Ràng buộc đã biết.
    expect(invalidFields({ ...VALID, constraints: ' Không có ' })).toEqual([]);
    expect(invalidFields({ ...VALID, constraints: 'Không' })).toEqual(['constraints']);
    expect(invalidFields({ ...VALID, users: '   ngắn   ', outcome: 'x'.repeat(5001) })).toEqual([
      'users',
      'outcome',
    ]);
  });

  it('tệp tham khảo: định dạng của bảng trường, tối đa 20 MB', () => {
    expect(attachmentOk({ name: 'Khao-sat.PDF', size: 1000 })).toBe(true);
    expect(attachmentOk({ name: 'bang.xlsx', size: 20 * 1024 * 1024 })).toBe(true);
    expect(attachmentOk({ name: 'bang.xlsx', size: 20 * 1024 * 1024 + 1 })).toBe(false);
    expect(attachmentOk({ name: 'chay.exe', size: 10 })).toBe(false);
  });

  it('tiến độ tính câu đã trả lời và câu chưa quyết định', () => {
    const qs = [
      { id: 1, content: 'a', status: 'answered', answer: 'x' },
      { id: 2, content: 'b', status: 'undecided', openItem: 3 },
      { id: 3, content: 'c', status: 'unanswered' },
    ] satisfies ClarifyQuestion[];
    expect(progressOf(qs)).toEqual({ done: 2, total: 3 });
  });
});

describe('SCR-25 Phiếu ý tưởng', () => {
  it('thiếu trường thì báo ERR-S1-01 tại chỗ và không gọi máy chủ', async () => {
    const { server } = openIdea({ [`GET ${API}/s1/idea`]: { status: 200, body: EMPTY_IDEA } });
    await screen.findByLabelText(/^Vấn đề/);
    expect(screen.getByRole('main').getAttribute('data-scr')).toBe('SCR-25');
    fill({ ...VALID, users: 'ngắn' });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }));
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-S1-01');
    expect(screen.getByText('Nhập từ 10 đến 5.000 ký tự')).toBeTruthy();
    expect(server.calls.some((c) => c.method === 'PUT')).toBe(false);
  });

  it('lưu phiếu kèm tệp, chạy tác tử hỏi làm rõ rồi sang SCR-26', async () => {
    const { server } = openIdea({
      [`GET ${API}/s1/idea`]: { status: 200, body: EMPTY_IDEA },
      [`POST ${API}/s1/idea/attachments`]: {
        status: 201,
        body: { path: 'docs/BRD/_data/attachments/ghi-chu.md' },
      },
      [`PUT ${API}/s1/idea`]: (body) => ({ status: 200, body }),
      [`POST ${API}/runs`]: { status: 201, body: RUN },
    });
    await screen.findByLabelText(/^Vấn đề/);
    fill(VALID);
    const input = document.getElementById('idea-files') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['# ghi chú'], 'ghi-chu.md', { type: 'text/markdown' })] },
    });
    expect(await screen.findByText('ghi-chu.md')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(CLARIFY_PATH));
    const put = server.calls.find((c) => c.method === 'PUT');
    expect(put?.body).toEqual({
      ...VALID,
      attachments: ['docs/BRD/_data/attachments/ghi-chu.md'],
    });
    expect(server.calls.find((c) => c.path === `${API}/runs`)?.body).toEqual({
      stage: 1,
      agentType: 'clarify',
    });
  });

  it('tệp sai định dạng báo ERR-S1-04 và không tải lên', async () => {
    const { server } = openIdea({ [`GET ${API}/s1/idea`]: { status: 200, body: EMPTY_IDEA } });
    await screen.findByLabelText(/^Vấn đề/);
    const input = document.getElementById('idea-files') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['MZ'], 'chay.exe')] } });
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-S1-04');
    expect(server.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('DEF-P4-061: lỗi ERR-S1-04 kèm danh sách định dạng viết hoa như SRS-01', async () => {
    openIdea({ [`GET ${API}/s1/idea`]: { status: 200, body: EMPTY_IDEA } });
    await screen.findByLabelText(/^Vấn đề/);
    const input = document.getElementById('idea-files') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['MZ'], 'hinh-anh.exe')] } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('PDF, DOCX, XLSX, MD, TXT');
  });

  it('lưu được nhưng chưa có kết nối Claude: báo đã lưu, giữ màn hình', async () => {
    openIdea({
      [`GET ${API}/s1/idea`]: { status: 200, body: { ...VALID, attachments: [] } },
      [`PUT ${API}/s1/idea`]: (body) => ({ status: 200, body }),
      [`POST ${API}/runs`]: {
        status: 422,
        body: { code: 'ERR-AIC-01', message: 'Chưa cấu hình kết nối Claude' },
      },
    });
    await screen.findByDisplayValue(VALID.problem);
    fireEvent.click(screen.getByRole('button', { name: 'Lưu và sang hỏi đáp làm rõ' }));
    expect(await screen.findByText(/Đã lưu phiếu ý tưởng/)).toBeTruthy();
    expect(screen.getByRole('alert').querySelector('[data-err]')?.getAttribute('data-err')).toBe(
      'ERR-AIC-01',
    );
    expect(screen.getByTestId('location').textContent).toBe(IDEA_PATH);
  });

  it('không tải được phiếu: trạng thái lỗi ERR-PRJ-06', async () => {
    openIdea({ [`GET ${API}/s1/idea`]: { status: 500, body: { code: 'SYS-01' } } });
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-06');
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('error');
  });
});

const QUESTIONS: ClarifyQuestion[] = [
  { id: 2, content: 'Thu tiền bằng cách nào?', status: 'undecided', openItem: 4 },
  { id: 1, content: 'Một người hay một nhóm?', status: 'answered', answer: 'Một người' },
  { id: 3, content: 'Cần những ngôn ngữ nào?', status: 'unanswered' },
];

function openClarify(handlers: Handlers) {
  return renderScreen(<Clarify />, {
    path: CLARIFY_PATH,
    route: '/p/:projectId/stage/1/clarify',
    handlers: { 'GET /session': SESSION, ...handlers },
  });
}

describe('SCR-26 Hỏi đáp làm rõ', () => {
  it('liệt kê câu hỏi theo số, đếm tiến độ, khóa nút nghiên cứu khi còn câu chưa trả lời', async () => {
    openClarify({ [`GET ${API}/s1/questions`]: { status: 200, body: QUESTIONS } });
    const cards = await screen.findAllByRole('region', { name: /^Câu \d$/ });
    expect(cards.map((c) => c.getAttribute('data-question'))).toEqual(['1', '2', '3']);
    expect(screen.getByText('2 / 3 đã trả lời')).toBeTruthy();
    expect(within(cards[1] as HTMLElement).getByText('Thành điểm mở số 4')).toBeTruthy();
    expect(screen.getByTestId('remaining').textContent).toContain('Còn 1 câu');
    const run = screen.getByRole('button', { name: 'Chạy nghiên cứu thị trường' });
    expect((run as HTMLButtonElement).disabled).toBe(true);
  });

  it('lưu câu trả lời và đánh dấu chưa quyết định', async () => {
    const { server } = openClarify({
      [`GET ${API}/s1/questions`]: { status: 200, body: QUESTIONS },
      [`PUT ${API}/s1/questions/3`]: (body) => ({
        status: 200,
        body: { ...QUESTIONS[2], ...(body as object) },
      }),
    });
    const card = (await screen.findAllByRole('region', { name: /^Câu \d$/ }))[2] as HTMLElement;
    fireEvent.click(within(card).getByRole('button', { name: 'Lưu câu trả lời' }));
    expect(await within(card).findByText('Nhập từ 1 đến 5.000 ký tự')).toBeTruthy();
    fireEvent.change(within(card).getByLabelText('Câu trả lời'), {
      target: { value: '  Tiếng Việt và tiếng Anh  ' },
    });
    fireEvent.click(within(card).getByRole('button', { name: 'Lưu câu trả lời' }));
    await waitFor(() => expect(server.calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(server.calls.find((c) => c.method === 'PUT')?.body).toEqual({
      status: 'answered',
      answer: 'Tiếng Việt và tiếng Anh',
    });
    fireEvent.click(within(card).getByRole('button', { name: 'Chưa quyết định' }));
    await waitFor(() => expect(server.calls.filter((c) => c.method === 'PUT')).toHaveLength(2));
    expect(server.calls.filter((c) => c.method === 'PUT')[1]?.body).toEqual({
      status: 'undecided',
      answer: 'Tiếng Việt và tiếng Anh',
    });
  });

  it('đủ câu thì chạy tác tử nghiên cứu và mở SCR-22', async () => {
    const done = QUESTIONS.map((q) =>
      q.status === 'unanswered' ? { ...q, status: 'answered' as const, answer: 'Hai' } : q,
    );
    const { server } = openClarify({
      [`GET ${API}/s1/questions`]: { status: 200, body: done },
      [`POST ${API}/runs`]: {
        status: 201,
        body: { ...RUN, runId: 'run-9', agentType: 'research' },
      },
    });
    const run = await screen.findByRole('button', { name: 'Chạy nghiên cứu thị trường' });
    expect(screen.queryByTestId('remaining')).toBeNull();
    fireEvent.click(run);
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/p/SDLC-STUDIO/runs/run-9'),
    );
    expect(server.calls.find((c) => c.method === 'POST')?.body).toEqual({
      stage: 1,
      agentType: 'research',
    });
  });

  it('chưa có câu hỏi: trạng thái rỗng dẫn về phiếu ý tưởng', async () => {
    openClarify({ [`GET ${API}/s1/questions`]: { status: 200, body: [] } });
    expect(await screen.findByText('Chưa có câu hỏi làm rõ')).toBeTruthy();
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('link', { name: 'Mở phiếu ý tưởng' }).getAttribute('href')).toBe(
      IDEA_PATH,
    );
  });

  it('đang tải rồi lỗi', async () => {
    openClarify({
      [`GET ${API}/s1/questions`]: { status: 403, body: { code: 'ERR-PRJ-05', message: 'x' } },
    });
    expect(screen.getByRole('main').getAttribute('data-state')).toBe('loading');
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('[data-err]')?.getAttribute('data-err')).toBe('ERR-PRJ-05');
  });
});
