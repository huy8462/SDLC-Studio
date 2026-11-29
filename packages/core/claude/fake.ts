/**
 * Bản giả của tiến trình `claude` để kiểm thử: phát lại các dòng JSON đã ghi (dữ liệu của phép thử
 * TSK-003 ở `__fixtures__/`) mà không gọi mô hình thật.
 */
import type { ClaudeCommand, ClaudeProcess, SpawnClaude, SpawnExit } from './guard.js';

/** Kịch bản của một lần tạo tiến trình. */
export interface FakeScript {
  readonly lines?: readonly string[];
  readonly exitCode?: number;
  /** Không tạo được tiến trình (ví dụ `ENOENT`: không tìm thấy `claude`). */
  readonly spawnErrorCode?: string;
  readonly stderr?: string;
  /** Sau khi phát hết dòng thì treo cho tới khi bị dừng (thử thời gian chờ, nút Dừng). */
  readonly hang?: boolean;
}

export interface FakeSpawn extends SpawnClaude {
  /** Các lệnh đã nhận, theo thứ tự. */
  readonly calls: ClaudeCommand[];
  /** Số lần bị dừng. */
  readonly kills: () => number;
}

/** Dòng của một phiên một lượt thành công (dạng rút gọn của `session-minimal.jsonl`). */
export const OK_SESSION: readonly string[] = [
  JSON.stringify({
    type: 'system',
    subtype: 'init',
    claude_code_version: '2.1.332',
    model: 'claude-haiku-5-5',
    apiKeySource: 'none',
  }),
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text: 'OK' }] },
  }),
  JSON.stringify({
    type: 'result',
    subtype: 'success',
    is_error: false,
    terminal_reason: 'completed',
    result: 'OK',
    usage: { input_tokens: 2, output_tokens: 4 },
  }),
];

/**
 * Tạo bản giả. `script` là một kịch bản dùng cho mọi lần, một danh sách theo thứ tự lần tạo tiến
 * trình (lần vượt quá dùng kịch bản cuối), hoặc một hàm theo lệnh và số thứ tự.
 */
export function fakeSpawn(
  script: FakeScript | readonly FakeScript[] | ((command: ClaudeCommand, n: number) => FakeScript),
): FakeSpawn {
  const calls: ClaudeCommand[] = [];
  let kills = 0;
  const pick = (command: ClaudeCommand, n: number): FakeScript => {
    if (typeof script === 'function') return script(command, n);
    if (Array.isArray(script)) {
      const list = script as readonly FakeScript[];
      return list[Math.min(n, list.length - 1)] ?? {};
    }
    return script as FakeScript;
  };
  const spawn = (command: ClaudeCommand): ClaudeProcess => {
    const s = pick(command, calls.length);
    calls.push(command);
    let release: () => void = () => {};
    const killed = new Promise<void>((resolve) => {
      release = resolve;
    });
    let wasKilled = false;
    async function* lines(): AsyncGenerator<string> {
      if (s.spawnErrorCode !== undefined) return;
      for (const line of s.lines ?? []) {
        if (wasKilled) return;
        yield line;
        await Promise.resolve();
      }
      if (s.hang && !wasKilled) await killed;
    }
    let finish: (exit: SpawnExit) => void = () => {};
    const exit = new Promise<SpawnExit>((resolve) => {
      finish = resolve;
    });
    const iterable: AsyncIterable<string> = {
      [Symbol.asyncIterator]() {
        const it = lines();
        return {
          next: async () => {
            const r = await it.next();
            if (r.done) {
              finish(
                s.spawnErrorCode !== undefined
                  ? { spawnErrorCode: s.spawnErrorCode, stderr: s.stderr ?? '' }
                  : wasKilled
                    ? { stderr: s.stderr ?? '' }
                    : { exitCode: s.exitCode ?? 0, stderr: s.stderr ?? '' },
              );
            }
            return r;
          },
        };
      },
    };
    return {
      lines: iterable,
      exit,
      kill() {
        kills += 1;
        wasKilled = true;
        release();
      },
    };
  };
  return Object.assign(spawn, { calls, kills: () => kills });
}
