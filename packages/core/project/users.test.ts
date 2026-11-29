import { afterEach, describe, expect, it } from 'vitest';

import { listAudit } from '../audit/index.js';
import {
  commitCount,
  createTestEnv,
  LOCAL_USER,
  projectInput,
  type TestEnv,
} from './__fixtures__/env.js';
import { loadActor, openProject } from './context.js';
import { createProject } from './create.js';
import { addUser, assignRoles, listUsers } from './users.js';

let env: TestEnv;
afterEach(() => env.dispose());

async function open() {
  const opened = await openProject(env.ctx, 'SDLC-STUDIO');
  if (!opened.ok) throw new Error(opened.error.code);
  return { opened: opened.value, actor: loadActor(opened.value, LOCAL_USER) };
}

describe('listUsers, addUser, assignRoles (UC-1.3, FR-PRJ-06)', () => {
  it('gán vai trò ký cho người dùng cục bộ rồi đọc lại đúng', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    const first = await open();
    const r = await assignRoles(env.ctx, first.opened, first.actor, 'huy', {
      roles: ['viewer', 'signer', 'admin', 'author'],
      signRoles: ['Chủ sản phẩm', 'Vận hành'],
    });
    expect(r.ok && r.value).toEqual({
      userId: 'huy',
      permissions: ['admin', 'author', 'signer', 'viewer'],
      signRoles: ['Chủ sản phẩm', 'Vận hành'],
    });
    const again = await open();
    const users = listUsers(again.opened, again.actor);
    expect(users.ok && users.value.roles).toEqual([r.ok && r.value]);
    expect(again.actor.signRoles).toEqual(['Chủ sản phẩm', 'Vận hành']);
    expect(await commitCount(t)).toBe(2);
    const records = await listAudit(t.repo);
    expect(records.ok && records.value[0]).toMatchObject({
      action: 'roles',
      target: 'huy',
      newValue:
        '{"permissions":["admin","author","signer","viewer"],"signRoles":["Chủ sản phẩm","Vận hành"]}',
    });
  });

  it('thêm người dùng, rồi gán quyền chỉ xem; người đó không sửa được phân vai', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    const a = await open();
    const added = await addUser(env.ctx, a.opened, a.actor, {
      displayName: 'Trần Lan',
      email: 'lan@example.invalid',
    });
    expect(added.ok && added.value.id).toBe('tran-lan');
    const b = await open();
    expect(
      (
        await assignRoles(env.ctx, b.opened, b.actor, 'tran-lan', {
          roles: ['viewer'],
          signRoles: [],
        })
      ).ok,
    ).toBe(true);
    const c = await open();
    const lan = loadActor(c.opened, { id: 'tran-lan', displayName: 'Trần Lan' });
    expect(lan.roles).toEqual(['viewer']);
    const denied = await assignRoles(env.ctx, c.opened, lan, 'huy', {
      roles: ['viewer'],
      signRoles: [],
    });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
  });

  it('quyền lạ, quyền rỗng, vai trò ký không có trong cấu hình cổng: SYS-02; người lạ: SYS-03', async () => {
    env = createTestEnv();
    const t = await env.newRepo();
    await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
    const { opened, actor } = await open();
    const cases = [
      [{ roles: ['root'], signRoles: [] }, 'roles'],
      [{ roles: [], signRoles: [] }, 'roles'],
      [{ roles: ['signer'], signRoles: ['Giám đốc'] }, 'signRoles'],
    ] as const;
    for (const [input, field] of cases) {
      const r = await assignRoles(env.ctx, opened, actor, 'huy', input);
      expect(!r.ok && r.error).toEqual({ code: 'SYS-02', params: { field } });
    }
    const r = await assignRoles(env.ctx, opened, actor, 'khong-co', {
      roles: ['viewer'],
      signRoles: [],
    });
    expect(!r.ok && r.error.code).toBe('SYS-03');
    expect(await commitCount(t)).toBe(1);
  });
});
