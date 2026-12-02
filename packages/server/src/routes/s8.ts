/**
 * Điểm cuối của giai đoạn 8 (mục 6 của DDD-08; TSK-169..174): tài liệu vận hành, cảnh báo, chạy thử
 * runbook, hướng dẫn sử dụng, chụp ảnh, release notes và mục cần cập nhật theo REL.
 */
import { startRun } from '@sdlc-studio/core/agent';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  addAlert,
  addTrialRun,
  captureGuideScreens,
  checkOpsDocs,
  getReleaseNotes,
  getUgCoverage,
  listAlerts,
  downloadGuideScreenshot,
  listGuideScreenshots,
  listOpsItems,
  listTrialRuns,
  listUgItems,
  listUpdateItems,
  releaseNotesPrecondition,
  resolveUpdateItem,
  saveAlert,
  secretAccounts,
} from '@sdlc-studio/stage-s8';
import { headCommit } from '@sdlc-studio/core/git';

import { projectAndActor } from '../actor.js';
import type { Outcome, RouteTable } from '../app.js';
import { maybeJob } from '../jobs.js';
import { agentDeps } from './runs.js';

const reply = <T>(r: Result<T>, status = 200): Result<Outcome> =>
  r.ok ? ok({ status, body: r.value }) : r;

/** Tham số truy vấn dạng chuỗi; vắng hoặc rỗng thì `undefined`. */
const queryText = (v: unknown): string | undefined =>
  typeof v === 'string' && v !== '' ? v : undefined;

export const s8Routes: RouteTable = {
  // Tài liệu vận hành, cảnh báo (TSK-170; mục 5.1, 5.2 của DDD-08).
  listOpsItems: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listOpsItems(p.value.opened, p.value.actor));
  },

  checkOpsDocs: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await checkOpsDocs(p.value.opened, p.value.actor));
  },

  listAlerts: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listAlerts(p.value.opened, p.value.actor));
  },

  addAlert: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await addAlert(call.ctx, p.value.opened, p.value.actor, call.body), 201);
  },

  saveAlert: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveAlert(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['alertId'] ?? '',
        call.body,
      ),
    );
  },

  // Chạy thử runbook (mục 5.3 của DDD-08).
  listTrialRuns: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await listTrialRuns(p.value.opened, p.value.actor, queryText(call.query['opsCode'])),
    );
  },

  addTrialRun: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await addTrialRun(call.ctx, p.value.opened, p.value.actor, call.body), 201);
  },

  // Hướng dẫn sử dụng (TSK-171; mục 5.4 của DDD-08).
  listUgItems: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listUgItems(p.value.opened, p.value.actor));
  },

  getUgCoverage: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getUgCoverage(p.value.opened, p.value.actor));
  },

  // Chụp ảnh từ bản build (TSK-172): chạy nền có mã lần chạy khi trình duyệt yêu cầu.
  captureGuideScreens: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const secrets = call.deps.claude?.secretStore ?? (await call.deps.doctorDeps()).secretStore;
    const deps = { account: secretAccounts(secrets), ...call.deps.s8 };
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 8, type: 's8.capture' },
      async (progress, signal) =>
        reply(
          await captureGuideScreens(call.ctx, opened, actor, call.body, deps, progress, signal),
          201,
        ),
    );
  },

  listGuideScreenshots: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await listGuideScreenshots(p.value.opened, p.value.actor, queryText(call.query['rel'])),
    );
  },

  downloadGuideScreenshot: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = await downloadGuideScreenshot(
      p.value.opened,
      p.value.actor,
      queryText(call.query['path']) ?? '',
    );
    return r.ok
      ? ok({
          file: {
            data: r.value.data,
            contentType: 'image/png',
            fileName: r.value.path.split('/').pop() ?? 'screenshot.png',
          },
        })
      : r;
  },

  // Release notes (TSK-173; mục 5.5 của DDD-08).
  composeReleaseNotes: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const rel = call.params['rel'] ?? '';
    const head = await headCommit(opened.repo);
    if (!head.ok) return head;
    const pre = await releaseNotesPrecondition(opened.repo, head.value, rel);
    if (!pre.ok) return pre;
    const started = await startRun(
      await agentDeps(call),
      { code: opened.project.value.code, repo: opened.repo, project: opened.project.value },
      actor,
      { stage: 8, agentType: 'release-notes', target: rel },
    );
    return started.ok ? ok({ status: 201, body: started.value.run }) : started;
  },

  getReleaseNotes: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await getReleaseNotes(
        p.value.opened,
        p.value.actor,
        call.params['rel'] ?? '',
        queryText(call.query['language']),
      ),
    );
  },

  // Mục cần cập nhật theo REL (mục 5.6 của DDD-08).
  listUpdateItems: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listUpdateItems(p.value.opened, p.value.actor, call.params['rel'] ?? ''));
  },

  resolveUpdateItem: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const itemId = call.params['itemId'] ?? '';
    if (itemId === '') return err('SYS-02', { field: 'itemId' });
    return reply(
      await resolveUpdateItem(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['rel'] ?? '',
        itemId,
        call.body,
      ),
    );
  },
};
