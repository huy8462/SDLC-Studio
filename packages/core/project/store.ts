/**
 * Kho đọc, ghi `.sdlc/project/project.yaml` và `.sdlc/project/users.yaml` (CMP-05; mục 3.2 của
 * DDD-00; mục 4.5 và 4.8 của DDD tổng quan).
 *
 * - Đọc tại một commit (mặc định đầu nhánh) và kiểm lược đồ. Tệp sai lược đồ: SYS-01 kèm tên tệp
 *   và trường; `schemaVersion` mới hơn bản cài đặt: SYS-08, nên mọi thao tác ghi dựa trên lần đọc
 *   đó đều bị từ chối.
 * - Ghi qua hàm `commit` của CMP-02: một lời gọi là một commit, kèm dòng lưu vết nếu có. Mỗi tệp
 *   ghi kèm mã băm blob lúc đọc (`baseBlobHash`), nên hai thao tác sát nhau không ghi đè nhau mà
 *   thao tác sau nhận ERR-DOC-02.
 */
import { withAudit, type AuditBuffer, type AuditEntry } from '../audit/index.js';
import {
  commit,
  readFileAt,
  type CommitFile,
  type CommitOptions,
  type CommitOutput,
  type Repo,
} from '../git/index.js';
import { err, ok, parseYamlValue, stringifyYaml, type Result } from '../kernel/index.js';
import { PROJECT_FILE, USERS_FILE, type Actor, type Project, type UsersFile } from './model.js';
import { validateProject, validateUsers } from './schema.js';

/** Một tệp đã đọc: giá trị và mã băm blob tại commit đã đọc. */
export interface Stored<T> {
  readonly value: T;
  readonly blobHash: string;
}

async function readYaml<T>(
  repo: Repo,
  path: string,
  commit: string,
  validate: (value: unknown, file: string) => Result<T>,
): Promise<Result<Stored<T>>> {
  const file = await readFileAt(repo, commit, path);
  if (!file.ok) return file;
  const parsed = parseYamlValue(file.value.content, path);
  if (!parsed.ok) return err('SYS-01', parsed.error.params, parsed.error.cause);
  const valid = validate(parsed.value ?? {}, path);
  return valid.ok ? ok({ value: valid.value, blobHash: file.value.blobHash }) : valid;
}

/** Đọc `project.yaml` tại `commit`. Chưa có tệp: SYS-03. */
export function readProject(repo: Repo, commit = 'HEAD'): Promise<Result<Stored<Project>>> {
  return readYaml(repo, PROJECT_FILE, commit, validateProject);
}

/** Đọc `users.yaml` tại `commit`. Chưa có tệp: SYS-03. */
export function readUsers(repo: Repo, commit = 'HEAD'): Promise<Result<Stored<UsersFile>>> {
  return readYaml(repo, USERS_FILE, commit, validateUsers);
}

/** Văn bản YAML của `project.yaml`. Thuộc tính tùy chọn rỗng thì không ghi. */
export function formatProject(project: Project): string {
  return (
    '# Dự án SDLC Studio (thực thể Project, mục 3.2 của DDD-00). Hệ thống ghi tệp này.\n' +
    stringifyYaml(project)
  );
}

/** Văn bản YAML của `users.yaml`. */
export function formatUsers(users: UsersFile): string {
  return (
    '# Người dùng và phân vai của dự án (User, RoleAssignment; mục 3.2 của DDD-00). Hệ thống ghi tệp này.\n' +
    stringifyYaml(users)
  );
}

/** Tác giả commit là người thực hiện (mục 4.5 của DDD tổng quan). */
export function authorOf(actor: Pick<Actor, 'displayName' | 'email'>): {
  name: string;
  email: string;
} {
  return { name: actor.displayName, email: actor.email };
}

/** Một thay đổi của tệp dự án: giá trị mới và mã băm blob lúc đọc (rỗng khi tệp chưa có). */
export interface ProjectFileChange<T> {
  readonly value: T;
  readonly baseBlobHash?: string;
}

export interface SaveProjectInput {
  readonly project?: ProjectFileChange<Project>;
  readonly users?: ProjectFileChange<UsersFile>;
  /** Tệp khác ghi cùng commit (cây thư mục lúc tạo dự án). */
  readonly extraFiles?: readonly CommitFile[];
  readonly actor: Pick<Actor, 'displayName' | 'email'>;
  readonly message: string;
  /** Tên thao tác, ghi vào dòng `Sdlc-Action`. */
  readonly action: string;
  /** Dòng lưu vết của thao tác, ghi trong cùng commit. */
  readonly audit?: AuditEntry;
  /** Hàng chờ dòng lưu vết của thao tác bị từ chối, ghi kèm commit này. */
  readonly buffer?: AuditBuffer;
}

/**
 * Ghi `project.yaml` và (hoặc) `users.yaml` trong một commit. Giá trị được kiểm lại theo lược đồ
 * trước khi ghi; sai lược đồ là lỗi lập trình nên trả SYS-01.
 */
export async function saveProjectFiles(
  repo: Repo,
  input: SaveProjectInput,
  options: CommitOptions = {},
): Promise<Result<CommitOutput>> {
  const files: CommitFile[] = [];
  if (input.project) {
    const valid = validateProject(input.project.value, PROJECT_FILE);
    if (!valid.ok) return valid;
    files.push({
      path: PROJECT_FILE,
      content: formatProject(valid.value),
      ...(input.project.baseBlobHash === undefined
        ? {}
        : { baseBlobHash: input.project.baseBlobHash }),
    });
  }
  if (input.users) {
    const valid = validateUsers(input.users.value, USERS_FILE);
    if (!valid.ok) return valid;
    files.push({
      path: USERS_FILE,
      content: formatUsers(valid.value),
      ...(input.users.baseBlobHash === undefined ? {} : { baseBlobHash: input.users.baseBlobHash }),
    });
  }
  files.push(...(input.extraFiles ?? []));
  const commitInput = {
    files,
    message: input.message,
    trailers: { 'Sdlc-Action': input.action },
    author: authorOf(input.actor),
  };
  // Dòng lưu vết của thao tác và các dòng đang chờ (thao tác bị từ chối) đi cùng commit này
  // (mục 5.14 của DDD-00). Commit thất bại thì các dòng chờ được trả lại hàng chờ.
  const pending = input.buffer?.take(repo) ?? [];
  const entries = input.audit ? [...pending, input.audit] : pending;
  const done = await commit(repo, withAudit(commitInput, entries), options);
  if (!done.ok || !done.value.created) input.buffer?.restore(repo, pending);
  return done;
}
