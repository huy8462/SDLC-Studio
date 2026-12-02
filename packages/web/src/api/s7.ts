/**
 * Điểm cuối giai đoạn 7 bọc thành móc TanStack Query: môi trường (mục 5.1 của DDD-07; TSK-144) cho
 * SCR-65 và ô chọn môi trường của SCR-60 (TSK-145); đối chiếu hạ tầng, hiệu năng cho SCR-65 đến SCR-67
 * (TSK-162); văn bản cho phép, lần quét, phát hiện bảo mật, checklist, diễn tập rollback, gói bằng
 * chứng, REL cho SCR-68 đến SCR-73 (TSK-168). Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { API_BASE, type ApiError, type Schemas } from './client.js';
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

// ------------------------------------- pentest, checklist, rollback, gói bằng chứng, REL (TSK-168)

export type PentestPermit = Schemas['PentestPermit'];
export type ScanRun = Schemas['ScanRun'];
export type SecurityFinding = Schemas['SecurityFinding'];
export type FindingStatus = SecurityFinding['status'];
export type FindingLevel = SecurityFinding['level'];
export type PentestImport = Schemas['PentestImport'];
export type ChecklistItem = Schemas['ChecklistItem'];
export type RollbackDrill = Schemas['RollbackDrill'];
export type EvidencePack = Schemas['EvidencePack'];
export type EvidenceComponent = Schemas['EvidenceComponent'];
export type Release = Schemas['Release'];
export type ReleaseStatus = Release['status'];

/** Phần thông tin của văn bản cho phép, gửi ở trường `meta` (chuỗi JSON) của `addPermit`. */
export interface PermitMeta {
  readonly targetSystem: string;
  readonly addresses: string[];
  readonly includesProduction: boolean;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly grantedBy: string;
}

export interface FindingFilter {
  readonly status?: FindingStatus | undefined;
  readonly severity?: FindingLevel | undefined;
}

export const s7GoLiveKeys = {
  permits: (id: string) => ['project', id, 's7', 'permits'] as const,
  scans: (id: string) => ['project', id, 's7', 'scans'] as const,
  findingsAll: (id: string) => ['project', id, 's7', 'findings'] as const,
  findings: (id: string, f: FindingFilter) =>
    ['project', id, 's7', 'findings', f.status ?? '', f.severity ?? ''] as const,
  checklist: (id: string, rel: string) => ['project', id, 's7', 'checklist', rel] as const,
  drills: (id: string) => ['project', id, 's7', 'drills'] as const,
  evidence: (id: string, rel: string) => ['project', id, 's7', 'evidence', rel] as const,
  releases: (id: string) => ['project', id, 's7', 'releases'] as const,
};

/** Thân multipart: trường `file` là tệp, trường `meta` là chuỗi JSON. */
function multipart(file: File, meta: unknown): FormData {
  const form = new FormData();
  form.append('file', file, file.name);
  form.append('meta', JSON.stringify(meta));
  return form;
}

export function usePermits(id: string): UseQueryResult<PentestPermit[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.permits(id),
    queryFn: ({ signal }) => api.call('listPermits', `${s7(id)}/permits`, { signal }),
  });
}

/** Ghi nhận văn bản cho phép kèm tệp (`addPermit`); sai dữ liệu: ERR-S7-05. */
export function useAddPermit(
  id: string,
): UseMutationResult<PentestPermit, ApiError, { file: File; meta: PermitMeta }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, meta }) =>
      api.call('addPermit', `${s7(id)}/permits`, { method: 'POST', body: multipart(file, meta) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.permits(id) }),
  });
}

export function useScans(id: string): UseQueryResult<ScanRun[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.scans(id),
    queryFn: ({ signal }) => api.call('listScans', `${s7(id)}/scans`, { signal }),
  });
}

/**
 * Yêu cầu quét chủ động (`requestScan`, API-12). Lần bị từ chối (ERR-S7-01 đến 04, ERR-S7-06) vẫn
 * được ghi: làm mới danh sách lần quét và phát hiện cả khi lỗi.
 */
export function useRequestScan(
  id: string,
): UseMutationResult<ScanRun, ApiError, { address: string; tool: string; build: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('requestScan', `${s7(id)}/scans`, {
        method: 'POST',
        body,
        // Lần quét có thể lâu: máy chủ chạy nền thì đợi sự kiện `ended`, trả ngay thì dùng phản hồi.
        job: { events: (runId) => runEventsUrl(id, runId) },
      }),
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: s7GoLiveKeys.scans(id) });
      await qc.invalidateQueries({ queryKey: s7GoLiveKeys.findingsAll(id) });
    },
  });
}

export function useFindings(
  id: string,
  filter: FindingFilter,
): UseQueryResult<SecurityFinding[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.findings(id, filter),
    queryFn: ({ signal }) =>
      api.call('listFindings', `${s7(id)}/findings`, {
        signal,
        query: { status: filter.status, severity: filter.severity },
      }),
  });
}

export interface FindingStatusChange {
  readonly findingId: number;
  readonly to: 'in_progress' | 'resolved' | 'risk_accepted';
  readonly acceptReason?: string;
  readonly def?: string;
}

/** Chuyển trạng thái một phát hiện; sang `risk_accepted` cần lý do (`changeFindingStatus`). */
export function useChangeFindingStatus(
  id: string,
): UseMutationResult<SecurityFinding, ApiError, FindingStatusChange> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ findingId, ...body }) =>
      api.call('changeFindingStatus', `${s7(id)}/findings/${enc(String(findingId))}/status`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.findingsAll(id) }),
  });
}

/** Nhập báo cáo pentest của đơn vị ngoài (`importPentestReport`, API-13); tệp sai định dạng: ERR-S7-07. */
export function useImportPentestReport(
  id: string,
): UseMutationResult<PentestImport, ApiError, { file: File; build: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, build }) =>
      api.call('importPentestReport', `${s7(id)}/pentest-reports`, {
        method: 'POST',
        body: multipart(file, { build }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.findingsAll(id) }),
  });
}

export function useChecklist(id: string, rel: string): UseQueryResult<ChecklistItem[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.checklist(id, rel),
    queryFn: ({ signal }) =>
      api.call('getChecklist', `${s7(id)}/checklist/${enc(rel)}`, { signal }),
    enabled: rel !== '',
  });
}

export interface ChecklistSave {
  readonly item: string;
  readonly done: boolean;
  readonly owner?: string;
  readonly note?: string;
}

/** Đánh dấu hoặc thêm một mục checklist (`saveChecklistItem`); mục `ops_docs` máy chủ từ chối sửa. */
export function useSaveChecklistItem(
  id: string,
  rel: string,
): UseMutationResult<ChecklistItem, ApiError, ChecklistSave> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ item, ...body }) =>
      api.call('saveChecklistItem', `${s7(id)}/checklist/${enc(rel)}/${enc(item)}`, {
        method: 'PUT',
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.checklist(id, rel) }),
  });
}

export function useRollbackDrills(id: string): UseQueryResult<RollbackDrill[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.drills(id),
    queryFn: ({ signal }) => api.call('listRollbackDrills', `${s7(id)}/drills`, { signal }),
  });
}

/** Ghi biên bản diễn tập rollback (`addRollbackDrill`); môi trường production bị từ chối. */
export function useAddRollbackDrill(
  id: string,
): UseMutationResult<RollbackDrill, ApiError, RollbackDrill> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('addRollbackDrill', `${s7(id)}/drills`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.drills(id) }),
  });
}

/** Gói bằng chứng đã lập của một REL (`getEvidencePack`); chưa lập thì máy chủ trả 404. */
export function useEvidencePack(id: string, rel: string): UseQueryResult<EvidencePack, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.evidence(id, rel),
    queryFn: ({ signal }) =>
      api.call('getEvidencePack', `${s7(id)}/evidence/${enc(rel)}`, { signal }),
    enabled: rel !== '',
    retry: false,
  });
}

/** Lập gói bằng chứng 9 thành phần (`buildEvidencePack`). */
export function useBuildEvidencePack(
  id: string,
  rel: string,
): UseMutationResult<EvidencePack, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('buildEvidencePack', `${s7(id)}/evidence/${enc(rel)}`, {
        method: 'POST',
        job: { events: (runId) => runEventsUrl(id, runId) },
      }),
    onSuccess: (pack) => qc.setQueryData(s7GoLiveKeys.evidence(id, rel), pack),
  });
}

/** Địa chỉ tải tệp nén của gói bằng chứng (`downloadEvidencePack`). */
export const evidencePackUrl = (id: string, rel: string) =>
  `${API_BASE}${s7(id)}/evidence/${enc(rel)}/file`;

export function useReleases(id: string): UseQueryResult<Release[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s7GoLiveKeys.releases(id),
    queryFn: ({ signal }) => api.call('listReleases', `${s7(id)}/releases`, { signal }),
  });
}

export interface CreateReleaseBody {
  readonly version: string;
  readonly build: string;
  readonly frCodes?: string[];
  readonly defCodes?: string[];
}

/** Tạo REL (`createRelease`); danh sách FR, DEF bỏ trống thì máy chủ lấy mặc định (mục 5.6). */
export function useCreateRelease(
  id: string,
): UseMutationResult<Release, ApiError, CreateReleaseBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('createRelease', `${s7(id)}/releases`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.releases(id) }),
  });
}

export interface DeploymentBody {
  readonly rel: string;
  readonly deployedAt: string;
  readonly success: boolean;
  readonly rolledBack: boolean;
  readonly result?: string;
}

/** Ghi kết quả triển khai (`recordDeployment`); cổng 7 chưa Đã ký: ERR-S7-08. */
export function useRecordDeployment(
  id: string,
): UseMutationResult<Release, ApiError, DeploymentBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ rel, ...body }) =>
      api.call('recordDeployment', `${s7(id)}/releases/${enc(rel)}/deployment`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s7GoLiveKeys.releases(id) }),
  });
}
