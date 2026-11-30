/**
 * SCR-33 Bảng FR, BR, NFR (FR-S2-04, FR-S2-05, FR-S2-07; TSK-087). Chỉ đọc, mọi quyền.
 *
 * Gộp bảng khai báo FR, BR, NFR của các SRS bản gốc. Lọc theo tài liệu, pha, ưu tiên. Dòng chưa đủ
 * điều kiện qua cổng 2 được tô và ghi lý do: FR thiếu BRQ nguồn, ưu tiên ngoài 3 giá trị, pha không
 * phải số (CHK-S2-02); NFR không có chỉ tiêu đo (CHK-S2-04). Mỗi dòng có nút "Viết lại mục" cho mục
 * chứa dòng đó (FR-S2-12).
 */
import { NativeSelect } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession, type DocumentView } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import {
  brRows,
  frRows,
  nfrRows,
  PRIORITIES,
  type BrRow,
  type FrRow,
  type NfrRow,
} from './s2-text.js';
import {
  CodeLink,
  RewriteButton,
  RewriteDialog,
  rewriteTargetOf,
  srsState,
  useSrsViews,
  type RewriteTarget,
} from './SrsData.js';

export interface SpecRows {
  readonly fr: FrRow[];
  readonly br: BrRow[];
  readonly nfr: NfrRow[];
}

export function specRows(views: readonly DocumentView[]): SpecRows {
  return {
    fr: views.flatMap((v) => frRows(v.document.docId, v.source)),
    br: views.flatMap((v) => brRows(v.document.docId, v.source)),
    nfr: views.flatMap((v) => nfrRows(v.document.docId, v.source)),
  };
}

export interface SpecFilter {
  readonly doc: string;
  readonly phase: string;
  readonly priority: string;
}

const ALL = '';
const PRIORITY_KEYS = ['must', 'should', 'could'] as const;

/** Khóa ưu tiên (must, should, could) của giá trị tiếng Việt hay tiếng Anh trong bảng FR. */
export const priorityKey = (v: string): string | undefined =>
  PRIORITY_KEYS[(PRIORITIES as readonly string[]).indexOf(v.trim().toLowerCase()) % 3];

/** Lọc theo tài liệu, pha, ưu tiên; BR chỉ lọc theo tài liệu, NFR theo tài liệu và pha. */
export function filterSpec(rows: SpecRows, f: SpecFilter): SpecRows {
  const doc = (r: { docId: string }) => f.doc === ALL || r.docId === f.doc;
  return {
    fr: rows.fr.filter(
      (r) =>
        doc(r) &&
        (f.phase === ALL || r.phase === f.phase) &&
        (f.priority === ALL || priorityKey(r.priority) === f.priority),
    ),
    br: rows.br.filter(doc),
    nfr: rows.nfr.filter((r) => doc(r) && (f.phase === ALL || r.phase === f.phase)),
  };
}

/** Số dòng cần sửa: FR có lỗi và NFR thiếu chỉ tiêu. */
export const badRows = (rows: SpecRows) =>
  rows.fr.filter((r) => r.problems.length > 0).length + rows.nfr.filter((r) => r.noTarget).length;

function TableCard({
  title,
  count,
  children,
}: {
  readonly title: string;
  readonly count: number;
  readonly children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
        <Badge tone="gray">{count}</Badge>
      </div>
      {count === 0 ? (
        <div className="card-b">
          <p className="dim">{t('s2.spec.noRows')}</p>
        </div>
      ) : (
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={title}>
            {children}
          </div>
        </div>
      )}
    </section>
  );
}

export function SpecTables() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const data = useSrsViews(projectId);
  const [filter, setFilter] = useState<SpecFilter>({ doc: ALL, phase: ALL, priority: ALL });
  const [rewrite, setRewrite] = useState<RewriteTarget | undefined>();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const all = data.views ? specRows(data.views) : undefined;
  const empty = all !== undefined && all.fr.length + all.br.length + all.nfr.length === 0;
  const state = srsState(data, empty);
  const rows = all ? filterSpec(all, filter) : undefined;
  const views = data.views ?? [];
  const docs = views.map((v) => v.document.docId);
  const phases = [...new Set(all?.fr.map((r) => r.phase).filter((p) => /^\d+$/.test(p)))].sort(
    (a, b) => Number(a) - Number(b),
  );
  const target = (docId: string, line: number) => rewriteTargetOf(views, docId, line);
  const bad = rows ? badRows(rows) : 0;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-33" state={state}>
        <PageHeader
          title={t('s2.spec.title')}
          sub={t('s2.spec.sub')}
          actions={
            rows ? (
              <>
                <Badge tone={bad > 0 ? 'red' : 'green'}>
                  {bad > 0 ? t('s2.spec.bad', { n: bad }) : t('s2.spec.allGood')}
                </Badge>
                <Link className="btn" to={`${base}/stage/2/screens`}>
                  {t('s2.spec.toScreens')}
                </Link>
              </>
            ) : undefined
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={data.error} onRetry={data.refetch} />
        ) : state === 'loading' || !rows ? (
          <LoadingBlock />
        ) : state === 'empty' ? (
          <EmptyState title={t('s2.spec.emptyTitle')}>{t('s2.spec.emptyBody')}</EmptyState>
        ) : (
          <div className="stack">
            <div className="row" role="group" aria-label={t('s2.spec.filters')}>
              <Badge tone="blue">{`FR ${rows.fr.length}`}</Badge>
              <Badge tone="blue">{`BR ${rows.br.length}`}</Badge>
              <Badge tone="blue">{`NFR ${rows.nfr.length}`}</Badge>
              <NativeSelect
                label={t('s2.spec.doc')}
                value={filter.doc}
                onChange={(e) => setFilter({ ...filter, doc: e.currentTarget.value })}
                data={[
                  { value: ALL, label: t('s2.spec.all') },
                  ...docs.map((d) => ({ value: d, label: d })),
                ]}
              />
              <NativeSelect
                label={t('s2.spec.phase')}
                value={filter.phase}
                onChange={(e) => setFilter({ ...filter, phase: e.currentTarget.value })}
                data={[
                  { value: ALL, label: t('s2.spec.all') },
                  ...phases.map((p) => ({ value: p, label: p })),
                ]}
              />
              <NativeSelect
                label={t('s2.spec.priority')}
                value={filter.priority}
                onChange={(e) => setFilter({ ...filter, priority: e.currentTarget.value })}
                data={[
                  { value: ALL, label: t('s2.spec.all') },
                  ...PRIORITY_KEYS.map((k) => ({ value: k, label: t(`s2.spec.priorities.${k}`) })),
                ]}
              />
            </div>
            <TableCard title={t('s2.spec.fr')} count={rows.fr.length}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">{t('s2.spec.colCode')}</th>
                    <th scope="col">{t('s2.spec.colStatement')}</th>
                    <th scope="col">{t('s2.spec.colBrq')}</th>
                    <th scope="col">{t('s2.spec.colPriority')}</th>
                    <th scope="col">{t('s2.spec.colPhase')}</th>
                    <th scope="col">{t('s2.spec.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.fr.map((r) => (
                    <tr
                      key={`${r.docId}-${r.code}-${r.line}`}
                      data-code={r.code}
                      className={r.problems.length > 0 ? 'bad' : undefined}
                    >
                      <td>
                        <CodeLink code={r.code} base={base} />
                      </td>
                      <td>{r.statement}</td>
                      <td>
                        {r.problems.includes('noBrq') ? (
                          <Badge tone="red">{t('s2.spec.noBrq')}</Badge>
                        ) : (
                          r.brqs.map((c) => <CodeLink key={c} code={c} base={base} />)
                        )}
                      </td>
                      <td>
                        {r.problems.includes('priority') ? (
                          <Badge tone="red">{t('s2.spec.badPriority', { v: r.priority })}</Badge>
                        ) : (
                          r.priority
                        )}
                      </td>
                      <td>
                        {r.problems.includes('phase') ? (
                          <Badge tone="red">{t('s2.spec.badPhase', { v: r.phase })}</Badge>
                        ) : (
                          r.phase
                        )}
                      </td>
                      <td>
                        <RewriteButton
                          target={target(r.docId, r.line)}
                          code={r.code}
                          onOpen={setRewrite}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
            <TableCard title={t('s2.spec.br')} count={rows.br.length}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">{t('s2.spec.colCode')}</th>
                    <th scope="col">{t('s2.spec.colName')}</th>
                    <th scope="col">{t('s2.spec.colRule')}</th>
                    <th scope="col">{t('s2.spec.colResult')}</th>
                    <th scope="col">{t('s2.spec.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.br.map((r) => (
                    <tr key={`${r.docId}-${r.code}-${r.line}`} data-code={r.code}>
                      <td>
                        <CodeLink code={r.code} base={base} />
                      </td>
                      <td>{r.name}</td>
                      <td>{r.rule}</td>
                      <td>{r.result}</td>
                      <td>
                        <RewriteButton
                          target={target(r.docId, r.line)}
                          code={r.code}
                          onOpen={setRewrite}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
            <TableCard title={t('s2.spec.nfr')} count={rows.nfr.length}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">{t('s2.spec.colCode')}</th>
                    <th scope="col">{t('s2.spec.colStatement')}</th>
                    <th scope="col">{t('s2.spec.colTarget')}</th>
                    <th scope="col">{t('s2.spec.colVerify')}</th>
                    <th scope="col">{t('s2.spec.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.nfr.map((r) => (
                    <tr
                      key={`${r.docId}-${r.code}-${r.line}`}
                      data-code={r.code}
                      className={r.noTarget ? 'bad' : undefined}
                    >
                      <td>
                        <CodeLink code={r.code} base={base} />
                      </td>
                      <td>{r.statement}</td>
                      <td>
                        {r.noTarget ? <Badge tone="red">{t('s2.spec.noTarget')}</Badge> : r.target}
                      </td>
                      <td>{r.verify}</td>
                      <td>
                        <RewriteButton
                          target={target(r.docId, r.line)}
                          code={r.code}
                          onOpen={setRewrite}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          </div>
        )}
        <RewriteDialog
          projectId={projectId}
          target={rewrite}
          onClose={() => setRewrite(undefined)}
        />
      </Screen>
    </AppShell>
  );
}
