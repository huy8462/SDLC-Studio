/**
 * Lưu và đọc kết nối Claude (`saveConnection`, `getConnection` ở mục 5.7 của DDD-00; sơ đồ UC-7.1;
 * FR-AIC-01 đến 03).
 *
 * Lưu: kiểm dữ liệu, kiểm tra kết nối bằng một phiên thật (tối đa 30 giây), rồi mới ghi. Khóa API
 * mới được kiểm tra trước khi vào kho bí mật, nên lần lưu không đạt không đổi gì cả: kho bí mật,
 * `config.yaml` và lưu vết giữ như cũ. `config.yaml` chỉ có tên mục trong kho bí mật và 4 ký tự
 * cuối. Chuyển sang thuê bao thì xóa khóa cũ khỏi kho bí mật: với thuê bao chỉ lưu `mode`.
 */
import { appendInstallAudit, audit, registerSecret, secretTail } from '../audit/index.js';
import { readInstallConfig, updateInstallConfig, type InstallPaths } from '../install/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import {
  API_KEY_SECRET,
  CONNECTION_MODES,
  DEFAULT_CURRENCY,
  MODEL_PATTERN,
  OUTCOME_ERROR,
  validateConnection,
  type ClaudeConnection,
  type ConnectionMode,
  type ModelPrice,
} from './model.js';
import { checkConnection, type ConnectionDeps } from './test-connection.js';

/** Dữ liệu vào của `saveConnection` (thân của `PUT /connection`). */
export interface SaveConnectionInput {
  readonly mode: ConnectionMode;
  /** Khóa API mới. Bỏ trống khi đang dùng khóa API: giữ khóa đã lưu. */
  readonly apiKey?: string;
  readonly models: readonly string[];
  readonly prices?: readonly ModelPrice[];
  readonly currency?: string;
}

/** Người thực hiện, để ghi lưu vết. */
export interface ConnectionActor {
  readonly userId: string;
}

/** Độ dài khóa API chấp nhận được. */
export const API_KEY_MIN_LENGTH = 20;
export const API_KEY_MAX_LENGTH = 512;

const MODEL_RE = new RegExp(MODEL_PATTERN);

/** Kết nối đã lưu; chưa cấu hình thì `undefined`. */
export async function getConnection(
  paths: InstallPaths,
): Promise<Result<ClaudeConnection | undefined>> {
  const config = await readInstallConfig(paths);
  if (!config.ok) return config;
  if (config.value.connection === undefined) return ok(undefined);
  return validateConnection(config.value.connection, { code: 'SYS-01', file: paths.config });
}

/** Tối đa 4 chữ số thập phân, lớn hơn hoặc bằng 0. */
export function isPrice(value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return false;
  const scaled = value * 10_000;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

function invalid(field: string): Result<never> {
  return err('SYS-02', { field });
}

/** Kiểm dữ liệu vào; trả danh sách mô hình đã cắt khoảng trắng và khóa (nếu có) đã cắt. */
export function checkInput(
  input: SaveConnectionInput,
): Result<{ models: string[]; apiKey?: string; currency: string; prices?: ModelPrice[] }> {
  if (!(CONNECTION_MODES as readonly string[]).includes(input.mode)) return invalid('mode');
  const models = input.models.map((m) => m.trim());
  if (models.length === 0 || models.some((m) => !MODEL_RE.test(m))) return invalid('models');
  if (new Set(models).size !== models.length) return invalid('models');
  const currency = (input.currency ?? DEFAULT_CURRENCY).trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return invalid('currency');
  let prices: ModelPrice[] | undefined;
  if (input.prices !== undefined && input.prices.length > 0) {
    if (input.mode !== 'api_key') return invalid('prices');
    prices = [];
    const seen = new Set<string>();
    for (const p of input.prices) {
      if (!models.includes(p.model) || seen.has(p.model)) return invalid('prices');
      if (!isPrice(p.inputPerMTok) || !isPrice(p.outputPerMTok)) return invalid('prices');
      seen.add(p.model);
      prices.push({ model: p.model, inputPerMTok: p.inputPerMTok, outputPerMTok: p.outputPerMTok });
    }
  }
  const apiKey = input.apiKey?.trim();
  if (apiKey !== undefined && apiKey !== '') {
    if (input.mode !== 'api_key') return invalid('apiKey');
    if (apiKey.length < API_KEY_MIN_LENGTH || apiKey.length > API_KEY_MAX_LENGTH) {
      return invalid('apiKey');
    }
    if (/\s/.test(apiKey)) return invalid('apiKey');
    return ok({ models, apiKey, currency, ...(prices ? { prices } : {}) });
  }
  return ok({ models, currency, ...(prices ? { prices } : {}) });
}

/** Tóm tắt một kết nối cho lưu vết: không có khóa, chỉ 4 ký tự cuối. */
export function describeConnection(c: ClaudeConnection | undefined): string {
  if (c === undefined) return '';
  const parts = [`mode=${c.mode}`];
  if (c.last4 !== undefined) parts.push(`key=…${c.last4}`);
  parts.push(`models=${c.models.join(',')}`);
  if (c.prices !== undefined && c.prices.length > 0) parts.push(`prices=${c.prices.length}`);
  parts.push(`currency=${c.currency}`);
  return parts.join('; ');
}

/**
 * Lưu kết nối (UC-7.1). Dữ liệu sai: SYS-02 kèm tên trường. Chọn khóa API mà chưa có khóa nào:
 * SYS-02 `apiKey`. Kiểm tra không đạt: ERR-AIC-01, 02, 03 hoặc 05 (theo `outcome`), hoặc ERR-AIC-04
 * khi Claude Code báo không có mô hình đầu tiên; không ghi gì. Đạt: ghi kho bí mật, `config.yaml`
 * và một dòng lưu vết `connection` vào `logs/audit.jsonl`.
 */
export async function saveConnection(
  deps: ConnectionDeps,
  input: SaveConnectionInput,
  actor: ConnectionActor,
): Promise<Result<ClaudeConnection>> {
  const checked = checkInput(input);
  if (!checked.ok) return checked;
  const config = await readInstallConfig(deps.paths);
  if (!config.ok) return config;
  const current =
    config.value.connection === undefined
      ? undefined
      : validateConnection(config.value.connection, { code: 'SYS-01', file: deps.paths.config });
  if (current !== undefined && !current.ok) return current;
  const previous = current?.value;

  const { models, apiKey, currency, prices } = checked.value;
  if (apiKey !== undefined) registerSecret(apiKey);
  let last4: string | undefined;
  if (input.mode === 'api_key') {
    if (apiKey !== undefined) last4 = secretTail(apiKey);
    else if (previous?.mode === 'api_key' && previous.last4 !== undefined) last4 = previous.last4;
    else return invalid('apiKey');
  }
  const candidate: ClaudeConnection = {
    mode: input.mode,
    ...(input.mode === 'api_key' ? { secretRef: API_KEY_SECRET } : {}),
    ...(last4 !== undefined ? { last4 } : {}),
    models,
    ...(prices !== undefined ? { prices } : {}),
    currency,
    ...(previous?.claudeCodeVersion !== undefined
      ? { claudeCodeVersion: previous.claudeCodeVersion }
      : {}),
  };

  const test = await checkConnection(candidate, deps, {
    ...(apiKey !== undefined ? { apiKey } : {}),
    ...(config.value.claudePath !== undefined ? { claudePath: config.value.claudePath } : {}),
  });
  if (!test.ok) return test;
  const { result, claudeCodeVersion } = test.value;
  if (result.outcome !== 'ok') {
    return err(OUTCOME_ERROR[result.outcome], { outcome: result.outcome });
  }

  if (apiKey !== undefined) {
    const stored = await deps.secretStore.set(API_KEY_SECRET, apiKey);
    if (!stored.ok) return stored;
  } else if (input.mode === 'subscription' && previous?.mode === 'api_key') {
    const removed = await deps.secretStore.delete(previous.secretRef ?? API_KEY_SECRET);
    if (!removed.ok) return removed;
  }
  const next: ClaudeConnection = {
    ...candidate,
    ...(claudeCodeVersion !== undefined ? { claudeCodeVersion } : {}),
    lastTest: result,
  };
  const saved = await updateInstallConfig(deps.paths, (c) => ok({ ...c, connection: next }));
  if (!saved.ok) return saved;
  const logged = await appendInstallAudit(
    deps.paths.auditLog,
    audit(actor, 'connection', 'claude', 'ok', {
      ...(previous !== undefined ? { oldValue: describeConnection(previous) } : {}),
      newValue: describeConnection(next),
      clock: deps.clock,
    }),
  );
  if (!logged.ok) return logged;
  return ok(next);
}
