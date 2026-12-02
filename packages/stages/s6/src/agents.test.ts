import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';

import {
  definitionFor,
  REVIEW_DEFINITION,
  RunManager,
  startRun,
  type AgentDeps,
  type AgentRun,
  type DefinitionContext,
  type RunProject,
} from '@sdlc-studio/core/agent';
import { fakeSpawn, type ClaudeCommand, type FakeScript } from '@sdlc-studio/core/claude';
import { buildGateSnapshot } from '@sdlc-studio/core/gate';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore, updateInstallConfig } from '@sdlc-studio/core/install';
import { FakeClock, ok, parseYamlValue } from '@sdlc-studio/core/kernel';
import { actorOf, defaultGates, defaultParams, type Project } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  apiCaseText,
  checkDesignUnit,
  computedInputDir,
  DESIGN_INPUT_FILE,
  designInputsOf,
  duplicateTcCodes,
  formatDesignInputs,
  isDesignDoc,
  isTestDataFile,
  realDataFindings,
  removeComputedInput,
  REVIEW_INPUT_FILE,
  S6_AGENTS,
  S6_REVIEW_DEFINITION,
  sweepStaleComputedDirs,
  tcTableProblems,
  TEST_DESIGN_DEFINITION,
  TEST_SCRIPT_DEFINITION,
} from './agents.js';
import { scriptImports, scriptProblems } from './script-scan.js';
import { readTestCases } from './rules.js';
import { luhnValid, PUBLIC_TEST_CARD_NUMBERS } from './rules.js';
import { formatTcApproval } from './store.js';
import { formatBrThresholds, S6_FILES } from './store.js';

// ---------------------------------------------------------------- dữ liệu mẫu

const MODEL = 'mo-hinh-thu';

const head = (id: string, type: string, stage: number, title: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: ${stage}
title: ${title}
language: vi
version: "0.1"
---
# ${title}
`;

const SRS_PATH = 'docs/SRS/SRS-MAU.vi.md';
const SRS = `${head('SRS-MAU', 'SRS', 2, 'SRS mẫu')}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống gắn cờ điểm mở theo BR-AB-21 và tính phí theo BR-AB-23 | Bắt buộc | 1 |
| FR-AB-02 | Hệ thống xuất báo cáo theo BR-AB-22 | Nên có | 3 |

## 2. Quy tắc nghiệp vụ

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | Điều kiện, cách xử lý | Kết quả, ghi chú |
|---|---|---|---|
| BR-AB-21 | Gắn cờ điểm mở cũ | Phạm vi: mọi điểm mở. KHI tuổi của điểm mở lớn hơn 90 ngày THÌ điểm mở được gắn cờ | Ví dụ: 90 ngày không gắn cờ, 91 ngày gắn cờ |
| BR-AB-22 | Báo cáo | KHI người dùng bấm xuất THÌ tạo tệp | |
| BR-AB-23 | Phí | KHI tính phí THÌ phí = A × B. NGOẠI LỆ: khách nội bộ không tính phí | |

\`\`\`sdlc-example
br: BR-AB-23
expression: A × B
variables: {A: 2, B: 3}
rounding: none
decimals: 0
result: "6"
\`\`\`

## 3. API

<!-- sdlc:table declares=API -->
| Mã | Tên | FR |
|---|---|---|
| API-01 | Lưu điểm mở | FR-AB-01 |

### 3.1. API-01 Lưu điểm mở

| Mục | Nội dung |
|---|---|
| Đầu vào | Nội dung |
| Mã lỗi | ERR-AB-01 |

## 4. Mã lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Điều kiện phát sinh | Thông báo |
|---|---|---|
| ERR-AB-01 | Nội dung trống | Chưa nhập nội dung |
`;

const TEST_PATH = 'docs/TEST/test-case-ab.vi.md';
const HEADER =
  '| Mã | Yêu cầu nguồn | Điều kiện trước | Dữ liệu | Các bước | Kết quả mong đợi | Loại | Cách chạy | Ưu tiên |\n|---|---|---|---|---|---|---|---|---|';
const row = (code: string, src: string, data: string, expected: string, kind: string) =>
  `| ${code} | ${src} | Đã đăng nhập | ${data} | 1. Mở danh sách. 2. Xem cột cờ | ${expected} | ${kind} | Tự động | Bắt buộc |`;
const ROWS = [
  row('TC-AB-001', 'FR-AB-01, BR-AB-21', 'Tuổi = 30', 'Không gắn cờ', 'Thuận'),
  row('TC-AB-002', 'BR-AB-21', 'Tuổi = 90', 'Không gắn cờ', 'Biên'),
];
const testDoc = (rows: readonly string[] = ROWS) =>
  `${head('TEST-TC-AB', 'TEST', 6, 'Test case nhóm AB')}
## 1. Test case

<!-- sdlc:table declares=TC -->
${HEADER}
${rows.join('\n')}
`;

/** Số thẻ hợp lệ theo Luhn, không thuộc số thẻ thử công khai: coi như số thẻ thật. */
const REAL_CARD = '4539 1488 0343 6467';
const DATA_PATH = 'docs/TEST/_data/test-data/khach-hang.yaml';
const SAMPLE_DATA = `sample: true
users:
  - name: Người dùng mẫu A
    email: nguoi-dung-a@example.com
    card: 4111 1111 1111 1111
`;

// ---------------------------------------------------------------- bộ nối Claude giả

const say = (text: string) =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text }] },
  });
const RESULT = JSON.stringify({
  type: 'result',
  subtype: 'success',
  is_error: false,
  terminal_reason: 'completed',
  result: 'xong',
  usage: { input_tokens: 10, output_tokens: 5 },
});

function writeIn(cwd: string, files: Readonly<Record<string, string>>): void {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, p)), { recursive: true });
    writeFileSync(join(cwd, p), content);
  }
}

const actor = actorOf({ id: 'huy', displayName: 'Huy', uiLanguage: 'vi' }, [
  { userId: 'huy', permissions: ['admin', 'author', 'signer', 'viewer'] },
]);

const PROJECT: Project = {
  schemaVersion: 1,
  code: 'S6-THU',
  name: 'Dự án thử',
  riskLevel: 'medium',
  domainPack: 'default',
  domainPackVersion: '0.1',
  sourceLanguage: 'vi',
  mainBranch: 'main',
  currentPhase: 2,
  createdAt: '2026-12-01T00:00:00Z',
  // Cổng 1, 2 không bắt buộc: phần thiết kế test của giai đoạn 6 mở (BR-COR-25).
  gates: defaultGates().map((g) => (g.gate < 3 ? { ...g, required: false } : g)),
  agentModels: [],
  params: defaultParams(),
};

const fixtures: { t: TempRepo; root: string }[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) {
    f.t.dispose();
    rmSync(f.root, { recursive: true, force: true });
  }
});

async function repo(files: Readonly<Record<string, string>>): Promise<TempRepo> {
  const t = await createTempRepo();
  fixtures.push({ t, root: mkdtempSync(join(tmpdir(), 'sdlc s6 ')) });
  await t.write(files);
  return t;
}

/** Cổng 1 đến 5 không bắt buộc: phần thực hiện của giai đoạn 6 mở (`test-script`, BR-COR-25). */
const EXEC_PROJECT: Project = {
  ...PROJECT,
  gates: defaultGates().map((g) => (g.gate < 6 ? { ...g, required: false } : g)),
};

async function ctxOf(t: TempRepo, project: Project = PROJECT): Promise<DefinitionContext> {
  const commit = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
  if (!commit.ok) throw new Error(commit.error.code);
  return { repo: t.repo, project, stage: 6, commit: commit.value };
}

interface Fixture {
  readonly t: TempRepo;
  readonly commands: ClaudeCommand[];
  run(
    agentType: string,
    script: (cwd: string, command: ClaudeCommand) => FakeScript,
  ): Promise<AgentRun>;
}

/** Repo tạm có `files`, dự án đợt 2 với cổng 1, 2 không bắt buộc, kết nối giả. */
async function fixture(
  files: Readonly<Record<string, string>>,
  project: Project = PROJECT,
): Promise<Fixture> {
  const t = await createTempRepo();
  await t.write(files);
  const root = mkdtempSync(join(tmpdir(), 'sdlc tác tử s6 '));
  fixtures.push({ t, root });
  const paths = installPaths(root);
  await updateInstallConfig(paths, (c) =>
    ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
  );
  const clock = new FakeClock('2026-12-01T08:00:00Z');
  const manager = new RunManager({ clock });
  const commands: ClaudeCommand[] = [];
  let n = 0;
  const deps = (script: (cwd: string, command: ClaudeCommand) => FakeScript): AgentDeps => ({
    paths,
    clock,
    registry: [...S6_AGENTS, REVIEW_DEFINITION],
    manager,
    session: {
      secretStore: new MemorySecretStore(),
      modelCallLog: paths.modelCallLog,
      env: {},
      sleep: () => Promise.resolve(),
      spawn: fakeSpawn((command) => {
        commands.push(command);
        return script(command.cwd, command);
      }),
    },
    random: () => `t${String((n += 1)).padStart(3, '0')}`,
  });
  const p: RunProject = { code: project.code, repo: t.repo, project };
  return {
    t,
    commands,
    run: async (agentType, script) => {
      const started = await startRun(deps(script), p, actor, { stage: 6, agentType });
      if (!started.ok) throw new Error(started.error.code);
      return started.value.done;
    },
  };
}

const inRepo = (t: TempRepo, path: string) => join(t.repo.root, path);
const reason = (r: { ok: boolean; error?: { code: string; params: Record<string, unknown> } }) =>
  r.ok
    ? 'ok'
    : `${r.error?.code ?? ''}: ${String(r.error?.params['reason'] ?? r.error?.params['files'] ?? r.error?.params['codes'])}`;

/** Đường dẫn tuyệt đối của tệp tính sẵn trong chỉ dẫn của phiên. */
const computedPath = (command: ClaudeCommand | undefined, name: string) =>
  (command?.input ?? '')
    .split('\n')
    .map((l) => l.replace(/^- /, ''))
    .find((l) => isAbsolute(l) && l.endsWith(name));

// ---------------------------------------------------------------- định nghĩa

describe('tác tử giai đoạn 6 (TSK-107)', () => {
  it('sổ tác tử: test-design ghi docs/TEST; review cổng 6 thay định nghĩa dùng chung', () => {
    expect(S6_AGENTS.map((d) => d.agentType)).toEqual(['test-design', 'test-script', 'review']);
    expect(TEST_SCRIPT_DEFINITION.writeDirs).toEqual(['docs/TEST/scripts']);
    expect(TEST_DESIGN_DEFINITION.writeDirs).toEqual(['docs/TEST']);
    expect(TEST_DESIGN_DEFINITION.compose).toBe(true);
    expect(S6_REVIEW_DEFINITION.writeFiles).toEqual(['review.json']);
    expect(S6_REVIEW_DEFINITION.compose).toBe(false);
    expect(S6_AGENTS.every((d) => d.stages !== 'any' && d.stages.includes(6))).toBe(true);
    expect(S6_AGENTS.some((d) => d.allowedTools.some((x) => x.startsWith('Web')))).toBe(false);
    const registry = [...S6_AGENTS, REVIEW_DEFINITION];
    expect(definitionFor(registry, 6, 'review')?.skill).toContain('CHK-S6-10');
    expect(definitionFor(registry, 6, 'review')?.skill).toContain('review.json');
    expect(definitionFor(registry, 3, 'review')).toBe(REVIEW_DEFINITION);
    expect(definitionFor(registry, 5, 'test-design')).toBeUndefined();
    for (const d of S6_AGENTS) expect(d.skill).not.toMatch(/claude-|opus|sonnet|haiku/i);
  });

  it('điều kiện trước: phải có SRS', async () => {
    const t = await repo({ 'docs/BRD/brd.vi.md': '# BRD\n' });
    expect(reason((await TEST_DESIGN_DEFINITION.precondition?.(await ctxOf(t))) ?? ok(1))).toBe(
      'SYS-02: chưa có SRS để sinh test case',
    );
    await t.write({ [SRS_PATH]: SRS });
    expect(reason((await TEST_DESIGN_DEFINITION.precondition?.(await ctxOf(t))) ?? ok(1))).toBe(
      'ok',
    );
  });
});

// ---------------------------------------------------------------- bảng tính sẵn

describe('bảng tính sẵn G, N (BR-S6-21)', () => {
  it('BR của đợt với G, N, số TC tối thiểu, giá trị biên; ví dụ số; API', async () => {
    const t = await repo({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 6);
    if (!snap.ok) throw new Error(snap.error.code);
    const d = designInputsOf(snap.value, 2);
    if (!d.ok) throw new Error(d.error.code);
    expect(d.value.formula).toBe('1 + 2 × G + N');
    expect(d.value.phase).toBe(2);
    // BR-AB-22 nối với FR-AB-02 (pha 3): ngoài đợt 2.
    expect(d.value.brs.map((b) => [b.br, b.G, b.N, b.minimum])).toEqual([
      ['BR-AB-21', 1, 0, 3],
      ['BR-AB-23', 0, 1, 2],
    ]);
    const b21 = d.value.brs[0];
    expect(b21).toMatchObject({
      docId: 'SRS-MAU',
      name: 'Gắn cờ điểm mở cũ',
      phase: 1,
      auto: { G: 1, N: 0 },
      overridden: false,
      thresholds: [{ text: 'lớn hơn 90', op: '>', operand: '90', at: '90', beside: '91' }],
    });
    expect(b21?.tcs.map((x) => [x.code, x.kind, x.data])).toEqual([
      ['TC-AB-001', 'thuận', 'Tuổi = 30'],
      ['TC-AB-002', 'biên', 'Tuổi = 90'],
    ]);
    expect(d.value.examples).toEqual([
      {
        br: 'BR-AB-23',
        docId: 'SRS-MAU',
        line: expect.any(Number) as unknown as number,
        expression: 'A × B',
        data: 'A = 2, B = 3',
        expected: '6',
      },
    ]);
    expect(d.value.apis).toEqual([
      {
        api: 'API-01',
        frs: ['FR-AB-01'],
        requiredInputs: [],
        errors: ['ERR-AB-01'],
        cases: ['luồng đúng', 'mã lỗi ERR-AB-01'],
        missing: ['luồng đúng', 'mã lỗi ERR-AB-01'],
        tcs: [],
      },
    ]);
    expect(apiCaseText({ kind: 'missing_field', field: 'Số tiền' })).toBe(
      'thiếu trường bắt buộc "Số tiền"',
    );

    // Văn bản YAML đọc lại cho đúng dữ liệu.
    const text = formatDesignInputs(d.value);
    expect(text.startsWith('# Bảng tính sẵn cho tác tử test-design')).toBe(true);
    const back = parseYamlValue(text, DESIGN_INPUT_FILE);
    expect(back.ok && back.value).toEqual(JSON.parse(JSON.stringify(d.value)));
    expect(formatDesignInputs(d.value, 'review')).toMatch(/^# Đầu vào của CHK-S6-10/);
  });

  it('ví dụ của SRS-06: một ngưỡng 90, không ngoại lệ cho 3 TC; dòng sửa của người soạn được áp', async () => {
    const t = await repo({
      [SRS_PATH]: SRS,
      [S6_FILES.thresholds]: formatBrThresholds([
        { br: 'BR-AB-21', G: 2, N: 0, note: 'Có thêm ngưỡng 180 ngày ở bảng tham số' },
      ]),
    });
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 6);
    if (!snap.ok) throw new Error(snap.error.code);
    const d = designInputsOf(snap.value, 2);
    if (!d.ok) throw new Error(d.error.code);
    expect(d.value.brs[0]).toMatchObject({
      br: 'BR-AB-21',
      G: 2,
      N: 0,
      minimum: 5,
      auto: { G: 1, N: 0 },
      overridden: true,
      note: 'Có thêm ngưỡng 180 ngày ở bảng tham số',
    });
    // Ví dụ số chưa có TC: vắng `tc`.
    expect(d.value.examples[0]?.tc).toBeUndefined();
  });

  it('br-thresholds.yaml sai lược đồ: ERR-TRC-01, tác tử không chạy', async () => {
    const t = await repo({ [SRS_PATH]: SRS, [S6_FILES.thresholds]: 'items: [{br: BR-AB-21}]\n' });
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 6);
    if (!snap.ok) throw new Error(snap.error.code);
    expect(reason(designInputsOf(snap.value, 2)).split(':')[0]).toBe('ERR-TRC-01');
    const inputs = await TEST_DESIGN_DEFINITION.inputs(await ctxOf(t));
    expect(inputs.ok ? 'ok' : inputs.error.code).toBe('ERR-TRC-01');
  });

  it('inputs: SRS, docs/TEST và tệp tính sẵn (đường dẫn tuyệt đối, ngoài repo); finish dọn thư mục tạm', async () => {
    const t = await repo({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const ctx = await ctxOf(t);
    const inputs = await TEST_DESIGN_DEFINITION.inputs(ctx);
    if (!inputs.ok) throw new Error(inputs.error.code);
    const computed = inputs.value.find((p) => isAbsolute(p));
    expect(inputs.value.filter((p) => !isAbsolute(p))).toEqual([SRS_PATH, TEST_PATH]);
    expect(computed?.endsWith(DESIGN_INPUT_FILE)).toBe(true);
    expect(computed?.startsWith(t.repo.root)).toBe(false);
    expect(computedInputDir(ctx)).toBe(dirname(computed ?? ''));
    const parsed = parseYamlValue(readFileSync(computed ?? '', 'utf8'), DESIGN_INPUT_FILE);
    expect(parsed.ok && (parsed.value as { brs: { br: string }[] }).brs.map((b) => b.br)).toEqual([
      'BR-AB-21',
      'BR-AB-23',
    ]);
    const done = await TEST_DESIGN_DEFINITION.finish?.(t.repo.root, {} as AgentRun, ctx);
    expect(done?.ok).toBe(true);
    expect(existsSync(computed ?? '')).toBe(false);
    expect(computedInputDir(ctx)).toBeUndefined();
    removeComputedInput(ctx); // gọi lại không lỗi
  });

  it('thư mục tạm mang mã tiến trình; dọn thư mục của tiến trình đã chết, giữ của tiến trình còn sống', async () => {
    const t = await repo({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const ctx = await ctxOf(t);
    const inputs = await TEST_DESIGN_DEFINITION.inputs(ctx);
    if (!inputs.ok) throw new Error(inputs.error.code);
    expect(computedInputDir(ctx)).toContain(`sdlc-s6-${process.pid}-`);
    removeComputedInput(ctx);
    const root = mkdtempSync(join(tmpdir(), 'sweep-'));
    try {
      for (const name of ['sdlc-s6-111-a', 'sdlc-s6-222-b', `sdlc-s6-${process.pid}-c`, 'khac'])
        mkdirSync(join(root, name));
      expect(sweepStaleComputedDirs(root, (pid) => pid === 222)).toEqual(['sdlc-s6-111-a']);
      expect(existsSync(join(root, 'sdlc-s6-222-b'))).toBe(true);
      expect(existsSync(join(root, `sdlc-s6-${process.pid}-c`))).toBe(true);
      expect(existsSync(join(root, 'khac'))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------- kiểm đơn vị (hàm thuần)

describe('kiểm đơn vị của test-design: hàm thuần', () => {
  it('tệp được ghi: tài liệu ngay trong docs/TEST (trừ biên bản nghiệm thu) và test-data', () => {
    expect(isDesignDoc('docs/TEST/ke-hoach-kiem-thu.vi.md')).toBe(true);
    expect(isDesignDoc('docs/TEST/test-case-s1.vi.md')).toBe(true);
    expect(isDesignDoc('docs/TEST/bien-ban-nghiem-thu.vi.md')).toBe(false);
    expect(isDesignDoc('docs/TEST/scripts/ui/TC-S1-001.spec.ts')).toBe(false);
    expect(isDesignDoc('docs/TEST/con/a.md')).toBe(false);
    expect(isTestDataFile(DATA_PATH)).toBe(true);
    expect(isTestDataFile('docs/TEST/_data/test-data/a/b.yaml')).toBe(false);
    expect(isTestDataFile(S6_FILES.thresholds)).toBe(false);
  });

  it('dữ liệu thật: số thẻ hợp lệ theo Luhn bị phát hiện, số thẻ thử công khai và example.com thì không', () => {
    expect(luhnValid(REAL_CARD)).toBe(true);
    expect(PUBLIC_TEST_CARD_NUMBERS.has(REAL_CARD.replace(/ /g, ''))).toBe(false);
    expect(realDataFindings(DATA_PATH, SAMPLE_DATA)).toEqual([]);
    const real = realDataFindings(DATA_PATH, SAMPLE_DATA.replace('4111 1111 1111 1111', REAL_CARD));
    expect(real.map((f) => [f.kind, f.pattern, f.line])).toEqual([
      ['personal_data', 'card-number', 5],
    ]);
    // Giá trị trong thông báo đã bị che.
    expect(real[0]?.message).toContain('6467');
    expect(real[0]?.message).not.toContain('4539');
    expect(realDataFindings(DATA_PATH, 'users: []\n').map((f) => f.kind)).toEqual(['not_sample']);
    // Tài liệu `.md`: chỉ quét dữ liệu cá nhân, bí mật (không đòi `sample: true`).
    expect(realDataFindings(TEST_PATH, testDoc())).toEqual([]);
    expect(
      realDataFindings(
        TEST_PATH,
        testDoc([row('TC-AB-001', 'BR-AB-21', 'Email = an@gmail.com', 'Gửi được', 'Thuận')]),
      ).map((f) => f.pattern),
    ).toEqual(['email']);
  });

  it('cấu trúc bảng TC: thiếu cột, ô trống, loại lạ; mã TC trùng', () => {
    expect(tcTableProblems(TEST_PATH, testDoc())).toEqual([]);
    const bad = testDoc([row('TC-AB-001', 'BR-AB-21', '-', 'Không gắn cờ', 'Khác')]);
    expect(tcTableProblems(TEST_PATH, bad)).toEqual([
      `${TEST_PATH}, TC-AB-001: cột Dữ liệu trống`,
      `${TEST_PATH}, TC-AB-001: loại "Khác" không thuộc: thuận, biên, ngoại lệ, ví dụ số, API, giao diện`,
    ]);
    const noSource = testDoc().replace('| Yêu cầu nguồn ', '| Nguồn gốc ');
    expect(tcTableProblems(TEST_PATH, noSource)[0]).toMatch(/thiếu cột sources/);
    expect(
      duplicateTcCodes(
        new Map([
          ['a.md', testDoc()],
          ['b.md', testDoc([ROWS[1] ?? ''])],
        ]),
      ),
    ).toEqual(['TC-AB-002']);
  });
});

// ---------------------------------------------------------------- kiểm đơn vị trên repo tạm

describe('kiểm đơn vị của test-design trên cây làm việc', () => {
  const edit = (t: TempRepo, files: Readonly<Record<string, string>>) =>
    writeIn(t.repo.root, files);
  const reset = (t: TempRepo) => {
    execFileSync('git', ['checkout', '--', '.'], { cwd: t.repo.root });
    execFileSync('git', ['clean', '-fdq'], { cwd: t.repo.root });
  };

  it('phạm vi trong docs/TEST, dữ liệu giả, không mất mã TC, cấu trúc TC', async () => {
    const t = await repo({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const more = [...ROWS, row('TC-AB-003', 'BR-AB-21', 'Tuổi = 91', 'Gắn cờ', 'Biên')];
    edit(t, { [TEST_PATH]: testDoc(more), [DATA_PATH]: SAMPLE_DATA });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe('ok');
    reset(t);

    edit(t, { [S6_FILES.thresholds]: formatBrThresholds([{ br: 'BR-AB-21', G: 2, N: 0 }]) });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe(
      `ERR-PRJ-05: ${S6_FILES.thresholds} (bảng ngưỡng do người soạn sửa)`,
    );
    reset(t);

    edit(t, {
      'docs/TEST/scripts/ui/TC-AB-001.spec.ts': 'export {};\n',
      'docs/TEST/bien-ban-nghiem-thu.vi.md': '# Biên bản\n',
    });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe(
      'ERR-PRJ-05: docs/TEST/bien-ban-nghiem-thu.vi.md, docs/TEST/scripts/ui/TC-AB-001.spec.ts',
    );
    reset(t);

    rmSync(inRepo(t, TEST_PATH));
    expect(reason(await checkDesignUnit(t.repo.root))).toBe(
      `ERR-PRJ-05: ${TEST_PATH} (không xóa tài liệu)`,
    );
    reset(t);

    edit(t, { [DATA_PATH]: SAMPLE_DATA.replace('4111 1111 1111 1111', REAL_CARD) });
    const real = await checkDesignUnit(t.repo.root);
    expect(reason(real)).toMatch(
      /^SYS-02: dữ liệu kiểm thử phải là dữ liệu giả: .*khach-hang\.yaml, dòng 5: có số thẻ thanh toán \(\*+6467\)$/,
    );
    expect(real.ok ? '' : real.error.params['files']).toBe(DATA_PATH);
    reset(t);

    edit(t, { [DATA_PATH]: 'users: []\n' });
    expect(reason(await checkDesignUnit(t.repo.root))).toMatch(/thiếu "sample: true"/);
    reset(t);

    edit(t, { [TEST_PATH]: testDoc([ROWS[0] ?? '']) });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe('ERR-DOC-04: TC-AB-002');
    reset(t);

    // Chuyển TC sang tệp khác không làm mất mã.
    edit(t, {
      [TEST_PATH]: testDoc([ROWS[0] ?? '']),
      'docs/TEST/test-case-ab2.vi.md': testDoc([ROWS[1] ?? '']).replace(
        'TEST-TC-AB',
        'TEST-TC-AB2',
      ),
    });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe('ok');
    reset(t);

    edit(t, {
      [TEST_PATH]: testDoc([...ROWS, row('TC-AB-002', 'BR-AB-21', 'Tuổi = 91', 'Gắn cờ', 'Biên')]),
    });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe('SYS-02: mã TC trùng: TC-AB-002');
    reset(t);

    edit(t, {
      [TEST_PATH]: testDoc([...ROWS, row('TC-AB-003', 'BR-AB-21', 'Tuổi = 91', '', 'Biên')]),
    });
    expect(reason(await checkDesignUnit(t.repo.root))).toBe(
      `SYS-02: ${TEST_PATH}, TC-AB-003: cột Kết quả mong đợi trống`,
    );
  });
});

// ---------------------------------------------------------------- chạy với bộ nối Claude giả

describe('test-design với bộ nối Claude giả', () => {
  it('tệp test-data có số thẻ thật bị loại, không tệp nào vào nhánh chính; đơn vị đúng được commit', async () => {
    const f = await fixture({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    let seen: string | undefined;
    const final = await f.run('test-design', (cwd, command) => {
      // Phiên đọc được bảng tính sẵn: tệp có thật trong lúc chạy, thư mục của nó được thêm `--add-dir`.
      const path = computedPath(command, DESIGN_INPUT_FILE);
      seen = path;
      expect(path && existsSync(path)).toBe(true);
      expect(command.args).toContain(dirname(path ?? ''));
      writeIn(cwd, { [DATA_PATH]: SAMPLE_DATA.replace('4111 1111 1111 1111', REAL_CARD) });
      return { lines: [say('<<unit-done: test-data>>'), RESULT] };
    });
    expect(final.outcome).toBe('completed');
    expect(final.units).toMatchObject([
      { name: 'test-data', status: 'rejected', files: [DATA_PATH], rejectReason: 'SYS-02' },
    ]);
    expect(existsSync(inRepo(f.t, DATA_PATH))).toBe(false);
    expect(f.commands[0]?.input).toContain('Tác tử: test-design.');
    expect(f.commands[0]?.input).toContain(`- ${SRS_PATH}\n`);
    // Lần chạy xong thì thư mục tạm của bảng tính sẵn được dọn.
    expect(seen !== undefined && existsSync(seen)).toBe(false);

    const more = [...ROWS, row('TC-AB-003', 'BR-AB-21', 'Tuổi = 91', 'Gắn cờ', 'Biên')];
    const good = await f.run('test-design', (cwd) => {
      writeIn(cwd, { [TEST_PATH]: testDoc(more), [DATA_PATH]: SAMPLE_DATA });
      return { lines: [say('<<unit-done: test-case-ab>>'), RESULT] };
    });
    expect(good.units).toEqual([
      {
        name: 'test-case-ab',
        status: 'committed',
        commit: expect.any(String) as unknown as string,
        files: [DATA_PATH, TEST_PATH],
      },
    ]);
    expect(readFileSync(inRepo(f.t, DATA_PATH), 'utf8')).toBe(SAMPLE_DATA);
  });

  it('ghi ngoài docs/TEST bị loại (ERR-PRJ-05)', async () => {
    const f = await fixture({ [SRS_PATH]: SRS });
    const final = await f.run('test-design', (cwd) => {
      writeIn(cwd, { [SRS_PATH]: SRS.replace('90 ngày', '60 ngày'), [TEST_PATH]: testDoc() });
      return { lines: [say('<<unit-done: test-case-ab>>'), RESULT] };
    });
    expect(final.units).toMatchObject([{ status: 'rejected', rejectReason: 'ERR-PRJ-05' }]);
    expect(readFileSync(inRepo(f.t, SRS_PATH), 'utf8')).toBe(SRS);
  });

  it('review cổng 6: đầu vào có bảng BR kèm TC tính tại commit được chạy', async () => {
    const t = await repo({ [SRS_PATH]: SRS, [TEST_PATH]: testDoc() });
    const ctx = await ctxOf(t);
    // Đầu vào của định nghĩa dùng chung (docs/TEST tại commit), thêm SRS và bảng tính sẵn.
    const inputs = await S6_REVIEW_DEFINITION.inputs({ ...ctx, target: 'G6#1' });
    if (!inputs.ok) throw new Error(inputs.error.code);
    expect(inputs.value.filter((p) => !isAbsolute(p))).toEqual([TEST_PATH, SRS_PATH]);
    const path = inputs.value.find((p) => isAbsolute(p)) ?? '';
    expect(path.endsWith(REVIEW_INPUT_FILE)).toBe(true);
    const text = readFileSync(path, 'utf8');
    expect(text).toMatch(/^# Đầu vào của CHK-S6-10/);
    const parsed = parseYamlValue(text, REVIEW_INPUT_FILE);
    const brs = parsed.ok ? (parsed.value as { brs: { br: string; tcs: unknown[] }[] }).brs : [];
    expect(brs.map((b) => [b.br, b.tcs.length])).toEqual([
      ['BR-AB-21', 2],
      ['BR-AB-23', 0],
    ]);
    expect(computedInputDir(ctx)).toBeUndefined(); // bối cảnh khác (đã sao chép kèm target)
    rmSync(dirname(path), { recursive: true, force: true });
    // Đích không đúng dạng: định nghĩa dùng chung từ chối, không tính bảng.
    const bad = await S6_REVIEW_DEFINITION.inputs({ ...ctx, target: 'G6' });
    expect(bad.ok ? 'ok' : bad.error.code).toBe('SYS-02');
  });
});

// ---------------------------------------------------------------- tác tử viết kịch bản (TSK-136)

const SCRIPT_ROWS = [
  row('TC-AB-001', 'FR-AB-01', 'Tuổi = 30', 'Không gắn cờ', 'Giao diện'),
  row('TC-AB-002', 'BR-AB-21', 'Tuổi = 90', 'Mã 200', 'API'),
  row('TC-AB-003', 'BR-AB-21', 'Tuổi = 91', 'Gắn cờ', 'Biên').replace('Tự động', 'Thủ công'),
];
const APPROVAL = formatTcApproval({
  approvedBy: 'huy',
  approvedAt: '2026-12-01T08:00:00Z',
  commit: 'a'.repeat(40),
  expectedEdits: [],
});
const UI_OK = `import { test, expect } from '@playwright/test';

// TC-AB-001: bước 1 mở danh sách, bước 2 xem cột cờ.
test('TC-AB-001 Không gắn cờ khi tuổi 30', async ({ page }) => {
  await page.goto('/danh-sach');
  await expect(page.getByRole('cell', { name: 'Không gắn cờ' })).toBeVisible();
});
`;
const API_OK = `tc: TC-AB-002
steps:
  - method: GET
    path: /api/khach?tuoi=90
    expect: {status: 200}
`;
const UI_PATH = 'docs/TEST/scripts/ui/TC-AB-001.spec.ts';
const API_PATH = 'docs/TEST/scripts/api/TC-AB-002.yaml';

describe('kiểm kịch bản tự động (TSK-136)', () => {
  it('đọc mọi câu nhập module, bỏ qua chú thích', () => {
    const text = `import { test } from '@playwright/test';
import fs from 'node:fs';
import type { Page } from "@playwright/test";
export * from './khac.js';
// import x from 'trong-chu-thich';
/* require('cung-trong-chu-thich') */
const a = require('child_process');
const b = await import(ten);
`;
    expect(scriptImports(text).map((u) => u.module ?? '(động)')).toEqual([
      '@playwright/test',
      'node:fs',
      '@playwright/test',
      './khac.js',
      'child_process',
      '(động)',
    ]);
  });

  it('chỗ sai: tệp ngoài chỗ, TC thủ công hay lạ, sai loại, thiếu mã TC, nhập module khác', () => {
    const cases = new Map(readTestCases(testDoc(SCRIPT_ROWS)).map((c) => [c.code, c]));
    expect(scriptProblems(UI_PATH, UI_OK, cases)).toEqual([]);
    expect(scriptProblems(API_PATH, API_OK, cases)).toEqual([]);
    expect(scriptProblems('docs/TEST/scripts/ui/helper.ts', '', cases)[0]).toContain('chỉ ghi');
    expect(scriptProblems('docs/TEST/scripts/ui/TC-AB-003.spec.ts', 'TC-AB-003', cases)).toEqual([
      'docs/TEST/scripts/ui/TC-AB-003.spec.ts: TC-AB-003 là TC thủ công',
    ]);
    expect(
      scriptProblems('docs/TEST/scripts/ui/TC-AB-009.spec.ts', 'TC-AB-009', cases)[0],
    ).toContain('không có trong bộ test case');
    expect(scriptProblems('docs/TEST/scripts/api/TC-AB-001.yaml', API_OK, cases)[0]).toContain(
      'là TC giao diện',
    );
    expect(scriptProblems(UI_PATH, UI_OK.replaceAll('TC-AB-001', 'TC'), cases)).toEqual([
      `${UI_PATH}: tệp phải ghi mã TC-AB-001`,
    ]);
    expect(scriptProblems(UI_PATH, `import fs from 'fs';\n${UI_OK}`, cases)).toEqual([
      `${UI_PATH}: chỉ được nhập @playwright/test, không nhập fs`,
    ]);
    expect(scriptProblems(API_PATH, 'tc: TC-AB-002\nsteps: []\n', cases)[0]).toContain(
      'kịch bản API sai',
    );
  });
});

describe('test-script với bộ nối Claude giả (TSK-136)', () => {
  it('điều kiện trước: cổng 5 Đã ký và bộ test case đã duyệt', async () => {
    const t = await repo({ [TEST_PATH]: testDoc(SCRIPT_ROWS) });
    const pre = async (project: Project) =>
      reason((await TEST_SCRIPT_DEFINITION.precondition?.(await ctxOf(t, project))) ?? ok(1));
    expect(await pre(EXEC_PROJECT)).toBe('SYS-02: bộ test case chưa được duyệt');
    await t.write({ [S6_FILES.approval]: APPROVAL });
    expect(await pre(EXEC_PROJECT)).toBe('ok');
    // BR-COR-25: cổng 5 bắt buộc mà chưa ký thì phần thực hiện chưa mở.
    expect(await pre(PROJECT)).toMatch(/^ERR-GAT-01/);
    const inputs = await TEST_SCRIPT_DEFINITION.inputs(await ctxOf(t, EXEC_PROJECT));
    expect(inputs.ok && inputs.value).toEqual([TEST_PATH]);
  });

  it('tệp nhập fs bị loại; kịch bản đúng được commit theo TC', async () => {
    const f = await fixture(
      { [TEST_PATH]: testDoc(SCRIPT_ROWS), [S6_FILES.approval]: APPROVAL },
      EXEC_PROJECT,
    );
    const bad = await f.run('test-script', (cwd) => {
      writeIn(cwd, { [UI_PATH]: `import { readFileSync } from 'node:fs';\n${UI_OK}` });
      return { lines: [say('<<unit-done: TC-AB-001>>'), RESULT] };
    });
    expect(bad.outcome).toBe('completed');
    expect(bad.units).toMatchObject([
      { name: 'TC-AB-001', status: 'rejected', files: [UI_PATH], rejectReason: 'SYS-02' },
    ]);
    expect(existsSync(inRepo(f.t, UI_PATH))).toBe(false);

    const good = await f.run('test-script', (cwd) => {
      writeIn(cwd, { [UI_PATH]: UI_OK });
      return { lines: [say('<<unit-done: TC-AB-001>>'), RESULT] };
    });
    expect(good.units).toMatchObject([
      { name: 'TC-AB-001', status: 'committed', files: [UI_PATH] },
    ]);
    expect(readFileSync(inRepo(f.t, UI_PATH), 'utf8')).toBe(UI_OK);

    const outside = await f.run('test-script', (cwd) => {
      writeIn(cwd, { [API_PATH]: API_OK, [TEST_PATH]: testDoc(SCRIPT_ROWS.slice(0, 2)) });
      return { lines: [say('<<unit-done: TC-AB-002>>'), RESULT] };
    });
    expect(outside.units).toMatchObject([{ status: 'rejected', rejectReason: 'ERR-PRJ-05' }]);
  });
});
