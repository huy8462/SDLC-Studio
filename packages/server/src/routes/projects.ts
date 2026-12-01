/**
 * Nhóm điểm cuối "Dự án" của Pha 0 (bảng điểm cuối mục 6 của DDD-00; TSK-018): `listProjects`,
 * `createProject`, `getProject`, `updateProject`, `getProjectOverview`, `saveGateConfig`,
 * `listUsers`, `addUser`, `assignRoles`, `listAudit`. Mỗi điểm cuối gọi đúng một hàm của lõi.
 */
import { listAudit, type AuditQuery } from '@sdlc-studio/core/audit';
import { loadCrCodes } from '@sdlc-studio/core/change';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import {
  addUser,
  assignRoles,
  authorize,
  createProject,
  getProject,
  listProjects,
  listUsers,
  projectCache,
  saveGateConfig,
  updateProject,
  type CreateProjectInput,
  type GateConfig,
  type ProjectPatch,
} from '@sdlc-studio/core/project';
import { getProjectOverview } from '@sdlc-studio/core/report';
import { loadTaskCodes } from '@sdlc-studio/stage-s5';

import { localUser, projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';

/** Bộ nạp mã của gói giai đoạn, như của `sdlc check`, để web và dòng lệnh cho cùng tỷ lệ phủ. */
export const CODE_LOADERS = [loadTaskCodes, loadCrCodes];

const body200 = <T>(r: Result<T>): Result<Outcome> => (r.ok ? ok({ body: r.value }) : r);
const body201 = <T>(r: Result<T>): Result<Outcome> =>
  r.ok ? ok({ status: 201, body: r.value }) : r;

function str(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined;
}

export const projectRoutes: RouteTable = {
  listProjects: async (call) => {
    const user = call.config.localUser;
    if (user === undefined) return ok({ body: [] });
    return body200(await listProjects(call.ctx, user.id));
  },

  createProject: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    const b = call.body;
    const description = str(b['description']);
    const input: CreateProjectInput = {
      code: String(b['code']),
      name: String(b['name']),
      ...(description === undefined ? {} : { description }),
      repoPath: String(b['repoPath']),
      riskLevel: b['riskLevel'] as CreateProjectInput['riskLevel'],
      domainPack: String(b['domainPack']),
      sourceLanguage: b['sourceLanguage'] as CreateProjectInput['sourceLanguage'],
    };
    return body201(await createProject(call.ctx, user.value, input));
  },

  getProject: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(getProject(p.value.opened, p.value.actor));
  },

  updateProject: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const patch = call.body as ProjectPatch;
    return body200(await updateProject(call.ctx, p.value.opened, p.value.actor, patch));
  },

  getProjectOverview: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return allowed;
    return body200(
      // Dùng chung bộ đệm phân tích tệp nguồn với SCR-07: lần mở sau chỉ đọc lại tệp đã đổi (NFR-09).
      await getProjectOverview(p.value.opened.repo, p.value.opened.project.value, {
        loaders: CODE_LOADERS,
        ...projectCache(call.ctx, p.value.opened),
      }),
    );
  },

  saveGateConfig: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const gates = call.body['gates'] as GateConfig[];
    return body200(await saveGateConfig(call.ctx, p.value.opened, p.value.actor, gates));
  },

  listUsers: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(listUsers(p.value.opened, p.value.actor));
  },

  addUser: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const email = str(call.body['email']);
    return body201(
      await addUser(call.ctx, p.value.opened, p.value.actor, {
        displayName: String(call.body['displayName']),
        ...(email ? { email } : {}),
      }),
    );
  },

  assignRoles: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return body200(
      await assignRoles(call.ctx, p.value.opened, p.value.actor, call.params['userId'] ?? '', {
        roles: call.body['roles'] as string[],
        signRoles: call.body['signRoles'] as string[],
      }),
    );
  },

  listAudit: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return allowed;
    const from = str(call.query['from']);
    const to = str(call.query['to']);
    const action = str(call.query['action']);
    const query: AuditQuery = {
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(action ? { action } : {}),
    };
    return body200(await listAudit(p.value.opened.repo, query));
  },
};
