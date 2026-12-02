/**
 * Điểm cuối giai đoạn 7, phần môi trường (mục 5.1 của DDD-07; TSK-144) bọc thành móc TanStack Query cho
 * SCR-65 và ô chọn môi trường của SCR-60 (TSK-145). Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { ApiError, Schemas } from './client.js';
import { useApi } from './endpoints.js';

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
