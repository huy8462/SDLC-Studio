/** `checkInfra` (TSK-160; mục 5.1 của DDD-07): quét bí mật và đối chiếu mô tả hạ tầng với TSD. */
import { TOOLS_FILE, type runTool } from '@sdlc-studio/core/tools';
import { type Actor, type OpenedProject } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  checkInfra,
  codeMentions,
  compareInfra,
  gitleaksDirConfig,
  majorOf,
  sameTech,
  scanSecrets,
  tsdTechs,
} from './infra.js';
import { INFRA, TSD } from './__fixtures__/infra.js';

const repos: TempRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.dispose();
});

const viewer: Actor = {
  userId: 'lan',
  displayName: 'Lan',
  email: 'lan@example.invalid',
  roles: ['viewer'],
  signRoles: [],
};

const INFRA_PATH = 'docs/RELEASE/ha-tang.vi.md';
const infra = (text = INFRA) => ({ path: INFRA_PATH, text });

describe('quét bí mật (bước 1)', () => {
  it('`password: abc123` là phát hiện kèm tệp, dòng, không kèm giá trị; tham chiếu thì không', () => {
    const hits = scanSecrets([
      {
        path: 'docs/RELEASE/infra/local/compose.yaml',
        text: [
          'services:',
          '  db:',
          '    password: abc123',
          '    token: ${DB_TOKEN}',
          '    apiKey: ${{ secrets.API_KEY }}',
          '    secretRef: sdlc-studio/sut/admin',
          '    url: postgres://quan:matkhau9@db:5432/app',
        ].join('\n'),
      },
    ]);
    expect(hits).toEqual([
      { file: 'docs/RELEASE/infra/local/compose.yaml', line: 3, rule: 'password-value' },
      { file: 'docs/RELEASE/infra/local/compose.yaml', line: 7, rule: 'url-credentials' },
    ]);
    expect(JSON.stringify(hits)).not.toContain('abc123');
    expect(
      scanSecrets([
        { path: 'a.md', text: '-----BEGIN RSA PRIVATE KEY-----\nghp_' + 'A'.repeat(36) },
      ]),
    ).toEqual([
      { file: 'a.md', line: 1, rule: 'private-key' },
      { file: 'a.md', line: 2, rule: 'github-token' },
    ]);
  });

  it('lệnh Gitleaks quét thư mục không qua lịch sử git, xuất SARIF', () => {
    const c = gitleaksDirConfig(
      {
        checkType: 'secrets',
        command: ['gitleaks', 'detect'],
        cwd: '.',
        timeoutSeconds: 60,
        resultMode: 'exit_code',
      },
      'docs/RELEASE',
    );
    expect(c.command).toEqual([
      'gitleaks',
      'detect',
      '--no-git',
      '--no-banner',
      '--source',
      'docs/RELEASE',
      '--report-format',
      'sarif',
      '--report-path',
      '{report}',
    ]);
    expect(c.resultMode).toBe('sarif');
  });
});

describe('đối chiếu với TSD (bước 2, CHK-S7-09)', () => {
  it('mô tả đủ CMP và công nghệ lúc chạy: không khác biệt; công cụ phát triển không bắt buộc', () => {
    expect(compareInfra([TSD], infra())).toEqual([]);
    const techs = tsdTechs(TSD);
    expect(techs.map((t) => [t.name, t.major, t.runtime])).toEqual([
      ['Node.js', 24, true],
      ['Fastify', 5, true],
      ['i18next', 25, true],
      ['react-i18next', 15, true],
      ['Vitest', 3, false],
    ]);
  });

  it('thiếu một CMP: đúng một khác biệt, loại Gắn cờ CHK-S7-09', () => {
    const v = compareInfra([TSD], infra(INFRA.replace(/^\| CMP-02 .*\n/m, '')));
    expect(v).toEqual([
      {
        kind: 'rule',
        check: 'CHK-S7-09',
        docId: 'REL-HT',
        code: 'CMP-02',
        message: 'CMP-02 (Máy chủ) chưa có dòng "Triển khai tại" trong mô tả hạ tầng',
      },
    ]);
  });

  it('ô "Triển khai tại" trống, CMP lạ, phiên bản chính khác, công nghệ ngoài TSD, công nghệ thiếu', () => {
    const text = INFRA.replace('| CMP-03 | Web | Máy cài đặt |', '| CMP-03 | Web | - |')
      .replace('| CMP-03 |', '| CMP-09 | Lạ | Máy cài đặt | x |\n| CMP-03 |')
      .replace('| Fastify | 5 |', '| Fastify | 4 |')
      .replace('| react-i18next | 15 | Chuỗi giao diện | Mọi môi trường |\n', '')
      .concat('| Redis | 7 | Bộ đệm | Mọi môi trường |\n');
    const messages = compareInfra([TSD], infra(text)).map((x) => x.message);
    expect(messages).toEqual([
      'CMP-03 (Web) chưa có dòng "Triển khai tại" trong mô tả hạ tầng',
      'CMP-09 có trong mô tả hạ tầng nhưng không có trong TSD',
      'Fastify: phiên bản chính 4 trong docs/RELEASE/ha-tang.vi.md khác TSD (5)',
      'Công nghệ react-i18next của TSD chưa có trong mô tả hạ tầng',
      'Công nghệ Redis không có trong bảng công nghệ của TSD',
    ]);
  });

  it('công nghệ có trong tệp mô tả dạng mã (package.json, Compose) cũng được tính', () => {
    const noTable = INFRA.replace(/## 3\.[\s\S]*$/, '');
    const pkg = {
      path: 'docs/RELEASE/infra/local/package.json',
      text: JSON.stringify({
        engines: { node: '>=24' },
        dependencies: { fastify: '^5.2.0', i18next: '^25.0.0', 'react-i18next': '^15.1.0' },
      }),
    };
    expect(compareInfra([TSD], infra(noTable), [pkg])).toEqual([]);
    expect(
      codeMentions(
        'docs/RELEASE/infra/local/compose.yaml',
        'services:\n  app:\n    image: node:22-alpine\n',
      ),
    ).toEqual([
      {
        name: 'node',
        major: 22,
        file: 'docs/RELEASE/infra/local/compose.yaml',
        line: 3,
        fromTable: false,
      },
    ]);
    expect(sameTech('node', 'Node.js')).toBe(true);
    expect(sameTech('@mantine/core', 'Mantine')).toBe(true);
    expect(sameTech('React', 'React Router')).toBe(false);
    expect(majorOf('2.40 trở lên')).toBe(2);
    expect(majorOf('Dịch vụ')).toBeUndefined();
  });

  it('chưa có tệp mô tả hạ tầng: một khác biệt', () => {
    expect(compareInfra([TSD], undefined)).toHaveLength(1);
  });
});

describe('checkInfra (điểm cuối)', () => {
  async function fixture(files: Record<string, string>) {
    const t = await createTempRepo();
    repos.push(t);
    await t.write({ 'docs/TSD/tsd.vi.md': TSD, ...files });
    const opened = {
      ref: { code: 'DEMO' },
      repo: t.repo,
      project: { value: { sourceLanguage: 'vi' }, blobHash: '' },
    } as unknown as OpenedProject;
    return { t, opened };
  }

  it('có bí mật: ERR-S7-09 kèm tệp, dòng, không kèm giá trị; không có thì trả khác biệt', async () => {
    const leak = await fixture({
      [INFRA_PATH]: INFRA,
      'docs/RELEASE/infra/local/compose.yaml': 'services:\n  db:\n    password: abc123\n',
    });
    const r = await checkInfra(leak.opened, viewer);
    expect(!r.ok && r.error).toEqual({
      code: 'ERR-S7-09',
      params: {
        file: 'docs/RELEASE/infra/local/compose.yaml',
        line: 3,
        locations: 'docs/RELEASE/infra/local/compose.yaml:3 (password-value)',
      },
    });
    expect(JSON.stringify(r)).not.toContain('abc123');

    const clean = await fixture({ [INFRA_PATH]: INFRA.replace(/^\| CMP-01 .*\n/m, '') });
    const c = await checkInfra(clean.opened, viewer);
    expect(c.ok && c.value.violations.map((v) => v.code)).toEqual(['CMP-01']);
  });

  it('Gitleaks được cấu hình: phát hiện của nó cũng là ERR-S7-09', async () => {
    const { opened } = await fixture({
      [INFRA_PATH]: INFRA,
      [TOOLS_FILE]: `tools:
  - checkType: secrets
    command: [gitleaks, detect, --report-path, '{report}']
    cwd: .
    timeoutSeconds: 60
    resultMode: sarif
`,
    });
    const seen: string[][] = [];
    const fake = (async (c) => {
      seen.push([...c.command]);
      return {
        tool: 'gitleaks',
        outcome: 'fail',
        findings: [
          { level: 'error', location: 'ha-tang.vi.md:12', description: 'generic-api-key' },
        ],
        durationMs: 1,
        output: '',
      };
    }) as typeof runTool;
    const r = await checkInfra(opened, viewer, { runTool: fake });
    expect(seen[0]).toContain('--no-git');
    expect(!r.ok && r.error.params).toMatchObject({ file: INFRA_PATH, line: 12 });
  });
});
