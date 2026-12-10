import { afterEach, describe, expect, it } from 'vitest';

import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import {
  ENVIRONMENTS_FILE,
  findEnvironment,
  formatEnvironmentsFile,
  parseEnvironmentsFile,
  readEnvironments,
} from './environments.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const SIT = `environments:
  - name: SIT cục bộ
    kind: sit
    address: http://127.0.0.1:4318
    isProduction: false
    usesSampleData: true
    secretRef: sit-local
  - name: Production
    kind: production
    isProduction: true
    usesSampleData: false
`;

const reason = (text: string) => {
  const r = parseEnvironmentsFile(text);
  return r.ok ? undefined : { code: r.error.code, ...r.error.params };
};

describe('environments.yaml (TSK-133)', () => {
  it('đọc đúng lược đồ Environment; chưa có tệp là danh sách rỗng', () => {
    const r = parseEnvironmentsFile(SIT);
    expect(r.ok && r.value.environments.map((e) => e.name)).toEqual(['SIT cục bộ', 'Production']);
    const none = parseEnvironmentsFile(undefined);
    expect(none.ok && none.value.environments).toEqual([]);
  });

  it('tệp sai lược đồ báo ERR-TRC-01 kèm tên tệp và đường dẫn', () => {
    expect(reason('environments:\n  - name: A\n    kind: qa\n')).toMatchObject({
      code: 'ERR-TRC-01',
      file: ENVIRONMENTS_FILE,
    });
    expect(
      reason(
        'environments:\n  - {name: A, kind: sit, isProduction: false, usesSampleData: false, token: x}\n',
      ),
    ).toMatchObject({ code: 'ERR-TRC-01', file: ENVIRONMENTS_FILE });
  });

  it('ràng buộc ngoài lược đồ: tên trùng, production, địa chỉ', () => {
    const row = (extra: string) =>
      `  - {name: A, kind: sit, isProduction: false, usesSampleData: false${extra}}\n`;
    expect(reason(`environments:\n${row('')}${row('')}`)).toMatchObject({
      path: '/environments/1/name',
    });
    expect(
      reason(
        'environments:\n  - {name: A, kind: sit, isProduction: true, usesSampleData: false}\n',
      ),
    ).toMatchObject({ path: '/environments/0/isProduction' });
    const prod = (n: string) =>
      `  - {name: ${n}, kind: production, isProduction: true, usesSampleData: false}\n`;
    expect(reason(`environments:\n${prod('P1')}${prod('P2')}`)).toMatchObject({
      path: '/environments/1/kind',
    });
    expect(reason(`environments:\n${row(', address: "ftp://h"')}`)).toMatchObject({
      path: '/environments/0/address',
    });
    expect(reason(`environments:\n${row(', address: "http://u:p@h"')}`)).toMatchObject({
      path: '/environments/0/address',
    });
  });

  it('đọc từ repo tại commit; chọn môi trường không có địa chỉ là ERR-S6-01', async () => {
    const t = await createTempRepo();
    repos.push(t);
    const empty = await t.write({ 'README.md': '# r\n' });
    const none = await readEnvironments(t.repo, empty);
    expect(none.ok && none.value).toEqual([]);
    const head = await t.write({ [ENVIRONMENTS_FILE]: SIT });
    const envs = await readEnvironments(t.repo, head);
    expect(envs.ok).toBe(true);
    if (!envs.ok) return;
    expect(findEnvironment(envs.value, 'SIT cục bộ').ok).toBe(true);
    const prod = findEnvironment(envs.value, 'Production');
    expect(prod.ok ? '' : prod.error.code).toBe('ERR-S6-01');
    const missing = findEnvironment(envs.value, undefined);
    expect(missing.ok ? '' : missing.error.code).toBe('ERR-S6-01');
  });

  it('ghi lại tệp Pha 3 bằng formatEnvironmentsFile cho cùng danh sách (TSK-144)', () => {
    const r = parseEnvironmentsFile(SIT);
    if (!r.ok) throw new Error('đọc lỗi');
    const text = formatEnvironmentsFile(r.value.environments);
    const again = parseEnvironmentsFile(text);
    expect(again.ok && again.value).toEqual(r.value);
    expect(text.indexOf('name:')).toBeLessThan(text.indexOf('kind:'));
  });
});
