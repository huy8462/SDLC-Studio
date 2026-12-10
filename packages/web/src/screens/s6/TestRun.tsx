/**
 * SCR-60 Đợt chạy SIT (FR-S6-08, FR-S6-15, BR-S6-24; mục 5.4 của DDD-06; TSK-139). Chạy: Người soạn.
 *
 * Chọn bản build và môi trường rồi "Bắt đầu đợt chạy" (`startTestRun`, việc nền: TC tự động chạy
 * ngay, TC thủ công chờ nhập). Môi trường chọn từ danh sách `listEnvironments` (môi trường có địa chỉ,
 * khai báo trên SCR-65; TSK-145); máy chủ kiểm môi trường có trong `environments.yaml`. Đường dẫn `/stage/6/runs/:seq` mở một đợt; không có số thì mở đợt mới nhất.
 *
 * Tóm tắt đợt: tỷ lệ đạt (cắt một chữ số), Không đạt, Chờ nhập thủ công, Không ổn định. Bảng theo TC
 * có liên kết "Nhập kết quả" (SCR-61) cho TC thủ công và "Ghi DEF" (SCR-62) cho TC không đạt; bảng
 * theo mã yêu cầu lấy cột Yêu cầu nguồn của bảng TC. Bằng chứng là liên kết tải về (`downloadEvidence`,
 * TSK-146).
 */
import { Button, NativeSelect, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useStartTestRun, useTestRuns, type TestRun as Run } from '../../api/s6.js';
import { useEnvironments } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { formatPercent } from '../../lib/format.js';
import {
  buildOutcomes,
  byRequirement,
  latestRun,
  newDefectQuery,
  runSummary,
  usedValues,
  type TcBuildOutcome,
} from './exec-text.js';
import { EvidenceLinks } from './Evidence.js';
import { allTestCases } from './s6-text.js';
import { RoleNotice, s6Link, useS6Roles, useTestViews } from './TestPlan.js';

const enc = encodeURIComponent;
const BUILD = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export const OUTCOME_TONE: Readonly<Record<TcBuildOutcome, Tone>> = {
  pass: 'green',
  fail: 'red',
  flaky: 'yellow',
  not_run: 'gray',
};

/** Đường dẫn SCR-60 của một đợt. */
export const runLink = (projectId: string, seq: number) =>
  `${s6Link(projectId, 'testRuns')}/${seq}`;

function StartForm({
  projectId,
  runs,
  canRun,
}: {
  readonly projectId: string;
  readonly runs: readonly Run[];
  readonly canRun: boolean | undefined;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [progress, setProgress] = useState('');
  const start = useStartTestRun(projectId, setProgress);
  const builds = usedValues(runs, (r) => r.build);
  const [build, setBuild] = useState(builds[0] ?? '');
  const declared = useEnvironments(projectId);
  // Môi trường gọi được: có địa chỉ; môi trường của đợt gần nhất lên đầu.
  const last = usedValues(runs, (r) => r.environment);
  const envs = (declared.data ?? [])
    .filter((e) => e.address !== undefined)
    .map((e) => e.name)
    .sort((a, b) => Number(last.includes(b)) - Number(last.includes(a)));
  const [chosen, setEnvironment] = useState<string | undefined>(undefined);
  const environment = chosen ?? envs[0] ?? '';
  const buildBad = build.trim() !== '' && !BUILD.test(build.trim());
  const ready = BUILD.test(build.trim()) && environment.trim() !== '';
  // Bấm khi thiếu bản build hoặc môi trường: báo ERR-S6-01 tại trường, không gọi máy chủ (DEF-P4-023).
  const [tried, setTried] = useState(false);
  const missingText = `${t('s6x.run.needBuildEnv')} (ERR-S6-01)`;
  return (
    <section className="card" aria-label={t('s6x.run.start')}>
      <div className="card-b">
        <form
          className="row wrap"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ready) return setTried(true);
            setProgress('');
            start.mutate(
              { build: build.trim(), environment: environment.trim() },
              { onSuccess: (run) => void navigate(runLink(projectId, run.seq)) },
            );
          }}
        >
          <TextInput
            className="field"
            label={t('s6x.run.build')}
            withAsterisk
            placeholder="1.0.0-rc.2"
            list="s6-builds"
            value={build}
            onChange={(e) => {
              setBuild(e.currentTarget.value);
              setTried(false);
            }}
            error={
              buildBad
                ? t('s6x.run.buildError')
                : tried && build.trim() === ''
                  ? missingText
                  : undefined
            }
          />
          <datalist id="s6-builds">
            {builds.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
          <NativeSelect
            className="field"
            label={t('s6x.run.environment')}
            withAsterisk
            description={
              declared.isSuccess && envs.length === 0
                ? t('s6x.run.noEnvironment')
                : t('s6x.run.environmentHint')
            }
            data={envs}
            value={environment}
            error={tried && environment.trim() === '' ? missingText : undefined}
            onChange={(e) => setEnvironment(e.currentTarget.value)}
          />
          <Button type="submit" disabled={canRun === false} loading={start.isPending}>
            {t('s6x.run.start')}
          </Button>
        </form>
        {start.isPending && progress !== '' ? (
          <p className="dim" role="status">
            {progress}
          </p>
        ) : null}
        {start.isError ? <ErrorAlert error={start.error} /> : null}
      </div>
    </section>
  );
}

/**
 * Kết quả theo bản build đang chọn (FR-S6-21; DEF-P4-018): mọi TC của bảng TC với kết quả gộp trên
 * bản build đó; TC chưa chạy trên bản build là Chưa chạy.
 */
function BuildView({
  projectId,
  runs,
  tcs,
  build,
  onBuild,
}: {
  readonly projectId: string;
  readonly runs: readonly Run[];
  readonly tcs: readonly string[];
  readonly build: string;
  readonly onBuild: (build: string) => void;
}) {
  const { t } = useTranslation();
  const builds = usedValues(runs, (r) => r.build);
  const view = build !== '' ? buildOutcomes(runs, tcs, build) : undefined;
  return (
    <section className="card" aria-label={t('s6x.run.byBuild')}>
      <div className="card-b stack">
        <NativeSelect
          className="field"
          label={t('s6x.run.viewBuild')}
          value={build}
          onChange={(e) => onBuild(e.currentTarget.value)}
          data={[
            { value: '', label: t('s6x.run.viewBuildNone') },
            ...builds.map((b) => ({ value: b, label: b })),
          ]}
        />
        {view ? (
          <>
            <p className="dim" data-testid="build-counts">
              {t('s6x.run.buildCounts', { build, ...view.counts })}
            </p>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6x.run.byBuild')}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">TC</th>
                    <th scope="col">{t('s6x.run.colResult')}</th>
                  </tr>
                </thead>
                <tbody>
                  {view.rows.map((r) => (
                    <tr key={r.tc} data-build-tc={r.tc}>
                      <td>
                        <Link to={`${s6Link(projectId, 'testCases')}/${enc(r.tc)}`}>{r.tc}</Link>
                      </td>
                      <td>
                        <Badge tone={OUTCOME_TONE[r.outcome]}>
                          {t(`s6x.outcome.${r.outcome}`)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}

export function TestRun() {
  const { t, i18n } = useTranslation();
  const { projectId = '', seq: seqParam } = useParams();
  const session = useSession();
  const runs = useTestRuns(projectId);
  const [params, setParams] = useSearchParams();
  const roles = useS6Roles(projectId);
  const views = useTestViews(projectId);
  const list = runs.data ?? [];
  const seq = seqParam === undefined ? undefined : Number(seqParam);
  const run = seq === undefined ? latestRun(list) : list.find((r) => r.seq === seq);
  const state = runs.isError
    ? 'error'
    : runs.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const [tab, setTab] = useState<'tc' | 'req'>('tc');
  const summary = run ? runSummary(list, run) : undefined;
  const cases = views.views ? allTestCases(views.views) : [];
  const caseOf = new Map(cases.map((c) => [c.code, c]));
  const reqRows = summary ? byRequirement(summary.rows, cases) : [];
  const time = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-60" state={state}>
        <PageHeader title={t('s6x.run.title')} sub={t('s6x.run.sub')} />
        {roles.canEdit === false ? (
          <RoleNotice held={roles.held} needs={t('s6x.run.needs')} />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert error={runs.error} onRetry={() => void runs.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={6} /> : null}
        {state !== 'loading' && state !== 'error' ? (
          <StartForm projectId={projectId} runs={list} canRun={roles.canEdit} />
        ) : null}
        {state === 'empty' ? (
          <EmptyState title={t('s6x.run.emptyTitle')}>{t('s6x.run.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' && run === undefined ? (
          <EmptyState title={t('s6x.run.notFound', { seq: seqParam })}>
            <Link to={s6Link(projectId, 'testRuns')}>{t('s6x.run.toLatest')}</Link>
          </EmptyState>
        ) : null}
        {state === 'default' && run && summary ? (
          <div className="stack">
            <nav className="row wrap" aria-label={t('s6x.run.runs')}>
              {[...list]
                .sort((a, b) => b.seq - a.seq)
                .map((r) => (
                  <Link
                    key={r.seq}
                    className="btn sm"
                    to={runLink(projectId, r.seq)}
                    aria-current={r.seq === run.seq ? 'page' : undefined}
                  >
                    #{r.seq} · {r.build}
                  </Link>
                ))}
            </nav>
            <BuildView
              projectId={projectId}
              runs={list}
              tcs={cases.length > 0 ? cases.map((c) => c.code) : summary.rows.map((r) => r.tc)}
              build={params.get('build') ?? ''}
              onBuild={(b) => setParams(b ? { build: b } : {}, { replace: true })}
            />
            <section className="card" aria-label={t('s6x.run.summary')}>
              <div className="card-h">
                <h2>
                  {t('s6x.run.heading', {
                    seq: run.seq,
                    build: run.build,
                    environment: run.environment,
                  })}
                </h2>
                <Badge tone={run.endedAt ? 'green' : 'blue'}>
                  {run.endedAt ? t('s6x.run.ended') : t('s6x.run.running')}
                </Badge>
              </div>
              <div className="card-b">
                {run.stoppedBy ? (
                  // DEF-P4-019: đợt dừng vì môi trường mất kết nối (ERR-S6-07).
                  <p className="alert t-red" role="alert" data-testid="run-stopped">
                    {t(`errors.${run.stoppedBy}.message`, { defaultValue: run.stoppedBy })}
                    {'. '}
                    {t(`errors.${run.stoppedBy}.action`, { defaultValue: '' })}
                  </p>
                ) : null}
                <p className="dim">
                  {t('s6x.run.meta', {
                    by: run.runBy,
                    at: time(run.startedAt),
                    n: run.results.length,
                  })}
                </p>
                <div className="grid g4">
                  <div className="stat" data-testid="stat-rate">
                    <span className="l">{t('s6x.run.rate')}</span>
                    <span className="v">
                      {summary.rate === undefined
                        ? '—'
                        : formatPercent(summary.rate, i18n.language)}
                    </span>
                    <span className="dim">
                      {t('s6x.run.rateOf', { pass: summary.pass, n: summary.executed })}
                    </span>
                  </div>
                  <div className="stat" data-testid="stat-fail">
                    <span className="l">{t('s6x.outcome.fail')}</span>
                    <span className="v">{summary.fail}</span>
                  </div>
                  <div className="stat" data-testid="stat-pending">
                    <span className="l">{t('s6x.run.pending')}</span>
                    <span className="v">{summary.pending}</span>
                  </div>
                  <div className="stat" data-testid="stat-flaky">
                    <span className="l">{t('s6x.outcome.flaky')}</span>
                    <span className="v">{summary.flaky}</span>
                  </div>
                </div>
              </div>
            </section>
            <div className="tabs" role="tablist" aria-label={t('s6x.run.views')}>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'tc'}
                onClick={() => setTab('tc')}
              >
                {t('s6x.run.byTc')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'req'}
                onClick={() => setTab('req')}
              >
                {t('s6x.run.byReq')}
              </button>
            </div>
            {tab === 'tc' ? (
              <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6x.run.byTc')}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">TC</th>
                      <th scope="col">{t('s6x.run.colRequirement')}</th>
                      <th scope="col">{t('s6x.run.colMode')}</th>
                      <th scope="col">{t('s6x.run.colResult')}</th>
                      <th scope="col">{t('s6x.run.colEvidence')}</th>
                      <th scope="col">
                        <span className="vh">{t('s6x.run.colActions')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.rows.map((r) => {
                      const c = caseOf.get(r.tc);
                      return (
                        <tr
                          key={r.tc}
                          data-tc={r.tc}
                          className={r.outcome === 'fail' ? 'bad' : undefined}
                        >
                          <td>
                            <Link to={`${s6Link(projectId, 'testCases')}/${enc(r.tc)}`}>
                              {r.tc}
                            </Link>
                          </td>
                          <td>{c?.sources.join(', ') ?? ''}</td>
                          <td>{r.manual ? t('s6x.run.manual') : t('s6x.run.auto')}</td>
                          <td>
                            <Badge tone={r.pending ? 'yellow' : OUTCOME_TONE[r.outcome]}>
                              {r.pending
                                ? t('s6x.run.awaitingInput')
                                : t(`s6x.outcome.${r.outcome}`)}
                            </Badge>
                            {r.outcome === 'flaky' ? (
                              <span className="dim">
                                {' '}
                                {t('s6x.run.history', {
                                  n: r.history.length,
                                  list: r.history.map((o) => t(`s6x.outcome.${o}`)).join(', '),
                                })}
                              </span>
                            ) : null}
                          </td>
                          <td>
                            <EvidenceLinks projectId={projectId} paths={r.evidence} />
                          </td>
                          <td>
                            <div className="row">
                              {r.manual ? (
                                <Link
                                  className="btn sm"
                                  to={`${runLink(projectId, run.seq)}/results/${enc(r.tc)}`}
                                >
                                  {t('s6x.run.enterResult')}
                                </Link>
                              ) : null}
                              {r.outcome === 'fail' && r.def === undefined ? (
                                <Link
                                  className="btn sm"
                                  to={`${s6Link(projectId, 'defects')}${newDefectQuery({
                                    tc: r.tc,
                                    build: run.build,
                                    ...(c?.sources[0] ? { requirement: c.sources[0] } : {}),
                                    // Bước tái hiện là các bước của TC, kèm bằng chứng của
                                    // lần chạy, như liên kết của SCR-61 (BR-S6-02; DEF-P4-017).
                                    ...(c?.steps ? { reproSteps: c.steps } : {}),
                                    evidence: r.evidence,
                                    source: 'sit',
                                  })}`}
                                >
                                  {t('s6x.run.logDefect')}
                                </Link>
                              ) : null}
                              {r.def ? (
                                <Link to={`${s6Link(projectId, 'defects')}/${enc(r.def)}`}>
                                  {r.def}
                                </Link>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6x.run.byReq')}>
                {views.error ? <ErrorAlert error={views.error} onRetry={views.refetch} /> : null}
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">{t('s6x.run.colRequirement')}</th>
                      <th scope="col" className="num">
                        {t('s6x.run.colTcCount')}
                      </th>
                      <th scope="col" className="num">
                        {t('s6x.outcome.pass')}
                      </th>
                      <th scope="col" className="num">
                        {t('s6x.outcome.fail')}
                      </th>
                      <th scope="col">{t('s6x.run.colResult')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reqRows.map((r) => (
                      <tr key={r.code} data-code={r.code}>
                        <td>{r.code}</td>
                        <td className="num">{r.tcCount}</td>
                        <td className="num">{r.pass}</td>
                        <td className="num">{r.fail}</td>
                        <td>
                          <Badge tone={OUTCOME_TONE[r.outcome]}>
                            {t(`s6x.outcome.${r.outcome}`)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
