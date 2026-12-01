/**
 * SCR-46 Mô hình mối đe dọa (FR-S3-11; TSK-096). Mọi quyền, chỉ đọc.
 *
 * Dòng của bảng mối đe dọa trong các TSD bản gốc (`listThreats`, mục 5.6 của DDD-03). Bảng đầu gom các
 * cặp tài sản và ranh giới tin cậy có trong mô hình; bảng sau liệt kê mối đe dọa, biện pháp và NFR
 * hoặc CMP của biện pháp. Mối đe dọa chưa có biện pháp bị tô đỏ và đếm ở đầu trang (CHK-S3-10);
 * biện pháp chưa ghi NFR hoặc CMP có nhãn vàng.
 */
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import type { ApiError } from '../../api/client.js';
import { useApi, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { dataStateOf, EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { CodeList, projectBase, s3Path } from './Architecture.js';

/** Một dòng của bảng mối đe dọa (lược đồ `threats` là đối tượng tự do). */
export interface Threat {
  readonly no: string;
  readonly asset: string;
  readonly boundary: string;
  readonly threat: string;
  readonly mitigation: string;
  /** NFR hoặc CMP của biện pháp. */
  readonly owners: readonly string[];
  readonly line: number;
  /** Mã tài liệu TSD chứa dòng. */
  readonly docId: string;
}

export function useThreats(projectId: string): UseQueryResult<Threat[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', projectId, 's3', 'threats'],
    queryFn: async ({ signal }) => {
      const r = await api.call(
        'listThreats',
        `/projects/${encodeURIComponent(projectId)}/s3/threats`,
        { signal },
      );
      return r.threats as unknown as Threat[];
    },
  });
}

export const noMitigation = (x: Threat) => x.mitigation.trim() === '';

export interface AssetBoundary {
  readonly asset: string;
  readonly boundary: string;
  /** Số mối đe dọa của cặp. */
  readonly threats: number;
  /** Số mối đe dọa chưa có biện pháp của cặp. */
  readonly open: number;
}

/** Các cặp tài sản và ranh giới tin cậy, theo thứ tự xuất hiện. Hàm thuần. */
export function assetBoundaries(threats: readonly Threat[]): AssetBoundary[] {
  const out = new Map<string, AssetBoundary>();
  for (const x of threats) {
    const key = JSON.stringify([x.asset, x.boundary]);
    const old = out.get(key) ?? { asset: x.asset, boundary: x.boundary, threats: 0, open: 0 };
    out.set(key, {
      ...old,
      threats: old.threats + 1,
      open: old.open + (noMitigation(x) ? 1 : 0),
    });
  }
  return [...out.values()];
}

export function Threats() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useThreats(projectId);
  const base = projectBase(projectId);
  const state = dataStateOf(query, (d) => d.length === 0);
  const threats = query.data ?? [];
  const open = threats.filter(noMitigation).length;

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-46" state={state}>
        <PageHeader
          title={t('s3b.threats.title')}
          sub={t('s3b.threats.sub')}
          actions={
            state === 'default' ? (
              open > 0 ? (
                <Badge tone="red">{t('s3b.threats.openBadge', { n: open })}</Badge>
              ) : (
                <Badge tone="green">{t('s3b.threats.allMitigated')}</Badge>
              )
            ) : undefined
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : state === 'loading' ? (
          <LoadingBlock rows={7} />
        ) : state === 'empty' ? (
          <EmptyState
            title={t('s3b.threats.emptyTitle')}
            action={
              <Link className="btn primary" to={s3Path(base, 'architecture')}>
                {t('s3b.threats.toArchitecture')}
              </Link>
            }
          >
            {t('s3b.threats.emptyBody')}
          </EmptyState>
        ) : (
          <div className="stack">
            <section className="card">
              <div className="card-h">
                <h2>{t('s3b.threats.assets')}</h2>
              </div>
              <div className="card-b flush">
                <div
                  className="tbl-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t('s3b.threats.assets')}
                >
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th scope="col">{t('s3b.threats.colAsset')}</th>
                        <th scope="col">{t('s3b.threats.colBoundary')}</th>
                        <th scope="col" className="num">
                          {t('s3b.threats.colCount')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {assetBoundaries(threats).map((a) => (
                        <tr key={`${a.asset}\u0000${a.boundary}`}>
                          <td>{a.asset}</td>
                          <td>{a.boundary}</td>
                          <td className="num">
                            {a.threats}
                            {a.open > 0 ? (
                              <>
                                {' '}
                                <Badge tone="red">
                                  {t('s3b.threats.openShort', { n: a.open })}
                                </Badge>
                              </>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
            <section className="card">
              <div className="card-h">
                <h2>{t('s3b.threats.list')}</h2>
              </div>
              <div className="card-b flush">
                <div
                  className="tbl-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t('s3b.threats.list')}
                >
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th scope="col">{t('s3b.threats.colNo')}</th>
                        <th scope="col">{t('s3b.threats.colThreat')}</th>
                        <th scope="col">{t('s3b.threats.colAsset')}</th>
                        <th scope="col">{t('s3b.threats.colMitigation')}</th>
                        <th scope="col">{t('s3b.threats.colOwners')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {threats.map((x) => (
                        <tr
                          key={`${x.docId}:${x.line}`}
                          data-threat={x.no}
                          className={noMitigation(x) ? 'bad' : undefined}
                        >
                          <td>
                            <Link
                              to={`${base}/doc/${encodeURIComponent(x.docId)}`}
                              title={t('s3b.common.at', { doc: x.docId, line: x.line })}
                            >
                              {x.no}
                            </Link>
                          </td>
                          <td>{x.threat}</td>
                          <td>{x.asset}</td>
                          <td>
                            {noMitigation(x) ? (
                              <Badge tone="red">{t('s3b.threats.noMitigation')}</Badge>
                            ) : (
                              x.mitigation
                            )}
                          </td>
                          <td>
                            {x.owners.length > 0 ? (
                              <CodeList codes={x.owners} base={base} />
                            ) : noMitigation(x) ? null : (
                              <Badge tone="yellow">{t('s3b.threats.noOwner')}</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
            <div className="row">
              <Link className="btn" to={`${base}/stage/3`}>
                {t('s3b.threats.toWorkspace')}
              </Link>
            </div>
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
