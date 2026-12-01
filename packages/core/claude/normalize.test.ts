import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { FakeClock } from '../kernel/index.js';
import { classify } from './errors.js';
import { normalizeStream } from './normalize.js';

function fixture(name: string): string[] {
  const file = fileURLToPath(new URL(`./__fixtures__/${name}.jsonl`, import.meta.url));
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '');
}

const clock = new FakeClock('2026-11-29T10:00:00Z');

function kinds(name: string): string[] {
  return normalizeStream(fixture(name), 'subscription', clock).events.map((e) => e.kind);
}

describe('chuẩn hóa luồng Claude Code (mục 5.7 của DDD-00, dữ liệu TSK-003)', () => {
  it('phiên tối thiểu: step, usage (rate_limit_event), usage, ended; bỏ qua commands_changed', () => {
    expect(kinds('session-minimal')).toEqual(['step', 'usage', 'usage', 'ended']);
    const { events, signals } = normalizeStream(fixture('session-minimal'), 'subscription', clock);
    expect(signals.claudeCodeVersion).toMatch(/^2\.1\./);
    expect(signals.result).toMatchObject({ isError: false, terminalReason: 'completed' });
    expect(signals.rateLimit).toEqual({
      status: 'allowed',
      window: 'seven_day',
      utilization: 0.52,
      resetsAt: 1796108400,
    });
    expect(events[1]?.rateLimit?.utilization).toBe(0.52);
    const last = events.at(-2);
    expect(last?.usage).toMatchObject({
      source: 'subscription_reported',
      // 2 + 12.500 ghi bộ đệm + 16.825 đọc bộ đệm
      inputTokens: 29_327,
      outputTokens: 4,
    });
    expect(last?.usage?.reported).toHaveProperty('total_cost_usd');
    expect(events.map((e) => e.seq)).toEqual([1, 2, 3, 4]);
    expect(events.every((e) => e.at === '2026-11-29T10:00:00Z')).toBe(true);
    expect(classify(signals, { exitCode: 0, timedOut: false })).toEqual({
      retryable: false,
      stopped: false,
    });
  });

  it('phiên ghi tệp: file_written đúng đường dẫn sau kết quả thành công của Write', () => {
    expect(kinds('session-write-file')).toEqual([
      'step',
      'step',
      'usage',
      'step',
      'step',
      'file_written',
      'step',
      'usage',
      'ended',
    ]);
    const { events, signals } = normalizeStream(
      fixture('session-write-file'),
      'subscription',
      clock,
    );
    expect(signals.filesWritten).toEqual(['<CWD>\\out\\ket-qua.md']);
    expect(events.find((e) => e.kind === 'file_written')?.message).toBe('<CWD>\\out\\ket-qua.md');
    expect(events.filter((e) => e.message === 'Read' || e.message === 'Write')).toHaveLength(2);
  });

  it('nội dung hội thoại không đi vào sự kiện', () => {
    for (const name of [
      'session-minimal',
      'session-write-file',
      'session-permission-denied-8dot3',
    ]) {
      const { events } = normalizeStream(fixture(name), 'subscription', clock);
      const text = JSON.stringify(events);
      expect(text).not.toContain('LUA-CHIN-2026');
      expect(text).not.toContain('"OK"');
    }
  });

  it('bị chặn ghi (8.3): không có file_written; ERR-PRJ-04 dù is_error là false', () => {
    const { events, signals } = normalizeStream(
      fixture('session-permission-denied-8dot3'),
      'subscription',
      clock,
    );
    expect(events.some((e) => e.kind === 'file_written')).toBe(false);
    expect(signals.denials).toEqual([{ tool: 'Write', path: '<CWD>\\out\\ket-qua.md' }]);
    expect(signals.result?.isError).toBe(false);
    const v = classify(signals, { exitCode: 0, timedOut: false });
    expect(v.error?.code).toBe('ERR-PRJ-04');
    expect(v.error?.params).toMatchObject({ tool: 'Write' });
    expect(v.retryable).toBe(false);
  });

  it('lệnh shell bị từ chối trong phiên đã hoàn tất không làm hỏng lần chạy; bị chặn ghi thì vẫn lỗi', () => {
    const { signals } = normalizeStream(fixture('session-minimal'), 'subscription', clock);
    const withShell = { ...signals, denials: [{ tool: 'PowerShell' }, { tool: 'Bash' }] };
    expect(classify(withShell, { exitCode: 0, timedOut: false }).error).toBeUndefined();
    const withWrite = { ...signals, denials: [{ tool: 'Bash' }, { tool: 'Write', path: 'x.md' }] };
    expect(classify(withWrite, { exitCode: 0, timedOut: false }).error?.params).toMatchObject({
      tool: 'Write',
    });
    const failed = { ...withShell, result: { isError: true } };
    expect(classify(failed, { exitCode: 1, timedOut: false }).error?.code).toBe('ERR-PRJ-04');
  });

  it('chưa đăng nhập: ERR-AIC-02, không gọi lại', () => {
    const { signals } = normalizeStream(fixture('session-auth-failed'), 'subscription', clock);
    expect(signals.errors).toEqual(['authentication_failed']);
    const v = classify(signals, { exitCode: 1, timedOut: false });
    expect(v.error?.code).toBe('ERR-AIC-02');
    expect(v.retryable).toBe(false);
  });

  it('sai mô hình: ERR-AIC-04', () => {
    const { signals } = normalizeStream(fixture('session-bad-model'), 'subscription', clock);
    expect(signals.apiErrorStatus).toBe(404);
    expect(classify(signals, { exitCode: 1, timedOut: false }).error?.code).toBe('ERR-AIC-04');
  });

  it('bị dừng giữa chừng: không có ended; dừng theo yêu cầu cho trạng thái Đã dừng', () => {
    const { events, signals } = normalizeStream(fixture('session-stopped'), 'subscription', clock);
    expect(events.some((e) => e.kind === 'ended')).toBe(false);
    expect(signals.filesWritten).toEqual(['<CWD>\\bai-1.md']);
    expect(classify(signals, { timedOut: false, stopped: true })).toEqual({
      retryable: false,
      stopped: true,
    });
    const lost = classify(signals, { exitCode: 1, timedOut: false });
    expect(lost.error?.code).toBe('ERR-AIC-05');
    expect(lost.retryable).toBe(true);
  });

  it('khóa API: usage là api_tokens, không có reported', () => {
    const { signals } = normalizeStream(fixture('session-minimal'), 'api_key', clock);
    expect(signals.usage).toEqual({
      source: 'api_tokens',
      inputTokens: 29_327,
      outputTokens: 4,
    });
  });

  it('dòng hỏng và dòng lạ bị bỏ qua', () => {
    const { events, signals } = normalizeStream(
      ['không phải json', '[1]', '{"type":"stream_event"}', '{"type":"system","subtype":"x"}'],
      'subscription',
      clock,
    );
    expect(events).toEqual([]);
    expect(signals.badLines).toBe(2);
  });
});

describe('ánh xạ lỗi (bảng ở mục 5.7 của DDD-00)', () => {
  const base = {
    errors: [],
    denials: [],
    filesWritten: [],
    usage: { source: 'api_tokens' as const },
    badLines: 0,
  };

  it('không tìm thấy claude: ERR-AIC-01', () => {
    expect(classify(base, { timedOut: false, spawnErrorCode: 'ENOENT' }).error?.code).toBe(
      'ERR-AIC-01',
    );
    expect(
      classify(base, {
        exitCode: 1,
        timedOut: false,
        stderr: "'claude' is not recognized as an internal or external command",
      }).error?.code,
    ).toBe('ERR-AIC-01');
  });

  it('401, 403: ERR-AIC-02; 429 hoặc hết hạn mức của gói: ERR-AIC-03; không gọi lại', () => {
    for (const status of [401, 403]) {
      const v = classify(
        { ...base, apiErrorStatus: status, result: { isError: true } },
        { exitCode: 1, timedOut: false },
      );
      expect([v.error?.code, v.retryable]).toEqual(['ERR-AIC-02', false]);
    }
    const quota = classify(
      { ...base, apiErrorStatus: 429, result: { isError: true } },
      { exitCode: 1, timedOut: false },
    );
    expect([quota.error?.code, quota.retryable]).toEqual(['ERR-AIC-03', false]);
    const plan = classify(
      { ...base, rateLimit: { status: 'rejected' } },
      { exitCode: 1, timedOut: false },
    );
    expect(plan.error?.code).toBe('ERR-AIC-03');
    const text = classify(
      { ...base, result: { isError: true, text: "You've hit your usage limit" } },
      { exitCode: 1, timedOut: false },
    );
    expect(text.error?.code).toBe('ERR-AIC-03');
  });

  it('5xx, 529, quá thời gian: ERR-AIC-05 và được gọi lại', () => {
    for (const status of [500, 503, 529]) {
      const v = classify(
        { ...base, apiErrorStatus: status, result: { isError: true } },
        { exitCode: 1, timedOut: false },
      );
      expect([v.error?.code, v.retryable]).toEqual(['ERR-AIC-05', true]);
    }
    expect(classify(base, { timedOut: true }).retryable).toBe(true);
  });

  it('chữ "quota" trong kết quả của phiên thành công không bị coi là lỗi', () => {
    const v = classify(
      { ...base, result: { isError: false, text: 'Bảng quota và usage limit của dự án' } },
      { exitCode: 0, timedOut: false },
    );
    expect(v.error).toBeUndefined();
  });
});
