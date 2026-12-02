/**
 * SCR-53 Kế hoạch triển khai chi tiết và bảng TSK (FR-S5-01, FR-S5-02, FR-S5-17 đến 21, FR-S5-23;
 * mục 5.1, 5.8 của DDD-05; TSK-125).
 *
 * Một kế hoạch mỗi đợt (`P<pha>`); thanh đợt ở trên chuyển giữa các kế hoạch. Thẻ thống kê, FR của đợt
 * (FR chưa có TSK), phần tổng quan (cách tiếp cận, thứ tự xây theo lớp, mốc, rủi ro; số bản, mã commit
 * cơ sở), bảng TSK theo thứ tự thực hiện (tô-pô theo phụ thuộc, cùng bậc theo thứ tự xây rồi theo mã) có
 * lọc theo trạng thái, lớp, mốc; khi kế hoạch Chưa duyệt hoặc Đang sửa đổi thì sửa, tách, gộp TSK trên
 * bảng đang soạn rồi "Lưu TSK" gửi cả bảng (`saveTasks`). Bảng phủ thiết kế kèm ghi mục để lại, tiến độ
 * theo lớp và theo mốc, bản sửa đổi. "Sắp lại" là sửa phụ thuộc: thứ tự trên bảng luôn suy từ phụ thuộc
 * (CR-015).
 */
import { Button, NativeSelect, Textarea, TextInput } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { useProject, useSession, useStartRun, useUsers } from '../../api/endpoints.js';
import {
  TASK_LAYERS,
  TASK_STATUSES,
  useApproveWorkPlan,
  useSaveTasks,
  useSaveWorkPlan,
  useWorkPlan,
  useWorkPlans,
  type DeferredItem,
  type TaskStatus,
  type WorkPlan,
  type WorkPlanView,
} from '../../api/s5.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { formatPercent } from '../../lib/format.js';
import { lockProps } from '../s4/Prototype.js';
import { Codes } from './Codes.js';
import { PlanRevision } from './PlanRevision.js';
import {
  coverageState,
  editScope,
  editTasks,
  filterTasks,
  frWithoutTask,
  mergeTasks,
  missingLayers,
  addTask,
  planEditable,
  planStats,
  splitTask,
  taskOrder,
  tasksBody,
  type CoverageState,
  type EditTask,
  type TaskFilter,
} from './plan-text.js';
import { TaskEditor } from './TaskEditor.js';
import './s5.css';

const enc = encodeURIComponent;
export const planLink = (projectId: string, batch?: string) =>
  `/p/${enc(projectId)}/stage/5/plans${batch ? `/${enc(batch)}` : ''}`;

export const STATUS_TONE: Readonly<Record<TaskStatus, Tone>> = {
  new: 'gray',
  ready: 'blue',
  in_progress: 'violet',
  awaiting_accept: 'yellow',
  accepted: 'green',
  not_applicable: 'gray',
};
const PLAN_TONE: Readonly<Record<WorkPlan['status'], Tone>> = {
  draft: 'gray',
  approved: 'green',
  revising: 'yellow',
};
const COVERAGE_TONE: Readonly<Record<CoverageState, Tone>> = {
  covered: 'green',
  earlier: 'green',
  deferred: 'gray',
  missing: 'red',
};
export const APPROACH = { min: 50, max: 10_000 } as const;
export const DEFER_REASON = { min: 10, max: 1000 } as const;
const BATCH = /^P[0-9]+$/;
const len = (s: string) => [...s.trim()].length;
const batchNo = (b: string) => Number(b.slice(1));

/** Tên ngắn của mốc trên bảng: phần "M3.1" của "M3.1. Nền an toàn..."; tên khác giữ nguyên. */
export const shortMilestone = (m: string | undefined) =>
  m === undefined ? '' : (/^(M[0-9][0-9.]*?)[.:]?\s/.exec(m)?.[1] ?? m);

/** Kế hoạch mở mặc định: kế hoạch Chưa duyệt hoặc Đang sửa đổi nhỏ nhất, không có thì đợt lớn nhất. */
export function pickPlan(plans: readonly WorkPlan[] | undefined): string | undefined {
  if (!plans || plans.length === 0) return undefined;
  const sorted = [...plans].sort((a, b) => batchNo(a.batch) - batchNo(b.batch));
  return (sorted.find((p) => p.status !== 'approved') ?? sorted[sorted.length - 1])?.batch;
}

/** Vai trò ký được duyệt kế hoạch: Trưởng nhóm kỹ thuật của cổng 5, không có thì mọi vai trò ký. */
export function techLeadRoles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
): string[] {
  const roles = gates.find((g) => g.gate === 5)?.signRoles ?? [];
  const leads = roles.filter((r) => /trưởng nhóm kỹ thuật|tech(nical)? lead/i.test(r));
  return leads.length > 0 ? leads : [...roles];
}

/** Quyền trên SCR-53; không đọc được danh sách người dùng thì không khóa (máy chủ kiểm lại). */
export function useS5Roles(projectId: string) {
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const me = session.data?.user?.id;
  if (!users.isSuccess || me === undefined)
    return { canEdit: undefined, canApprove: undefined } as const;
  const mine = users.data.roles.find((r) => r.userId === me);
  const permissions = mine?.permissions ?? [];
  const leads = techLeadRoles(project.data?.gates ?? []);
  return {
    canEdit: permissions.includes('author'),
    canApprove:
      project.data === undefined
        ? undefined
        : permissions.includes('signer') && (mine?.signRoles ?? []).some((r) => leads.includes(r)),
  };
}

function useFormatTime() {
  const { i18n } = useTranslation();
  const f = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  return (iso: string | undefined) => (iso ? f.format(new Date(iso)) : '');
}

function Card({
  title,
  badge,
  flush = false,
  children,
}: {
  readonly title: string;
  readonly badge?: ReactNode;
  readonly flush?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <section className="card" aria-label={title}>
      <div className="card-h">
        <h2>{title}</h2>
        {badge}
      </div>
      <div className={flush ? 'card-b flush' : 'card-b'}>{children}</div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Phần tổng quan

function OverviewCard({
  projectId,
  plan,
  tasks,
  canEdit,
}: {
  readonly projectId: string;
  readonly plan: WorkPlan;
  readonly tasks: readonly EditTask[];
  readonly canEdit: boolean;
}) {
  const { t } = useTranslation();
  const save = useSaveWorkPlan(projectId, plan.batch);
  const [approach, setApproach] = useState(plan.approach);
  const [order, setOrder] = useState<string[]>([...plan.buildOrder]);
  const [milestones, setMilestones] = useState((plan.milestones ?? []).join('\n'));
  const [risks, setRisks] = useState(plan.risks ?? '');
  const [shown, setShown] = useState(false);
  const missing = missingLayers(order, tasks);
  const badApproach = len(approach) < APPROACH.min || len(approach) > APPROACH.max;
  const move = (i: number, d: -1 | 1) => {
    const next = [...order];
    const [x] = next.splice(i, 1);
    if (x !== undefined) next.splice(i + d, 0, x);
    setOrder(next);
  };
  const ro = !canEdit;
  return (
    <Card title={t('s5.plan.overview')}>
      <div className="form">
        <Textarea
          id="plan-approach"
          className="field"
          data-field="Cách tiếp cận"
          label={t('s5.plan.approach')}
          description={t('s5.plan.approachHint', APPROACH)}
          inputWrapperOrder={['label', 'input', 'description', 'error']}
          required
          autosize
          minRows={3}
          readOnly={ro}
          value={approach}
          onChange={(e) => setApproach(e.currentTarget.value)}
          error={shown && badApproach ? t('s5.plan.approachError', APPROACH) : undefined}
        />
        <div className="fgrid">
          <div className="field" data-field="Thứ tự xây theo lớp">
            <span className="label" id="plan-order-l">
              {t('s5.plan.buildOrder')} <span aria-hidden="true">*</span>
            </span>
            <ol className="build-order" aria-labelledby="plan-order-l">
              {order.map((l, i) => (
                <li key={l} data-layer={l}>
                  <span className="code">{t(`s5.plan.layers.${l}`, { defaultValue: l })}</span>
                  {!ro ? (
                    <span className="row">
                      <Button
                        variant="subtle"
                        size="compact-xs"
                        disabled={i === 0}
                        aria-label={t('s5.plan.moveUp', { name: l })}
                        onClick={() => move(i, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        variant="subtle"
                        size="compact-xs"
                        disabled={i === order.length - 1}
                        aria-label={t('s5.plan.moveDown', { name: l })}
                        onClick={() => move(i, 1)}
                      >
                        ↓
                      </Button>
                      <Button
                        variant="subtle"
                        size="compact-xs"
                        aria-label={t('s5.plan.removeLayer', { name: l })}
                        onClick={() => setOrder(order.filter((x) => x !== l))}
                      >
                        ✕
                      </Button>
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
            {!ro && order.length < TASK_LAYERS.length ? (
              <NativeSelect
                id="plan-order-add"
                aria-label={t('s5.plan.addLayer')}
                data={[
                  { value: '', label: t('s5.plan.addLayer') },
                  ...TASK_LAYERS.filter((l) => !order.includes(l)).map((l) => ({
                    value: l,
                    label: t(`s5.plan.layers.${l}`),
                  })),
                ]}
                value=""
                onChange={(e) => {
                  const v = e.currentTarget.value;
                  if (v !== '') setOrder([...order, v]);
                }}
              />
            ) : null}
            <span className="hint">
              {missing.length > 0
                ? t('s5.plan.missingLayers', {
                    layers: missing.map((l) => t(`s5.plan.layers.${l}`)).join(', '),
                  })
                : t('s5.plan.buildOrderHint')}
            </span>
          </div>
          <Textarea
            id="plan-milestones"
            className="field"
            data-field="Mốc"
            label={t('s5.plan.milestones')}
            description={t('s5.plan.milestonesHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            autosize
            minRows={2}
            readOnly={ro}
            value={milestones}
            onChange={(e) => setMilestones(e.currentTarget.value)}
          />
        </div>
        <Textarea
          id="plan-risks"
          className="field"
          data-field="Rủi ro và giả định"
          label={t('s5.plan.risks')}
          autosize
          minRows={2}
          readOnly={ro}
          value={risks}
          onChange={(e) => setRisks(e.currentTarget.value)}
        />
        {canEdit ? (
          <div className="form-actions">
            <Button
              loading={save.isPending}
              onClick={() => {
                setShown(true);
                if (badApproach) return;
                const ms = [
                  ...new Set(
                    milestones
                      .split(/\r?\n/)
                      .map((m) => m.trim())
                      .filter((m) => m !== ''),
                  ),
                ];
                save.mutate({
                  approach: approach.trim(),
                  buildOrder: order,
                  ...(ms.length > 0 ? { milestones: ms } : {}),
                  ...(risks.trim() !== '' ? { risks: risks.trim() } : {}),
                  ...(plan.deferred ? { deferred: plan.deferred } : {}),
                });
              }}
            >
              {t('s5.plan.saveOverview')}
            </Button>
          </div>
        ) : null}
        {save.isError ? <ErrorAlert error={save.error} /> : null}
      </div>
      <dl className="kv">
        <dt>{t('s5.plan.version')}</dt>
        <dd>{plan.version}</dd>
        <dt>{t('s5.plan.baseline')}</dt>
        <dd>
          <span className="code">{plan.baselineCommit.slice(0, 7)}</span>
        </dd>
        <dt>{t('s5.plan.output')}</dt>
        <dd>
          <span className="code">{`.sdlc/stages/S5/plans/${plan.batch}.md`}</span>
        </dd>
      </dl>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------------
// Bảng TSK

function TaskTable({
  projectId,
  view,
  canEdit,
}: {
  readonly projectId: string;
  readonly view: WorkPlanView;
  readonly canEdit: boolean;
}) {
  const { t } = useTranslation();
  const { plan } = view;
  const editable = canEdit && planEditable(plan);
  const save = useSaveTasks(projectId, plan.batch);
  const [tasks, setTasks] = useState<EditTask[]>(() => editTasks(view.tasks));
  const [dirty, setDirty] = useState(false);
  const [selected, setSelected] = useState<string | undefined>();
  const [merging, setMerging] = useState<string | undefined>();
  const [seq, setSeq] = useState(1);
  const [filter, setFilter] = useState<TaskFilter>({ status: '', layer: '', milestone: '' });
  const change = (next: EditTask[]) => {
    setTasks(next);
    setDirty(true);
  };
  const ordered = taskOrder(tasks, plan.buildOrder);
  const shown = filterTasks(ordered, filter);
  const warned = new Set(view.warnings.map((w) => w.task));
  const changed = new Set(view.revision?.changedTasks ?? []);
  const picked = tasks.find((x) => x.key === selected);
  const milestones = plan.milestones ?? [];
  const frMissing = frWithoutTask(plan, tasks);
  return (
    <>
      <Card
        title={t('s5.plan.frTitle', { batch: plan.batch })}
        badge={
          frMissing.length > 0 ? (
            <Badge tone="red">{t('s5.plan.frMissing', { n: frMissing.length })}</Badge>
          ) : (
            <Badge tone="green">{t('s5.plan.frAllCovered')}</Badge>
          )
        }
      >
        <div className="chips" data-testid="plan-fr">
          {plan.frCodes.map((fr) => (
            <span
              key={fr}
              className={frMissing.includes(fr) ? 'code bad' : 'code'}
              data-missing={frMissing.includes(fr) || undefined}
            >
              {fr}
            </span>
          ))}
        </div>
        <p className="hint">{t('s5.plan.frHint')}</p>
      </Card>
      <div className="toolbar">
        <NativeSelect
          className="field"
          label={t('s5.plan.colStatus')}
          value={filter.status}
          data={[
            { value: '', label: t('s5.plan.all') },
            ...TASK_STATUSES.map((s) => ({ value: s, label: t(`s5.plan.status.${s}`) })),
          ]}
          onChange={(e) => setFilter({ ...filter, status: e.currentTarget.value })}
        />
        <NativeSelect
          className="field"
          label={t('s5.plan.layer')}
          value={filter.layer}
          data={[
            { value: '', label: t('s5.plan.all') },
            ...TASK_LAYERS.map((l) => ({ value: l, label: t(`s5.plan.layers.${l}`) })),
          ]}
          onChange={(e) => setFilter({ ...filter, layer: e.currentTarget.value })}
        />
        <NativeSelect
          className="field"
          label={t('s5.plan.milestone')}
          value={filter.milestone}
          data={[
            { value: '', label: t('s5.plan.all') },
            ...milestones.map((m) => ({ value: m, label: m })),
          ]}
          onChange={(e) => setFilter({ ...filter, milestone: e.currentTarget.value })}
        />
        {editable ? (
          <div className="row grow">
            <Button
              disabled={!dirty}
              loading={save.isPending}
              onClick={() => save.mutate(tasksBody(tasks))}
            >
              {t('s5.plan.saveTasks')}
            </Button>
            <Button
              variant="default"
              onClick={() => {
                const key = `moi-${seq}`;
                setSeq(seq + 1);
                change(addTask(tasks, plan.batch, key, selected));
                setSelected(key);
              }}
            >
              {t('s5.plan.addTask')}
            </Button>
            {dirty ? (
              <Button
                variant="default"
                onClick={() => {
                  setTasks(editTasks(view.tasks));
                  setDirty(false);
                  setMerging(undefined);
                }}
              >
                {t('s5.plan.discard')}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {merging ? (
        <div className="alert t-blue" role="status" data-testid="merging">
          <span>
            {t('s5.plan.mergeHint', {
              code: tasks.find((x) => x.key === merging)?.code ?? t('s5.plan.newTask'),
            })}
          </span>
          <Button variant="subtle" size="xs" onClick={() => setMerging(undefined)}>
            {t('s5.plan.cancel')}
          </Button>
        </div>
      ) : null}
      {save.isError ? <ErrorAlert error={save.error} /> : null}
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s5.plan.tasks')}>
        <table className="tbl" data-testid="task-table">
          <caption>{t('s5.plan.tasksCaption', { n: shown.length, total: tasks.length })}</caption>
          <thead>
            <tr>
              <th scope="col">{t('s5.plan.colCode')}</th>
              <th scope="col">{t('s5.plan.colTask')}</th>
              <th scope="col">{t('s5.plan.layer')}</th>
              <th scope="col">{t('s5.plan.milestone')}</th>
              <th scope="col">CMP</th>
              <th scope="col">FR</th>
              <th scope="col">{t('s5.plan.colDepends')}</th>
              <th scope="col" className="num">
                {t('s5.plan.colSteps')}
              </th>
              <th scope="col">{t('s5.plan.colStatus')}</th>
              <th scope="col">{t('s5.plan.colFlags')}</th>
              <th scope="col">
                <span className="sr-only">{t('s5.plan.colActions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((x) => {
              const flagged = x.needsReview || (x.code !== undefined && warned.has(x.code));
              const scope = editScope(x.status);
              return (
                <tr
                  key={x.key}
                  data-task={x.code ?? x.key}
                  data-status={x.status}
                  className={flagged ? 'flag' : undefined}
                  aria-current={x.key === selected ? 'true' : undefined}
                >
                  <td>
                    <Button
                      variant="subtle"
                      size="compact-sm"
                      ff="monospace"
                      onClick={() => setSelected(x.key === selected ? undefined : x.key)}
                    >
                      {x.code ?? t('s5.plan.newTask')}
                    </Button>
                  </td>
                  <td>{x.description}</td>
                  <td>{x.layer === undefined ? '—' : t(`s5.plan.layers.${x.layer}`)}</td>
                  <td title={x.milestone}>{shortMilestone(x.milestone)}</td>
                  <td>
                    <span className="code">{x.cmp}</span>
                  </td>
                  <td>
                    <Codes list={[...(x.frCodes ?? []), ...(x.defCodes ?? [])]} />
                  </td>
                  <td>
                    <Codes list={x.dependsOn} />
                  </td>
                  <td className="num">{(x.steps ?? []).length}</td>
                  <td>
                    <Badge tone={STATUS_TONE[x.status]}>{t(`s5.plan.status.${x.status}`)}</Badge>
                  </td>
                  <td>
                    <span className="row">
                      {x.needsReview ? (
                        <Badge tone="yellow">
                          <span title={(x.reviewCauses ?? []).join('; ')}>
                            {t('s5.plan.needsReview')}
                          </span>
                        </Badge>
                      ) : null}
                      {x.code !== undefined && warned.has(x.code) ? (
                        <Badge tone="yellow">{t('s5.plan.tooBig')}</Badge>
                      ) : null}
                      {x.code === undefined || changed.has(x.code) ? (
                        <Badge tone="blue">{t('s5.plan.changed')}</Badge>
                      ) : null}
                    </span>
                  </td>
                  <td>
                    {editable && scope === 'all' ? (
                      <span className="row">
                        {merging === undefined ? (
                          <>
                            <Button
                              variant="subtle"
                              size="compact-sm"
                              aria-label={t('s5.plan.splitOf', { code: x.code ?? '' })}
                              onClick={() => {
                                const key = `moi-${seq}`;
                                setSeq(seq + 1);
                                change(splitTask(tasks, x.key, key));
                                setSelected(key);
                              }}
                            >
                              {t('s5.plan.split')}
                            </Button>
                            <Button
                              variant="subtle"
                              size="compact-sm"
                              aria-label={t('s5.plan.mergeOf', { code: x.code ?? '' })}
                              onClick={() => setMerging(x.key)}
                            >
                              {t('s5.plan.merge')}
                            </Button>
                          </>
                        ) : merging !== x.key ? (
                          <Button
                            variant="subtle"
                            size="compact-sm"
                            aria-label={t('s5.plan.mergeIntoOf', { code: x.code ?? '' })}
                            onClick={() => {
                              change(mergeTasks(tasks, merging, x.key));
                              setMerging(undefined);
                              setSelected(x.key);
                            }}
                          >
                            {t('s5.plan.mergeInto')}
                          </Button>
                        ) : null}
                      </span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {shown.length === 0 ? <p className="dim">{t('s5.plan.filterEmpty')}</p> : null}
      {picked ? (
        <TaskEditor
          key={picked.key}
          projectId={projectId}
          task={picked}
          milestones={milestones}
          canEdit={editable}
          onChange={(next) => change(tasks.map((x) => (x.key === next.key ? next : x)))}
        />
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Bảng phủ, tiến độ

function CoverageCard({
  projectId,
  view,
  canEdit,
}: {
  readonly projectId: string;
  readonly view: WorkPlanView;
  readonly canEdit: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { plan } = view;
  const save = useSaveWorkPlan(projectId, plan.batch);
  const missing = view.coverage.filter((r) => coverageState(r) === 'missing');
  const [ref, setRef] = useState('');
  const [reason, setReason] = useState('');
  const [shown, setShown] = useState(false);
  const bad = len(reason) < DEFER_REASON.min || len(reason) > DEFER_REASON.max;
  const pick = ref || missing[0]?.ref || '';
  return (
    <Card
      title={t('s5.plan.coverage')}
      badge={
        <Badge tone={missing.length > 0 ? 'red' : 'green'}>
          {t('s5.plan.coveragePercent', { n: formatPercent(view.coveragePercent, i18n.language) })}
        </Badge>
      }
    >
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s5.plan.coverage')}>
        <table className="tbl" data-testid="coverage">
          <thead>
            <tr>
              <th scope="col">{t('s5.plan.designItem')}</th>
              <th scope="col">{t('s5.plan.kind')}</th>
              <th scope="col">{t('s5.plan.coveringTasks')}</th>
              <th scope="col">{t('s5.plan.coverageState')}</th>
            </tr>
          </thead>
          <tbody>
            {view.coverage.map((r) => {
              const st = coverageState(r);
              return (
                <tr key={r.ref} data-ref={r.ref} className={st === 'missing' ? 'bad' : undefined}>
                  <td>
                    <span className="code">{r.ref}</span>
                  </td>
                  <td>{t(`s5.plan.kinds.${r.kind}`)}</td>
                  <td>
                    <Codes list={[...r.tasks, ...r.earlier]} />
                  </td>
                  <td>
                    <Badge tone={COVERAGE_TONE[st]}>
                      <span title={r.deferred}>{t(`s5.plan.cover.${st}`)}</span>
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {view.coverage.length === 0 ? <p className="dim">{t('s5.plan.noDesign')}</p> : null}
      {canEdit && planEditable(plan) && missing.length > 0 ? (
        <div className="form">
          <div className="fgrid">
            <NativeSelect
              id="plan-defer-ref"
              className="field"
              label={t('s5.plan.designItem')}
              data={missing.map((r) => ({ value: r.ref, label: r.ref }))}
              value={pick}
              onChange={(e) => setRef(e.currentTarget.value)}
            />
            <TextInput
              id="plan-defer-reason"
              className="field"
              data-field="Lý do để lại"
              label={t('s5.plan.deferReason')}
              description={t('s5.plan.deferReasonHint', DEFER_REASON)}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              value={reason}
              onChange={(e) => setReason(e.currentTarget.value)}
              error={shown && bad ? t('s5.plan.deferReasonError', DEFER_REASON) : undefined}
            />
          </div>
          <div className="form-actions">
            <Button
              variant="default"
              loading={save.isPending}
              onClick={() => {
                setShown(true);
                if (bad || pick === '') return;
                const deferred: DeferredItem[] = [
                  ...(plan.deferred ?? []).filter((d) => d.ref !== pick),
                  { ref: pick, reason: reason.trim() },
                ];
                save.mutate(
                  {
                    approach: plan.approach,
                    buildOrder: plan.buildOrder,
                    ...(plan.milestones ? { milestones: plan.milestones } : {}),
                    ...(plan.risks ? { risks: plan.risks } : {}),
                    deferred,
                  },
                  {
                    onSuccess: () => {
                      setReason('');
                      setRef('');
                      setShown(false);
                    },
                  },
                );
              }}
            >
              {t('s5.plan.defer')}
            </Button>
          </div>
          {save.isError ? <ErrorAlert error={save.error} /> : null}
        </div>
      ) : null}
    </Card>
  );
}

const PROGRESS_COLS: readonly TaskStatus[] = [
  'new',
  'ready',
  'in_progress',
  'awaiting_accept',
  'accepted',
];

function ProgressCard({ view }: { readonly view: WorkPlanView }) {
  const { t } = useTranslation();
  return (
    <Card title={t('s5.plan.progress')} flush>
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s5.plan.progress')}>
        <table className="tbl" data-testid="progress">
          <thead>
            <tr>
              <th scope="col">{t('s5.plan.group')}</th>
              {PROGRESS_COLS.map((s) => (
                <th key={s} scope="col" className="num">
                  {t(`s5.plan.status.${s}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.progress.map((r) => (
              <tr key={`${r.group}:${r.key}`} data-group={r.group} data-key={r.key}>
                <td>
                  {r.group === 'layer'
                    ? t(`s5.plan.layers.${r.key}`, { defaultValue: r.key })
                    : r.key}
                </td>
                {PROGRESS_COLS.map((s) => (
                  <td key={s} className="num">
                    {r.byStatus[s]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Stats({ view }: { readonly view: WorkPlanView }) {
  const { t } = useTranslation();
  const s = planStats(view, editTasks(view.tasks));
  const parts = TASK_STATUSES.filter((x) => (s.byStatus[x] ?? 0) > 0).map(
    (x) => `${s.byStatus[x] ?? 0} ${t(`s5.plan.status.${x}`)}`,
  );
  const causes = [
    ...new Set(
      s.needsReview.flatMap((x) => (x.reviewCauses ?? []).map((c) => c.split(':')[0] ?? c)),
    ),
  ];
  return (
    <div className="grid g4" data-testid="plan-stats">
      <div className="stat">
        <span className="l">{t('s5.plan.statTasks')}</span>
        <span className="v">{s.total}</span>
        <span className="h">{parts.join(', ')}</span>
      </div>
      <div className="stat">
        <span className="l">{t('s5.plan.statWaiting')}</span>
        <span className="v">{s.waiting.length}</span>
        <span className="h">{s.waiting.slice(0, 3).join('; ')}</span>
      </div>
      <div className="stat">
        <span className="l">{t('s5.plan.statReview')}</span>
        <span className="v">{s.needsReview.length}</span>
        <span className="h">{causes.slice(0, 3).join(', ')}</span>
      </div>
      <div className="stat">
        <span className="l">{t('s5.plan.statCoverage')}</span>
        <span className="v">
          {s.covered} / {s.designTotal}
        </span>
        <span className="h">
          {t('s5.plan.statCoverageHint', { missing: s.missing, deferred: s.deferred })}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Màn hình

function PlanTabs({
  projectId,
  plans,
  current,
}: {
  readonly projectId: string;
  readonly plans: readonly WorkPlan[];
  readonly current: string;
}) {
  const { t } = useTranslation();
  const sorted = [...plans].sort((a, b) => batchNo(a.batch) - batchNo(b.batch));
  return (
    <nav className="tabs" aria-label={t('s5.plan.batches')}>
      {sorted.map((p) => (
        <Link
          key={p.batch}
          to={planLink(projectId, p.batch)}
          aria-current={p.batch === current ? 'true' : undefined}
        >
          <span>{p.batch}</span>
        </Link>
      ))}
    </nav>
  );
}

function StartPlan({
  projectId,
  batch,
  locked,
  label,
}: {
  readonly projectId: string;
  readonly batch: string;
  readonly locked: boolean;
  readonly label: string;
}) {
  const { t } = useTranslation();
  const start = useStartRun(projectId);
  const navigate = useNavigate();
  return (
    <>
      <Button
        variant="default"
        loading={start.isPending}
        {...lockProps(locked, t('errors.ERR-PRJ-05.message'))}
        onClick={() => {
          if (locked || !BATCH.test(batch)) return;
          start.mutate(
            { stage: 5, agentType: 'plan', target: batch },
            { onSuccess: (r) => void navigate(`/p/${enc(projectId)}/runs/${enc(r.runId)}`) },
          );
        }}
      >
        {label}
      </Button>
      {start.isError ? <ErrorAlert error={start.error} /> : null}
    </>
  );
}

export function WorkPlanScreen() {
  const { t } = useTranslation();
  const { projectId = '', planId } = useParams();
  const session = useSession();
  const roles = useS5Roles(projectId);
  const plans = useWorkPlans(projectId);
  const batch = planId ?? pickPlan(plans.data);
  const query = useWorkPlan(projectId, batch);
  const approve = useApproveWorkPlan(projectId, batch ?? '');
  const formatTime = useFormatTime();
  const [newBatch, setNewBatch] = useState('P1');
  const view = query.data;
  const state =
    plans.isError || query.isError
      ? 'error'
      : plans.data === undefined
        ? 'loading'
        : plans.data.length === 0 && planId === undefined
          ? 'empty'
          : view === undefined
            ? 'loading'
            : 'default';
  // Không đọc được vai trò thì không khóa; máy chủ kiểm lại (ERR-PRJ-05).
  const canEdit = roles.canEdit !== false;
  const lockedApprove = roles.canApprove === false;
  const plan = view?.plan;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-53" state={state}>
        <PageHeader
          title={t('s5.plan.title')}
          sub={t('s5.plan.sub')}
          actions={
            plan ? (
              <div className="row">
                <Badge tone={PLAN_TONE[plan.status]}>
                  {t('s5.plan.versionBadge', {
                    n: plan.version,
                    status: t(`s5.plan.planStatus.${plan.status}`),
                  })}
                </Badge>
                {plan.status === 'draft' ? (
                  <StartPlan
                    projectId={projectId}
                    batch={plan.batch}
                    locked={!canEdit}
                    label={t('s5.plan.runAgent')}
                  />
                ) : null}
                {plan.status !== 'approved' ? (
                  <Button
                    loading={approve.isPending}
                    {...lockProps(lockedApprove, t('errors.ERR-PRJ-05.message'))}
                    onClick={() => {
                      if (!lockedApprove) approve.mutate();
                    }}
                  >
                    {plan.status === 'revising'
                      ? t('s5.plan.approveRevision')
                      : t('s5.plan.approve')}
                  </Button>
                ) : null}
              </div>
            ) : undefined
          }
        />
        {state === 'error' ? (
          <ErrorAlert
            error={plans.error ?? query.error}
            onRetry={() => {
              void plans.refetch();
              void query.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={8} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s5.plan.emptyTitle')}
            action={
              <div className="toolbar">
                <TextInput
                  className="field"
                  label={t('s5.plan.batch')}
                  description={t('s5.plan.batchHint')}
                  value={newBatch}
                  error={BATCH.test(newBatch) ? undefined : t('s5.plan.batchError')}
                  onChange={(e) => setNewBatch(e.currentTarget.value.trim())}
                />
                <StartPlan
                  projectId={projectId}
                  batch={newBatch}
                  locked={!canEdit}
                  label={t('s5.plan.runAgent')}
                />
              </div>
            }
          >
            {t('s5.plan.emptyBody')}
          </EmptyState>
        ) : null}
        {approve.isError ? <ErrorAlert error={approve.error} /> : null}
        {state === 'default' && view && plan && batch ? (
          <div className="stack" key={`${batch}:${query.dataUpdatedAt}`}>
            {plans.data && plans.data.length > 1 ? (
              <PlanTabs projectId={projectId} plans={plans.data} current={batch} />
            ) : null}
            {plan.status === 'revising' && view.revision ? (
              <div className="alert t-yellow" role="status" data-testid="revising">
                <span className="a-t">
                  {t('s5.plan.revisingTitle', { n: view.revision.number })}
                </span>
                <span>{view.revision.reason}</span>
              </div>
            ) : null}
            <Stats view={view} />
            <OverviewCard
              projectId={projectId}
              plan={plan}
              tasks={editTasks(view.tasks)}
              canEdit={canEdit && planEditable(plan)}
            />
            <TaskTable projectId={projectId} view={view} canEdit={canEdit} />
            <div className="grid g2">
              <CoverageCard projectId={projectId} view={view} canEdit={canEdit} />
              <div className="stack">
                <ProgressCard view={view} />
                <PlanRevision
                  projectId={projectId}
                  plan={plan}
                  open={view.revision}
                  canEdit={canEdit}
                  formatTime={formatTime}
                />
              </div>
            </div>
            <div className="row">
              <Button component={Link} variant="default" to={`/p/${enc(projectId)}/trace/matrix`}>
                {t('s5.plan.toTrace')}
              </Button>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
