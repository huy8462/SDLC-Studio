// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { agentModelsOf, choicesOf } from '../components/AgentModelTable.js';
import { renderScreen, SESSION } from '../test/render.js';
import { AgentRuns, minutesBetween, pickRun, visibleEvents } from './AgentRuns.js';
import { ProjectSettings } from './ProjectSettings.js';

/** EventSource giả: test phát sự kiện bằng `emit`. */
class FakeSource {
  static last: FakeSource | undefined;
  static opened: string[] = [];
  readonly listeners = new Map<string, ((m: MessageEvent<string>) => void)[]>();
  closed = false;
  constructor(readonly url: string) {
    FakeSource.last = this;
    FakeSource.opened.push(url);
  }
  addEventListener(kind: string, l: (m: MessageEvent<string>) => void) {
    this.listeners.set(kind, [...(this.listeners.get(kind) ?? []), l]);
  }
  close() {
    this.closed = true;
  }
  emit(kind: string, seq: number, message?: string) {
    const data = JSON.stringify({ runId: RUN, seq, at: '2026-11-30T09:01:00Z', kind, message });
    for (const l of this.listeners.get(kind) ?? []) l({ data } as MessageEvent<string>);
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  FakeSource.last = undefined;
  FakeSource.opened = [];
});

const RUN = 'R20261130-090000-abcd';
const run = (outcome: string, extra: object = {}) => ({
  runId: RUN,
  stage: 1,
  agentType: 'compose',
  model: 'claude-opus-5-5',
  connectionMode: 'subscription',
  startedBy: 'minh-an',
  startedAt: '2026-11-30T09:00:00Z',
  outcome,
  units: [],
  ...extra,
});
const OLD = {
  ...run('stopped', {
    endedAt: '2026-11-29T08:12:00Z',
    units: [
      { name: 'BRD-02', status: 'committed', commit: '9d1e2aa77', files: ['docs/BRD/a.vi.md'] },
      {
        name: 'Hỏng',
        status: 'rejected',
        files: ['.sdlc/x.yaml'],
        rejectReason: 'ERR-PRJ-05',
        rejectDetail: 'files: .sdlc/x.yaml',
      },
    ],
  }),
  runId: 'R20261129-080000-old1',
  startedAt: '2026-11-29T08:00:00Z',
};
const P = '/projects/SDLC-STUDIO/runs';

describe('SCR-22 Tiến độ tác tử', () => {
  it('hàm thuần: chọn lần chạy, số phút, bỏ sự kiện usage', () => {
    expect(pickRun([OLD, run('running')] as never, undefined)).toBe(RUN);
    expect(pickRun([OLD] as never, undefined)).toBeUndefined();
    expect(pickRun([] as never, 'X')).toBe('X');
    expect(minutesBetween('2026-11-30T09:00:00Z', '2026-11-30T09:12:59Z', new Date())).toBe(12);
    expect(
      visibleEvents([{ kind: 'usage' }, { kind: 'step' }] as never).map((e) => e.kind),
    ).toEqual(['step']);
  });

  it('sự kiện trực tiếp qua EventSource, dừng được; bảng các lần chạy', async () => {
    vi.stubGlobal('EventSource', FakeSource);
    const r = renderScreen(<AgentRuns />, {
      path: '/p/SDLC-STUDIO/runs',
      route: '/p/:projectId/runs/:runId?',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 200, body: [run('running'), OLD] },
        [`GET ${P}/${RUN}`]: { status: 200, body: run('running') },
        [`POST ${P}/${RUN}/stop`]: { status: 201, body: run('stopped') },
      },
    });
    await waitFor(() => expect(FakeSource.last).toBeDefined());
    expect(FakeSource.opened).toEqual([`/api/v1${P}/${RUN}/events`]);
    expect(document.querySelector('main')?.getAttribute('data-state')).toBe('default');
    expect(screen.getByText('Đang chạy: Tác tử soạn · giai đoạn 1')).toBeTruthy();
    expect(screen.getByText('Đang chờ sự kiện đầu tiên của tác tử.')).toBeTruthy();

    act(() => {
      FakeSource.last?.emit('step', 1, 'Read');
      FakeSource.last?.emit('usage', 2, '10');
      FakeSource.last?.emit('unit_committed', 3, 'BRD-02');
      FakeSource.last?.emit('unit_committed', 3, 'BRD-02');
    });
    const items = [...document.querySelectorAll('[data-kind]')].map((li) => li.textContent);
    expect(items.map((s) => s?.replace(/\d\d:\d\d$/, ''))).toEqual([
      'Read',
      'Đã commit đơn vị BRD-02',
    ]);

    const old = document.querySelector('tr[data-run="R20261129-080000-old1"]');
    expect(old?.textContent).toContain('Đã dừng');
    expect(old?.textContent).toContain('12 phút');
    expect(old?.querySelector('a')?.getAttribute('href')).toBe(
      '/p/SDLC-STUDIO/runs/R20261129-080000-old1',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
    await waitFor(() =>
      expect(r.server.calls.some((c) => c.method === 'POST' && c.path.endsWith('/stop'))).toBe(
        true,
      ),
    );
    act(() => FakeSource.last?.emit('ended', 4, 'stopped'));
    expect(FakeSource.last?.closed).toBe(true);
  });

  it('lần chạy đã kết thúc: đơn vị commit và bị loại, không mở luồng', async () => {
    vi.stubGlobal('EventSource', FakeSource);
    renderScreen(<AgentRuns />, {
      path: '/p/SDLC-STUDIO/runs/R20261129-080000-old1',
      route: '/p/:projectId/runs/:runId?',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 200, body: [OLD] },
        [`GET ${P}/R20261129-080000-old1`]: { status: 200, body: OLD },
      },
    });
    await waitFor(() => expect(screen.getByTestId('run-card')).toBeTruthy());
    expect(document.querySelector('[data-unit="BRD-02"]')?.textContent).toContain('commit 9d1e2aa');
    expect(document.querySelector('[data-unit="Hỏng"]')?.textContent).toContain(
      'bị loại: ERR-PRJ-05',
    );
    expect(document.querySelector('[data-unit="Hỏng"]')?.textContent).toContain(
      '(files: .sdlc/x.yaml)',
    );
    expect(screen.getByText(/1 đơn vị đã commit/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Dừng' })).toBeNull();
    expect(FakeSource.opened).toEqual([]);
  });

  it('DEF-P4-008: đơn vị commit kèm phần ngoài phạm vi đã bị loại hiện mã và phần bị loại', async () => {
    const PART = {
      ...OLD,
      units: [
        {
          name: 'SCR-01',
          status: 'committed',
          commit: '9d1e2aa77',
          files: ['docs/UIUX/prototype/SCR-01/default.html'],
          warning: 'ERR-S4-05',
          warningDetail: 'scr: SCR-01; files: docs/UIUX/tokens.json',
        },
      ],
    };
    vi.stubGlobal('EventSource', FakeSource);
    renderScreen(<AgentRuns />, {
      path: '/p/SDLC-STUDIO/runs/R20261129-080000-old1',
      route: '/p/:projectId/runs/:runId?',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 200, body: [PART] },
        [`GET ${P}/R20261129-080000-old1`]: { status: 200, body: PART },
      },
    });
    await waitFor(() => expect(screen.getByTestId('run-card')).toBeTruthy());
    const text = document.querySelector('[data-unit="SCR-01"]')?.textContent ?? '';
    expect(text).toContain('commit 9d1e2aa');
    expect(text).toContain('đã loại phần ngoài phạm vi: ERR-S4-05');
    expect(text).toContain('(scr: SCR-01; files: docs/UIUX/tokens.json)');
  });

  it('chưa có lần chạy: trạng thái rỗng', async () => {
    renderScreen(<AgentRuns />, {
      path: '/p/SDLC-STUDIO/runs',
      route: '/p/:projectId/runs/:runId?',
      handlers: { 'GET /session': SESSION, [`GET ${P}`]: { status: 200, body: [] } },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('empty'),
    );
    expect(screen.getByText('Chưa có lần chạy nào')).toBeTruthy();
  });

  it('lỗi tải: trạng thái lỗi', async () => {
    renderScreen(<AgentRuns />, {
      path: '/p/SDLC-STUDIO/runs',
      route: '/p/:projectId/runs/:runId?',
      handlers: {
        'GET /session': SESSION,
        [`GET ${P}`]: { status: 500, body: { code: 'ERR-PRJ-06' } },
      },
    });
    await waitFor(() =>
      expect(document.querySelector('main')?.getAttribute('data-state')).toBe('error'),
    );
  });
});

describe('chọn mô hình theo tác tử (FR-AIC-04)', () => {
  it('chỉ gửi ô đã chọn, theo giai đoạn rồi loại tác tử', () => {
    const c = choicesOf({
      agentModels: [
        { stage: 2, agentType: 'review', model: 'b' },
        { stage: 1, agentType: 'compose', model: 'a' },
      ],
    });
    expect(agentModelsOf({ ...c, '3:compose': '' })).toEqual([
      { stage: 1, agentType: 'compose', model: 'a' },
      { stage: 2, agentType: 'review', model: 'b' },
    ]);
  });

  it('SCR-05 có bảng mô hình, lưu gọi saveAgentModels', async () => {
    const project = {
      code: 'SDLC-STUDIO',
      name: 'SDLC Studio',
      domainPack: 'software',
      mainBranch: 'main',
      riskLevel: 'medium',
      params: { maxDataAgeDays: 90 },
      gates: [],
      agentModels: [{ stage: 1, agentType: 'compose', model: 'claude-sonnet-5-5' }],
    };
    const sent: unknown[] = [];
    const r = renderScreen(<ProjectSettings />, {
      path: '/p/SDLC-STUDIO/settings',
      route: '/p/:projectId/settings',
      handlers: {
        'GET /session': SESSION,
        'GET /projects/SDLC-STUDIO': { status: 200, body: project },
        'GET /projects/SDLC-STUDIO/audit': { status: 200, body: [] },
        'GET /connection': {
          status: 200,
          body: { mode: 'subscription', models: ['claude-opus-5-5', 'claude-sonnet-5-5'] },
        },
        'PUT /projects/SDLC-STUDIO/agent-models': (b: unknown) => {
          sent.push(b);
          return { status: 200, body: project };
        },
      },
    });
    // Cả bộ chạy song song trên Windows dựng màn hình chậm hơn 1 giây mặc định (cổng 5 dự án mẫu, Pha 4).
    await waitFor(() => expect(screen.getByText('Lưu mô hình')).toBeTruthy(), { timeout: 10_000 });
    const input = (label: string) =>
      screen
        .getAllByLabelText(label)
        .find((e) => e instanceof HTMLInputElement && e.type !== 'hidden') as HTMLInputElement;
    expect(input('Mô hình cho Tác tử soạn giai đoạn 1').value).toBe('claude-sonnet-5-5');
    expect(input('Mô hình cho Tác tử review giai đoạn 2').placeholder).toBe(
      'Mặc định: claude-opus-5-5',
    );
    fireEvent.click(screen.getByText('Lưu mô hình'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      agentModels: [{ stage: 1, agentType: 'compose', model: 'claude-sonnet-5-5' }],
    });
    await waitFor(() => expect(screen.getByText('Đã lưu mô hình theo tác tử.')).toBeTruthy());
    expect(r.server.calls.some((c) => c.path === '/projects/SDLC-STUDIO/agent-models')).toBe(true);
  });
});
