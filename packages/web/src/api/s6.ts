/**
 * Điểm cuối thực thi của giai đoạn 6 (mục 6 của DDD-06; TSK-138) bọc thành móc TanStack Query cho
 * SCR-60 đến SCR-64 (TSK-139). Mỗi hàm gọi đúng một `operationId` của openapi.yaml. Chạy đợt SIT và
 * chuyển trạng thái DEF (kiểm thử lại) là việc nền: móc đợi việc xong qua luồng sự kiện của lần chạy.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { API_BASE, type ApiError, type Body, type Schemas } from './client.js';
import { runEventsUrl, useApi, type DocumentMeta } from './endpoints.js';

export type TestRun = Schemas['TestRun'];
export type TcResult = Schemas['TcResult'];
export type StepResult = Schemas['StepResult'];
export type Defect = Schemas['Defect'];
export type DefectStatus = Defect['status'];
export type Severity = Defect['severity'];
export type UatResult = Schemas['UatResult'];
export type StartRunBody = Body<'startTestRun'>;
export type CreateDefectBody = Body<'createDefect'>;
export type DefectStatusBody = Body<'changeDefectStatus'>;

/** Bước của kịch bản UAT (máy chủ: `UatStepSpec`; lược đồ chỉ ghi `list:object`). */
export interface UatStepSpec {
  readonly step: number;
  readonly description: string;
  readonly expected: string;
  readonly frs: readonly string[];
}

export interface UatScript {
  readonly uc: string;
  readonly title: string;
  readonly steps: readonly UatStepSpec[];
}

export interface UatOverview {
  readonly scripts: readonly UatScript[];
  readonly results: readonly UatResult[];
}

const enc = encodeURIComponent;
const s6 = (id: string) => `/projects/${enc(id)}/s6`;

export const s6ExecKeys = {
  all: (id: string) => ['project', id, 's6'] as const,
  runs: (id: string) => ['project', id, 's6', 'runs'] as const,
  defects: (id: string) => ['project', id, 's6', 'defects'] as const,
  uat: (id: string, build: string) => ['project', id, 's6', 'uat', build] as const,
};

/** Sau khi ghi: đọc lại mọi dữ liệu giai đoạn 6 (đợt chạy, DEF, UAT, độ phủ) và danh sách tài liệu. */
function useRefresh(id: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: s6ExecKeys.all(id) }),
      qc.invalidateQueries({ queryKey: ['project', id, 'documents'] }),
      qc.invalidateQueries({ queryKey: ['project', id, 'document'] }),
    ]);
}

export function useTestRuns(id: string): UseQueryResult<TestRun[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s6ExecKeys.runs(id),
    queryFn: ({ signal }) => api.call('listTestRuns', `${s6(id)}/runs`, { signal }),
  });
}

/** Chạy một đợt SIT (việc nền); trả đợt chạy đã ghi. */
export function useStartTestRun(
  id: string,
  onProgress?: (message: string) => void,
): UseMutationResult<TestRun, ApiError, StartRunBody> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (body) =>
      api.call('startTestRun', `${s6(id)}/runs`, {
        method: 'POST',
        body,
        job: {
          events: (runId) => runEventsUrl(id, runId),
          ...(onProgress ? { onProgress } : {}),
        },
      }),
    onSuccess: refresh,
  });
}

export function useSaveManualResult(
  id: string,
  seq: number,
  tc: string,
): UseMutationResult<TcResult, ApiError, { steps: StepResult[]; evidence?: string[] }> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (body) =>
      api.call('saveManualResult', `${s6(id)}/runs/${seq}/results/${enc(tc)}`, {
        method: 'PUT',
        body,
      }),
    onSuccess: refresh,
  });
}

export function useDefects(id: string): UseQueryResult<Defect[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s6ExecKeys.defects(id),
    queryFn: ({ signal }) => api.call('listDefects', `${s6(id)}/defects`, { signal }),
  });
}

export function useCreateDefect(id: string): UseMutationResult<Defect, ApiError, CreateDefectBody> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (body) => api.call('createDefect', `${s6(id)}/defects`, { method: 'POST', body }),
    onSuccess: refresh,
  });
}

/** Chuyển trạng thái DEF; sang Chờ kiểm thử lại thì máy chủ chạy lại TC trong việc nền. */
export function useChangeDefectStatus(
  id: string,
  def: string,
  onProgress?: (message: string) => void,
): UseMutationResult<Defect, ApiError, DefectStatusBody> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (body) =>
      api.call('changeDefectStatus', `${s6(id)}/defects/${enc(def)}/status`, {
        method: 'POST',
        body,
        job: {
          events: (runId) => runEventsUrl(id, runId),
          ...(onProgress ? { onProgress } : {}),
        },
      }),
    onSuccess: refresh,
  });
}

/** Kịch bản UAT và kết quả đã ghi; `build` rỗng là mọi bản build. */
export function useUatResults(id: string, build: string): UseQueryResult<UatOverview, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s6ExecKeys.uat(id, build),
    queryFn: async ({ signal }) => {
      const r = await api.call('listUatResults', `${s6(id)}/uat`, {
        signal,
        ...(build === '' ? {} : { query: { build } }),
      });
      return { scripts: r.scripts as unknown as UatScript[], results: r.results };
    },
  });
}

export function useStartUat(
  id: string,
): UseMutationResult<UatResult, ApiError, { uc: string; build: string }> {
  const api = useApi();
  return useMutation({
    mutationFn: ({ uc, build }) =>
      api.call('startUat', `${s6(id)}/uat/${enc(uc)}/start`, { method: 'POST', body: { build } }),
  });
}

export function useSaveUatResult(
  id: string,
): UseMutationResult<
  UatResult,
  ApiError,
  { uc: string; build: string; steps: StepResult[]; evidence?: string[] }
> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: ({ uc, ...body }) =>
      api.call('saveUatResult', `${s6(id)}/uat/${enc(uc)}`, { method: 'PUT', body }),
    onSuccess: refresh,
  });
}

/** Lập (hoặc lập lại) biên bản nghiệm thu cho bản build; trả tài liệu biên bản. */
export function useComposeAcceptance(
  id: string,
): UseMutationResult<DocumentMeta, ApiError, string> {
  const api = useApi();
  const refresh = useRefresh(id);
  return useMutation({
    mutationFn: (build) =>
      api.call('composeAcceptanceReport', `${s6(id)}/acceptance`, {
        method: 'POST',
        body: { build },
      }),
    onSuccess: refresh,
  });
}

/** Thư mục bằng chứng trong repo (mục 5 của DDD-06). */
export const EVIDENCE_DIR = '.sdlc/stages/S6/evidence';

/** Địa chỉ tải về một tệp bằng chứng (`downloadEvidence`); đường dẫn ngoài thư mục bằng chứng: `undefined`. */
export function evidenceUrl(id: string, path: string): string | undefined {
  if (!path.startsWith(`${EVIDENCE_DIR}/`)) return undefined;
  return `${API_BASE}${s6(id)}/evidence/${enc(path.slice(EVIDENCE_DIR.length + 1))}`;
}

/** Tải tệp bằng chứng lên (`uploadEvidence`); trả đường dẫn lưu theo mã băm. */
export function useUploadEvidence(
  id: string,
): UseMutationResult<{ path: string; sha256: string }, ApiError, File> {
  const api = useApi();
  return useMutation({
    mutationFn: (file) => {
      const form = new FormData();
      form.append('file', file, file.name);
      return api.call('uploadEvidence', `${s6(id)}/evidence`, { method: 'POST', body: form });
    },
  });
}
