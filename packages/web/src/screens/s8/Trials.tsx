/**
 * SCR-76 Kết quả chạy thử runbook (FR-S8-04, FR-S8-15; BR-S8-21; mục 5.3 của DDD-08; TSK-175). Mọi
 * quyền xem; ghi kết quả: người ký giữ vai trò Vận hành của cổng 8 (mục 5.8).
 *
 * - Bảng hiệu lực: mỗi mục OPS loại thao tác một dòng, lần chạy thử mới nhất và hiệu lực theo
 *   `trialState` (còn hiệu lực chỉ khi Đạt và mã băm của mục chưa đổi).
 * - Biểu mẫu theo bảng trường SCR-76: môi trường production không chọn được (ERR-S8-02), Không đạt cần
 *   ghi chú. Người chạy là người đang đăng nhập (máy chủ ghi `runBy`, mã băm nội dung của mục).
 * - Lịch sử chạy thử (`listTrialRuns`, lọc theo mục OPS), bản ghi có mã băm khác mã băm hiện tại của mục
 *   được gắn cờ "Đã lệch mã băm".
 */
import { Button, NativeSelect, Radio, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useEnvironments, useReleases } from '../../api/s7.js';
import { useAddTrialRun, useOpsItems, useTrialRuns, type OpsItem } from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { BUILD, dateText, defaultRelease, todayLocal } from '../s7/golive-text.js';
import { TrialBadge } from './OpsDocs.js';
import { useS8Roles } from './S8Parts.js';
import { latestTrial, NOTE_MAX, notValidTrials, s8Link, trialHistory } from './s8-text.js';

function TrialForm({
  projectId,
  items,
  selected,
}: {
  readonly projectId: string;
  readonly items: readonly OpsItem[];
  readonly selected: string;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const envs = useEnvironments(projectId);
  const releases = useReleases(projectId);
  const add = useAddTrialRun(projectId);
  const usable = (envs.data ?? []).filter((e) => !e.isProduction);
  const me = session.data?.user;
  const [ops, setOps] = useState('');
  const [env, setEnv] = useState('');
  const [build, setBuild] = useState<string | undefined>(undefined);
  const [date, setDate] = useState(todayLocal());
  const [passed, setPassed] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const opsCode = items.some((i) => i.code === ops)
    ? ops
    : items.some((i) => i.code === selected)
      ? selected
      : (items[0]?.code ?? '');
  const environment = env || (usable[0]?.name ?? '');
  const buildValue = build ?? defaultRelease(releases.data ?? [])?.build ?? '';
  const errors = {
    ops: opsCode === '' ? t('s8.trials.opsRequired') : undefined,
    environment: environment === '' ? t('s8.trials.environmentRequired') : undefined,
    build: BUILD.test(buildValue.trim()) ? undefined : t('s8.trials.buildError'),
    date: !/^\d{4}-\d{2}-\d{2}$/.test(date)
      ? t('s8.trials.dateRequired')
      : date > todayLocal()
        ? t('s8.trials.dateFuture')
        : undefined,
    passed: passed === '' ? t('s8.trials.resultRequired') : undefined,
    note:
      passed === 'fail' && note.trim() === ''
        ? t('s8.trials.noteRequired')
        : note.length > NOTE_MAX
          ? t('s8.trials.noteTooLong')
          : undefined,
  };
  const ok = Object.values(errors).every((e) => e === undefined);
  const show = (e: string | undefined) => (tried ? e : undefined);
  return (
    <section className="card" aria-labelledby="trial-form-h">
      <div className="card-h">
        <h2 id="trial-form-h">{t('s8.trials.formTitle')}</h2>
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
                ops: opsCode,
                environment,
                build: buildValue.trim(),
                date,
                passed: passed === 'pass',
                ...(note.trim() ? { note: note.trim() } : {}),
              },
              {
                onSuccess: () => {
                  setTried(false);
                  setPassed('');
                  setNote('');
                },
              },
            );
          }}
        >
          <div className="row wrap">
            <NativeSelect
              className="field"
              label={t('s8.trials.ops')}
              withAsterisk
              value={opsCode}
              error={show(errors.ops)}
              data={
                items.length > 0
                  ? items.map((i) => ({ value: i.code, label: `${i.code} ${i.title}` }))
                  : [{ value: '', label: '—' }]
              }
              onChange={(e) => setOps(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s8.trials.runBy')}
              description={t('s8.trials.runByHint')}
              readOnly
              value={me?.displayName ?? me?.id ?? ''}
            />
            <TextInput
              className="field"
              type="date"
              label={t('s8.trials.date')}
              withAsterisk
              max={todayLocal()}
              value={date}
              error={show(errors.date)}
              onChange={(e) => setDate(e.currentTarget.value)}
            />
          </div>
          <div className="row wrap">
            <NativeSelect
              className="field"
              label={t('s8.trials.environment')}
              description={t('s8.trials.environmentHint')}
              withAsterisk
              value={environment}
              error={show(errors.environment)}
              data={
                usable.length > 0
                  ? usable.map((e) => ({ value: e.name, label: e.name }))
                  : [{ value: '', label: t('s8.trials.noEnvironment') }]
              }
              onChange={(e) => setEnv(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s8.trials.build')}
              description={t('s8.trials.buildHint')}
              withAsterisk
              value={buildValue}
              error={show(errors.build)}
              onChange={(e) => setBuild(e.currentTarget.value)}
            />
          </div>
          <Radio.Group
            label={t('s8.trials.result')}
            withAsterisk
            value={passed}
            error={show(errors.passed)}
            onChange={setPassed}
          >
            <div className="row">
              <Radio value="pass" label={t('s8.trials.pass')} />
              <Radio value="fail" label={t('s8.trials.fail')} />
            </div>
          </Radio.Group>
          <Textarea
            label={t('s8.trials.note')}
            description={t('s8.trials.noteHint')}
            withAsterisk={passed === 'fail'}
            autosize
            minRows={2}
            maxLength={NOTE_MAX}
            value={note}
            error={show(errors.note)}
            onChange={(e) => setNote(e.currentTarget.value)}
          />
          <div className="row">
            <Button type="submit" loading={add.isPending} disabled={envs.isPending}>
              {t('s8.trials.save')}
            </Button>
          </div>
          {add.isError ? <ErrorAlert error={add.error} /> : null}
          {add.isSuccess ? (
            <div className="alert t-green" role="status">
              {t('s8.trials.saved')}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

function History({ projectId, items }: { readonly projectId: string; readonly items: OpsItem[] }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('');
  const runs = useTrialRuns(projectId, filter);
  const list = trialHistory(runs.data ?? []);
  return (
    <section className="card" aria-labelledby="trial-history-h">
      <div className="card-h">
        <h2 id="trial-history-h">{t('s8.trials.history')}</h2>
      </div>
      <div className="card-b stack">
        <NativeSelect
          className="field"
          label={t('s8.trials.filter')}
          value={filter}
          data={[
            { value: '', label: t('s8.trials.allItems') },
            ...items.map((i) => ({ value: i.code, label: `${i.code} ${i.title}` })),
          ]}
          onChange={(e) => setFilter(e.currentTarget.value)}
        />
        {runs.isPending ? <LoadingBlock rows={3} /> : null}
        {runs.isError ? <ErrorAlert error={runs.error} onRetry={runs.refetch} /> : null}
        {runs.data && list.length === 0 ? <p className="muted">{t('s8.trials.noRuns')}</p> : null}
        {list.length > 0 ? (
          <table className="tbl" data-testid="trial-history">
            <caption>{t('s8.trials.historyCaption', { n: list.length })}</caption>
            <thead>
              <tr>
                <th scope="col">{t('s8.trials.ops')}</th>
                <th scope="col">{t('s8.trials.date')}</th>
                <th scope="col">{t('s8.trials.runBy')}</th>
                <th scope="col">{t('s8.trials.environment')}</th>
                <th scope="col">{t('s8.trials.build')}</th>
                <th scope="col">{t('s8.trials.result')}</th>
                <th scope="col">{t('s8.trials.note')}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r, i) => (
                <tr
                  key={`${r.ops}-${String(r.seq ?? i)}`}
                  data-run={`${r.ops}-${String(r.seq ?? i)}`}
                >
                  <td className="mono">{r.ops}</td>
                  <td>{dateText(r.date)}</td>
                  <td>{r.runBy}</td>
                  <td>{r.environment}</td>
                  <td className="mono">{r.build}</td>
                  <td>
                    <Badge tone={r.passed ? 'green' : 'red'}>
                      {r.passed ? t('s8.trials.pass') : t('s8.trials.fail')}
                    </Badge>
                    {r.stale ? (
                      <>
                        {' '}
                        <Badge tone="yellow" plain>
                          <span data-testid="stale" title={t('s8.trials.staleHint')}>
                            {t('s8.trials.stale')}
                          </span>
                        </Badge>
                      </>
                    ) : null}
                  </td>
                  <td>{r.note ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </section>
  );
}

export function Trials() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const [params] = useSearchParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const items = useOpsItems(projectId);
  const runs = useTrialRuns(projectId);
  const operations = (items.data ?? []).filter((i) => i.kind === 'operation');
  const error = items.error ?? runs.error;
  const state = error
    ? 'error'
    : items.data === undefined || runs.data === undefined
      ? 'loading'
      : operations.length === 0
        ? 'empty'
        : 'default';
  const pending = notValidTrials(operations);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-76" state={state}>
        <PageHeader
          title={t('s8.trials.title')}
          sub={t('s8.trials.sub')}
          actions={
            <Button component={Link} variant="default" to={s8Link(projectId, 'ops')}>
              {t('s8.toOps')}
            </Button>
          }
        />
        {roles.canOperate === false ? (
          <RoleNotice held={roles.held} needs={roles.operationsNeeds} />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void items.refetch();
              void runs.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s8.trials.emptyTitle')}
            action={
              <Button component={Link} to={s8Link(projectId, 'ops')}>
                {t('s8.toOps')}
              </Button>
            }
          >
            {t('s8.trials.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && runs.data ? (
          <div className="stack">
            {pending.length > 0 ? (
              <div className="alert t-yellow" role="status" data-testid="not-valid">
                {t('s8.trials.notValid', { n: pending.length })}
              </div>
            ) : null}
            <section className="card" aria-labelledby="trial-items-h">
              <div className="card-h">
                <h2 id="trial-items-h">{t('s8.trials.items')}</h2>
              </div>
              <div className="card-b">
                <table className="tbl">
                  <caption>{t('s8.trials.caption', { n: operations.length })}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('s8.trials.ops')}</th>
                      <th scope="col">{t('s8.ops.name')}</th>
                      <th scope="col">{t('s8.trials.last')}</th>
                      <th scope="col">{t('s8.trials.build')}</th>
                      <th scope="col">{t('s8.trials.result')}</th>
                      <th scope="col">{t('s8.trials.validity')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operations.map((i) => {
                      const last = latestTrial(runs.data, i.code);
                      return (
                        <tr key={i.code} data-ops={i.code}>
                          <td className="mono">{i.code}</td>
                          <td>{i.title}</td>
                          <td>{last ? dateText(last.date) : '—'}</td>
                          <td className="mono">{last?.build ?? '—'}</td>
                          <td>
                            {last ? (
                              <Badge tone={last.passed ? 'green' : 'red'}>
                                {last.passed ? t('s8.trials.pass') : t('s8.trials.fail')}
                              </Badge>
                            ) : (
                              <Badge tone="gray">{t('s8.trial.state.not_run')}</Badge>
                            )}
                          </td>
                          <td>
                            <TrialBadge item={i} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
            {roles.canOperate !== false ? (
              <TrialForm
                projectId={projectId}
                items={operations}
                selected={params.get('ops') ?? ''}
              />
            ) : null}
            <History projectId={projectId} items={operations} />
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
