/**
 * Nhóm điểm cuối "Tài liệu", phần ghi (bảng điểm cuối mục 6 của DDD-00; TSK-022): `saveSection`,
 * `allocateCode`, `retireItem`. Sau `saveSection` lõi chạy lại kiểm tra truy vết trên commit mới và
 * trả vi phạm của tài liệu (FR-TRC-05).
 */
import type { DocLanguage } from '@sdlc-studio/core/docstore';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import {
  allocateDocumentCode,
  retireDocumentItem,
  saveDocumentSection,
} from '@sdlc-studio/core/project';
import { S8_SAVE_GUARDS } from '@sdlc-studio/stage-s8';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { CODE_LOADERS } from './projects.js';

const reply = <T>(r: Result<T>, status = 200): Result<Outcome> =>
  r.ok ? ok({ status, body: r.value }) : r;

export const documentWriteRoutes: RouteTable = {
  saveSection: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveDocumentSection(
        call.ctx,
        p.value.opened,
        p.value.actor,
        {
          docId: call.params['docId'] ?? '',
          sectionId: call.params['sectionId'] ?? '',
          content: String(call.body['content']),
          baseHash: String(call.body['baseHash']),
          language: call.body['language'] as DocLanguage,
          ...(call.body['confirmUnsigned'] === true ? { confirmUnsigned: true } : {}),
        },
        { loaders: CODE_LOADERS },
        S8_SAVE_GUARDS,
      ),
    );
  },

  allocateCode: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const done = await allocateDocumentCode(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.params['docId'] ?? '',
      String(call.body['prefix']),
    );
    return done.ok ? ok({ status: 201, body: { code: done.value.code } }) : done;
  },

  retireItem: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await retireDocumentItem(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['docId'] ?? '',
        call.params['code'] ?? '',
        String(call.body['reason']),
      ),
      201,
    );
  },
};
