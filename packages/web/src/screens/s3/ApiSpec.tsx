/**
 * SCR-45 Đặc tả API và đối chiếu (FR-S3-08, FR-S3-09, FR-S3-10, FR-S3-13; TSK-096).
 *
 * - Điểm cuối: đọc từ bảng điểm cuối được sinh trong các DDD bản gốc (cột "Phương thức và đường dẫn",
 *   "Thao tác", SCR, FR, "Mã lỗi"), vì giai đoạn 3 không có điểm cuối liệt kê `endpoints.yaml`.
 * - Khác biệt: `compareApiSpec` chạy khi mở màn hình và khi bấm "Chạy đối chiếu" (BR-S3-21); kết quả
 *   không được lưu. Đặc tả không đọc được là ERR-S3-03 kèm vị trí; danh sách điểm cuối vẫn hiện.
 * - Hợp đồng tích hợp theo mã API của SRS (`listIntegrationApis`; DEF-P4-044): mỗi mã API kèm thao tác
 *   của hợp đồng trong `integrations.yaml`, cùng ô lọc với bảng điểm cuối.
 * - Từ một khác biệt: "Mở đặc tả" mở DDD chứa thao tác (SCR-07); "Tạo CR trên SRS" mở biểu mẫu CR đã
 *   điền mã API (FR-S3-13). Máy chủ kiểm quyền tạo CR (Người soạn).
 */
import { Button, TextInput } from '@mantine/core';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { isApiError, type ApiError, type Ok, type Schemas } from '../../api/client.js';
import { useApi, useSession, type DocumentView } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { CodeLink } from '../s2/SrsData.js';
import {
  cellAt,
  CodeList,
  codesIn,
  columnIndex,
  crLink,
  markdownTables,
  projectBase,
  s3Path,
  useStageViews,
} from './Architecture.js';

export type ApiDiff = Schemas['ApiDiff'];

export function useApiDiff(projectId: string): UseQueryResult<ApiDiff[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', projectId, 's3', 'api-diff'],
    queryFn: ({ signal }) =>
      api.call('compareApiSpec', `/projects/${encodeURIComponent(projectId)}/s3/api-diff`, {
        method: 'POST',
        signal,
      }),
  });
}

export type IntegrationApi = Ok<'listIntegrationApis'>['contracts'][number];

export function useIntegrationApis(projectId: string): UseQueryResult<IntegrationApi[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', projectId, 's3', 'integrations'],
    queryFn: async ({ signal }) =>
      (
        await api.call(
          'listIntegrationApis',
          `/projects/${encodeURIComponent(projectId)}/s3/integrations`,
          { signal },
        )
      ).contracts,
  });
}

/** Lọc hợp đồng theo chuỗi (mã API, tên, thành phần, thao tác); không phân biệt hoa thường. */
export function filterIntegrationApis(
  rows: readonly IntegrationApi[],
  q: string,
): IntegrationApi[] {
  const s = q.trim().toLowerCase();
  if (s === '') return [...rows];
  return rows.filter((r) =>
    [r.api, r.name, r.component, ...r.operations].some((x) => x.toLowerCase().includes(s)),
  );
}

export interface EndpointRow {
  readonly docId: string;
  readonly line: number;
  /** Phương thức và đường dẫn, ví dụ `GET /projects/{projectId}/s3/threats`. */
  readonly route: string;
  readonly operation: string;
  readonly scr: readonly string[];
  readonly fr: readonly string[];
  readonly errors: readonly string[];
}

const EP_COLS = {
  route: /^(phương thức và đường dẫn|method and path|method & path)$/i,
  operation: /^(thao tác|operation|operationid)$/i,
  scr: /^scr$/i,
  fr: /^fr$/i,
  errors: /^(mã lỗi|errors?|error codes?)$/i,
};

/** Điểm cuối trong bảng điểm cuối của các DDD (bỏ dòng tiêu đề nhóm in đậm). Hàm thuần. */
export function endpointRows(views: readonly DocumentView[]): EndpointRow[] {
  const out: EndpointRow[] = [];
  for (const v of views)
    for (const tb of markdownTables(v.document.docId, v.source)) {
      const col = (p: RegExp) => columnIndex(tb.header, p);
      const route = col(EP_COLS.route);
      const operation = col(EP_COLS.operation);
      if (route < 0 || operation < 0) continue;
      const c = { scr: col(EP_COLS.scr), fr: col(EP_COLS.fr), errors: col(EP_COLS.errors) };
      for (const r of tb.rows) {
        const op = cellAt(r, operation);
        if (op === '') continue;
        out.push({
          docId: tb.docId,
          line: r.line,
          route: cellAt(r, route),
          operation: op,
          scr: codesIn(cellAt(r, c.scr)),
          fr: codesIn(cellAt(r, c.fr)),
          errors: codesIn(cellAt(r, c.errors)),
        });
      }
    }
  return out;
}

/** Lọc điểm cuối theo chuỗi (đường dẫn, thao tác, mã); không phân biệt hoa thường. */
export function filterEndpoints(rows: readonly EndpointRow[], q: string): EndpointRow[] {
  const s = q.trim().toLowerCase();
  if (s === '') return [...rows];
  return rows.filter((r) =>
    [r.route, r.operation, ...r.scr, ...r.fr, ...r.errors].some((x) => x.toLowerCase().includes(s)),
  );
}

export const DIFF_TONE: Readonly<Record<ApiDiff['attribute'], Tone>> = {
  missing_in_ddd: 'red',
  extra_in_ddd: 'yellow',
  type: 'yellow',
  required: 'yellow',
};

/** Vị trí của ERR-S3-03 ("tệp:dòng"), từ chi tiết lỗi của máy chủ. */
export function specErrorAt(e: unknown): string {
  if (!isApiError(e)) return '';
  const file = typeof e.details['file'] === 'string' ? e.details['file'] : '';
  const line = Number(e.details['line']);
  const path = typeof e.details['path'] === 'string' ? e.details['path'] : '';
  return [file, Number.isFinite(line) && line > 0 ? String(line) : '', path]
    .filter((x) => x !== '')
    .join(':');
}

export function ApiSpec() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const session = useSession();
  const ddd = useStageViews(projectId, 'DDD');
  const diff = useApiDiff(projectId);
  const contracts = useIntegrationApis(projectId);
  const [q, setQ] = useState('');
  const base = projectBase(projectId);
  const endpoints = endpointRows(ddd.views ?? []);
  const specError = isApiError(diff.error) && diff.error.code === 'ERR-S3-03';
  const diffs = diff.data ?? [];
  // Lỗi đọc dữ liệu (không phải ERR-S3-03) là trạng thái lỗi của màn hình.
  const loadError = ddd.error ?? (diff.isError && !specError ? diff.error : undefined);
  const state = loadError
    ? 'error'
    : !ddd.views || diff.isPending
      ? 'loading'
      : endpoints.length === 0 && !specError && diffs.length === 0
        ? 'empty'
        : 'default';
  const shown = filterEndpoints(endpoints, q);
  // Hợp đồng không đọc được đã báo ERR-S3-03 ở đầu màn hình; bảng này khi đó trống.
  const apis = filterIntegrationApis(contracts.data ?? [], q);
  const docOf = (op: string | undefined) =>
    op ? endpoints.find((e) => e.operation === op)?.docId : undefined;

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-45" state={state}>
        <PageHeader
          title={t('s3b.api.title')}
          sub={t('s3b.api.sub')}
          actions={
            <div className="row">
              {diff.isSuccess ? (
                diffs.length > 0 ? (
                  <Badge tone="red">{t('s3b.api.diffBadge', { n: diffs.length })}</Badge>
                ) : (
                  <Badge tone="green">{t('s3b.api.noDiffBadge')}</Badge>
                )
              ) : null}
              <Button
                variant="default"
                loading={diff.isFetching}
                onClick={() => void diff.refetch()}
              >
                {t('s3b.api.run')}
              </Button>
            </div>
          }
        />
        {state === 'error' ? (
          <ErrorAlert
            error={loadError}
            onRetry={() => {
              ddd.refetch();
              void diff.refetch();
            }}
          />
        ) : state === 'loading' ? (
          <LoadingBlock rows={7} />
        ) : state === 'empty' ? (
          <EmptyState
            title={t('s3b.api.emptyTitle')}
            action={
              <Link className="btn primary" to={s3Path(base, 'dataModel')}>
                {t('s3b.api.toDataModel')}
              </Link>
            }
          >
            {t('s3b.api.emptyBody')}
          </EmptyState>
        ) : (
          <div className="stack">
            {specError ? (
              <div className="alert t-red" role="alert" data-err="ERR-S3-03">
                <span className="a-t">{t('s3b.api.specError')}</span>
                <span>
                  {t('s3b.api.specErrorAt', { at: specErrorAt(diff.error) || '?' })}{' '}
                  <span className="mono">ERR-S3-03</span>
                </span>
              </div>
            ) : null}
            <div className="grid g4" data-testid="api-stats">
              <div className="stat">
                <span className="l">{t('s3b.api.endpoints')}</span>
                <span className="v">{endpoints.length}</span>
              </div>
              <div className="stat">
                <span className="l">{t('s3b.api.apisWithDiff')}</span>
                <span className="v">{specError ? '–' : new Set(diffs.map((d) => d.api)).size}</span>
              </div>
              <div className="stat">
                <span className="l">{t('s3b.api.diffs')}</span>
                <span className="v">{specError ? '–' : diffs.length}</span>
              </div>
            </div>
            <section className="card">
              <div className="card-h">
                <h2>{t('s3b.api.endpointList')}</h2>
                <TextInput
                  aria-label={t('s3b.api.search')}
                  placeholder={t('s3b.api.search')}
                  value={q}
                  onChange={(e) => setQ(e.currentTarget.value)}
                  size="xs"
                />
              </div>
              <div className="card-b flush">
                {shown.length === 0 ? (
                  <p className="dim card-b">{t('s3b.api.noEndpoints')}</p>
                ) : (
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.api.endpointList')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.api.colRoute')}</th>
                          <th scope="col">{t('s3b.api.colOperation')}</th>
                          <th scope="col">{t('s3b.api.colScr')}</th>
                          <th scope="col">{t('s3b.api.colFr')}</th>
                          <th scope="col">{t('s3b.api.colErrors')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shown.map((e) => (
                          <tr key={`${e.docId}:${e.line}`} data-operation={e.operation}>
                            <td>
                              <span className="code">{e.route}</span>
                            </td>
                            <td>{e.operation}</td>
                            <td>
                              <CodeList codes={e.scr} base={base} />
                            </td>
                            <td>
                              <CodeList codes={e.fr} base={base} />
                            </td>
                            <td>
                              <CodeList codes={e.errors} base={base} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
            <section className="card" data-testid="integration-apis">
              <div className="card-h">
                <h2>{t('s3b.api.apiList')}</h2>
              </div>
              <div className="card-b flush">
                {apis.length === 0 ? (
                  <p className="dim card-b">{t('s3b.api.noApis')}</p>
                ) : (
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.api.apiList')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.api.colApi')}</th>
                          <th scope="col">{t('s3b.api.colName')}</th>
                          <th scope="col">{t('s3b.api.colComponent')}</th>
                          <th scope="col">{t('s3b.api.colTransport')}</th>
                          <th scope="col">{t('s3b.api.colOps')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {apis.map((c) => (
                          <tr key={c.api} data-api={c.api}>
                            <td>
                              <CodeLink code={c.api} base={base} />
                            </td>
                            <td>{c.name}</td>
                            <td>
                              <CodeList codes={[c.component]} base={base} />
                            </td>
                            <td>{c.transport}</td>
                            <td>
                              {c.operations.map((o, i) => (
                                <span key={o}>
                                  {i > 0 ? ', ' : null}
                                  <span className="code">{o}</span>
                                </span>
                              ))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
            <section className="card">
              <div className="card-h">
                <h2>{t('s3b.api.diffList')}</h2>
              </div>
              <div className="card-b flush">
                {specError ? (
                  <p className="dim card-b">{t('s3b.api.notRun')}</p>
                ) : diffs.length === 0 ? (
                  <p className="dim card-b">{t('s3b.api.noDiffs')}</p>
                ) : (
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.api.diffList')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.api.colSubject')}</th>
                          <th scope="col">{t('s3b.api.colSrs')}</th>
                          <th scope="col">{t('s3b.api.colDdd')}</th>
                          <th scope="col">{t('s3b.api.colKind')}</th>
                          <th scope="col">
                            <span className="vh">{t('s3b.api.colActions')}</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {diffs.map((d, i) => {
                          const doc = docOf(d.operation);
                          const none = t('s3b.api.none');
                          return (
                            <tr
                              key={`${d.api}:${d.subject}:${d.name}:${d.attribute}:${i}`}
                              data-api={d.api}
                              className={d.attribute === 'missing_in_ddd' ? 'bad' : 'flag'}
                            >
                              <td>
                                <CodeLink code={d.api} base={base} />{' '}
                                {t(`s3b.api.subject.${d.subject}`, { name: d.name })}
                              </td>
                              <td>{d.srsValue ?? (d.attribute === 'extra_in_ddd' ? none : '')}</td>
                              <td>
                                {d.operation ? <span className="code">{d.operation}</span> : null}
                                {d.operation ? ' ' : null}
                                {d.dddValue ?? (d.attribute === 'missing_in_ddd' ? none : '')}
                              </td>
                              <td>
                                <Badge tone={DIFF_TONE[d.attribute]}>
                                  {t(`s3b.api.attr.${d.attribute}`)}
                                </Badge>
                              </td>
                              <td>
                                <div className="row">
                                  {doc ? (
                                    <Link
                                      className="btn sm"
                                      to={`${base}/doc/${encodeURIComponent(doc)}`}
                                      aria-label={t('s3b.api.openSpecFor', {
                                        op: d.operation ?? '',
                                      })}
                                    >
                                      {t('s3b.api.openSpec')}
                                    </Link>
                                  ) : null}
                                  <Button
                                    size="xs"
                                    variant="default"
                                    aria-label={t('s3b.common.crFor', { code: d.api })}
                                    onClick={() => void navigate(crLink(base, d.api))}
                                  >
                                    {t('s3b.common.cr')}
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
            <div className="row">
              <Link className="btn" to={s3Path(base, 'threats')}>
                {t('s3b.api.toThreats')}
              </Link>
            </div>
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
