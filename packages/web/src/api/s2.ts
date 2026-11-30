/**
 * Điểm cuối của giai đoạn 2 (mục 6 của DDD-02; TSK-085) bọc thành móc TanStack Query cho SCR-31 đến
 * SCR-37 (TSK-086, TSK-087). Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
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

export type BrdReviewLine = Schemas['BrdReviewLine'];
export type FunctionItem = Schemas['FunctionItem'];
export type FunctionListApproval = Schemas['FunctionListApproval'];
export type ExampleResult = Schemas['ExampleResult'];
export type VagueWordHit = Schemas['VagueWordHit'];
export type FunctionList = Ok<'listFunctions'>;
export type ScopeTable = NonNullable<FunctionList['scope']>;
export type ReviewAnswerBody = Body<'answerBrdReviewLine'>;
export type CrPrefill = Ok<'createCrFromReviewLine'>;
export type AgentRun = Schemas['AgentRun'];

const enc = encodeURIComponent;
const s2Path = (id: string) => `/projects/${enc(id)}/s2`;

export const s2Keys = {
  all: (id: string) => ['project', id, 's2'] as const,
  review: (id: string) => ['project', id, 's2', 'brd-review'] as const,
  functions: (id: string) => ['project', id, 's2', 'functions'] as const,
  vague: (id: string) => ['project', id, 's2', 'vague-words'] as const,
};

export function useBrdReview(id: string): UseQueryResult<BrdReviewLine[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s2Keys.review(id),
    queryFn: ({ signal }) => api.call('getBrdReview', `${s2Path(id)}/brd-review`, { signal }),
  });
}

export function useAnswerReviewLine(
  id: string,
): UseMutationResult<BrdReviewLine, ApiError, { lineId: number; body: ReviewAnswerBody }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ lineId, body }) =>
      api.call('answerBrdReviewLine', `${s2Path(id)}/brd-review/${lineId}`, {
        method: 'PUT',
        body,
      }),
    onSuccess: (line) => {
      qc.setQueryData<BrdReviewLine[]>(s2Keys.review(id), (old) =>
        old?.map((l) => (l.id === line.id ? line : l)),
      );
      // Ghi thành điểm mở thêm một điểm mở của SRS.
      void qc.invalidateQueries({ queryKey: ['project', id, 'openItems'] });
    },
  });
}

/** Dữ liệu điền sẵn cho biểu mẫu CR trên BRD từ một dòng (`createCrFromReviewLine`). */
export function useCrPrefill(id: string): UseMutationResult<CrPrefill, ApiError, number> {
  const api = useApi();
  return useMutation({
    mutationFn: (lineId) =>
      api.call('createCrFromReviewLine', `${s2Path(id)}/brd-review/${lineId}/cr`, {
        method: 'POST',
      }),
  });
}

export function useFunctions(id: string): UseQueryResult<FunctionList, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s2Keys.functions(id),
    queryFn: ({ signal }) => api.call('listFunctions', `${s2Path(id)}/functions`, { signal }),
  });
}

export function useSaveFunctions(
  id: string,
): UseMutationResult<Ok<'saveFunctions'>, ApiError, FunctionItem[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (functions) =>
      api.call('saveFunctions', `${s2Path(id)}/functions`, {
        method: 'PUT',
        body: { functions },
      }),
    // Sửa làm bản duyệt mất hiệu lực: đọc lại cả bản duyệt.
    onSuccess: () => qc.invalidateQueries({ queryKey: s2Keys.functions(id) }),
  });
}

export function useApproveFunctions(
  id: string,
): UseMutationResult<FunctionListApproval, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('approveFunctions', `${s2Path(id)}/functions/approve`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s2Keys.functions(id) }),
  });
}

/** Yêu cầu tác tử viết lại một mục (`rewriteSection`). */
export function useRewriteSection(
  id: string,
): UseMutationResult<
  AgentRun,
  ApiError,
  { docId: string; sectionId: string; instruction: string }
> {
  const api = useApi();
  return useMutation({
    mutationFn: ({ docId, sectionId, instruction }) =>
      api.call('rewriteSection', `${s2Path(id)}/sections/${enc(sectionId)}/rewrite`, {
        method: 'POST',
        body: { docId, instruction },
      }),
  });
}

export function useVagueWords(id: string): UseQueryResult<VagueWordHit[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s2Keys.vague(id),
    queryFn: ({ signal }) => api.call('scanVagueWords', `${s2Path(id)}/vague-words`, { signal }),
  });
}

/** Tính lại mọi ví dụ số (`recomputeExamples`). */
export function useRecomputeExamples(
  id: string,
): UseMutationResult<ExampleResult[], ApiError, void> {
  const api = useApi();
  return useMutation({
    mutationFn: () =>
      api.call('recomputeExamples', `${s2Path(id)}/examples/recompute`, { method: 'POST' }),
  });
}

/** Vẽ một sơ đồ (`renderDiagram`); mở trình duyệt nên chờ lâu hơn. */
export function useRenderDiagram(
  id: string,
): UseMutationResult<{ svg: string }, ApiError, Body<'renderDiagram'>> {
  const api = useApi();
  return useMutation({
    mutationFn: (body) =>
      api.call('renderDiagram', `${s2Path(id)}/diagrams/render`, {
        method: 'POST',
        body,
        timeoutMs: 60_000,
      }),
  });
}
