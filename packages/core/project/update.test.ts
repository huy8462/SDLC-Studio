import { afterEach, describe, expect, it } from 'vitest';

import { listAudit } from '../audit/index.js';
import { readInstallConfig } from '../install/index.js';
import {
  commitCount,
  createTestEnv,
  LOCAL_USER,
  projectInput,
  type TestEnv,
} from './__fixtures__/env.js';
import { loadActor, openProject, type OpenedProject } from './context.js';
import { createProject } from './create.js';
import { defaultGates, type Actor } from './model.js';
import { completeSetup, userIdFrom } from './setup.js';
import {
  gatesForRiskChange,
  getProject,
  listProjects,
  saveGateConfig,
  updateProject,
  type ProjectPatch,
} from './update.js';
import type { TempRepo } from '../git/temp-repo.js';

let env: TestEnv;
afterEach(() => env.dispose());

async function setupProject(): Promise<{ t: TempRepo; opened: OpenedProject; actor: Actor }> {
  env = createTestEnv();
  const t = await env.newRepo();
  const created = await createProject(env.ctx, LOCAL_USER, projectInput(t.repo.root));
  if (!created.ok) throw new Error(created.error.code);
  const opened = await openProject(env.ctx, 'SDLC-STUDIO');
  if (!opened.ok) throw new Error(opened.error.code);
  return { t, opened: opened.value, actor: loadActor(opened.value, LOCAL_USER) };
}

describe('completeSetup (SCR-01, FR-PRJ-08)', () => {
  it('tạo người dùng cục bộ; lần thứ hai bị từ chối', async () => {
    env = createTestEnv();
    const r = await completeSetup(env.paths, { displayName: ' Nguyễn Đức Huy ', uiLanguage: 'en' });
    expect(r.ok && r.value).toEqual({
      id: 'nguyen-duc-huy',
      displayName: 'Nguyễn Đức Huy',
      uiLanguage: 'en',
    });
    const config = await readInstallConfig(env.paths);
    expect(config.ok && config.value.localUser?.id).toBe('nguyen-duc-huy');
    const again = await completeSetup(env.paths, { displayName: 'Lan', uiLanguage: 'vi' });
    expect(!again.ok && again.error.code).toBe('ERR-PRJ-05');
  });

  it('định danh từ tên hiển thị: bỏ dấu, ngắn thì thêm hậu tố, trùng thì đánh số', () => {
    expect(userIdFrom('Huy')).toBe('huy');
    expect(userIdFrom('An')).toBe('an-01');
    expect(userIdFrom('!!!')).toBe('user');
    expect(userIdFrom('Huy', ['huy', 'huy-2'])).toBe('huy-3');
  });

  it('tên trống, thư sai dạng: SYS-02', async () => {
    env = createTestEnv();
    const a = await completeSetup(env.paths, { displayName: ' ', uiLanguage: 'vi' });
    expect(!a.ok && a.error).toEqual({ code: 'SYS-02', params: { field: 'displayName' } });
    const b = await completeSetup(env.paths, { displayName: 'Huy', email: 'x', uiLanguage: 'vi' });
    expect(!b.ok && b.error).toEqual({ code: 'SYS-02', params: { field: 'email' } });
  });
});

describe('listProjects, getProject (FR-PRJ-04, FR-PRJ-09)', () => {
  it('liệt kê dự án người dùng có quyền; ở Pha 0 giai đoạn đang làm là 1, cổng Chưa mở', async () => {
    const { opened, actor } = await setupProject();
    const mine = await listProjects(env.ctx, 'huy');
    expect(mine.ok && mine.value).toEqual([
      { code: 'SDLC-STUDIO', name: 'SDLC Studio', activeStage: 1, gateStatus: 'drafting' },
    ]);
    const others = await listProjects(env.ctx, 'lan');
    expect(others.ok && others.value).toEqual([]);
    expect(getProject(opened, actor).ok).toBe(true);
    const stranger = loadActor(opened, { id: 'lan', displayName: 'Lan' });
    const denied = getProject(opened, stranger);
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
  });
});

describe('updateProject (UC-1.4)', () => {
  it('sửa tên tạo 1 commit và 1 dòng lưu vết có giá trị cũ, mới', async () => {
    const { t, opened, actor } = await setupProject();
    const r = await updateProject(env.ctx, opened, actor, { name: 'SDLC Studio mới' });
    expect(r.ok && r.value.name).toBe('SDLC Studio mới');
    expect(await commitCount(t)).toBe(2);
    const records = await listAudit(t.repo);
    expect(records.ok && records.value).toEqual([
      {
        at: '2026-11-29T12:00:00Z',
        userId: 'huy',
        action: 'project_config',
        target: 'name',
        result: 'ok',
        baseCommit: expect.stringMatching(/^[0-9a-f]{40}$/),
        oldValue: '{"name":"SDLC Studio"}',
        newValue: '{"name":"SDLC Studio mới"}',
      },
    ]);
  });

  it('không đổi gì: không commit, không lưu vết', async () => {
    const { t, opened, actor } = await setupProject();
    const r = await updateProject(env.ctx, opened, actor, { name: 'SDLC Studio' });
    expect(r.ok).toBe(true);
    expect(await commitCount(t)).toBe(1);
  });

  it('cố sửa mã, đường dẫn repo, gói miền bị từ chối', async () => {
    const { t, opened, actor } = await setupProject();
    for (const field of ['code', 'repoPath', 'domainPack']) {
      const patch = { [field]: 'KHAC' } as unknown as ProjectPatch;
      const r = await updateProject(env.ctx, opened, actor, patch);
      expect(!r.ok && r.error).toEqual({ code: 'SYS-02', params: { field } });
    }
    expect(await commitCount(t)).toBe(1);
  });

  it('giá trị sai ràng buộc: SYS-02 kèm trường', async () => {
    const { opened, actor } = await setupProject();
    const r = await updateProject(env.ctx, opened, actor, { currentPhase: 9 });
    expect(!r.ok && r.error).toEqual({ code: 'SYS-02', params: { field: '/currentPhase' } });
  });

  it('người chỉ xem sửa cấu hình: ERR-PRJ-05, dòng denied ghi cùng commit kế tiếp', async () => {
    const { t, opened, actor } = await setupProject();
    const viewer: Actor = { ...actor, userId: 'lan', roles: ['viewer'] };
    const denied = await updateProject(env.ctx, opened, viewer, { name: 'X' });
    expect(!denied.ok && denied.error.code).toBe('ERR-PRJ-05');
    expect(env.buffer.pendingCount(t.repo)).toBe(1);
    await updateProject(env.ctx, opened, actor, { riskLevel: 'high' });
    const records = await listAudit(t.repo);
    expect(records.ok && records.value.map((r) => [r.userId, r.result])).toEqual([
      ['lan', 'denied'],
      ['huy', 'ok'],
    ]);
  });
});

describe('saveGateConfig (FR-PRJ-09, FR-PRJ-10)', () => {
  it('sửa vai trò ký của cổng tạo 1 commit và 1 dòng lưu vết', async () => {
    const { t, opened, actor } = await setupProject();
    const gates = defaultGates().map((g) =>
      g.gate === 1 ? { ...g, signRoles: ['Chủ sản phẩm', 'Kiến trúc sư trưởng'] } : g,
    );
    const r = await saveGateConfig(env.ctx, opened, actor, gates);
    expect(r.ok && r.value.gates[0]?.signRoles).toEqual(['Chủ sản phẩm', 'Kiến trúc sư trưởng']);
    expect(await commitCount(t)).toBe(2);
    const records = await listAudit(t.repo);
    expect(records.ok && records.value[0]?.target).toBe('gates');
  });

  it('thiếu cổng, vai trò ký rỗng: SYS-02', async () => {
    const { opened, actor } = await setupProject();
    const cases = [
      defaultGates().slice(1),
      defaultGates().map((g) => (g.gate === 2 ? { ...g, signRoles: [] } : g)),
    ];
    for (const gates of cases) {
      const r = await saveGateConfig(env.ctx, opened, actor, gates);
      expect(!r.ok && r.error.code).toBe('SYS-02');
    }
  });
});

describe('mức rủi ro quyết định cổng bắt buộc (TSK-158, FR-PRJ-10)', () => {
  it('tạo dự án theo mức; đổi mức áp cấu hình cổng của mức mới trong cùng một commit', async () => {
    const { t, opened, actor } = await setupProject();
    expect(opened.project.value.gates).toEqual(defaultGates('medium'));
    const r = await updateProject(env.ctx, opened, actor, { riskLevel: 'low' });
    expect(r.ok && r.value.gates.filter((g) => g.required).map((g) => g.gate)).toEqual([2, 5, 6]);
    expect(await commitCount(t)).toBe(2);
    const records = await listAudit(t.repo);
    expect(records.ok && records.value[0]?.target).toBe('riskLevel,gates');
  });

  it('cổng Đã ký giữ cấu hình khi đổi mức', () => {
    const current = defaultGates('high');
    const states = current.map((g) => ({
      gate: g.gate,
      status: g.gate === 7 ? ('signed' as const) : ('drafting' as const),
    }));
    const next = gatesForRiskChange(current, 'medium', states);
    expect(next.find((g) => g.gate === 7)?.signRoles).toEqual(['Vận hành', 'An toàn thông tin']);
    const low = gatesForRiskChange(current, 'low', states);
    expect(low.find((g) => g.gate === 7)?.required).toBe(true);
    expect(low.find((g) => g.gate === 8)?.required).toBe(false);
  });

  it('Quản trị dự án tắt cổng 4 (dự án không có giao diện) bằng saveGateConfig', async () => {
    const { opened, actor } = await setupProject();
    const gates = defaultGates('medium').map((g) => (g.gate === 4 ? { ...g, required: false } : g));
    const r = await saveGateConfig(env.ctx, opened, actor, gates);
    expect(r.ok && r.value.gates.find((g) => g.gate === 4)?.required).toBe(false);
  });
});
