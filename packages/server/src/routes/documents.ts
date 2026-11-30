/**
 * Nhóm điểm cuối "Tài liệu", phần đọc (bảng điểm cuối mục 6 của DDD-00; TSK-022): `listDocuments`,
 * `getDocument`; TSK-036: `listVersions`, `compareVersions`, `listOpenItems`. Mỗi điểm cuối gọi đúng
 * một hàm của lõi.
 */
import type { DocLanguage } from '@sdlc-studio/core/docstore';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import {
  compareDocumentVersions,
  listDocumentVersions,
  listProjectDocuments,
  listProjectOpenItems,
  openDocumentView,
} from '@sdlc-studio/core/project';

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

  listVersions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = await listDocumentVersions(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.params['docId'] ?? '',
    );
    return r.ok ? ok({ body: { versions: r.value } }) : r;
  },

  compareVersions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = await compareDocumentVersions(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.params['docId'] ?? '',
      String(call.query['from'] ?? ''),
      String(call.query['to'] ?? ''),
    );
    return r.ok ? ok({ body: { sections: r.value } }) : r;
  },

  listOpenItems: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const status = call.query['status'];
    return body200(
      await listProjectOpenItems(
        p.value.opened,
        p.value.actor,
        typeof status === 'string' ? status : undefined,
      ),
    );
  },
};
