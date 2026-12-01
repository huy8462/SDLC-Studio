/**
 * SCR-58 Bảng test case (FR-S6-01 đến FR-S6-05, FR-S6-19, BR-S6-05; mục 3.3, 5.2, 5.7 của DDD-06;
 * TSK-109). Sửa: Người soạn; duyệt: Trưởng nhóm kiểm thử.
 *
 * Bảng TC đọc từ bảng `<!-- sdlc:table declares=TC -->` của các tài liệu TEST bản gốc (`getDocument`),
 * lọc theo mã yêu cầu, loại, cách chạy (giữ trong địa chỉ trang để SCR-59 mở sẵn bộ lọc). Đường dẫn
 * `/stage/6/test-cases/:tc` mở chi tiết một TC: điều kiện trước, dữ liệu, bảng bước với kết quả mong
 * đợi, lịch sử sửa kết quả mong đợi.
 *
 * Duyệt (`approveTestCases`): người ký giữ vai trò Trưởng nhóm kiểm thử của cổng 6 duyệt bộ test case
 * tại đầu nhánh. Cột "Duyệt" so từng TC với bộ test case tại commit duyệt (`getDocument` với `commit`):
 * TC mới hoặc đã đổi là "Chờ duyệt". Chưa duyệt lần nào thì `getTestCaseApproval` trả SYS-03 và mọi TC
 * chờ duyệt.
 *
 * Sửa kết quả mong đợi (mục 5.2): trước khi duyệt, nút "Sửa" mở mục chứa TC trên SCR-07
 * (`saveSection`); sau khi duyệt, biểu mẫu gọi `editExpectedResult` với kết quả mới và lý do 10 đến
 * 2.000 ký tự, máy chủ ghi một `ExpectedEdit` vào lịch sử (BR-S6-05).
 */
import { Button, NativeSelect, Textarea, TextInput } from '@mantine/core';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { ApiError, isApiError, type Ok } from '../../api/client.js';
import {
  useApi,
  useSession,
  useStartRun,
  useUsers,
  type DocumentMeta,
  type DocumentView,
} from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { anchorOf, CODE_PATTERN } from '../../lib/doc-source.js';
import { CodeLink } from '../s2/SrsData.js';
import { sectionAt } from '../s2/s2-text.js';
import {
  allTestCases,
  approvalStates,
  cellDisplay,
  expectedEditProblem,
  filterTestCases,
  reasonLength,
  REASON_MAX,
  stepsOf,
  TC_KINDS,
  TC_RUN_MODES,
  testCasesOf,
  type ExpectedEditView,
  type TcApprovalState,
  type TcFilter,
  type TcKind,
  type TcRunMode,
  type TestCaseRow,
} from './s6-text.js';
import { RoleNotice, s6Link, s6Path, useS6Roles, useTestViews } from './TestPlan.js';

const enc = encodeURIComponent;

export type TcApproval = Ok<'getTestCaseApproval'>;

export const s6Keys = {
  approval: (id: string) => ['project', id, 's6', 'tc-approval'] as const,
  baseline: (id: string, docId: string, commit: string) =>
    ['project', id, 's6', 'baseline', docId, commit] as const,
  coverage: (id: string) => ['project', id, 's6', 'coverage'] as const,
};

/** Bản ghi duyệt; chưa duyệt lần nào (SYS-03) là `null`. */
export function useTcApproval(id: string): UseQueryResult<TcApproval | null, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s6Keys.approval(id),
    queryFn: async ({ signal }) => {
      try {
        return await api.call('getTestCaseApproval', `${s6Path(id)}/test-cases/approval`, {
          signal,
        });
      } catch (e) {
        if (isApiError(e) && e.serverCode === 'SYS-03') return null;
        throw e;
      }
    },
  });
}

/**
 * TC tại commit duyệt, đọc lại từng tài liệu TEST tại commit đó. Tài liệu chưa có ở commit duyệt (SYS-03)
 * thì không có TC nào ở mốc duyệt. `undefined` khi còn đang tải; `error` khi đọc lỗi vì lý do khác.
 */
function useBaselineCases(
  id: string,
  docs: readonly DocumentMeta[] | undefined,
  commit: string | undefined,
): { cases: readonly TestCaseRow[] | undefined; error: ApiError | null; refetch: () => void } {
  const api = useApi();
  const list = commit === undefined ? [] : (docs ?? []);
  const results = useQueries({
    queries: list.map((d) => ({
      queryKey: s6Keys.baseline(id, d.docId, commit ?? ''),
      staleTime: Infinity,
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        try {
          const v = await api.call(
            'getDocument',
            `/projects/${enc(id)}/documents/${enc(d.docId)}`,
            {
              signal,
              query: { language: d.language, commit },
            },
          );
          return testCasesOf(v.document.docId, v.source);
        } catch (e) {
          // Chỉ "tài liệu chưa có ở commit duyệt" (SYS-03, 404) mới là không có TC ở mốc duyệt; lỗi khác
          // (mạng, 5xx, 403) để truy vấn ở trạng thái lỗi, không lưu nhầm thành mốc rỗng.
          if (!signal.aborted && isApiError(e) && (e.serverCode === 'SYS-03' || e.status === 404))
            return [];
          throw e;
        }
      },
    })),
  });
  const failed = results.find((r) => r.error);
  const error = failed ? (failed.error as ApiError) : null;
  const refetch = () => {
    for (const r of results) if (r.error) void r.refetch();
  };
  if (commit === undefined || docs === undefined || results.some((r) => r.data === undefined))
    return { cases: undefined, error, refetch };
  return { cases: results.flatMap((r) => r.data ?? []), error, refetch };
}

function useApproveTcs(id: string): UseMutationResult<TcApproval, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('approveTestCases', `${s6Path(id)}/test-cases/approval`, { method: 'POST' }),
    onSuccess: async (res) => {
      qc.setQueryData(s6Keys.approval(id), res);
      await qc.invalidateQueries({ queryKey: s6Keys.approval(id) });
    },
  });
}

function useEditExpected(
  id: string,
): UseMutationResult<
  Ok<'editExpectedResult'>,
  ApiError,
  { tc: string; expected: string; reason: string }
> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tc, expected, reason }) =>
      api.call('editExpectedResult', `${s6Path(id)}/test-cases/${enc(tc)}/expected`, {
        method: 'POST',
        body: { expected, reason },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}

/** Hộp báo lỗi của thao tác ghi: lỗi SYS-02 của máy chủ dùng thông báo "dữ liệu không đúng định dạng". */
export function WriteError({ error }: { readonly error: unknown }) {
  const shown =
    isApiError(error) && error.serverCode === 'SYS-02'
      ? new ApiError('SYS-02', error.status, error.serverCode, error.details, error.serverMessage)
      : error;
  return <ErrorAlert error={shown} />;
}

/** Nút bị khóa theo quyền như prototype: vẫn nhận tiêu điểm, có `aria-disabled` và lời giải thích. */
function lockProps(locked: boolean, title: string) {
  return locked ? { 'aria-disabled': true, 'data-disabled': true, title } : {};
}

const APPROVAL_TONE = { approved: 'green', pending: 'yellow' } as const;

function codesOf(text: string): string[] {
  return [...new Set(text.match(CODE_PATTERN) ?? [])];
}

function Codes({ text, base }: { readonly text: string; readonly base: string }) {
  const codes = codesOf(text);
  if (codes.length === 0) return <>{text}</>;
  return (
    <span className="codes">
      {codes.map((c, i) => (
        <span key={c}>
          {i > 0 ? ' ' : ''}
          <CodeLink code={c} base={base} />
        </span>
      ))}
    </span>
  );
}

function Multiline({ text }: { readonly text: string }) {
  const lines = cellDisplay(text).split('\n');
  return (
    <>
      {lines.map((l, i) => (
        <span key={i}>
          {i > 0 ? <br /> : null}
          {l}
        </span>
      ))}
    </>
  );
}

function EditExpectedForm({
  projectId,
  tc,
  onDone,
  onCancel,
}: {
  readonly projectId: string;
  readonly tc: TestCaseRow;
  readonly onDone: () => void;
  readonly onCancel: () => void;
}) {
  const { t } = useTranslation();
  const edit = useEditExpected(projectId);
  const [expected, setExpected] = useState(cellDisplay(tc.expected));
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const problem = expectedEditProblem(tc.expected, expected, reason);
  return (
    <div className="form" data-testid="edit-expected-form">
      {edit.isError ? <WriteError error={edit.error} /> : null}
      <Textarea
        label={t('s6.tc.newExpected')}
        required
        autosize
        minRows={2}
        value={expected}
        onChange={(e) => setExpected(e.currentTarget.value)}
        error={
          touched && (problem === 'empty' || problem === 'unchanged')
            ? t(`s6.tc.problem.${problem}`)
            : undefined
        }
      />
      <Textarea
        label={t('s6.tc.reason')}
        description={t('s6.tc.reasonHint', { n: reasonLength(reason) })}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        required
        autosize
        minRows={3}
        maxLength={REASON_MAX}
        value={reason}
        onChange={(e) => setReason(e.currentTarget.value)}
        error={touched && problem === 'reason' ? t('s6.tc.problem.reason') : undefined}
      />
      <div className="form-actions">
        <Button
          loading={edit.isPending}
          onClick={() => {
            setTouched(true);
            if (problem !== undefined) return;
            edit.mutate(
              { tc: tc.code, expected: expected.trim(), reason: reason.trim() },
              { onSuccess: onDone },
            );
          }}
        >
          {t('s6.tc.save')}
        </Button>
        <Button variant="default" onClick={onCancel}>
          {t('s6.tc.cancel')}
        </Button>
      </div>
    </div>
  );
}

function TcDetail({
  tc,
  view,
  approved,
  edits,
  names,
  canEdit,
  projectId,
}: {
  readonly tc: TestCaseRow;
  readonly view: DocumentView | undefined;
  /** Bộ test case đã duyệt: sửa kết quả mong đợi qua `editExpectedResult`. */
  readonly approved: boolean;
  readonly edits: readonly ExpectedEditView[];
  readonly names: ReadonlyMap<string, string>;
  readonly canEdit: boolean | undefined;
  readonly projectId: string;
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const base = `/p/${enc(projectId)}`;
  const section = view ? sectionAt(view.sections, tc.line) : undefined;
  const docHref = `${base}/doc/${enc(tc.docId)}${section ? `#${anchorOf(section.id)}` : ''}`;
  const locked = canEdit === false;
  const lockTitle = t('errors.ERR-PRJ-05.message');
  const when = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  const history = edits.filter((e) => e.tc === tc.code).reverse();
  return (
    <section className="card" data-tc={tc.code} aria-label={tc.code}>
      <div className="card-h">
        <h2>{t('s6.tc.detailTitle', { code: tc.code })}</h2>
        {open ? null : approved ? (
          <Button
            size="xs"
            variant="default"
            {...lockProps(locked, lockTitle)}
            onClick={() => {
              if (locked) return;
              setSaved(false);
              setOpen(true);
            }}
          >
            {t('s6.tc.edit')}
          </Button>
        ) : locked ? (
          <Button size="xs" variant="default" {...lockProps(true, lockTitle)}>
            {t('s6.tc.edit')}
          </Button>
        ) : (
          <Button
            component={Link}
            size="xs"
            variant="default"
            to={docHref}
            title={t('s6.tc.editInDocument')}
          >
            {t('s6.tc.edit')}
          </Button>
        )}
      </div>
      <div className="card-b">
        <div className="stack">
          {saved ? (
            <div className="alert t-green" role="status">
              {t('s6.tc.saved')}
            </div>
          ) : null}
          <dl className="kv">
            <dt>{t('s6.tc.colSources')}</dt>
            <dd>
              <Codes text={tc.sourcesText} base={base} />
            </dd>
            <dt>{t('s6.tc.precondition')}</dt>
            <dd>
              <Multiline text={tc.precondition} />
            </dd>
            <dt>{t('s6.tc.data')}</dt>
            <dd>
              <Multiline text={tc.data} />
            </dd>
            <dt>{t('s6.tc.document')}</dt>
            <dd>
              <Link to={docHref}>{tc.docId}</Link>
            </dd>
          </dl>
          <div
            className="tbl-wrap"
            tabIndex={0}
            role="region"
            aria-label={t('s6.tc.steps', { code: tc.code })}
          >
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col" className="num">
                    {t('s6.tc.step')}
                  </th>
                  <th scope="col">{t('s6.tc.action')}</th>
                  <th scope="col">{t('s6.tc.expected')}</th>
                </tr>
              </thead>
              <tbody>
                {stepsOf(tc).map((s) => (
                  <tr key={s.n}>
                    <td className="num">{s.n}</td>
                    <td>
                      <Multiline text={s.action} />
                    </td>
                    <td>
                      <Multiline text={s.expected} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {open ? (
            <EditExpectedForm
              projectId={projectId}
              tc={tc}
              onCancel={() => setOpen(false)}
              onDone={() => {
                setOpen(false);
                setSaved(true);
              }}
            />
          ) : null}
          <h2>{t('s6.tc.history')}</h2>
          {history.length === 0 ? (
            <p className="dim" data-testid="history-empty">
              {approved ? t('s6.tc.historyEmpty') : t('s6.tc.historyNotApproved')}
            </p>
          ) : (
            <ol className="tl" aria-label={t('s6.tc.history')}>
              {history.map((e) => (
                <li key={e.commit} className="t-yellow" data-commit={e.commit}>
                  <div>
                    «<Multiline text={e.oldValue} />» → «<Multiline text={e.newValue} />»
                  </div>
                  <div className="when">
                    {[
                      e.editedAt ? when(e.editedAt) : undefined,
                      e.editedBy ? (names.get(e.editedBy) ?? e.editedBy) : undefined,
                      `commit ${e.commit.slice(0, 7)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  {e.reason ? <div>{t('s6.tc.reasonLine', { reason: e.reason })}</div> : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}

const readFilter = (params: URLSearchParams): TcFilter => {
  const kind = params.get('kind') ?? '';
  const run = params.get('run') ?? '';
  return {
    requirement: params.get('req') ?? '',
    kind: (TC_KINDS as readonly string[]).includes(kind) ? (kind as TcKind) : '',
    run: (TC_RUN_MODES as readonly string[]).includes(run) ? (run as TcRunMode) : '',
  };
};

export function TestCases() {
  const { t, i18n } = useTranslation();
  const { projectId = '', tc: selected } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const session = useSession();
  const data = useTestViews(projectId);
  const approval = useTcApproval(projectId);
  const commit = approval.data?.commit;
  const baselineQ = useBaselineCases(projectId, data.docs, commit);
  const baseline = baselineQ.cases;
  const roles = useS6Roles(projectId);
  const users = useUsers(projectId);
  const approve = useApproveTcs(projectId);
  const generate = useStartRun(projectId);
  const base = `/p/${enc(projectId)}`;
  const all = data.views ? allTestCases(data.views) : [];
  const edits = (approval.data?.expectedEdits ?? []) as readonly ExpectedEditView[];
  const states: ReadonlyMap<string, TcApprovalState> = approvalStates(
    all,
    approval.data ? baseline : undefined,
    edits,
  );
  const pending = all.filter((c) => states.get(c.code) !== 'approved').length;
  const error = data.error ?? approval.error ?? baselineQ.error;
  const state = error
    ? 'error'
    : !data.views || approval.data === undefined || (commit !== undefined && !baseline)
      ? 'loading'
      : all.length === 0
        ? 'empty'
        : 'default';
  const filter = readFilter(params);
  const shown = filterTestCases(all, filter);
  const picked = all.find((c) => c.code === selected) ?? shown[0];
  const names = new Map((users.data?.users ?? []).map((u) => [u.id, u.displayName]));
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === '') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const qs = params.toString() === '' ? '' : `?${params.toString()}`;
  const tcLink = (code: string) => `${s6Link(projectId, 'testCases')}/${enc(code)}${qs}`;
  const lockTitle = t('errors.ERR-PRJ-05.message');
  const lockedEdit = roles.canEdit === false;
  const lockedApprove = roles.canApprove === false;
  const approvedAt = approval.data
    ? new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(approval.data.approvedAt))
    : '';
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-58" state={state}>
        <PageHeader
          title={t('s6.tc.title')}
          sub={t('s6.tc.sub')}
          actions={
            <div className="row">
              {state === 'default' ? (
                pending > 0 ? (
                  <Badge tone="yellow">{t('s6.tc.pendingCount', { n: pending })}</Badge>
                ) : (
                  <Badge tone="green">{t('s6.tc.approval.approved')}</Badge>
                )
              ) : null}
              <Button
                variant="default"
                loading={generate.isPending}
                {...lockProps(lockedEdit, lockTitle)}
                onClick={() => {
                  if (lockedEdit) return;
                  generate.mutate(
                    { stage: 6, agentType: 'test-design' },
                    { onSuccess: (r) => void navigate(`${base}/runs/${enc(r.runId)}`) },
                  );
                }}
              >
                {t('s6.tc.generate')}
              </Button>
              <Button
                loading={approve.isPending}
                {...lockProps(lockedApprove, lockTitle)}
                onClick={() => {
                  if (lockedApprove || all.length === 0) return;
                  approve.mutate();
                }}
              >
                {t('s6.tc.approve')}
              </Button>
            </div>
          }
        />
        {lockedEdit || lockedApprove ? (
          <RoleNotice held={roles.held} needs={t('s6.tc.needs')} />
        ) : null}
        {generate.isError ? <WriteError error={generate.error} /> : null}
        {approve.isError ? <WriteError error={approve.error} /> : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              data.refetch();
              void approval.refetch();
              baselineQ.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s6.tc.emptyTitle')}
            action={
              <Button component={Link} to={s6Link(projectId, 'testPlan')}>
                {t('s6.tc.toPlan')}
              </Button>
            }
          >
            {t('s6.tc.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            {approval.data ? (
              <p className="dim" data-testid="approval-line">
                {t('s6.tc.approvedLine', {
                  who: names.get(approval.data.approvedBy) ?? approval.data.approvedBy,
                  when: approvedAt,
                  commit: approval.data.commit.slice(0, 7),
                })}
              </p>
            ) : (
              <p className="dim" data-testid="approval-line">
                {t('s6.tc.notApprovedLine')}
              </p>
            )}
            <div className="toolbar">
              <TextInput
                className="field"
                type="search"
                label={t('s6.tc.filterRequirement')}
                placeholder="FR-S4-09"
                value={filter.requirement}
                onChange={(e) => setParam('req', e.currentTarget.value)}
              />
              <NativeSelect
                className="field"
                label={t('s6.tc.colKind')}
                value={filter.kind}
                data={[
                  { value: '', label: t('s6.tc.all') },
                  ...TC_KINDS.map((k) => ({ value: k, label: t(`s6.tc.kind.${k}`) })),
                ]}
                onChange={(e) => setParam('kind', e.currentTarget.value)}
              />
              <NativeSelect
                className="field"
                label={t('s6.tc.colRun')}
                value={filter.run}
                data={[
                  { value: '', label: t('s6.tc.all') },
                  ...TC_RUN_MODES.map((k) => ({ value: k, label: t(`s6.tc.run.${k}`) })),
                ]}
                onChange={(e) => setParam('run', e.currentTarget.value)}
              />
            </div>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6.tc.list')}>
              <table className="tbl">
                <caption>{t('s6.tc.caption', { n: shown.length, total: all.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s6.tc.colCode')}</th>
                    <th scope="col">{t('s6.tc.expected')}</th>
                    <th scope="col">{t('s6.tc.colSources')}</th>
                    <th scope="col">{t('s6.tc.colKind')}</th>
                    <th scope="col">{t('s6.tc.colRun')}</th>
                    <th scope="col">{t('s6.tc.colPriority')}</th>
                    <th scope="col">{t('s6.tc.colApproval')}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => {
                    const st = states.get(c.code) ?? 'pending';
                    return (
                      <tr
                        key={c.code}
                        data-tc={c.code}
                        aria-current={c.code === picked?.code ? 'true' : undefined}
                      >
                        <td>
                          <Link className="code" to={tcLink(c.code)}>
                            {c.code}
                          </Link>
                        </td>
                        <td>
                          <Multiline text={c.expected} />
                        </td>
                        <td>
                          <Codes text={c.sourcesText} base={base} />
                        </td>
                        <td>{c.kind ? t(`s6.tc.kind.${c.kind}`) : c.kindText}</td>
                        <td>{c.run ? t(`s6.tc.run.${c.run}`) : c.runText}</td>
                        <td>{c.priority ? t(`s6.tc.priority.${c.priority}`) : c.priorityText}</td>
                        <td>
                          <Badge tone={APPROVAL_TONE[st]}>{t(`s6.tc.approval.${st}`)}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {shown.length === 0 ? (
              <p className="dim" data-testid="filter-empty">
                {t('s6.tc.filterEmpty')}
              </p>
            ) : null}
            {picked ? (
              <TcDetail
                key={picked.code}
                tc={picked}
                view={data.views?.find((v) => v.document.docId === picked.docId)}
                approved={approval.data !== null}
                edits={edits}
                names={names}
                canEdit={roles.canEdit}
                projectId={projectId}
              />
            ) : null}
            <div className="row">
              <Button component={Link} variant="default" to={s6Link(projectId, 'coverage')}>
                {t('s6.tc.toCoverage')}
              </Button>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
