/**
 * SCR-23 Bộ đề đánh giá (FR-EVL-02, FR-EVL-03; TSK-074) ở `/evals`: chạy bộ đề đi kèm bản cài đặt,
 * ba ô số của lần đang xem (lần chạy, tỷ lệ phát hiện chung, tác động CR theo BR-COR-24), bảng so
 * sánh theo giai đoạn với lần trước, bảng các lần chạy. Lần đang xem ở chuỗi truy vấn `run`, mặc
 * định là lần mới nhất. Mọi quyền được xem và chạy.
 */
import { Button, Table } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';

import {
  useEvalRuns,
  useSession,
  useStartEvalRun,
  type EvalRun,
  type EvalStageResult,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import { formatTime } from '../components/GateTabs.js';
import { Badge } from '../components/StatusBadge.js';
import { formatPercent, truncPercent } from './ProjectOverview.js';

/** Tỷ lệ dạng chuỗi của máy chủ ("91.6") thành số; không có thì `undefined`. */
const num = (p: string | undefined): number | undefined =>
  p === undefined ? undefined : Number(p);

/** Tỷ lệ phát hiện chung: tổng lỗi phát hiện trên tổng lỗi cài sẵn của các giai đoạn được chấm. */
export function overallDetection(run: EvalRun): number | undefined {
  const scored = run.stages.filter((s) => s.detectionPercent !== undefined);
  const total = scored.reduce((a, s) => a + s.seededTotal, 0);
  return truncPercent(
    scored.reduce((a, s) => a + s.seededFound, 0),
    total,
  );
}

/** Tác động CR chung theo BR-COR-24: tổng E trên tổng F, kèm tổng dòng thừa. */
export function overallImpact(run: EvalRun): { percent?: number; extra: number; expected: number } {
  const crs = run.stages.filter((s) => s.impactExpected !== undefined);
  const expected = crs.reduce((a, s) => a + (s.impactExpected ?? 0), 0);
  const matched = crs.reduce((a, s) => a + (s.impactMatched ?? 0), 0);
  const percent = truncPercent(matched, expected);
  return {
    ...(percent === undefined ? {} : { percent }),
    extra: crs.reduce((a, s) => a + (s.extraLines ?? 0), 0),
    expected,
  };
}

/** Chênh lệch tính bằng điểm phần trăm, làm tròn tới 0,1; thiếu một bên thì `undefined`. */
export function delta(cur: string | undefined, prev: string | undefined): number | undefined {
  const a = num(cur);
  const b = num(prev);
  if (a === undefined || b === undefined) return undefined;
  return Math.round((a - b) * 10) / 10;
}

function Change({ value }: { readonly value: number | undefined }) {
  const { t, i18n } = useTranslation();
  if (value === undefined) return null;
  const n = new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
    maximumFractionDigits: 1,
  }).format(Math.abs(value));
  if (value > 0) return <Badge tone="green">{t('evals.up', { n })}</Badge>;
  if (value < 0) return <Badge tone="red">{t('evals.down', { n })}</Badge>;
  return <Badge tone="gray">{t('evals.same')}</Badge>;
}

/** Số thứ tự của lần chạy, lần cũ nhất là #1. */
const ordinal = (runs: readonly EvalRun[], run: EvalRun): number =>
  runs.length - runs.findIndex((r) => r.runId === run.runId);

function Compare({
  runs,
  run,
  prev,
}: {
  readonly runs: readonly EvalRun[];
  readonly run: EvalRun;
  readonly prev: EvalRun | undefined;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const pct = (p: string | undefined) => (p === undefined ? '' : formatPercent(num(p), lang));
  const stages = [...new Set([...run.stages, ...(prev?.stages ?? [])].map((s) => s.stage))].sort(
    (a, b) => a - b,
  );
  const of = (r: EvalRun | undefined, n: number): EvalStageResult | undefined =>
    r?.stages.find((s) => s.stage === n);
  const stageName = (n: number): string =>
    n === 0 ? t('evals.core') : t('stage.numbered', { n, name: t(`stage.${n}`) });
  const cur = `#${ordinal(runs, run)}`;
  const before = prev ? `#${ordinal(runs, prev)}` : '';
  const title = prev
    ? t('evals.compareTitle', { cur, prev: before })
    : t('evals.resultTitle', { cur });
  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      <div className="card-b flush">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={title}>
          <Table className="tbl">
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">{t('evals.colStage')}</Table.Th>
                <Table.Th scope="col" className="num">
                  {t('evals.colSeeded')}
                </Table.Th>
                {prev ? (
                  <Table.Th scope="col" className="num">
                    {t('evals.colRun', { n: before })}
                  </Table.Th>
                ) : null}
                <Table.Th scope="col" className="num">
                  {t('evals.colRun', { n: cur })}
                </Table.Th>
                <Table.Th scope="col">{t('evals.colImpact')}</Table.Th>
                <Table.Th scope="col">{t('evals.colChange')}</Table.Th>
                <Table.Th scope="col">{t('evals.colNote')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {stages.map((n) => {
                const s = of(run, n);
                const p = of(prev, n);
                const d = delta(s?.detectionPercent, p?.detectionPercent);
                const di = delta(s?.impactPercent, p?.impactPercent);
                const worst = [d, di].filter((x): x is number => x !== undefined);
                const change = worst.length === 0 ? undefined : Math.min(...worst);
                return (
                  <Table.Tr
                    key={n}
                    data-stage={n}
                    className={change !== undefined && change < 0 ? 'bad' : ''}
                  >
                    <Table.Td>{stageName(n)}</Table.Td>
                    <Table.Td className="num">
                      {s ? `${s.seededFound}/${s.seededTotal}` : ''}
                    </Table.Td>
                    {prev ? <Table.Td className="num">{pct(p?.detectionPercent)}</Table.Td> : null}
                    <Table.Td className="num">{pct(s?.detectionPercent)}</Table.Td>
                    <Table.Td>
                      {s?.impactExpected === undefined
                        ? ''
                        : t('evals.impactCell', {
                            matched: s.impactMatched ?? 0,
                            expected: s.impactExpected,
                            percent: pct(s.impactPercent),
                            extra: s.extraLines ?? 0,
                          })}
                    </Table.Td>
                    <Table.Td>
                      <Change value={change} />
                    </Table.Td>
                    <Table.Td className="dim">{s?.note ?? ''}</Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </div>
      </div>
    </section>
  );
}

function EvalBody({ runs }: { readonly runs: EvalRun[] }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params] = useSearchParams();
  const run = runs.find((r) => r.runId === params.get('run')) ?? (runs[0] as EvalRun);
  const index = runs.indexOf(run);
  const prev = runs[index + 1];
  const detection = overallDetection(run);
  const impact = overallImpact(run);
  const seeded = run.stages.reduce((a, s) => a + s.seededTotal, 0);
  return (
    <div className="stack">
      <div className="grid g4">
        <div className="stat">
          <span className="l">{t(index === 0 ? 'evals.latest' : 'evals.viewing')}</span>
          <span className="v">#{ordinal(runs, run)}</span>
          <span className="h">{formatTime(run.at, lang)}</span>
        </div>
        <div className="stat">
          <span className="l">{t('evals.detection')}</span>
          <span className="v" data-testid="eval-detection">
            {formatPercent(detection, lang)}
          </span>
          <span className="h">
            {prev
              ? t('evals.previous', { value: formatPercent(overallDetection(prev), lang) })
              : t('evals.ofSeeded', { n: seeded })}
          </span>
        </div>
        <div className="stat">
          <span className="l">{t('evals.impact')}</span>
          <span className="v" data-testid="eval-impact">
            {formatPercent(impact.percent, lang)}
          </span>
          <span className="h">
            {impact.expected === 0 ? t('evals.noCr') : t('evals.extra', { n: impact.extra })}
          </span>
        </div>
      </div>
      <Compare runs={runs} run={run} prev={prev} />
      <section className="card">
        <div className="card-h">
          <h2>{t('evals.runs')}</h2>
        </div>
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('evals.runs')}>
            <Table className="tbl">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">{t('evals.colRunId')}</Table.Th>
                  <Table.Th scope="col">{t('evals.colAt')}</Table.Th>
                  <Table.Th scope="col">{t('evals.colVersion')}</Table.Th>
                  <Table.Th scope="col">{t('evals.colSkills')}</Table.Th>
                  <Table.Th scope="col">{t('evals.colModel')}</Table.Th>
                  <Table.Th scope="col" className="num">
                    {t('evals.colSeeded')}
                  </Table.Th>
                  <Table.Th scope="col" className="num">
                    {t('evals.detection')}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {runs.map((r) => (
                  <Table.Tr
                    key={r.runId}
                    data-run={r.runId}
                    aria-current={r.runId === run.runId ? 'true' : undefined}
                  >
                    <Table.Td>
                      <Link to={`?run=${encodeURIComponent(r.runId)}`} title={r.runId}>
                        #{ordinal(runs, r)}
                      </Link>
                    </Table.Td>
                    <Table.Td>{formatTime(r.at, lang)}</Table.Td>
                    <Table.Td>
                      <span className="code">{r.appVersion}</span>{' '}
                      <span className="dim">{t('evals.suite', { v: r.suiteVersion })}</span>
                    </Table.Td>
                    <Table.Td data-testid="skill-versions">
                      <SkillVersions versions={r.skillVersions} />
                    </Table.Td>
                    <Table.Td>{r.model ?? t('evals.deterministic')}</Table.Td>
                    <Table.Td className="num">
                      {r.stages.reduce((a, s) => a + s.seededTotal, 0)}
                    </Table.Td>
                    <Table.Td className="num">{formatPercent(overallDetection(r), lang)}</Table.Td>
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

/**
 * Phiên bản skill của một lần chạy (FR-EVL-03, DEF-P4-032): mỗi skill một dòng "tên phiên bản";
 * mã băm dài rút gọn còn 7 ký tự, đầy đủ ở chú thích.
 */
export function skillVersionLabel(version: string): string {
  return /^[0-9a-f]{12,}$/i.test(version) ? version.slice(0, 7) : version;
}

function SkillVersions({ versions }: { readonly versions: EvalRun['skillVersions'] }) {
  const entries = Object.entries(versions as Readonly<Record<string, string>>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  if (entries.length === 0) return <span className="dim">–</span>;
  return (
    <>
      {entries.map(([name, v], i) => (
        <span key={name}>
          {i > 0 ? ', ' : null}
          {name}{' '}
          <span className="code" title={v}>
            {skillVersionLabel(v)}
          </span>
        </span>
      ))}
    </>
  );
}

export function Evals() {
  const { t } = useTranslation();
  const session = useSession();
  const runs = useEvalRuns();
  const start = useStartEvalRun();
  const [, setParams] = useSearchParams();
  const isEmpty = (list: readonly EvalRun[]) => list.length === 0;
  const button = (
    <Button
      loading={start.isPending}
      onClick={() => start.mutate(undefined, { onSuccess: () => setParams({}, { replace: true }) })}
    >
      {t('evals.start')}
    </Button>
  );
  return (
    <AppShell user={session.data?.user}>
      <Screen scr="SCR-23" state={dataStateOf(runs, isEmpty)}>
        <PageHeader title={t('evals.title')} sub={t('evals.sub')} actions={button} />
        {start.isError ? <ErrorAlert error={start.error} /> : null}
        <DataState
          query={runs}
          isEmpty={isEmpty}
          empty={<EmptyState title={t('evals.emptyTitle')}>{t('evals.emptyBody')}</EmptyState>}
        >
          {(list) => <EvalBody runs={list} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
