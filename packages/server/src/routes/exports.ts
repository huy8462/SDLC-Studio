/**
 * Nhóm điểm cuối "Xuất bản" (mục 6 của DDD-00; TSK-062): `createExport`, `listExports`,
 * `downloadExport`. Bản xuất nằm ở `<thư mục dữ liệu>/exports/<mã dự án>/`, ngoài repo. Khung trang
 * lấy từ gói miền của dự án đi kèm bản cài đặt.
 */
import { err, ok } from '@sdlc-studio/core/kernel';
import {
  createProjectExport,
  listProjectExports,
  readProjectExport,
} from '@sdlc-studio/core/project';
import type { ExportRequest } from '@sdlc-studio/core/publish';

import { projectAndActor } from '../actor.js';
import type { RouteTable } from '../app.js';
import { domainPackDir } from '../gate-engine.js';
import { CODE_LOADERS } from './projects.js';

export const exportRoutes: RouteTable = {
  createExport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const pack = p.value.opened.project.value.domainPack;
    const packDir = domainPackDir(pack);
    if (packDir === undefined) return err('SYS-03', { domainPack: pack });
    const render = call.deps.renderDiagrams;
    const r = await createProjectExport(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.body as unknown as ExportRequest,
      { loaders: CODE_LOADERS },
      { packDir, ...(render ? { render } : {}) },
    );
    return r.ok ? ok({ status: 201, body: r.value }) : r;
  },

  listExports: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = listProjectExports(call.ctx, p.value.opened, p.value.actor);
    return r.ok ? ok({ body: r.value }) : r;
  },

  downloadExport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = readProjectExport(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.params['exportId'] ?? '',
    );
    return r.ok
      ? ok({
          file: {
            data: r.value.data,
            contentType: r.value.contentType,
            fileName: r.value.record.fileName,
          },
        })
      : r;
  },
};
