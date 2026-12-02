/**
 * Đọc `.sdlc/project/environments.yaml` (thực thể `Environment` của DDD-07, CMP-27; TSK-133).
 *
 * Pha 3 đọc tệp viết tay; từ Pha 4 (TSK-144) tệp được ghi qua `saveEnvironments` (gói s7) bằng
 * `formatEnvironmentsFile`, đọc được nguyên trạng tệp viết tay. Tệp có dạng
 * `{environments: Environment[]}`. Ngoài lược đồ: tên duy nhất, tối đa một môi trường production,
 * `isProduction` đúng khi và chỉ khi `kind` là `production`, `address` là địa chỉ `http:` hoặc
 * `https:` không có thông tin đăng nhập, truy vấn hay mảnh. Sai thì ERR-TRC-01 kèm tên tệp và đường
 * dẫn tới trường sai. Chưa có tệp thì danh sách rỗng.
 */
import { Buffer } from 'node:buffer';

import { listFiles, readBlobs, type Repo } from '../git/index.js';
import {
  compileSchema,
  err,
  ok,
  parseYamlValue,
  stringifyYaml,
  type Result,
} from '../kernel/index.js';

export const ENVIRONMENTS_FILE = '.sdlc/project/environments.yaml';

export const ENVIRONMENT_KINDS = ['dev', 'sit', 'performance', 'rehearsal', 'production'] as const;
export type EnvironmentKind = (typeof ENVIRONMENT_KINDS)[number];

/** Môi trường (DDD-07). */
export interface Environment {
  readonly name: string;
  readonly kind: EnvironmentKind;
  /** Địa chỉ gốc; hệ thống được kiểm thử chỉ được gọi dưới địa chỉ này (API-10). */
  readonly address?: string;
  readonly isProduction: boolean;
  readonly usesSampleData: boolean;
  /** Cấu hình: số máy, bộ xử lý, bộ nhớ. */
  readonly sizing?: string;
  /** Tên mục thông tin xác thực trong kho bí mật; giá trị không bao giờ nằm trong repo. */
  readonly secretRef?: string;
}

export interface EnvironmentsFile {
  readonly environments: readonly Environment[];
}

export const ENVIRONMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'kind', 'isProduction', 'usesSampleData'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
    kind: { enum: [...ENVIRONMENT_KINDS] },
    address: { type: 'string', minLength: 1, maxLength: 2000 },
    isProduction: { type: 'boolean' },
    usesSampleData: { type: 'boolean' },
    sizing: { type: 'string', maxLength: 500 },
    secretRef: { type: 'string', pattern: '^[A-Za-z0-9._/-]{1,140}$' },
  },
} as const;

export const validateEnvironmentsFile = compileSchema<EnvironmentsFile>({
  type: 'object',
  additionalProperties: false,
  required: ['environments'],
  properties: { environments: { type: 'array', items: ENVIRONMENT_SCHEMA } },
});

/** Lý do địa chỉ gốc không dùng được; `undefined` khi hợp lệ. */
export function addressProblem(address: string): string | undefined {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return 'không phải địa chỉ hợp lệ';
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'chỉ nhận http hoặc https';
  if (url.username !== '' || url.password !== '') return 'không được ghi thông tin đăng nhập';
  if (url.search !== '' || url.hash !== '') return 'không được có truy vấn hay mảnh';
  return undefined;
}

/** Chỗ sai đầu tiên của danh sách ngoài lược đồ: vị trí, trường, lý do. */
export interface EnvironmentProblem {
  readonly index: number;
  readonly field: string;
  readonly reason: string;
}

/**
 * Ràng buộc ngoài lược đồ của danh sách đã đúng lược đồ: tên duy nhất, `isProduction` đúng khi và chỉ
 * khi loại là production, tối đa một production, địa chỉ hợp lệ. `undefined` khi đạt. Hàm thuần.
 */
export function environmentsProblem(
  environments: readonly Environment[],
): EnvironmentProblem | undefined {
  const names = new Set<string>();
  let production = 0;
  for (const [index, e] of environments.entries()) {
    const bad = (field: string, reason: string) => ({ index, field, reason });
    if (names.has(e.name)) return bad('name', `tên trùng: ${e.name}`);
    names.add(e.name);
    if (e.isProduction !== (e.kind === 'production'))
      return bad('isProduction', 'phải đúng khi và chỉ khi loại là production');
    if (e.isProduction) production += 1;
    if (production > 1) return bad('kind', 'tối đa 1 môi trường production');
    const p = e.address === undefined ? undefined : addressProblem(e.address);
    if (p) return bad('address', p);
  }
  return undefined;
}

/** Nội dung tệp (chưa có tệp: `undefined`) thành danh sách môi trường đã kiểm. */
export function parseEnvironmentsFile(text: string | undefined): Result<EnvironmentsFile> {
  if (text === undefined) return ok({ environments: [] });
  const value = parseYamlValue(text, ENVIRONMENTS_FILE);
  if (!value.ok) return value;
  const file = validateEnvironmentsFile(value.value ?? { environments: [] }, {
    file: ENVIRONMENTS_FILE,
  });
  if (!file.ok) return file;
  const p = environmentsProblem(file.value.environments);
  return p
    ? err('ERR-TRC-01', {
        file: ENVIRONMENTS_FILE,
        path: `/environments/${p.index}/${p.field}`,
        reason: p.reason,
      })
    : file;
}

/** Nội dung tệp của danh sách (thứ tự trường theo lược đồ, bỏ trường trống). Hàm thuần. */
export function formatEnvironmentsFile(environments: readonly Environment[]): string {
  const keys = Object.keys(ENVIRONMENT_SCHEMA.properties) as (keyof Environment)[];
  return stringifyYaml({
    environments: environments.map((e) =>
      Object.fromEntries(keys.filter((k) => e[k] !== undefined).map((k) => [k, e[k]])),
    ),
  });
}

/** Danh sách môi trường tại `commit` kèm mã blob của tệp (để ghi có kiểm xung đột). */
export async function readEnvironmentsFile(
  repo: Repo,
  commit: string,
): Promise<Result<{ environments: readonly Environment[]; blobHash?: string }>> {
  const listed = await listFiles(repo, commit, [ENVIRONMENTS_FILE]);
  if (!listed.ok) return listed;
  const entry = listed.value.find((f) => f.path === ENVIRONMENTS_FILE);
  if (entry === undefined) return ok({ environments: [] });
  const blobs = await readBlobs(repo, [entry.blobHash]);
  if (!blobs.ok) return blobs;
  const parsed = parseEnvironmentsFile(Buffer.from(blobs.value[0] ?? []).toString('utf8'));
  return parsed.ok
    ? ok({ environments: parsed.value.environments, blobHash: entry.blobHash })
    : parsed;
}

/** Danh sách môi trường của dự án tại `commit`. */
export async function readEnvironments(
  repo: Repo,
  commit: string,
): Promise<Result<readonly Environment[]>> {
  const r = await readEnvironmentsFile(repo, commit);
  return r.ok ? ok(r.value.environments) : r;
}

/** Môi trường theo tên; chỉ môi trường có địa chỉ mới gọi được (ERR-S6-01 khi không có). */
export function findEnvironment(
  environments: readonly Environment[],
  name: string | undefined,
): Result<Environment & { readonly address: string }> {
  const e = name === undefined ? undefined : environments.find((x) => x.name === name);
  if (e?.address === undefined)
    return err('ERR-S6-01', { field: 'environment', value: name ?? '' });
  return ok(e as Environment & { readonly address: string });
}
