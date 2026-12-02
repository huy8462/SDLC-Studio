/**
 * Điểm cuối giai đoạn 7 bọc thành móc TanStack Query: môi trường (mục 5.1 của DDD-07; TSK-144) cho
 * SCR-65 và ô chọn môi trường của SCR-60 (TSK-145); đối chiếu hạ tầng, hiệu năng cho SCR-65 đến SCR-67
 * (TSK-162). Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError, Schemas } from './client.js';
import { runEventsUrl, useApi } from './endpoints.js';

export type Environment = Schemas['Environment'];
export type EnvironmentKind = Environment['kind'];

export const ENVIRONMENT_KINDS: readonly EnvironmentKind[] = [
  'dev',
  'sit',
  'performance',
  'rehearsal',
  'production',
];

const enc = encodeURIComponent;
const url = (id: string) => `/projects/${enc(id)}/s7/environments`;

export const s7Keys = {
  environments: (id: string) => ['project', id, 's7', 'environments'] as const,
};

export function useEnvironments(id: string): UseQueryResult<Environment[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7Keys.environments(id),
    queryFn: ({ signal }) => api.call('listEnvironments', url(id), { signal }),
  });
}

/** Thay cả danh sách môi trường (một commit); trả danh sách đã ghi. */
export function useSaveEnvironments(
  id: string,
): UseMutationResult<{ environments: Environment[] }, ApiError, Environment[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (environments) =>
      api.call('saveEnvironments', url(id), { method: 'PUT', body: { environments } }),
    onSuccess: (r) => qc.setQueryData(s7Keys.environments(id), r.environments),
  });
}

// ---------------------------------------------------------------- hạ tầng, hiệu năng (TSK-162)

export type PerfResult = Schemas['PerfResult'];
export type PerfScenario = Schemas['PerfScenario'];
export type InfraViolation = Schemas['Violation'];

const s7 = (id: string) => `/projects/${enc(id)}/s7`;

export const s7MoreKeys = {
  infraCheck: (id: string) => ['project', id, 's7', 'infra-check'] as const,
  perf: (id: string) => ['project', id, 's7', 'perf'] as const,
  scenarios: (id: string) => ['project', id, 's7', 'perf', 'scenarios'] as const,
};

/** Đối chiếu mô tả hạ tầng với TSD (`checkInfra`); có bí mật thì lỗi ERR-S7-09. */
export function useInfraCheck(
  id: string,
): UseQueryResult<{ violations: InfraViolation[] }, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7MoreKeys.infraCheck(id),
    queryFn: ({ signal }) => api.call('checkInfra', `${s7(id)}/infra-check`, { signal }),
    retry: false,
  });
}

export function usePerfResults(id: string): UseQueryResult<PerfResult[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7MoreKeys.perf(id),
    queryFn: ({ signal }) => api.call('listPerfResults', `${s7(id)}/perf`, { signal }),
  });
}

export function usePerfScenarios(id: string): UseQueryResult<PerfScenario[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7MoreKeys.scenarios(id),
    queryFn: ({ signal }) => api.call('listPerfScenarios', `${s7(id)}/perf/scenarios`, { signal }),
  });
}

export interface RunPerfBody {
  readonly build: string;
  readonly environment: string;
  readonly nfrs?: string[];
}

/** Chạy kịch bản tải (việc nền, API-11); trả các kết quả vừa ghi. */
export function useRunPerfTest(
  id: string,
  onProgress?: (message: string) => void,
): UseMutationResult<PerfResult[], ApiError, RunPerfBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('runPerfTest', `${s7(id)}/perf`, {
        method: 'POST',
        body,
        job: {
          events: (runId) => runEventsUrl(id, runId),
          ...(onProgress ? { onProgress } : {}),
        },
      }),
    // Lần chạy lỗi một phần vẫn ghi kết quả đo được: làm mới cả khi lỗi.
    onSettled: () => qc.invalidateQueries({ queryKey: s7MoreKeys.perf(id) }),
  });
}
