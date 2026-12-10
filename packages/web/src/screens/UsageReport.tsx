/**
 * SCR-17 Báo cáo thời gian và chi phí (FR-AIC-08, FR-AIC-09; TSK-116) ở `/p/:projectId/reports/usage`:
 * bộ lọc khoảng ngày (giữ trong địa chỉ, `?from=&to=`), bốn ô tổng, bảng theo giai đoạn có dòng tổng,
 * bảng theo loại tác tử, ghi chú các lần chạy chưa có đơn giá (`getUsageReport`). Chi phí chỉ có với
 * kết nối khóa API; dòng mà mọi lần chạy dùng thuê bao ghi "Thuê bao".
 */
import { Table, TextInput } from '@mantine/core';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import {
  useConnection,
  useSession,
  useUsageReport,
  type UsageReport as Report,
  type UsageReportRow,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Khoảng ngày hợp lệ: ô trống hoặc đúng dạng, `from` không sau `to`. */
export function rangeError(from: string, to: string): boolean {
  if ((from !== '' && !DATE.test(from)) || (to !== '' && !DATE.test(to))) return true;
  return from !== '' && to !== '' && from > to;
}

/** Chưa có lần chạy nào trong khoảng. */
export const isEmptyUsage = (r: Report) => (r.rows.at(-1)?.runs ?? 0) === 0;

const decimal = (v: string, lang: string) => (lang === 'en' ? v : v.replace('.', ','));

/** Số token theo triệu, 2 chữ số thập phân. */
export function millions(tokens: number, lang: string): string {
  return decimal((tokens / 1_000_000).toFixed(2), lang);
}

/** Thời gian chạy dạng "3 giờ 05 phút" hoặc "5 phút". */
export function formatDuration(seconds: number, t: TFunction): string {
  const minutes = Math.floor(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0
    ? t('usage.hoursMinutes', { h, m: String(m).padStart(2, '0') })
    : t('report.minutes', { m });
}

/** Ô chi phí: số tiền; "Thuê bao" khi mọi lần chạy dùng thuê bao; "–" khi không có lần nào có giá. */
export function costText(r: UsageReportRow, lang: string, t: TFunction): string {
  if (r.cost !== undefined) return decimal(r.cost, lang);
  if (r.runs > 0 && r.subscriptionRuns === r.runs) return t('usage.subscription');
  return '–';
}

/** Tỷ lệ lần chạy kết thúc `completed`, làm tròn tới phần trăm. */
export function completedRate(r: UsageReportRow): string {
  return r.runs === 0 ? '–' : `${Math.round((r.completed / r.runs) * 100)} %`;
}

export function UsageReport() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { projectId = '' } = useParams();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const session = useSession();
  const connection = useConnection();
  const [params, setParams] = useSearchParams();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const invalid = rangeError(from, to);
  const report = useUsageReport(
    projectId,
    { ...(from ? { from } : {}), ...(to ? { to } : {}) },
    !invalid,
  );
  const currency = connection.data?.currency;
  const money = (v: string) => (currency ? `${v} ${currency}` : v);
  const setDate = (key: 'from' | 'to', value: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (value === '') next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  const state = invalid ? 'default' : dataStateOf(report, isEmptyUsage);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-17" state={state}>
        <PageHeader
          crumbs={
            <>
              <Link to={base}>{t('nav.overview')}</Link> /
            </>
          }
          title={t('usage.title')}
          sub={t('usage.sub')}
          actions={
            <Link className="btn" to={`${base}/settings/claude`}>
              {t('usage.editPrices')}
            </Link>
          }
        />
        <div className="stack">
          <div className="row" role="group" aria-label={t('usage.range')}>
            <TextInput
              type="date"
              label={t('usage.from')}
              value={from}
              max={to || undefined}
              onChange={(e) => setDate('from', e.currentTarget.value)}
              error={invalid ? t('usage.rangeError') : undefined}
            />
            <TextInput
              type="date"
              label={t('usage.to')}
              value={to}
              min={from || undefined}
              onChange={(e) => setDate('to', e.currentTarget.value)}
            />
          </div>
          {invalid ? null : (
            <DataState
              query={report}
              isEmpty={isEmptyUsage}
              empty={<EmptyState title={t('usage.emptyTitle')}>{t('usage.emptyBody')}</EmptyState>}
            >
              {(data) => {
                const total = data.rows.at(-1);
                const stages = data.rows.filter(
                  (r) => r.stage !== undefined && r.agentType === undefined,
                );
                const types = data.rows.filter(
                  (r) => r.agentType !== undefined && r.stage === undefined,
                );
                // Dòng chéo giai đoạn × loại tác tử (FR-AIC-09; DEF-P4-049): nhóm con dưới mỗi giai đoạn.
                const cross = data.rows.filter(
                  (r) => r.stage !== undefined && r.agentType !== undefined,
                );
                if (total === undefined) return null;
                const totalCost = costText(total, lang, t);
                return (
                  <div className="stack">
                    <div className="grid g4">
                      <div className="stat">
                        <span className="l">{t('usage.totalTime')}</span>
                        <span className="v" data-testid="total-time">
                          {formatDuration(total.durationSeconds, t)}
                        </span>
                        <span className="h">{t('usage.runsCount', { n: total.runs })}</span>
                      </div>
                      <div className="stat">
                        <span className="l">{t('usage.tokensIn')}</span>
                        <span className="v">
                          {t('usage.millions', { v: millions(total.inputTokens, lang) })}
                        </span>
                      </div>
                      <div className="stat">
                        <span className="l">{t('usage.tokensOut')}</span>
                        <span className="v">
                          {t('usage.millions', { v: millions(total.outputTokens, lang) })}
                        </span>
                      </div>
                      <div className="stat">
                        <span className="l">{t('usage.cost')}</span>
                        <span className="v" data-testid="total-cost">
                          {total.cost !== undefined ? money(totalCost) : totalCost}
                        </span>
                        {data.unpricedRuns > 0 ? (
                          <span className="h">
                            {t('usage.unpricedHint', { n: data.unpricedRuns })}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {data.unpricedRuns > 0 ? (
                      <div className="alert t-yellow" role="status" data-testid="unpriced-note">
                        {t('usage.unpricedNote', { n: data.unpricedRuns })}
                      </div>
                    ) : null}
                    <section className="card">
                      <div className="card-h">
                        <h2>{t('usage.byStage')}</h2>
                      </div>
                      <div className="card-b flush">
                        <div
                          className="tbl-wrap"
                          tabIndex={0}
                          role="region"
                          aria-label={t('usage.byStage')}
                        >
                          <Table className="tbl">
                            <Table.Thead>
                              <Table.Tr>
                                <Table.Th scope="col">{t('usage.colStage')}</Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colRuns')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colTime')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colTokensIn')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colTokensOut')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {currency
                                    ? t('usage.colCostIn', { currency })
                                    : t('usage.colCost')}
                                </Table.Th>
                              </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                              {[...stages, total].map((r) => {
                                const isTotal = r === total;
                                return [
                                  <Table.Tr
                                    key={isTotal ? 'total' : r.stage}
                                    data-stage={r.stage}
                                    {...(isTotal ? { className: 'total' } : {})}
                                  >
                                    {isTotal ? (
                                      <Table.Th scope="row">{t('usage.total')}</Table.Th>
                                    ) : (
                                      <Table.Td>
                                        {t('stage.numbered', {
                                          n: r.stage,
                                          name: t(`stage.${r.stage ?? 0}`),
                                        })}
                                      </Table.Td>
                                    )}
                                    <Table.Td className="num">{r.runs}</Table.Td>
                                    <Table.Td className="num">
                                      {formatDuration(r.durationSeconds, t)}
                                    </Table.Td>
                                    <Table.Td className="num">
                                      {millions(r.inputTokens, lang)}
                                    </Table.Td>
                                    <Table.Td className="num">
                                      {millions(r.outputTokens, lang)}
                                    </Table.Td>
                                    <Table.Td className="num">{costText(r, lang, t)}</Table.Td>
                                  </Table.Tr>,
                                  ...(isTotal ? [] : cross.filter((c) => c.stage === r.stage)).map(
                                    (c) => (
                                      <Table.Tr
                                        key={`${c.stage}-${c.agentType}`}
                                        data-stage={c.stage}
                                        data-agent={c.agentType}
                                        className="sub"
                                      >
                                        <Table.Td
                                          className="dim"
                                          style={{ paddingInlineStart: 28 }}
                                        >
                                          {t(`agentType.${c.agentType ?? ''}`, {
                                            defaultValue: c.agentType,
                                          })}
                                        </Table.Td>
                                        <Table.Td className="num">{c.runs}</Table.Td>
                                        <Table.Td className="num">
                                          {formatDuration(c.durationSeconds, t)}
                                        </Table.Td>
                                        <Table.Td className="num">
                                          {millions(c.inputTokens, lang)}
                                        </Table.Td>
                                        <Table.Td className="num">
                                          {millions(c.outputTokens, lang)}
                                        </Table.Td>
                                        <Table.Td className="num">{costText(c, lang, t)}</Table.Td>
                                      </Table.Tr>
                                    ),
                                  ),
                                ];
                              })}
                            </Table.Tbody>
                          </Table>
                        </div>
                      </div>
                    </section>
                    <section className="card">
                      <div className="card-h">
                        <h2>{t('usage.byAgent')}</h2>
                      </div>
                      <div className="card-b flush">
                        <div
                          className="tbl-wrap"
                          tabIndex={0}
                          role="region"
                          aria-label={t('usage.byAgent')}
                        >
                          <Table className="tbl">
                            <Table.Thead>
                              <Table.Tr>
                                <Table.Th scope="col">{t('usage.colAgent')}</Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colRuns')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colTime')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colCompleted')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colTokensIn')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {t('usage.colTokensOut')}
                                </Table.Th>
                                <Table.Th scope="col" className="num">
                                  {currency
                                    ? t('usage.colCostIn', { currency })
                                    : t('usage.colCost')}
                                </Table.Th>
                              </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                              {types.map((r) => (
                                <Table.Tr key={r.agentType} data-agent={r.agentType}>
                                  <Table.Td>
                                    {t(`agentType.${r.agentType ?? ''}`, {
                                      defaultValue: r.agentType,
                                    })}
                                  </Table.Td>
                                  <Table.Td className="num">{r.runs}</Table.Td>
                                  <Table.Td className="num">
                                    {formatDuration(r.durationSeconds, t)}
                                  </Table.Td>
                                  <Table.Td className="num">{completedRate(r)}</Table.Td>
                                  <Table.Td className="num">
                                    {millions(r.inputTokens, lang)}
                                  </Table.Td>
                                  <Table.Td className="num">
                                    {millions(r.outputTokens, lang)}
                                  </Table.Td>
                                  <Table.Td className="num">{costText(r, lang, t)}</Table.Td>
                                </Table.Tr>
                              ))}
                            </Table.Tbody>
                          </Table>
                        </div>
                      </div>
                    </section>
                  </div>
                );
              }}
            </DataState>
          )}
        </div>
      </Screen>
    </AppShell>
  );
}
