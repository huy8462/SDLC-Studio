/** Môi trường kiểm thử của CMP-05: thư mục dữ liệu tạm, repo tạm, người dùng cục bộ. */
import { AuditBuffer } from '../../audit/index.js';
import { gitText } from '../../git/index.js';
import { createTempRepo, removeDir, tempDir, type TempRepo } from '../../git/temp-repo.js';
import { installPaths, type InstallPaths } from '../../install/index.js';
import { FakeClock } from '../../kernel/index.js';
import type { ProjectContext } from '../context.js';
import type { CreateProjectInput } from '../create.js';
import type { User } from '../model.js';

export const LOCAL_USER: User = {
  id: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  uiLanguage: 'vi',
};

export interface TestEnv {
  readonly paths: InstallPaths;
  readonly clock: FakeClock;
  readonly buffer: AuditBuffer;
  readonly ctx: ProjectContext;
  newRepo(): Promise<TempRepo>;
  newHome(): InstallPaths;
  dispose(): void;
}

export function createTestEnv(): TestEnv {
  const dirs: string[] = [];
  const repos: TempRepo[] = [];
  const newHome = (): InstallPaths => {
    const d = tempDir('sdlc dữ liệu ');
    dirs.push(d);
    return installPaths(d);
  };
  const paths = newHome();
  const clock = new FakeClock(new Date('2026-11-29T12:00:00Z'));
  const buffer = new AuditBuffer(clock);
  return {
    paths,
    clock,
    buffer,
    ctx: { paths, clock, buffer },
    newHome,
    newRepo: async () => {
      const r = await createTempRepo();
      repos.push(r);
      return r;
    },
    dispose: () => {
      for (const r of repos.splice(0)) r.dispose();
      for (const d of dirs.splice(0)) removeDir(d);
    },
  };
}

export function projectInput(
  repoPath: string,
  overrides: Partial<CreateProjectInput> = {},
): CreateProjectInput {
  return {
    code: 'SDLC-STUDIO',
    name: 'SDLC Studio',
    description: 'Dự án mẫu',
    repoPath,
    riskLevel: 'medium',
    domainPack: 'default',
    sourceLanguage: 'vi',
    ...overrides,
  };
}

export async function commitCount(t: TempRepo): Promise<number> {
  const out = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
  return out.ok ? Number(out.value) : 0;
}

export async function headFiles(t: TempRepo): Promise<string[]> {
  const out = await gitText(t.repo.root, ['ls-tree', '-r', '--name-only', 'HEAD']);
  return out.ok ? out.value.split('\n').filter((l) => l !== '') : [];
}

export { removeDir };
