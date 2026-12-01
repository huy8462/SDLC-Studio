/**
 * Chuẩn hóa luồng dòng JSON của `claude -p --output-format stream-json --verbose` thành `StepEvent`
 * (mục 5.7 của DDD-00; dữ liệu phát lại ở `__fixtures__/` từ phép thử TSK-003).
 *
 * | Dòng JSON | Sự kiện |
 * |---|---|
 * | `system/init` | Không phát; đọc phiên bản Claude Code và mô hình |
 * | `assistant`: mỗi khối văn bản, suy nghĩ, gọi công cụ | `step` (gọi công cụ: tên công cụ) |
 * | `user`: kết quả thành công của công cụ ghi tệp | `file_written` (đường dẫn tệp) |
 * | `system/permission_denied` | `step` (tên công cụ, đường dẫn), ghi nhận bị từ chối |
 * | `rate_limit_event` | `usage` kèm mức đã dùng của cửa sổ hạn mức |
 * | `result` | `usage` rồi `ended` |
 * | `system/thinking_tokens`, `system/commands_changed`, dòng lạ | Bỏ qua |
 *
 * Nội dung hội thoại không đi vào sự kiện. Lỗi đọc được từ luồng (đăng nhập, mô hình, hạn mức, bị từ
 * chối quyền) được gom vào `StreamSignals` để `errors.ts` ánh xạ sang mã lỗi.
 */
import { timestamp, type Clock } from '../kernel/index.js';
import type { ConnectionMode, RateLimitInfo, StepEvent, StepKind, Usage } from './model.js';

/** Công cụ ghi tệp của Claude Code: kết quả thành công cho sự kiện `file_written`. */
export const WRITE_TOOLS: ReadonlySet<string> = new Set([
  'Write',
  'Edit',
  'MultiEdit',
  'NotebookEdit',
]);

/** Dòng `system` bị bỏ qua. */
export const IGNORED_SYSTEM: ReadonlySet<string> = new Set(['thinking_tokens', 'commands_changed']);

/** Dòng ranh giới đơn vị mà skill yêu cầu tác tử in ra: `<<unit-done: tên đơn vị>>`. */
export const UNIT_DONE = /<<unit-done:\s*([^>\n]+?)\s*>>/g;

/** Lời gọi công cụ bị Claude Code từ chối. */
export interface Denial {
  readonly tool: string;
  readonly path?: string;
}

/** Dòng kết quả cuối (`type: result`). */
export interface ResultLine {
  readonly isError: boolean;
  readonly terminalReason?: string;
  readonly apiErrorStatus?: number;
  /** Văn bản kết quả, chỉ dùng để nhận biết lỗi; không đưa vào sự kiện. */
  readonly text?: string;
}

/** Những gì đọc được từ luồng, dùng để kết luận lần chạy. */
export interface StreamSignals {
  readonly claudeCodeVersion?: string;
  readonly model?: string;
  readonly apiKeySource?: string;
  /** Giá trị `error` của các dòng `assistant` (ví dụ `authentication_failed`, `model_not_found`). */
  readonly errors: readonly string[];
  readonly apiErrorStatus?: number;
  readonly denials: readonly Denial[];
  readonly filesWritten: readonly string[];
  readonly rateLimit?: RateLimitInfo;
  readonly result?: ResultLine;
  readonly usage: Usage;
  /** Số dòng không đọc được dạng JSON. */
  readonly badLines: number;
}

type Json = Record<string, unknown>;

function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined;
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function pathOf(input: unknown): string | undefined {
  if (!isObject(input)) return undefined;
  return str(input['file_path']) ?? str(input['notebook_path']) ?? str(input['path']);
}

/** Bộ chuẩn hóa có trạng thái cho một phiên. */
export class StreamNormalizer {
  readonly #clock: Clock;
  readonly #mode: ConnectionMode;
  #seq = 0;
  #pendingWrites = new Map<string, { tool: string; path: string }>();
  #signals: {
    claudeCodeVersion?: string;
    model?: string;
    apiKeySource?: string;
    errors: string[];
    apiErrorStatus?: number;
    denials: Denial[];
    filesWritten: string[];
    rateLimit?: RateLimitInfo;
    result?: ResultLine;
    usage: Usage;
    badLines: number;
  };

  constructor(mode: ConnectionMode, clock: Clock, startSeq = 0) {
    this.#mode = mode;
    this.#clock = clock;
    this.#seq = startSeq;
    this.#signals = {
      errors: [],
      denials: [],
      filesWritten: [],
      usage: { source: mode === 'api_key' ? 'api_tokens' : 'subscription_reported' },
      badLines: 0,
    };
  }

  get signals(): StreamSignals {
    return this.#signals;
  }

  get seq(): number {
    return this.#seq;
  }

  #event(kind: StepKind, extra: Omit<StepEvent, 'seq' | 'at' | 'kind'> = {}): StepEvent {
    this.#seq += 1;
    return { seq: this.#seq, at: timestamp(this.#clock), kind, ...extra };
  }

  /** Nhận một dòng của đầu ra chuẩn; trả các sự kiện phát ra (có thể rỗng). */
  push(raw: string): StepEvent[] {
    const line = raw.trim();
    if (line === '') return [];
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      this.#signals.badLines += 1;
      return [];
    }
    if (!isObject(value)) {
      this.#signals.badLines += 1;
      return [];
    }
    switch (value['type']) {
      case 'system':
        return this.#system(value);
      case 'assistant':
        return this.#assistant(value);
      case 'user':
        return this.#user(value);
      case 'rate_limit_event':
        return this.#rateLimit(value);
      case 'result':
        return this.#result(value);
      default:
        return [];
    }
  }

  #system(line: Json): StepEvent[] {
    const subtype = str(line['subtype']);
    if (subtype === 'init') {
      const version = str(line['claude_code_version']);
      const model = str(line['model']);
      const source = str(line['apiKeySource']);
      if (version !== undefined) this.#signals.claudeCodeVersion = version;
      if (model !== undefined) this.#signals.model = model;
      if (source !== undefined) this.#signals.apiKeySource = source;
      return [];
    }
    if (subtype === 'permission_denied') {
      const tool = str(line['tool_name']) ?? 'unknown';
      const id = str(line['tool_use_id']);
      const pending = id !== undefined ? this.#pendingWrites.get(id) : undefined;
      if (id !== undefined) this.#pendingWrites.delete(id);
      this.#deny({ tool, ...(pending ? { path: pending.path } : {}) });
      return [
        this.#event('step', { message: `${tool} denied${pending ? ` ${pending.path}` : ''}` }),
      ];
    }
    return [];
  }

  #deny(denial: Denial): void {
    const seen = this.#signals.denials.some(
      (d) => d.tool === denial.tool && d.path === denial.path,
    );
    if (!seen) this.#signals.denials.push(denial);
  }

  #assistant(line: Json): StepEvent[] {
    const error = str(line['error']);
    if (error !== undefined) this.#signals.errors.push(error);
    const status = num(line['api_error_status']);
    if (status !== undefined) this.#signals.apiErrorStatus = status;
    const message = isObject(line['message']) ? line['message'] : {};
    const content = Array.isArray(message['content']) ? message['content'] : [];
    const out: StepEvent[] = [];
    for (const block of content) {
      if (!isObject(block)) continue;
      if (block['type'] === 'tool_use') {
        const tool = str(block['name']) ?? 'unknown';
        const id = str(block['id']);
        const path = pathOf(block['input']);
        if (WRITE_TOOLS.has(tool) && id !== undefined && path !== undefined) {
          this.#pendingWrites.set(id, { tool, path });
        }
        out.push(this.#event('step', { message: tool }));
      } else {
        const text = block['type'] === 'text' ? (str(block['text']) ?? '') : '';
        const units = [...text.matchAll(UNIT_DONE)].map((m) => (m[1] ?? '').trim());
        if (units.length === 0) out.push(this.#event('step'));
        for (const unit of units.filter((u) => u !== '')) {
          out.push(this.#event('step', { message: `unit-done: ${unit}`, unitDone: unit }));
        }
      }
    }
    if (out.length === 0) out.push(this.#event('step'));
    return out;
  }

  #user(line: Json): StepEvent[] {
    const message = isObject(line['message']) ? line['message'] : {};
    const content = Array.isArray(message['content']) ? message['content'] : [];
    const out: StepEvent[] = [];
    for (const block of content) {
      if (!isObject(block) || block['type'] !== 'tool_result') continue;
      const id = str(block['tool_use_id']);
      if (id === undefined) continue;
      const pending = this.#pendingWrites.get(id);
      if (pending === undefined) continue;
      this.#pendingWrites.delete(id);
      if (block['is_error'] === true) continue;
      if (!this.#signals.filesWritten.includes(pending.path)) {
        this.#signals.filesWritten.push(pending.path);
      }
      out.push(this.#event('file_written', { message: pending.path }));
    }
    return out;
  }

  #rateLimit(line: Json): StepEvent[] {
    const info = isObject(line['rate_limit_info']) ? line['rate_limit_info'] : {};
    const window = str(info['rateLimitType']);
    const windows = isObject(info['unifiedWindows']) ? info['unifiedWindows'] : {};
    const current = window !== undefined && isObject(windows[window]) ? windows[window] : {};
    const utilization = num(current['utilization']);
    const resetsAt = num(info['resetsAt']) ?? num(current['resetsAt']);
    const rateLimit: RateLimitInfo = {
      status: str(info['status']) ?? 'unknown',
      ...(window !== undefined ? { window } : {}),
      ...(utilization !== undefined ? { utilization } : {}),
      ...(resetsAt !== undefined ? { resetsAt } : {}),
    };
    this.#signals.rateLimit = rateLimit;
    return [this.#event('usage', { usage: this.#signals.usage, rateLimit })];
  }

  #result(line: Json): StepEvent[] {
    const terminalReason = str(line['terminal_reason']) ?? str(line['subtype']);
    const apiErrorStatus = num(line['api_error_status']);
    const text = str(line['result']);
    this.#signals.result = {
      isError: line['is_error'] === true,
      ...(terminalReason !== undefined ? { terminalReason } : {}),
      ...(apiErrorStatus !== undefined ? { apiErrorStatus } : {}),
      ...(text !== undefined ? { text } : {}),
    };
    if (apiErrorStatus !== undefined) this.#signals.apiErrorStatus = apiErrorStatus;
    const denials = Array.isArray(line['permission_denials']) ? line['permission_denials'] : [];
    for (const d of denials) {
      if (!isObject(d)) continue;
      const path = pathOf(d['tool_input']);
      this.#deny({ tool: str(d['tool_name']) ?? 'unknown', ...(path ? { path } : {}) });
    }
    const usage = isObject(line['usage']) ? line['usage'] : {};
    // Token vào gồm cả phần đọc và ghi bộ đệm câu lệnh; chỉ `input_tokens` thì chỉ còn vài token.
    const inputParts = ['input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens']
      .map((k) => num(usage[k]))
      .filter((n): n is number => n !== undefined);
    const inputTokens = inputParts.length > 0 ? inputParts.reduce((a, b) => a + b, 0) : undefined;
    const outputTokens = num(usage['output_tokens']);
    this.#signals.usage = {
      source: this.#mode === 'api_key' ? 'api_tokens' : 'subscription_reported',
      ...(inputTokens !== undefined ? { inputTokens } : {}),
      ...(outputTokens !== undefined ? { outputTokens } : {}),
      ...(this.#mode === 'subscription' ? { reported: reportedUsage(line, usage) } : {}),
    };
    return [
      this.#event('usage', { usage: this.#signals.usage }),
      this.#event('ended', terminalReason !== undefined ? { message: terminalReason } : {}),
    ];
  }
}

/** Phần lượng sử dụng do Claude Code báo, giữ nguyên tên trường. */
function reportedUsage(line: Json, usage: Json): Record<string, unknown> {
  const out: Record<string, unknown> = { ...usage };
  const cost = num(line['total_cost_usd']);
  if (cost !== undefined) out['total_cost_usd'] = cost;
  return out;
}

/** Chuẩn hóa cả một luồng đã có sẵn (phát lại, kiểm thử). */
export function normalizeStream(
  lines: readonly string[],
  mode: ConnectionMode,
  clock: Clock,
): { events: StepEvent[]; signals: StreamSignals } {
  const n = new StreamNormalizer(mode, clock);
  const events = lines.flatMap((l) => n.push(l));
  return { events, signals: n.signals };
}
