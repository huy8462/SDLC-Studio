/**
 * Điểm cuối giai đoạn 8 bọc thành móc TanStack Query (mục 6 của DDD-08; TSK-175): tài liệu vận hành và
 * vi phạm (SCR-74), cảnh báo (SCR-75), chạy thử runbook (SCR-76), hướng dẫn sử dụng và độ phủ (SCR-77),
 * ảnh chụp hướng dẫn (SCR-78), release notes (SCR-79), mục cần cập nhật theo REL (SCR-80). Mỗi hàm gọi
 * đúng một `operationId` của openapi.yaml.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { API_BASE, type ApiError, type Schemas } from './client.js';
import { runEventsUrl, useApi, type AgentRun } from './endpoints.js';

export type OpsItem = Schemas['OpsItem'];
export type OpsStep = Schemas['OpsStep'];
export type TrialState = NonNullable<OpsItem['trialState']>;
export type Alert = Schemas['Alert'];
export type AlertLevel = Alert['level'];
export type TrialRun = Schemas['TrialRun'];
export type UgItem = Schemas['UgItem'];
export type ErrorHelp = Schemas['ErrorHelp'];
export type GuideShot = Schemas['Screenshot'];
export type CaptureStepFailure = Schemas['CaptureStepFailure'];
export type ReleaseNotes = Schemas['ReleaseNotes'];
export type UpdateItem = Schemas['UpdateItem'];
export type UpdateStatus = UpdateItem['status'];
export type S8Violation = Schemas['Violation'];
export type UiLanguage = 'vi' | 'en';

export interface UgCoverage {
  readonly missingScreens: string[];
  readonly missingErrors: string[];
  readonly errorHelp: ErrorHelp[];
  readonly itemIssues: S8Violation[];
}

export interface GuideShots {
  readonly screenshots: GuideShot[];
  readonly failures: CaptureStepFailure[];
}

const enc = encodeURIComponent;
const s8 = (id: string) => `/projects/${enc(id)}/s8`;

export const s8Keys = {
  opsItems: (id: string) => ['project', id, 's8', 'ops-items'] as const,
  opsCheck: (id: string) => ['project', id, 's8', 'ops-check'] as const,
  alerts: (id: string) => ['project', id, 's8', 'alerts'] as const,
  trialsAll: (id: string) => ['project', id, 's8', 'trials'] as const,
  trials: (id: string, ops: string) => ['project', id, 's8', 'trials', ops] as const,
  ugItems: (id: string) => ['project', id, 's8', 'ug-items'] as const,
  ugCoverage: (id: string) => ['project', id, 's8', 'ug-coverage'] as const,
  shotsAll: (id: string) => ['project', id, 's8', 'screenshots'] as const,
  shots: (id: string, rel: string) => ['project', id, 's8', 'screenshots', rel] as const,
  notes: (id: string, rel: string, language: UiLanguage) =>
    ['project', id, 's8', 'release-notes', rel, language] as const,
  updates: (id: string, rel: string) => ['project', id, 's8', 'updates', rel] as const,
};

// ---------------------------------------------------------------- tài liệu vận hành, cảnh báo

/** Mục OPS kèm trạng thái chạy thử (`listOpsItems`). */
export function useOpsItems(id: string): UseQueryResult<OpsItem[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.opsItems(id),
    queryFn: ({ signal }) => api.call('listOpsItems', `${s8(id)}/ops-items`, { signal }),
  });
}

/** Kiểm tài liệu vận hành (`checkOpsDocs`); tài liệu có chuỗi giống bí mật: ERR-S8-06. */
export function useOpsCheck(id: string): UseQueryResult<{ violations: S8Violation[] }, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.opsCheck(id),
    queryFn: ({ signal }) => api.call('checkOpsDocs', `${s8(id)}/ops-check`, { signal }),
    retry: false,
  });
}

export function useAlerts(id: string): UseQueryResult<Alert[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.alerts(id),
    queryFn: ({ signal }) => api.call('listAlerts', `${s8(id)}/alerts`, { signal }),
  });
}

export interface AlertBody {
  readonly name: string;
  readonly meaning: string;
  readonly level: AlertLevel;
  readonly emitter?: string;
  readonly cmp?: string;
  readonly ops?: string;
}

/** Khai báo cảnh báo (`addAlert`); tên trùng: ERR-S8-01. */
export function useAddAlert(id: string): UseMutationResult<Alert, ApiError, AlertBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('addAlert', `${s8(id)}/alerts`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s8Keys.alerts(id) }),
  });
}

/** Sửa cảnh báo (`saveAlert`); `alertId` là tên hiện tại của cảnh báo. */
export function useSaveAlert(
  id: string,
): UseMutationResult<Alert, ApiError, AlertBody & { readonly alertId: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, ...body }) =>
      api.call('saveAlert', `${s8(id)}/alerts/${enc(alertId)}`, { method: 'PUT', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s8Keys.alerts(id) }),
  });
}

// ---------------------------------------------------------------- chạy thử runbook

/** Lịch sử chạy thử (`listTrialRuns`), lọc theo mục OPS khi có `opsCode`; mỗi bản ghi kèm `stale`. */
export function useTrialRuns(id: string, opsCode = ''): UseQueryResult<TrialRun[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: opsCode === '' ? s8Keys.trialsAll(id) : s8Keys.trials(id, opsCode),
    queryFn: ({ signal }) =>
      api.call('listTrialRuns', `${s8(id)}/trials`, {
        signal,
        query: { opsCode: opsCode === '' ? undefined : opsCode },
      }),
  });
}

export interface TrialRunBody {
  readonly ops: string;
  readonly environment: string;
  readonly build: string;
  readonly date: string;
  readonly passed: boolean;
  readonly note?: string;
}

/** Ghi kết quả chạy thử (`addTrialRun`); production: ERR-S8-02. Máy chủ ghi người chạy và mã băm. */
export function useAddTrialRun(id: string): UseMutationResult<TrialRun, ApiError, TrialRunBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('addTrialRun', `${s8(id)}/trials`, { method: 'POST', body }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: s8Keys.trialsAll(id) });
      await qc.invalidateQueries({ queryKey: s8Keys.opsItems(id) });
    },
  });
}

// ---------------------------------------------------------------- hướng dẫn sử dụng, ảnh chụp

export function useUgItems(id: string): UseQueryResult<UgItem[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.ugItems(id),
    queryFn: ({ signal }) => api.call('listUgItems', `${s8(id)}/ug-items`, { signal }),
  });
}

/** SCR, ERR chưa có mục UG; mục xử lý lỗi; vấn đề của từng mục UG (`getUgCoverage`). */
export function useUgCoverage(id: string): UseQueryResult<UgCoverage, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.ugCoverage(id),
    queryFn: ({ signal }) => api.call('getUgCoverage', `${s8(id)}/ug-coverage`, { signal }),
  });
}

/** Ảnh hướng dẫn và bước không chụp được (`listGuideScreenshots`); `rel` rỗng là mọi REL. */
export function useGuideScreenshots(id: string, rel: string): UseQueryResult<GuideShots, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.shots(id, rel),
    queryFn: ({ signal }) =>
      api.call('listGuideScreenshots', `${s8(id)}/screenshots`, {
        signal,
        query: { rel: rel === '' ? undefined : rel },
      }),
  });
}

export interface CaptureBody {
  readonly rel: string;
  readonly environment: string;
  readonly ugCodes?: string[];
}

/**
 * Chụp ảnh hướng dẫn từ bản build của REL (`captureGuideScreens`, API-07). Lần chụp lâu: máy chủ chạy
 * nền thì đợi sự kiện `ended`. Môi trường sai: ERR-S8-03; bản build khác: ERR-S8-04.
 */
export function useCaptureGuideScreens(
  id: string,
  onProgress?: (message: string) => void,
): UseMutationResult<GuideShots, ApiError, CaptureBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('captureGuideScreens', `${s8(id)}/capture`, {
        method: 'POST',
        body,
        job: {
          events: (runId) => runEventsUrl(id, runId),
          ...(onProgress ? { onProgress } : {}),
        },
      }),
    // Lần chụp lỗi một phần vẫn ghi ảnh và bước không chụp được: làm mới cả khi lỗi.
    onSettled: () => qc.invalidateQueries({ queryKey: s8Keys.shotsAll(id) }),
  });
}

// ---------------------------------------------------------------- release notes, mục cần cập nhật

/** Release notes của một REL ở một ngôn ngữ (`getReleaseNotes`); chưa soạn thì máy chủ trả 404. */
export function useReleaseNotes(
  id: string,
  rel: string,
  language: UiLanguage,
): UseQueryResult<ReleaseNotes, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.notes(id, rel, language),
    queryFn: ({ signal }) =>
      api.call('getReleaseNotes', `${s8(id)}/release-notes/${enc(rel)}`, {
        signal,
        query: { language },
      }),
    enabled: rel !== '',
    retry: false,
  });
}

/** Chạy tác tử `release-notes` cho một REL (`composeReleaseNotes`); trả lần chạy (SCR-22). */
export function useComposeReleaseNotes(
  id: string,
  rel: string,
): UseMutationResult<AgentRun, ApiError, void> {
  const api = useApi();
  return useMutation({
    mutationFn: () =>
      api.call('composeReleaseNotes', `${s8(id)}/release-notes/${enc(rel)}`, { method: 'POST' }),
  });
}

export function useUpdateItems(id: string, rel: string): UseQueryResult<UpdateItem[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s8Keys.updates(id, rel),
    queryFn: ({ signal }) =>
      api.call('listUpdateItems', `${s8(id)}/updates/${enc(rel)}`, { signal }),
    enabled: rel !== '',
  });
}

export interface ResolveBody {
  /** Mã mục (OPS-nn, UG-nn). */
  readonly itemId: string;
  readonly status: 'updated' | 'no_change';
  readonly noChangeReason?: string;
}

/** Đổi trạng thái một mục cần cập nhật (`resolveUpdateItem`); `no_change` cần lý do 5 đến 500 ký tự. */
export function useResolveUpdateItem(
  id: string,
  rel: string,
): UseMutationResult<UpdateItem, ApiError, ResolveBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, ...body }) =>
      api.call('resolveUpdateItem', `${s8(id)}/updates/${enc(rel)}/${enc(itemId)}`, {
        method: 'PUT',
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s8Keys.updates(id, rel) }),
  });
}

/** Địa chỉ ảnh của thư viện ảnh hướng dẫn sử dụng (`downloadGuideScreenshot`, CR-016). */
export const guideShotUrl = (id: string, path: string) =>
  `${API_BASE}${s8(id)}/screenshots/file?path=${enc(path)}`;
