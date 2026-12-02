/**
 * Nhóm điểm cuối "Tác tử" (bảng điểm cuối mục 6 của DDD-00; TSK-055): `startRun`, `listRuns`,
 * `getRun`, `streamRunEvents` (SSE, phát lại từ `Last-Event-ID`), `stopRun`, và `saveAgentModels`
 * (chọn mô hình theo loại tác tử). Quyền do lõi kiểm.
 */
import type { ServerResponse } from 'node:http';

import {
  isRunId,
  listRuns,
  readRun,
  RUN_OUTCOMES,
  startRun,
  stopRun,
  type AgentDeps,
  type RunEvent,
} from '@sdlc-studio/core/agent';
import { getConnection } from '@sdlc-studio/core/claude';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { authorize, saveAgentModels, type AgentModelConfig } from '@sdlc-studio/core/project';

import { projectAndActor } from '../actor.js';
import type { Call, RouteTable } from '../app.js';

/** Khoảng gửi dòng giữ kết nối của luồng SSE. */
export const SSE_KEEPALIVE_MS = 15_000;

/** Phụ thuộc của bộ điều phối cho một yêu cầu. */
export async function agentDeps(call: Pick<Call, 'deps' | 'config' | 'ctx'>): Promise<AgentDeps> {
  const { deps } = call;
  const o = deps.claude ?? {};
  const secretStore = o.secretStore ?? (await deps.doctorDeps()).secretStore;
  return {
    paths: deps.paths,
    clock: deps.clock,
    registry: deps.agents.registry,
    manager: deps.agents.manager,
    ...(call.ctx.commitOptions ? { commitOptions: call.ctx.commitOptions } : {}),
    session: {
      secretStore,
      modelCallLog: deps.paths.modelCallLog,
      ...(call.config.claudePath ? { claudePath: call.config.claudePath } : {}),
      ...(o.spawn ? { spawn: o.spawn } : {}),
      ...(o.env ? { env: o.env } : {}),
      ...(o.sleep ? { sleep: o.sleep } : {}),
      ...(o.platform ? { platform: o.platform } : {}),
    },
  };
}

const text = (v: unknown) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);

function runIdOf(call: Call): Result<string> {
  const id = call.params['runId'] ?? '';
  return isRunId(id) ? ok(id) : err('SYS-03', { runId: id });
}

/** Một dòng sự kiện SSE. */
export const sseLine = (e: RunEvent): string =>
  `id: ${e.seq}\nevent: ${e.kind}\ndata: ${JSON.stringify(e)}\n\n`;

export const runRoutes: RouteTable = {
  startRun: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const target = text(call.body['target']);
    const instruction = text(call.body['instruction']);
    const started = await startRun(
      await agentDeps(call),
      {
        code: p.value.opened.project.value.code,
        repo: p.value.opened.repo,
        project: p.value.opened.project.value,
      },
      p.value.actor,
      {
        stage: Number(call.body['stage']),
        agentType: String(call.body['agentType'] ?? ''),
        ...(target !== undefined ? { target } : {}),
        ...(instruction !== undefined ? { instruction } : {}),
      },
    );
    return started.ok ? ok({ status: 201, body: started.value.run }) : started;
  },

  listRuns: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return allowed;
    const stage = call.query['stage'];
    const outcome = call.query['outcome'];
    if (outcome !== undefined && !(RUN_OUTCOMES as readonly unknown[]).includes(outcome)) {
      return err('SYS-02', { field: 'outcome' });
    }
    const runs = await listRuns(
      p.value.opened.repo,
      'HEAD',
      stage === undefined ? {} : { stage: Number(stage) },
    );
    if (!runs.ok) return runs;
    // Lần chạy đang chạy kèm đơn vị đã xử lý trong bộ nhớ (DEF-P4-050).
    const manager = call.deps.agents.manager;
    return ok({
      body: runs.value
        .filter((r) => outcome === undefined || r.outcome === outcome)
        .map((r) => manager.withLiveUnits(r)),
    });
  },

  getRun: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return allowed;
    const id = runIdOf(call);
    if (!id.ok) return id;
    const run = await readRun(p.value.opened.repo, id.value);
    if (!run.ok) return run;
    return run.value
      ? ok({ body: call.deps.agents.manager.withLiveUnits(run.value) })
      : err('SYS-03', { runId: id.value });
  },

  streamRunEvents: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const allowed = authorize(p.value.actor, 'project.read');
    if (!allowed.ok) return allowed;
    const id = runIdOf(call);
    if (!id.ok) return id;
    const manager = call.deps.agents.manager;
    const header = call.request.headers['last-event-id'];
    const after = Number(Array.isArray(header) ? header[0] : (header ?? 0)) || 0;
    // Lần chạy không còn trong bộ nhớ (đã kết thúc từ lâu, hoặc máy chủ khởi động lại): chỉ cần
    // bản ghi để biết lần chạy có thật.
    if (!manager.has(id.value)) {
      const run = await readRun(p.value.opened.repo, id.value);
      if (!run.ok) return run;
      if (run.value === undefined) return err('SYS-03', { runId: id.value });
    }
    return ok({
      sse: (raw: ServerResponse) => {
        const write = (e: RunEvent) => raw.write(sseLine(e));
        const sub = manager.subscribe(id.value, after, (e) => {
          write(e);
          if (e.kind === 'ended') close();
        });
        const keepAlive = setInterval(() => raw.write(': keep-alive\n\n'), SSE_KEEPALIVE_MS);
        keepAlive.unref();
        const close = () => {
          clearInterval(keepAlive);
          sub?.unsubscribe();
          raw.end();
        };
        raw.on('close', () => {
          clearInterval(keepAlive);
          sub?.unsubscribe();
        });
        for (const e of sub?.replay ?? []) write(e);
        if (sub === undefined || sub.ended) close();
      },
    });
  },

  stopRun: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const id = runIdOf(call);
    if (!id.ok) return id;
    const manager = call.deps.agents.manager;
    const stopped = stopRun(manager, p.value.actor, id.value);
    if (!stopped.ok) return stopped;
    const final = await manager.done(id.value);
    if (final !== undefined) return ok({ status: 201, body: final });
    const run = await readRun(p.value.opened.repo, id.value);
    if (!run.ok) return run;
    return run.value ? ok({ status: 201, body: run.value }) : err('SYS-03', { runId: id.value });
  },

  saveAgentModels: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const connection = await getConnection(call.deps.paths);
    if (!connection.ok) return connection;
    const list = Array.isArray(call.body['agentModels'])
      ? (call.body['agentModels'] as AgentModelConfig[])
      : [];
    const saved = await saveAgentModels(
      call.ctx,
      p.value.opened,
      p.value.actor,
      list,
      connection.value?.models ?? [],
    );
    return saved.ok ? ok({ body: saved.value }) : saved;
  },
};
