/**
 * SCR-34 Màn hình và wireframe (FR-S2-08; TSK-087). Chỉ đọc, mọi quyền.
 *
 * Danh sách SCR từ bảng khai báo SCR của các SRS bản gốc: mã, tên, FR, quyền, số trường của bảng
 * trường (bảng có cột Trường, Loại đứng sau dòng "SCR-n ..."; không có thì "Chưa có"). Chọn một SCR
 * thì hiện mục đích, phân quyền, bảng trường và sơ đồ bố cục vùng nếu mục của SCR có khối mermaid;
 * nút "Viết lại mục" cho mục chứa SCR (FR-S2-12).
 */
import { Button } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession, type DocumentView } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Mermaid } from '../../components/Mermaid.js';
import { Badge } from '../../components/StatusBadge.js';
import {
  diagramBlocks,
  fieldTables,
  scrRows,
  sectionAt,
  type FieldTable,
  type ScrRow,
} from './s2-text.js';
import {
  CodeLink,
  docLink,
  RewriteButton,
  RewriteDialog,
  rewriteTargetOf,
  srsState,
  useSrsViews,
  type RewriteTarget,
} from './SrsData.js';

export interface ScreenSpec extends ScrRow {
  readonly fields: FieldTable | undefined;
  /** Khối mermaid trong mục chứa dòng SCR (sơ đồ bố cục vùng). */
  readonly wireframe: string | undefined;
}

/** SCR kèm bảng trường (theo mã trong dòng dẫn) và sơ đồ của mục chứa SCR. */
export function screenSpecs(views: readonly DocumentView[]): ScreenSpec[] {
  const fields = views.flatMap((v) => fieldTables(v.document.docId, v.source));
  return views.flatMap((v) => {
    const blocks = diagramBlocks(v.document.docId, v.source);
    return scrRows(v.document.docId, v.source).map((r) => {
      const s = sectionAt(v.sections, r.line);
      const wire = blocks.find(
        (b) => s && b.line >= s.lineStart && b.line <= s.lineEnd && b.source.includes(r.code),
      );
      return {
        ...r,
        fields: fields.find((f) => f.scr === r.code),
        wireframe: wire?.source,
      };
    });
  });
}

function Detail({
  spec,
  view,
  base,
  onRewrite,
  views,
}: {
  readonly spec: ScreenSpec;
  readonly view: DocumentView | undefined;
  readonly base: string;
  readonly onRewrite: (t: RewriteTarget) => void;
  readonly views: readonly DocumentView[];
}) {
  const { t } = useTranslation();
  const title = t('s2.screens.detail', { code: spec.code, name: spec.name });
  return (
    <section className="card" aria-label={title} data-testid="screen-detail">
      <div className="card-h">
        <h2>{title}</h2>
        <div className="row">
          <Link to={docLink(base, view, spec.docId, spec.line)}>{t('s2.screens.openDoc')}</Link>
          <RewriteButton
            target={rewriteTargetOf(views, spec.docId, spec.line)}
            code={spec.code}
            onOpen={onRewrite}
          />
        </div>
      </div>
      <div className="card-b stack">
        <dl className="kv">
          <dt>{t('s2.screens.purpose')}</dt>
          <dd>{spec.purpose}</dd>
          <dt>{t('s2.screens.colPermission')}</dt>
          <dd>{spec.permission}</dd>
        </dl>
        <h3>{t('s2.screens.wireframe')}</h3>
        {spec.wireframe ? (
          <Mermaid code={spec.wireframe} />
        ) : (
          <p className="dim">{t('s2.screens.noWireframe')}</p>
        )}
        <h3>{t('s2.screens.fields')}</h3>
        {spec.fields ? (
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s2.screens.fields')}>
            <table className="tbl">
              <thead>
                <tr>
                  {spec.fields.header.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {spec.fields.rows.map((r) => (
                  <tr key={r.line}>
                    {r.cells.map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dim">{t('s2.screens.noFields')}</p>
        )}
      </div>
    </section>
  );
}

export function Screens() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const data = useSrsViews(projectId);
  const [selected, setSelected] = useState<string | undefined>();
  const [rewrite, setRewrite] = useState<RewriteTarget | undefined>();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const views = data.views ?? [];
  const specs = data.views ? screenSpecs(data.views) : undefined;
  const state = srsState(data, specs !== undefined && specs.length === 0);
  const current = specs?.find((s) => s.code === selected) ?? specs?.[0];
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-34" state={state}>
        <PageHeader
          title={t('s2.screens.title')}
          sub={t('s2.screens.sub')}
          actions={
            <Link className="btn" to={`${base}/stage/2/api`}>
              {t('s2.screens.toApi')}
            </Link>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={data.error} onRetry={data.refetch} />
        ) : state === 'loading' || !specs ? (
          <LoadingBlock />
        ) : state === 'empty' ? (
          <EmptyState title={t('s2.screens.emptyTitle')}>{t('s2.screens.emptyBody')}</EmptyState>
        ) : (
          <div className="stack">
            <section className="card">
              <div className="card-h">
                <h2>{t('s2.screens.list')}</h2>
                <Badge tone="gray">{specs.length}</Badge>
              </div>
              <div className="card-b flush">
                <div
                  className="tbl-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t('s2.screens.list')}
                >
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th scope="col">{t('s2.screens.colCode')}</th>
                        <th scope="col">{t('s2.screens.colName')}</th>
                        <th scope="col">{t('s2.screens.colFr')}</th>
                        <th scope="col">{t('s2.screens.colPermission')}</th>
                        <th scope="col">{t('s2.screens.colFields')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {specs.map((s) => (
                        <tr
                          key={`${s.docId}-${s.code}`}
                          data-code={s.code}
                          aria-selected={s.code === current?.code}
                        >
                          <td>
                            <CodeLink code={s.code} base={base} />
                          </td>
                          <td>
                            <Button
                              variant="subtle"
                              size="compact-sm"
                              onClick={() => setSelected(s.code)}
                            >
                              {s.name}
                            </Button>
                          </td>
                          <td>{s.frs}</td>
                          <td>{s.permission}</td>
                          <td>
                            {s.fields ? (
                              t('s2.screens.fieldCount', { n: s.fields.rows.length })
                            ) : (
                              <Badge tone="gray">{t('s2.screens.none')}</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
            {current ? (
              <Detail
                spec={current}
                view={views.find((v) => v.document.docId === current.docId)}
                base={base}
                onRewrite={setRewrite}
                views={views}
              />
            ) : null}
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
