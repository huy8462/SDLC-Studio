/**
 * SCR-67 Hiệu năng theo NFR (FR-S7-04, FR-S7-05, FR-S7-17, FR-S7-18, BR-S7-23; mục 5.2 của DDD-07;
 * TSK-162). Mọi quyền xem; "Chạy kiểm thử hiệu năng" cần Người soạn.
 *
 * Mỗi kịch bản tải của `docs/RELEASE/perf/scenarios.yaml` một dòng: NFR, kịch bản, ngưỡng, giá trị đo
 * gần nhất, đạt hay không, bản build và cấu hình môi trường lúc đo. Dòng không đạt có "Tạo DEF" (mở
 * biểu mẫu SCR-62 với nguồn hiệu năng và mã NFR điền sẵn) và "Tạo CR" (đổi ngưỡng qua SCR-16). Lần chạy
 * là việc nền (API-11): chọn bản build và môi trường không phải production. Đầu trang có liên kết sang
 * SCR-68 (văn bản cho phép pentest, TSK-168).
 */
import { Button, NativeSelect, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession, useUsers } from '../../api/endpoints.js';
import { useEnvironments, usePerfResults, usePerfScenarios, useRunPerfTest } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import {
  decimalText,
  perfCrHref,
  perfDefectHref,
  perfRows,
  perfSummary,
  thresholdText,
} from './s7-text.js';

/** Mã bản build (cùng mẫu với máy chủ). */
const BUILD = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

function RunForm({
  projectId,
  onClose,
}: {
  readonly projectId: string;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const envs = useEnvironments(projectId);
  const [progress, setProgress] = useState('');
  const run = useRunPerfTest(projectId, setProgress);
  const usable = (envs.data ?? []).filter((e) => !e.isProduction && e.address !== undefined);
  const [build, setBuild] = useState('');
  const [env, setEnv] = useState('');
  const [tried, setTried] = useState(false);
  const environment = env || (usable[0]?.name ?? '');
  const buildOk = BUILD.test(build.trim());
  return (
    <section className="card" aria-label={t('s7.perf.form')}>
      <div className="card-b">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!buildOk || environment === '') return;
            setProgress('');
            run.mutate({ build: build.trim(), environment });
          }}
        >
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s7.perf.build')}
              description={t('s7.perf.buildHint')}
              withAsterisk
              value={build}
              error={tried && !buildOk ? t('s7.perf.buildError') : undefined}
              onChange={(e) => setBuild(e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('s7.perf.environment')}
              description={t('s7.perf.environmentHint')}
              value={environment}
              data={
                usable.length > 0
                  ? usable.map((e) => ({ value: e.name, label: e.name }))
                  : [{ value: '', label: t('s7.perf.noEnvironment') }]
              }
              onChange={(e) => setEnv(e.currentTarget.value)}
            />
          </div>
          <div className="row">
            <Button type="submit" loading={run.isPending} disabled={usable.length === 0}>
              {t('s7.perf.start')}
            </Button>
            <Button variant="default" onClick={onClose} disabled={run.isPending}>
              {t('s7.perf.close')}
            </Button>
          </div>
          {run.isPending && progress ? (
            <p role="status" className="muted">
              {t('s7.perf.progress', { step: progress })}
            </p>
          ) : null}
          {run.isError ? <ErrorAlert error={run.error} /> : null}
          {run.isSuccess ? (
            <div className="alert t-green" role="status">
              {t('s7.perf.done', { n: run.data.length })}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

export function Performance() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const users = useUsers(projectId);
  const scenarios = usePerfScenarios(projectId);
  const results = usePerfResults(projectId);
  const [running, setRunning] = useState(false);
  const me = session.data?.user?.id;
  const mine = users.data?.roles.find((r) => r.userId === me);
  const canEdit =
    users.isSuccess && me !== undefined ? (mine?.permissions ?? []).includes('author') : undefined;
  const held = [
    ...(mine?.permissions ?? []).map((p) => t(`permission.${p}`)),
    ...(mine?.signRoles ?? []),
  ];
  const error = scenarios.error ?? results.error;
  const rows = scenarios.data && results.data ? perfRows(scenarios.data, results.data) : undefined;
  const state = error ? 'error' : !rows ? 'loading' : rows.length === 0 ? 'empty' : 'default';
  const summary = rows ? perfSummary(rows) : undefined;
  const lang = i18n.language;
  const when = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-67" state={state}>
        <PageHeader
          title={t('s7.perf.title')}
          sub={t('s7.perf.sub')}
          actions={
            <>
              <Button
                disabled={canEdit !== true || running || state === 'loading' || state === 'empty'}
                onClick={() => setRunning(true)}
              >
                {t('s7.perf.run')}
              </Button>
              <Button
                component={Link}
                variant="default"
                to={`/p/${encodeURIComponent(projectId)}/stage/7/permits`}
              >
                {t('s7.perf.toPermits')}
              </Button>
            </>
          }
        />
        {canEdit === false ? <RoleNotice held={held} needs={t('s7.env.needs')} /> : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void scenarios.refetch();
              void results.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s7.perf.emptyTitle')}
            action={
              <Button
                component={Link}
                to={`/p/${encodeURIComponent(projectId)}/stage/7/environments`}
              >
                {t('s7.pipeline.toInfra')}
              </Button>
            }
          >
            {t('s7.perf.emptyBody')}
          </EmptyState>
        ) : null}
        {running ? <RunForm projectId={projectId} onClose={() => setRunning(false)} /> : null}
        {state === 'default' && rows && summary ? (
          <div className="stack">
            <div className="grid">
              <div className="stat" data-testid="stat-nfrs">
                <span className="l">{t('s7.perf.statNfrs')}</span>
                <span className="v">{summary.nfrs}</span>
              </div>
              <div className="stat" data-testid="stat-passed">
                <span className="l">{t('s7.perf.statPassed')}</span>
                <span className="v">
                  {summary.passed} / {summary.measured}
                </span>
              </div>
              <div className="stat" data-testid="stat-last">
                <span className="l">{t('s7.perf.statLast')}</span>
                <span className="v">{summary.last ? when(summary.last.at) : '—'}</span>
                {summary.last ? (
                  <span className="h">{t('s7.perf.buildOf', { build: summary.last.build })}</span>
                ) : null}
              </div>
            </div>
            <section className="card" aria-label={t('s7.perf.list')}>
              <div className="card-b">
                <table className="tbl">
                  <caption>{t('s7.perf.caption', { n: rows.length })}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('s7.perf.nfr')}</th>
                      <th scope="col">{t('s7.perf.scenario')}</th>
                      <th scope="col">{t('s7.perf.threshold')}</th>
                      <th scope="col">{t('s7.perf.measured')}</th>
                      <th scope="col">{t('s7.perf.result')}</th>
                      <th scope="col">{t('s7.perf.buildCol')}</th>
                      <th scope="col">{t('s7.perf.sizing')}</th>
                      <th scope="col">{t('s7.perf.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const m = r.latest;
                      const unit = r.scenario?.unit ?? '';
                      const limit = r.scenario ?? m;
                      return (
                        <tr key={r.nfr} data-nfr={r.nfr}>
                          <td className="mono">{r.nfr}</td>
                          <td className="mono">{r.scenario?.script ?? m?.scenario ?? '—'}</td>
                          <td>
                            {limit
                              ? thresholdText({
                                  metric: limit.metric,
                                  comparator: limit.comparator,
                                  threshold: decimalText(limit.threshold, lang),
                                  unit,
                                })
                              : '—'}
                          </td>
                          <td>
                            {m ? `${decimalText(m.measured, lang)}${unit ? ` ${unit}` : ''}` : '—'}
                          </td>
                          <td>
                            {m ? (
                              <Badge tone={m.passed ? 'green' : 'red'}>
                                {m.passed ? t('s7.perf.pass') : t('s7.perf.fail')}
                              </Badge>
                            ) : (
                              <Badge tone="gray">{t('s7.perf.notRun')}</Badge>
                            )}
                          </td>
                          <td className="mono">{m?.build ?? '—'}</td>
                          <td>{m ? `${m.environment}${m.sizing ? ` (${m.sizing})` : ''}` : '—'}</td>
                          <td>
                            {m && !m.passed ? (
                              <div className="row">
                                <Link
                                  to={perfDefectHref(projectId, m)}
                                  aria-label={t('s7.perf.defNamed', { nfr: r.nfr })}
                                >
                                  {t('s7.perf.createDef')}
                                </Link>
                                <Link
                                  to={perfCrHref(
                                    projectId,
                                    m,
                                    t('s7.perf.crTitle', { nfr: r.nfr }),
                                  )}
                                  aria-label={t('s7.perf.crNamed', { nfr: r.nfr })}
                                >
                                  {t('s7.perf.createCr')}
                                </Link>
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
