import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  definitionFor,
  REVIEW_DEFINITION,
  RunManager,
  startRun,
  stopRun,
  type AgentDeps,
  type AgentRun,
  type RunProject,
} from '@sdlc-studio/core/agent';
import { fakeSpawn, type ClaudeCommand, type FakeScript } from '@sdlc-studio/core/claude';
import { gitText } from '@sdlc-studio/core/git';
import { installPaths, MemorySecretStore, updateInstallConfig } from '@sdlc-studio/core/install';
import { FakeClock, ok } from '@sdlc-studio/core/kernel';
import { actorOf, defaultGates, defaultParams, type Project } from '@sdlc-studio/core/project';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { buildGateSnapshot } from '@sdlc-studio/core/gate';

import {
  checkOptionsUnit,
  checkTsdUnit,
  cmpUnitProblem,
  COMPOSE_DDD_DEFINITION,
  COMPOSE_TSD_DEFINITION,
  coveredCmps,
  currentStateRanges,
  hasCurrentState,
  OPTIONS_DEFINITION,
  optionsProblems,
  pendingCmps,
  prepareDddUnit,
  regenerateDdd,
  prepareTsdUnit,
  S3_AGENTS,
  S3_REVIEW_DEFINITION,
  sourceRoots,
  tsdCmps,
  undecidedKeys,
  unitCmp,
  withoutCurrentState,
} from './agents.js';
import { assignmentDrift } from './checks.js';
import { DDD_FILES } from './generate.js';
import type { ArchOption } from './model.js';
import { S3_FILES } from './store.js';

// ---------------------------------------------------------------- dữ liệu mẫu

const MODEL = 'mo-hinh-thu';

const front = (id: string, type: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: 3
title: ${id}
language: vi
version: "0.1"
---
`;

const TSD_PATH = 'docs/TSD/tsd.vi.md';
const TSD = `${front('TSD-THU', 'TSD')}# TSD thử

## 1. Mô tả chung

Hệ thống quản lý tài liệu thử.

## 2. Kiến trúc hiện trạng

Không có.

## 3. Danh sách thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm | Loại | Vị trí mã nguồn | ADR | Pha đầu tiên |
|---|---|---|---|---|---|---|
| CMP-01 | Kho | Lưu tài liệu | Nghiệp vụ | \`src/kho\` | ADR-001 | 0 |
| CMP-02 | Cổng | Kiểm cổng | Nghiệp vụ | \`src/cong\` | ADR-001 | 0 |
| CMP-03 | Web | Giao diện | Nghiệp vụ | \`src/web\` | ADR-001 | 0 |
`;

const ADR_PATH = 'docs/TSD/adr.vi.md';
const ADR = `${front('TSD-ADR', 'TSD')}# Sổ ADR

<!-- sdlc:table declares=ADR -->
| Mã | Tiêu đề | Trạng thái | NFR liên quan | ADR thay thế |
|---|---|---|---|---|
| ADR-001 | Một khối mô-đun | Đã chọn | NFR-01 | |
`;

const CURRENT = `Hệ thống đang chạy là một ứng dụng Node.js trong \`src/\`: \`src/index.ts\` khởi động máy chủ.`;

const option = (name: string, chosen = false): ArchOption => ({
  decisionKey: 'architecture-style',
  name,
  description: `Phương án ${name}`,
  pros: 'Đơn giản',
  cons: 'Khó mở rộng',
  ratings: [{ nfr: 'NFR-01', level: 'meets', reason: 'Một tiến trình' }],
  chosen,
});

const optionsYaml = (items: readonly ArchOption[]) =>
  [
    'decisions:',
    '- key: architecture-style',
    '  title: Kiểu kiến trúc',
    'items:',
    ...items.flatMap((o) => [
      `- decisionKey: ${o.decisionKey}`,
      `  name: ${o.name}`,
      `  description: ${o.description}`,
      `  pros: ${o.pros}`,
      `  cons: ${o.cons}`,
      '  ratings:',
      ...o.ratings.flatMap((r) => [
        `  - nfr: ${r.nfr}`,
        `    level: ${r.level}`,
        `    reason: ${r.reason}`,
      ]),
      `  chosen: ${String(o.chosen)}`,
    ]),
    '',
  ].join('\n');

const dddDoc = (
  nn: string,
  cmps: string,
  name: string,
) => `${front(`DDD-${nn}`, 'DDD')}# DDD-${nn}. ${name}

| Thuộc tính | Giá trị |
|---|---|
| Thành phần | ${cmps} |

## 1. Thực thể

<!-- GEN:ENTITIES:BEGIN -->
<!-- GEN:ENTITIES:END -->

## 2. Điểm cuối

<!-- GEN:ENDPOINTS:BEGIN -->
<!-- GEN:ENDPOINTS:END -->
`;

const ENTITIES = `entities:
- name: TaiLieu
  title: Tài liệu
  doc: DDD-01
  store: "\`docs/\`"
  cmp: CMP-01
  fields:
  - name: id
    type: string
    required: true
    description: Mã tài liệu
`;

const ENDPOINTS = `endpoints:
- doc: DDD-01
  group: Kho
  method: GET
  path: /tai-lieu
  operation: listTaiLieu
  summary: Danh sách tài liệu
  cmp: CMP-01
  output: TaiLieu[]
`;

const DDD_NAMES: Readonly<Record<string, string>> = {
  'CMP-01': 'ddd-01-kho.vi.md',
  'CMP-02': 'ddd-02-cong.vi.md',
  'CMP-03': 'ddd-03-web.vi.md',
};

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

/** Ghi tệp vào cây phụ `cwd` như tác tử. */
function writeIn(cwd: string, files: Readonly<Record<string, string>>): void {
  for (const [p, content] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, p)), { recursive: true });
    writeFileSync(join(cwd, p), content);
  }
}

const actor = actorOf({ id: 'huy', displayName: 'Huy', uiLanguage: 'vi' }, [
  { userId: 'huy', permissions: ['admin', 'author', 'signer', 'viewer'] },
]);

interface Fixture {
  readonly t: TempRepo;
  readonly manager: RunManager;
  readonly project: RunProject;
  readonly commands: ClaudeCommand[];
  deps(script: (cwd: string, command: ClaudeCommand) => FakeScript): AgentDeps;
  run(
    agentType: string,
    script: (cwd: string, command: ClaudeCommand) => FakeScript,
  ): Promise<AgentRun>;
}

const fixtures: { t: TempRepo; root: string }[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) {
    f.t.dispose();
    rmSync(f.root, { recursive: true, force: true });
  }
});

/** Repo tạm có `files`, dự án với cổng 1, 2 không bắt buộc (giai đoạn 3 mở), kết nối giả. */
async function fixture(files: Readonly<Record<string, string>>): Promise<Fixture> {
  const t = await createTempRepo();
  await t.write(files);
  const root = mkdtempSync(join(tmpdir(), 'sdlc tác tử s3 '));
  fixtures.push({ t, root });
  const paths = installPaths(root);
  await updateInstallConfig(paths, (c) =>
    ok({ ...c, connection: { mode: 'subscription', models: [MODEL], currency: 'USD' } }),
  );
  const clock = new FakeClock('2026-12-01T08:00:00Z');
  const manager = new RunManager({ clock });
  const project: Project = {
    schemaVersion: 1,
    code: 'S3-THU',
    name: 'Dự án thử',
    riskLevel: 'medium',
    domainPack: 'default',
    domainPackVersion: '0.1',
    sourceLanguage: 'vi',
    mainBranch: 'main',
    currentPhase: 0,
    createdAt: '2026-12-01T00:00:00Z',
    gates: defaultGates().map((g) => (g.gate < 3 ? { ...g, required: false } : g)),
    agentModels: [],
    params: defaultParams(),
  };
  const commands: ClaudeCommand[] = [];
  let n = 0;
  const deps: Fixture['deps'] = (script) => ({
    paths,
    clock,
    registry: [...S3_AGENTS, REVIEW_DEFINITION],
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
    manager,
    project: p,
    commands,
    deps,
    run: async (agentType, script) => {
      const started = await startRun(deps(script), p, actor, { stage: 3, agentType });
      if (!started.ok) throw new Error(started.error.code);
      return started.value.done;
    },
  };
}

const inRepo = (t: TempRepo, path: string) => join(t.repo.root, path);
/** Tác giả cho `git commit` trong test: máy CI không có user.name, user.email. */
const TEST_AUTHOR = ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid'];
const read = (t: TempRepo, path: string) => readFileSync(inRepo(t, path), 'utf8');

async function ctxOf(t: TempRepo) {
  const commit = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
  if (!commit.ok) throw new Error(commit.error.code);
  return { repo: t.repo, project: {} as Project, stage: 3, commit: commit.value };
}

const code = (r: { ok: boolean; error?: { code: string } } | undefined) =>
  r?.ok ? 'ok' : r?.error?.code;

/** Văn bản các tệp DDD trong thư mục `docs/DDD` của `cwd`. */
function dddTexts(cwd: string): Map<string, string> {
  const dir = join(cwd, 'docs/DDD');
  const out = new Map<string, string>();
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).filter((x) => x.endsWith('.md')))
    out.set(`docs/DDD/${name}`, readFileSync(join(dir, name), 'utf8'));
  return out;
}

/** Tác tử soạn DDD giả làm đúng skill: tìm CMP đầu tiên chưa có DDD và soạn nó. */
function nextCmp(cwd: string): string | undefined {
  const cmps = tsdCmps([readFileSync(join(cwd, TSD_PATH), 'utf8')]);
  return pendingCmps(cmps, coveredCmps(dddTexts(cwd)))[0];
}

function writeDdd(cwd: string, cmp: string): void {
  const name = DDD_NAMES[cmp] ?? '';
  const nn = /^ddd-(\d{2})/.exec(name)?.[1] ?? '';
  writeIn(cwd, { [`docs/DDD/${name}`]: dddDoc(nn, cmp, cmp) });
  if (cmp === 'CMP-01')
    writeIn(cwd, {
      'docs/DDD/_data/entities.yaml': ENTITIES,
      'docs/DDD/_data/endpoints.yaml': ENDPOINTS,
    });
}

// ---------------------------------------------------------------- định nghĩa

describe('tác tử giai đoạn 3 (TSK-093)', () => {
  it('sổ tác tử: 4 định nghĩa, phạm vi ghi theo mục 2.2 của DDD-03; review cổng 3 thay định nghĩa dùng chung', () => {
    expect(S3_AGENTS.map((d) => d.agentType)).toEqual([
      'options',
      'compose-tsd',
      'compose-ddd',
      'review',
    ]);
    expect(OPTIONS_DEFINITION.writeDirs).toEqual(['docs/TSD']);
    expect(COMPOSE_TSD_DEFINITION.writeDirs).toEqual(['docs/TSD']);
    expect(COMPOSE_DDD_DEFINITION.writeDirs).toEqual(['docs/DDD']);
    expect(S3_REVIEW_DEFINITION.writeFiles).toEqual(['review.json']);
    expect(S3_AGENTS.every((d) => d.stages !== 'any' && d.stages.includes(3))).toBe(true);
    expect(S3_AGENTS.some((d) => d.allowedTools.some((x) => x.startsWith('Web')))).toBe(false);
    const registry = [...S3_AGENTS, REVIEW_DEFINITION];
    expect(definitionFor(registry, 3, 'review')?.skill).toContain('CHK-S3-11');
    expect(definitionFor(registry, 3, 'review')?.skill).toContain('review.json');
    expect(definitionFor(registry, 2, 'review')).toBe(REVIEW_DEFINITION);
    expect(definitionFor(registry, 2, 'compose-ddd')).toBeUndefined();
    for (const d of S3_AGENTS) expect(d.skill).not.toMatch(/claude-|opus|sonnet|haiku/i);
  });

  it('điều kiện trước: ràng buộc đã lưu; mỗi quyết định có phương án được chọn; TSD có danh sách CMP', async () => {
    const t = await createTempRepo();
    fixtures.push({ t, root: mkdtempSync(join(tmpdir(), 'sdlc s3 ')) });
    await t.write({ 'docs/SRS/srs.vi.md': '# SRS\n' });
    expect(code(await OPTIONS_DEFINITION.precondition?.(await ctxOf(t)))).toBe('SYS-02');
    // Danh sách rỗng đã lưu là xác nhận "không có ràng buộc".
    await t.write({ [S3_FILES.constraints]: 'items: []\n' });
    expect(code(await OPTIONS_DEFINITION.precondition?.(await ctxOf(t)))).toBe('ok');

    expect(code(await COMPOSE_TSD_DEFINITION.precondition?.(await ctxOf(t)))).toBe('SYS-02');
    await t.write({ [S3_FILES.options]: optionsYaml([option('A'), option('B')]) });
    const open = await COMPOSE_TSD_DEFINITION.precondition?.(await ctxOf(t));
    expect(open?.ok ? '' : String(open?.error.params['reason'])).toContain('architecture-style');
    await t.write({ [S3_FILES.options]: optionsYaml([option('A', true), option('B')]) });
    expect(code(await COMPOSE_TSD_DEFINITION.precondition?.(await ctxOf(t)))).toBe('ok');

    expect(code(await COMPOSE_DDD_DEFINITION.precondition?.(await ctxOf(t)))).toBe('SYS-02');
    await t.write({ [TSD_PATH]: TSD });
    expect(code(await COMPOSE_DDD_DEFINITION.precondition?.(await ctxOf(t)))).toBe('ok');
  });

  it('hàm thuần: mã nguồn hiện có, mục hiện trạng, phương án, quyết định chưa chọn', () => {
    expect(
      sourceRoots([
        'docs/SRS/a.md',
        '.sdlc/project/project.yaml',
        '.gitignore',
        'README.md',
        'LICENSE',
        'src/index.ts',
        'src/kho/a.ts',
        'package.json',
      ]),
    ).toEqual(['package.json', 'src/']);
    expect(sourceRoots(['docs/BRD/brd.vi.md', 'README.md'])).toEqual([]);

    expect(hasCurrentState(TSD)).toBe(false);
    const filled = TSD.replace('Không có.', CURRENT);
    expect(hasCurrentState(filled)).toBe(true);
    expect(currentStateRanges(filled)).toHaveLength(1);
    expect(withoutCurrentState(filled)).toBe(withoutCurrentState(TSD));
    expect(withoutCurrentState(filled.replace('thử.', 'mới.'))).not.toBe(withoutCurrentState(TSD));
    // Thêm mục hiện trạng vào TSD chưa có mục đó: phần còn lại không đổi.
    const without = TSD.replace('## 2. Kiến trúc hiện trạng\n\nKhông có.\n\n', '');
    expect(withoutCurrentState(TSD)).toBe(withoutCurrentState(without));

    const A = option('A');
    const B = option('B');
    expect(optionsProblems({ options: [A, B] }, { options: [A, B, option('C')] })).toEqual([]);
    expect(
      optionsProblems({ options: [A, B] }, { options: [A, B, option('C'), option('D')] }),
    ).toEqual(['quyết định architecture-style có hơn 3 phương án']);
    expect(optionsProblems({ options: [A, B] }, { options: [A, option('C')] })).toEqual([
      'mất phương án architecture-style/B',
    ]);
    expect(optionsProblems({ options: [A, B] }, { options: [option('A', true), B] })).toEqual([
      'đổi lựa chọn của phương án architecture-style/A',
    ]);
    expect(
      undecidedKeys({ decisions: [{ key: 'storage', title: 'Lưu trữ' }], options: [A, B] }),
    ).toEqual(['storage', 'architecture-style']);
  });

  it('CMP đã có DDD đọc từ dòng "Thành phần", kể cả khoảng; thứ tự soạn theo mã', () => {
    const texts = new Map([
      ['docs/DDD/ddd-00-loi.vi.md', dddDoc('00', 'CMP-01 đến CMP-03', 'Lõi')],
      ['docs/DDD/ddd-tong-quan.vi.md', dddDoc('TQ', 'CMP-09', 'Tổng quan')],
      ['docs/DDD/README.md', '| Thành phần | CMP-08 |\n'],
    ]);
    expect([...coveredCmps(texts)].sort()).toEqual(['CMP-01', 'CMP-02', 'CMP-03']);
    const cmps = tsdCmps([TSD, TSD.replace('| CMP-03 |', '| CMP-10 |')]);
    expect(cmps).toEqual(['CMP-01', 'CMP-02', 'CMP-03', 'CMP-10']);
    expect(pendingCmps(cmps, new Set(['CMP-01']))).toEqual(['CMP-02', 'CMP-03', 'CMP-10']);
    expect(unitCmp('CMP-02. Cổng')).toBe('CMP-02');
    expect(unitCmp('compose-ddd')).toBeUndefined();

    const none = new Set<string>();
    const one = new Set(['CMP-01']);
    const two = new Set(['CMP-01', 'CMP-02']);
    expect(cmpUnitProblem('CMP-01', cmps, none, one)).toBeUndefined();
    expect(cmpUnitProblem('CMP-02', cmps, none, new Set(['CMP-02']))).toBe(
      'phải soạn CMP-01 trước CMP-02 (thứ tự mã)',
    );
    // Xét theo điều đơn vị ghi, không theo tên: một đơn vị một CMP, đúng thứ tự mã.
    expect(cmpUnitProblem('CMP-02', cmps, none, two)).toBe(
      'một đơn vị chỉ soạn một CMP, đơn vị này ghi CMP-01, CMP-02',
    );
    expect(cmpUnitProblem('CMP-01', cmps, one, new Set(['CMP-01', 'CMP-10']))).toBe(
      'phải soạn CMP-02 trước CMP-10 (thứ tự mã)',
    );
    expect(cmpUnitProblem('CMP-01', cmps, one, two)).toBe(
      'đơn vị CMP-01 chỉ sửa DDD đã có, không ghi thêm CMP-02',
    );
    expect(cmpUnitProblem('CMP-01', cmps, one, new Set(['CMP-01', 'CMP-77']))).toBe(
      'CMP-77 không có trong bảng CMP của TSD',
    );
    expect(cmpUnitProblem('CMP-02', cmps, one, one)).toBe(
      'dòng "Thành phần" của DDD chưa ghi CMP-02',
    );
    expect(cmpUnitProblem('CMP-07', cmps, one, one)).toBe('CMP-07 không có trong bảng CMP của TSD');
    // Sửa DDD của CMP đã có; đơn vị cuối không tên CMP thì là CMP đầu tiên chưa có.
    expect(cmpUnitProblem('CMP-01', cmps, one, one)).toBeUndefined();
    expect(cmpUnitProblem('compose-ddd', cmps, one, two)).toBeUndefined();
    expect(cmpUnitProblem('compose-ddd', cmps, one, one)).toBe(
      'dòng "Thành phần" của DDD chưa ghi CMP-02',
    );
    expect(cmpUnitProblem('compose-ddd', ['CMP-01'], one, one)).toBeUndefined();
  });
});

// ---------------------------------------------------------------- kiểm đơn vị trên repo tạm

describe('kiểm đơn vị của options và compose-tsd', () => {
  async function repo(files: Readonly<Record<string, string>>) {
    const t = await createTempRepo();
    fixtures.push({ t, root: mkdtempSync(join(tmpdir(), 'sdlc s3 ')) });
    await t.write(files);
    return t;
  }
  const edit = (t: TempRepo, files: Readonly<Record<string, string>>) =>
    writeIn(t.repo.root, files);
  const reset = (t: TempRepo) => {
    execFileSync('git', ['-c', 'core.autocrlf=false', 'checkout', '--', '.'], { cwd: t.repo.root });
    execFileSync('git', ['clean', '-fdq'], { cwd: t.repo.root });
  };
  const reason = (r: { ok: boolean; error?: { code: string; params: Record<string, unknown> } }) =>
    r.ok
      ? 'ok'
      : `${r.error?.code ?? ''}: ${String(r.error?.params['reason'] ?? r.error?.params['files'] ?? r.error?.params['codes'])}`;

  it('options: chỉ mục hiện trạng của TSD và options.yaml; không quá 3 phương án; không tự chọn', async () => {
    const t = await repo({ [TSD_PATH]: TSD, [S3_FILES.constraints]: 'items: []\n' });
    const ctx = await ctxOf(t);
    edit(t, {
      [TSD_PATH]: TSD.replace('Không có.', CURRENT),
      [S3_FILES.options]: optionsYaml([option('A'), option('B')]),
    });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe('ok');
    reset(t);
    edit(t, { [TSD_PATH]: TSD.replace('tài liệu thử.', 'tài liệu.') });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      `ERR-PRJ-05: ${TSD_PATH} (ngoài mục Kiến trúc hiện trạng)`,
    );
    reset(t);
    edit(t, { [S3_FILES.constraints]: 'items: [{kind: must_use, name: Git}]\n' });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      `ERR-PRJ-05: ${S3_FILES.constraints}`,
    );
    reset(t);
    edit(t, {
      [S3_FILES.options]: optionsYaml([option('A'), option('B'), option('C'), option('D')]),
    });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      'SYS-02: quyết định architecture-style có hơn 3 phương án',
    );
    reset(t);
    edit(t, { [S3_FILES.options]: optionsYaml([option('A', true), option('B')]) });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      'SYS-02: tác tử không được chọn phương án architecture-style/A',
    );
    reset(t);
    edit(t, { [S3_FILES.options]: 'items: [{name: A}]\n' });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toMatch(/^ERR-TRC-01/);
    // Mục hiện trạng không được khai báo mã CMP (danh sách thành phần là của compose-tsd).
    reset(t);
    edit(t, {
      [TSD_PATH]: TSD.replace(
        'Không có.',
        `${CURRENT}\n\n<!-- sdlc:table declares=CMP -->\n| Mã | Tên |\n|---|---|\n| CMP-09 | Cũ |\n`,
      ),
    });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      'ERR-PRJ-05: CMP-09 (tác tử không khai báo CMP, ADR)',
    );
  });

  it('options: tệp TSD mới chỉ có phần đầu YAML, tiêu đề H1 và mục Kiến trúc hiện trạng', async () => {
    const t = await repo({ [S3_FILES.constraints]: 'items: []\n' });
    const ctx = await ctxOf(t);
    const skeleton = `${front('TSD-MOI', 'TSD')}# TSD mới\n\n## Kiến trúc hiện trạng\n\n${CURRENT}\n`;
    const options = optionsYaml([option('A'), option('B')]);
    edit(t, { [TSD_PATH]: skeleton, [S3_FILES.options]: options });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe('ok');
    // TSD mới có danh sách thành phần và mục khác: bị loại.
    reset(t);
    edit(t, { [TSD_PATH]: TSD.replace('Không có.', CURRENT), [S3_FILES.options]: options });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      `ERR-PRJ-05: ${TSD_PATH} (ngoài mục Kiến trúc hiện trạng), CMP-01, CMP-02, CMP-03 (tác tử không khai báo CMP, ADR)`,
    );
    // Sổ ADR mới có ADR Đã chọn: bị loại (ADR Đã chọn chỉ do chooseArchOption ghi).
    reset(t);
    edit(t, { [TSD_PATH]: skeleton, [ADR_PATH]: ADR, [S3_FILES.options]: options });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      `ERR-PRJ-05: ${ADR_PATH} (ngoài mục Kiến trúc hiện trạng), ADR-001 (tác tử không khai báo CMP, ADR)`,
    );
  });

  it('options: phương án mới thêm vào cuối quyết định, không đổi thứ tự (mã phương án theo thứ tự)', async () => {
    const t = await repo({
      [S3_FILES.constraints]: 'items: []\n',
      [S3_FILES.options]: optionsYaml([option('A'), option('B')]),
    });
    const ctx = await ctxOf(t);
    edit(t, { [S3_FILES.options]: optionsYaml([option('A'), option('B'), option('C')]) });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe('ok');
    reset(t);
    edit(t, { [S3_FILES.options]: optionsYaml([option('C'), option('A'), option('B')]) });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toBe(
      'SYS-02: quyết định architecture-style: phương án mới phải thêm vào cuối, không đổi thứ tự phương án đã có',
    );
    reset(t);
    edit(t, { [S3_FILES.options]: optionsYaml([option('B'), option('A')]) });
    expect(reason(await checkOptionsUnit(t.repo.root, ctx))).toMatch(/không đổi thứ tự/);
  });

  it('compose-tsd: không sửa ràng buộc, phương án; không làm mất mã CMP, ADR (ERR-DOC-04)', async () => {
    const t = await repo({
      [TSD_PATH]: TSD,
      [ADR_PATH]: ADR,
      [S3_FILES.options]: optionsYaml([option('A', true), option('B')]),
    });
    edit(t, {
      [TSD_PATH]: TSD.replace('tài liệu thử.', 'tài liệu.'),
      [ADR_PATH]: `${ADR}\nThêm.\n`,
    });
    expect(reason(await checkTsdUnit(t.repo.root))).toBe('ok');
    reset(t);
    edit(t, { [ADR_PATH]: ADR.replace(/\| ADR-001 .*\n/, '') });
    expect(reason(await checkTsdUnit(t.repo.root))).toBe('ERR-DOC-04: ADR-001');
    reset(t);
    edit(t, { [TSD_PATH]: TSD.replace(/\| CMP-03 .*\n/, '') });
    expect(reason(await checkTsdUnit(t.repo.root))).toBe('ERR-DOC-04: CMP-03');
    reset(t);
    edit(t, { [S3_FILES.options]: optionsYaml([option('A'), option('B', true)]) });
    expect(reason(await checkTsdUnit(t.repo.root))).toBe(`ERR-PRJ-05: ${S3_FILES.options}`);
    reset(t);
    edit(t, { [S3_FILES.rules]: 'defaults: [{group: doc, cmps: [CMP-01]}]\noverrides: []\n' });
    expect(reason(await checkTsdUnit(t.repo.root))).toMatch(/^ERR-TRC-01/);
  });

  it('compose-tsd: bộ sinh viết bảng gán từ quy tắc gán vào khối GEN, CHK-S3-03 không lệch', async () => {
    const srs = `${front('SRS-THU', 'SRS').replace('stage: 3', 'stage: 2')}# SRS thử

## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống lưu tài liệu | Bắt buộc | 0 |
| FR-AB-02 | Hệ thống kiểm cổng | Bắt buộc | 0 |
`;
    const t = await repo({ 'docs/SRS/srs-thu.vi.md': srs, [TSD_PATH]: TSD });
    const ctx = await ctxOf(t);
    const rules =
      'defaults:\n- group: AB\n  cmps: [CMP-01]\noverrides:\n- fr: FR-AB-02\n  mode: add\n  cmps: [CMP-02]\n';
    const tsd = TSD.replace(
      '## 3. Danh sách',
      '## 4. Gán yêu cầu vào thành phần\n\nBảng do bộ sinh viết.\n\n## 3. Danh sách',
    );
    edit(t, { [S3_FILES.rules]: rules, [TSD_PATH]: tsd });
    expect(reason(await prepareTsdUnit(t.repo.root, ctx))).toBe('ok');
    const written = readFileSync(join(t.repo.root, TSD_PATH), 'utf8');
    expect(written).toContain(
      [
        'Bảng do bộ sinh viết.',
        '',
        '<!-- GEN:ASSIGN_FR:BEGIN -->',
        '### SRS-THU',
        '',
        '| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |',
        '|---|---|---|---|---|',
        '| FR-AB-01 | 0 | CMP-01 |  | Hệ thống lưu tài liệu |',
        '| FR-AB-02 | 0 | CMP-01 | CMP-02 | Hệ thống kiểm cổng |',
        '<!-- GEN:ASSIGN_FR:END -->',
        '',
        '<!-- GEN:ASSIGN_CMP:BEGIN -->',
        '| CMP | Tên | Số FR | FR | NFR |',
      ].join('\n'),
    );
    // Commit đơn vị rồi chạy CHK-S3-03 trên ảnh chụp: bảng khớp đầu ra của bộ sinh.
    execFileSync('git', ['add', '-A'], { cwd: t.repo.root });
    execFileSync('git', [...TEST_AUTHOR, 'commit', '-qm', 'đơn vị'], { cwd: t.repo.root });
    const snap = await buildGateSnapshot(t.repo, 'HEAD', 3);
    if (!snap.ok) throw new Error(snap.error.code);
    const parsed = {
      defaults: [{ group: 'AB', cmps: ['CMP-01'] }],
      overrides: [{ fr: 'FR-AB-02', mode: 'add' as const, cmps: ['CMP-02'] }],
    };
    expect(assignmentDrift(snap.value, parsed)).toEqual([]);
    // Lần sau chỉ thay phần giữa khối GEN; quy tắc đổi thì bảng đổi theo.
    edit(t, { [S3_FILES.rules]: rules.replace('[CMP-02]', '[CMP-03]') });
    expect(reason(await prepareTsdUnit(t.repo.root, await ctxOf(t)))).toBe('ok');
    const again = readFileSync(join(t.repo.root, TSD_PATH), 'utf8');
    expect(again.match(/GEN:ASSIGN_FR:BEGIN/g)).toHaveLength(1);
    expect(again).toContain('| FR-AB-02 | 0 | CMP-01 | CMP-03 | Hệ thống kiểm cổng |');
  });

  it('bộ sinh DDD bỏ qua bản dịch (translationOf): khối GEN của bản en giữ nguyên', async () => {
    const en = dddDoc('01', 'CMP-01', 'Documents')
      .replace('language: vi', 'language: en\ntranslationOf: DDD-01')
      .replace('<!-- GEN:ENTITIES:BEGIN -->', '<!-- GEN:ENTITIES:BEGIN -->\nTranslated block');
    const t = await repo({
      [DDD_FILES.entities]: ENTITIES,
      'docs/DDD/ddd-01-tai-lieu.vi.md': dddDoc('01', 'CMP-01', 'Tài liệu'),
      'docs/DDD/ddd-01-tai-lieu.en.md': en,
    });
    const r = regenerateDdd(t.repo.root, new Set([DDD_FILES.entities]));
    expect(r.ok).toBe(true);
    expect(readFileSync(inRepo(t, 'docs/DDD/ddd-01-tai-lieu.en.md'), 'utf8')).toBe(en);
    expect(readFileSync(inRepo(t, 'docs/DDD/ddd-01-tai-lieu.vi.md'), 'utf8')).toContain(
      '`TaiLieu`',
    );
  });

  it('bộ sinh DDD dùng cấu hình dự án .sdlc/project/generator.yaml; cấu hình sai thì không ghi (TSK-115)', async () => {
    const t = await repo({
      [DDD_FILES.entities]: ENTITIES,
      '.sdlc/project/generator.yaml': 'info:\n  title: Dự án thử\n',
    });
    expect(regenerateDdd(t.repo.root, new Set([DDD_FILES.entities])).ok).toBe(true);
    expect(readFileSync(inRepo(t, DDD_FILES.openapi), 'utf8')).toContain('title: Dự án thử');
    edit(t, { '.sdlc/project/generator.yaml': 'serverUrl: 1\n' });
    expect(reason(regenerateDdd(t.repo.root, new Set([DDD_FILES.entities])))).toMatch(
      /^ERR-TRC-01/,
    );
  });

  it('compose-ddd: bộ sinh không ghi qua liên kết tượng trưng ra ngoài cây phụ (ERR-PRJ-05)', async () => {
    const t = await repo({ [DDD_FILES.entities]: ENTITIES });
    const outside = join(mkdtempSync(join(tmpdir(), 'sdlc s3 ngoai ')), 'bi-mat.txt');
    writeFileSync(outside, 'NGUYÊN BẢN\n');
    mkdirSync(join(t.repo.root, 'docs/DDD/api'), { recursive: true });
    symlinkSync(outside, join(t.repo.root, 'docs/DDD/api/openapi.yaml'));
    execFileSync('git', ['add', '-A'], { cwd: t.repo.root });
    execFileSync('git', [...TEST_AUTHOR, 'commit', '-qm', 'liên kết'], { cwd: t.repo.root });
    edit(t, { 'docs/DDD/ddd-tong-quan.vi.md': dddDoc('TQ', '', 'Tổng quan') });
    expect(reason(await prepareDddUnit(t.repo.root, 'tong-quan'))).toBe(
      'ERR-PRJ-05: docs/DDD/api/openapi.yaml là liên kết tượng trưng',
    );
    expect(readFileSync(outside, 'utf8')).toBe('NGUYÊN BẢN\n');
  });
});

// ---------------------------------------------------------------- chạy với bộ nối Claude giả

describe('chạy tác tử giai đoạn 3 với bộ nối Claude giả', () => {
  it('options: đơn vị ghi ngoài docs/TSD bị loại (ERR-PRJ-05), không tệp nào vào nhánh chính', async () => {
    const f = await fixture({ [TSD_PATH]: TSD, [S3_FILES.constraints]: 'items: []\n' });
    const final = await f.run('options', (cwd) => {
      writeIn(cwd, {
        'src/hack.ts': 'export {};\n',
        [S3_FILES.options]: optionsYaml([option('A'), option('B')]),
      });
      return { lines: [say('<<unit-done: options>>'), RESULT] };
    });
    expect(final.outcome).toBe('completed');
    expect(final.units).toMatchObject([
      {
        name: 'options',
        status: 'rejected',
        files: [S3_FILES.options, 'src/hack.ts'],
        rejectReason: 'ERR-PRJ-05',
      },
    ]);
    expect(existsSync(inRepo(f.t, 'src/hack.ts'))).toBe(false);
    expect(existsSync(inRepo(f.t, S3_FILES.options))).toBe(false);
    expect(f.commands[0]?.input).toContain('Tác tử: options.');
    expect(f.commands[0]?.input).not.toContain('- src/');
  });

  it('options chưa lưu ràng buộc: không chạy (SYS-02)', async () => {
    const f = await fixture({ [TSD_PATH]: TSD });
    const started = await startRun(
      f.deps(() => ({ lines: [RESULT] })),
      f.project,
      actor,
      {
        stage: 3,
        agentType: 'options',
      },
    );
    expect(started.ok ? '' : started.error.code).toBe('SYS-02');
    expect(f.commands).toEqual([]);
  });

  it('hệ thống đang chạy (FR-S3-12): mã nguồn vào đầu vào chỉ đọc; phải viết mục Kiến trúc hiện trạng', async () => {
    const f = await fixture({
      [TSD_PATH]: TSD,
      [S3_FILES.constraints]: 'items: []\n',
      'src/index.ts': 'export const port = 4680;\n',
      'package.json': '{"name": "he-thong"}\n',
    });
    const options = optionsYaml([option('A'), option('B')]);
    // Thiếu mục hiện trạng: bị loại.
    const missing = await f.run('options', (cwd) => {
      writeIn(cwd, { [S3_FILES.options]: options });
      return { lines: [say('<<unit-done: options>>'), RESULT] };
    });
    expect(missing.units).toMatchObject([{ status: 'rejected', rejectReason: 'SYS-02' }]);
    expect(f.commands[0]?.input).toContain('- src/\n');
    expect(f.commands[0]?.input).toContain('- package.json\n');
    // Sửa mã nguồn: bị loại dù đã có mục hiện trạng.
    const touched = await f.run('options', (cwd) => {
      writeIn(cwd, {
        [TSD_PATH]: TSD.replace('Không có.', CURRENT),
        [S3_FILES.options]: options,
        'src/index.ts': 'export const port = 1;\n',
      });
      return { lines: [say('<<unit-done: options>>'), RESULT] };
    });
    expect(touched.units).toMatchObject([{ status: 'rejected', rejectReason: 'ERR-PRJ-05' }]);
    expect(read(f.t, 'src/index.ts')).toBe('export const port = 4680;\n');
    // Đủ: mục hiện trạng và phương án trong một commit.
    const done = await f.run('options', (cwd) => {
      writeIn(cwd, { [TSD_PATH]: TSD.replace('Không có.', CURRENT), [S3_FILES.options]: options });
      return { lines: [say('<<unit-done: options>>'), RESULT] };
    });
    expect(done.units).toEqual([
      {
        name: 'options',
        status: 'committed',
        commit: expect.any(String) as unknown as string,
        files: [S3_FILES.options, TSD_PATH],
      },
    ]);
    expect(hasCurrentState(read(f.t, TSD_PATH))).toBe(true);
    expect(read(f.t, S3_FILES.options)).toBe(options);
  });

  it('compose-ddd: commit từng CMP kèm đầu ra của bộ sinh; dừng giữa chừng rồi chạy lại thì soạn tiếp từ CMP chưa có', async () => {
    const f = await fixture({ [TSD_PATH]: TSD, [ADR_PATH]: ADR });
    const deps = f.deps((cwd) => {
      const cmp = nextCmp(cwd) ?? '';
      writeDdd(cwd, cmp);
      // Lần đầu: sau CMP-01 thì treo, để người dùng bấm Dừng.
      return cmp === 'CMP-01'
        ? { lines: [say(`<<unit-done: ${cmp}>>`)], hang: true }
        : { lines: [say(`<<unit-done: ${cmp}>>`), RESULT] };
    });
    const first = await startRun(deps, f.project, actor, { stage: 3, agentType: 'compose-ddd' });
    if (!first.ok) throw new Error(first.error.code);
    const runId = first.value.run.runId;
    for (let i = 0; i < 200; i++) {
      const sub = f.manager.subscribe(runId, 0, () => {});
      sub?.unsubscribe();
      if (sub?.replay.some((e) => e.kind === 'unit_committed')) break;
      await new Promise((r) => setTimeout(r, 10));
    }
    // CMP-02 đang soạn dở khi bị dừng.
    const wt = f.commands[0]?.cwd ?? '';
    writeIn(wt, { [`docs/DDD/${DDD_NAMES['CMP-02'] ?? ''}`]: dddDoc('02', '', 'dở') });
    expect(stopRun(f.manager, actor, runId).ok).toBe(true);
    const stopped = await first.value.done;
    expect(stopped.outcome).toBe('stopped');
    expect(stopped.units).toEqual([
      {
        name: 'CMP-01',
        status: 'committed',
        commit: expect.any(String) as unknown as string,
        files: [
          'docs/DDD/_data/endpoints.yaml',
          'docs/DDD/_data/entities.yaml',
          'docs/DDD/api/openapi.yaml',
          'docs/DDD/ddd-01-kho.vi.md',
        ],
      },
    ]);
    // Bộ sinh chạy trong đơn vị: bảng thực thể, bảng điểm cuối và openapi.yaml cùng commit của CMP-01.
    const ddd01 = read(f.t, 'docs/DDD/ddd-01-kho.vi.md');
    expect(ddd01).toContain('#### Tài liệu (`TaiLieu`)');
    expect(ddd01).toContain('`listTaiLieu`');
    expect(read(f.t, 'docs/DDD/api/openapi.yaml')).toContain('listTaiLieu');
    const shown = await gitText(f.t.repo.root, [
      'show',
      '--name-only',
      '--format=',
      stopped.units[0]?.commit ?? '',
    ]);
    expect(shown.ok && shown.value.split('\n')).toContain('docs/DDD/api/openapi.yaml');
    expect(existsSync(inRepo(f.t, 'docs/DDD/ddd-02-cong.vi.md'))).toBe(false);

    // Chạy lại: tác tử soạn tiếp từ CMP-02, rồi lần sau CMP-03.
    const second = await f.run('compose-ddd', (cwd) => {
      const cmp = nextCmp(cwd) ?? '';
      writeDdd(cwd, cmp);
      return { lines: [say(`<<unit-done: ${cmp}>>`), RESULT] };
    });
    expect(second.outcome).toBe('completed');
    expect(second.units.map((u) => [u.name, u.status])).toEqual([['CMP-02', 'committed']]);
    expect(read(f.t, 'docs/DDD/ddd-02-cong.vi.md')).toContain('| Thành phần | CMP-02 |');

    // Bỏ qua thứ tự (soạn CMP-04 không có, hay nhảy cóc) bị loại; nhánh chính không đổi.
    const skipped = await f.run('compose-ddd', (cwd) => {
      writeIn(cwd, { 'docs/DDD/ddd-09-khac.vi.md': dddDoc('09', 'CMP-09', 'Khác') });
      return { lines: [say('<<unit-done: CMP-09>>'), RESULT] };
    });
    expect(skipped.units).toMatchObject([
      { name: 'CMP-09', status: 'rejected', rejectReason: 'SYS-02' },
    ]);
    expect(existsSync(inRepo(f.t, 'docs/DDD/ddd-09-khac.vi.md'))).toBe(false);
    const all = new Map([...dddTexts(f.t.repo.root)]);
    expect(pendingCmps(tsdCmps([TSD]), coveredCmps(all))).toEqual(['CMP-03']);
  });

  it('compose-ddd: đơn vị nhảy cóc CMP bị loại; entities.yaml sai lược đồ bị loại với mã của bộ đọc', async () => {
    const f = await fixture({ [TSD_PATH]: TSD });
    const order = await f.run('compose-ddd', (cwd) => {
      writeDdd(cwd, 'CMP-02');
      return { lines: [say('<<unit-done: CMP-02>>'), RESULT] };
    });
    expect(order.units).toMatchObject([
      { name: 'CMP-02', status: 'rejected', rejectReason: 'SYS-02' },
    ]);
    const bad = await f.run('compose-ddd', (cwd) => {
      writeDdd(cwd, 'CMP-01');
      writeIn(cwd, { 'docs/DDD/_data/entities.yaml': 'entities: [{name: x}]\n' });
      return { lines: [say('<<unit-done: CMP-01>>'), RESULT] };
    });
    expect(bad.units).toMatchObject([
      { name: 'CMP-01', status: 'rejected', rejectReason: 'ERR-TRC-01' },
    ]);
    expect(existsSync(inRepo(f.t, 'docs/DDD'))).toBe(false);
  });

  it('compose-ddd chưa có bảng CMP trong TSD: không chạy (SYS-02)', async () => {
    const f = await fixture({
      [TSD_PATH]: TSD.replace(/<!-- sdlc:table declares=CMP -->[\s\S]*$/, 'Chưa có.\n'),
    });
    const started = await startRun(
      f.deps(() => ({ lines: [RESULT] })),
      f.project,
      actor,
      {
        stage: 3,
        agentType: 'compose-ddd',
      },
    );
    expect(started.ok ? '' : started.error.code).toBe('SYS-02');
  });
});
