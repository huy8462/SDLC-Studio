/**
 * SCR-52 Kết quả khả năng truy cập (FR-S4-08, BR-S4-24; mục 5.3 của DDD-04; TSK-104). Mọi quyền xem;
 * kiểm tra lại: Người soạn.
 *
 * Vi phạm của lần kiểm tra gần nhất (`listA11yViolations`), xem theo SCR hoặc theo mức. Mức `critical`
 * và `serious` của axe-core là "nghiêm trọng" (BR-S4-24): dòng tô đỏ và chặn cổng 4 (CHK-S4-06). Nút
 * "Kiểm tra lại" gọi `captureScreens` (chụp ảnh và kiểm tra khả năng truy cập cùng lần).
 */
import { Button } from '@mantine/core';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import type { ApiError, Ok } from '../../api/client.js';
import { useApi, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import {
  byScr,
  byState,
  designedRows,
  lockProps,
  s4Api,
  s4Keys,
  s4Path,
  S4RoleNotice,
  shortCommit,
  useS4Roles,
  useScreenDesigns,
  useStateLabel,
} from './Prototype.js';
import { CaptureError, useCapture } from './Screenshots.js';

export type A11yViolation = Ok<'listA11yViolations'>[number];
export type Impact = A11yViolation['impact'];

/** Mức từ cao xuống thấp. */
export const IMPACTS: readonly Impact[] = ['critical', 'serious', 'moderate', 'minor'];
export const IMPACT_TONE: Readonly<Record<Impact, Tone>> = {
  critical: 'red',
  serious: 'red',
  moderate: 'yellow',
  minor: 'gray',
};

/** Vi phạm "nghiêm trọng" theo BR-S4-24: hai mức cao nhất của axe-core. Hàm thuần. */
export const isSevere = (v: Pick<A11yViolation, 'impact'>) =>
  v.impact === 'critical' || v.impact === 'serious';

export interface A11yCounts {
  readonly severe: number;
  readonly moderate: number;
  readonly minor: number;
}

/** Số vi phạm theo nhóm mức của SCR-52. Hàm thuần. */
export function a11yCounts(list: readonly A11yViolation[]): A11yCounts {
  return {
    severe: list.filter(isSevere).length,
    moderate: list.filter((v) => v.impact === 'moderate').length,
    minor: list.filter((v) => v.impact === 'minor').length,
  };
}

export type A11yGrouping = 'scr' | 'impact';

/** Xếp vi phạm theo SCR (rồi mức) hoặc theo mức (rồi SCR). Hàm thuần. */
export function sortViolations(list: readonly A11yViolation[], by: A11yGrouping): A11yViolation[] {
  const rank = (i: Impact) => IMPACTS.indexOf(i);
  const scr = (a: A11yViolation, b: A11yViolation) =>
    byScr(a.scr, b.scr) || byState(a.state, b.state);
  const impact = (a: A11yViolation, b: A11yViolation) => rank(a.impact) - rank(b.impact);
  return [...list].sort((a, b) =>
    by === 'scr'
      ? scr(a, b) || impact(a, b) || a.rule.localeCompare(b.rule)
      : impact(a, b) || scr(a, b) || a.rule.localeCompare(b.rule),
  );
}

function useA11y(projectId: string): UseQueryResult<A11yViolation[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4Keys.a11y(projectId),
    queryFn: ({ signal }) => api.call('listA11yViolations', `${s4Api(projectId)}/a11y`, { signal }),
  });
}

export function A11y() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const roles = useS4Roles(projectId);
  const query = useA11y(projectId);
  const designs = useScreenDesigns(projectId);
  const capture = useCapture(projectId);
  const stateLabel = useStateLabel();
  const by: A11yGrouping = params.get('by') === 'impact' ? 'impact' : 'scr';
  const list = query.data ?? [];
  const state = query.isError
    ? 'error'
    : query.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const counts = a11yCounts(list);
  const rows = sortViolations(list, by);
  const commit = list[0]?.commit;
  const locked = roles.canEdit === false;
  const protoLink = (scr: string, st?: string) =>
    `${s4Path(projectId, 'prototype')}/${encodeURIComponent(scr)}${st && st !== 'default' ? `?state=${encodeURIComponent(st)}` : ''}`;
  const firstBad = rows.find(isSevere) ?? rows[0];
  const checked = designedRows(designs.data ?? []).length;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-52" state={state}>
        <PageHeader
          title={t('s4b.a11y.title')}
          sub={t('s4b.a11y.sub')}
          actions={
            <>
              <Button
                loading={capture.isPending}
                onClick={() => {
                  if (!locked) capture.mutate([]);
                }}
                {...lockProps(locked, t('s4b.locked'))}
              >
                {t('s4b.a11y.recheck')}
              </Button>
              <Link className="btn" to={s4Path(projectId, 'screenshots')}>
                {t('s4b.a11y.toShots')}
              </Link>
            </>
          }
        />
        {locked && state === 'default' ? (
          <S4RoleNotice held={roles.held} needs={t('s4b.a11y.needs')} />
        ) : null}
        {capture.isError ? <CaptureError error={capture.error} /> : null}
        {capture.isSuccess ? (
          <p className="dim" role="status" data-testid="capture-done">
            {t('s4b.shots.captured', {
              shots: capture.data.screenshots.length,
              violations: capture.data.violations.length,
            })}
          </p>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s4b.a11y.emptyTitle')}
            action={
              <Link className="btn primary" to={s4Path(projectId, 'screenList')}>
                {t('s4b.toList')}
              </Link>
            }
          >
            {t('s4b.a11y.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid g4" data-testid="a11y-stats">
              <div className="stat">
                <span className="l">{t('s4b.a11y.checked')}</span>
                <span className="v">{designs.data === undefined ? '–' : checked}</span>
                <span className="h">{t('s4b.a11y.checkedHint')}</span>
              </div>
              <div className="stat">
                <span className="l">{t('s4b.a11y.severe')}</span>
                <span className="v">{counts.severe}</span>
                <span className="h">critical, serious</span>
              </div>
              <div className="stat">
                <span className="l">{t('s4b.a11y.moderate')}</span>
                <span className="v">{counts.moderate}</span>
                <span className="h">moderate</span>
              </div>
              <div className="stat">
                <span className="l">{t('s4b.a11y.minor')}</span>
                <span className="v">{counts.minor}</span>
                <span className="h">minor</span>
              </div>
            </div>
            <nav className="tabs" aria-label={t('s4b.a11y.grouping')}>
              {(['scr', 'impact'] as const).map((g) => (
                <a
                  key={g}
                  href={`#${g}`}
                  aria-current={g === by ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    const next = new URLSearchParams(params);
                    next.set('by', g);
                    setParams(next);
                  }}
                >
                  <span>{t(`s4b.a11y.by.${g}`)}</span>
                  <span className="cnt">{list.length}</span>
                </a>
              ))}
            </nav>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s4b.a11y.table')}>
              <table className="tbl">
                <caption>{t('s4b.a11y.caption', { commit: shortCommit(commit) })}</caption>
                <thead>
                  <tr>
                    <th scope="col">SCR</th>
                    <th scope="col">{t('s4b.a11y.colState')}</th>
                    <th scope="col">{t('s4b.a11y.colRule')}</th>
                    <th scope="col">{t('s4b.a11y.colImpact')}</th>
                    <th scope="col">{t('s4b.a11y.colElement')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((v, i) => (
                    <tr
                      key={`${v.scr}:${v.state}:${v.rule}:${v.element}:${i}`}
                      className={isSevere(v) ? 'bad' : undefined}
                      data-rule={v.rule}
                    >
                      <td>
                        <Link className="code" to={protoLink(v.scr, v.state)}>
                          {v.scr}
                        </Link>
                      </td>
                      <td>{stateLabel(v.state)}</td>
                      <td>
                        <span className="code">{v.rule}</span>
                      </td>
                      <td>
                        <Badge tone={IMPACT_TONE[v.impact]}>{v.impact}</Badge>
                      </td>
                      <td>
                        <span className="code">{v.element}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {firstBad ? (
              <div className="row">
                <Link className="btn" to={protoLink(firstBad.scr, firstBad.state)}>
                  {t('s4b.a11y.openViolating')}
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
