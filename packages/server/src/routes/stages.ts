/**
 * Điểm cuối của gói giai đoạn (tiền tố `/projects/{projectId}/s<n>/`; TSK-079). Gói giai đoạn cung
 * cấp hàm nghiệp vụ (kiểm quyền, đọc, ghi một commit); tệp này chỉ đọc tham số và trả mã HTTP.
 */
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  answer,
  checkLinks,
  completeReview,
  decide,
  getIdea,
  listQuestions,
  listSourceSet,
  saveIdea,
  setSourceStatus,
  split,
  uploadAttachment,
  type IdeaBrief,
  type SourceStatus,
  type SplitPart,
} from '@sdlc-studio/stage-s1';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { uploadedFile } from '../multipart.js';

const reply = <T>(r: Result<T>, status = 200): Result<Outcome> =>
  r.ok ? ok({ status, body: r.value }) : r;

/** Số nguyên dương của tham số đường dẫn; sai dạng thì SYS-02. */
function idOf(value: string | undefined, field: string): Result<number> {
  return /^[1-9][0-9]*$/.test(value ?? '') ? ok(Number(value)) : err('SYS-02', { field });
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

export const s1Routes: RouteTable = {
  getIdeaBrief: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getIdea(p.value.opened, p.value.actor));
  },

  saveIdeaBrief: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const b = call.body;
    const idea: IdeaBrief = {
      problem: text(b['problem']),
      users: text(b['users']),
      outcome: text(b['outcome']),
      constraints: text(b['constraints']),
      ...(Array.isArray(b['attachments']) ? { attachments: b['attachments'].map(String) } : {}),
    };
    return reply(await saveIdea(call.ctx, p.value.opened, p.value.actor, idea));
  },

  uploadIdeaAttachment: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const file = uploadedFile(call.request);
    if (file === undefined) return err('SYS-02', { fields: 'body.file' });
    return reply(
      await uploadAttachment(call.ctx, p.value.opened, p.value.actor, file.fileName, file.data),
      201,
    );
  },

  listClarifyQuestions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listQuestions(p.value.opened, p.value.actor));
  },

  answerClarifyQuestion: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const id = idOf(call.params['questionId'], 'questionId');
    if (!id.ok) return id;
    const status = call.body['status'] === 'undecided' ? 'undecided' : 'answered';
    const a = call.body['answer'];
    return reply(
      await answer(call.ctx, p.value.opened, p.value.actor, id.value, {
        status,
        ...(typeof a === 'string' ? { answer: a } : {}),
      }),
    );
  },

  listSources: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listSourceSet(call.ctx, p.value.opened, p.value.actor));
  },

  markSource: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const id = idOf(call.params['sourceId'], 'sourceId');
    if (!id.ok) return id;
    return reply(
      await setSourceStatus(
        call.ctx,
        p.value.opened,
        p.value.actor,
        id.value,
        call.body['status'] as SourceStatus,
      ),
    );
  },

  checkSourceLinks: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await checkLinks(call.ctx, p.value.opened, p.value.actor));
  },

  completeMarketReview: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = await completeReview(call.ctx, p.value.opened, p.value.actor);
    return r.ok ? ok({ status: 204 }) : r;
  },

  decideOpenItem: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const id = idOf(call.params['itemId'], 'itemId');
    if (!id.ok) return id;
    return reply(
      await decide(call.ctx, p.value.opened, p.value.actor, id.value, text(call.body['decision'])),
    );
  },

  splitBrd: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const raw = Array.isArray(call.body['parts']) ? (call.body['parts'] as unknown[]) : [];
    const parts: SplitPart[] = raw.map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      return {
        id: text(o['id']),
        fileName: text(o['fileName']),
        title: text(o['title']),
        sectionIds: Array.isArray(o['sectionIds']) ? o['sectionIds'].map(String) : [],
      };
    });
    return reply(await split(call.ctx, p.value.opened, p.value.actor, parts), 201);
  },
};
