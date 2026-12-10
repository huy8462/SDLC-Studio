/**
 * SCR-54 Chi tiết TSK (FR-S5-03, FR-S5-04, FR-S5-11, FR-S5-13, FR-S5-15, FR-S5-19, FR-S5-22; mục 5.2
 * đến 5.5 của DDD-05; TSK-132).
 *
 * Phần đầu (mã, CMP, FR, nhánh, trạng thái; nút giao việc, dừng, chạy kiểm tra, tạo CR điền sẵn mã),
 * dấu cần rà lại kèm nguyên nhân và nút xác nhận đã rà, bước thực hiện, mục thiết kế, gói ngữ cảnh
 * (thêm, bớt mục trước khi giao), thay đổi mã theo tệp (đánh dấu tệp ngoài danh sách dự kiến), kết quả 8
 * kiểm tra, điểm gắn cờ của review, nhận hoặc trả lại kèm lý do, tiến độ tác tử (luồng sự kiện của lần
 * chạy đang làm). Giao việc, chạy kiểm tra, sửa gói cần quyền Người soạn; nhận, trả lại, xác nhận đã rà
 * cần vai trò ký Lập trình viên hoặc Trưởng nhóm kỹ thuật của cổng 5 (máy chủ kiểm lại).
 */
import { Button, Textarea, TextInput } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import {
  useProject,
  useRunEvents,
  useRuns,
  useSession,
  useStopRun,
  useUsers,
} from '../../api/endpoints.js';
import {
  useAcceptTask,
  useAssignTask,
  useConfirmTaskReview,
  useEditContext,
  useReturnTask,
  useRunTaskChecks,
  useTask,
  type TaskView,
} from '../../api/s5.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { crNewLink } from '../../lib/cr-link.js';
import { lockProps } from '../s4/Prototype.js';
import {
  CHECK_TYPES,
  codeTraceLink,
  crPrefillOfTask,
  failingTypes,
  reasonOk,
  RETURN_REASON,
  taskActions,
  taskRuns,
} from './task-text.js';
import { planLink, STATUS_TONE } from './WorkPlan.js';
import './s5.css';

const enc = encodeURIComponent;
const OUTCOME_TONE: Readonly<Record<string, Tone>> = {
  pass: 'green',
  fail: 'red',
  not_run: 'gray',
};

/** Vai trò ký nhận, trả lại TSK: Lập trình viên hoặc Trưởng nhóm kỹ thuật; không có thì mọi vai trò ký. */
export function developerRoles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
): string[] {
  const roles = gates.find((g) => g.gate === 5)?.signRoles ?? [];
  const devs = roles.filter((r) =>
    /trưởng nhóm kỹ thuật|tech(nical)? lead|lập trình viên|developer/i.test(r),
  );
  return devs.length > 0 ? devs : [...roles];
}

/** Quyền trên SCR-54; không đọc được vai trò thì không khóa (máy chủ kiểm lại). */
function useTaskRoles(projectId: string) {
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const me = session.data?.user?.id;
  if (!users.isSuccess || me === undefined || project.data === undefined)
    return { canEdit: true, canDecide: true };
  const mine = users.data.roles.find((r) => r.userId === me);
  const permissions = mine?.permissions ?? [];
  const devs = developerRoles(project.data.gates);
  return {
    canEdit: permissions.includes('author'),
    canDecide:
      permissions.includes('signer') && (mine?.signRoles ?? []).some((r) => devs.includes(r)),
  };
}

function Card({
  title,
  badge,
  children,
  flush = false,
}: {
  readonly title: string;
  readonly badge?: ReactNode;
  readonly children: ReactNode;
  readonly flush?: boolean;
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

function StepsCard({ view }: { readonly view: TaskView }) {
  const { t } = useTranslation();
  const steps = [...(view.task.steps ?? [])].sort((a, b) => a.order - b.order);
  return (
    <Card title={t('s5.task.steps')} flush>
      <table className="tbl" data-testid="steps">
        <thead>
          <tr>
            <th scope="col">{t('s5.task.colOrder')}</th>
            <th scope="col">{t('s5.task.colAction')}</th>
            <th scope="col">{t('s5.task.colFiles')}</th>
            <th scope="col">{t('s5.task.colBr')}</th>
            <th scope="col">{t('s5.task.colVerify')}</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s) => (
            <tr key={s.order}>
              <td>{s.order}</td>
              <td>{s.action}</td>
              <td>
                {(s.files ?? []).map((f) => (
                  <div key={f} className="code">
                    {f}
                  </div>
                ))}
              </td>
              <td>
                <span className="codes">
                  {(s.brCodes ?? []).map((b) => (
                    <span key={b} className="code">
                      {b}
                    </span>
                  ))}
                </span>
              </td>
              <td>{s.verify}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {(view.task.designRefs ?? []).length > 0 ? (
        <div className="card-b">
          <h3>{t('s5.task.designRefs')}</h3>
          <span className="codes">
            {(view.task.designRefs ?? []).map((r) => (
              <span key={r} className="code">
                {r}
              </span>
            ))}
          </span>
        </div>
      ) : null}
    </Card>
  );
}

function ContextCard({
  projectId,
  view,
  editable,
}: {
  readonly projectId: string;
  readonly view: TaskView;
  readonly editable: boolean;
}) {
  const { t } = useTranslation();
  const edit = useEditContext(projectId, view.task.code);
  const [docId, setDocId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const shown = view.context.items.filter((i) => i.source !== 'user_remove');
  const removed = new Set(
    view.context.items
      .filter((i) => i.source === 'user_remove')
      .map((i) => `${i.docId}#${i.sectionId}`),
  );
  const items = shown.filter((i) => !removed.has(`${i.docId}#${i.sectionId}`));
  return (
    <Card title={t('s5.task.context')} badge={<span className="dim">{items.length}</span>}>
      {edit.isError ? <ErrorAlert error={edit.error} /> : null}
      <table className="tbl" data-testid="context">
        <thead>
          <tr>
            <th scope="col">{t('s5.task.colDoc')}</th>
            <th scope="col">{t('s5.task.colSection')}</th>
            <th scope="col">{t('s5.task.colSource')}</th>
            {editable ? <th scope="col">{t('s5.task.colAction')}</th> : null}
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={`${i.docId}#${i.sectionId}`} data-item={`${i.docId}#${i.sectionId}`}>
              <td className="code">{i.docId}</td>
              <td className="code">{i.sectionId}</td>
              <td>{t(`s5.task.sources.${i.source}`)}</td>
              {editable ? (
                <td>
                  <Button
                    size="compact-sm"
                    variant="subtle"
                    aria-label={t('s5.task.removeItem', { item: `${i.docId} ${i.sectionId}` })}
                    onClick={() =>
                      edit.mutate({ remove: [{ docId: i.docId, sectionId: i.sectionId }] })
                    }
                  >
                    {t('s5.task.remove')}
                  </Button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
      {editable ? (
        <div className="toolbar">
          <TextInput
            className="field"
            label={t('s5.task.colDoc')}
            value={docId}
            onChange={(e) => setDocId(e.currentTarget.value)}
          />
          <TextInput
            className="field"
            label={t('s5.task.colSection')}
            description={t('s5.task.sectionHint')}
            value={sectionId}
            onChange={(e) => setSectionId(e.currentTarget.value)}
          />
          <Button
            variant="default"
            loading={edit.isPending}
            disabled={docId.trim() === '' || sectionId.trim() === ''}
            onClick={() =>
              edit.mutate(
                { add: [{ docId: docId.trim(), sectionId: sectionId.trim() }] },
                {
                  onSuccess: () => {
                    setDocId('');
                    setSectionId('');
                  },
                },
              )
            }
          >
            {t('s5.task.addItem')}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

function ChangesCard({ view }: { readonly view: TaskView }) {
  const { t } = useTranslation();
  const changes = view.changes as unknown as readonly {
    path: string;
    added?: number;
    removed?: number;
    planned: boolean;
  }[];
  return (
    <Card title={t('s5.task.changes')} flush>
      {changes.length === 0 ? (
        <p className="card-b dim">{t('s5.task.noChanges')}</p>
      ) : (
        <table className="tbl" data-testid="changes">
          <thead>
            <tr>
              <th scope="col">{t('s5.task.colFile')}</th>
              <th scope="col">{t('s5.task.colAdded')}</th>
              <th scope="col">{t('s5.task.colRemoved')}</th>
              <th scope="col">{t('s5.task.colNote')}</th>
            </tr>
          </thead>
          <tbody>
            {changes.map((c) => (
              <tr key={c.path} data-file={c.path} className={c.planned ? undefined : 'flag'}>
                <td className="code">{c.path}</td>
                <td>{c.added === undefined ? '' : `+${c.added}`}</td>
                <td>{c.removed === undefined ? '' : `-${c.removed}`}</td>
                <td>{c.planned ? null : <Badge tone="yellow">{t('s5.task.outOfPlan')}</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function ChecksCard({ view }: { readonly view: TaskView }) {
  const { t } = useTranslation();
  const flags = view.review?.flags ?? [];
  return (
    <Card title={t('s5.task.checks')} flush>
      <table className="tbl" data-testid="checks">
        <thead>
          <tr>
            <th scope="col">{t('s5.task.colCheck')}</th>
            <th scope="col">{t('s5.task.colKind')}</th>
            <th scope="col">{t('s5.task.colResult')}</th>
            <th scope="col">{t('s5.task.colDetail')}</th>
          </tr>
        </thead>
        <tbody>
          {CHECK_TYPES.map((type) => {
            const c = view.checks.find((x) => x.checkType === type);
            const first = c?.findings[0];
            return (
              <tr key={type} data-check={type} data-outcome={c?.outcome ?? 'none'}>
                <td>{t(`s5.tools.checks.${type}`)}</td>
                <td>{t('s5.task.block')}</td>
                <td>
                  {c ? (
                    <Badge tone={OUTCOME_TONE[c.outcome] ?? 'gray'}>
                      {t(`s5.tools.outcome.${c.outcome}`)}
                    </Badge>
                  ) : (
                    <span className="dim">{t('s5.task.notChecked')}</span>
                  )}
                </td>
                <td>
                  {c?.outcome === 'not_run'
                    ? // Câu ERR-S5-05 của danh mục kèm loại kiểm tra (SRS-05 mục 9; DEF-P4-001).
                      `${t('errors.ERR-S5-05.message')}: ${t(`s5.tools.checks.${type}`)} (ERR-S5-05)`
                    : first
                      ? `${first.location ? `${first.location}: ` : ''}${first.description}${
                          (c?.findings.length ?? 0) > 1
                            ? ` ${t('s5.task.moreFindings', { n: (c?.findings.length ?? 1) - 1 })}`
                            : ''
                        }`
                      : c
                        ? c.commit.slice(0, 7)
                        : ''}
                </td>
              </tr>
            );
          })}
          <tr data-check="review">
            <td>{t('s5.task.review')}</td>
            <td>{t('s5.task.flag')}</td>
            <td>
              {view.review ? (
                <Badge tone={flags.length > 0 ? 'yellow' : 'green'}>
                  {t('s5.task.flagCount', { n: flags.length })}
                </Badge>
              ) : (
                <span className="dim">{t('s5.task.notChecked')}</span>
              )}
            </td>
            <td>
              {flags.map((f, i) => (
                <div key={i} data-flag={f.check}>
                  <span className="code">{f.check}</span>{' '}
                  {f.file ? (
                    <span className="code">
                      {f.file}
                      {f.line ? `:${f.line}` : ''}
                    </span>
                  ) : null}{' '}
                  {f.content}
                </div>
              ))}
            </td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}

function DecideCard({
  projectId,
  view,
  locked,
}: {
  readonly projectId: string;
  readonly view: TaskView;
  readonly locked: boolean;
}) {
  const { t } = useTranslation();
  const accept = useAcceptTask(projectId, view.task.code);
  const ret = useReturnTask(projectId, view.task.code);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const deciding = view.task.status === 'awaiting_accept';
  const failing = deciding ? failingTypes(view.checks) : [];
  const lockTitle = t('errors.ERR-PRJ-05.message');
  return (
    <Card title={deciding ? t('s5.task.decide') : t('s5.task.giveBack')}>
      {deciding ? null : <p className="dim">{t('s5.task.giveBackHint')}</p>}
      {failing.length > 0 ? (
        <div className="alert t-yellow" role="status" data-testid="failing">
          <span className="a-t">{t('s5.task.failingTitle', { n: failing.length })}</span>
          <span>{t('s5.task.failingBody')}</span>
        </div>
      ) : null}
      {accept.isError ? <ErrorAlert error={accept.error} /> : null}
      {ret.isError ? <ErrorAlert error={ret.error} /> : null}
      <Textarea
        id="return-reason"
        className="field"
        data-field="Lý do trả lại"
        label={t('s5.task.reason')}
        description={t('s5.task.reasonHint', RETURN_REASON)}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        autosize
        minRows={2}
        value={reason}
        error={
          tried && !reasonOk(reason)
            ? // DEF-P4-051: lý do trống báo câu ERR-S5-03 (SRS-05 mục 9), sai độ dài báo cỡ kèm mã
              reason.trim() === ''
              ? `${t('errors.ERR-S5-03.message')} (ERR-S5-03)`
              : `${t('s5.task.reasonError', RETURN_REASON)} (ERR-S5-03)`
            : undefined
        }
        onChange={(e) => setReason(e.currentTarget.value)}
      />
      <div className="row">
        {deciding ? (
          <Button
            loading={accept.isPending}
            {...lockProps(
              locked || failing.length > 0,
              locked ? lockTitle : t('s5.task.failingBody'),
            )}
            onClick={() => {
              if (!locked && failing.length === 0) accept.mutate();
            }}
          >
            {t('s5.task.accept')}
          </Button>
        ) : null}
        <Button
          variant="default"
          loading={ret.isPending}
          {...lockProps(locked, lockTitle)}
          onClick={() => {
            setTried(true);
            if (!locked && reasonOk(reason))
              ret.mutate(reason.trim(), { onSuccess: () => setReason('') });
          }}
        >
          {t('s5.task.return')}
        </Button>
      </div>
    </Card>
  );
}

function ProgressCard({ projectId, tsk }: { readonly projectId: string; readonly tsk: string }) {
  const { t } = useTranslation();
  const runs = useRuns(projectId);
  const mine = taskRuns(runs.data, tsk);
  const live = mine.find((r) => r.outcome === 'running');
  const events = useRunEvents(projectId, live?.runId, live !== undefined);
  const steps = events.filter((e) => e.message !== undefined && e.kind !== 'usage').slice(-8);
  return (
    <Card title={t('s5.task.progress')}>
      {mine.length === 0 ? <p className="dim">{t('s5.task.noRuns')}</p> : null}
      <ul className="s5-list" data-testid="runs">
        {mine.slice(0, 5).map((r) => (
          <li key={r.runId} data-run={r.runId}>
            <Link to={`/p/${enc(projectId)}/runs/${enc(r.runId)}`} className="code">
              {r.runId}
            </Link>{' '}
            {t(`s5.task.agents.${r.agentType}`, { defaultValue: r.agentType })}{' '}
            <Badge
              tone={
                r.outcome === 'completed' ? 'green' : r.outcome === 'running' ? 'violet' : 'red'
              }
            >
              {t(`s5.task.runOutcome.${r.outcome}`)}
            </Badge>
          </li>
        ))}
      </ul>
      {steps.length > 0 ? (
        <ol className="s5-list dim" aria-live="polite">
          {steps.map((e) => (
            <li key={e.seq}>{e.message}</li>
          ))}
        </ol>
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------------------------------------

export function TaskDetailScreen() {
  const { t } = useTranslation();
  const { projectId = '', tsk = '' } = useParams();
  const session = useSession();
  const roles = useTaskRoles(projectId);
  const query = useTask(projectId, tsk);
  const runs = useRuns(projectId);
  const assign = useAssignTask(projectId, tsk);
  const checks = useRunTaskChecks(projectId, tsk);
  const stop = useStopRun(projectId);
  const confirm = useConfirmTaskReview(projectId, tsk);
  const view = query.data;
  const running = taskRuns(runs.data, tsk).find((r) => r.outcome === 'running');
  const actions = view ? taskActions(view.task, running !== undefined) : undefined;
  const state = query.isError ? 'error' : view === undefined ? 'loading' : 'default';
  const lockEdit = !roles.canEdit;
  const lockDecide = !roles.canDecide;
  const lockTitle = t('errors.ERR-PRJ-05.message');
  const task = view?.task;
  const assignWhy = (v: typeof view): string =>
    v?.pendingRevision === undefined
      ? t('errors.ERR-S5-01.message')
      : `${t('errors.ERR-S5-09.message')}: ${t('s5.task.inRevision', { n: v.pendingRevision })} (ERR-S5-09)`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-54" state={state}>
        <PageHeader
          title={task ? `${task.code}: ${task.description}` : tsk}
          sub={
            task
              ? [task.cmp, ...(task.frCodes ?? []), ...(task.defCodes ?? []), task.branch]
                  .filter(Boolean)
                  .join(' · ')
              : undefined
          }
          actions={
            task && actions ? (
              <div className="row">
                <Badge tone={STATUS_TONE[task.status]}>{t(`s5.plan.status.${task.status}`)}</Badge>
                {actions.assign ? (
                  <Button
                    loading={assign.isPending}
                    {...lockProps(lockEdit, lockTitle)}
                    onClick={() => {
                      if (!lockEdit) assign.mutate();
                    }}
                  >
                    {t('s5.task.assign')}
                  </Button>
                ) : task.status === 'new' && !running ? (
                  // TSK Mới: kế hoạch chưa duyệt; nút khóa kèm lý do ERR-S5-01 (BR-S5-08; DEF-P4-023).
                  // TSK chỉ có trong bản sửa đổi chưa duyệt: lý do ERR-S5-09 kèm nguyên nhân (DEF-P4-055).
                  <>
                    <Button {...lockProps(true, assignWhy(view))} aria-describedby="assign-why">
                      {t('s5.task.assign')}
                    </Button>
                    <span className="dim" id="assign-why" data-testid="assign-why">
                      {assignWhy(view)}
                    </span>
                  </>
                ) : null}
                {actions.stop && running ? (
                  <Button
                    variant="default"
                    loading={stop.isPending}
                    onClick={() => stop.mutate(running.runId)}
                  >
                    {t('s5.task.stop')}
                  </Button>
                ) : null}
                {actions.runChecks ? (
                  <Button
                    variant="default"
                    loading={checks.isPending}
                    {...lockProps(lockEdit, lockTitle)}
                    onClick={() => {
                      if (!lockEdit) checks.mutate();
                    }}
                  >
                    {t('s5.task.runChecks')}
                  </Button>
                ) : null}
                <Button
                  component={Link}
                  variant="default"
                  to={crNewLink(projectId, {
                    codes: crPrefillOfTask(task).codes,
                    title: t('s5.task.crTitle', { code: task.code }),
                    ...(crPrefillOfTask(task).designRefs.length > 0
                      ? {
                          description: t('s5.task.crDescription', {
                            code: task.code,
                            refs: crPrefillOfTask(task).designRefs.join(', '),
                          }),
                        }
                      : {}),
                  })}
                >
                  {t('s5.task.createCr')}
                </Button>
              </div>
            ) : undefined
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={8} /> : null}
        {assign.isError ? <ErrorAlert error={assign.error} /> : null}
        {checks.isError ? <ErrorAlert error={checks.error} /> : null}
        {view && task && actions ? (
          <div className="stack" key={query.dataUpdatedAt}>
            <div className="row">
              <Link to={planLink(projectId, task.batch)}>{t('s5.task.toPlan')}</Link>
              <Link to={codeTraceLink(projectId, task.frCodes?.[0])}>{t('s5.task.toTrace')}</Link>
            </div>
            {task.needsReview ? (
              <div className="alert t-yellow" role="status" data-testid="needs-review">
                <span className="a-t">{t('s5.task.needsReview')}</span>
                {(task.reviewCauses ?? []).map((c) => (
                  <span key={c}>{c}</span>
                ))}
                {confirm.isError ? <ErrorAlert error={confirm.error} /> : null}
                <div className="row">
                  <Button
                    size="compact-sm"
                    loading={confirm.isPending}
                    {...lockProps(lockDecide, lockTitle)}
                    onClick={() => {
                      if (!lockDecide) confirm.mutate();
                    }}
                  >
                    {t('s5.task.confirmReview')}
                  </Button>
                </div>
              </div>
            ) : null}
            {task.lastReturnReason ? (
              <div className="alert t-blue" role="note">
                <span className="a-t">{t('s5.task.lastReturn', { n: task.returnCount })}</span>
                <span>{task.lastReturnReason}</span>
              </div>
            ) : null}
            <div className="grid g2">
              <div className="stack">
                <StepsCard view={view} />
                <ContextCard
                  projectId={projectId}
                  view={view}
                  editable={actions.editContext && !lockEdit}
                />
                <ChangesCard view={view} />
              </div>
              <div className="stack">
                <ChecksCard view={view} />
                {actions.decide || actions.giveBack ? (
                  <DecideCard projectId={projectId} view={view} locked={lockDecide} />
                ) : null}
                <ProgressCard projectId={projectId} tsk={task.code} />
              </div>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
