/**
 * Nhóm điểm cuối "Tài liệu", phần đọc (bảng điểm cuối mục 6 của DDD-00; TSK-022): `listDocuments`,
 * `getDocument`. Mỗi điểm cuối gọi đúng một hàm của lõi.
 */
import type { DocLanguage } from '@sdlc-studio/core/docstore';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import { listProjectDocuments, openDocumentView } from '@sdlc-studio/core/project';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { CODE_LOADERS } from './projects.js';

const body200 = <T>(r: Result<T>): Result<Outcome> => (r.ok ? ok({ body: r.value }) : r);

function language(v: unknown): DocLanguage | undefined {
  return v === 'vi' || v === 'en' ? v : undefined;
}

export const documentReadRoutes: RouteTable = {
  listDocuments: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const stage = call.query['stage'];
    const lang = language(call.query['language']);
    return body200(
      await listProjectDocuments(call.ctx, p.value.opened, p.value.actor, {
        ...(typeof stage === 'number' ? { stage } : {}),
        ...(lang ? { language: lang } : {}),
      }),
    );
  },

  getDocument: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const lang = language(call.query['language']) ?? p.value.opened.project.value.sourceLanguage;
    const commit = call.query['commit'];
    return body200(
      await openDocumentView(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['docId'] ?? '',
        lang,
        { loaders: CODE_LOADERS },
        typeof commit === 'string' ? commit : undefined,
      ),
    );
  },
};
