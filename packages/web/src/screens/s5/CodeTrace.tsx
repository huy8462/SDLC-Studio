/**
 * SCR-55 Truy vết FR tới mã nguồn (FR-S5-12; mục 5.6 của DDD-05; TSK-132). Mỗi FR của pha: các TSK
 * (mở SCR-54), tệp mã nguồn đổi trong commit gộp của TSK Đã nhận, unit test có mã FR hoặc mã BR mà FR
 * liên kết xuống. FR chưa có TSK Đã nhận tô màu. Mở từ ma trận truy vết (SCR-13) hoặc từ SCR-54 với
 * `?fr=`: dòng của FR đó được đánh dấu và cuộn tới.
 */
import { NativeSelect } from '@mantine/core';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useProject, useSession } from '../../api/endpoints.js';
import { useCodeTrace } from '../../api/s5.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { taskLink } from './task-text.js';
import { STATUS_TONE } from './WorkPlan.js';
import './s5.css';

const PHASES = [0, 1, 2, 3, 4];

export function CodeTraceScreen() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const project = useProject(projectId);
  const asked = params.get('phase');
  const phase =
    asked !== null && /^[0-9]+$/.test(asked) ? Number(asked) : project.data?.currentPhase;
  const fr = params.get('fr') ?? undefined;
  const query = useCodeTrace(projectId, phase);
  const rows = query.data;
  const state = query.isError
    ? 'error'
    : rows === undefined
      ? 'loading'
      : rows.length === 0
        ? 'empty'
        : 'default';
  useEffect(() => {
    if (fr === undefined || rows === undefined) return;
    document
      .querySelector(`tr[data-fr="${CSS.escape(fr)}"]`)
      ?.scrollIntoView?.({ block: 'center' });
  }, [fr, rows]);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-55" state={state}>
        <PageHeader
          title={t('s5.trace.title')}
          sub={t('s5.trace.sub')}
          actions={
            <NativeSelect
              aria-label={t('s5.trace.phase')}
              data={PHASES.map((p) => ({
                value: String(p),
                label: t('s5.trace.phaseN', { n: p }),
              }))}
              value={phase === undefined ? '' : String(phase)}
              onChange={(e) => {
                const next = new URLSearchParams(params);
                next.set('phase', e.currentTarget.value);
                setParams(next);
              }}
            />
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={6} /> : null}
        {state === 'empty' ? <EmptyState title={t('s5.trace.empty')} /> : null}
        {state === 'default' && rows ? (
          <section className="card" aria-label={t('s5.trace.title')}>
            <div className="card-b flush tbl-wrap">
              <table className="tbl" data-testid="code-trace">
                <thead>
                  <tr>
                    <th scope="col">FR</th>
                    <th scope="col">TSK</th>
                    <th scope="col">{t('s5.trace.files')}</th>
                    <th scope="col">{t('s5.trace.tests')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.fr}
                      data-fr={r.fr}
                      className={r.accepted ? undefined : 'flag'}
                      aria-current={r.fr === fr ? 'true' : undefined}
                    >
                      <td>
                        <Link
                          className="code"
                          to={`/p/${encodeURIComponent(projectId)}/trace/codes/${encodeURIComponent(r.fr)}`}
                        >
                          {r.fr}
                        </Link>
                        {r.accepted ? null : (
                          <div>
                            <Badge tone="red">{t('s5.trace.notAccepted')}</Badge>
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="s5-files">
                          {r.tasks.map((x) => (
                            <span key={x.code}>
                              <Link className="code" to={taskLink(projectId, x.code)}>
                                {x.code}
                              </Link>{' '}
                              <Badge tone={STATUS_TONE[x.status]}>
                                {t(`s5.plan.status.${x.status}`)}
                              </Badge>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="s5-files">
                          {r.files.map((f) => (
                            <span key={f} className="code">
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="s5-files">
                          {r.tests.map((f) => (
                            <span key={f} className="code">
                              {f}
                            </span>
                          ))}
                        </div>
                        {/* Mỗi BR: unit test ghi mã BR (SRS-05 SCR-55; DEF-P4-058) */}
                        {(r.brs ?? []).length > 0 ? (
                          <ul className="s5-list dim" aria-label={t('s5.trace.byBr')}>
                            {(r.brs ?? []).map((b) => (
                              <li key={b.br} data-br={b.br}>
                                <span className="code">{b.br}</span>:{' '}
                                {b.tests.length > 0 ? b.tests.join(', ') : t('s5.trace.noBrTest')}
                              </li>
                            ))}
                          </ul>
                        ) : null}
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
