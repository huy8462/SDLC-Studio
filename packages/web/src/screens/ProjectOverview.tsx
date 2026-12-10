/**
 * SCR-04 Tổng quan dự án (FR-PRJ-05; TSK-021): 8 ô giai đoạn kèm trạng thái cổng, tỷ lệ truy vết,
 * số CR đang mở (`getProjectOverview`).
 *
 * Tỷ lệ truy vết lấy đúng các dòng `coverage` mà `sdlc check --format json` in ra (cùng hàm
 * `coverage` của CMP-03); ô tổng là tổng số mã có liên kết chia tổng số mã của mọi cặp tầng, cắt
 * xuống 1 chữ số thập phân như BR-COR-21.
 */
import { Table } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import {
  useOverview,
  useSession,
  type CoverageRow,
  type ProjectOverview as Overview,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';
import { Badge, GateBadge } from '../components/StatusBadge.js';
import { formatPercent } from '../lib/format.js';

/** Tỷ lệ phần trăm cắt xuống 1 chữ số thập phân (BR-COR-21); `undefined` khi tổng bằng 0. */
export function truncPercent(covered: number, total: number): number | undefined {
  if (total <= 0) return undefined;
  return Math.floor((covered * 1000) / total) / 10;
}

// Định dạng tỷ lệ dùng chung (DEF-P4-003): 1 chữ số thập phân theo ngôn ngữ, "Không áp dụng" khi
// tổng bằng 0. Giữ xuất lại ở đây cho các màn hình đang nhập từ tệp này.
export { formatPercent };

/** Tổng số mã và số mã có liên kết của mọi cặp tầng. */
export function totalCoverage(rows: readonly CoverageRow[]): { covered: number; total: number } {
  return rows.reduce((a, r) => ({ covered: a.covered + r.covered, total: a.total + r.total }), {
    covered: 0,
    total: 0,
  });
}

/** Dự án chưa có tài liệu: không cặp tầng nào có mã. */
export function isEmptyOverview(o: Overview): boolean {
  return o.coverage.every((r) => r.total === 0);
}

function OverviewBody({ data }: { readonly data: Overview }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const sum = totalCoverage(data.coverage);
  const openCr = data.crNew + data.crApproved + data.crInProgress;
  const signed = data.gates.filter((g) => g.status === 'signed').length;
  return (
    <div className="stack">
      <div className="grid g4">
        <div className="stat">
          <span className="l">{t('overview.trace')}</span>
          <span className="v" data-testid="trace-percent">
            {formatPercent(truncPercent(sum.covered, sum.total), lang)}
          </span>
          <span className="h">{t('overview.traceHint', sum)}</span>
        </div>
        <div className="stat">
          <span className="l">{t('overview.openCr')}</span>
          <span className="v">{openCr}</span>
          <span className="h">
            {t('overview.openCrHint', {
              new: data.crNew,
              approved: data.crApproved,
              inProgress: data.crInProgress,
            })}
          </span>
        </div>
        <div className="stat">
          <span className="l">{t('overview.gatesSigned')}</span>
          <span className="v">
            {signed} / {data.gates.length}
          </span>
        </div>
      </div>
      <section className="stack">
        <h2>{t('overview.stagesTitle')}</h2>
        <div className="grid g4">
          {data.gates.map((g) => (
            <Link
              className="tile"
              key={g.gate}
              data-stage={g.gate}
              to={`/p/${encodeURIComponent(data.project.code)}/stage/${g.gate}`}
            >
              <span className="k">{t('stage.label', { n: g.gate })}</span>
              <span className="t">{t(`stage.${g.gate}`)}</span>
              <GateBadge status={g.status} />
              {data.project.gates?.find((c) => c.gate === g.gate)?.required === false ? (
                <Badge tone="gray">{t('gate.optional')}</Badge>
              ) : null}
            </Link>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="card-h">
          <h2>{t('overview.coverageTitle')}</h2>
        </div>
        <div className="card-b flush">
          <div
            className="tbl-wrap"
            tabIndex={0}
            role="region"
            aria-label={t('overview.coverageTitle')}
          >
            <Table className="tbl">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">{t('overview.colUpper')}</Table.Th>
                  <Table.Th scope="col">{t('overview.colLower')}</Table.Th>
                  <Table.Th scope="col" className="num">
                    {t('overview.colCovered')}
                  </Table.Th>
                  <Table.Th scope="col" className="num">
                    {t('overview.colTotal')}
                  </Table.Th>
                  <Table.Th scope="col" className="num">
                    {t('overview.colPercent')}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.coverage.map((r) => (
                  <Table.Tr key={`${r.upper}-${r.lower}`}>
                    <Table.Td className="mono">{r.upper}</Table.Td>
                    <Table.Td className="mono">{r.lower}</Table.Td>
                    <Table.Td className="num">{r.covered}</Table.Td>
                    <Table.Td className="num">{r.total}</Table.Td>
                    <Table.Td className="num">
                      {formatPercent(
                        r.percent === undefined || r.percent === '' ? undefined : Number(r.percent),
                        lang,
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ProjectOverview() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const overview = useOverview(projectId);
  const project = overview.data?.project;
  return (
    <AppShell
      user={session.data?.user}
      project={{ code: projectId, ...(project ? { name: project.name } : {}) }}
    >
      <Screen scr="SCR-04" state={dataStateOf(overview, isEmptyOverview)}>
        <PageHeader
          title={t('overview.title')}
          sub={
            project
              ? t('overview.sub', { code: project.code, branch: project.mainBranch })
              : projectId
          }
        />
        <DataState
          query={overview}
          isEmpty={isEmptyOverview}
          empty={
            <EmptyState title={t('overview.emptyTitle')}>{t('overview.emptyBody')}</EmptyState>
          }
        >
          {(data) => <OverviewBody data={data} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
