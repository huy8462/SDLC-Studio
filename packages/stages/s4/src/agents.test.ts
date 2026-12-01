import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { definitionFor, REVIEW_DEFINITION, runReview, startRun } from '@sdlc-studio/core/agent';
import { gatePaths, writeGateRecords } from '@sdlc-studio/core/gate';
import { gitText } from '@sdlc-studio/core/git';
import { ok } from '@sdlc-studio/core/kernel';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  agentFixture,
  author,
  code,
  ctxAtHead,
  RESULT,
  reason,
  say,
  writeIn,
  type AgentFixture,
} from './__fixtures__/agents.js';
import { fixtureFiles, TOKENS, TOKENS_JSON } from './__fixtures__/project.js';
import {
  checkComposeUnit,
  composeUnitScrProblem,
  composeWritable,
  prepareTokensUnit,
  REVISE_DEFINITION,
  S4_AGENTS,
  S4_COMPOSE_DEFINITION,
  s4Agents,
  S4_REVIEW_DEFINITION,
  TOKENS_CSS_PATH,
  TOKENS_DEFINITION,
  unitScr,
} from './agents.js';
import { generateTokensCss } from './css.js';
import { S4_FILES, tokensHash } from './store.js';

const fixtures: { dispose(): void }[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) f.dispose();
});

async function repo(files: Readonly<Record<string, string>>): Promise<TempRepo> {
  const t = await createTempRepo();
  fixtures.push(t);
  await t.write(files);
  return t;
}

async function fixture(files: Readonly<Record<string, string>>): Promise<AgentFixture> {
  const f = await agentFixture(files);
  fixtures.push(f);
  return f;
}

const read = (t: TempRepo, path: string) => readFileSync(join(t.repo.root, path), 'utf8');
const reset = (t: TempRepo) => {
  execFileSync('git', ['-c', 'core.autocrlf=false', 'checkout', '--', '.'], { cwd: t.repo.root });
  execFileSync('git', ['clean', '-fdq'], { cwd: t.repo.root });
};

/** Tệp mẫu không có bản ghi duyệt bộ quy chuẩn. */
const unapproved = () =>
  Object.fromEntries(Object.entries(fixtureFiles()).filter(([p]) => p !== S4_FILES.approval));

const SCR01 = 'docs/UIUX/prototype/SCR-01/default.html';
const SCR02 = 'docs/UIUX/prototype/SCR-02/default.html';

// ---------------------------------------------------------------- định nghĩa

describe('tác tử giai đoạn 4 (TSK-101)', () => {
  it('sổ tác tử: 4 định nghĩa, phạm vi ghi theo mục 2.3 của DDD-04; review cổng 4 thay định nghĩa dùng chung', () => {
    expect(S4_AGENTS.map((d) => d.agentType)).toEqual(['tokens', 'compose', 'revise', 'review']);
    expect(TOKENS_DEFINITION.writeDirs).toEqual([]);
    expect(TOKENS_DEFINITION.writeFiles).toEqual([
      'docs/UIUX/tokens.json',
      'docs/UIUX/prototype/assets/tokens.css',
    ]);
    expect(S4_COMPOSE_DEFINITION.writeDirs).toEqual(['docs/UIUX']);
    expect(REVISE_DEFINITION.writeDirs).toEqual(['docs/UIUX/prototype']);
    expect(REVISE_DEFINITION.writeFiles).toEqual(['docs/UIUX/screens.yaml']);
    expect(S4_REVIEW_DEFINITION.writeFiles).toEqual(['review.json']);
    expect(S4_AGENTS.every((d) => d.stages !== 'any' && d.stages.includes(4))).toBe(true);
    expect(S4_AGENTS.filter((d) => d.compose).map((d) => d.agentType)).toEqual([
      'tokens',
      'compose',
      'revise',
    ]);
    expect(S4_AGENTS.some((d) => d.allowedTools.some((x) => x.startsWith('Web')))).toBe(false);
    const registry = [...S4_AGENTS, REVIEW_DEFINITION];
    expect(definitionFor(registry, 4, 'review')?.skill).toContain('CHK-S4-09');
    expect(definitionFor(registry, 4, 'review')?.skill).toContain('review.json');
    expect(definitionFor(registry, 3, 'review')).toBe(REVIEW_DEFINITION);
    expect(definitionFor(registry, 4, 'compose')).toBe(S4_COMPOSE_DEFINITION);
    expect(definitionFor(registry, 2, 'compose')).toBeUndefined();
    for (const d of S4_AGENTS) expect(d.skill).not.toMatch(/claude|anthropic|opus|sonnet|haiku/i);
  });

  it('điều kiện trước: compose, revise cần bộ quy chuẩn Đã duyệt (ERR-S4-01); sửa tokens.json sau khi duyệt mất hiệu lực', async () => {
    const t = await repo(unapproved());
    const target = { target: 'SCR-01', instruction: 'Đổi nhãn nút lưu' };
    expect(code(await S4_COMPOSE_DEFINITION.precondition?.(await ctxAtHead(t)))).toBe('ERR-S4-01');
    expect(code(await REVISE_DEFINITION.precondition?.(await ctxAtHead(t, target)))).toBe(
      'ERR-S4-01',
    );
    // tokens không có điều kiện riêng: "Cổng 2 Đã ký" là điều kiện mở giai đoạn 4.
    expect(TOKENS_DEFINITION.precondition).toBeUndefined();
    await t.write({
      [S4_FILES.approval]: `approvedBy: u\napprovedAt: "2026-11-30T08:00:00Z"\ntokensHash: ${tokensHash(TOKENS_JSON)}\n`,
    });
    expect(code(await S4_COMPOSE_DEFINITION.precondition?.(await ctxAtHead(t)))).toBe('ok');
    expect(code(await REVISE_DEFINITION.precondition?.(await ctxAtHead(t, target)))).toBe('ok');
    await t.write({ [S4_FILES.tokens]: TOKENS_JSON.replace('#13699b', '#13699c') });
    expect(code(await S4_COMPOSE_DEFINITION.precondition?.(await ctxAtHead(t)))).toBe('ERR-S4-01');
  });

  it('điều kiện trước của revise: SCR hợp lệ và đã có thiết kế, chỉ dẫn 5 đến 2.000 ký tự', async () => {
    const t = await repo(fixtureFiles());
    const pre = async (target: string, instruction = 'Đổi nhãn nút lưu') =>
      code(await REVISE_DEFINITION.precondition?.(await ctxAtHead(t, { target, instruction })));
    expect(await pre('SCR-02')).toBe('ok');
    expect(await pre('scr-02')).toBe('SYS-02');
    expect(await pre('SCR-09')).toBe('SYS-03');
    expect(await pre('SCR-01', 'sửa')).toBe('SYS-02');
    expect(await pre('SCR-01', 'x'.repeat(2001))).toBe('SYS-02');
  });

  it('hàm thuần: tệp compose được ghi, SCR của đơn vị', () => {
    expect(composeWritable('docs/UIUX/flows.yaml')).toBe(true);
    expect(composeWritable('docs/UIUX/screens.yaml')).toBe(true);
    expect(composeWritable('docs/UIUX/uiux.vi.md')).toBe(true);
    expect(composeWritable('docs/UIUX/uiux.en.md')).toBe(true);
    expect(composeWritable(SCR01)).toBe(true);
    expect(composeWritable('docs/UIUX/prototype/assets/proto.css')).toBe(true);
    expect(composeWritable(TOKENS_CSS_PATH)).toBe(false);
    expect(composeWritable('docs/UIUX/tokens.json')).toBe(false);
    expect(composeWritable('docs/UIUX/strings.json')).toBe(false);
    expect(unitScr('SCR-05. Danh sách')).toBe('SCR-05');
    expect(unitScr('flows')).toBeUndefined();
    expect(composeUnitScrProblem('SCR-01', ['SCR-01', 'SCR-01'])).toBeUndefined();
    expect(composeUnitScrProblem('flows', [])).toBeUndefined();
    expect(composeUnitScrProblem('SCR-01', ['SCR-02', 'SCR-01'])).toBe(
      'một đơn vị chỉ thiết kế một SCR, đơn vị này ghi SCR-01, SCR-02',
    );
    expect(composeUnitScrProblem('SCR-01', ['SCR-02'])).toBe(
      'đơn vị SCR-01 ghi tệp màn hình của SCR-02',
    );
  });

  it('review cổng 4: đầu vào gồm docs/UIUX, SRS và ảnh chụp trong repo; extraShots thêm ảnh của thư mục đệm', async () => {
    const t = await repo({
      ...fixtureFiles(),
      '.sdlc/stages/S4/screenshots/index.yaml': 'screenshots: []\n',
      '.sdlc/stages/S4/screenshots/SCR-01/default@may-tinh.png': 'PNG',
    });
    const inputs = await S4_REVIEW_DEFINITION.inputs(await ctxAtHead(t, { target: 'G4#1' }));
    const files = inputs.ok ? inputs.value : [];
    expect(files).toContain('docs/UIUX/screens.yaml');
    expect(files).toContain(SCR01);
    expect(files).toContain('docs/SRS/srs-mau.vi.md');
    expect(files).toContain('.sdlc/stages/S4/screenshots/SCR-01/default@may-tinh.png');
    expect(files).not.toContain(S4_FILES.comments);
    expect(code(await S4_REVIEW_DEFINITION.inputs(await ctxAtHead(t)))).toBe('SYS-02');
  });
});

describe('review cổng 4 trong bản cài đặt (CHK-S4-09)', () => {
  it('trước khi chạy, chụp lại ảnh các trạng thái khác vào thư mục đệm tại commit lần nộp; tác tử nhận đường dẫn ảnh', async () => {
    const f = await fixture(fixtureFiles());
    const head = await gitText(f.t.repo.root, ['rev-parse', 'HEAD']);
    if (!head.ok) throw new Error(head.error.code);
    const w = await writeGateRecords(f.t.repo, {
      records: [
        {
          path: gatePaths.submission(4, 1),
          value: {
            gate: 4,
            seq: 1,
            commit: head.value,
            submittedBy: 'huy',
            submittedAt: '2026-12-01T07:00:00Z',
            documents: [{ docId: 'UIUX-01', version: '0.1' }],
            result: 'pass',
            checks: [],
          },
        },
      ],
      message: 'Nộp',
      action: 'gate.submit',
      author: { name: 'Huy', email: 'huy@example.invalid' },
    });
    if (!w.ok) throw new Error(w.error.code);
    // Dạng dài: bộ nối đổi `--add-dir` sang dạng dài (`%TEMP%` 8.3 trên Windows).
    const dataDir = realpathSync.native(mkdtempSync(join(tmpdir(), 'sdlc đệm review ')));
    fixtures.push({ dispose: () => rmSync(dataDir, { recursive: true, force: true }) });
    const jobs: string[] = [];
    const registry = [
      ...s4Agents({
        dataDir,
        // Trình duyệt giả: mỗi trang một ảnh PNG giả.
        runBrowser: async (job) => {
          jobs.push(`${job.job} ${job.url.replace(/^.*\/prototype\/[^/]+\//, '')}`);
          return ok({
            images: [{ path: 'a.png', hash: 'h', data: new Uint8Array([137, 80, 78, 71]) }],
            a11yViolations: [],
            steps: [],
            blocked: [],
          });
        },
      }),
      REVIEW_DEFINITION,
    ];
    let prompt = '';
    let args: readonly string[] = [];
    const deps = {
      ...f.deps((cwd, command) => {
        prompt = command.input;
        args = command.args;
        writeIn(cwd, { 'review.json': '[]' });
        return { lines: [RESULT] };
      }),
      registry,
    };
    const started = await runReview(deps, f.project, author, {
      gate: 4,
      seq: 1,
      flagChecks: [],
    });
    if (!started.ok) throw new Error(JSON.stringify(started.error));
    expect((await started.value.done).outcome).toBe('completed');
    // SCR-01 có 5 trạng thái khác, SCR-02 có 4; mỗi trạng thái 2 kích thước; không chụp `default`.
    expect(jobs).toHaveLength(18);
    expect(jobs.every((j) => j.startsWith('screenshot ') && !j.includes('default'))).toBe(true);
    const shot = join(
      dataDir,
      'cache',
      'S4-THU',
      's4',
      'screenshots',
      head.value,
      'SCR-01',
      'error@may-tinh.png',
    );
    expect(existsSync(shot)).toBe(true);
    expect(prompt).toContain(shot);
    expect(args).toContain('--add-dir');
    expect(args).toContain(
      join(dataDir, 'cache', 'S4-THU', 's4', 'screenshots', head.value, 'SCR-01'),
    );
  });
});

// ---------------------------------------------------------------- kiểm đơn vị trên repo tạm

describe('kiểm đơn vị của tokens và compose', () => {
  it('tokens: sinh tokens.css từ tokens.json vào cùng đơn vị; tokens.json sai thì ERR-TRC-01', async () => {
    const t = await repo({ 'docs/SRS/srs.vi.md': '# SRS\n' });
    writeIn(t.repo.root, { [S4_FILES.tokens]: TOKENS_JSON });
    expect(reason(await prepareTokensUnit(t.repo.root))).toBe('ok');
    expect(read(t, TOKENS_CSS_PATH)).toBe(generateTokensCss(TOKENS));
    reset(t);
    writeIn(t.repo.root, { [S4_FILES.tokens]: '{"color": ' });
    expect(code(await prepareTokensUnit(t.repo.root))).toBe('ERR-TRC-01');
    reset(t);
    writeIn(t.repo.root, { [S4_FILES.tokens]: JSON.stringify({ color: {} }) });
    expect(code(await prepareTokensUnit(t.repo.root))).toBe('ERR-TRC-01');
    reset(t);
    writeIn(t.repo.root, { [TOKENS_CSS_PATH]: ':root {}\n' });
    expect(reason(await prepareTokensUnit(t.repo.root))).toBe('SYS-02: chưa có tokens.json');
  });

  it('compose: phạm vi ghi, lược đồ, một SCR mỗi đơn vị, quy ước tệp màn hình và giá trị trong bộ quy chuẩn', async () => {
    const t = await repo(fixtureFiles());
    const html = read(t, SCR01);
    const edit = (files: Readonly<Record<string, string>>) => writeIn(t.repo.root, files);
    const check = async (unit: string) => reason(await checkComposeUnit(t.repo.root, unit));

    edit({ [SCR01]: html.replace('Họ tên</p>', 'Họ và tên</p>') });
    expect(await check('SCR-01')).toBe('ok');
    reset(t);
    edit({ [S4_FILES.tokens]: TOKENS_JSON.replace('#13699b', '#000000') });
    expect(await check('SCR-01')).toBe(`ERR-PRJ-05: ${S4_FILES.tokens}`);
    reset(t);
    edit({ [TOKENS_CSS_PATH]: ':root {}\n', 'docs/UIUX/strings.json': '{}\n' });
    expect(await check('flows')).toBe(`ERR-PRJ-05: ${TOKENS_CSS_PATH}, docs/UIUX/strings.json`);
    reset(t);
    edit({ [S4_FILES.screens]: 'screens: [{scr: SCR-01}]\n' });
    expect(await check('SCR-01')).toMatch(/^ERR-TRC-01/);
    reset(t);
    edit({
      [SCR01]: html.replace('</p>', '!</p>'),
      [SCR02]: read(t, SCR02).replace('</p>', '!</p>'),
    });
    expect(await check('SCR-01')).toBe(
      'SYS-02: một đơn vị chỉ thiết kế một SCR, đơn vị này ghi SCR-01, SCR-02',
    );
    reset(t);
    edit({ [SCR02]: read(t, SCR02).replace('</p>', '!</p>') });
    expect(await check('SCR-01')).toBe('SYS-02: đơn vị SCR-01 ghi tệp màn hình của SCR-02');
    reset(t);
    edit({
      [SCR01]: html
        .replace('</head>', '<script src="https://cdn.example.com/x.js"></script>\n</head>')
        .replace('color:var(--color-primary)', 'color:#123456'),
    });
    const bad = await check('SCR-01');
    expect(bad).toMatch(/^SYS-02: prototype\/SCR-01\/default\.html:\d+: nạp tài nguyên từ mạng/);
    expect(bad).toContain('màu viết trực tiếp');
    reset(t);
    edit({ 'docs/UIUX/prototype/assets/proto.js': 'fetch("/api/v1/projects");\n' });
    expect(await check('flows')).toBe(
      'SYS-02: prototype/assets/proto.js:1: mã gọi mạng hoặc máy chủ (fetch, XHR, WebSocket)',
    );
    reset(t);
    edit({ 'docs/UIUX/prototype/assets/proto.css': 'main { padding: 12px; }\n' });
    expect(await check('flows')).toMatch(/^SYS-02: prototype\/assets\/proto\.css:1: padding: 12px/);
  });
});

// ---------------------------------------------------------------- chạy với bộ nối Claude giả

describe('chạy tác tử giai đoạn 4 với bộ nối Claude giả', () => {
  it('tokens: một đơn vị commit tokens.json và tokens.css sinh từ nó; sau đó bộ quy chuẩn về Chưa duyệt', async () => {
    const f = await fixture(fixtureFiles());
    const changed = TOKENS_JSON.replace('#13699b', '#0b5cad');
    const run = await f.run({ agentType: 'tokens' }, (cwd) => {
      writeIn(cwd, { [S4_FILES.tokens]: changed });
      return { lines: [say('<<unit-done: tokens>>'), RESULT] };
    });
    expect(run.outcome).toBe('completed');
    expect(run.units).toEqual([
      {
        name: 'tokens',
        status: 'committed',
        commit: expect.any(String) as unknown as string,
        files: [TOKENS_CSS_PATH, S4_FILES.tokens],
      },
    ]);
    expect(read(f.t, TOKENS_CSS_PATH)).toBe(
      generateTokensCss(JSON.parse(changed) as typeof TOKENS),
    );
    expect(read(f.t, TOKENS_CSS_PATH)).toContain('#0b5cad');
    expect(code(await S4_COMPOSE_DEFINITION.precondition?.(await ctxAtHead(f.t)))).toBe(
      'ERR-S4-01',
    );
    const prompt = f.commands[0]?.input ?? '';
    expect(prompt).toContain('Tác tử: tokens.');
    expect(prompt).toContain('- docs/SRS/srs-mau.vi.md');
    expect(prompt).not.toContain('SCR-01/default.html');
  });

  it('tokens: ghi tệp khác (prototype) thì đơn vị bị loại (ERR-PRJ-05)', async () => {
    const f = await fixture(fixtureFiles());
    const run = await f.run({ agentType: 'tokens' }, (cwd) => {
      writeIn(cwd, { [S4_FILES.tokens]: TOKENS_JSON, [SCR01]: '<p>x</p>\n' });
      return { lines: [say('<<unit-done: tokens>>'), RESULT] };
    });
    expect(run.units).toMatchObject([{ status: 'rejected', rejectReason: 'ERR-PRJ-05' }]);
    expect(read(f.t, SCR01)).toContain('data-scr="SCR-01"');
  });

  it('compose khi bộ quy chuẩn chưa duyệt: không chạy (ERR-S4-01), không gọi phiên', async () => {
    const f = await fixture(unapproved());
    const started = await startRun(
      f.deps(() => ({ lines: [RESULT] })),
      f.project,
      author,
      {
        stage: 4,
        agentType: 'compose',
      },
    );
    expect(code(started)).toBe('ERR-S4-01');
    expect(f.commands).toEqual([]);
  });

  it('compose: mỗi SCR một commit; đơn vị sửa bộ quy chuẩn hoặc sai quy ước bị loại', async () => {
    const f = await fixture(fixtureFiles());
    const html = read(f.t, SCR01);
    const run = await f.run({ agentType: 'compose' }, (cwd) => {
      writeIn(cwd, { [SCR01]: html.replace('<h1>', '<h1 class="t">') });
      return { lines: [say('<<unit-done: SCR-01>>'), RESULT] };
    });
    expect(run.units).toMatchObject([{ name: 'SCR-01', status: 'committed', files: [SCR01] }]);
    expect(read(f.t, SCR01)).toContain('<h1 class="t">');

    const bad = await f.run({ agentType: 'compose' }, (cwd) => {
      writeIn(cwd, {
        [SCR02]: read(f.t, SCR02).replace('</main>', '<script>fetch("/x")</script>\n</main>'),
        [S4_FILES.tokens]: TOKENS_JSON.replace('#13699b', '#000000'),
      });
      return { lines: [say('<<unit-done: SCR-02>>'), RESULT] };
    });
    expect(bad.units).toMatchObject([
      { name: 'SCR-02', status: 'rejected', rejectReason: 'ERR-PRJ-05' },
    ]);
    const conv = await f.run({ agentType: 'compose' }, (cwd) => {
      writeIn(cwd, {
        [SCR02]: read(f.t, SCR02).replace('</main>', '<script>fetch("/x")</script>\n</main>'),
      });
      return { lines: [say('<<unit-done: SCR-02>>'), RESULT] };
    });
    expect(conv.units).toMatchObject([
      { name: 'SCR-02', status: 'rejected', rejectReason: 'SYS-02' },
    ]);
    expect(read(f.t, SCR02)).not.toContain('fetch');
    expect(read(f.t, S4_FILES.tokens)).toBe(TOKENS_JSON);
    expect(existsSync(join(f.t.repo.root, 'docs/UIUX/uiux.vi.md'))).toBe(false);
  });
});
