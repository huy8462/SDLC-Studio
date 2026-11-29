/**
 * Nhóm điểm cuối "Phiên và bản cài đặt" của Pha 0 (bảng điểm cuối mục 6 của DDD-00): `getSession`,
 * `exchangeToken`, `completeSetup`, `runDoctor`.
 */
import { runDoctor } from '@sdlc-studio/core/install';
import { err, ok } from '@sdlc-studio/core/kernel';
import { completeSetup, type SetupInput } from '@sdlc-studio/core/project';

import type { RouteTable } from '../app.js';

export const sessionRoutes: RouteTable = {
  /** Phiên hiện tại và trạng thái thiết lập (SCR-01, SCR-02). */
  getSession: async ({ config, lang, deps }) => {
    const user = config.localUser;
    return ok({
      body: {
        ...(user === undefined ? {} : { user }),
        uiLanguage: lang,
        setupDone: user !== undefined,
        version: deps.version,
      },
    });
  },

  /** Đổi mã khởi động dùng một lần lấy cookie phiên. Mã sai, đã dùng, hết hạn: ERR-PRJ-05. */
  exchangeToken: async ({ body, deps }) => {
    const session = deps.sessions.exchange(String(body['token'] ?? ''));
    if (session === undefined) return err('ERR-PRJ-05', { action: 'session.exchange' });
    return ok({ status: 204, session });
  },

  /** Tạo người dùng cục bộ ở lần chạy đầu (SCR-01, FR-PRJ-08). */
  completeSetup: async ({ body, deps }) => {
    const input: SetupInput = {
      displayName: String(body['displayName'] ?? ''),
      uiLanguage: body['uiLanguage'] === 'en' ? 'en' : 'vi',
      ...(typeof body['email'] === 'string' && body['email'] !== ''
        ? { email: body['email'] }
        : {}),
    };
    const user = await completeSetup(deps.paths, input);
    return user.ok ? ok({ status: 201, body: user.value }) : user;
  },

  /** Bảng kiểm công cụ ngoài (SCR-01; mục 5.13 của DDD-00). */
  runDoctor: async ({ deps }) => {
    const report = await runDoctor(await deps.doctorDeps());
    return ok({ body: { checks: report.checks } });
  },
};
