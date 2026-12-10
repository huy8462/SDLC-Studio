/** Repo tạm cho test của phần bảo mật, go-live giai đoạn 7 (TSK-163 đến 167). */
import { FakeClock } from '@sdlc-studio/core/kernel';
import {
  defaultGates,
  ENVIRONMENTS_FILE,
  type Actor,
  type GateConfig,
  type OpenedProject,
} from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';

export const ENVS = `environments:
  - name: SIT
    kind: sit
    address: http://sit.example.vn:4700
    isProduction: false
    usesSampleData: true
  - name: Production
    kind: production
    address: https://studio.example.vn
    isProduction: true
    usesSampleData: false
`;

export const author: Actor = {
  userId: 'huy',
  displayName: 'Huy',
  email: 'huy@example.invalid',
  roles: ['author'],
  signRoles: [],
};
export const security: Actor = {
  userId: 'an',
  displayName: 'An',
  email: 'an@example.invalid',
  roles: ['signer'],
  signRoles: ['An toàn thông tin'],
};
export const ops: Actor = {
  userId: 'vh',
  displayName: 'Vận',
  email: 'vh@example.invalid',
  roles: ['signer'],
  signRoles: ['Vận hành'],
};
export const viewer: Actor = { ...author, userId: 'xem', roles: ['viewer'] };

/** Cổng mặc định (cổng 7: Vận hành, An toàn thông tin). */
export const GATES: readonly GateConfig[] = defaultGates();

export interface S7Fixture {
  readonly t: TempRepo;
  readonly ctx: never;
  readonly clock: FakeClock;
  readonly opened: OpenedProject;
}

export async function s7Fixture(
  repos: TempRepo[],
  files: Record<string, string> = {},
  options: { readonly gates?: readonly GateConfig[]; readonly now?: string } = {},
): Promise<S7Fixture> {
  const t = await createTempRepo();
  repos.push(t);
  await t.write({ [ENVIRONMENTS_FILE]: ENVS, ...files });
  const clock = new FakeClock(options.now ?? '2026-12-02T10:00:00Z');
  const ctx = { clock, commitOptions: {} } as never;
  const opened = {
    ref: { code: 'SDLC-STUDIO' },
    repo: t.repo,
    project: {
      value: {
        code: 'SDLC-STUDIO',
        name: 'SDLC Studio',
        gates: options.gates ?? GATES,
        sourceLanguage: 'vi',
      },
    },
  } as unknown as OpenedProject;
  return { t, ctx, clock, opened };
}
