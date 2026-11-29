import { afterEach, describe, expect, it } from 'vitest';

import { audit, AuditBuffer } from '../audit/index.js';
import { gitText } from '../git/index.js';
import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { FakeClock, stringifyYaml } from '../kernel/index.js';
import { PROJECT_FILE, USERS_FILE } from './model.js';
import { sampleProject, sampleUsers } from './__fixtures__/samples.js';
import { readProject, readUsers, saveProjectFiles } from './store.js';

const actor = { displayName: 'Huy', email: 'huy@localhost' };
const repos: TempRepo[] = [];
const newRepo = async (): Promise<TempRepo> => {
  const r = await createTempRepo();
  repos.push(r);
  return r;
};
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const commitCount = async (t: TempRepo): Promise<number> => {
  const out = await gitText(t.repo.root, ['rev-list', '--count', 'HEAD']);
  return out.ok ? Number(out.value) : 0;
};

describe('kho project.yaml, users.yaml', () => {
  it('ghi tạo đúng 1 commit; đọc lại đúng giá trị', async () => {
    const t = await newRepo();
    await t.write({ 'README.md': '# repo\n' });
    const done = await saveProjectFiles(t.repo, {
      project: { value: sampleProject(), baseBlobHash: '' },
      users: { value: sampleUsers, baseBlobHash: '' },
      actor,
      message: 'Ghi cấu hình dự án',
      action: 'project.update',
    });
    expect(done.ok && done.value.created).toBe(true);
    expect(await commitCount(t)).toBe(2);

    const project = await readProject(t.repo);
    const users = await readUsers(t.repo);
    expect(project.ok && project.value.value).toEqual(sampleProject());
    expect(users.ok && users.value.value).toEqual(sampleUsers);
  });

  it('dòng lưu vết và dòng chờ của thao tác bị từ chối đi cùng commit', async () => {
    const t = await newRepo();
    await t.write({ 'README.md': '# repo\n' });
    const clock = new FakeClock(new Date('2026-11-29T12:00:00Z'));
    const buffer = new AuditBuffer(clock);
    buffer.add(t.repo, audit({ userId: 'lan' }, 'roles', 'users', 'denied', { clock }));
    const done = await saveProjectFiles(t.repo, {
      project: { value: sampleProject(), baseBlobHash: '' },
      actor,
      message: 'Sửa tên dự án',
      action: 'project.update',
      audit: audit({ userId: 'huy' }, 'project_config', 'name', 'ok', { clock }),
      buffer,
    });
    expect(done.ok).toBe(true);
    expect(buffer.pendingCount(t.repo)).toBe(0);
    const files = await gitText(t.repo.root, ['show', '--name-only', '--format=', 'HEAD']);
    expect(files.ok && files.value.split('\n').sort()).toEqual([
      '.sdlc/audit/2026-11.jsonl',
      PROJECT_FILE,
    ]);
  });

  it('mã băm lúc đọc lệch đầu nhánh: ERR-DOC-02, không ghi', async () => {
    const t = await newRepo();
    await t.write({ [PROJECT_FILE]: stringifyYaml(sampleProject()) });
    const done = await saveProjectFiles(t.repo, {
      project: { value: sampleProject({ name: 'Tên mới' }), baseBlobHash: 'abc' },
      actor,
      message: 'Sửa tên',
      action: 'project.update',
    });
    expect(!done.ok && done.error.code).toBe('ERR-DOC-02');
  });

  it('schemaVersion 99 trả SYS-08 nên thao tác ghi bị từ chối', async () => {
    const t = await newRepo();
    await t.write({ [PROJECT_FILE]: stringifyYaml({ ...sampleProject(), schemaVersion: 99 }) });
    const read = await readProject(t.repo);
    expect(!read.ok && read.error.code).toBe('SYS-08');
    const done = await saveProjectFiles(t.repo, {
      project: { value: { ...sampleProject(), schemaVersion: 99 } },
      actor,
      message: 'Ghi',
      action: 'project.update',
    });
    expect(!done.ok && done.error.code).toBe('SYS-08');
  });

  it('tệp sai lược đồ trong repo bị từ chối kèm tên tệp và trường', async () => {
    const t = await newRepo();
    const broken: Record<string, unknown> = { ...sampleProject() };
    delete broken['code'];
    await t.write({ [PROJECT_FILE]: stringifyYaml(broken), [USERS_FILE]: 'users: 1\nroles: []\n' });
    const read = await readProject(t.repo);
    expect(!read.ok && read.error).toMatchObject({
      code: 'SYS-01',
      params: { file: PROJECT_FILE },
    });
    const users = await readUsers(t.repo);
    expect(!users.ok && users.error.params['path']).toBe('/users');
  });

  it('chưa có tệp: SYS-03', async () => {
    const t = await newRepo();
    await t.write({ 'README.md': '# repo\n' });
    const read = await readProject(t.repo);
    expect(!read.ok && read.error.code).toBe('SYS-03');
  });
});
