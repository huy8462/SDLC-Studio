/**
 * SCR-59 Ma trận độ phủ (FR-S6-06, BR-S6-01, BR-S6-21; mục 6 của DDD-06; TSK-109). Mọi quyền xem.
 *
 * Dòng đọc bằng `getTestCoverage` cho đợt là pha hiện tại của dự án: mỗi FR, BR, SCR, API của đợt có
 * số TC, số TC tối thiểu (BR theo BR-S6-21, API theo FR-S6-04) và kết quả lần chạy gần nhất. Mã chưa có
 * TC tô đỏ (chặn cổng 6); mã có TC nhưng dưới số tối thiểu được đánh dấu. Kết quả lần chạy lấy từ đợt
 * chạy SIT gần nhất có TC của mã (TSK-139); nút "Mở đợt chạy SIT" mở SCR-60. Thẻ lọc theo loại mã giữ
 * trong địa chỉ trang (`?kind=`).
 * "Xuất XLSX" xuất ma trận truy vết đủ tầng (`createExport`, gồm tầng TC) như SCR-13.
 * Ô "Bản build" (`?build=`, DEF-P4-018) đổi cột kết quả thành số TC Đạt, Không đạt, Chưa chạy của mã
 * trên bản build đó, tính từ các đợt chạy SIT (`listTestRuns`).
 */
import { Button, NativeSelect } from '@mantine/core';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import type { ApiError } from '../../api/client.js';
import { exportFileUrl, useApi, useCreateExport, useSession } from '../../api/endpoints.js';
import { useTestRuns } from '../../api/s6.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { CodeLink } from '../s2/SrsData.js';
import { buildOutcomes, usedValues } from './exec-text.js';
import {
  COVERAGE_KINDS,
  coverageRowsOf,
  coverageStats,
  lastResultOf,
  type CoverageKind,
  type CoverageRowView,
} from './s6-text.js';
import { s6Keys } from './TestCases.js';
import { s6Link, s6Path } from './TestPlan.js';

const enc = encodeURIComponent;

export function useTestCoverage(id: string): UseQueryResult<CoverageRowView[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s6Keys.coverage(id),
    queryFn: async ({ signal }) => {
      const r = await api.call('getTestCoverage', `${s6Path(id)}/coverage`, { signal });
      return coverageRowsOf(r.rows);
    },
  });
}

const RESULT_TONE: Readonly<Record<ReturnType<typeof lastResultOf>, Tone>> = {
  noTc: 'red',
  passed: 'green',
  failed: 'red',
  notRun: 'gray',
};

/** Không có TC nào trong ma trận: trạng thái rỗng của SCR-59. */
export const coverageEmpty = (rows: readonly CoverageRowView[]) =>
  rows.length === 0 || rows.every((r) => r.tcCount === 0);

/** Số TC Đạt, Không đạt (gồm Không ổn định), Chưa chạy của một mã trên bản build (DEF-P4-018). */
export function buildCountsOf(
  runs: Parameters<typeof buildOutcomes>[0],
  tcs: readonly string[],
  build: string,
): { pass: number; fail: number; notRun: number } {
  const c = buildOutcomes(runs, tcs, build).counts;
  return { pass: c.pass, fail: c.fail + c.flaky, notRun: c.notRun };
}

export function Coverage() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const coverage = useTestCoverage(projectId);
  const runs = useTestRuns(projectId);
  const builds = usedValues(runs.data ?? [], (r) => r.build);
  const build = params.get('build') ?? '';
  const exporting = useCreateExport(projectId);
  const rows = coverage.data ?? [];
  const state = coverage.isError
    ? 'error'
    : coverage.data === undefined
      ? 'loading'
      : coverageEmpty(rows)
        ? 'empty'
        : 'default';
  const kindParam = params.get('kind') ?? '';
  const kind = (COVERAGE_KINDS as readonly string[]).includes(kindParam)
    ? (kindParam as CoverageKind)
    : undefined;
  const shown = kind ? rows.filter((r) => r.kind === kind) : rows;
  const missing = rows.filter((r) => r.missing).length;
  const base = `/p/${enc(projectId)}`;
  const tcsHref = (code: string) => `${s6Link(projectId, 'testCases')}?req=${enc(code)}`;
  const date = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
    }).format(new Date(iso));
  const tab = (k: CoverageKind | undefined, label: string, n: number) => (
    <a
      key={k ?? 'all'}
      href={k ? `?kind=${k}` : '?'}
      aria-current={kind === k ? 'true' : undefined}
      onClick={(e) => {
        e.preventDefault();
        setParams({ ...(k ? { kind: k } : {}), ...(build ? { build } : {}) }, { replace: true });
      }}
    >
      <span>{label}</span>
      <span className="cnt">{n}</span>
    </a>
  );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-59" state={state}>
        <PageHeader
          title={t('s6.cov.title')}
          sub={t('s6.cov.sub')}
          actions={
            <div className="row">
              {state === 'default' ? (
                missing > 0 ? (
                  <Badge tone="red">{t('s6.cov.missingCount', { n: missing })}</Badge>
                ) : (
                  <Badge tone="green">{t('s6.cov.allCovered')}</Badge>
                )
              ) : null}
              <Button
                variant="default"
                loading={exporting.isPending}
                onClick={() =>
                  exporting.mutate({
                    kind: 'trace_matrix',
                    format: 'xlsx',
                    language: i18n.language === 'en' ? 'en' : 'vi',
                  })
                }
              >
                {t('s6.cov.export')}
              </Button>
            </div>
          }
        />
        {exporting.isError ? <ErrorAlert error={exporting.error} /> : null}
        {exporting.data ? (
          <div className="alert" role="status">
            {t('s6.cov.exported')}{' '}
            <a
              href={exportFileUrl(projectId, exporting.data.id)}
              download={exporting.data.fileName}
            >
              {exporting.data.fileName}
            </a>
          </div>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert error={coverage.error} onRetry={() => void coverage.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s6.cov.emptyTitle')}
            action={
              <Button component={Link} to={s6Link(projectId, 'testCases')}>
                {t('s6.cov.toTestCases')}
              </Button>
            }
          >
            {t('s6.cov.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid g4">
              {coverageStats(rows).map((s) => (
                <div className="stat" key={s.kind} data-testid={`stat-${s.kind}`}>
                  <span className="l">{t('s6.cov.statLabel', { kind: s.kind })}</span>
                  <span className="v">
                    {s.covered} / {s.total}
                  </span>
                </div>
              ))}
            </div>
            <NativeSelect
              className="field"
              label={t('s6.cov.build')}
              value={build}
              onChange={(e) => {
                const b = e.currentTarget.value;
                setParams(
                  { ...(kind ? { kind } : {}), ...(b ? { build: b } : {}) },
                  { replace: true },
                );
              }}
              data={[
                { value: '', label: t('s6.cov.buildLatest') },
                ...builds.map((b) => ({ value: b, label: b })),
              ]}
            />
            <nav className="tabs" aria-label={t('s6.cov.kinds')}>
              {tab(undefined, t('s6.cov.all'), rows.length)}
              {COVERAGE_KINDS.map((k) => tab(k, k, rows.filter((r) => r.kind === k).length))}
            </nav>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6.cov.table')}>
              <table className="tbl">
                <caption>{t('s6.cov.caption', { n: shown.length, total: rows.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s6.cov.colCode')}</th>
                    <th scope="col">{t('s6.cov.colKind')}</th>
                    <th scope="col" className="num">
                      {t('s6.cov.colCount')}
                    </th>
                    <th scope="col">
                      {build ? t('s6.cov.colResultOn', { build }) : t('s6.cov.colResult')}
                    </th>
                    <th scope="col">{t('s6.cov.colDate')}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const result = lastResultOf(r);
                    const below = !r.missing && r.belowMinimum;
                    return (
                      <tr
                        key={r.code}
                        data-code={r.code}
                        className={
                          r.missing ? 'bad' : below || result === 'failed' ? 'flag' : undefined
                        }
                      >
                        <td>
                          <CodeLink code={r.code} base={base} />
                        </td>
                        <td>{r.kind}</td>
                        <td className="num">
                          {r.tcCount > 0 ? (
                            <Link to={tcsHref(r.code)} title={r.tcs.join(', ')}>
                              {r.tcCount}
                            </Link>
                          ) : (
                            r.tcCount
                          )}
                          {below && r.minimum !== undefined ? (
                            <span className="dim" data-testid="below-minimum">
                              {' '}
                              {t('s6.cov.belowMinimum', { n: r.minimum })}
                            </span>
                          ) : null}
                        </td>
                        <td>
                          {build && !r.missing ? (
                            <span data-testid="build-result">
                              {t(
                                's6.cov.buildResult',
                                buildCountsOf(runs.data ?? [], r.tcs, build),
                              )}
                            </span>
                          ) : (
                            <Badge tone={RESULT_TONE[result]}>{t(`s6.cov.result.${result}`)}</Badge>
                          )}
                        </td>
                        <td>{r.lastRunAt ? date(r.lastRunAt) : ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="row">
              <Button component={Link} variant="default" to={s6Link(projectId, 'testCases')}>
                {t('s6.cov.toTestCases')}
              </Button>
              <Button component={Link} variant="default" to={s6Link(projectId, 'testRuns')}>
                {t('s6.cov.toRuns')}
              </Button>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
