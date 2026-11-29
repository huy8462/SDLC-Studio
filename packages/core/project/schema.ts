/**
 * Lược đồ JSON của `project.yaml` và `users.yaml` (thực thể ở mục 3.2 của DDD-00), kèm các ràng
 * buộc không diễn đạt được bằng lược đồ (đủ 8 cổng, giá trị duy nhất, phân vai trỏ tới người dùng
 * có thật).
 *
 * Tệp sai lược đồ bị từ chối với SYS-01 kèm tên tệp, đường dẫn tới trường sai (`path`) và lý do,
 * cùng cách xử lý với `config.yaml` (mục 5.13 của DDD-00). Tệp có `schemaVersion` mới hơn bản cài
 * đặt trả SYS-08 (mục 4.8 của DDD tổng quan).
 */
import { compileSchema, err, ok, type Result } from '../kernel/index.js';
import {
  GATE_COUNT,
  LANGUAGES,
  PERMISSIONS,
  PROJECT_SCHEMA_VERSION,
  RISK_LEVELS,
  type Project,
  type UsersFile,
} from './model.js';

const SCHEMA = 'https://json-schema.org/draft/2020-12/schema';

export const VIEWPORT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'width', 'height'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 50 },
    width: { type: 'integer', minimum: 320, maximum: 3840 },
    height: { type: 'integer', minimum: 320, maximum: 3840 },
  },
} as const;

export const PROJECT_PARAMS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['maxDataAgeDays', 'viewports'],
  properties: {
    maxDataAgeDays: { type: 'integer', minimum: 1, maximum: 3650 },
    viewports: { type: 'array', minItems: 1, items: VIEWPORT_SCHEMA },
  },
} as const;

/** Tên một vai trò ký: 1 đến 50 ký tự (bảng trường SCR-05 của SRS-00). */
const SIGN_ROLE = { type: 'string', minLength: 1, maxLength: 50 } as const;

export const GATE_CONFIG_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['gate', 'required', 'signRoles'],
  properties: {
    gate: { type: 'integer', minimum: 1, maximum: GATE_COUNT },
    required: { type: 'boolean' },
    signRoles: { type: 'array', items: SIGN_ROLE },
  },
  // Ít nhất 1 vai trò ký khi cổng bắt buộc.
  if: { type: 'object', properties: { required: { const: true } } },
  then: { type: 'object', properties: { signRoles: { type: 'array', minItems: 1 } } },
} as const;

export const AGENT_MODEL_CONFIG_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['stage', 'agentType', 'model'],
  properties: {
    stage: { type: 'integer', minimum: 1, maximum: GATE_COUNT },
    agentType: { type: 'string', minLength: 1 },
    model: { type: 'string', minLength: 1 },
  },
} as const;

export const PROJECT_SCHEMA = {
  $schema: SCHEMA,
  type: 'object',
  additionalProperties: false,
  required: [
    'schemaVersion',
    'code',
    'name',
    'riskLevel',
    'domainPack',
    'domainPackVersion',
    'sourceLanguage',
    'mainBranch',
    'currentPhase',
    'createdAt',
    'gates',
    'params',
  ],
  properties: {
    schemaVersion: { type: 'integer', const: PROJECT_SCHEMA_VERSION },
    code: { type: 'string', pattern: '^[A-Z0-9-]{3,20}$' },
    name: { type: 'string', minLength: 1, maxLength: 100 },
    description: { type: 'string', maxLength: 1000 },
    riskLevel: { enum: RISK_LEVELS },
    domainPack: { type: 'string', minLength: 1 },
    domainPackVersion: { type: 'string', minLength: 1 },
    sourceLanguage: { enum: LANGUAGES },
    mainBranch: { type: 'string', minLength: 1 },
    currentPhase: { type: 'integer', minimum: 0, maximum: 4 },
    createdAt: { type: 'string', format: 'date-time' },
    gates: {
      type: 'array',
      minItems: GATE_COUNT,
      maxItems: GATE_COUNT,
      items: GATE_CONFIG_SCHEMA,
    },
    agentModels: { type: 'array', items: AGENT_MODEL_CONFIG_SCHEMA },
    params: PROJECT_PARAMS_SCHEMA,
    retiredDocs: { type: 'array', items: { type: 'string', minLength: 1 } },
  },
} as const;

export const USER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'displayName', 'uiLanguage'],
  properties: {
    id: { type: 'string', pattern: '^[a-z0-9-]{3,40}$' },
    displayName: { type: 'string', minLength: 1, maxLength: 100 },
    // Đề xuất của yêu cầu thay đổi số 10.
    email: { type: 'string', minLength: 3, maxLength: 254, pattern: '^[^\\s<>@]+@[^\\s<>@]+$' },
    uiLanguage: { enum: LANGUAGES },
  },
} as const;

export const ROLE_ASSIGNMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['userId', 'permissions'],
  properties: {
    userId: { type: 'string', pattern: '^[a-z0-9-]{3,40}$' },
    permissions: { type: 'array', minItems: 1, uniqueItems: true, items: { enum: PERMISSIONS } },
    signRoles: { type: 'array', uniqueItems: true, items: SIGN_ROLE },
  },
} as const;

export const USERS_FILE_SCHEMA = {
  $schema: SCHEMA,
  type: 'object',
  additionalProperties: false,
  required: ['users', 'roles'],
  properties: {
    users: { type: 'array', items: USER_SCHEMA },
    roles: { type: 'array', items: ROLE_ASSIGNMENT_SCHEMA },
  },
} as const;

const validateProjectSchema = compileSchema<Project>(PROJECT_SCHEMA);
const validateUsersSchema = compileSchema<UsersFile>(USERS_FILE_SCHEMA);

function invalid(file: string, path: string, reason: string): Result<never> {
  return err('SYS-01', { file, path, reason });
}

/** Phiên bản lược đồ ghi trong tệp lớn hơn bản cài đặt: SYS-08. */
export function newerSchemaVersion(value: unknown): number | undefined {
  const version = (value as { schemaVersion?: unknown } | null)?.schemaVersion;
  return typeof version === 'number' && version > PROJECT_SCHEMA_VERSION ? version : undefined;
}

/** Kiểm giá trị của `project.yaml`. */
export function validateProject(value: unknown, file = ''): Result<Project> {
  const newer = newerSchemaVersion(value);
  if (newer !== undefined) {
    return err('SYS-08', { file, found: newer, supported: PROJECT_SCHEMA_VERSION });
  }
  const checked = validateProjectSchema(value, { code: 'SYS-01', file });
  if (!checked.ok) return checked;
  const project = checked.value;
  // Đủ 8 cổng, mỗi số cổng đúng một lần, theo thứ tự 1..8.
  for (const [i, g] of project.gates.entries()) {
    if (g.gate !== i + 1) return invalid(file, `/gates/${i}/gate`, 'gates must be 1..8 in order');
  }
  const names = new Set<string>();
  for (const [i, v] of project.params.viewports.entries()) {
    if (names.has(v.name)) return invalid(file, `/params/viewports/${i}/name`, 'duplicate name');
    names.add(v.name);
  }
  return ok(project);
}

/** Kiểm giá trị của `users.yaml`: định danh duy nhất, mỗi phân vai trỏ tới một người dùng. */
export function validateUsers(value: unknown, file = ''): Result<UsersFile> {
  const checked = validateUsersSchema(value, { code: 'SYS-01', file });
  if (!checked.ok) return checked;
  const ids = new Set<string>();
  for (const [i, u] of checked.value.users.entries()) {
    if (ids.has(u.id)) return invalid(file, `/users/${i}/id`, 'duplicate id');
    ids.add(u.id);
  }
  const assigned = new Set<string>();
  for (const [i, r] of checked.value.roles.entries()) {
    if (!ids.has(r.userId)) return invalid(file, `/roles/${i}/userId`, 'unknown user');
    if (assigned.has(r.userId)) return invalid(file, `/roles/${i}/userId`, 'duplicate assignment');
    assigned.add(r.userId);
  }
  return ok(checked.value);
}
