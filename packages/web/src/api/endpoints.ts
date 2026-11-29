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
import { createContext, useContext } from 'react';

import type { ApiClient, ApiError, Body, Ok, Schemas } from './client.js';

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

/**
 * Một mục của `runDoctor`. openapi.yaml chỉ ghi `checks: object[]`; các trường dưới đây theo
 * `DoctorCheck` của mục 5.13 của DDD-00.
 */
export interface DoctorCheck {
  readonly name: string;
  readonly found?: string;
  readonly required?: string;
  readonly mandatory: boolean;
  readonly ok: boolean;
  readonly detail?: string;
}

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
      return r.checks as unknown as DoctorCheck[];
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
