/**
 * SCR-71 Rollback (FR-S7-11; mục 5.5 của DDD-07; TSK-168). Mọi quyền xem; ghi biên bản diễn tập: người
 * ký giữ vai trò Vận hành của cổng 7 (mục 5.8).
 *
 * - Kế hoạch rollback là tài liệu `REL-RB` (template `rollback@1`) do tác tử `compose` soạn; màn hình
 *   mở tài liệu và đọc thời gian dự kiến ở mục "Thời gian dự kiến".
 * - Biểu mẫu biên bản diễn tập gửi `addRollbackDrill`; môi trường production không chọn được (máy chủ
 *   cũng từ chối).
 * - Lịch sử diễn tập: thời lượng thực tế đặt cạnh thời gian dự kiến của kế hoạch.
 */
import { Button, NativeSelect, NumberInput, Radio, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useDocument, useDocuments, useSession, useUsers } from '../../api/endpoints.js';
import {
  useAddRollbackDrill,
  useEnvironments,
  useReleases,
  useRollbackDrills,
} from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import {
  BUILD,
  dateText,
  defaultRelease,
  plannedMinutes,
  s7Link,
  todayLocal,
} from './golive-text.js';
import { useS7Roles } from './GoLiveParts.js';
import { RELEASE_DOCS } from './s7-text.js';

const enc = encodeURIComponent;

/** Thời gian dự kiến (phút) đọc từ kế hoạch rollback đã có. */
function usePlannedMinutes(projectId: string, docId: string | undefined): number | undefined {
  const doc = useDocument(
    projectId,
    docId ?? RELEASE_DOCS.rollback,
    undefined,
    docId !== undefined,
  );
  return docId && doc.data ? plannedMinutes(doc.data.source) : undefined;
}

function DrillForm({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const session = useSession();
  const users = useUsers(projectId);
  const envs = useEnvironments(projectId);
  const releases = useReleases(projectId);
  const add = useAddRollbackDrill(projectId);
  const usable = (envs.data ?? []).filter((e) => !e.isProduction);
  const me = session.data?.user;
  const [build, setBuild] = useState<string | undefined>(undefined);
  const [env, setEnv] = useState('');
  const [performer, setPerformer] = useState<string | undefined>(undefined);
  const [date, setDate] = useState(todayLocal());
  const [minutes, setMinutes] = useState<number | string>('');
  const [passed, setPassed] = useState('');
  const [tried, setTried] = useState(false);
  const buildValue = build ?? defaultRelease(releases.data ?? [])?.build ?? '';
  const environment = env || (usable[0]?.name ?? '');
  const people = users.data?.users ?? [];
  const performedBy = performer ?? me?.displayName ?? me?.id ?? '';
  const n = typeof minutes === 'number' ? minutes : Number.NaN;
  const errors = {
    build: BUILD.test(buildValue.trim()) ? undefined : t('s7.perf.buildError'),
    environment: environment === '' ? t('s7.drills.environmentRequired') : undefined,
    performedBy: performedBy.trim() === '' ? t('s7.drills.performerRequired') : undefined,
    date: !/^\d{4}-\d{2}-\d{2}$/.test(date)
      ? t('s7.drills.dateRequired')
      : date > todayLocal()
        ? t('s7.drills.dateFuture')
        : undefined,
    minutes: Number.isInteger(n) && n > 0 ? undefined : t('s7.drills.minutesError'),
    passed: passed === '' ? t('s7.drills.resultRequired') : undefined,
  };
  const ok = Object.values(errors).every((e) => e === undefined);
  const show = (e: string | undefined) => (tried ? e : undefined);
  return (
    <section className="card" aria-labelledby="drill-form-h">
      <div className="card-h">
        <h2 id="drill-form-h">{t('s7.drills.formTitle')}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!ok) return;
            add.mutate(
              {
                build: buildValue.trim(),
                environment,
                performedBy: performedBy.trim(),
                date,
                actualMinutes: n,
                passed: passed === 'pass',
              },
              {
                onSuccess: () => {
                  setTried(false);
                  setMinutes('');
                  setPassed('');
                },
              },
            );
          }}
        >
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s7.perf.build')}
              description={t('s7.drills.buildHint')}
              withAsterisk
              value={buildValue}
              error={show(errors.build)}
              onChange={(e) => setBuild(e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('s7.drills.environment')}
              description={t('s7.drills.environmentHint')}
              withAsterisk
              value={environment}
              error={show(errors.environment)}
              data={
                usable.length > 0
                  ? usable.map((e) => ({ value: e.name, label: e.name }))
                  : [{ value: '', label: t('s7.perf.noEnvironment') }]
              }
              onChange={(e) => setEnv(e.currentTarget.value)}
            />
            {people.length > 0 ? (
              <NativeSelect
                className="field"
                label={t('s7.drills.performedBy')}
                withAsterisk
                value={performedBy}
                data={[
                  ...(people.some((u) => u.displayName === performedBy)
                    ? []
                    : [{ value: performedBy, label: performedBy || '—' }]),
                  ...people.map((u) => ({ value: u.displayName, label: u.displayName })),
                ]}
                onChange={(e) => setPerformer(e.currentTarget.value)}
              />
            ) : (
              <TextInput
                className="field"
                label={t('s7.drills.performedBy')}
                withAsterisk
                maxLength={150}
                value={performedBy}
                error={show(errors.performedBy)}
                onChange={(e) => setPerformer(e.currentTarget.value)}
              />
            )}
          </div>
          <div className="row wrap">
            <TextInput
              className="field"
              type="date"
              label={t('s7.drills.date')}
              withAsterisk
              max={todayLocal()}
              value={date}
              error={show(errors.date)}
              onChange={(e) => setDate(e.currentTarget.value)}
            />
            <NumberInput
              className="field"
              label={t('s7.drills.actual')}
              description={t('s7.drills.actualHint')}
              withAsterisk
              min={1}
              allowDecimal={false}
              allowNegative={false}
              value={minutes}
              error={show(errors.minutes)}
              onChange={setMinutes}
            />
          </div>
          <Radio.Group
            label={t('s7.drills.result')}
            withAsterisk
            value={passed}
            error={show(errors.passed)}
            onChange={setPassed}
          >
            <div className="row">
              <Radio value="pass" label={t('s7.perf.pass')} />
              <Radio value="fail" label={t('s7.perf.fail')} />
            </div>
          </Radio.Group>
          <div className="row">
            <Button type="submit" loading={add.isPending}>
              {t('s7.drills.save')}
            </Button>
          </div>
          {add.isError ? <ErrorAlert error={add.error} /> : null}
          {add.isSuccess ? (
            <div className="alert t-green" role="status">
              {t('s7.drills.saved')}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

export function Rollback() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS7Roles(projectId);
  const drills = useRollbackDrills(projectId);
  const docs = useDocuments(projectId, 7);
  const plan = docs.data?.find((d) => d.docId === RELEASE_DOCS.rollback);
  const planned = usePlannedMinutes(projectId, plan?.docId);
  const list = [...(drills.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const state = drills.isError
    ? 'error'
    : drills.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const base = `/p/${enc(projectId)}`;
  const minutesText = (n: number) => t('s7.drills.minutes', { n });
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-71" state={state}>
        <PageHeader
          title={t('s7.drills.title')}
          sub={t('s7.drills.sub')}
          actions={
            <Button component={Link} variant="default" to={s7Link(projectId, 'checklist')}>
              {t('s7.drills.toChecklist')}
            </Button>
          }
        />
        {roles.canOperate === false ? (
          <RoleNotice held={roles.held} needs={roles.operationsNeeds} />
        ) : null}
        {state === 'error' ? <ErrorAlert error={drills.error} onRetry={drills.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state !== 'loading' && state !== 'error' ? (
          <section className="card" aria-labelledby="rb-plan-h">
            <div className="card-h">
              <h2 id="rb-plan-h">{t('s7.drills.planTitle')}</h2>
            </div>
            <div className="card-b stack">
              {plan ? (
                <>
                  <div className="row wrap">
                    <Button
                      component={Link}
                      variant="default"
                      to={`${base}/doc/${enc(plan.docId)}`}
                    >
                      {t('s7.infra.open', { id: plan.docId, version: plan.version })}
                    </Button>
                  </div>
                  <dl className="kv">
                    <dt>{t('s7.drills.planned')}</dt>
                    <dd data-testid="planned">
                      {planned === undefined ? t('s7.drills.plannedUnknown') : minutesText(planned)}
                    </dd>
                  </dl>
                </>
              ) : (
                <>
                  <p data-testid="plan-none">{t('s7.drills.noPlan')}</p>
                  <div className="row">
                    <Button
                      component={Link}
                      variant="subtle"
                      to={s7Link(projectId, 'environments')}
                    >
                      {t('s7.pipeline.toInfra')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </section>
        ) : null}
        {(state === 'default' || state === 'empty') && roles.canOperate !== false ? (
          <DrillForm projectId={projectId} />
        ) : null}
        {state === 'empty' ? (
          <EmptyState title={t('s7.drills.emptyTitle')}>{t('s7.drills.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' ? (
          <section className="card" aria-labelledby="drills-h">
            <div className="card-h">
              <h2 id="drills-h">{t('s7.drills.history')}</h2>
            </div>
            <div className="card-b">
              <table className="tbl" data-testid="drills">
                <caption>{t('s7.drills.caption', { n: list.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s7.drills.date')}</th>
                    <th scope="col">{t('s7.perf.buildCol')}</th>
                    <th scope="col">{t('s7.drills.environment')}</th>
                    <th scope="col">{t('s7.drills.performedBy')}</th>
                    <th scope="col">{t('s7.drills.actual')}</th>
                    <th scope="col">{t('s7.drills.result')}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((d, i) => (
                    <tr key={`${d.date}-${d.build}-${String(i)}`}>
                      <td>{dateText(d.date)}</td>
                      <td className="mono">{d.build}</td>
                      <td>{d.environment}</td>
                      <td>{d.performedBy}</td>
                      <td data-testid="actual">
                        {minutesText(d.actualMinutes)}
                        {planned === undefined ? null : (
                          <span className="dim"> {t('s7.drills.vsPlanned', { n: planned })}</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={d.passed ? 'green' : 'red'}>
                          {d.passed ? t('s7.perf.pass') : t('s7.perf.fail')}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </Screen>
    </AppShell>
  );
}
