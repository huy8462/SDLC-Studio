/**
 * Điểm cuối của giai đoạn 1 (mục 5 của DDD-01; TSK-079) bọc thành móc TanStack Query cho SCR-25 đến
 * SCR-29 (TSK-080, TSK-081). Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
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

export type IdeaBrief = Schemas['IdeaBrief'];
export type ClarifyQuestion = Schemas['ClarifyQuestion'];
export type Source = Schemas['Source'];
export type DataPoint = Schemas['DataPoint'];
export type Claim = Schemas['Claim'];
export type LinkCheck = Schemas['LinkCheck'];
export type OpenItem = Schemas['OpenItem'];
export type SourceSet = Ok<'listSources'>;
export type AnswerBody = Body<'answerClarifyQuestion'>;
export type SplitBody = Body<'splitBrd'>;

const enc = encodeURIComponent;
const s1Path = (id: string) => `/projects/${enc(id)}/s1`;

export const s1Keys = {
  all: (id: string) => ['project', id, 's1'] as const,
  idea: (id: string) => ['project', id, 's1', 'idea'] as const,
  questions: (id: string) => ['project', id, 's1', 'questions'] as const,
  sources: (id: string) => ['project', id, 's1', 'sources'] as const,
  openItems: (id: string) => ['project', id, 'openItems'] as const,
};

export function useIdea(id: string): UseQueryResult<IdeaBrief, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s1Keys.idea(id),
    queryFn: ({ signal }) => api.call('getIdeaBrief', `${s1Path(id)}/idea`, { signal }),
  });
}

export function useSaveIdea(id: string): UseMutationResult<IdeaBrief, ApiError, IdeaBrief> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('saveIdeaBrief', `${s1Path(id)}/idea`, { method: 'PUT', body }),
    onSuccess: (idea) => qc.setQueryData(s1Keys.idea(id), idea),
  });
}

/** Tải một tệp tham khảo lên `docs/BRD/_data/attachments/` (`uploadIdeaAttachment`). */
export function useUploadAttachment(
  id: string,
): UseMutationResult<{ path: string }, ApiError, File> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append('file', file, file.name);
      return api.call('uploadIdeaAttachment', `${s1Path(id)}/idea/attachments`, {
        method: 'POST',
        body: form,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: s1Keys.idea(id) }),
  });
}

export function useQuestions(id: string): UseQueryResult<ClarifyQuestion[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s1Keys.questions(id),
    queryFn: ({ signal }) =>
      api.call('listClarifyQuestions', `${s1Path(id)}/questions`, { signal }),
  });
}

/** Trả lời một câu hoặc đánh dấu "chưa quyết định" (câu đó thành một điểm mở). */
export function useAnswerQuestion(
  id: string,
): UseMutationResult<ClarifyQuestion, ApiError, { questionId: number } & AnswerBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ questionId, ...body }) =>
      api.call('answerClarifyQuestion', `${s1Path(id)}/questions/${questionId}`, {
        method: 'PUT',
        body,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: s1Keys.questions(id) });
      await qc.invalidateQueries({ queryKey: s1Keys.openItems(id) });
    },
  });
}

export function useSources(id: string): UseQueryResult<SourceSet, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s1Keys.sources(id),
    queryFn: ({ signal }) => api.call('listSources', `${s1Path(id)}/sources`, { signal }),
  });
}

/** Đánh dấu nguồn "không dùng" hoặc dùng lại; số liệu, nhận định dựa trên nguồn đổi cờ cần sửa. */
export function useMarkSource(
  id: string,
): UseMutationResult<Source, ApiError, { no: number; status: Source['status'] }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ no, status }) =>
      api.call('markSource', `${s1Path(id)}/sources/${no}`, { method: 'PUT', body: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s1Keys.sources(id) }),
  });
}

/** Kiểm tra đường dẫn của các nguồn đang dùng (API-06); mỗi lần gọi là một lần thu thập. */
export function useCheckLinks(id: string): UseMutationResult<LinkCheck[], ApiError, void> {
  const api = useApi();
  return useMutation({
    mutationFn: () =>
      api.call('checkSourceLinks', `${s1Path(id)}/sources/check-links`, {
        method: 'POST',
        timeoutMs: 120_000,
      }),
  });
}

export function useCompleteReview(id: string): UseMutationResult<undefined, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('completeMarketReview', `${s1Path(id)}/review-done`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s1Keys.all(id) }),
  });
}

/** Điểm mở của dự án (`listOpenItems`, lõi). */
export function useOpenItems(id: string): UseQueryResult<OpenItem[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s1Keys.openItems(id),
    queryFn: ({ signal }) =>
      api.call('listOpenItems', `/projects/${enc(id)}/open-items`, { signal }),
  });
}

export function useDecideOpenItem(
  id: string,
): UseMutationResult<OpenItem, ApiError, { no: number; decision: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ no, decision }) =>
      api.call('decideOpenItem', `${s1Path(id)}/open-items/${no}`, {
        method: 'PUT',
        body: { decision },
      }),
    // Quyết định đổi phiên bản BRD: làm mới cả tài liệu của dự án.
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}

export function useSplitBrd(id: string): UseMutationResult<Ok<'splitBrd'>, ApiError, SplitBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('splitBrd', `${s1Path(id)}/brd/split`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}
