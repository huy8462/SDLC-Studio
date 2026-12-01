/**
 * Tệp ảnh chụp của giai đoạn 4 (mục 5.3 của DDD-04; TSK-102): `GET
 * /api/v1/projects/{projectId}/s4/screenshot-files/repo/<SCR>/<tệp>.png` (ảnh trạng thái `default` tại
 * đầu nhánh) và `.../cache/<commit>/<SCR>/<tệp>.png` (ảnh trạng thái khác trong thư mục đệm của bản
 * cài đặt). Không thuộc openapi.yaml vì trả PNG; vẫn dưới `/api` nên móc `onRequest` của `app.ts` kiểm
 * phiên và `Host`. Quyền đọc do `readScreenshotAsset` của gói giai đoạn 4 kiểm.
 */
import { Buffer } from 'node:buffer';

import { readInstallConfig, type InstallPaths } from '@sdlc-studio/core/install';
import type { Language } from '@sdlc-studio/core/i18n';
import type { AppError, Clock } from '@sdlc-studio/core/kernel';
import type { ProjectContext } from '@sdlc-studio/core/project';
import { readScreenshotAsset, SCREENSHOT_FILES_ROUTE } from '@sdlc-studio/stage-s4';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { projectAndActor } from '../actor.js';
import { errorBody, httpStatusOf } from '../errors.js';

export interface ScreenshotFilesDeps {
  readonly paths: InstallPaths;
  readonly clock: Clock;
  /** Phần bối cảnh của CMP-05 mà kiểm thử ghi đè, như các điểm cuối khác. */
  readonly projectContext?: Partial<ProjectContext>;
}

function fail(reply: FastifyReply, error: AppError, lang: Language): FastifyReply {
  return reply
    .code(httpStatusOf(error.code))
    .type('application/json; charset=utf-8')
    .send(errorBody(error, lang));
}

/** Đăng ký đường `GET` (Fastify tự thêm HEAD) của tệp ảnh chụp. */
export async function registerScreenshotFiles(
  app: FastifyInstance,
  deps: ScreenshotFilesDeps,
): Promise<void> {
  app.get(`${SCREENSHOT_FILES_ROUTE}/*`, async (request: FastifyRequest, reply: FastifyReply) => {
    const config = await readInstallConfig(deps.paths);
    if (!config.ok) return fail(reply, config.error, 'vi');
    const lang = config.value.localUser?.uiLanguage ?? 'vi';
    const params = request.params as Record<string, string>;
    const ctx: ProjectContext = { paths: deps.paths, clock: deps.clock, ...deps.projectContext };
    const p = await projectAndActor({ config: config.value, ctx, params });
    if (!p.ok) return fail(reply, p.error, lang);
    const rest = (request.url.split('?')[0] ?? '').split('/screenshot-files/')[1] ?? '';
    const file = await readScreenshotAsset(ctx, p.value.opened, p.value.actor, rest);
    if (!file.ok) return fail(reply, file.error, lang);
    return reply
      .header('Cache-Control', 'private, no-cache')
      .type(file.value.contentType)
      .send(Buffer.from(file.value.data));
  });
}
