/**
 * Các lần chạy đang chạy trong tiến trình máy chủ (CMP-06; TSK-054 bước 2): đánh `seq` cho sự kiện,
 * bộ đệm phát lại cho SSE (FR-AIC-06), báo `stalled` sau 10 phút không có diễn biến, nút Dừng.
 *
 * Bộ đệm chỉ nằm trong bộ nhớ (`RunEvent` không lưu); lần chạy đã kết thúc được giữ lại một ít để
 * người xem nối lại kịp đọc sự kiện `ended`.
 */
import { timestamp, type Clock } from '../kernel/index.js';
import type { AgentRun, RunEvent, RunEventKind, RunUnit } from './model.js';

export const STALL_MS = 10 * 60_000;
/** Số lần chạy đã kết thúc còn giữ bộ đệm. */
export const KEEP_ENDED = 20;

export type RunListener = (event: RunEvent) => void;

export interface LiveRunInfo {
  readonly runId: string;
  readonly projectCode: string;
  readonly stage: number;
  readonly agentType: string;
  readonly compose: boolean;
  /** Đối tượng của lần chạy (mã TSK của tác tử `code`). */
  readonly target?: string;
  /**
   * `job`: thao tác lâu của máy chủ chạy nền (chụp ảnh, nộp cổng; TSK-114), dùng chung bộ đệm sự
   * kiện và SSE nhưng không phải lần chạy tác tử: không có bản ghi `AgentRun`, không tính vào lần
   * chạy đang chạy của giai đoạn. Mặc định `agent`.
   */
  readonly kind?: 'agent' | 'job';
}

interface Live extends LiveRunInfo {
  readonly events: RunEvent[];
  readonly listeners: Set<RunListener>;
  readonly abort: AbortController;
  /** Đơn vị đã xử lý trong lúc chạy (DEF-P4-050); bản ghi `AgentRun` chỉ có ở `agent.end`. */
  readonly units: RunUnit[];
  seq: number;
  ended: boolean;
  timer?: ReturnType<typeof setTimeout>;
  done?: Promise<AgentRun>;
}

/** Tay cầm mà bộ điều phối dùng để phát sự kiện của một lần chạy. */
export interface RunHandle {
  readonly signal: AbortSignal;
  emit(kind: RunEventKind, message?: string): RunEvent;
  /** Ghi một đơn vị vừa xử lý (đã commit hoặc bị loại) để `getRun`, `listRuns` hiện ngay. */
  addUnit(unit: RunUnit): void;
  /** Đánh dấu kết thúc: phát `ended`, ngừng hẹn giờ `stalled`. */
  end(message?: string): void;
}

export interface Subscription {
  /** Sự kiện có `seq` lớn hơn `afterSeq` đang có trong bộ đệm. */
  readonly replay: readonly RunEvent[];
  readonly ended: boolean;
  unsubscribe(): void;
}

const isAgent = (r: LiveRunInfo): boolean => r.kind !== 'job';

export class RunManager {
  readonly #clock: Clock;
  readonly #stallMs: number;
  readonly #runs = new Map<string, Live>();

  constructor(options: { readonly clock: Clock; readonly stallMs?: number }) {
    this.#clock = options.clock;
    this.#stallMs = options.stallMs ?? STALL_MS;
  }

  /** Thêm một lần chạy đang chạy. */
  register(info: LiveRunInfo): RunHandle {
    const live: Live = {
      ...info,
      events: [],
      listeners: new Set(),
      abort: new AbortController(),
      units: [],
      seq: 0,
      ended: false,
    };
    this.#runs.set(info.runId, live);
    this.#arm(live);
    const emit = (kind: RunEventKind, message?: string): RunEvent => {
      live.seq += 1;
      const event: RunEvent = {
        runId: live.runId,
        seq: live.seq,
        at: timestamp(this.#clock),
        kind,
        ...(message !== undefined ? { message } : {}),
      };
      live.events.push(event);
      for (const l of live.listeners) l(event);
      if (kind !== 'stalled' && !live.ended) this.#arm(live);
      return event;
    };
    return {
      signal: live.abort.signal,
      emit,
      addUnit: (unit) => {
        if (!live.ended) live.units.push(unit);
      },
      end: (message) => {
        if (live.ended) return;
        if (live.timer !== undefined) clearTimeout(live.timer);
        emit('ended', message);
        live.ended = true;
        live.listeners.clear();
        this.#trim();
      },
    };
  }

  #arm(live: Live): void {
    if (live.timer !== undefined) clearTimeout(live.timer);
    live.timer = setTimeout(() => {
      if (live.ended) return;
      live.seq += 1;
      const event: RunEvent = {
        runId: live.runId,
        seq: live.seq,
        at: timestamp(this.#clock),
        kind: 'stalled',
      };
      live.events.push(event);
      for (const l of live.listeners) l(event);
      this.#arm(live);
    }, this.#stallMs);
    live.timer.unref?.();
  }

  #trim(): void {
    const ended = [...this.#runs.values()].filter((r) => r.ended);
    for (const r of ended.slice(0, Math.max(0, ended.length - KEEP_ENDED))) {
      this.#runs.delete(r.runId);
    }
  }

  /** Gắn lời hứa kết thúc của lần chạy (test và tác tử review đợi). */
  setDone(runId: string, done: Promise<AgentRun>): void {
    const live = this.#runs.get(runId);
    if (live) live.done = done;
  }

  done(runId: string): Promise<AgentRun> | undefined {
    return this.#runs.get(runId)?.done;
  }

  /**
   * Đơn vị đã xử lý của lần chạy đang chạy (DEF-P4-050); lần chạy đã kết thúc hoặc không có trong
   * bộ nhớ trả `undefined` (đọc bản ghi `AgentRun`).
   */
  liveUnits(runId: string): readonly RunUnit[] | undefined {
    const live = this.#runs.get(runId);
    return live === undefined || live.ended ? undefined : [...live.units];
  }

  /**
   * Bản ghi lần chạy kèm đơn vị đang có trong bộ nhớ khi bản ghi còn `running` (DEF-P4-050: SCR-22
   * hiện tệp đã ghi khi đang chạy).
   */
  withLiveUnits(run: AgentRun): AgentRun {
    if (run.outcome !== 'running') return run;
    const units = this.liveUnits(run.runId);
    return units === undefined || units.length === 0 ? run : { ...run, units };
  }

  /** Lần chạy còn bộ đệm trong bộ nhớ (đang chạy hoặc vừa kết thúc). */
  has(runId: string): boolean {
    return this.#runs.has(runId);
  }

  isActive(runId: string): boolean {
    const live = this.#runs.get(runId);
    return live !== undefined && !live.ended;
  }

  /** Mã các lần chạy tác tử chưa kết thúc. */
  activeIds(): Set<string> {
    return new Set(
      [...this.#runs.values()].filter((r) => !r.ended && isAgent(r)).map((r) => r.runId),
    );
  }

  /** Việc nền chưa kết thúc của loại `agentType` trên dự án (ví dụ một lần chụp ảnh đang chạy). */
  activeJob(projectCode: string, agentType: string): string | undefined {
    return [...this.#runs.values()].find(
      (r) =>
        !r.ended && r.kind === 'job' && r.projectCode === projectCode && r.agentType === agentType,
    )?.runId;
  }

  /** Lần chạy loại soạn đang chạy trên giai đoạn của dự án. */
  activeCompose(projectCode: string, stage: number): string | undefined {
    return [...this.#runs.values()].find(
      (r) =>
        !r.ended && isAgent(r) && r.compose && r.projectCode === projectCode && r.stage === stage,
    )?.runId;
  }

  /** Lần chạy chưa kết thúc của dự án ở giai đoạn `stage` (`StageWorkspace.activeRun`). */
  activeOn(projectCode: string, stage: number): string | undefined {
    return [...this.#runs.values()].find(
      (r) => !r.ended && isAgent(r) && r.projectCode === projectCode && r.stage === stage,
    )?.runId;
  }

  /** Lần chạy chưa kết thúc của loại tác tử `agentType` trên giai đoạn (tác tử review của cổng). */
  /** Lần chạy chưa kết thúc của loại tác tử `agentType` trên đối tượng `target` (một TSK). */
  activeTarget(projectCode: string, agentType: string, target: string): string | undefined {
    return [...this.#runs.values()].find(
      (r) =>
        !r.ended &&
        isAgent(r) &&
        r.projectCode === projectCode &&
        r.agentType === agentType &&
        r.target === target,
    )?.runId;
  }

  activeAgent(projectCode: string, stage: number, agentType: string): string | undefined {
    return [...this.#runs.values()].find(
      (r) =>
        !r.ended &&
        isAgent(r) &&
        r.projectCode === projectCode &&
        r.stage === stage &&
        r.agentType === agentType,
    )?.runId;
  }

  /** Theo dõi sự kiện, phát lại từ sau `afterSeq` (tiêu đề `Last-Event-ID`). */
  subscribe(runId: string, afterSeq: number, listener: RunListener): Subscription | undefined {
    const live = this.#runs.get(runId);
    if (live === undefined) return undefined;
    const replay = live.events.filter((e) => e.seq > afterSeq);
    if (!live.ended) live.listeners.add(listener);
    return {
      replay,
      ended: live.ended,
      unsubscribe: () => live.listeners.delete(listener),
    };
  }

  /** Nút Dừng: gửi tín hiệu dừng cho phiên. Lần chạy không đang chạy thì `false`. */
  stop(runId: string): boolean {
    const live = this.#runs.get(runId);
    if (live === undefined || live.ended) return false;
    live.abort.abort();
    return true;
  }
}
