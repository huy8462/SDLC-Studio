/**
 * Nhật ký gọi mô hình `<thư mục dữ liệu>/logs/model-calls.jsonl` (thực thể `ModelCallLog`;
 * FR-AIC-10, NFR-01; mục 5.7 và 5.14 của DDD-00).
 *
 * Mỗi lần CMP-07 tạo tiến trình Claude Code ghi một dòng: thời điểm, mô hình, dự án, giai đoạn, lần
 * chạy, cách kết nối. Không có nội dung tài liệu hay hội thoại. Chỉ ghi thêm.
 */
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { err, ok, systemClock, toTimestamp, type Clock, type Result } from '../kernel/index.js';
import { redact } from './redact.js';

export const CONNECTION_MODES = ['subscription', 'api_key'] as const;
export type ConnectionMode = (typeof CONNECTION_MODES)[number];

/** Dòng nhật ký gọi mô hình (`ModelCallLog`). Thứ tự thuộc tính là thứ tự khóa trong dòng. */
export interface ModelCallLog {
  readonly at: string;
  readonly model: string;
  readonly projectCode: string;
  /** 0..8; 0 là kiểm tra kết nối. */
  readonly stage: number;
  readonly runId?: string;
  readonly mode: ConnectionMode;
}

export type ModelCallInput = Omit<ModelCallLog, 'at'>;

/** Dòng JSONL của một lần gọi; khóa theo thứ tự cố định, đã che bí mật. */
export function modelCallLine(entry: ModelCallLog): string {
  const ordered: Record<string, string | number> = {
    at: entry.at,
    model: entry.model,
    projectCode: entry.projectCode,
    stage: entry.stage,
  };
  if (entry.runId !== undefined) ordered['runId'] = entry.runId;
  ordered['mode'] = entry.mode;
  return JSON.stringify(redact(ordered)) + '\n';
}

/**
 * Ghi một dòng vào nhật ký gọi mô hình. Dữ liệu sai (giai đoạn ngoài 0..8, cách kết nối lạ, mô
 * hình rỗng) là lỗi lập trình nên ném lỗi; lỗi ghi tệp trả SYS-01.
 */
export async function logModelCall(
  file: string,
  input: ModelCallInput,
  clock: Clock = systemClock,
): Promise<Result<ModelCallLog>> {
  if (!Number.isInteger(input.stage) || input.stage < 0 || input.stage > 8) {
    throw new RangeError(`Giai đoạn ngoài 0..8: ${input.stage}`);
  }
  if (!(CONNECTION_MODES as readonly string[]).includes(input.mode)) {
    throw new TypeError(`Cách kết nối không hợp lệ: ${input.mode}`);
  }
  if (input.model === '' || input.projectCode === '') {
    throw new TypeError('Thiếu mô hình hoặc mã dự án');
  }
  const entry: ModelCallLog = {
    at: toTimestamp(clock.now()),
    model: input.model,
    projectCode: input.projectCode,
    stage: input.stage,
    ...(input.runId !== undefined ? { runId: input.runId } : {}),
    mode: input.mode,
  };
  try {
    await mkdir(dirname(file), { recursive: true });
    await appendFile(file, modelCallLine(entry), 'utf8');
  } catch (e) {
    return err('SYS-01', { file, reason: 'append' }, e);
  }
  return ok(entry);
}

/** Đọc lại nhật ký gọi mô hình (báo cáo chi phí, kiểm thử). Chưa có tệp thì danh sách rỗng. */
export async function readModelCalls(file: string): Promise<Result<ModelCallLog[]>> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return ok([]);
    return err('SYS-01', { file, reason: 'read' }, e);
  }
  const out: ModelCallLog[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]?.trim() ?? '';
    if (line === '') continue;
    try {
      out.push(JSON.parse(line) as ModelCallLog);
    } catch (e) {
      return err('SYS-01', { file, line: i + 1, reason: 'json' }, e);
    }
  }
  return ok(out);
}
