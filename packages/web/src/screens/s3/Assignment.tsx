/**
 * SCR-43 Bảng gán FR, NFR vào CMP (FR-S3-06, FR-S3-13; TSK-096).
 *
 * Ma trận yêu cầu × CMP đọc từ `getAssignment` (dòng gán của mọi FR, NFR còn hiệu lực kèm pha, và
 * `AssignmentStats` của pha hiện tại, BR-S3-24); tên CMP lấy từ bảng `declares=CMP` của TSD. Đầu trang
 * đếm yêu cầu đã gán, chưa gán và CMP chưa có yêu cầu; dòng chưa gán thuộc pha hiện tại bị tô đỏ.
 *
 * Ô gán của dòng FR bấm được (DEF-P4-043; SRS-03 SCR-43 "sửa gán", Người soạn): mỗi lần bấm gọi
 * `saveFrAssignment` với CMP mới của FR (máy chủ ghi đè trong quy tắc gán và sinh lại bảng gán của TSD;
 * không có quyền là ERR-PRJ-05, TSD Đã ký là ERR-DOC-03). Ô của NFR chỉ đọc (gán NFR ở TSD). "Sửa bảng
 * gán" mở không gian giai đoạn 3 (SCR-06) để chạy lại tác tử soạn TSD. Mỗi dòng có nút mở biểu mẫu CR
 * trên SRS đã điền mã yêu cầu (FR-S3-13).
 */
import { Button, Checkbox, MultiSelect, Select } from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import type { ApiError, Schemas } from '../../api/client.js';
import { useApi, useProject, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { CodeLink } from '../s2/SrsData.js';
import {
  cmpItems,
  crLink,
  projectBase,
  s3Path,
  useStageViews,
  type CmpItem,
} from './Architecture.js';

export type AssignmentStats = Schemas['AssignmentStats'];

/** Một dòng của bảng gán (lược đồ `rows` của `getAssignment` là đối tượng tự do). */
export interface AssignmentRow {
  readonly code: string;
  readonly kind: 'FR' | 'NFR';
  readonly doc?: string;
  readonly phase?: number;
  readonly phaseText?: string;
  /** CMP chính, rồi CMP cùng tham gia. */
  readonly cmps: readonly string[];
  readonly statement: string;
  /** Cách đáp ứng (chỉ NFR). */
  readonly how?: string;
}

export interface AssignmentTable {
  readonly rows: readonly AssignmentRow[];
  readonly stats: AssignmentStats;
}

export function useAssignment(projectId: string): UseQueryResult<AssignmentTable, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', projectId, 's3', 'assignment'],
    queryFn: async ({ signal }) => {
      const r = await api.call(
        'getAssignment',
        `/projects/${encodeURIComponent(projectId)}/s3/assignment`,
        { signal },
      );
      return { rows: r.rows as unknown as AssignmentRow[], stats: r.stats };
    },
  });
}

/** Sửa gán một FR (DEF-P4-043); thành công thì thay bảng gán đang hiện bằng bảng máy chủ trả. */
export function useSaveFrAssignment(
  projectId: string,
): UseMutationResult<AssignmentTable, ApiError, { fr: string; cmps: string[] }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ fr, cmps }) => {
      const r = await api.call(
        'saveFrAssignment',
        `/projects/${encodeURIComponent(projectId)}/s3/assignment/${encodeURIComponent(fr)}`,
        { method: 'PUT', body: { cmps } },
      );
      return { rows: r.rows as unknown as AssignmentRow[], stats: r.stats };
    },
    onSuccess: (table) => qc.setQueryData(['project', projectId, 's3', 'assignment'], table),
  });
}

/** CMP của FR sau khi bấm ô `cmp`: bỏ nếu đang có, thêm vào cuối nếu chưa. Hàm thuần. */
export function toggleCmp(cmps: readonly string[], cmp: string): string[] {
  return cmps.includes(cmp) ? cmps.filter((c) => c !== cmp) : [...cmps, cmp];
}

/** Yêu cầu thuộc pha nhỏ hơn hoặc bằng `phase` (BR-S3-24); không đọc được pha thì luôn tính. */
export const inPhase = (row: AssignmentRow, phase: number | undefined) =>
  phase === undefined || row.phase === undefined || row.phase <= phase;

export interface AssignmentCounts {
  /** Yêu cầu của pha hiện tại. */
  readonly total: number;
  readonly assigned: number;
  readonly unassigned: readonly string[];
  readonly emptyCmps: readonly string[];
  /** Mọi CMP: của TSD, của dòng gán và CMP rỗng, theo thứ tự mã. */
  readonly cmps: readonly string[];
}

const byCode = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

/** Số liệu đầu trang. Hàm thuần. */
export function assignmentCounts(
  table: AssignmentTable,
  tsdCmps: readonly string[],
  phase: number | undefined,
): AssignmentCounts {
  const scoped = table.rows.filter((r) => inPhase(r, phase));
  const unassigned = table.stats.unassignedRequirements;
  const cmps = new Set([
    ...tsdCmps,
    ...table.rows.flatMap((r) => r.cmps),
    ...table.stats.emptyComponents,
  ]);
  return {
    total: scoped.length,
    assigned: scoped.filter((r) => !unassigned.includes(r.code)).length,
    unassigned,
    emptyCmps: table.stats.emptyComponents,
    cmps: [...cmps].sort(byCode),
  };
}

export type KindFilter = 'all' | 'FR' | 'NFR';

export interface MatrixFilter {
  readonly kind: KindFilter;
  readonly onlyUnassigned: boolean;
  /** CMP hiện thành cột; rỗng là mọi CMP. */
  readonly cmps: readonly string[];
}

/** Dòng và cột của ma trận theo bộ lọc. Hàm thuần. */
export function matrixOf(
  table: AssignmentTable,
  allCmps: readonly string[],
  f: MatrixFilter,
): { rows: AssignmentRow[]; cmps: string[] } {
  const unassigned = new Set(table.stats.unassignedRequirements);
  return {
    rows: table.rows.filter(
      (r) =>
        (f.kind === 'all' || r.kind === f.kind) && (!f.onlyUnassigned || unassigned.has(r.code)),
    ),
    cmps: f.cmps.length === 0 ? [...allCmps] : allCmps.filter((c) => f.cmps.includes(c)),
  };
}

const HINT_MAX = 5;

/** Một vài mã đầu, thêm "…" khi còn. */
const shortList = (codes: readonly string[]) =>
  codes.slice(0, HINT_MAX).join(', ') + (codes.length > HINT_MAX ? ', …' : '');

export function Assignment() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const session = useSession();
  const query = useAssignment(projectId);
  const save = useSaveFrAssignment(projectId);
  const project = useProject(projectId);
  const tsd = useStageViews(projectId, 'TSD');
  const [kind, setKind] = useState<KindFilter>('all');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [shown, setShown] = useState<string[]>([]);
  const base = projectBase(projectId);
  // Tên CMP là phần thêm: TSD lỗi hay đang tải thì cột chỉ ghi mã.
  const names = new Map<string, CmpItem>(cmpItems(tsd.views ?? []).map((c) => [c.code, c]));
  const phase = project.data?.currentPhase;
  const error = query.error ?? project.error;
  const state = error
    ? 'error'
    : !query.data || !project.data
      ? 'loading'
      : query.data.rows.length === 0
        ? 'empty'
        : 'default';
  const counts = query.data ? assignmentCounts(query.data, [...names.keys()], phase) : undefined;
  const label = (c: string) => {
    const n = names.get(c)?.name;
    return n ? `${c} ${n}` : c;
  };

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-43" state={state}>
        <PageHeader
          title={t('s3b.assign.title')}
          sub={t('s3b.assign.sub')}
          actions={
            <div className="row">
              {counts ? (
                counts.unassigned.length > 0 ? (
                  <Badge tone="red">
                    {t('s3b.assign.unassignedBadge', { n: counts.unassigned.length })}
                  </Badge>
                ) : (
                  <Badge tone="green">{t('s3b.assign.allAssigned')}</Badge>
                )
              ) : null}
              <Link className="btn primary" to={`${base}/stage/3`} title={t('s3b.assign.editHint')}>
                {t('s3b.assign.edit')}
              </Link>
            </div>
          }
        />
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void query.refetch();
              void project.refetch();
            }}
          />
        ) : state === 'loading' || !query.data || !counts ? (
          <LoadingBlock rows={7} />
        ) : state === 'empty' ? (
          <EmptyState
            title={t('s3b.assign.emptyTitle')}
            action={
              <Link className="btn primary" to={s3Path(base, 'architecture')}>
                {t('s3b.assign.toArchitecture')}
              </Link>
            }
          >
            {t('s3b.assign.emptyBody')}
          </EmptyState>
        ) : (
          (() => {
            const m = matrixOf(query.data, counts.cmps, { kind, onlyUnassigned, cmps: shown });
            const unassigned = new Set(counts.unassigned);
            return (
              <div className="stack">
                <div className="grid g4" data-testid="assign-stats">
                  <div className="stat">
                    <span className="l">{t('s3b.assign.assigned')}</span>
                    <span className="v">{`${counts.assigned} / ${counts.total}`}</span>
                    {phase !== undefined ? (
                      <span className="h">{t('s3b.assign.phaseHint', { n: phase })}</span>
                    ) : null}
                  </div>
                  <div className="stat">
                    <span className="l">{t('s3b.assign.unassigned')}</span>
                    <span className="v">{counts.unassigned.length}</span>
                    {counts.unassigned.length > 0 ? (
                      <span className="h">{shortList(counts.unassigned)}</span>
                    ) : null}
                  </div>
                  <div className="stat">
                    <span className="l">{t('s3b.assign.emptyCmps')}</span>
                    <span className="v">{counts.emptyCmps.length}</span>
                    <span className="h">
                      {counts.emptyCmps.length > 0
                        ? shortList(counts.emptyCmps)
                        : t('s3b.assign.ofCmps', { n: counts.cmps.length })}
                    </span>
                  </div>
                </div>
                <div className="row" role="group" aria-label={t('s3b.assign.filters')}>
                  <Select
                    label={t('s3b.assign.kind')}
                    value={kind}
                    allowDeselect={false}
                    onChange={(v) => setKind((v as KindFilter | null) ?? 'all')}
                    data={(['all', 'FR', 'NFR'] as const).map((k) => ({
                      value: k,
                      label: t(`s3b.assign.kindOpt.${k}`),
                    }))}
                  />
                  <MultiSelect
                    label={t('s3b.assign.columns')}
                    placeholder={shown.length === 0 ? t('s3b.assign.allCmps') : undefined}
                    value={shown}
                    onChange={setShown}
                    data={counts.cmps.map((c) => ({ value: c, label: label(c) }))}
                    searchable
                    clearable
                  />
                  <Checkbox
                    label={t('s3b.assign.onlyUnassigned')}
                    checked={onlyUnassigned}
                    onChange={(e) => setOnlyUnassigned(e.currentTarget.checked)}
                  />
                </div>
                {save.error ? <ErrorAlert error={save.error} /> : null}
                <div
                  className="tbl-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t('s3b.assign.matrix')}
                >
                  <table className="tbl">
                    <caption>
                      {t('s3b.assign.caption', {
                        rows: m.rows.length,
                        cols: m.cmps.length,
                        total: counts.cmps.length,
                      })}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('s3b.assign.colRequirement')}</th>
                        <th scope="col" className="num">
                          {t('s3b.assign.colPhase')}
                        </th>
                        {m.cmps.map((c) => (
                          <th scope="col" key={c} data-cmp={c}>
                            {label(c)}
                          </th>
                        ))}
                        <th scope="col">
                          <span className="vh">{t('s3b.assign.colActions')}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {m.rows.map((r) => (
                        <tr
                          key={r.code}
                          data-code={r.code}
                          className={unassigned.has(r.code) ? 'bad' : undefined}
                        >
                          <th scope="row" title={r.how ? `${r.statement} (${r.how})` : r.statement}>
                            <CodeLink code={r.code} base={base} />
                          </th>
                          <td className="num">{r.phaseText ?? r.phase ?? ''}</td>
                          {m.cmps.map((c) => (
                            <td key={c}>
                              <input
                                type="checkbox"
                                checked={r.cmps.includes(c)}
                                disabled={r.kind !== 'FR' || save.isPending}
                                onChange={() =>
                                  save.mutate({ fr: r.code, cmps: toggleCmp(r.cmps, c) })
                                }
                                aria-label={t('s3b.assign.cell', { code: r.code, cmp: c })}
                              />
                            </td>
                          ))}
                          <td>
                            <Button
                              size="xs"
                              variant="default"
                              aria-label={t('s3b.common.crFor', { code: r.code })}
                              onClick={() => void navigate(crLink(base, r.code))}
                            >
                              {t('s3b.common.cr')}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="row">
                  <Link className="btn" to={s3Path(base, 'dataModel')}>
                    {t('s3b.assign.toDataModel')}
                  </Link>
                </div>
              </div>
            );
          })()
        )}
      </Screen>
    </AppShell>
  );
}
