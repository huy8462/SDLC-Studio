/**
 * Các điểm cuối mà màn hình của mốc M0.3 dùng (bảng điểm cuối mục 6 của DDD-00), bọc thành hàm
 * và móc TanStack Query. Mỗi hàm gọi đúng một `operationId` của openapi.yaml.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState } from 'react';

import {
  API_BASE,
  type ApiClient,
  type ApiError,
  type Body,
  type Ok,
  type Schemas,
} from './client.js';

export type Session = Ok<'getSession'>;
export type User = Schemas['User'];
export type Project = Schemas['Project'];
export type ProjectSummary = Schemas['ProjectSummary'];
export type ProjectOverview = Schemas['ProjectOverview'];
export type RoleAssignment = Schemas['RoleAssignment'];
export type AuditRecord = Schemas['AuditRecord'];
export type GateConfig = Schemas['GateConfig'];
export type GateStatus = Schemas['GateState']['status'];
export type CoverageRow = Schemas['CoverageRow'];
export type CreateProjectBody = Body<'createProject'>;
export type UpdateProjectBody = Body<'updateProject'>;
export type SetupBody = Body<'completeSetup'>;

export type DocumentMeta = Schemas['Document'];
export type DocumentView = Schemas['DocumentView'];
export type Section = Schemas['Section'];
export type Violation = Schemas['Violation'];
export type TraceReport = Schemas['TraceReport'];
export type DocLanguage = 'vi' | 'en';
export type SaveSectionResult = Ok<'saveSection'>;

/** Một phiên bản của tài liệu (`DocumentVersion` ở `packages/core/docstore/versions.ts`). */
export interface DocumentVersion {
  readonly version: string;
  readonly commit: string;
  readonly at: string;
  readonly authorName: string;
  readonly change?: {
    readonly oldVersion: string;
    readonly date: string;
    readonly location: string;
    readonly description: string;
    readonly reason: string;
    readonly newVersion: string;
  };
}

/** Khác biệt của một mục giữa hai phiên bản (`SectionDiff` của lõi). */
export interface SectionDiff {
  readonly id: string;
  readonly title: string;
  readonly level: number;
  readonly status: 'added' | 'removed' | 'changed' | 'same';
  readonly lines?: readonly { readonly kind: '+' | '-' | ' '; readonly text: string }[];
}

/** Giá trị `from`/`to` của `compareVersions` chỉ bản đang soạn (trường 3 của SCR-08). */
export const DRAFT_VERSION = 'draft';

export type CodeEntry = Schemas['CodeEntry'];
export type CodeNeighbors = Schemas['CodeNeighbors'];

/** Một dòng của ma trận truy vết (`MatrixRow` ở `packages/core/trace/matrix.ts`). */
export interface MatrixRow {
  readonly code: string;
  readonly docId: string;
  readonly sectionId: string;
  readonly cells: readonly (readonly string[])[];
}

export interface TraceMatrix {
  readonly rows: readonly MatrixRow[];
  readonly coverage: readonly CoverageRow[];
}

export type ClaudeConnection = Schemas['ClaudeConnection'];
export type ConnectionTestResult = Schemas['ConnectionTestResult'];
export type ModelPrice = Schemas['ModelPrice'];
export type SaveConnectionBody = Body<'saveConnection'>;

/** Một mục của `runDoctor` (`DoctorCheck` ở mục 3.2 của DDD-00). */
export type DoctorCheck = Schemas['DoctorCheck'];

const enc = encodeURIComponent;

export const ApiContext = createContext<ApiClient | undefined>(undefined);

export function useApi(): ApiClient {
  const api = useContext(ApiContext);
  if (!api) throw new Error('Thiếu ApiContext');
  return api;
}

/** Khóa của bộ đệm TanStack Query. */
export const keys = {
  session: ['session'] as const,
  doctor: ['doctor'] as const,
  projects: ['projects'] as const,
  project: (id: string) => ['project', id] as const,
  overview: (id: string) => ['project', id, 'overview'] as const,
  users: (id: string) => ['project', id, 'users'] as const,
  audit: (id: string) => ['project', id, 'audit'] as const,
  documents: (id: string, stage?: number) => ['project', id, 'documents', stage ?? 'all'] as const,
  document: (id: string, docId: string, lang: string) =>
    ['project', id, 'document', docId, lang] as const,
  trace: (id: string) => ['project', id, 'trace'] as const,
  matrix: (id: string, layers: string, phase: string, onlyGaps: boolean) =>
    ['project', id, 'matrix', layers, phase, onlyGaps] as const,
  neighbors: (id: string, code: string) => ['project', id, 'code', code] as const,
  searchCodes: (id: string, q: string) => ['project', id, 'searchCodes', q] as const,
  versions: (id: string, docId: string) => ['project', id, 'versions', docId] as const,
  diff: (id: string, docId: string, from: string, to: string) =>
    ['project', id, 'diff', docId, from, to] as const,
  connection: ['connection'] as const,
};

export const exchangeToken = (api: ApiClient, token: string) =>
  api.call('exchangeToken', '/session/exchange', { method: 'POST', body: { token } });

export function useSession(): UseQueryResult<Session, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.session,
    queryFn: ({ signal }) => api.call('getSession', '/session', { signal }),
  });
}

export function useDoctor(enabled = true): UseQueryResult<readonly DoctorCheck[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.doctor,
    enabled,
    queryFn: async ({ signal }) => {
      const r = await api.call('runDoctor', '/doctor', { signal });
      return r.checks;
    },
  });
}

export function useCompleteSetup(): UseMutationResult<User, ApiError, SetupBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('completeSetup', '/setup', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.session }),
  });
}

/**
 * Quyền cấp bản cài đặt của người dùng cục bộ, như `installActorOf` của lõi (DEF-P4-011, DEF-P4-065):
 * hợp các quyền người đó giữ ở mọi dự án đã đăng ký đọc được; chưa có dự án nào thì đủ quyền
 * (thiết lập lần đầu). Dùng để SCR-02, SCR-03 khóa việc tạo dự án với người không giữ Quản trị dự án.
 */
export function useInstallPermissions(): UseQueryResult<string[], ApiError> {
  const api = useApi();
  const session = useSession();
  const me = session.data?.user?.id;
  return useQuery({
    queryKey: [...keys.projects, 'install-permissions', me ?? ''] as const,
    enabled: me !== undefined,
    queryFn: async ({ signal }) => {
      const projects = await api.call('listProjects', '/projects', { signal });
      const held = new Set<string>();
      let readable = 0;
      for (const p of projects) {
        try {
          const users = await api.call('listUsers', `/projects/${enc(p.code)}/users`, { signal });
          readable += 1;
          for (const r of users.roles)
            if (r.userId === me) r.permissions.forEach((x) => held.add(x));
        } catch {
          // Dự án không đọc được thì bỏ qua, như lõi.
        }
      }
      return readable === 0 ? ['admin', 'author', 'signer', 'viewer'] : [...held];
    },
  });
}

export function useProjects(): UseQueryResult<ProjectSummary[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.projects,
    queryFn: ({ signal }) => api.call('listProjects', '/projects', { signal }),
  });
}

export function useCreateProject(): UseMutationResult<Project, ApiError, CreateProjectBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('createProject', '/projects', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.projects }),
  });
}

export function useProject(id: string): UseQueryResult<Project, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.project(id),
    queryFn: ({ signal }) => api.call('getProject', `/projects/${enc(id)}`, { signal }),
  });
}

export function useOverview(id: string): UseQueryResult<ProjectOverview, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.overview(id),
    queryFn: ({ signal }) =>
      api.call('getProjectOverview', `/projects/${enc(id)}/overview`, { signal }),
  });
}

export function useUpdateProject(
  id: string,
): UseMutationResult<Project, ApiError, UpdateProjectBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('updateProject', `/projects/${enc(id)}`, { method: 'PATCH', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}

export function useSaveGateConfig(
  id: string,
): UseMutationResult<Project, ApiError, readonly GateConfig[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (gates) =>
      api.call('saveGateConfig', `/projects/${enc(id)}/gate-config`, {
        method: 'PUT',
        body: { gates },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}

export function useUsers(id: string): UseQueryResult<Ok<'listUsers'>, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.users(id),
    queryFn: ({ signal }) => api.call('listUsers', `/projects/${enc(id)}/users`, { signal }),
  });
}

export function useAssignRoles(
  id: string,
): UseMutationResult<
  RoleAssignment,
  ApiError,
  { userId: string; roles: string[]; signRoles: string[] }
> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, roles, signRoles }) =>
      api.call('assignRoles', `/projects/${enc(id)}/users/${enc(userId)}/roles`, {
        method: 'PUT',
        body: { roles, signRoles },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}

export function useAddUser(
  id: string,
): UseMutationResult<User, ApiError, { displayName: string; email: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('addUser', `/projects/${enc(id)}/users`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.users(id) }),
  });
}

export function useAudit(id: string): UseQueryResult<AuditRecord[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.audit(id),
    queryFn: ({ signal }) => api.call('listAudit', `/projects/${enc(id)}/audit`, { signal }),
  });
}

/** Tài liệu của dự án, lọc theo giai đoạn (`listDocuments`). */
export function useDocuments(id: string, stage?: number): UseQueryResult<DocumentMeta[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.documents(id, stage),
    queryFn: ({ signal }) =>
      api.call('listDocuments', `/projects/${enc(id)}/documents`, {
        signal,
        query: { stage },
      }),
  });
}

/** Tài liệu để hiển thị (`getDocument`). */
export function useDocument(
  id: string,
  docId: string,
  lang: DocLanguage | undefined,
  enabled = true,
): UseQueryResult<DocumentView, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.document(id, docId, lang ?? 'source'),
    queryFn: ({ signal }) =>
      api.call('getDocument', `/projects/${enc(id)}/documents/${enc(docId)}`, {
        signal,
        query: { language: lang },
      }),
    enabled,
  });
}

/**
 * Kết quả kiểm tra truy vết tại đầu nhánh để xem (`getTraceReport`, chỉ đọc nên mọi quyền xem được;
 * DEF-P4-012); dùng cho danh sách vi phạm.
 */
export function useTraceReport(id: string, enabled = true): UseQueryResult<TraceReport, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.trace(id),
    enabled,
    queryFn: ({ signal }) =>
      api.call('getTraceReport', `/projects/${enc(id)}/trace/report`, { signal }),
  });
}

/**
 * Chạy kiểm tra truy vết (`checkTrace`; SRS-00 mục 4.9: Quản trị dự án, Người soạn; DEF-P4-012).
 * Xong thì làm mới mọi dữ liệu truy vết của dự án.
 */
export function useCheckTrace(id: string): UseMutationResult<TraceReport, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('checkTrace', `/projects/${enc(id)}/trace/check`, { method: 'POST', body: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', id] }),
  });
}

/** Ma trận truy vết tại đầu nhánh (`getTraceMatrix`); `phase` rỗng là mọi pha. */
export function useTraceMatrix(
  id: string,
  layers: string,
  phase: string,
  onlyGaps: boolean,
): UseQueryResult<TraceMatrix, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.matrix(id, layers, phase, onlyGaps),
    queryFn: async ({ signal }) => {
      const r = await api.call('getTraceMatrix', `/projects/${enc(id)}/trace/matrix`, {
        signal,
        query: {
          layers,
          phase: phase === '' ? undefined : Number(phase),
          onlyGaps: onlyGaps || undefined,
        },
      });
      return r as unknown as TraceMatrix;
    },
  });
}

/** Một mã và các mã nối với nó (`getCodeNeighbors`); không chạy khi chưa có mã. */
export function useCodeNeighbors(
  id: string,
  code: string,
): UseQueryResult<CodeNeighbors, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.neighbors(id, code),
    enabled: code !== '',
    queryFn: ({ signal }) =>
      api.call('getCodeNeighbors', `/projects/${enc(id)}/trace/codes/${enc(code)}`, { signal }),
  });
}

/** Tìm mã theo tiền tố hoặc cụm từ (`searchCodes`); không chạy khi ô tìm trống. */
export function useSearchCodes(id: string, q: string): UseQueryResult<CodeEntry[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.searchCodes(id, q),
    enabled: q.trim() !== '',
    queryFn: ({ signal }) =>
      api.call('searchCodes', `/projects/${enc(id)}/trace/codes`, { signal, query: { q } }),
  });
}

/** Các phiên bản của tài liệu, cũ nhất trước (`listVersions`). */
export function useVersions(
  id: string,
  docId: string,
): UseQueryResult<DocumentVersion[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.versions(id, docId),
    enabled: docId !== '',
    queryFn: async ({ signal }) => {
      const r = await api.call(
        'listVersions',
        `/projects/${enc(id)}/documents/${enc(docId)}/versions`,
        { signal },
      );
      return r.versions as unknown as DocumentVersion[];
    },
  });
}

/** Khác biệt theo mục giữa hai phiên bản (`compareVersions`); chỉ chạy khi hai phiên bản khác nhau. */
export function useCompareVersions(
  id: string,
  docId: string,
  from: string | undefined,
  to: string | undefined,
): UseQueryResult<SectionDiff[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.diff(id, docId, from ?? '', to ?? ''),
    enabled: from !== undefined && to !== undefined && from !== to,
    queryFn: async ({ signal }) => {
      const r = await api.call(
        'compareVersions',
        `/projects/${enc(id)}/documents/${enc(docId)}/diff`,
        { signal, query: { from: from ?? '', to: to ?? '' } },
      );
      return r.sections as unknown as SectionDiff[];
    },
  });
}

/** Sau một lần ghi tài liệu: tải lại tài liệu, danh sách tài liệu, truy vết và tổng quan. */
function invalidateDocs(qc: ReturnType<typeof useQueryClient>, id: string): Promise<void> {
  return qc.invalidateQueries({ queryKey: ['project', id] });
}

export interface SaveSectionVars {
  readonly docId: string;
  readonly sectionId: string;
  readonly content: string;
  readonly baseHash: string;
  readonly language: DocLanguage;
  /** Xác nhận lưu vào tài liệu đã ký khi không có CR được duyệt (ERR-DOC-03 kèm `confirmable`). */
  readonly confirmUnsigned?: boolean;
}

/** Lưu một mục (`saveSection`). */
export function useSaveSection(
  id: string,
): UseMutationResult<SaveSectionResult, ApiError, SaveSectionVars> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ docId, sectionId, content, baseHash, language, confirmUnsigned }) =>
      api.call(
        'saveSection',
        `/projects/${enc(id)}/documents/${enc(docId)}/sections/${enc(sectionId)}`,
        {
          method: 'PUT',
          body: { content, baseHash, language, ...(confirmUnsigned ? { confirmUnsigned } : {}) },
        },
      ),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Cấp mã kế tiếp (`allocateCode`). */
export function useAllocateCode(
  id: string,
  docId: string,
): UseMutationResult<Ok<'allocateCode'>, ApiError, string> {
  const api = useApi();
  return useMutation({
    mutationFn: (prefix) =>
      api.call('allocateCode', `/projects/${enc(id)}/documents/${enc(docId)}/codes`, {
        method: 'POST',
        body: { prefix },
      }),
  });
}

/** Bỏ một mục có mã (`retireItem`). */
export function useRetireItem(
  id: string,
  docId: string,
): UseMutationResult<Ok<'retireItem'>, ApiError, { code: string; reason: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ code, reason }) =>
      api.call(
        'retireItem',
        `/projects/${enc(id)}/documents/${enc(docId)}/items/${enc(code)}/retire`,
        { method: 'POST', body: { reason } },
      ),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Thời gian chờ của lưu và kiểm tra kết nối: máy chủ chạy một phiên Claude Code tới 30 giây. */
export const CONNECTION_TIMEOUT_MS = 60_000;

/** Kết nối Claude đã lưu (`getConnection`); chưa cấu hình (404) thì `null`. */
export function useConnection(): UseQueryResult<ClaudeConnection | null, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: keys.connection,
    queryFn: async ({ signal }) => {
      try {
        return await api.call('getConnection', '/connection', { signal });
      } catch (e) {
        if (e instanceof Error && (e as ApiError).status === 404) return null;
        throw e;
      }
    },
  });
}

/** Lưu kết nối (`saveConnection`); máy chủ kiểm tra kết nối trước khi lưu. */
export function useSaveConnection(): UseMutationResult<
  ClaudeConnection,
  ApiError,
  SaveConnectionBody
> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('saveConnection', '/connection', {
        method: 'PUT',
        body,
        timeoutMs: CONNECTION_TIMEOUT_MS,
      }),
    onSuccess: (data) => qc.setQueryData(keys.connection, data),
  });
}

/** Kiểm tra kết nối đã lưu (`testConnection`). */
export function useTestConnection(): UseMutationResult<ConnectionTestResult, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('testConnection', '/connection/test', {
        method: 'POST',
        timeoutMs: CONNECTION_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.connection }),
  });
}

export type GateState = Schemas['GateState'];
export type StageWorkspace = Schemas['StageWorkspace'];
export type Submission = Schemas['Submission'];
export type CheckResult = Schemas['CheckResult'];
export type Review = Schemas['Review'];
export type Flag = Schemas['Flag'];
export type FlagResolution = NonNullable<Flag['resolution']>;
export type Signoff = Schemas['Signoff'];
export type SignoffView = Schemas['SignoffView'];
export type ReturnRecord = Schemas['ReturnRecord'];

/** Một dòng của báo cáo cổng (`GateReportRow` ở `packages/core/report/gates.ts`). */
export interface GateReportRow {
  readonly gate?: number;
  readonly submissions: number;
  readonly failed: number;
  readonly returned: number;
  readonly signed: number;
  readonly documents: number;
  readonly firstPass: number;
  readonly rate: string | null;
  readonly avgWaitMinutes?: number;
}

const gateKeys = {
  workspace: (id: string, stage: number) => ['project', id, 'stage', stage] as const,
  gates: (id: string) => ['project', id, 'gates'] as const,
  submissions: (id: string, gate: number) => ['project', id, 'gate', gate, 'submissions'] as const,
  submission: (id: string, gate: number, seq: number) =>
    ['project', id, 'gate', gate, 'submission', seq] as const,
  review: (id: string, gate: number, seq: number) =>
    ['project', id, 'gate', gate, 'review', seq] as const,
  signoffs: (id: string, gate: number) => ['project', id, 'gate', gate, 'signoffs'] as const,
  report: (id: string) => ['project', id, 'gateReport'] as const,
};
Object.assign(keys, gateKeys);

const gatePath = (id: string, gate: number) => `/projects/${enc(id)}/gates/${gate}`;

/** Không gian làm việc của giai đoạn (`getStageWorkspace`). */
export function useStageWorkspace(
  id: string,
  stage: number,
): UseQueryResult<StageWorkspace, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.workspace(id, stage),
    queryFn: ({ signal }) =>
      api.call('getStageWorkspace', `/projects/${enc(id)}/stages/${stage}`, { signal }),
  });
}

/** Các lần nộp của một cổng, mới nhất trước (`listSubmissions`). */
export function useSubmissions(id: string, gate: number): UseQueryResult<Submission[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.submissions(id, gate),
    queryFn: ({ signal }) =>
      api.call('listSubmissions', `${gatePath(id, gate)}/submissions`, { signal }),
  });
}

/** Một lần nộp kèm kết quả từng CHK (`getSubmission`). */
export function useSubmission(
  id: string,
  gate: number,
  seq: number,
  enabled = true,
): UseQueryResult<Submission, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.submission(id, gate, seq),
    enabled: enabled && seq > 0,
    queryFn: ({ signal }) =>
      api.call('getSubmission', `${gatePath(id, gate)}/submissions/${seq}`, { signal }),
  });
}

/** Điểm gắn cờ của lần nộp; chưa có review thì `null` (`getReview`). */
/**
 * Khoảng hỏi lại kết quả review khi lần nộp chưa có review (tác tử review còn chạy): SCR-11 tự bật nút
 * Duyệt khi review xong mà người ký không phải tải lại trang.
 */
export const REVIEW_POLL_MS = 2_000;

export function useReview(
  id: string,
  gate: number,
  seq: number,
  enabled = true,
): UseQueryResult<Review | null, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.review(id, gate, seq),
    enabled: enabled && seq > 0,
    refetchInterval: (q) => (q.state.data === null ? REVIEW_POLL_MS : false),
    queryFn: async ({ signal }) => {
      try {
        return await api.call('getReview', `${gatePath(id, gate)}/submissions/${seq}/review`, {
          signal,
        });
      } catch (e) {
        if (e instanceof Error && (e as ApiError).status === 404) return null;
        throw e;
      }
    },
  });
}

/** Lịch sử hồ sơ ký kèm hiệu lực (`listSignoffs`). */
export function useSignoffs(id: string, gate: number): UseQueryResult<SignoffView[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.signoffs(id, gate),
    queryFn: ({ signal }) => api.call('listSignoffs', `${gatePath(id, gate)}/signoffs`, { signal }),
  });
}

/** Báo cáo cổng (`getGateReport`). */
export function useGateReport(id: string): UseQueryResult<GateReportRow[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.report(id),
    queryFn: async ({ signal }) => {
      const r = await api.call('getGateReport', `/projects/${enc(id)}/reports/gates`, { signal });
      return r.rows as unknown as GateReportRow[];
    },
  });
}

/** Một dòng của báo cáo thời gian và chi phí (`UsageReportRow` ở `packages/core/report/usage.ts`). */
export interface UsageReportRow {
  readonly stage?: number;
  readonly agentType?: string;
  readonly runs: number;
  readonly completed: number;
  readonly durationSeconds: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cost?: string;
  readonly pricedRuns: number;
  readonly subscriptionRuns: number;
  readonly unpricedRuns: number;
}

export interface UsageReport {
  readonly rows: readonly UsageReportRow[];
  readonly totalCost?: string;
  readonly unpricedRuns: number;
}

/** Báo cáo thời gian và chi phí (`getUsageReport`) trong khoảng ngày; `enabled` false thì không gọi. */
export function useUsageReport(
  id: string,
  range: { readonly from?: string; readonly to?: string },
  enabled = true,
): UseQueryResult<UsageReport, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', id, 'usageReport', range.from ?? '', range.to ?? ''],
    enabled,
    queryFn: async ({ signal }) => {
      const r = await api.call('getUsageReport', `/projects/${enc(id)}/reports/usage`, {
        signal,
        query: {
          ...(range.from ? { from: range.from } : {}),
          ...(range.to ? { to: range.to } : {}),
        },
      });
      return r as unknown as UsageReport;
    },
  });
}

/**
 * Nộp vào cổng (`submitToGate`). Chạy nền (TSK-114): `onProgress` nhận `checks` (đang chạy CHK) rồi
 * `review` (đang khởi động tác tử review).
 */
export function useSubmitToGate(
  id: string,
  gate: number,
  onProgress?: (message: string) => void,
): UseMutationResult<Submission, ApiError, { documents: string[] }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('submitToGate', `${gatePath(id, gate)}/submissions`, {
        method: 'POST',
        body,
        job: {
          events: (runId) => runEventsUrl(id, runId),
          ...(onProgress ? { onProgress } : {}),
        },
      }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Chọn cách xử lý một điểm gắn cờ (`resolveFlag`). */
export function useResolveFlag(
  id: string,
  gate: number,
  seq: number,
): UseMutationResult<Flag, ApiError, { flagId: number; resolution: FlagResolution }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ flagId, resolution }) =>
      api.call('resolveFlag', `${gatePath(id, gate)}/submissions/${seq}/flags/${flagId}`, {
        method: 'PUT',
        body: { resolution },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: gateKeys.review(id, gate, seq) }),
  });
}

/** Duyệt: ghi hồ sơ ký cho một vai trò ký (`approveSubmission`). */
export function useApprove(
  id: string,
  gate: number,
  seq: number,
): UseMutationResult<Signoff, ApiError, { signRole: string; note?: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('approveSubmission', `${gatePath(id, gate)}/submissions/${seq}/approve`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Trả lại kèm lý do (`returnSubmission`). */
export function useReturn(
  id: string,
  gate: number,
  seq: number,
): UseMutationResult<ReturnRecord, ApiError, { signRole: string; reason: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('returnSubmission', `${gatePath(id, gate)}/submissions/${seq}/return`, {
        method: 'POST',
        body,
      }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Trạng thái 8 cổng tại đầu nhánh (`listGates`). */
export function useGates(id: string): UseQueryResult<GateState[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: gateKeys.gates(id),
    queryFn: ({ signal }) => api.call('listGates', `/projects/${enc(id)}/gates`, { signal }),
  });
}

export type AgentRun = Schemas['AgentRun'];
export type RunUnit = Schemas['RunUnit'];
export type RunEvent = Schemas['RunEvent'];
export type AgentModelConfig = Schemas['AgentModelConfig'];
export type RunOutcome = AgentRun['outcome'];

const runKeys = {
  runs: (id: string) => ['project', id, 'runs'] as const,
  run: (id: string, runId: string) => ['project', id, 'runs', runId] as const,
};

const runsPath = (id: string) => `/projects/${enc(id)}/runs`;

/** Các lần chạy tác tử, mới nhất trước (`listRuns`). */
export function useRuns(id: string): UseQueryResult<AgentRun[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: runKeys.runs(id),
    queryFn: ({ signal }) => api.call('listRuns', runsPath(id), { signal }),
  });
}

/** Một lần chạy và các đơn vị đã xử lý (`getRun`). */
export function useRun(id: string, runId: string | undefined): UseQueryResult<AgentRun, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: runKeys.run(id, runId ?? ''),
    enabled: runId !== undefined && runId !== '',
    queryFn: ({ signal }) => api.call('getRun', `${runsPath(id)}/${enc(runId ?? '')}`, { signal }),
  });
}

/** Chạy một tác tử của giai đoạn (`startRun`). */
export function useStartRun(
  id: string,
): UseMutationResult<
  AgentRun,
  ApiError,
  { stage: number; agentType: string; target?: string; instruction?: string }
> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('startRun', runsPath(id), { method: 'POST', body }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Nút Dừng: máy chủ đợi lần chạy dừng hẳn rồi trả bản ghi cuối (`stopRun`). */
export function useStopRun(id: string): UseMutationResult<AgentRun, ApiError, string> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (runId) =>
      api.call('stopRun', `${runsPath(id)}/${enc(runId)}/stop`, {
        method: 'POST',
        timeoutMs: CONNECTION_TIMEOUT_MS,
      }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Lưu mô hình theo giai đoạn và loại tác tử (`saveAgentModels`). */
export function useSaveAgentModels(
  id: string,
): UseMutationResult<Project, ApiError, AgentModelConfig[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (agentModels) =>
      api.call('saveAgentModels', `/projects/${enc(id)}/agent-models`, {
        method: 'PUT',
        body: { agentModels },
      }),
    onSuccess: (p) => {
      qc.setQueryData(keys.project(id), p);
      return invalidateDocs(qc, id);
    },
  });
}

/** Các loại sự kiện tiến độ (`RunEvent.kind`); luồng SSE gửi mỗi loại thành một `event:` riêng. */
export const RUN_EVENT_KINDS: readonly RunEvent['kind'][] = [
  'step',
  'file_written',
  'unit_committed',
  'unit_rejected',
  'usage',
  'stalled',
  'ended',
];

/** Đường dẫn luồng sự kiện của một lần chạy (`streamRunEvents`). */
export const runEventsUrl = (id: string, runId: string): string =>
  `${API_BASE}${runsPath(id)}/${enc(runId)}/events`;

/**
 * Theo dõi sự kiện của lần chạy đang chạy qua EventSource. Trình duyệt tự nối lại kèm
 * `Last-Event-ID`, máy chủ phát lại phần còn thiếu nên không mất sự kiện. Khi có đơn vị mới hoặc
 * lần chạy kết thúc, bộ đệm của lần chạy và danh sách được làm mới.
 */
export function useRunEvents(id: string, runId: string | undefined, live: boolean): RunEvent[] {
  const qc = useQueryClient();
  const [events, setEvents] = useState<RunEvent[]>([]);
  useEffect(() => {
    setEvents([]);
    const Source = (globalThis as { EventSource?: typeof EventSource }).EventSource;
    if (!live || runId === undefined || Source === undefined) return undefined;
    const source = new Source(runEventsUrl(id, runId), { withCredentials: true });
    const onEvent = (m: MessageEvent<string>) => {
      let e: RunEvent;
      try {
        e = JSON.parse(m.data) as RunEvent;
      } catch {
        return;
      }
      setEvents((all) => (all.some((x) => x.seq === e.seq) ? all : [...all, e]));
      if (e.kind === 'ended') source.close();
      if (e.kind === 'unit_committed' || e.kind === 'unit_rejected' || e.kind === 'ended') {
        void qc.invalidateQueries({ queryKey: runKeys.runs(id) });
      }
    };
    for (const k of RUN_EVENT_KINDS) source.addEventListener(k, onEvent as EventListener);
    return () => source.close();
  }, [id, runId, live, qc]);
  return events;
}

/** Chạy (lại) tác tử review cho lần nộp (`runReview`). */
export function useRunReview(
  id: string,
  gate: number,
  seq: number,
): UseMutationResult<AgentRun, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('runReview', `${gatePath(id, gate)}/submissions/${seq}/review`, { method: 'POST' }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

export type ExportFile = Schemas['ExportFile'];
export type ExportBody = Body<'createExport'>;

const exportsPath = (id: string) => `/projects/${enc(id)}/exports`;
export const exportKeys = { list: (id: string) => ['project', id, 'exports'] as const };

/** Các bản xuất của dự án, mới nhất trước (`listExports`). */
export function useExports(id: string): UseQueryResult<ExportFile[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: exportKeys.list(id),
    queryFn: ({ signal }) => api.call('listExports', exportsPath(id), { signal }),
  });
}

/** Tạo một bản xuất (`createExport`); vẽ sơ đồ có thể mất vài chục giây. */
export function useCreateExport(id: string): UseMutationResult<ExportFile, ApiError, ExportBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('createExport', exportsPath(id), {
        method: 'POST',
        body,
        timeoutMs: CONNECTION_TIMEOUT_MS,
      }),
    onSettled: () => qc.invalidateQueries({ queryKey: exportKeys.list(id) }),
  });
}

/** Đường dẫn tải tệp của một bản xuất (`downloadExport`); trình duyệt gửi cookie phiên. */
export const exportFileUrl = (id: string, exportId: string): string =>
  `${API_BASE}${exportsPath(id)}/${enc(exportId)}/file`;

export type DomainPackInfo = Schemas['DomainPackInfo'];
export type GlossaryTerm = Schemas['GlossaryTerm'];

/** Một mục cấp 2 của bản gốc trong bản dịch (`SectionTranslation` của lõi). */
export interface SectionTranslation {
  readonly sectionId: string;
  readonly title: string;
  readonly status: 'in_sync' | 'stale' | 'missing';
}

/** Gói miền của bản cài đặt (`listDomainPacks`). */
export function useDomainPacks(): UseQueryResult<DomainPackInfo[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['domainPacks'],
    queryFn: ({ signal }) => api.call('listDomainPacks', '/domain-packs', { signal }),
  });
}

/** Bảng thuật ngữ của gói miền (`getGlossary`). */
export function useGlossary(pack: string | undefined): UseQueryResult<GlossaryTerm[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['domainPacks', pack ?? '', 'glossary'],
    enabled: pack !== undefined && pack !== '',
    queryFn: ({ signal }) =>
      api.call('getGlossary', `/domain-packs/${enc(pack ?? '')}/glossary`, { signal }),
  });
}

/** Lưu ngôn ngữ giao diện của người dùng cục bộ (`setUiLanguage`). */
export function useSetUiLanguage(): UseMutationResult<unknown, ApiError, DocLanguage> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (uiLanguage) =>
      api.call('setUiLanguage', '/settings/ui-language', {
        method: 'PUT',
        body: { uiLanguage },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.session }),
  });
}

const translationPath = (id: string, docId: string) =>
  `/projects/${enc(id)}/documents/${enc(docId)}/translation`;

/** Trạng thái dịch từng mục cấp 2 (`getTranslationStatus`). */
export function useTranslationStatus(
  id: string,
  docId: string,
  language: DocLanguage | undefined,
): UseQueryResult<SectionTranslation[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', id, 'translation', docId, language ?? ''],
    enabled: language !== undefined,
    queryFn: async ({ signal }) => {
      const r = await api.call('getTranslationStatus', translationPath(id, docId), {
        signal,
        query: { language },
      });
      return r.sections as unknown as SectionTranslation[];
    },
  });
}

/** Chạy tác tử dịch cho các mục chưa đồng bộ (`translateDocument`). */
export function useTranslateDocument(
  id: string,
  docId: string,
): UseMutationResult<AgentRun, ApiError, { language: DocLanguage; sections?: string[] }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('translateDocument', translationPath(id, docId), { method: 'POST', body }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

export type Cr = Schemas['Cr'];
export type CrStatus = Cr['status'];
export type ImpactLine = Schemas['ImpactLine'];

const crsPath = (id: string) => `/projects/${enc(id)}/crs`;
const crPath = (id: string, code: string) => `${crsPath(id)}/${enc(code)}`;
export const crKeys = {
  list: (id: string) => ['project', id, 'crs'] as const,
  one: (id: string, code: string) => ['project', id, 'crs', code] as const,
};

/** Mọi CR của dự án, mới nhất trước (`listCrs`); màn hình tự lọc theo trạng thái để đếm từng thẻ. */
export function useCrs(id: string): UseQueryResult<Cr[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: crKeys.list(id),
    queryFn: ({ signal }) => api.call('listCrs', crsPath(id), { signal }),
  });
}

/** Chi tiết CR (`getCr`). */
export function useCr(id: string, code: string | undefined): UseQueryResult<Cr, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: crKeys.one(id, code ?? ''),
    enabled: code !== undefined && code !== '',
    queryFn: ({ signal }) => api.call('getCr', crPath(id, code ?? ''), { signal }),
  });
}

/**
 * Danh sách tác động tính từ các mã bị thay đổi, chưa lưu (`previewImpact`). Lệnh POST này không
 * ghi gì nên được dùng như một truy vấn: đổi tập mã thì tính lại.
 */
export function usePreviewImpact(
  id: string,
  changedCodes: readonly string[],
): UseQueryResult<ImpactLine[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', id, 'impactPreview', changedCodes.join(',')],
    enabled: changedCodes.length > 0,
    retry: false,
    queryFn: async ({ signal }) => {
      const r = await api.call('previewImpact', `${crsPath(id)}/impact-preview`, {
        method: 'POST',
        body: { changedCodes: [...changedCodes] },
        signal,
      });
      return r.impact;
    },
  });
}

export type CreateCrBody = Body<'createCr'>;

/** Tạo CR (`createCr`). */
export function useCreateCr(id: string): UseMutationResult<Cr, ApiError, CreateCrBody> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.call('createCr', crsPath(id), { method: 'POST', body }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Thêm hoặc bớt dòng tác động khi CR còn Mới (`editImpact`). */
export function useEditImpact(
  id: string,
  code: string,
): UseMutationResult<Cr, ApiError, readonly ImpactLine[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (impact) =>
      api.call('editImpact', `${crPath(id, code)}/impact`, {
        method: 'PUT',
        body: { impact: [...impact] },
      }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Duyệt CR: các cổng trong danh sách tác động chuyển sang Mở lại (`approveCr`). */
export function useApproveCr(id: string, code: string): UseMutationResult<Cr, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.call('approveCr', `${crPath(id, code)}/approve`, { method: 'POST' }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

/** Từ chối CR kèm lý do (`rejectCr`). */
export function useRejectCr(id: string, code: string): UseMutationResult<Cr, ApiError, string> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason) =>
      api.call('rejectCr', `${crPath(id, code)}/reject`, { method: 'POST', body: { reason } }),
    onSuccess: () => invalidateDocs(qc, id),
  });
}

export type EvalRun = Schemas['EvalRun'];
export type EvalStageResult = Schemas['EvalStageResult'];

const evalKeys = { list: ['evals'] as const };

/** Các lần chạy của bộ đề đi kèm bản cài đặt, mới nhất trước (`listEvalRuns`). */
export function useEvalRuns(): UseQueryResult<EvalRun[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: evalKeys.list,
    queryFn: ({ signal }) => api.call('listEvalRuns', '/evals', { signal }),
  });
}

/** Chạy bộ đề đi kèm bản cài đặt (`startEvalRun`; cùng lõi với API-05). */
export function useStartEvalRun(): UseMutationResult<EvalRun, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('startEvalRun', '/evals', {
        method: 'POST',
        body: { suitePath: '' },
        timeoutMs: CONNECTION_TIMEOUT_MS,
      }),
    onSettled: () => qc.invalidateQueries({ queryKey: evalKeys.list }),
  });
}
