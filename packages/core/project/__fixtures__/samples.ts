/** Dữ liệu mẫu cho kiểm thử của CMP-05. */
import { defaultGates, defaultParams, type Project, type UsersFile } from '../model.js';

export function sampleProject(overrides: Partial<Project> = {}): Project {
  return {
    schemaVersion: 1,
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    description: 'Dự án mẫu',
    riskLevel: 'medium',
    domainPack: 'default',
    domainPackVersion: '0.1',
    sourceLanguage: 'vi',
    mainBranch: 'main',
    currentPhase: 0,
    createdAt: '2026-11-29T12:00:00Z',
    gates: defaultGates(),
    agentModels: [],
    params: defaultParams(),
    ...overrides,
  };
}

export const sampleUsers: UsersFile = {
  users: [{ id: 'huy', displayName: 'Huy', uiLanguage: 'vi' }],
  roles: [
    {
      userId: 'huy',
      permissions: ['admin', 'author', 'signer', 'viewer'],
      signRoles: ['Chủ sản phẩm'],
    },
  ],
};

