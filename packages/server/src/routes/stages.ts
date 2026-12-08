/**
 * Điểm cuối của gói giai đoạn (tiền tố `/projects/{projectId}/s<n>/`; TSK-079, TSK-085, TSK-094). Gói giai đoạn cung
 * cấp hàm nghiệp vụ (kiểm quyền, đọc, ghi một commit); tệp này chỉ đọc tham số và trả mã HTTP.
 */
import { startRun } from '@sdlc-studio/core/agent';
import { renderDiagrams } from '@sdlc-studio/core/browser';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import { createProjectExport, projectCache, readProjectExport } from '@sdlc-studio/core/project';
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
  listIntegrationApis,
  saveFrAssignment,
  putConstraints,
  putOptionRatings,
  replaceAdr,
} from '@sdlc-studio/stage-s3';
import {
  addComment,
  approveTokens,
  capture,
  getA11yViolations,
  getComments,
  getFlows,
  getScreenDesigns,
  getScreenshots,
  getTokens,
  importDesign,
  resolveComment,
  reviseScreen,
} from '@sdlc-studio/stage-s4';
import {
  acceptTask,
  approveWorkPlan,
  assignTask,
  cancelPlanRevision,
  checkDesignDrift,
  CODE_AGENT,
  confirmTaskReview,
  editContextPack,
  getCodeTrace,
  getTask,
  getToolConfig,
  getWorkPlan,
  listTasks,
  listWorkPlans,
  openPlanRevision,
  putToolConfig,
  returnTask,
  runTaskChecks,
  saveTasks,
  saveWorkPlan,
  TASK_REVIEW_AGENT,
  testToolConfig,
} from '@sdlc-studio/stage-s5';
import {
  approveTcSet,
  changeDefectStatus,
  composeAcceptanceReport,
  createDefect,
  downloadEvidence,
  editExpectedValue,
  getCoverageMatrix,
  getTcApproval,
  getTestRun,
  listDefects,
  listTestRuns,
  listUatResults,
  saveManualResult,
  saveUatResult,
  startTestRun,
  startUat,
  uploadEvidence,
  type SitDeps,
} from '@sdlc-studio/stage-s6';
import {
  addPermit,
  addRollbackDrill,
  buildEvidencePack,
  changeFindingStatus,
  createRelease,
  downloadEvidencePack,
  getChecklist,
  getEvidencePack,
  listReleases,
  listRollbackDrills,
  recordDeployment,
  saveChecklistItem,
  checkInfra,
  importPentestReport,
  listEnvironments,
  listFindings,
  listPerfResults,
  listPerfScenarios,
  listPermits,
  listScans,
  requestScan,
  runPerfTest,
  saveEnvironments,
} from '@sdlc-studio/stage-s7';

import { releaseUpdatesHook } from '@sdlc-studio/stage-s8';

import { projectAndActor } from '../actor.js';
import { maybeJob } from '../jobs.js';
import type { Call, Outcome, RouteTable } from '../app.js';
import { domainPackDir, gateEngine } from '../gate-engine.js';
import { uploadedFile } from '../multipart.js';
import { CODE_LOADERS } from './projects.js';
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

  // DEF-P4-043: SCR-43 sửa gán một FR (Người soạn).
  saveFrAssignment: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    // Thân đã được kiểm theo openapi.yaml (`cmps` là mảng chuỗi).
    const cmps = call.body['cmps'] as string[];
    return reply(
      await saveFrAssignment(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['fr'] ?? '',
        cmps,
      ),
    );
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

  // DEF-P4-044: SCR-45 liệt kê thao tác của hợp đồng tích hợp theo mã API của SRS.
  listIntegrationApis: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listIntegrationApis(call.ctx, p.value.opened, p.value.actor));
  },
};

/** Điểm cuối giai đoạn 6, phần thiết kế test (TSK-108; mục 6 của DDD-06). */
export const s6Routes: RouteTable = {
  getTestCaseApproval: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getTcApproval(p.value.opened, p.value.actor));
  },

  approveTestCases: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await approveTcSet(call.ctx, p.value.opened, p.value.actor), 201);
  },

  editExpectedResult: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await editExpectedValue(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['tc'] ?? '',
        text(call.body['expected']),
        text(call.body['reason']),
      ),
      201,
    );
  },

  getTestCoverage: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const phase = phaseOf(call.query['phase']);
    if (!phase.ok) return phase;
    return reply(await getCoverageMatrix(call.ctx, p.value.opened, p.value.actor, phase.value));
  },

  // Phần SIT, UAT (TSK-138; mục 5.3 đến 5.7 của DDD-06).
  listTestRuns: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listTestRuns(p.value.opened, p.value.actor));
  },

  startTestRun: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const deps = await sitDeps(call);
    // Một đợt gọi môi trường SIT cho từng TC: chạy nền khi trình duyệt yêu cầu (mục 5.3).
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 6, type: 's6.sit-run' },
      async (progress, signal) =>
        reply(await startTestRun(call.ctx, opened, actor, call.body, deps, progress, signal), 201),
    );
  },

  getTestRun: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const seq = sitRunOf(call.params['sitRunId']);
    if (!seq.ok) return seq;
    return reply(await getTestRun(p.value.opened, p.value.actor, seq.value));
  },

  saveManualResult: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const seq = sitRunOf(call.params['sitRunId']);
    if (!seq.ok) return seq;
    return reply(
      await saveManualResult(
        call.ctx,
        p.value.opened,
        p.value.actor,
        seq.value,
        call.params['tc'] ?? '',
        call.body['steps'],
        call.body['evidence'],
      ),
    );
  },

  listDefects: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await listDefects(p.value.opened, p.value.actor, {
        status: queryText(call.query['status']),
        severity: queryText(call.query['severity']),
      }),
    );
  },

  createDefect: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await createDefect(call.ctx, p.value.opened, p.value.actor, call.body, {
        loaders: CODE_LOADERS,
      }),
      201,
    );
  },

  changeDefectStatus: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const def = call.params['def'] ?? '';
    const deps = await sitDeps(call);
    // Sang Chờ kiểm thử lại thì chạy một đợt SIT (FR-S6-12): chạy nền khi trình duyệt yêu cầu.
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 6, type: `s6.defect:${def}` },
      async (progress, signal) => {
        const r = await changeDefectStatus(
          call.ctx,
          opened,
          actor,
          def,
          call.body,
          deps,
          progress,
          signal,
        );
        return r.ok ? ok({ status: 201, body: r.value.defect }) : r;
      },
    );
  },

  listUatResults: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await listUatResults(call.ctx, p.value.opened, p.value.actor, queryText(call.query['build'])),
    );
  },

  startUat: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await startUat(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['uc'] ?? '',
        call.body['build'],
      ),
      201,
    );
  },

  saveUatResult: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveUatResult(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['uc'] ?? '',
        call.body['build'],
        call.body['steps'],
        call.body['evidence'],
      ),
    );
  },

  // Tệp bằng chứng (TSK-146).
  uploadEvidence: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const file = uploadedFile(call.request);
    if (file === undefined) return err('SYS-02', { field: 'file' });
    return reply(
      await uploadEvidence(call.ctx, p.value.opened, p.value.actor, file.fileName, file.data),
      201,
    );
  },

  downloadEvidence: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const r = await downloadEvidence(
      p.value.opened,
      p.value.actor,
      call.params['evidenceId'] ?? '',
    );
    return r.ok
      ? ok({
          file: {
            data: r.value.data,
            contentType: r.value.mime,
            fileName: r.value.path.split('/').pop() ?? 'evidence',
          },
        })
      : r;
  },

  composeAcceptanceReport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await composeAcceptanceReport(call.ctx, p.value.opened, p.value.actor, call.body['build']),
      201,
    );
  },
};

/** Số thứ tự đợt SIT từ tham số đường dẫn (`SIT-001` hoặc `1`); sai dạng thì SYS-02. */
function sitRunOf(value: string | undefined): Result<number> {
  const m = /^(?:SIT-)?0*([1-9][0-9]*)$/.exec(value ?? '');
  return m?.[1] ? ok(Number(m[1])) : err('SYS-02', { field: 'sitRunId' });
}

/** Kho bí mật cho thông tin xác thực của môi trường SIT (API-10). */
async function sitDeps(call: Pick<Call, 'deps'>): Promise<SitDeps> {
  const secrets = call.deps.claude?.secretStore ?? (await call.deps.doctorDeps()).secretStore;
  return { secrets };
}

/** Tham số truy vấn dạng chuỗi; vắng hoặc rỗng thì `undefined`. */
const queryText = (v: unknown): string | undefined =>
  typeof v === 'string' && v !== '' ? v : undefined;

/** Loại việc nền chạy kiểm tra của một TSK (mỗi TSK một việc). */
const taskChecksJob = (tsk: string) => `s5.task-checks:${tsk}`;

/**
 * Lần chạy đang làm trên TSK: tác tử `code`, tác tử review của TSK hoặc việc nền chạy kiểm tra
 * (ERR-AIC-06 cho chạy kiểm tra và nhận TSK).
 */
const taskBusy =
  (call: Pick<Call, 'deps'>, projectCode: string, jobs = true) =>
  (tsk: string): string | undefined => {
    const m = call.deps.agents.manager;
    return (
      m.activeTarget(projectCode, CODE_AGENT, tsk) ??
      m.activeTarget(projectCode, TASK_REVIEW_AGENT, tsk) ??
      (jobs ? m.activeJob(projectCode, taskChecksJob(tsk)) : undefined)
    );
  };

/** Thời gian chờ tối đa một lần chạy tác tử kết thúc sau khi bấm dừng (trả lại TSK ở Đang làm). */
const STOP_WAIT_MS = 30_000;

/** Dừng tác tử code và review đang làm trên TSK rồi chờ chúng kết thúc (TSK-150). */
const stopTaskAgents =
  (call: Pick<Call, 'deps'>, projectCode: string) =>
  async (tsk: string): Promise<void> => {
    const m = call.deps.agents.manager;
    const ids = [CODE_AGENT, TASK_REVIEW_AGENT]
      .map((type) => m.activeTarget(projectCode, type, tsk))
      .filter((id): id is string => id !== undefined);
    for (const id of ids) m.stop(id);
    await Promise.all(
      ids.map((id) => {
        const done = m.done(id);
        if (done === undefined) return undefined;
        let timer: NodeJS.Timeout | undefined;
        const late = new Promise<void>((r) => {
          timer = setTimeout(r, STOP_WAIT_MS);
        });
        return Promise.race([
          done.then(
            () => undefined,
            () => undefined,
          ),
          late,
        ]).finally(() => clearTimeout(timer));
      }),
    );
  };

/** Điểm cuối giai đoạn 5 (mục 6 của DDD-05). */
export const s5Routes: RouteTable = {
  getToolConfig: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getToolConfig(p.value.opened, p.value.actor));
  },

  saveToolConfig: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await putToolConfig(call.ctx, p.value.opened, p.value.actor, call.body['tools']));
  },

  testToolConfig: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    // Build, unit test có thể chạy nhiều phút: chạy nền khi trình duyệt yêu cầu (TSK-120).
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 5, type: 's5.tool-try' },
      async (_progress, signal) =>
        reply(await testToolConfig(opened, actor, call.body['tool'], signal ? { signal } : {})),
    );
  },

  // Kế hoạch triển khai (TSK-124; mục 5.1, 5.8 của DDD-05).
  listWorkPlans: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listWorkPlans(p.value.opened, p.value.actor));
  },

  getWorkPlan: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const batch = call.params['planId'] ?? '';
    // Mở SCR-53 thì đối chiếu thiết kế với commit cơ sở trước (mục 5.8 điểm 2).
    const drift = await checkDesignDrift(call.ctx, opened, actor, batch);
    if (!drift.ok) return drift;
    return reply(await getWorkPlan(call.ctx, opened, actor, batch));
  },

  saveWorkPlan: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveWorkPlan(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['planId'] ?? '',
        call.body,
      ),
    );
  },

  approveWorkPlan: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await approveWorkPlan(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['planId'] ?? '',
        call.ctx.clock,
      ),
      201,
    );
  },

  openPlanRevision: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await openPlanRevision(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['planId'] ?? '',
        call.body['reason'],
        call.ctx.clock,
      ),
      201,
    );
  },

  cancelPlanRevision: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await cancelPlanRevision(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['planId'] ?? '',
      ),
    );
  },

  listTasks: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const batch = queryText(call.query['planId']);
    const status = queryText(call.query['status']);
    return reply(
      await listTasks(p.value.opened, p.value.actor, {
        ...(batch ? { batch } : {}),
        ...(status ? { status } : {}),
      }),
    );
  },

  // TSK: giao, kiểm tra, nhận, trả lại, truy vết (TSK-131; mục 5.3 đến 5.6 của DDD-05).
  getTask: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await getTask(
        p.value.opened,
        p.value.actor,
        call.params['tsk'] ?? '',
        projectCache(call.ctx, p.value.opened),
      ),
    );
  },

  editContextPack: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await editContextPack(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['tsk'] ?? '',
        call.body,
      ),
    );
  },

  assignTask: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const started = await assignTask(
      call.ctx,
      opened,
      await agentDeps(call),
      actor,
      call.params['tsk'] ?? '',
    );
    return started.ok ? ok({ status: 201, body: started.value.run }) : started;
  },

  runTaskChecks: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const tsk = call.params['tsk'] ?? '';
    // Việc nền của chính lần gọi này không tính là bận; hai lần chạy cùng TSK do `maybeJob` chặn.
    const busy = taskBusy(call, opened.project.value.code, false);
    // Tám loại kiểm tra (kể cả `npm ci` lần đầu) mất nhiều phút: chạy nền khi trình duyệt yêu cầu.
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 5, type: taskChecksJob(tsk) },
      async (_progress, signal) => {
        const results = await runTaskChecks(call.ctx, opened, actor, tsk, {
          busy,
          ...(signal ? { signal } : {}),
        });
        return results.ok ? ok({ body: { results: results.value } }) : results;
      },
    );
  },

  acceptTask: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    return reply(
      await acceptTask(call.ctx, opened, actor, call.params['tsk'] ?? '', {
        busy: taskBusy(call, opened.project.value.code),
      }),
      201,
    );
  },

  returnTask: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await returnTask(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['tsk'] ?? '',
        call.body['reason'],
        { stopAgents: stopTaskAgents(call, p.value.opened.project.value.code) },
      ),
      201,
    );
  },

  confirmTaskReview: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await confirmTaskReview(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['tsk'] ?? '',
        call.ctx.clock,
      ),
      201,
    );
  },

  getCodeTrace: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const raw: unknown = call.query['phase'];
    const phase =
      raw === undefined || raw === '' ? p.value.opened.project.value.currentPhase : Number(raw);
    if (!Number.isInteger(phase) || phase < 0) return err('SYS-02', { phase: String(raw) });
    return reply(await getCodeTrace(call.ctx, p.value.opened, p.value.actor, phase));
  },

  saveTasks: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveTasks(
        call.ctx,
        p.value.opened,
        p.value.actor,
        typeof call.body['planId'] === 'string' ? call.body['planId'] : '',
        call.body['tasks'],
      ),
    );
  },
};

/** Điểm cuối giai đoạn 4 (TSK-102; mục 6 của DDD-04). */
export const s4Routes: RouteTable = {
  getDesignTokens: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getTokens(p.value.opened, p.value.actor));
  },

  approveDesignTokens: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await approveTokens(call.ctx, p.value.opened, p.value.actor), 201);
  },

  listScreenFlows: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getFlows(p.value.opened, p.value.actor));
  },

  listScreenDesigns: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getScreenDesigns(call.ctx, p.value.opened, p.value.actor));
  },

  reviseScreen: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const started = await reviseScreen(
      await agentDeps(call),
      { code: opened.project.value.code, repo: opened.repo, project: opened.project.value },
      actor,
      { scr: call.params['scr'] ?? '', instruction: text(call.body['instruction']) },
    );
    return started.ok ? ok({ status: 201, body: started.value.run }) : started;
  },

  captureScreens: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    // Chụp mọi SCR mất vài phút: chạy nền khi trình duyệt yêu cầu (TSK-114).
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 4, type: 's4.capture' },
      async (progress) => {
        let last = 0;
        const onProgress = (done: number, total: number): void => {
          // Báo khoảng mỗi 5% để luồng sự kiện không quá dày.
          if (done === total || done - last >= Math.max(1, Math.floor(total / 20))) {
            last = done;
            progress(`${done}/${total}`);
          }
        };
        return reply(
          await capture(call.ctx, opened, actor, call.body['screens'], { capture: { onProgress } }),
          201,
        );
      },
    );
  },

  listScreenshots: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    // `capture=false` (SCR-49): không chụp lại, chỉ ảnh đã có (BR-S4-22).
    const flag = call.query['capture'];
    const capture = flag !== false && queryText(flag) !== 'false';
    return reply(
      await getScreenshots(
        call.ctx,
        p.value.opened,
        p.value.actor,
        queryText(call.query['scr']),
        {},
        { capture },
      ),
    );
  },

  listA11yViolations: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getA11yViolations(p.value.opened, p.value.actor));
  },

  listDesignComments: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const scr = queryText(call.query['scr']);
    const status = queryText(call.query['status']);
    return reply(
      await getComments(p.value.opened, p.value.actor, {
        ...(scr === undefined ? {} : { scr }),
        ...(status === undefined ? {} : { status }),
      }),
    );
  },

  addDesignComment: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await addComment(call.ctx, p.value.opened, p.value.actor, {
        scr: text(call.body['scr']),
        content: text(call.body['content']),
      }),
      201,
    );
  },

  resolveDesignComment: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const b = call.body;
    return reply(
      await resolveComment(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['commentId'] ?? '',
        {
          status: b['status'],
          ...(b['crCode'] === undefined ? {} : { crCode: b['crCode'] }),
          ...(b['wontFixReason'] === undefined ? {} : { wontFixReason: b['wontFixReason'] }),
        },
      ),
    );
  },

  importDesign: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const file = uploadedFile(call.request);
    if (file === undefined) return err('SYS-02', { fields: 'body.file' });
    const done = await importDesign(call.ctx, p.value.opened, p.value.actor, file.data);
    return done.ok ? ok({ status: 201, body: done.value.screens }) : done;
  },
};

/** Điểm cuối giai đoạn 7, phần môi trường (TSK-144; mục 5.1 của DDD-07). */
export const s7Routes: RouteTable = {
  listEnvironments: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listEnvironments(p.value.opened, p.value.actor));
  },

  saveEnvironments: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await saveEnvironments(call.ctx, p.value.opened, p.value.actor, call.body));
  },

  // Mô tả hạ tầng (TSK-160; mục 5.1 của DDD-07): quét bí mật rồi đối chiếu với TSD.
  checkInfra: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await checkInfra(p.value.opened, p.value.actor, call.deps.s7 ?? {}));
  },

  // Hiệu năng (TSK-161; mục 5.2 của DDD-07).
  listPerfResults: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await listPerfResults(p.value.opened, p.value.actor, queryText(call.query['build'])),
    );
  },

  listPerfScenarios: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listPerfScenarios(p.value.opened, p.value.actor));
  },

  runPerfTest: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    // Mỗi kịch bản chạy hết thời gian của nó: chạy nền có mã lần chạy khi trình duyệt yêu cầu.
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 7, type: 's7.perf-run' },
      async (progress, signal) =>
        reply(
          await runPerfTest(
            call.ctx,
            opened,
            actor,
            call.body,
            { ...(await sitDeps(call)), ...call.deps.s7 },
            progress,
            signal,
          ),
        ),
    );
  },

  // Văn bản cho phép và lần quét (TSK-163; mục 5.3 của DDD-07; API-12).
  listPermits: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listPermits(p.value.opened, p.value.actor));
  },

  addPermit: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const file = uploadedFile(call.request);
    return reply(
      await addPermit(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.body['meta'],
        file === undefined ? undefined : { fileName: file.fileName, data: file.data },
      ),
      201,
    );
  },

  listScans: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listScans(p.value.opened, p.value.actor));
  },

  requestScan: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    // Lần quét chạy tới khi xong hoặc tới hạn của văn bản: chạy nền khi trình duyệt yêu cầu.
    return maybeJob(
      call,
      { projectCode: opened.project.value.code, stage: 7, type: 's7.scan' },
      async (_progress, signal) =>
        reply(
          await requestScan(call.ctx, opened, actor, call.body, call.deps.s7 ?? {}, signal),
          201,
        ),
    );
  },

  // Phát hiện bảo mật (TSK-164; mục 5.4 của DDD-07; API-13).
  importPentestReport: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const file = uploadedFile(call.request);
    return reply(
      await importPentestReport(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.body['meta'],
        file === undefined ? undefined : { fileName: file.fileName, data: file.data },
      ),
      201,
    );
  },

  listFindings: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const status = queryText(call.query['status']);
    const severity = queryText(call.query['severity']);
    return reply(
      await listFindings(p.value.opened, p.value.actor, {
        ...(status === undefined ? {} : { status }),
        ...(severity === undefined ? {} : { severity }),
      }),
    );
  },

  changeFindingStatus: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await changeFindingStatus(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['findingId'] ?? '',
        call.body,
      ),
      201,
    );
  },

  // Checklist, diễn tập rollback, gói bằng chứng (TSK-165; mục 5.5 của DDD-07).
  getChecklist: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getChecklist(p.value.opened, p.value.actor, call.params['rel'] ?? ''));
  },

  saveChecklistItem: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await saveChecklistItem(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['rel'] ?? '',
        call.params['item'] ?? '',
        call.body,
      ),
    );
  },

  listRollbackDrills: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listRollbackDrills(p.value.opened, p.value.actor));
  },

  addRollbackDrill: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await addRollbackDrill(call.ctx, p.value.opened, p.value.actor, call.body), 201);
  },

  getEvidencePack: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await getEvidencePack(p.value.opened, p.value.actor, call.params['rel'] ?? ''));
  },

  buildEvidencePack: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const { opened, actor } = p.value;
    const packDir = domainPackDir(opened.project.value.domainPack);
    const render = call.deps.renderDiagrams;
    // Biên bản nghiệm thu xuất DOCX như `createExport` (CMP-08); không xuất được thì gói lấy bản Markdown.
    const acceptanceDocx = async (docId: string): Promise<Result<Uint8Array>> => {
      if (packDir === undefined)
        return err('SYS-03', { domainPack: opened.project.value.domainPack });
      const made = await createProjectExport(
        call.ctx,
        opened,
        actor,
        { kind: 'document', docId, format: 'docx', language: opened.project.value.sourceLanguage },
        { loaders: CODE_LOADERS },
        { packDir, ...(render ? { render } : {}) },
      );
      if (!made.ok) return made;
      const file = readProjectExport(call.ctx, opened, actor, made.value.id);
      return file.ok ? ok(file.value.data) : file;
    };
    return reply(
      await buildEvidencePack(call.ctx, opened, actor, call.params['rel'] ?? '', {
        acceptanceDocx,
      }),
      201,
    );
  },

  downloadEvidencePack: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const file = await downloadEvidencePack(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.params['rel'] ?? '',
    );
    return file.ok ? ok({ file: file.value }) : file;
  },

  // Bản phát hành (TSK-166; mục 5.6 của DDD-07).
  listReleases: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(await listReleases(p.value.opened, p.value.actor));
  },

  createRelease: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    // Tạo REL cũng lập danh sách mục OPS, UG phải cập nhật trong cùng commit (FR-S8-11).
    return reply(
      await createRelease(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.body,
        releaseUpdatesHook(p.value.opened.project.value),
      ),
      201,
    );
  },

  recordDeployment: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    return reply(
      await recordDeployment(
        call.ctx,
        p.value.opened,
        p.value.actor,
        call.params['rel'] ?? '',
        call.body,
      ),
      201,
    );
  },
};
