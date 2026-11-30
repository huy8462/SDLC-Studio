/**
 * Nhóm điểm cuối "Thay đổi" (mục 6 của DDD-00; TSK-071): `listCrs`, `previewImpact`, `createCr`,
 * `getCr`, `editImpact`, `approveCr`, `rejectCr`. Lõi kiểm quyền và tính trạng thái CR.
 */
import type { CreateCrInput, ImpactLine } from '@sdlc-studio/core/change';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import {
  approveProjectCr,
  createProjectCr,
  editProjectImpact,
  getProjectCr,
  listProjectCrs,
  previewProjectImpact,
  rejectProjectCr,
} from '@sdlc-studio/core/project';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { CODE_LOADERS } from './projects.js';

const reply = <T>(r: Result<T>, status = 200): Result<Outcome> =>
  r.ok ? ok({ status, body: r.value }) : r;
const codes = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const lines = (v: unknown): ImpactLine[] => (Array.isArray(v) ? (v as ImpactLine[]) : []);

export const crRoutes: RouteTable = {
  listCrs: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const status = call.query['status'];
    return reply(
      await listProjectCrs(
        p.value.opened,
        p.value.actor,
        status === undefined ? undefined : String(status),
      ),
    );
  },

  previewImpact: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await previewProjectImpact(
        call.ctx,
        p.value.opened,
        p.value.actor,
        codes(call.body['changedCodes']),
        { loaders: CODE_LOADERS },
      ),
    );
  },

  createCr: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const input: CreateCrInput = {
      title: String(call.body['title']),
      description: String(call.body['description']),
      changedCodes: codes(call.body['changedCodes']),
      impact: lines(call.body['impact']),
    };
    return reply(
      await createProjectCr(call.ctx, p.value.opened, p.value.actor, input, {
        loaders: CODE_LOADERS,
      }),
      201,
    );
  },

  getCr: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getProjectCr(p.value.opened, p.value.actor, call.params['crCode'] ?? ''));
  },

  editImpact: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await editProjectImpact(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['crCode'] ?? '',
        lines(call.body['impact']),
      ),
    );
  },

  approveCr: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await approveProjectCr(call.ctx, p.value.opened, p.value.actor, call.params['crCode'] ?? ''),
      201,
    );
  },

  rejectCr: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await rejectProjectCr(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['crCode'] ?? '',
        String(call.body['reason']),
      ),
      201,
    );
  },
};
