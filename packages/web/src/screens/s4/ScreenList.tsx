/**
 * SCR-49 Danh sách SCR và trạng thái thiết kế (FR-S4-03, FR-S4-04; mục 7.1 của SRS-04; TSK-103). Mọi
 * quyền.
 *
 * Dữ liệu chính là `listScreenDesigns`: mỗi dòng một cặp (SCR, trạng thái) kèm phần máy chủ tính ở mức
 * SCR (trạng thái bắt buộc theo BR-S4-21, trạng thái còn thiếu, trường thiếu và trường thừa so với bảng
 * trường của SRS theo BR-S4-03, trạng thái thiết kế). Màn hình gộp theo SCR: mỗi dòng một SCR với số
 * trạng thái đã có trên số bắt buộc, trường thiếu, trường thừa, số ảnh chụp, số vi phạm khả năng truy
 * cập và số nhận xét Mới. Ba cột sau đọc riêng (`listScreenshots`, `listA11yViolations`,
 * `listDesignComments?status=new`) và không chặn bảng: còn đang đọc thì hiện "…", đọc lỗi thì để trống.
 * Số ảnh cần có là số trạng thái bắt buộc nhân số kích thước của dự án; ảnh được tính khi còn hiện tại
 * và có tệp (BR-S4-22). Cột ảnh đọc `listScreenshots?capture=false`: chỉ ảnh đã có trong repo và thư
 * mục đệm, không làm máy chủ chụp lại.
 */
import { NativeSelect } from '@mantine/core';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import type { ApiError, Schemas } from '../../api/client.js';
import { useApi, useProject, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { dataStateOf, EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import {
  s4aKeys,
  s4Link,
  s4Path,
  useScreenDesigns,
  type DesignStatus,
  type ScreenDesignView,
} from './DesignTokens.js';

export type Screenshot = Schemas['Screenshot'] & {
  readonly current?: boolean;
  readonly url?: string;
};
export type A11yViolation = Schemas['A11yViolation'];
export type DesignComment = Schemas['DesignComment'];

export const DESIGN_STATUSES: readonly DesignStatus[] = [
  'not_designed',
  'missing_states',
  'field_mismatch',
  'complete',
];

export const STATUS_TONE: Readonly<Record<DesignStatus, Tone>> = {
  not_designed: 'gray',
  missing_states: 'yellow',
  field_mismatch: 'red',
  complete: 'green',
};

/** Mức "nghiêm trọng" của vi phạm (BR-S4-24). */
export const isSevere = (impact: A11yViolation['impact']) =>
  impact === 'serious' || impact === 'critical';

export function useScreenshots(id: string): UseQueryResult<Screenshot[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4aKeys.screenshots(id),
    retry: false,
    queryFn: ({ signal }) =>
      // Chỉ đếm ảnh đã có: SCR-49 không làm máy chủ chụp lại ảnh trạng thái khác (BR-S4-22 chỉ chụp
      // lại khi tác tử review cần và khi mở SCR-51).
      api.call('listScreenshots', `${s4Path(id)}/screenshots`, {
        signal,
        query: { capture: false },
      }),
  });
}

export function useA11y(id: string): UseQueryResult<A11yViolation[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4aKeys.a11y(id),
    queryFn: ({ signal }) => api.call('listA11yViolations', `${s4Path(id)}/a11y`, { signal }),
  });
}

export function useNewComments(id: string): UseQueryResult<DesignComment[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4aKeys.newComments(id),
    queryFn: ({ signal }) =>
      api.call('listDesignComments', `${s4Path(id)}/comments`, {
        signal,
        query: { status: 'new' },
      }),
  });
}

/** Một dòng của SCR-49: một SCR. */
export interface ScreenRow {
  readonly scr: string;
  readonly name?: string;
  readonly status: DesignStatus;
  /** Có ít nhất một dòng trong `screens.yaml`. */
  readonly designed: boolean;
  /** Số trạng thái đã có. */
  readonly present: number;
  /** Số trạng thái bắt buộc; `undefined` khi máy chủ không biết (SCR ngoài SRS). */
  readonly required: number | undefined;
  readonly missingStates: readonly string[];
  readonly missingFields: readonly string[];
  readonly extraFields: readonly string[];
}

/**
 * Gộp các dòng (SCR, trạng thái) thành một dòng mỗi SCR, giữ thứ tự của máy chủ. Dòng thiếu phần tính
 * thêm (chỉ có phần của hợp đồng) được coi là đủ, chỉ đếm trạng thái có dòng. Hàm thuần.
 */
export function screenRows(designs: readonly ScreenDesignView[]): ScreenRow[] {
  const groups = new Map<string, ScreenDesignView[]>();
  for (const d of designs) {
    const g = groups.get(d.scr);
    if (g) g.push(d);
    else groups.set(d.scr, [d]);
  }
  return [...groups.entries()].map(([scr, rows]) => {
    const first = rows[0] as ScreenDesignView;
    const designed = rows.some((r) => r.designed !== false);
    const required = first.requiredStates ?? [];
    const missing = first.missingStates ?? [];
    const present =
      required.length > 0
        ? required.length - missing.length
        : new Set(
            rows.filter((r) => r.designed !== false && r.fileExists !== false).map((r) => r.state),
          ).size;
    const status: DesignStatus = first.designStatus ?? (designed ? 'complete' : 'not_designed');
    return {
      scr,
      ...(first.name === undefined ? {} : { name: first.name }),
      status,
      designed,
      present,
      required: required.length > 0 ? required.length : undefined,
      missingStates: missing,
      missingFields: first.missingFields ?? [],
      extraFields: first.extraFields ?? [],
    };
  });
}

/** Số theo mã SCR của một danh sách bất kỳ có `scr`. Hàm thuần. */
export function countByScr<T extends { readonly scr: string }>(
  rows: readonly T[],
  keep: (row: T) => boolean = () => true,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of rows) if (keep(r)) out.set(r.scr, (out.get(r.scr) ?? 0) + 1);
  return out;
}

/** Ảnh được tính: còn hiện tại và có tệp (BR-S4-22). */
export const countedShot = (s: Screenshot) => s.current !== false && s.url !== undefined;

/** Số kích thước chụp: cấu hình của dự án, nếu không thì số kích thước khác nhau trong ảnh. */
export function viewportCount(
  configured: readonly unknown[] | undefined,
  shots: readonly Screenshot[] | undefined,
): number {
  if (configured && configured.length > 0) return configured.length;
  return new Set((shots ?? []).map((s) => s.viewport)).size;
}

export interface ScreenStats {
  readonly total: number;
  /** SCR đã có thiết kế và đủ trạng thái bắt buộc. */
  readonly complete: number;
  /** SCR có trường thiếu hoặc trường thừa. */
  readonly fieldMismatch: number;
}

/** Ba chỉ số đầu của SCR-49 tính từ dòng. Hàm thuần. */
export function screenStats(rows: readonly ScreenRow[]): ScreenStats {
  return {
    total: rows.length,
    complete: rows.filter((r) => r.designed && r.missingStates.length === 0).length,
    fieldMismatch: rows.filter((r) => r.missingFields.length + r.extraFields.length > 0).length,
  };
}

const rowClass = (r: ScreenRow) =>
  r.status === 'field_mismatch'
    ? 'bad'
    : r.status === 'missing_states' || r.status === 'not_designed'
      ? 'flag'
      : undefined;

function FieldBadges({ fields }: { readonly fields: readonly string[] }) {
  return (
    <>
      {fields.map((f) => (
        <Badge key={f} tone="red">
          {f}
        </Badge>
      ))}
    </>
  );
}

/** Ô số của cột đọc riêng: "…" khi đang đọc, trống khi đọc lỗi. */
function Lazy({
  query,
  children,
}: {
  readonly query: Pick<UseQueryResult<unknown, unknown>, 'isPending' | 'isError'>;
  readonly children: () => string;
}) {
  const { t } = useTranslation();
  if (query.isError) return null;
  if (query.isPending) return <span aria-label={t('state.loading')}>…</span>;
  return <>{children()}</>;
}

export function ScreenList() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useScreenDesigns(projectId);
  const project = useProject(projectId);
  const shots = useScreenshots(projectId);
  const a11y = useA11y(projectId);
  const comments = useNewComments(projectId);
  const [params, setParams] = useSearchParams();
  const rows = screenRows(query.data ?? []);
  const state = dataStateOf(query, (d) => d.every((r) => r.designed === false));
  const filter = (params.get('status') ?? '') as DesignStatus | '';
  const shown = filter === '' ? rows : rows.filter((r) => r.status === filter);
  const stats = screenStats(rows);
  const views = viewportCount(project.data?.params?.viewports, shots.data);
  const shotCount = countByScr(shots.data ?? [], countedShot);
  const violationCount = countByScr(a11y.data ?? []);
  const commentCount = countByScr(comments.data ?? []);
  const severe = (a11y.data ?? []).filter((v) => isSevere(v.impact)).length;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-49" state={state}>
        <PageHeader
          title={t('s4a.list.title')}
          sub={t('s4a.list.sub')}
          actions={
            <>
              <Link className="btn primary" to={s4Link(projectId, 'prototype')}>
                {t('s4a.list.toPrototype')}
              </Link>
              <Link className="btn" to={s4Link(projectId, 'screenshots')}>
                {t('s4a.list.toScreenshots')}
              </Link>
              <Link className="btn" to={s4Link(projectId, 'a11y')}>
                {t('s4a.list.toA11y')}
              </Link>
            </>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s4a.list.emptyTitle')}
            action={
              <Link className="btn primary" to={`/p/${encodeURIComponent(projectId)}/stage/4`}>
                {t('s4a.list.toWorkspace')}
              </Link>
            }
          >
            {t('s4a.list.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid g4">
              <div className="stat" data-testid="stat-complete">
                <span className="l">{t('s4a.list.statComplete')}</span>
                <span className="v">
                  {stats.complete} / {stats.total}
                </span>
              </div>
              <div className="stat" data-testid="stat-fields">
                <span className="l">{t('s4a.list.statFields')}</span>
                <span className="v">{stats.fieldMismatch}</span>
              </div>
              <div className="stat" data-testid="stat-severe">
                <span className="l">{t('s4a.list.statSevere')}</span>
                <span className="v">
                  <Lazy query={a11y}>{() => String(severe)}</Lazy>
                </span>
              </div>
              <div className="stat" data-testid="stat-comments">
                <span className="l">{t('s4a.list.statComments')}</span>
                <span className="v">
                  <Lazy query={comments}>{() => String(comments.data?.length ?? 0)}</Lazy>
                </span>
              </div>
            </div>
            <div className="toolbar">
              <NativeSelect
                className="field"
                label={t('s4a.list.filterStatus')}
                value={filter}
                onChange={(e) => {
                  const v = e.currentTarget.value;
                  setParams(
                    (p) => {
                      const next = new URLSearchParams(p);
                      if (v === '') next.delete('status');
                      else next.set('status', v);
                      return next;
                    },
                    { replace: true },
                  );
                }}
                data={[
                  { value: '', label: t('s4a.list.allStatuses') },
                  ...DESIGN_STATUSES.map((s) => ({ value: s, label: t(`s4a.status.${s}`) })),
                ]}
              />
            </div>
            <div
              className="tbl-wrap"
              tabIndex={0}
              role="region"
              aria-label={t('s4a.list.tableLabel')}
            >
              <table className="tbl">
                <caption>
                  {t('s4a.list.caption', { shown: shown.length, total: rows.length })}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s4a.list.code')}</th>
                    <th scope="col">{t('s4a.list.screen')}</th>
                    <th scope="col" className="num">
                      {t('s4a.list.states')}
                    </th>
                    <th scope="col">{t('s4a.list.missingFields')}</th>
                    <th scope="col">{t('s4a.list.extraFields')}</th>
                    <th scope="col" className="num">
                      {t('s4a.list.screenshots')}
                    </th>
                    <th scope="col" className="num">
                      {t('s4a.list.violations')}
                    </th>
                    <th scope="col" className="num">
                      {t('s4a.list.newComments')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const needShots = (r.required ?? r.present) * views;
                    return (
                      <tr
                        key={r.scr}
                        className={rowClass(r)}
                        data-scr={r.scr}
                        data-status={r.status}
                      >
                        <td>
                          <Link className="code" to={s4Link(projectId, 'prototype', r.scr)}>
                            {r.scr}
                          </Link>
                        </td>
                        <td>
                          {r.name ?? ''}
                          {r.status === 'complete' ? null : (
                            <>
                              {' '}
                              <Badge tone={STATUS_TONE[r.status]}>
                                {t(`s4a.status.${r.status}`)}
                              </Badge>
                            </>
                          )}
                        </td>
                        <td
                          className="num"
                          title={
                            r.missingStates.length > 0
                              ? t('s4a.list.missingStates', { states: r.missingStates.join(', ') })
                              : undefined
                          }
                        >
                          {r.required === undefined ? r.present : `${r.present} / ${r.required}`}
                        </td>
                        <td>
                          <FieldBadges fields={r.missingFields} />
                        </td>
                        <td>
                          <FieldBadges fields={r.extraFields} />
                        </td>
                        <td className="num">
                          <Lazy query={shots}>
                            {() => {
                              const have = shotCount.get(r.scr) ?? 0;
                              return needShots > 0 ? `${have} / ${needShots}` : String(have);
                            }}
                          </Lazy>
                        </td>
                        <td className="num">
                          <Lazy query={a11y}>
                            {() => (r.designed ? String(violationCount.get(r.scr) ?? 0) : '')}
                          </Lazy>
                        </td>
                        <td className="num">
                          <Lazy query={comments}>{() => String(commentCount.get(r.scr) ?? 0)}</Lazy>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="row">
              <Link className="btn" to={s4Link(projectId, 'screenFlows')}>
                {t('s4a.list.toFlows')}
              </Link>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
