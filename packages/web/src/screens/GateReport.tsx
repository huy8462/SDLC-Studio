/**
 * SCR-18 Báo cáo cổng (FR-GAT-17; TSK-051 bước 2) ở `/p/:projectId/reports/gates`: số lần nộp,
 * số lần máy kiểm không đạt, số lần trả lại, tỷ lệ qua cổng ngay lần đầu theo BR-COR-23 và thời gian
 * chờ ký trung bình của từng cổng và cả dự án (`getGateReport`), kèm trạng thái cổng (`listGates`).
 */
import { Table } from '@mantine/core';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useGateReport, useGates, useSession, type GateReportRow } from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';
import { GateBadge } from '../components/StatusBadge.js';

/** Chưa có lần nộp nào ở mọi cổng. */
export const isEmptyReport = (rows: readonly GateReportRow[]) =>
  rows.every((r) => r.submissions === 0);

/** Tỷ lệ dạng chuỗi của máy chủ ("33.3") theo ngôn ngữ giao diện; `null` là "–". */
export function formatRate(rate: string | null, lang: string): string {
  if (rate === null) return '–';
  return lang === 'en' ? `${rate}%` : `${rate.replace('.', ',')} %`;
}

/** Số phút chờ ký dạng "1 giờ 5 phút" hoặc "5 phút". */
export function formatWait(minutes: number | undefined, t: TFunction): string {
  if (minutes === undefined) return '–';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? t('report.hoursMinutes', { h, m }) : t('report.minutes', { m });
}

export function GateReport() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const session = useSession();
  const report = useGateReport(projectId);
  const gates = useGates(projectId);
  const statusOf = (gate: number) => gates.data?.find((g) => g.gate === gate)?.status;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-18" state={dataStateOf(report, isEmptyReport)}>
        <PageHeader
          crumbs={
            <>
              <Link to={base}>{t('nav.overview')}</Link> /
            </>
          }
          title={t('report.title')}
          sub={t('report.sub')}
        />
        <DataState
          query={report}
          isEmpty={isEmptyReport}
          empty={<EmptyState title={t('report.emptyTitle')}>{t('report.emptyBody')}</EmptyState>}
        >
          {(rows) => {
            const total = rows.find((r) => r.gate === undefined);
            const perGate = rows.filter((r) => r.gate !== undefined);
            return (
              <div className="stack">
                {total ? (
                  <div className="grid g4">
                    <div className="stat">
                      <span className="l">{t('report.firstPass')}</span>
                      <span className="v" data-testid="first-pass">
                        {formatRate(total.rate, i18n.language)}
                      </span>
                      <span className="h">
                        {t('report.firstPassHint', {
                          c: total.firstPass,
                          d: total.documents,
                        })}
                      </span>
                    </div>
                    <div className="stat">
                      <span className="l">{t('report.submissions')}</span>
                      <span className="v">{total.submissions}</span>
                    </div>
                    <div className="stat">
                      <span className="l">{t('report.failed')}</span>
                      <span className="v">{total.failed}</span>
                    </div>
                    <div className="stat">
                      <span className="l">{t('report.returned')}</span>
                      <span className="v">{total.returned}</span>
                    </div>
                  </div>
                ) : null}
                <section className="card">
                  <div className="card-b flush">
                    <div
                      className="tbl-wrap"
                      tabIndex={0}
                      role="region"
                      aria-label={t('report.title')}
                    >
                      <Table className="tbl">
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th scope="col">{t('report.colGate')}</Table.Th>
                            <Table.Th scope="col" className="num">
                              {t('report.colSubmissions')}
                            </Table.Th>
                            <Table.Th scope="col" className="num">
                              {t('report.colFailed')}
                            </Table.Th>
                            <Table.Th scope="col" className="num">
                              {t('report.colReturned')}
                            </Table.Th>
                            <Table.Th scope="col" className="num">
                              {t('report.colSigned')}
                            </Table.Th>
                            <Table.Th scope="col" className="num">
                              {t('report.colFirstPass')}
                            </Table.Th>
                            <Table.Th scope="col" className="num">
                              {t('report.colWait')}
                            </Table.Th>
                            <Table.Th scope="col">{t('report.colStatus')}</Table.Th>
                          </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                          {perGate.map((r) => {
                            const status = statusOf(r.gate ?? 0);
                            return (
                              <Table.Tr key={r.gate} data-gate={r.gate}>
                                <Table.Td>
                                  <Link to={`${base}/gate/${r.gate}/signoffs`}>
                                    {t('gate.label', { n: r.gate })}
                                  </Link>
                                </Table.Td>
                                <Table.Td className="num">{r.submissions}</Table.Td>
                                <Table.Td className="num">{r.failed}</Table.Td>
                                <Table.Td className="num">{r.returned}</Table.Td>
                                <Table.Td className="num">{r.signed}</Table.Td>
                                <Table.Td className="num">
                                  {formatRate(r.rate, i18n.language)}
                                </Table.Td>
                                <Table.Td className="num">
                                  {formatWait(r.avgWaitMinutes, t)}
                                </Table.Td>
                                <Table.Td>{status ? <GateBadge status={status} /> : null}</Table.Td>
                              </Table.Tr>
                            );
                          })}
                        </Table.Tbody>
                      </Table>
                    </div>
                  </div>
                </section>
              </div>
            );
          }}
        </DataState>
      </Screen>
    </AppShell>
  );
}
