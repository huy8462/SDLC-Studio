/**
 * Nhóm điểm cuối "Kết nối Claude" (bảng điểm cuối mục 6 của DDD-00; sơ đồ UC-7.1; TSK-026):
 * `getConnection`, `saveConnection`, `testConnection`. Kết nối thuộc bản cài đặt; khóa API không
 * bao giờ có trong phản hồi (chỉ `last4`), và đổi kết nối được lưu vết ở `logs/audit.jsonl` của bản
 * cài đặt (lõi ghi).
 */
import type { ConnectionDeps, ModelPrice, SaveConnectionInput } from '@sdlc-studio/core/claude';
import { getConnection } from '@sdlc-studio/core/claude';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  installActorOf,
  saveInstallConnection,
  testInstallConnection,
  type Actor,
} from '@sdlc-studio/core/project';

import { localUser } from '../actor.js';
import type { Call, RouteTable } from '../app.js';

/** Phụ thuộc của bộ nối Claude cho một lời gọi. */
async function connectionDeps(call: Pick<Call, 'deps'>): Promise<ConnectionDeps> {
  const { deps } = call;
  const overrides = deps.claude ?? {};
  const secretStore = overrides.secretStore ?? (await deps.doctorDeps()).secretStore;
  return { paths: deps.paths, clock: deps.clock, ...overrides, secretStore };
}

/**
 * Người thực hiện: người dùng cục bộ với quyền cấp bản cài đặt (hợp quyền ở các dự án; DEF-P4-011),
 * nên người chỉ giữ Người soạn không đổi được kết nối (ERR-PRJ-05).
 */
async function actorOf(call: Pick<Call, 'config' | 'ctx'>): Promise<Result<Actor>> {
  const user = localUser(call);
  return user.ok ? installActorOf(call.ctx, user.value) : user;
}

function priceList(value: unknown): ModelPrice[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((p: Record<string, unknown>) => ({
    model: String(p['model'] ?? ''),
    inputPerMTok: String(p['inputPerMTok'] ?? ''),
    outputPerMTok: String(p['outputPerMTok'] ?? ''),
  }));
}

export const connectionRoutes: RouteTable = {
  /** Cấu hình kết nối, không có khóa. Chưa cấu hình: SYS-03. */
  getConnection: async (call) => {
    const actor = await actorOf(call);
    if (!actor.ok) return actor;
    const connection = await getConnection(call.deps.paths);
    if (!connection.ok) return connection;
    if (connection.value === undefined) return err('SYS-03', { resource: 'connection' });
    return ok({ body: connection.value });
  },

  /** Lưu cách kết nối, danh sách mô hình, bảng đơn giá; kiểm tra kết nối khi lưu (UC-7.1). */
  saveConnection: async (call) => {
    const actor = await actorOf(call);
    if (!actor.ok) return actor;
    const { body } = call;
    const prices = priceList(body['prices']);
    const input: SaveConnectionInput = {
      mode: body['mode'] === 'api_key' ? 'api_key' : 'subscription',
      models: Array.isArray(body['models']) ? body['models'].map(String) : [],
      ...(typeof body['apiKey'] === 'string' ? { apiKey: body['apiKey'] } : {}),
      ...(prices !== undefined ? { prices } : {}),
      ...(typeof body['currency'] === 'string' ? { currency: body['currency'] } : {}),
    };
    const saved = await saveInstallConnection(await connectionDeps(call), actor.value, input);
    return saved.ok ? ok({ body: saved.value }) : saved;
  },

  /** Kiểm tra kết nối đã lưu bằng một phiên tối thiểu; ghi `lastTest`. */
  testConnection: async (call) => {
    const actor = await actorOf(call);
    if (!actor.ok) return actor;
    const result = await testInstallConnection(await connectionDeps(call), actor.value);
    return result.ok ? ok({ body: result.value }) : result;
  },
};
