/**
 * SCR-74 Tài liệu vận hành (FR-S8-01, FR-S8-02, FR-S8-14; mục 5.1 của DDD-08; TSK-175). Mọi quyền xem;
 * sửa: Người soạn, trên trình soạn tài liệu (SCR-07).
 *
 * Mục lục theo 8 mục cố định của template `ops@1`, mỗi mục OPS một dòng: loại (thao tác, tham khảo), số
 * bước, số bước quay lui, CMP, cảnh báo, trạng thái chạy thử (BR-S8-21). Dưới đó là kết quả
 * `checkOpsDocs` (CHK-S8, ERR-S8-06 khi tài liệu có chuỗi giống bí mật).
 */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useOpsCheck, useOpsItems, type OpsItem, type S8Violation } from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { violationHref } from '../GateChecks.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { DocButtons, useS8Roles } from './S8Parts.js';
import { notValidTrials, opsParts, s8Link, TRIAL_TONE } from './s8-text.js';

const enc = encodeURIComponent;

/** Nhãn trạng thái chạy thử của một mục OPS; mục tham khảo không cần chạy thử. */
export function TrialBadge({ item }: { readonly item: Pick<OpsItem, 'kind' | 'trialState'> }) {
  const { t } = useTranslation();
  if (item.kind === 'reference') return <Badge tone="gray">{t('s8.trial.notNeeded')}</Badge>;
  const s = item.trialState ?? 'not_run';
  return <Badge tone={TRIAL_TONE[s]}>{t(`s8.trial.state.${s}`)}</Badge>;
}

/** Bảng vi phạm của một lần kiểm (dùng cho SCR-74 và SCR-77). */
export function ViolationTable({
  projectId,
  violations,
  caption,
}: {
  readonly projectId: string;
  readonly violations: readonly S8Violation[];
  readonly caption: string;
}) {
  const { t } = useTranslation();
  const base = `/p/${enc(projectId)}`;
  return (
    <table className="tbl" data-testid="violations">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t('s8.ops.check')}</th>
          <th scope="col">{t('s8.ops.code')}</th>
          <th scope="col">{t('s8.ops.message')}</th>
          <th scope="col">{t('s8.ops.where')}</th>
        </tr>
      </thead>
      <tbody>
        {violations.map((v, i) => (
          <tr key={`${v.check ?? ''}-${v.code ?? ''}-${String(i)}`}>
            <td className="mono">{v.check ?? '—'}</td>
            <td className="mono">{v.code ?? '—'}</td>
            <td>{v.message}</td>
            <td>
              {v.docId ? (
                <Link to={violationHref(base, v.docId, v.sectionId)}>
                  {v.docId}
                  {v.line === undefined ? '' : ` · ${t('checks.line', { line: v.line })}`}
                </Link>
              ) : (
                '—'
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Checks({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const check = useOpsCheck(projectId);
  return (
    <section className="card" aria-labelledby="ops-check-h">
      <div className="card-h">
        <h2 id="ops-check-h">{t('s8.ops.checkTitle')}</h2>
      </div>
      <div className="card-b">
        {check.isPending ? <LoadingBlock rows={2} /> : null}
        {check.isError ? <ErrorAlert error={check.error} onRetry={check.refetch} /> : null}
        {check.data && check.data.violations.length === 0 ? (
          <p className="muted" data-testid="no-violations">
            {t('s8.ops.noViolations')}
          </p>
        ) : null}
        {check.data && check.data.violations.length > 0 ? (
          <ViolationTable
            projectId={projectId}
            violations={check.data.violations}
            caption={t('s8.ops.violationsCaption', { n: check.data.violations.length })}
          />
        ) : null}
      </div>
    </section>
  );
}

export function OpsDocs() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const items = useOpsItems(projectId);
  const list = items.data ?? [];
  const state = items.isError
    ? 'error'
    : items.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const operations = list.filter((i) => i.kind === 'operation');
  const pending = notValidTrials(list);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-74" state={state}>
        <PageHeader
          title={t('s8.ops.title')}
          sub={t('s8.ops.sub')}
          actions={
            <>
              <DocButtons projectId={projectId} type="OPS" />
              <Button component={Link} variant="default" to={s8Link(projectId, 'alerts')}>
                {t('s8.ops.toAlerts')}
              </Button>
              <Button component={Link} variant="default" to={s8Link(projectId, 'trials')}>
                {t('s8.ops.toTrials')}
              </Button>
            </>
          }
        />
        {roles.canEdit === false ? <RoleNotice held={roles.held} needs={roles.editNeeds} /> : null}
        {state === 'error' ? <ErrorAlert error={items.error} onRetry={items.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={5} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s8.ops.emptyTitle')}
            action={
              <Button component={Link} to={`/p/${enc(projectId)}/stage/8`}>
                {t('s8.toWorkspace')}
              </Button>
            }
          >
            {t('s8.ops.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid">
              <div className="stat" data-testid="stat-items">
                <span className="l">{t('s8.ops.statItems')}</span>
                <span className="v">{list.length}</span>
                <span className="h">{t('s8.ops.statOperations', { n: operations.length })}</span>
              </div>
              <div className="stat" data-testid="stat-trials">
                <span className="l">{t('s8.ops.statTrials')}</span>
                <span className="v">
                  {operations.length - pending.length} / {operations.length}
                </span>
              </div>
            </div>
            <p className="muted">{t('s8.ops.editHint')}</p>
            {opsParts(list).map((part, pi) => (
              <section
                key={part.title || '-'}
                className="card"
                aria-labelledby={`ops-part-${String(pi)}`}
              >
                <div className="card-h">
                  <h2 id={`ops-part-${String(pi)}`}>{part.title || t('s8.ops.noPart')}</h2>
                </div>
                <div className="card-b">
                  <table className="tbl">
                    <caption className="vh">
                      {t('s8.ops.caption', { part: part.title || t('s8.ops.noPart') })}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('s8.ops.item')}</th>
                        <th scope="col">{t('s8.ops.name')}</th>
                        <th scope="col">{t('s8.ops.kind')}</th>
                        <th scope="col">{t('s8.ops.steps')}</th>
                        <th scope="col">{t('s8.ops.rollback')}</th>
                        <th scope="col">{t('s8.ops.cmps')}</th>
                        <th scope="col">{t('s8.ops.alerts')}</th>
                        <th scope="col">{t('s8.ops.trial')}</th>
                        <th scope="col">{t('s8.ops.location')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {part.items.map((i) => (
                        <tr key={i.code} data-ops={i.code}>
                          <td className="mono">
                            <Link to={`/p/${enc(projectId)}/trace/codes/${enc(i.code)}`}>
                              {i.code}
                            </Link>
                          </td>
                          <td>{i.title}</td>
                          <td>
                            <Badge tone={i.kind === 'operation' ? 'blue' : 'gray'} plain>
                              {t(`s8.ops.kinds.${i.kind}`)}
                            </Badge>
                          </td>
                          <td data-testid="steps">{i.steps.length}</td>
                          <td data-testid="rollback">{i.rollback.length}</td>
                          <td className="mono">{i.cmps.length > 0 ? i.cmps.join(', ') : '—'}</td>
                          <td>{i.alerts.length > 0 ? i.alerts.join('; ') : '—'}</td>
                          <td>
                            <TrialBadge item={i} />
                          </td>
                          <td className="mono dim">
                            {i.file}:{i.line}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
            <Checks projectId={projectId} />
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
