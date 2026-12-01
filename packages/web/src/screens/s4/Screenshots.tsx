/**
 * SCR-51 Thư viện ảnh chụp (FR-S4-07, BR-S4-22; mục 5.3 của DDD-04; TSK-104). Mọi quyền xem; chụp lại:
 * Người soạn.
 *
 * Ảnh theo SCR, trạng thái, kích thước (`listScreenshots`). Ảnh của trạng thái `default` nằm trong
 * repo; ảnh của trạng thái khác được máy chủ chụp lại vào thư mục đệm khi mở màn hình này. Ảnh trong
 * repo có commit khác commit gần nhất chạm tệp của màn hình là "Không còn hiện tại" và không được tính.
 * Nút "Chụp lại" (một SCR) và "Chụp lại tất cả" gọi `captureScreens`; cặp không mở được báo ERR-S4-04
 * kèm mã SCR, phần chụp được vẫn được ghi.
 *
 * Bộ lọc "Màn hình" mặc định là SCR đầu tiên: lấy cả bộ ảnh của mọi SCR buộc máy chủ chụp lại mọi
 * trạng thái khác `default`, chỉ làm khi người dùng chọn "Tất cả".
 */
import { Button, NativeSelect } from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { ApiError, isApiError, type Ok } from '../../api/client.js';
import { runEventsUrl, useApi, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import {
  byScr,
  byState,
  designedRows,
  lockProps,
  s4Api,
  s4Keys,
  s4Path,
  S4RoleNotice,
  scrCodes,
  shortCommit,
  useS4Roles,
  useScreenDesigns,
  useStateLabel,
  useViewports,
  viewportLabel,
  type ScreenDesignRow,
  type ViewportSize,
} from './Prototype.js';
import './s4b.css';

/** Thời gian chờ của lời gọi có thể phải mở trình duyệt để chụp (máy chủ chờ 30 giây mỗi trang). */
export const CAPTURE_TIMEOUT_MS = 15 * 60 * 1000;

/** Dòng của `listScreenshots` kèm các trường máy chủ thêm (báo cáo TSK-102). */
export interface ScreenshotRow {
  readonly scr: string;
  readonly state?: string;
  readonly viewport: string;
  readonly commit?: string;
  readonly file: string;
  readonly takenAt: string;
  readonly source?: 'repo' | 'cache';
  /** Ảnh còn hiện tại (BR-S4-22); vắng thì coi là hiện tại. */
  readonly current?: boolean;
  /** Địa chỉ tệp ảnh; vắng khi chỉ mục có dòng mà không có tệp. */
  readonly url?: string;
}

export const isCurrent = (s: ScreenshotRow) => s.current !== false;

export interface ShotStats {
  /** Số ảnh cần có: số cặp (SCR, trạng thái) đã thiết kế × số kích thước. */
  readonly needed: number;
  readonly current: number;
  readonly stale: number;
  readonly missing: number;
}

/**
 * Số liệu ở đầu SCR-51 trong phạm vi đang xem (`scr` vắng là mọi SCR). Ảnh thiếu = cặp (SCR, trạng
 * thái, kích thước) cần có mà không có ảnh hiện tại nào có tệp. Hàm thuần.
 */
export function shotStats(
  designs: readonly ScreenDesignRow[],
  shots: readonly ScreenshotRow[],
  viewports: readonly ViewportSize[],
  scr: string | undefined,
): ShotStats {
  const pairs = designs.filter((d) => scr === undefined || d.scr === scr);
  const key = (s: string, st: string | undefined, v: string) =>
    JSON.stringify([s, st ?? 'default', v]);
  const have = new Set(
    shots
      .filter((s) => isCurrent(s) && s.url !== undefined)
      .map((s) => key(s.scr, s.state, s.viewport)),
  );
  let missing = 0;
  for (const d of pairs)
    for (const v of viewports) if (!have.has(key(d.scr, d.state, v.name))) missing += 1;
  return {
    needed: pairs.length * viewports.length,
    current: shots.filter(isCurrent).length,
    stale: shots.filter((s) => !isCurrent(s)).length,
    missing,
  };
}

export type ShotStatus = 'all' | 'current' | 'stale';

/** Lọc ảnh theo kích thước và tình trạng. Hàm thuần. */
export function filterShots(
  shots: readonly ScreenshotRow[],
  viewport: string,
  status: ShotStatus,
): ScreenshotRow[] {
  return shots.filter(
    (s) =>
      (viewport === '' || s.viewport === viewport) &&
      (status === 'all' || (status === 'current') === isCurrent(s)),
  );
}

/** Ảnh gom theo SCR, theo số SCR; trong mỗi SCR theo trạng thái rồi thứ tự kích thước. Hàm thuần. */
export function groupShots(
  shots: readonly ScreenshotRow[],
  viewports: readonly ViewportSize[],
): { scr: string; commit: string | undefined; shots: ScreenshotRow[] }[] {
  const rank = (v: string) => {
    const i = viewports.findIndex((x) => x.name === v);
    return i < 0 ? viewports.length : i;
  };
  const groups = new Map<string, ScreenshotRow[]>();
  for (const s of shots) groups.set(s.scr, [...(groups.get(s.scr) ?? []), s]);
  return [...groups.entries()]
    .sort(([a], [b]) => byScr(a, b))
    .map(([scr, list]) => {
      const sorted = [...list].sort(
        (a, b) =>
          byState(a.state ?? 'default', b.state ?? 'default') ||
          rank(a.viewport) - rank(b.viewport),
      );
      // Commit của màn hình: commit của ảnh trong repo nếu có, nếu không của ảnh đầu tiên.
      const commit = (sorted.find((s) => s.source === 'repo') ?? sorted[0])?.commit;
      return { scr, commit, shots: sorted };
    });
}

/** Kích thước kiểu điện thoại (cao hơn rộng) để hiện khung ảnh dọc. Hàm thuần. */
export const isPortrait = (name: string, viewports: readonly ViewportSize[]) => {
  const v = viewports.find((x) => x.name === name);
  return v !== undefined && v.height > v.width;
};

function useScreenshots(
  projectId: string,
  scr: string | undefined,
  enabled: boolean,
): UseQueryResult<ScreenshotRow[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4Keys.screenshots(projectId, scr),
    enabled,
    queryFn: async ({ signal }) =>
      (await api.call('listScreenshots', `${s4Api(projectId)}/screenshots`, {
        signal,
        query: { scr },
        timeoutMs: CAPTURE_TIMEOUT_MS,
      })) as unknown as ScreenshotRow[],
  });
}

export type CaptureOutcome = Ok<'captureScreens'>;

/**
 * `captureScreens`; thành công hay ERR-S4-04 (đã ghi phần chụp được) đều nạp lại ảnh và vi phạm.
 * Chạy nền (TSK-114): `onProgress` nhận `<đã xong>/<tổng số việc>`.
 */
export function useCapture(
  projectId: string,
  onProgress?: (message: string) => void,
): UseMutationResult<CaptureOutcome, ApiError, readonly string[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (screens) =>
      api.call('captureScreens', `${s4Api(projectId)}/capture`, {
        method: 'POST',
        body: screens.length > 0 ? { screens: [...screens] } : {},
        timeoutMs: CAPTURE_TIMEOUT_MS,
        job: {
          events: (runId) => runEventsUrl(projectId, runId),
          ...(onProgress ? { onProgress } : {}),
        },
      }),
    onSettled: () => qc.invalidateQueries({ queryKey: s4Keys.all(projectId) }),
  });
}

/** Hộp báo lỗi của lần chụp; ERR-S4-04 kèm mã SCR không mở được (`details.scr`). */
export function CaptureError({ error }: { readonly error: unknown }) {
  const { t } = useTranslation();
  const scr =
    isApiError(error) && error.code === 'ERR-S4-04' && typeof error.details['scr'] === 'string'
      ? error.details['scr']
      : undefined;
  return (
    <div className="stack tight">
      <ErrorAlert error={error} />
      {scr ? (
        <p className="dim" data-testid="failed-scr">
          {t('s4b.shots.failedScr', { scr })}
        </p>
      ) : null}
    </div>
  );
}

export function Screenshots() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const designs = useScreenDesigns(projectId);
  const roles = useS4Roles(projectId);
  const viewports = useViewports(projectId);
  const stateLabel = useStateLabel();
  const [progress, setProgress] = useState<string | undefined>();
  const capture = useCapture(projectId, setProgress);
  const [capturing, setCapturing] = useState<string | undefined>();
  const rows = designedRows(designs.data ?? []);
  const codes = scrCodes(rows);
  const scrParam = params.get('scr');
  // "*" là "Tất cả"; vắng là SCR đầu tiên.
  const scr = scrParam === '*' ? undefined : (scrParam ?? codes[0]);
  const shots = useScreenshots(projectId, scr, designs.data !== undefined);
  const viewport = params.get('viewport') ?? '';
  const status = (params.get('status') ?? 'all') as ShotStatus;
  const list = shots.data ?? [];
  const shown = filterShots(list, viewport, status);
  const error = designs.error ?? shots.error;
  const state = error
    ? 'error'
    : designs.data === undefined || shots.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const locked = roles.canEdit === false;
  const lockTitle = t('s4b.locked');
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next);
  };
  const run = (screens: readonly string[]) => {
    if (locked) return;
    setCapturing(screens[0] ?? '*');
    setProgress(undefined);
    capture.mutate(screens, {
      onSettled: () => {
        setCapturing(undefined);
        setProgress(undefined);
      },
    });
  };
  const stats = shotStats(rows, list, viewports, scr);
  const protoLink = (code: string, st?: string) =>
    `${s4Path(projectId, 'prototype')}/${encodeURIComponent(code)}${st && st !== 'default' ? `?state=${encodeURIComponent(st)}` : ''}`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-51" state={state}>
        <PageHeader
          title={t('s4b.shots.title')}
          sub={t('s4b.shots.sub')}
          actions={
            <>
              <Button
                loading={capture.isPending && capturing === '*'}
                onClick={() => run([])}
                {...lockProps(locked, lockTitle)}
              >
                {t('s4b.shots.captureAll')}
              </Button>
              <Link className="btn" to={s4Path(projectId, 'a11y')}>
                {t('s4b.shots.toA11y')}
              </Link>
            </>
          }
        />
        {locked && state === 'default' ? (
          <S4RoleNotice held={roles.held} needs={t('s4b.shots.needs')} />
        ) : null}
        {capture.isPending && progress !== undefined ? (
          <p className="dim" role="status" data-testid="job-progress">
            {t('s4b.shots.progress', { progress })}
          </p>
        ) : null}
        {capture.isError ? <CaptureError error={capture.error} /> : null}
        {capture.isSuccess ? (
          <p className="dim" role="status" data-testid="capture-done">
            {t('s4b.shots.captured', {
              shots: capture.data.screenshots.length,
              violations: capture.data.violations.length,
            })}
          </p>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void designs.refetch();
              void shots.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s4b.shots.emptyTitle')}
            action={
              <Link className="btn primary" to={s4Path(projectId, 'screenList')}>
                {t('s4b.toList')}
              </Link>
            }
          >
            {t('s4b.shots.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid g4" data-testid="shot-stats">
              <div className="stat">
                <span className="l">{t('s4b.shots.needed')}</span>
                <span className="v">{stats.needed}</span>
              </div>
              <div className="stat">
                <span className="l">{t('s4b.shots.current')}</span>
                <span className="v">{stats.current}</span>
              </div>
              <div className="stat">
                <span className="l">{t('s4b.shots.stale')}</span>
                <span className="v">{stats.stale}</span>
              </div>
              <div className="stat">
                <span className="l">{t('s4b.shots.missing')}</span>
                <span className="v">{stats.missing}</span>
              </div>
            </div>
            <div className="toolbar">
              <NativeSelect
                className="field"
                label={t('s4b.shots.screen')}
                value={scr ?? '*'}
                onChange={(e) => set('scr', e.currentTarget.value)}
                data={[
                  { value: '*', label: t('s4b.all') },
                  ...codes.map((c) => ({ value: c, label: c })),
                ]}
              />
              <NativeSelect
                className="field"
                label={t('s4b.shots.viewport')}
                value={viewport}
                onChange={(e) => set('viewport', e.currentTarget.value)}
                data={[
                  { value: '', label: t('s4b.all') },
                  ...viewports.map((v) => ({
                    value: v.name,
                    label: viewportLabel(v.name, viewports),
                  })),
                ]}
              />
              <NativeSelect
                className="field"
                label={t('s4b.shots.status')}
                value={status}
                onChange={(e) => set('status', e.currentTarget.value)}
                data={[
                  { value: 'all', label: t('s4b.all') },
                  { value: 'current', label: t('s4b.shots.isCurrent') },
                  { value: 'stale', label: t('s4b.shots.isStale') },
                ]}
              />
            </div>
            {shown.length === 0 ? (
              <p className="dim" data-testid="filter-empty">
                {t('s4b.shots.filterEmpty')}
              </p>
            ) : null}
            {groupShots(shown, viewports).map((g) => {
              const name = rows.find((r) => r.scr === g.scr && r.name)?.name;
              return (
                <section className="card" key={g.scr} data-scr-group={g.scr}>
                  <div className="card-h">
                    <h2>
                      <Link to={protoLink(g.scr)}>{g.scr}</Link>
                      {name ? ` ${name}` : ''}
                    </h2>
                    <div className="row">
                      {g.commit ? (
                        <span className="code">commit {shortCommit(g.commit)}</span>
                      ) : null}
                      <Button
                        size="xs"
                        variant="default"
                        loading={capture.isPending && capturing === g.scr}
                        aria-label={t('s4b.shots.recaptureOne', { scr: g.scr })}
                        onClick={() => run([g.scr])}
                        {...lockProps(locked, lockTitle)}
                      >
                        {t('s4b.shots.recapture')}
                      </Button>
                    </div>
                  </div>
                  <div className="card-b">
                    <div className="grid g4">
                      {g.shots.map((s) => {
                        const label = `${s.scr} · ${stateLabel(s.state)}`;
                        return (
                          <figure
                            className="shot"
                            key={`${s.source ?? ''}:${s.file}`}
                            data-file={s.file}
                          >
                            <div
                              className={`img${isPortrait(s.viewport, viewports) ? ' phone' : ''}`}
                            >
                              {s.url ? (
                                <img src={s.url} alt={`${label} · ${s.viewport}`} loading="lazy" />
                              ) : (
                                <span>{label}</span>
                              )}
                            </div>
                            <figcaption className="row">
                              <Badge tone="gray" plain>
                                {s.viewport}
                              </Badge>
                              <span className="dim">{stateLabel(s.state)}</span>
                              {isCurrent(s) ? (
                                <Badge tone="green">{t('s4b.shots.isCurrent')}</Badge>
                              ) : (
                                <Badge tone="yellow">{t('s4b.shots.isStale')}</Badge>
                              )}
                              {s.url ? null : <Badge tone="red">{t('s4b.shots.noFile')}</Badge>}
                            </figcaption>
                          </figure>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })}
            <div className="row">
              <Link className="btn" to={protoLink(scr ?? codes[0] ?? '')}>
                {t('s4b.shots.openPrototype')}
              </Link>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
