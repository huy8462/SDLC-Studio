/**
 * Điểm cuối của gói giai đoạn (tiền tố `/projects/{projectId}/s<n>/`; TSK-079, TSK-085, TSK-094). Gói giai đoạn cung
 * cấp hàm nghiệp vụ (kiểm quyền, đọc, ghi một commit); tệp này chỉ đọc tham số và trả mã HTTP.
 */
import { startRun } from '@sdlc-studio/core/agent';
import { renderDiagrams } from '@sdlc-studio/core/browser';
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
import {
  answerReview,
  approveFunctionList,
  crPrefill,
  drawDiagram,
  listFunctionList,
  recompute,
  rewriteTarget,
  saveFunctionList,
  getReview,
  vagueWordHits,
  type RenderSvg,
  type ReviewAnswer,
} from '@sdlc-studio/stage-s2';
import {
  chooseOption,
  diffApiSpec,
  getArchOptions,
  getAssignmentTable,
  getConstraints,
  getDataModelView,
  getThreats,
  putConstraints,
  putOptionRatings,
  replaceAdr,
} from '@sdlc-studio/stage-s3';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { gateEngine } from '../gate-engine.js';
import { uploadedFile } from '../multipart.js';
import { agentDeps } from './runs.js';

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

const REVIEW_STATUSES = ['answered', 'open_item', 'cr'] as const;

/** Độ dài chỉ dẫn viết lại một mục (như yêu cầu tìm thêm của SCR-27). */
export const REWRITE_INSTRUCTION = { min: 10, max: 2000 } as const;

export const s2Routes: RouteTable = {
  getBrdReview: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getReview(p.value.opened, p.value.actor));
  },

  answerBrdReviewLine: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const id = idOf(call.params['lineId'], 'lineId');
    if (!id.ok) return id;
    const b = call.body;
    const status = b['status'];
    if (status !== undefined && !(REVIEW_STATUSES as readonly unknown[]).includes(status))
      return err('SYS-02', { field: 'status' });
    const input: ReviewAnswer = {
      ...(status === undefined ? {} : { status: status as NonNullable<ReviewAnswer['status']> }),
      ...(typeof b['answer'] === 'string' ? { answer: b['answer'] } : {}),
      ...(typeof b['crCode'] === 'string' ? { crCode: b['crCode'] } : {}),
      ...(typeof b['recommendation'] === 'string' ? { recommendation: b['recommendation'] } : {}),
    };
    return reply(await answerReview(call.ctx, p.value.opened, p.value.actor, id.value, input));
  },

  createCrFromReviewLine: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const id = idOf(call.params['lineId'], 'lineId');
    if (!id.ok) return id;
    return reply(await crPrefill(p.value.opened, p.value.actor, id.value), 201);
  },

  listFunctions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listFunctionList(call.ctx, p.value.opened, p.value.actor));
  },

  saveFunctions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveFunctionList(call.ctx, p.value.opened, p.value.actor, call.body['functions']),
    );
  },

  approveFunctions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await approveFunctionList(call.ctx, p.value.opened, p.value.actor), 201);
  },

  rewriteSection: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const sectionId = call.params['sectionId'] ?? '';
    const docId = text(call.body['docId']).trim();
    const instruction = text(call.body['instruction']).trim();
    if (sectionId === '') return err('SYS-02', { field: 'sectionId' });
    if (docId === '') return err('SYS-02', { field: 'docId' });
    const n = [...instruction].length;
    if (n < REWRITE_INSTRUCTION.min || n > REWRITE_INSTRUCTION.max)
      return err('SYS-02', { field: 'instruction' });
    const started = await startRun(
      await agentDeps(call),
      {
        code: p.value.opened.project.value.code,
        repo: p.value.opened.repo,
        project: p.value.opened.project.value,
      },
      p.value.actor,
      { stage: 2, agentType: 'rewrite', target: rewriteTarget(docId, sectionId), instruction },
    );
    return started.ok ? ok({ status: 201, body: started.value.run }) : started;
  },

  scanVagueWords: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const engine = await gateEngine(p.value.opened.project.value.domainPack);
    if (!engine.ok) return engine;
    return reply(
      await vagueWordHits(
        call.ctx,
        p.value.opened,
        p.value.actor,
        engine.value.domain.vagueWords ?? {},
      ),
    );
  },

  recomputeExamples: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await recompute(call.ctx, p.value.opened, p.value.actor), 201);
  },

  renderDiagram: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const injected = call.deps.renderDiagrams;
    const render: RenderSvg = injected ? (d) => injected(d, false) : (d) => renderDiagrams(d);
    return reply(
      await drawDiagram(p.value.actor, text(call.body['source']), text(call.body['type']), render),
      201,
    );
  },
};

/** Tham số truy vấn `phase` (số nguyên không âm); vắng mặt thì `undefined`, sai dạng thì SYS-02. */
function phaseOf(value: unknown): Result<number | undefined> {
  if (value === undefined || value === '') return ok(undefined);
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(n) && n >= 0 ? ok(n) : err('SYS-02', { field: 'phase' });
}

/** Điểm cuối giai đoạn 3 (TSK-094; mục 6 của DDD-03). */
export const s3Routes: RouteTable = {
  listConstraints: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getConstraints(p.value.opened, p.value.actor));
  },

  saveConstraints: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await putConstraints(call.ctx, p.value.opened, p.value.actor, call.body['constraints']),
    );
  },

  listArchOptions: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getArchOptions(p.value.opened, p.value.actor));
  },

  saveOptionRatings: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await putOptionRatings(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['optionId'] ?? '',
        call.body['ratings'],
      ),
    );
  },

  chooseArchOption: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await chooseOption(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['optionId'] ?? '',
        text(call.body['reason']),
      ),
      201,
    );
  },

  supersedeAdr: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await replaceAdr(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['adr'] ?? '',
        text(call.body['reason']),
      ),
      201,
    );
  },

  getAssignment: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const phase = phaseOf(call.query['phase']);
    if (!phase.ok) return phase;
    return reply(await getAssignmentTable(call.ctx, p.value.opened, p.value.actor, phase.value));
  },

  getDataModel: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getDataModelView(call.ctx, p.value.opened, p.value.actor));
  },

  compareApiSpec: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await diffApiSpec(call.ctx, p.value.opened, p.value.actor));
  },

  listThreats: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getThreats(call.ctx, p.value.opened, p.value.actor));
  },
};
