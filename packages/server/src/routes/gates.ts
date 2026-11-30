/**
 * Nhóm điểm cuối "Cổng" (bảng điểm cuối mục 6 của DDD-00; TSK-048): `getStageWorkspace`,
 * `listGates`, `submitToGate`, `listSubmissions`, `getSubmission`, `getReview`, `resolveFlag`,
 * `approveSubmission`, `returnSubmission`, `listSignoffs`, `getGateReport`. Mỗi điểm cuối gọi đúng
 * một hàm của lõi; quyền và vai trò ký do lõi kiểm.
 */
import type { FlagResolution, GatePart } from '@sdlc-studio/core/gate';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  approveProjectSubmission,
  getProjectGateReport,
  getProjectReview,
  getProjectStageWorkspace,
  getProjectSubmission,
  listProjectGates,
  listProjectSignoffs,
  listProjectSubmissions,
  parseGate,
  resolveProjectFlag,
  returnProjectSubmission,
  submitProjectGate,
} from '@sdlc-studio/core/project';

import { projectAndActor } from '../actor.js';
import type { Call, Outcome, RouteTable } from '../app.js';
import { gateEngine } from '../gate-engine.js';

const body200 = <T>(r: Result<T>): Result<Outcome> => (r.ok ? ok({ body: r.value }) : r);
const body201 = <T>(r: Result<T>): Result<Outcome> =>
  r.ok ? ok({ status: 201, body: r.value }) : r;

function positive(value: unknown, name: string): Result<number> {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? ok(n) : err('SYS-02', { [name]: String(value) });
}

/** Dự án, người thực hiện, số cổng và (khi có) số lần nộp của yêu cầu. */
async function gateCall(call: Call, withSeq = false) {
  const p = await projectAndActor(call);
  if (!p.ok) return p;
  const gate = parseGate(call.params['gate']);
  if (!gate.ok) return gate;
  const seq = withSeq ? positive(call.params['seq'], 'seq') : ok(0);
  if (!seq.ok) return seq;
  return ok({ ...p.value, gate: gate.value, seq: seq.value });
}

const text = (v: unknown) => (typeof v === 'string' ? v : '');

export const gateRoutes: RouteTable = {
  getStageWorkspace: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const stage = parseGate(call.params['stage'], 'stage');
    if (!stage.ok) return stage;
    return body200(
      await getProjectStageWorkspace(call.ctx, p.value.opened, p.value.actor, stage.value),
    );
  },

  listGates: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(await listProjectGates(p.value.opened, p.value.actor));
  },

  submitToGate: async (call) => {
    const g = await gateCall(call);
    if (!g.ok) return g;
    const engine = await gateEngine(g.value.opened.project.value.domainPack);
    if (!engine.ok) return engine;
    const docs = call.body['documents'];
    const part = call.body['part'];
    return body201(
      await submitProjectGate(
        call.ctx,
        g.value.opened,
        g.value.actor,
        {
          gate: g.value.gate,
          docIds: Array.isArray(docs) ? docs.map(String) : [],
          ...(typeof part === 'string' ? { part: part as GatePart } : {}),
        },
        engine.value,
      ),
    );
  },

  listSubmissions: async (call) => {
    const g = await gateCall(call);
    if (!g.ok) return g;
    return body200(await listProjectSubmissions(g.value.opened, g.value.actor, g.value.gate));
  },

  getSubmission: async (call) => {
    const g = await gateCall(call, true);
    if (!g.ok) return g;
    return body200(
      await getProjectSubmission(g.value.opened, g.value.actor, g.value.gate, g.value.seq),
    );
  },

  getReview: async (call) => {
    const g = await gateCall(call, true);
    if (!g.ok) return g;
    return body200(
      await getProjectReview(g.value.opened, g.value.actor, g.value.gate, g.value.seq),
    );
  },

  resolveFlag: async (call) => {
    const g = await gateCall(call, true);
    if (!g.ok) return g;
    const flagId = positive(call.params['flagId'], 'flagId');
    if (!flagId.ok) return flagId;
    return body200(
      await resolveProjectFlag(call.ctx, g.value.opened, g.value.actor, {
        gate: g.value.gate,
        seq: g.value.seq,
        flagId: flagId.value,
        resolution: call.body['resolution'] as FlagResolution,
      }),
    );
  },

  approveSubmission: async (call) => {
    const g = await gateCall(call, true);
    if (!g.ok) return g;
    const note = call.body['note'];
    const r = await approveProjectSubmission(call.ctx, g.value.opened, g.value.actor, {
      gate: g.value.gate,
      seq: g.value.seq,
      signRole: text(call.body['signRole']),
      ...(typeof note === 'string' ? { note } : {}),
    });
    if (!r.ok) return r;
    return ok({ status: r.value.created ? 201 : 200, body: r.value.signoff });
  },

  returnSubmission: async (call) => {
    const g = await gateCall(call, true);
    if (!g.ok) return g;
    const r = await returnProjectSubmission(call.ctx, g.value.opened, g.value.actor, {
      gate: g.value.gate,
      seq: g.value.seq,
      signRole: text(call.body['signRole']),
      reason: text(call.body['reason']),
    });
    return body201(r.ok ? ok(r.value.record) : r);
  },

  listSignoffs: async (call) => {
    const g = await gateCall(call);
    if (!g.ok) return g;
    return body200(await listProjectSignoffs(g.value.opened, g.value.actor, g.value.gate));
  },

  getGateReport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(await getProjectGateReport(p.value.opened, p.value.actor));
  },
};
