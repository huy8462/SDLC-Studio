/**
 * SCR-10 Kết quả CHK (FR-GAT-05; TSK-051 bước 1) ở `/p/:projectId/gate/:n/checks/:seq?`: kết quả
 * từng CHK của một lần nộp, lọc theo loại; mỗi vi phạm dẫn về mục của tài liệu (SCR-07).
 * Không có số lần nộp trên đường dẫn thì xem lần nộp mới nhất.
 */
import { NativeSelect, SegmentedControl, Table } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import {
  useSession,
  useSubmission,
  useSubmissions,
  type CheckResult,
  type Submission,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import {
  formatTime,
  GateCrumbs,
  GateTabs,
  pickSeq,
  useGateParams,
  type GateParams,
} from '../components/GateTabs.js';
import { anchorOf } from '../lib/doc-source.js';
import { Badge, type Tone } from '../components/StatusBadge.js';

export type KindFilter = 'all' | CheckResult['kind'];

const OUTCOME_TONE: Readonly<Record<CheckResult['outcome'], Tone>> = {
  pass: 'green',
  fail: 'red',
  stat: 'gray',
};

/** Kết quả hiển thị: CHK Gắn cờ không đạt là "Gắn cờ", không phải "Không đạt". */
export function outcomeKey(c: CheckResult): string {
  if (c.outcome === 'fail' && c.kind === 'flag') return 'flagged';
  return c.outcome;
}

export function filterChecks(checks: readonly CheckResult[], kind: KindFilter): CheckResult[] {
  return kind === 'all' ? [...checks] : checks.filter((c) => c.kind === kind);
}

/** Đường dẫn tới vị trí vi phạm trên SCR-07. */
export function violationHref(base: string, docId: string, sectionId?: string): string {
  const doc = `${base}/doc/${encodeURIComponent(docId)}`;
  return sectionId ? `${doc}#${anchorOf(sectionId)}` : doc;
}

function ChecksBody({ sub, p }: { readonly sub: Submission; readonly p: GateParams }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<KindFilter>('all');
  const shown = filterChecks(sub.checks, kind);
  const violations = shown.flatMap((c) => c.violations.map((v) => ({ ...v, check: c.check })));
  return (
    <div className="stack">
      <SegmentedControl
        aria-label={t('checks.filter')}
        value={kind}
        onChange={(v) => setKind(v as KindFilter)}
        data={[
          { value: 'all', label: t('checks.all') },
          { value: 'block', label: t('checkKind.block') },
          { value: 'flag', label: t('checkKind.flag') },
          { value: 'stat', label: t('checkKind.stat') },
        ]}
      />
      <section className="card">
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('checks.title')}>
            <Table className="tbl">
              <caption>
                {t('checks.caption', { shown: shown.length, total: sub.checks.length })}
              </caption>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">{t('checks.colCode')}</Table.Th>
                  <Table.Th scope="col">{t('checks.colKind')}</Table.Th>
                  <Table.Th scope="col">{t('checks.colCondition')}</Table.Th>
                  <Table.Th scope="col">{t('checks.colOutcome')}</Table.Th>
                  <Table.Th scope="col" className="num">
                    {t('checks.colCount')}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {shown.map((c) => (
                  <Table.Tr key={c.check} data-check={c.check}>
                    <Table.Td className="code">{c.check}</Table.Td>
                    <Table.Td>{t(`checkKind.${c.kind}`)}</Table.Td>
                    <Table.Td>{t(`checkCondition.${c.check}`, { defaultValue: '' })}</Table.Td>
                    <Table.Td>
                      <Badge
                        tone={
                          c.kind === 'flag' && c.outcome === 'fail'
                            ? 'yellow'
                            : OUTCOME_TONE[c.outcome]
                        }
                      >
                        {t(`checkOutcome.${outcomeKey(c)}`)}
                      </Badge>
                    </Table.Td>
                    <Table.Td className="num">
                      {c.kind === 'stat' ? (c.value ?? '') : c.violations.length}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
        </div>
      </section>
      <section className="card">
        <div className="card-h">
          <h2>{t('checks.violations')}</h2>
        </div>
        <div className="card-b flush">
          {violations.length === 0 ? (
            <div className="card-b">
              <p>{t('checks.noViolations')}</p>
            </div>
          ) : (
            <div
              className="tbl-wrap"
              tabIndex={0}
              role="region"
              aria-label={t('checks.violations')}
            >
              <Table className="tbl">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th scope="col">{t('checks.colCheck')}</Table.Th>
                    <Table.Th scope="col">{t('checks.colMessage')}</Table.Th>
                    <Table.Th scope="col">{t('checks.colWhere')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {violations.map((v, i) => (
                    <Table.Tr key={`${v.check}-${i}`} data-violation={v.check}>
                      <Table.Td className="code">{v.check}</Table.Td>
                      <Table.Td>
                        {v.code ? <span className="code">{v.code}</span> : null} {v.message}
                      </Table.Td>
                      <Table.Td>
                        {v.docId ? (
                          <Link to={violationHref(p.base, v.docId, v.sectionId)}>
                            {v.docId}
                            {v.line === undefined ? '' : ` · ${t('checks.line', { line: v.line })}`}
                          </Link>
                        ) : null}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function GateChecks() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const p = useGateParams();
  const session = useSession();
  const list = useSubmissions(p.projectId, p.gate);
  const seq = pickSeq(p.seq, list.data);
  const sub = useSubmission(p.projectId, p.gate, seq);
  const noSubmission = list.data !== undefined && list.data.length === 0;
  const state = noSubmission ? 'empty' : list.isError ? 'error' : dataStateOf(sub);
  const s = sub.data;
  return (
    <AppShell user={session.data?.user} project={{ code: p.projectId }}>
      <Screen scr="SCR-10" state={state}>
        <PageHeader
          crumbs={<GateCrumbs p={p} />}
          title={t('checks.title')}
          sub={
            s
              ? t('checks.sub', {
                  n: p.gate,
                  seq: s.seq,
                  commit: s.commit.slice(0, 7),
                  at: formatTime(s.submittedAt, i18n.language),
                })
              : t('gate.label', { n: p.gate })
          }
          actions={
            list.data && list.data.length > 0 ? (
              <NativeSelect
                aria-label={t('checks.pickSubmission')}
                value={String(seq)}
                onChange={(e) => void navigate(`${p.gateBase}/checks/${e.currentTarget.value}`)}
                data={list.data.map((x) => ({
                  value: String(x.seq),
                  label: t('checks.submissionOption', {
                    seq: x.seq,
                    result: t(`checkOutcome.${x.result}`),
                  }),
                }))}
              />
            ) : null
          }
        />
        <GateTabs p={p} seq={seq} />
        {s ? (
          <div className={`alert ${s.result === 'pass' ? 't-green' : 't-red'}`} role="status">
            <span className="a-t">
              {t(s.result === 'pass' ? 'checks.resultPass' : 'checks.resultFail')}
            </span>
          </div>
        ) : null}
        {noSubmission ? (
          <EmptyState title={t('checks.emptyTitle')}>{t('checks.emptyBody')}</EmptyState>
        ) : list.isError ? (
          <ErrorAlert error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <DataState query={sub}>{(x) => <ChecksBody sub={x} p={p} />}</DataState>
        )}
      </Screen>
    </AppShell>
  );
}
