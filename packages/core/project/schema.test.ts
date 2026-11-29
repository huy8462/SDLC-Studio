import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseYamlValue } from '../kernel/index.js';
import { sampleProject, sampleUsers } from './__fixtures__/samples.js';
import { defaultGates, defaultParams, type Project, type UsersFile } from './model.js';
import {
  AGENT_MODEL_CONFIG_SCHEMA,
  GATE_CONFIG_SCHEMA,
  PROJECT_PARAMS_SCHEMA,
  PROJECT_SCHEMA,
  ROLE_ASSIGNMENT_SCHEMA,
  USER_SCHEMA,
  validateProject,
  validateUsers,
  VIEWPORT_SCHEMA,
} from './schema.js';

describe('lược đồ Project (mục 3.2 của DDD-00)', () => {
  it('tệp mẫu hợp lệ qua lược đồ', () => {
    const r = validateProject(sampleProject(), 'project.yaml');
    expect(r.ok).toBe(true);
  });

  it.each(['code', 'schemaVersion'] as const)('thiếu %s bị từ chối kèm tên trường', (field) => {
    const value = Object.fromEntries(
      Object.entries(sampleProject()).filter(([key]) => key !== field),
    );
    const r = validateProject(value, '.sdlc/project/project.yaml');
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.code).toBe('SYS-01');
    expect(r.error.params['file']).toBe('.sdlc/project/project.yaml');
    expect(String(r.error.params['reason'])).toContain(field);
  });

  it('mã sai mẫu, thiếu cổng, cổng sai thứ tự, vai trò ký rỗng ở cổng bắt buộc bị từ chối', () => {
    const bad: [Partial<Project>, string][] = [
      [{ code: 'ab' }, '/code'],
      [{ gates: defaultGates().slice(0, 7) }, '/gates'],
      [{ gates: defaultGates().reverse() }, '/gates/0/gate'],
      [
        { gates: defaultGates().map((g) => (g.gate === 3 ? { ...g, signRoles: [] } : g)) },
        '/gates/2/signRoles',
      ],
      [
        {
          params: {
            maxDataAgeDays: 90,
            viewports: [
              { name: 'a', width: 400, height: 400 },
              { name: 'a', width: 500, height: 500 },
            ],
          },
        },
        '/params/viewports/1/name',
      ],
      [{ params: { maxDataAgeDays: 0, viewports: defaultParams().viewports } }, '/params'],
      [{ currentPhase: 5 }, '/currentPhase'],
    ];
    for (const [patch, path] of bad) {
      const r = validateProject(sampleProject(patch));
      expect(r.ok, JSON.stringify(patch)).toBe(false);
      if (!r.ok) expect(String(r.error.params['path'])).toContain(path);
    }
  });

  it('cổng không bắt buộc được phép không có vai trò ký', () => {
    const gates = defaultGates().map((g) =>
      g.gate === 7 ? { ...g, required: false, signRoles: [] } : g,
    );
    expect(validateProject(sampleProject({ gates })).ok).toBe(true);
  });

  it('schemaVersion mới hơn bản cài đặt trả SYS-08', () => {
    const r = validateProject({ ...sampleProject(), schemaVersion: 99 }, 'project.yaml');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatchObject({ code: 'SYS-08', params: { found: 99 } });
  });
});

describe('lược đồ users.yaml (User, RoleAssignment)', () => {
  it('tệp mẫu hợp lệ', () => {
    expect(validateUsers(sampleUsers).ok).toBe(true);
  });

  it('định danh sai mẫu, trùng, phân vai trỏ tới người dùng không có, không có quyền nào', () => {
    const cases: [UsersFile, string][] = [
      [{ users: [{ id: 'Huy', displayName: 'Huy', uiLanguage: 'vi' }], roles: [] }, '/users/0/id'],
      [
        {
          users: [
            { id: 'huy', displayName: 'Huy', uiLanguage: 'vi' },
            { id: 'huy', displayName: 'Huy 2', uiLanguage: 'en' },
          ],
          roles: [],
        },
        '/users/1/id',
      ],
      [
        { users: sampleUsers.users, roles: [{ userId: 'lan', permissions: ['viewer'] }] },
        '/roles/0',
      ],
      [{ users: sampleUsers.users, roles: [{ userId: 'huy', permissions: [] }] }, '/roles/0'],
    ];
    for (const [value, path] of cases) {
      const r = validateUsers(value);
      expect(r.ok, JSON.stringify(value)).toBe(false);
      if (!r.ok) expect(String(r.error.params['path'])).toContain(path);
    }
  });
});

/**
 * Điều kiện hoàn thành chung số 5 (mục 6 của PLAN tổng quan): tên thuộc tính của kiểu thực thể
 * trùng lược đồ trong `openapi.yaml`.
 */
describe('mô hình dữ liệu khớp openapi.yaml', () => {
  const openapiPath = fileURLToPath(new URL('../../../docs/DDD/api/openapi.yaml', import.meta.url));
  const spec = parseYamlValue(readFileSync(openapiPath, 'utf8'));
  const schemas = (
    spec.ok ? (spec.value as { components: { schemas: Record<string, unknown> } }) : undefined
  )?.components.schemas;

  /** Thuộc tính mà yêu cầu thay đổi số 10 đề xuất thêm, chưa có ở openapi.yaml. */
  const proposed: Record<string, string[]> = { User: ['email'] };

  const cases: [string, { properties: object; required?: readonly string[] }][] = [
    ['Project', PROJECT_SCHEMA],
    ['GateConfig', GATE_CONFIG_SCHEMA],
    ['AgentModelConfig', AGENT_MODEL_CONFIG_SCHEMA],
    ['ProjectParams', PROJECT_PARAMS_SCHEMA],
    ['Viewport', VIEWPORT_SCHEMA],
    ['User', USER_SCHEMA],
    ['RoleAssignment', ROLE_ASSIGNMENT_SCHEMA],
  ];

  it.each(cases)('%s: cùng tên thuộc tính và cùng tính bắt buộc', (name, ours) => {
    const theirs = schemas?.[name] as { properties: object; required?: string[] } | undefined;
    expect(theirs, name).toBeDefined();
    if (!theirs) return;
    const extra = proposed[name] ?? [];
    expect(Object.keys(ours.properties).filter((k) => !extra.includes(k))).toEqual(
      Object.keys(theirs.properties),
    );
    expect([...(ours.required ?? [])].sort()).toEqual([...(theirs.required ?? [])].sort());
  });
});
