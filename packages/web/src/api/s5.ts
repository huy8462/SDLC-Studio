/**
 * Điểm cuối kế hoạch triển khai của giai đoạn 5 (mục 6 của DDD-05; TSK-124) bọc thành móc TanStack
 * Query cho SCR-53 (TSK-125). Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError, Body, Ok, Schemas } from './client.js';
import { useApi } from './endpoints.js';

export type WorkPlan = Schemas['WorkPlan'];
export type Task = Schemas['Task'];
export type TaskStep = Schemas['TaskStep'];
export type DeferredItem = Schemas['DeferredItem'];
export type PlanRevision = Schemas['PlanRevision'];
export type TaskStatus = Task['status'];
export type TaskLayer = Task['layer'];
export type WorkPlanBody = Body<'saveWorkPlan'>;

/** Dòng của bảng phủ thiết kế (`CoverageRow`, mục 5.1 của DDD-05). */
export interface CoverageRow {
  readonly kind: 'entity' | 'endpoint' | 'screen' | 'integration';
  readonly ref: string;
  readonly tasks: readonly string[];
  readonly earlier: readonly string[];
  readonly deferred?: string;
  readonly covered: boolean;
}

/** Dòng tiến độ theo lớp hoặc theo mốc (`ProgressRow`). */
export interface ProgressRow {
  readonly group: 'layer' | 'milestone';
  readonly key: string;
  readonly total: number;
  readonly byStatus: Readonly<Record<TaskStatus, number>>;
  readonly waiting: number;
  readonly needsReview: number;
}

/** TSK vượt ngưỡng cỡ (BR-S5-27). */
export interface SizeWarning {
  readonly task: string;
  readonly steps: number;
  readonly files: number;
}

/** `getWorkPlan` với các danh sách đã có kiểu (lược đồ chỉ ghi `list:object`). */
export interface WorkPlanView {
  readonly plan: WorkPlan;
  /** TSK của đợt theo mã; khi Đang sửa đổi là TSK đã áp tệp nháp (TSK mới mang mã tạm). */
  readonly tasks: readonly Task[];
  readonly coverage: readonly CoverageRow[];
  readonly coveragePercent: number;
  readonly progress: readonly ProgressRow[];
  readonly warnings: readonly SizeWarning[];
  readonly revision?: {
    readonly number: number;
    readonly reason: string;
    readonly changedTasks: readonly string[];
  };
}

export const TASK_STATUSES: readonly TaskStatus[] = [
  'new',
  'ready',
  'in_progress',
  'awaiting_accept',
  'accepted',
  'not_applicable',
];
export const TASK_LAYERS: readonly TaskLayer[] = [
  'database',
  'backend',
  'api',
  'frontend',
  'integration',
  'other',
];

const enc = encodeURIComponent;
const s5Path = (id: string) => `/projects/${enc(id)}/s5`;

export const s5Keys = {
  all: (id: string) => ['project', id, 's5'] as const,
  plans: (id: string) => ['project', id, 's5', 'plans'] as const,
  plan: (id: string, batch: string) => ['project', id, 's5', 'plans', batch] as const,
  tasks: (id: string, batch: string) => ['project', id, 's5', 'tasks', batch] as const,
};

/** Máy chủ trả `decimal` dạng chuỗi; giao diện dùng số. */
function viewOf(raw: Ok<'getWorkPlan'>): WorkPlanView {
  return { ...(raw as unknown as WorkPlanView), coveragePercent: Number(raw.coveragePercent) };
}

export function useWorkPlans(id: string): UseQueryResult<WorkPlan[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s5Keys.plans(id),
    queryFn: ({ signal }) => api.call('listWorkPlans', `${s5Path(id)}/plans`, { signal }),
  });
}

export function useWorkPlan(
  id: string,
  batch: string | undefined,
): UseQueryResult<WorkPlanView, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s5Keys.plan(id, batch ?? ''),
    enabled: batch !== undefined,
    queryFn: async ({ signal }) =>
      viewOf(await api.call('getWorkPlan', `${s5Path(id)}/plans/${enc(batch ?? '')}`, { signal })),
  });
}

export function useTasks(id: string, batch: string | undefined): UseQueryResult<Task[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s5Keys.tasks(id, batch ?? ''),
    enabled: batch !== undefined,
    queryFn: ({ signal }) =>
      api.call('listTasks', `${s5Path(id)}/tasks`, { signal, query: { planId: batch } }),
  });
}

/** Sau mọi lần ghi: đọc lại danh sách, kế hoạch và bảng TSK của giai đoạn 5. */
function useRefresh(id: string) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: s5Keys.all(id) });
}

export function useSaveWorkPlan(
  id: string,
  batch: string,
): UseMutationResult<WorkPlan, ApiError, WorkPlanBody> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (body) =>
      api.call('saveWorkPlan', `${s5Path(id)}/plans/${enc(batch)}`, { method: 'PUT', body }),
    onSuccess: refresh,
  });
}

export function useSaveTasks(
  id: string,
  batch: string,
): UseMutationResult<Ok<'saveTasks'>, ApiError, readonly object[]> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (tasks) =>
      api.call('saveTasks', `${s5Path(id)}/tasks`, {
        method: 'PUT',
        body: { planId: batch, tasks: tasks as Record<string, never>[] },
      }),
    onSuccess: refresh,
  });
}

export function useApproveWorkPlan(
  id: string,
  batch: string,
): UseMutationResult<WorkPlan, ApiError, void> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: () =>
      api.call('approveWorkPlan', `${s5Path(id)}/plans/${enc(batch)}/approve`, {
        method: 'POST',
      }),
    onSuccess: refresh,
  });
}

export function useOpenRevision(
  id: string,
  batch: string,
): UseMutationResult<WorkPlan, ApiError, string> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (reason) =>
      api.call('openPlanRevision', `${s5Path(id)}/plans/${enc(batch)}/revisions`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: refresh,
  });
}

export function useCancelRevision(
  id: string,
  batch: string,
): UseMutationResult<WorkPlan, ApiError, void> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: () =>
      api.call('cancelPlanRevision', `${s5Path(id)}/plans/${enc(batch)}/revisions/current`, {
        method: 'DELETE',
      }),
    onSuccess: refresh,
  });
}
