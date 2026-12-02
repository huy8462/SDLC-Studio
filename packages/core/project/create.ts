/**
 * Tạo dự án (UC-1.1; FR-PRJ-01 đến 03; BR-COR-09; mục 5.5 của DDD-00).
 *
 * Trình tự:
 * 1. Kiểm dữ liệu vào: mã theo `^[A-Z0-9-]{3,20}$`, tên 1..100 ký tự, mô tả tối đa 1.000 ký tự,
 *    gói miền có trong bản cài đặt (sai: SYS-02 kèm tên trường).
 * 2. Mã đã có trong sổ đăng ký: ERR-PRJ-01.
 * 3. `checkRepo`: không phải repo git: ERR-PRJ-02; không ghi được: ERR-PRJ-04.
 * 4. BR-COR-09, một dự án một repo: đường dẫn đã có trong sổ đăng ký (so sánh không phân biệt hoa
 *    thường trên Windows), hoặc repo đã có `.sdlc/project/project.yaml` với mã khác: ERR-PRJ-03.
 *    Repo đã có `.sdlc` với cùng mã thì chỉ đăng ký lại, không ghi (dùng khi chuyển máy).
 * 5. Một commit `project.create` tạo cây thư mục ở mục 2.2 của DDD tổng quan: `.gitkeep` cho thư
 *    mục chưa có tệp, `project.yaml`, `users.yaml` (người tạo giữ mọi quyền và mọi vai trò ký),
 *    `counters.yaml` rỗng, `.sdlc/.gitattributes`.
 * 6. Thêm `ProjectRef` vào `config.yaml`.
 *
 * Tạo dự án không thuộc danh sách thao tác lưu vết của NFR-15 (yêu cầu thay đổi số 9): commit đã
 * ghi tác giả và dòng `Sdlc-Action: project.create`.
 */
import { checkRepo, ensureRepoConfig, headCommit, listFiles, openRepo } from '../git/index.js';
import type { CommitFile } from '../git/index.js';
import { addProjectRef, readInstallConfig, repoPathKey } from '../install/index.js';
import { err, ok, timestamp, type Result } from '../kernel/index.js';
import { authorize } from './authorize.js';
import { domainPackVersionOf, installActorOf, type ProjectContext } from './context.js';
import {
  defaultGates,
  defaultParams,
  PERMISSIONS,
  PROJECT_CODE_PATTERN,
  PROJECT_SCHEMA_VERSION,
  projectSignRoles,
  userEmail,
  type Language,
  type Project,
  type RiskLevel,
  type User,
  type UsersFile,
} from './model.js';
import { readProject, saveProjectFiles } from './store.js';

/** Dữ liệu vào của `createProject` (điểm cuối `createProject`). */
export interface CreateProjectInput {
  readonly code: string;
  readonly name: string;
  readonly description?: string;
  readonly repoPath: string;
  readonly riskLevel: RiskLevel;
  readonly domainPack: string;
  readonly sourceLanguage: Language;
}

/** Thư mục của cây ở mục 2.2 của DDD tổng quan (và mục 6.2 của SRS-00) được tạo khi tạo dự án. */
export const PROJECT_TREE_DIRS: readonly string[] = [
  'docs/BRD',
  'docs/SRS',
  'docs/TSD',
  'docs/DDD',
  'docs/UIUX',
  'docs/TEST',
  'docs/RELEASE',
  'docs/OPS',
  'docs/UG',
  '.sdlc/gates',
  '.sdlc/signoffs',
  '.sdlc/cr',
  '.sdlc/runs',
  '.sdlc/stages',
  '.sdlc/audit',
];

export const SDLC_GITATTRIBUTES = '.sdlc/.gitattributes';
export const COUNTERS_FILE = '.sdlc/counters.yaml';
export const GITLEAKS_CONFIG = '.gitleaks.toml';

/**
 * `.sdlc/.gitattributes`: tệp văn bản của `.sdlc` dùng LF; ảnh chụp, tệp bằng chứng, bản xuất là nhị
 * phân. Bản đầu chỉ có dòng `* text eol=lf` làm git đổi byte CR LF trong ảnh PNG khi `git add`
 * (TSK-148); dự án đã có tệp bản đầu thì sửa bằng một commit.
 */
export const SDLC_GITATTRIBUTES_CONTENT = [
  '* text eol=lf',
  ...['png', 'jpg', 'jpeg', 'gif', 'webp', 'pdf', 'docx', 'xlsx', 'zip', 'gz'].map(
    (x) => `*.${x} binary`,
  ),
  '',
].join('\n');

/**
 * Cấu hình Gitleaks mặc định khi repo chưa có (L6 của test Windows Pha 3): luật mặc định, bỏ qua tệp
 * dấu băm bộ quy chuẩn mà sản phẩm ghi khi duyệt trên SCR-47 (không phải bí mật).
 */
export const GITLEAKS_DEFAULT = [
  '# Cấu hình Gitleaks do SDLC Studio tạo khi dự án chưa có (FR-S5-10).',
  '[extend]',
  'useDefault = true',
  '',
  '[[allowlists]]',
  'description = "Dấu băm của bộ quy chuẩn đã duyệt, do SDLC Studio ghi (không phải bí mật)"',
  'paths = [',
  "  '''^\\.sdlc/stages/S4/tokens-approval\\.yaml$''',",
  ']',
  '',
].join('\n');

function checkInput(input: CreateProjectInput): Result<void> {
  if (!PROJECT_CODE_PATTERN.test(input.code)) return err('SYS-02', { field: 'code' });
  const name = input.name.trim();
  if (name.length < 1 || name.length > 100) return err('SYS-02', { field: 'name' });
  if ((input.description ?? '').length > 1000) return err('SYS-02', { field: 'description' });
  return ok();
}

/** Tệp của cây thư mục còn thiếu ở đầu nhánh (repo trống thì là tất cả). */
async function treeFiles(
  repo: Parameters<typeof listFiles>[0],
  hasHead: boolean,
): Promise<Result<CommitFile[]>> {
  const existing = new Set<string>();
  if (hasHead) {
    const files = await listFiles(repo, 'HEAD', ['docs', '.sdlc', GITLEAKS_CONFIG]);
    if (!files.ok) return files;
    for (const f of files.value) existing.add(f.path);
  }
  const hasFileUnder = (dir: string): boolean => [...existing].some((p) => p.startsWith(`${dir}/`));
  const out: CommitFile[] = PROJECT_TREE_DIRS.filter((d) => !hasFileUnder(d)).map((d) => ({
    path: `${d}/.gitkeep`,
    content: '',
  }));
  if (!existing.has(COUNTERS_FILE)) {
    out.push({ path: COUNTERS_FILE, content: '{}\n' });
  }
  if (!existing.has(SDLC_GITATTRIBUTES)) {
    out.push({ path: SDLC_GITATTRIBUTES, content: SDLC_GITATTRIBUTES_CONTENT });
  }
  if (!existing.has(GITLEAKS_CONFIG)) {
    out.push({ path: GITLEAKS_CONFIG, content: GITLEAKS_DEFAULT });
  }
  return ok(out);
}

/**
 * Tạo dự án trên một repo git và đăng ký vào bản cài đặt. `creator` là người dùng cục bộ; người
 * này giữ cả bốn quyền và mọi vai trò ký của dự án (FR-PRJ-08).
 */
export async function createProject(
  ctx: ProjectContext,
  creator: User,
  input: CreateProjectInput,
): Promise<Result<Project>> {
  // Tạo dự án cần quyền Quản trị dự án ở mức bản cài đặt (DEF-P4-011).
  const actor = await installActorOf(ctx, creator);
  if (!actor.ok) return actor;
  const allowed = authorize(actor.value, 'project.create');
  if (!allowed.ok) return allowed;
  const checked = checkInput(input);
  if (!checked.ok) return checked;
  const packVersion = domainPackVersionOf(ctx, input.domainPack);
  if (packVersion === undefined) return err('SYS-02', { field: 'domainPack' });

  const config = await readInstallConfig(ctx.paths);
  if (!config.ok) return config;
  if (config.value.projects.some((p) => p.code === input.code)) {
    return err('ERR-PRJ-01', { code: input.code });
  }

  const check = await checkRepo(input.repoPath);
  if (!check.ok) return check;
  if (!check.value.isRepo || check.value.root === undefined) {
    return err('ERR-PRJ-02', { path: input.repoPath });
  }
  if (!check.value.writable) return err('ERR-PRJ-04', { path: input.repoPath });
  const root = check.value.root;
  const platform = ctx.platform ?? process.platform;
  const key = repoPathKey(root, platform);
  const registered = config.value.projects.find((p) => repoPathKey(p.repoPath, platform) === key);
  if (registered !== undefined) {
    return err('ERR-PRJ-03', { path: input.repoPath, project: registered.code });
  }
  if (check.value.branch === undefined) {
    // HEAD không trỏ vào nhánh nào: không có nhánh chính để commit vào.
    return err('ERR-PRJ-04', { path: input.repoPath, reason: 'detached HEAD' });
  }

  const opened = await openRepo(root);
  if (!opened.ok) return opened;
  const repo = opened.value;
  const hasHead = (await headCommit(repo)).ok;
  if (hasHead) {
    const existing = await readProject(repo);
    if (existing.ok) {
      if (existing.value.value.code !== input.code) {
        return err('ERR-PRJ-03', { path: input.repoPath, project: existing.value.value.code });
      }
      // Cùng mã: chỉ đăng ký lại, không ghi vào repo.
      const added = await addProjectRef(
        ctx.paths,
        { code: input.code, repoPath: root },
        ctx.clock,
        { ...ctx.configOptions, platform },
      );
      return added.ok ? ok(existing.value.value) : added;
    }
    if (existing.error.code !== 'SYS-03') return existing;
  }

  const project: Project = {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    code: input.code,
    name: input.name.trim(),
    ...(input.description ? { description: input.description } : {}),
    riskLevel: input.riskLevel,
    domainPack: input.domainPack,
    domainPackVersion: packVersion,
    sourceLanguage: input.sourceLanguage,
    mainBranch: check.value.branch,
    currentPhase: 0,
    createdAt: timestamp(ctx.clock),
    gates: defaultGates(input.riskLevel),
    agentModels: [],
    params: defaultParams(),
  };
  const users: UsersFile = {
    users: [creator],
    roles: [
      {
        userId: creator.id,
        permissions: [...PERMISSIONS],
        signRoles: projectSignRoles(project),
      },
    ],
  };

  const configured = await ensureRepoConfig(repo);
  if (!configured.ok) return configured;
  const tree = await treeFiles(repo, hasHead);
  if (!tree.ok) return tree;
  const saved = await saveProjectFiles(
    repo,
    {
      project: { value: project, baseBlobHash: '' },
      users: { value: users, baseBlobHash: '' },
      extraFiles: tree.value,
      actor: { displayName: creator.displayName, email: userEmail(creator) },
      message: `Tạo dự án ${project.code}`,
      action: 'project.create',
    },
    ctx.commitOptions,
  );
  if (!saved.ok) return saved;

  const added = await addProjectRef(ctx.paths, { code: project.code, repoPath: root }, ctx.clock, {
    ...ctx.configOptions,
    platform,
  });
  return added.ok ? ok(project) : added;
}
