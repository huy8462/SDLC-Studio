/**
 * SCR-28 Bảng BO và BRQ (FR-S1-09, FR-S1-10; TSK-081). Chỉ đọc, mọi quyền.
 *
 * Đọc bảng khai báo BO, BRQ của các BRD giai đoạn 1 (bản gốc, `listDocuments` rồi `getDocument`).
 * Hai thẻ "BRD tổng quan" và "BRD chi tiết" (BRD có `parent`) lọc bảng BRQ, kèm số BRQ. Dòng thiếu
 * thông tin được tô và ghi lý do theo CHK-S1-03 (BO thiếu chỉ số, ngưỡng), CHK-S1-04 (BRQ không dẫn
 * về BO trực tiếp hay qua BRQ cha), CHK-S1-05 (ưu tiên ngoài 3 giá trị, pha không phải số).
 */
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import {
  keys,
  useApi,
  useDocuments,
  useSession,
  type DocumentMeta,
  type DocumentView,
} from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { boRows, brqRows, type BoRow, type BrqRow } from './s1-text.js';

type Tier = 'overview' | 'detail';

export interface Tables {
  readonly bos: BoRow[];
  readonly brqs: (BrqRow & { readonly tier: Tier })[];
}

/** Gộp bảng BO, BRQ của các BRD; BRD có `parent` là BRD chi tiết. */
export function collectTables(views: readonly DocumentView[]): Tables {
  const bos: BoRow[] = [];
  const brqs: (BrqRow & { tier: Tier })[] = [];
  for (const v of views) {
    const tier: Tier = v.document.parent ? 'detail' : 'overview';
    bos.push(...boRows(v.document.docId, v.source));
    brqs.push(...brqRows(v.document.docId, v.source).map((r) => ({ ...r, tier })));
  }
  return { bos, brqs };
}

/** BRD bản gốc của giai đoạn 1. */
const brdSources = (docs: readonly DocumentMeta[]) =>
  docs.filter((d) => d.type === 'BRD' && d.translationOf === undefined && d.status !== 'retired');

function Code({ code, base }: { readonly code: string; readonly base: string }) {
  return (
    <Link className="code" to={`${base}/trace/codes/${encodeURIComponent(code)}`}>
      {code}
    </Link>
  );
}

function Missing({ label }: { readonly label: string }) {
  return <Badge tone="red">{label}</Badge>;
}

function BoTable({ rows, base }: { readonly rows: readonly BoRow[]; readonly base: string }) {
  const { t } = useTranslation();
  const missing = rows.filter((r) => r.missing.length > 0).length;
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('s1.objectives.bo')}</h2>
        {missing > 0 ? (
          <Badge tone="red">{t('s1.objectives.missingRows', { n: missing })}</Badge>
        ) : null}
      </div>
      <div className="card-b flush">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s1.objectives.bo')}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{t('s1.objectives.colCode')}</th>
                <th scope="col">{t('s1.objectives.colObjective')}</th>
                <th scope="col">{t('s1.objectives.colMetric')}</th>
                <th scope="col">{t('s1.objectives.colThreshold')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.docId}-${r.code}`} className={r.missing.length ? 'bad' : undefined}>
                  <td>
                    <Code code={r.code} base={base} />
                  </td>
                  <td>{r.name}</td>
                  <td>
                    {r.missing.includes('metric') ? (
                      <Missing label={t('s1.objectives.noMetric')} />
                    ) : (
                      r.metric
                    )}
                  </td>
                  <td>
                    {r.missing.includes('threshold') ? (
                      <Missing label={t('s1.objectives.noThreshold')} />
                    ) : (
                      r.threshold
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function BrqTable({ rows, base }: { readonly rows: readonly BrqRow[]; readonly base: string }) {
  const { t } = useTranslation();
  const missing = rows.filter((r) => r.missing.length > 0).length;
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('s1.objectives.brq')}</h2>
        {missing > 0 ? (
          <Badge tone="red">{t('s1.objectives.missingRows', { n: missing })}</Badge>
        ) : null}
      </div>
      <div className="card-b flush">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s1.objectives.brq')}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{t('s1.objectives.colCode')}</th>
                <th scope="col">{t('s1.objectives.colRequirement')}</th>
                <th scope="col">{t('s1.objectives.colBo')}</th>
                <th scope="col">{t('s1.objectives.colPriority')}</th>
                <th scope="col" className="num">
                  {t('s1.objectives.colPhase')}
                </th>
                <th scope="col">{t('s1.objectives.colParent')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={`${r.docId}-${r.code}`}
                  className={r.missing.length ? 'bad' : undefined}
                  data-code={r.code}
                >
                  <td>
                    <Code code={r.code} base={base} />
                  </td>
                  <td>{r.name}</td>
                  <td>
                    {r.missing.includes('bo') ? (
                      <Missing label={t('s1.objectives.noBo')} />
                    ) : (
                      <span className="code">{r.bo}</span>
                    )}
                  </td>
                  <td>
                    {r.missing.includes('priority') ? (
                      <Missing label={r.priority || t('s1.objectives.noPriority')} />
                    ) : (
                      r.priority
                    )}
                  </td>
                  <td className="num">
                    {r.missing.includes('phase') ? (
                      <Missing label={r.phase || t('s1.objectives.noPhase')} />
                    ) : (
                      r.phase
                    )}
                  </td>
                  <td>{r.parent ? <span className="code">{r.parent}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function Objectives() {
  const { t } = useTranslation();
  const api = useApi();
  const { projectId = '' } = useParams();
  const session = useSession();
  const docs = useDocuments(projectId, 1);
  const sources = brdSources(docs.data ?? []);
  const views = useQueries({
    queries: sources.map((d) => ({
      queryKey: keys.document(projectId, d.docId, d.language),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.call(
          'getDocument',
          `/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(d.docId)}`,
          { signal, query: { language: d.language } },
        ),
    })),
  });
  const [tier, setTier] = useState<Tier>('overview');
  const base = `/p/${encodeURIComponent(projectId)}`;
  const failed = docs.error ?? views.find((v) => v.isError)?.error;
  const loaded = docs.data !== undefined && views.every((v) => v.data !== undefined);
  const tables = loaded ? collectTables(views.map((v) => v.data as DocumentView)) : undefined;
  const empty = tables !== undefined && tables.bos.length === 0 && tables.brqs.length === 0;
  const state = failed ? 'error' : !tables ? 'loading' : empty ? 'empty' : 'default';
  const counts = {
    overview: tables?.brqs.filter((r) => r.tier === 'overview').length ?? 0,
    detail: tables?.brqs.filter((r) => r.tier === 'detail').length ?? 0,
  };
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-28" state={state}>
        <PageHeader
          title={t('s1.objectives.title')}
          sub={t('s1.objectives.sub')}
          actions={
            <Link className="btn" to={`${base}/stage/1/open-items`}>
              {t('s1.objectives.toOpenItems')}
            </Link>
          }
        />
        {state === 'error' ? (
          <ErrorAlert
            error={failed}
            onRetry={() => {
              void docs.refetch();
              views.forEach((v) => void v.refetch());
            }}
          />
        ) : state === 'loading' ? (
          <LoadingBlock />
        ) : state === 'empty' || !tables ? (
          <EmptyState
            title={t('s1.objectives.emptyTitle')}
            action={
              <Link className="btn" to={`${base}/stage/1`}>
                {t('s1.objectives.toWorkspace')}
              </Link>
            }
          >
            {t('s1.objectives.emptyBody')}
          </EmptyState>
        ) : (
          <div className="stack">
            <nav className="tabs" aria-label={t('s1.objectives.tiers')}>
              {(['overview', 'detail'] as const).map((x) => (
                <a
                  key={x}
                  href={`#${x}`}
                  aria-current={tier === x ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setTier(x);
                  }}
                >
                  <span>{t(`s1.objectives.tier.${x}`)}</span>
                  <span className="cnt">{counts[x]}</span>
                </a>
              ))}
            </nav>
            <BoTable rows={tables.bos} base={base} />
            <BrqTable rows={tables.brqs.filter((r) => r.tier === tier)} base={base} />
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
