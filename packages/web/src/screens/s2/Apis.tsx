/**
 * SCR-35 Bảng API và mã lỗi (FR-S2-09; TSK-087). Chỉ đọc, mọi quyền.
 *
 * Gộp bảng khai báo API, EVT và ERR của các SRS bản gốc, giữ cột như bảng trong tài liệu (mỗi SRS
 * có thể ghi thêm cột). Số API, EVT, ERR ở đầu trang; "Xuất XLSX" mở SCR-09; mỗi dòng có nút
 * "Viết lại mục" (FR-S2-12).
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession, type DocumentView } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { tablesOf, type SrsTable } from './s2-text.js';
import {
  CodeLink,
  RewriteButton,
  RewriteDialog,
  rewriteTargetOf,
  srsState,
  useSrsViews,
  type RewriteTarget,
} from './SrsData.js';

export const INTERFACE_KINDS = ['API', 'EVT', 'ERR'] as const;
type Kind = (typeof INTERFACE_KINDS)[number];

export interface KindRows {
  /** Tiêu đề cột của bảng đầu tiên; bảng sau có cột khác thì ô thừa bị bỏ, ô thiếu để trống. */
  readonly header: readonly string[];
  readonly rows: readonly { docId: string; line: number; cells: readonly string[] }[];
}

/** Dòng có mã của các bảng khai báo `kind` trong mọi SRS. */
export function interfaceRows(views: readonly DocumentView[], kind: Kind): KindRows {
  const tables: SrsTable[] = views.flatMap((v) => tablesOf(v.document.docId, v.source, kind));
  const header = tables[0]?.header ?? [];
  const code = new RegExp(`^${kind}-`);
  return {
    header,
    rows: tables.flatMap((t) =>
      t.rows
        .filter((r) => code.test((r.cells[0] ?? '').trim()))
        .map((r) => ({
          docId: t.docId,
          line: r.line,
          cells: header.map((_, i) => r.cells[i] ?? ''),
        })),
    ),
  };
}

function KindTable({
  kind,
  data,
  base,
  views,
  onRewrite,
}: {
  readonly kind: Kind;
  readonly data: KindRows;
  readonly base: string;
  readonly views: readonly DocumentView[];
  readonly onRewrite: (t: RewriteTarget) => void;
}) {
  const { t } = useTranslation();
  const title = t(`s2.api.table.${kind}`);
  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
        <Badge tone="gray">{data.rows.length}</Badge>
      </div>
      {data.rows.length === 0 ? (
        <div className="card-b">
          <p className="dim">{t('s2.spec.noRows')}</p>
        </div>
      ) : (
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={title}>
            <table className="tbl">
              <thead>
                <tr>
                  {data.header.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                  <th scope="col">{t('s2.spec.colDoc')}</th>
                  <th scope="col">{t('s2.spec.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={`${r.docId}-${r.line}`} data-code={r.cells[0]}>
                    {r.cells.map((c, i) => (
                      <td key={i}>{i === 0 ? <CodeLink code={c} base={base} /> : c}</td>
                    ))}
                    <td>{r.docId}</td>
                    <td>
                      <RewriteButton
                        target={rewriteTargetOf(views, r.docId, r.line)}
                        code={r.cells[0] ?? ''}
                        onOpen={onRewrite}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export function Apis() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const data = useSrsViews(projectId);
  const [rewrite, setRewrite] = useState<RewriteTarget | undefined>();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const views = data.views ?? [];
  const all = data.views
    ? Object.fromEntries(INTERFACE_KINDS.map((k) => [k, interfaceRows(views, k)]))
    : undefined;
  const total = all ? INTERFACE_KINDS.reduce((n, k) => n + (all[k]?.rows.length ?? 0), 0) : 0;
  const state = srsState(data, all !== undefined && total === 0);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-35" state={state}>
        <PageHeader
          title={t('s2.api.title')}
          sub={t('s2.api.sub')}
          actions={
            <>
              <Link className="btn" to={`${base}/export`}>
                {t('s2.api.export')}
              </Link>
              <Link className="btn" to={`${base}/stage/2/diagrams`}>
                {t('s2.api.toDiagrams')}
              </Link>
            </>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={data.error} onRetry={data.refetch} />
        ) : state === 'loading' || !all ? (
          <LoadingBlock />
        ) : state === 'empty' ? (
          <EmptyState title={t('s2.api.emptyTitle')}>{t('s2.api.emptyBody')}</EmptyState>
        ) : (
          <div className="stack">
            <div className="row" data-testid="api-counts">
              {INTERFACE_KINDS.map((k) => (
                <Badge key={k} tone="blue">{`${k} ${all[k]?.rows.length ?? 0}`}</Badge>
              ))}
            </div>
            {INTERFACE_KINDS.filter((k) => k !== 'EVT' || (all[k]?.rows.length ?? 0) > 0).map(
              (k) => (
                <KindTable
                  key={k}
                  kind={k}
                  data={all[k] ?? { header: [], rows: [] }}
                  base={base}
                  views={views}
                  onRewrite={setRewrite}
                />
              ),
            )}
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
