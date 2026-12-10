/**
 * SCR-22 Tiến độ tác tử (FR-AIC-06, FR-AIC-07; TSK-056).
 *
 * Thẻ trên cùng là lần chạy đang xem: lần chạy trong đường dẫn, nếu không có thì lần chạy đang chạy
 * mới nhất. Khi lần chạy còn chạy, sự kiện đến trực tiếp qua EventSource (`streamRunEvents`, nối lại
 * kèm `Last-Event-ID`) và có nút Dừng; các đơn vị đã commit hoặc bị loại lấy từ bản ghi (`getRun`).
 * Bảng dưới là các lần chạy của dự án (`listRuns`).
 */
import { Button } from '@mantine/core';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import {
  useRun,
  useRunEvents,
  useRuns,
  useSession,
  useStopRun,
  type AgentRun,
  type RunEvent,
  type RunOutcome,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import { formatTime } from '../components/GateTabs.js';
import { Badge, type Tone } from '../components/StatusBadge.js';

export const OUTCOME_TONE: Readonly<Record<RunOutcome, Tone>> = {
  running: 'violet',
  completed: 'green',
  stopped: 'gray',
  error: 'red',
};

const EVENT_TONE: Readonly<Record<RunEvent['kind'], string>> = {
  step: 't-blue',
  file_written: 't-blue',
  unit_committed: 't-green',
  unit_rejected: 't-red',
  usage: 't-gray',
  stalled: 't-yellow',
  ended: 't-gray',
};

/** Số phút giữa hai thời điểm, làm tròn xuống; thiếu thời điểm kết thúc thì tính tới `now`. */
export function minutesBetween(from: string, to: string | undefined, now: Date): number {
  const end = to === undefined ? now.getTime() : new Date(to).getTime();
  return Math.max(0, Math.floor((end - new Date(from).getTime()) / 60_000));
}

/** Lần chạy hiện ở thẻ trên cùng: theo đường dẫn, không có thì lần đang chạy mới nhất. */
export function pickRun(runs: readonly AgentRun[], runId: string | undefined): string | undefined {
  if (runId !== undefined && runId !== '') return runId;
  return runs.find((r) => r.outcome === 'running')?.runId;
}

/** Sự kiện đáng hiện trên dòng thời gian (bỏ `usage` vì chỉ là số token). */
export const visibleEvents = (events: readonly RunEvent[]): RunEvent[] =>
  events.filter((e) => e.kind !== 'usage');

function eventText(e: RunEvent, t: TFunction): string {
  const key = `runs.event.${e.kind}`;
  return e.message !== undefined && e.message !== ''
    ? t(key, { message: e.message })
    : t(`${key}Bare`, { defaultValue: t(key, { message: '' }) });
}

function hhmm(iso: string, lang: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

const agentLabel = (t: TFunction, agentType: string) =>
  t(`agentType.${agentType}`, { defaultValue: agentType });

function RunCard({ projectId, run }: { readonly projectId: string; readonly run: AgentRun }) {
  const { t, i18n } = useTranslation();
  const live = run.outcome === 'running';
  const events = visibleEvents(useRunEvents(projectId, run.runId, live));
  const stop = useStopRun(projectId);
  const committed = run.units.filter((u) => u.status === 'committed');
  return (
    <section className="card" data-testid="run-card" data-run={run.runId}>
      <div className="card-h">
        <h2>
          {t(live ? 'runs.runningTitle' : 'runs.runTitle', {
            agent: agentLabel(t, run.agentType),
            stage: run.stage,
          })}
        </h2>
        {live ? (
          <Button color="red" loading={stop.isPending} onClick={() => stop.mutate(run.runId)}>
            {t('runs.stop')}
          </Button>
        ) : null}
      </div>
      <div className="card-b">
        <div className="stack">
          {stop.isError ? <ErrorAlert error={stop.error} /> : null}
          <div className="row wrap">
            <Badge tone={OUTCOME_TONE[run.outcome]}>{t(`runs.outcome.${run.outcome}`)}</Badge>
            <span className="dim">
              {t('runs.meta', {
                start: hhmm(run.startedAt, i18n.language),
                model: run.model,
                minutes: minutesBetween(run.startedAt, run.endedAt, new Date()),
              })}
            </span>
            <span className="dim mono">{run.runId}</span>
          </div>
          {run.errorCode !== undefined ? (
            <div className="alert t-red" role="alert">
              <span className="a-t">{run.errorCode}</span>
              <span>{t(`errors.${run.errorCode}.message`, { defaultValue: '' })}</span>
            </div>
          ) : null}
          {live ? (
            events.length === 0 ? (
              <p className="dim">{t('runs.waiting')}</p>
            ) : (
              <ol className="tl" aria-label={t('runs.events')} aria-live="polite">
                {events.map((e) => (
                  <li key={e.seq} className={EVENT_TONE[e.kind]} data-kind={e.kind}>
                    <div>{eventText(e, t)}</div>
                    <div className="when">{hhmm(e.at, i18n.language)}</div>
                  </li>
                ))}
              </ol>
            )
          ) : null}
          {run.units.length > 0 ? (
            <ol className="tl" aria-label={t('runs.units')}>
              {run.units.map((u, i) => (
                <li
                  key={`${u.name}-${i}`}
                  className={u.status === 'committed' ? 't-green' : 't-red'}
                  data-unit={u.name}
                >
                  <div>
                    {u.name} ·{' '}
                    {u.status === 'committed' ? (
                      <>
                        <span className="code">
                          {t('runs.commit', { commit: (u.commit ?? '').slice(0, 7) })}
                        </span>
                        {/* DEF-P4-008: phần ngoài phạm vi đã bị loại, phần hợp lệ được commit. */}
                        {u.warning ? (
                          <span className="t-yellow" data-warning={u.warning}>
                            {' · '}
                            {t('runs.partial', { reason: u.warning })}{' '}
                            {t(`errors.${u.warning}.message`, { defaultValue: '' })}
                            {u.warningDetail ? (
                              <span className="mono"> ({u.warningDetail})</span>
                            ) : null}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span>
                        {t('runs.rejected', { reason: u.rejectReason ?? '' })}{' '}
                        {t(`errors.${u.rejectReason ?? ''}.message`, { defaultValue: '' })}
                        {u.rejectDetail ? <span className="mono"> ({u.rejectDetail})</span> : null}
                      </span>
                    )}
                  </div>
                  <div className="when mono">{u.files.join(', ')}</div>
                </li>
              ))}
            </ol>
          ) : live ? null : (
            <p className="dim">{t('runs.noUnits')}</p>
          )}
          {!live ? (
            <p className="dim">
              {t('runs.summary', {
                units: committed.length,
                input: run.inputTokens ?? 0,
                output: run.outputTokens ?? 0,
              })}
              {run.cost !== undefined ? ` · ${t('runs.cost', { cost: run.cost })}` : ''}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function RunsTable({ projectId, runs }: { readonly projectId: string; readonly runs: AgentRun[] }) {
  const { t, i18n } = useTranslation();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const now = new Date();
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('runs.history')}>
      <table className="tbl">
        <thead>
          <tr>
            <th scope="col">{t('runs.colRun')}</th>
            <th scope="col">{t('runs.colAgent')}</th>
            <th scope="col" className="num">
              {t('runs.colStage')}
            </th>
            <th scope="col">{t('runs.colStart')}</th>
            <th scope="col" className="num">
              {t('runs.colDuration')}
            </th>
            <th scope="col">{t('runs.colOutcome')}</th>
            <th scope="col" className="num">
              {t('runs.colCommits')}
            </th>
            <th scope="col" aria-label={t('runs.colAction')} />
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => (
            <tr key={r.runId} data-run={r.runId}>
              <td className="mono">
                <Link to={`${base}/runs/${encodeURIComponent(r.runId)}`}>{r.runId}</Link>
              </td>
              <td>{agentLabel(t, r.agentType)}</td>
              <td className="num">{r.stage}</td>
              <td className="nowrap">{formatTime(r.startedAt, i18n.language)}</td>
              <td className="num">
                {t('runs.minutes', { m: minutesBetween(r.startedAt, r.endedAt, now) })}
              </td>
              <td>
                <Badge tone={OUTCOME_TONE[r.outcome]}>{t(`runs.outcome.${r.outcome}`)}</Badge>
              </td>
              <td className="num">{r.units.filter((u) => u.status === 'committed').length}</td>
              <td>
                {r.agentType === 'review' ? (
                  <Link className="btn sm" to={`${base}/gate/${r.stage}/checks`}>
                    {t('runs.viewChecks')}
                  </Link>
                ) : (
                  <Link className="btn sm" to={`${base}/stage/${r.stage}`}>
                    {t('runs.viewStage')}
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SelectedRun({ projectId, runId }: { readonly projectId: string; readonly runId: string }) {
  const run = useRun(projectId, runId);
  return (
    <DataState query={run} loading={null}>
      {(r) => <RunCard key={r.runId} projectId={projectId} run={r} />}
    </DataState>
  );
}

export function AgentRuns() {
  const { t } = useTranslation();
  const { projectId = '', runId } = useParams();
  const session = useSession();
  const runs = useRuns(projectId);
  const selected = runs.data ? pickRun(runs.data, runId) : runId;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-22" state={dataStateOf(runs, (rs) => rs.length === 0)}>
        <PageHeader title={t('runs.title')} sub={t('runs.sub')} />
        <div className="stack">
          {selected !== undefined ? <SelectedRun projectId={projectId} runId={selected} /> : null}
          <section className="card">
            <div className="card-h">
              <h2>{t('runs.history')}</h2>
            </div>
            <div className="card-b flush">
              <DataState
                query={runs}
                isEmpty={(rs) => rs.length === 0}
                empty={<EmptyState title={t('runs.emptyTitle')}>{t('runs.emptyBody')}</EmptyState>}
              >
                {(rs) => <RunsTable projectId={projectId} runs={rs} />}
              </DataState>
            </div>
          </section>
        </div>
      </Screen>
    </AppShell>
  );
}
