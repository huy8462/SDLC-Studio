import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { gitText } from '@sdlc-studio/core/git';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import {
  agentFixture,
  author,
  code,
  RESULT,
  reason,
  say,
  viewer,
  writeIn,
  type AgentFixture,
} from './__fixtures__/agents.js';
import { fixtureFiles, TOKENS, TOKENS_JSON } from './__fixtures__/project.js';
import {
  archivePath,
  designArchive,
  exportDesign,
  gitBlobHash,
  importDesign,
  mergeScreens,
  planImport,
  declaredEntryCount,
  IMPORT_LIMITS,
  readDesignArchive,
  screenFileProblems,
  type DesignState,
} from './import.js';
import type { ScreenDesign } from './model.js';
import { checkReviseUnit, reviseScopeProblems, reviseScreen } from './revise.js';
import { readS4Data, S4_FILES } from './store.js';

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
const head = async (t: TempRepo) => {
  const h = await gitText(t.repo.root, ['rev-parse', 'HEAD']);
  if (!h.ok) throw new Error(h.error.code);
  return h.value;
};

const SCR01 = 'docs/UIUX/prototype/SCR-01/default.html';
const SCR01_ERR = 'docs/UIUX/prototype/SCR-01/error.html';
const SCR02 = 'docs/UIUX/prototype/SCR-02/default.html';

const row = (scr: string, state: string, fields: string[] = []): ScreenDesign => ({
  scr,
  state,
  file: `prototype/${scr}/${state}.html`,
  fields,
  noDataLoad: false,
});

// ---------------------------------------------------------------- phạm vi một SCR

describe('phạm vi sửa một màn hình (mục 5.7 của DDD-04, ERR-S4-05)', () => {
  it('hàm thuần: chỉ thư mục của SCR và dòng của SCR trong screens.yaml', () => {
    const before = [row('SCR-01', 'default'), row('SCR-01', 'error'), row('SCR-02', 'default')];
    const ch = (...paths: string[]) => paths.map((path) => ({ path }));
    expect(reviseScopeProblems('SCR-01', ch(SCR01, SCR01_ERR), before, before)).toEqual([]);
    expect(reviseScopeProblems('SCR-01', ch(SCR01, S4_FILES.tokens), before, before)).toEqual([
      S4_FILES.tokens,
    ]);
    expect(
      reviseScopeProblems(
        'SCR-01',
        ch(SCR02, 'docs/UIUX/prototype/assets/tokens.css'),
        before,
        before,
      ),
    ).toEqual([SCR02, 'docs/UIUX/prototype/assets/tokens.css']);
    // Thư mục có tên bắt đầu giống (SCR-010) không thuộc SCR-01.
    expect(
      reviseScopeProblems('SCR-01', ch('docs/UIUX/prototype/SCR-010/default.html'), before, before),
    ).toEqual(['docs/UIUX/prototype/SCR-010/default.html']);
    // Dòng của SCR được chọn đổi (thêm trạng thái, đổi trường): đạt.
    const own = [
      row('SCR-01', 'default', ['Họ tên']),
      row('SCR-01', 'role-nguoi-soan'),
      row('SCR-02', 'default'),
    ];
    expect(reviseScopeProblems('SCR-01', ch(S4_FILES.screens), before, own)).toEqual([]);
    // Dòng của SCR khác đổi, bị bỏ hay đổi thứ tự: không đạt.
    const other = [
      row('SCR-01', 'default'),
      row('SCR-01', 'error'),
      row('SCR-02', 'default', ['X']),
    ];
    expect(reviseScopeProblems('SCR-01', ch(S4_FILES.screens), before, other)).toEqual([
      `${S4_FILES.screens} (dòng của SCR khác)`,
    ]);
    expect(reviseScopeProblems('SCR-01', ch(S4_FILES.screens), before, before.slice(0, 2))).toEqual(
      [`${S4_FILES.screens} (dòng của SCR khác)`],
    );
    const outside = [{ ...row('SCR-01', 'default'), file: 'prototype/SCR-02/default.html' }];
    expect(
      reviseScopeProblems('SCR-01', ch(S4_FILES.screens), before, [
        ...outside,
        row('SCR-02', 'default'),
      ]),
    ).toEqual([
      `${S4_FILES.screens} (dòng của SCR-01 trỏ ra ngoài thư mục: prototype/SCR-02/default.html)`,
    ]);
  });

  it('checkReviseUnit trên cây làm việc: tokens.json, SCR khác, dòng của SCR khác bị loại; quy ước là SYS-02', async () => {
    const t = await repo(fixtureFiles());
    const html = read(t, SCR01);
    const screens = read(t, S4_FILES.screens);
    const edit = (files: Readonly<Record<string, string>>) => writeIn(t.repo.root, files);
    const check = async () => {
      const r = await checkReviseUnit(t.repo.root, 'SCR-01');
      // DEF-P4-008: phần ngoài phạm vi bị hoàn nguyên, trả cảnh báo ERR-S4-05 kèm phần bị loại.
      return r.ok && r.value ? `${r.value.code}: ${r.value.detail ?? ''}` : reason(r);
    };
    const warned = (files: string) => `ERR-S4-05: scr: SCR-01; files: ${files}`;

    edit({ [SCR01]: html.replace('<h1>', '<h1 class="t">') });
    expect(await check()).toBe('ok');
    reset(t);
    // Thêm một trạng thái của SCR-01 và dòng của nó.
    edit({
      'docs/UIUX/prototype/SCR-01/role-moi.html': html.replace(
        'data-state="default"',
        'data-state="role-moi"',
      ),
      [S4_FILES.screens]: screens.replace(
        'screens:\n',
        'screens:\n  - scr: SCR-01\n    state: role-moi\n    file: prototype/SCR-01/role-moi.html\n    fields: []\n    noDataLoad: false\n',
      ),
    });
    expect(await check()).toBe('ok');
    reset(t);
    edit({
      [SCR01]: html.replace('<h1>', '<h1 class="t">'),
      [S4_FILES.tokens]: TOKENS_JSON.replace('#13699b', '#000000'),
    });
    expect(await check()).toBe(warned(S4_FILES.tokens));
    // Giữ phần sửa của SCR-01, tokens.json về như cũ.
    expect(read(t, SCR01)).toBe(html.replace('<h1>', '<h1 class="t">'));
    expect(read(t, S4_FILES.tokens)).toBe(TOKENS_JSON);
    reset(t);
    edit({ 'docs/UIUX/prototype/assets/tokens.css': ':root {}\n' });
    expect(await check()).toBe(warned('docs/UIUX/prototype/assets/tokens.css'));
    reset(t);
    edit({ [SCR02]: read(t, SCR02).replace('<h1>', '<h1 class="t">') });
    expect(await check()).toBe(warned(SCR02));
    reset(t);
    edit({ [S4_FILES.screens]: screens.replace('fields: []', 'fields: ["Mới"]') });
    expect(await check()).toBe(warned(`${S4_FILES.screens} (dòng của SCR khác)`));
    expect(read(t, S4_FILES.screens)).toBe(screens);
    reset(t);
    edit({ [S4_FILES.screens]: 'screens: [{scr: SCR-01}]\n' });
    expect(await check()).toMatch(/^ERR-TRC-01/);
    reset(t);
    edit({ [SCR01]: html.replace('data-scr="SCR-01"', 'data-scr="SCR-02"') });
    expect(await check()).toMatch(
      /^SYS-02: prototype\/SCR-01\/default\.html:\d+: data-scr="SCR-02" khác thư mục SCR-01/,
    );
    reset(t);
    edit({ [SCR01]: html.replace('color:var(--color-primary)', 'color:#ff0000') });
    expect(await check()).toMatch(/màu viết trực tiếp/);
  });
});

// ---------------------------------------------------------------- chạy với bộ nối Claude giả

describe('reviseScreen với bộ nối Claude giả (FR-S4-10)', () => {
  const run = async (f: AgentFixture, write: (cwd: string) => void, scr = 'SCR-01') => {
    const started = await reviseScreen(
      f.deps((cwd) => {
        write(cwd);
        return { lines: [say(`<<unit-done: ${scr}>>`), RESULT] };
      }),
      f.project,
      author,
      { scr, instruction: 'Đổi nhãn nút lưu thành "Lưu hồ sơ"' },
    );
    if (!started.ok) throw new Error(started.error.code);
    return started.value.done;
  };

  it('sửa trong thư mục của SCR: một commit; prompt nêu đối tượng và chỉ dẫn', async () => {
    const f = await fixture(fixtureFiles());
    const before = await head(f.t);
    const html = read(f.t, SCR01);
    const done = await run(f, (cwd) =>
      writeIn(cwd, { [SCR01]: html.replace('<h1>', '<h1 class="t">') }),
    );
    expect(done.outcome).toBe('completed');
    expect(done.units).toMatchObject([{ name: 'SCR-01', status: 'committed', files: [SCR01] }]);
    expect(read(f.t, SCR01)).toContain('<h1 class="t">');
    const log = await gitText(f.t.repo.root, ['rev-list', '--count', `${before}..HEAD`]);
    // Một commit của đơn vị, cộng bản ghi của lần chạy.
    expect(log.ok ? Number(log.value) : 0).toBeGreaterThanOrEqual(1);
    const changed = await gitText(f.t.repo.root, [
      'diff',
      '--name-only',
      before,
      'HEAD',
      '--',
      'docs',
    ]);
    expect(changed.ok ? changed.value.trim() : '').toBe(SCR01);
    const prompt = f.commands[0]?.input ?? '';
    expect(prompt).toContain('Tác tử: revise.');
    expect(prompt).toContain('Đối tượng: SCR-01.');
    expect(prompt).toContain('Lưu hồ sơ');
    expect(prompt).toContain(`- ${SCR01}`);
    expect(prompt).not.toContain(`- ${SCR02}`);
  });

  it('DEF-P4-008: tác tử sửa tokens.json hoặc SCR khác: phần đó bị loại (ERR-S4-05), phần sửa SCR-01 được commit', async () => {
    const f = await fixture(fixtureFiles());
    const before = await head(f.t);
    const html = read(f.t, SCR01);
    const tokens = await run(f, (cwd) =>
      writeIn(cwd, {
        [SCR01]: html.replace('<h1>', '<h1 class="t">'),
        [S4_FILES.tokens]: TOKENS_JSON.replace('#13699b', '#000000'),
      }),
    );
    expect(tokens.units).toMatchObject([
      {
        name: 'SCR-01',
        status: 'committed',
        files: [SCR01],
        warning: 'ERR-S4-05',
        warningDetail: `scr: SCR-01; files: ${S4_FILES.tokens}`,
      },
    ]);
    expect(read(f.t, SCR01)).toBe(html.replace('<h1>', '<h1 class="t">'));
    expect(read(f.t, S4_FILES.tokens)).toBe(TOKENS_JSON);
    const mid = await head(f.t);
    const other = await run(f, (cwd) =>
      writeIn(cwd, {
        [SCR01]: html.replace('<h1>', '<h1 class="t">'),
        [SCR02]: read(f.t, SCR02).replace('<h1>', '<h1 class="t">'),
      }),
    );
    // SCR-01 đã như bản sửa: chỉ còn phần ngoài phạm vi, bị loại cả đơn vị.
    expect(other.units).toMatchObject([{ status: 'rejected', rejectReason: 'ERR-S4-05' }]);
    expect(before).not.toBe(mid);
    const changed = await gitText(f.t.repo.root, [
      'diff',
      '--name-only',
      mid,
      'HEAD',
      '--',
      'docs',
    ]);
    expect(changed.ok ? changed.value.trim() : 'lỗi').toBe('');
    expect(read(f.t, S4_FILES.tokens)).toBe(TOKENS_JSON);
    expect(read(f.t, SCR02)).not.toContain('<h1 class="t">');
  });

  it('kiểm đầu vào: SCR sai dạng hoặc chỉ dẫn ngắn (SYS-02); bộ quy chuẩn chưa duyệt (ERR-S4-01); không quyền (ERR-PRJ-05)', async () => {
    const files = fixtureFiles();
    const f = await fixture(files);
    const deps = f.deps(() => ({ lines: [RESULT] }));
    const go = (scr: string, instruction: string, actor = author) =>
      reviseScreen(deps, f.project, actor, { scr, instruction });
    expect(code(await go('SCR 01', 'Đổi nhãn nút'))).toBe('SYS-02');
    expect(code(await go('SCR-01', ' ab '))).toBe('SYS-02');
    expect(code(await go('SCR-01', 'x'.repeat(2001)))).toBe('SYS-02');
    expect(code(await go('SCR-09', 'Đổi nhãn nút'))).toBe('SYS-03');
    expect(code(await go('SCR-01', 'Đổi nhãn nút', viewer))).toBe('ERR-PRJ-05');
    const g = await fixture(
      Object.fromEntries(Object.entries(files).filter(([p]) => p !== S4_FILES.approval)),
    );
    const r = await reviseScreen(
      g.deps(() => ({ lines: [RESULT] })),
      g.project,
      author,
      {
        scr: 'SCR-01',
        instruction: 'Đổi nhãn nút',
      },
    );
    expect(code(r)).toBe('ERR-S4-01');
    expect([...f.commands, ...g.commands]).toEqual([]);
  });
});

// ---------------------------------------------------------------- quy ước tệp màn hình

describe('quy ước tệp màn hình (mục 2.2 của DDD-04)', () => {
  it('mọi tệp màn hình của docs/UIUX trong repo này đạt quy ước, kể cả giá trị trong tokens.json', () => {
    const root = join(process.cwd(), 'docs/UIUX');
    const tokens = JSON.parse(readFileSync(join(root, 'tokens.json'), 'utf8')) as typeof TOKENS;
    const proto = join(root, 'prototype');
    let n = 0;
    const problems: string[] = [];
    for (const dir of readdirSync(proto).filter((d) => d.startsWith('SCR-')))
      for (const name of readdirSync(join(proto, dir))) {
        n++;
        const file = `prototype/${dir}/${name}`;
        for (const p of screenFileProblems(
          file,
          readFileSync(join(proto, dir, name), 'utf8'),
          tokens,
        ))
          problems.push(`${p.file}:${p.line ?? ''}: ${p.message}`);
      }
    expect(n).toBeGreaterThan(300);
    expect(problems).toEqual([]);
  });

  it('vi phạm: đường dẫn, main, tài nguyên, mã nội tuyến, thẻ chuyển màn hình, giá trị ngoài bộ quy chuẩn', () => {
    const files = fixtureFiles();
    const html = files[SCR01] ?? '';
    const msgs = (file: string, text: string) =>
      screenFileProblems(file, text, TOKENS).map((p) => p.message);
    expect(msgs('prototype/SCR-01/default.html', html)).toEqual([]);
    expect(msgs('prototype/SCR-01/Mac Dinh.html', html)).toEqual([
      'đường dẫn không theo quy ước prototype/<SCR>/<trạng thái>.html',
    ]);
    expect(msgs('prototype/SCR-01/error.html', html)).toEqual([
      'data-state="default" khác tên tệp error',
    ]);
    expect(msgs('prototype/SCR-01/default.html', html.replace(/<main[^>]*>/, '<main>'))).toEqual([
      'thiếu phần tử gốc <main data-scr="..." data-state="...">',
    ]);
    const bad = html
      .replace(
        '</head>',
        [
          '<link rel="stylesheet" href="https://fonts.example.com/a.css">',
          '<link rel="icon" href="../assets/x.ico">',
          '<script src="../assets/other.js"></script>',
          '<script>document.title = "x";</script>',
          '</head>',
        ].join('\n'),
      )
      .replace(
        '</main>',
        [
          '<button onclick="go()">Đi</button>',
          '<a href="javascript:void(0)">x</a>',
          '<iframe src="../SCR-02/default.html"></iframe>',
          '<img src="/abs.png" alt="x">',
          '<img src="data:image/png;base64,AA" alt="ok">',
          '<!-- <script src="../x.js"></script> -->',
          '<a data-action="Xóa" href="SCR-02/default.html">Xóa</a>',
          '<p style="margin: 8px">x</p>',
          '</main>',
        ].join('\n'),
      );
    expect(msgs('prototype/SCR-01/default.html', bad)).toEqual([
      'nạp tài nguyên từ mạng (href="https://fonts.example.com/a.css")',
      'nạp tệp ngoài bốn tệp cục bộ (https://fonts.example.com/a.css)',
      'nạp tệp ngoài bốn tệp cục bộ (../assets/x.ico)',
      'nạp mã ngoài bốn tệp cục bộ (../assets/other.js)',
      'mã JavaScript nội tuyến',
      'thuộc tính sự kiện nội tuyến onclick',
      'địa chỉ javascript: ở href',
      'không dùng thẻ <iframe>',
      'tài nguyên ngoài thư mục assets (/abs.png)',
      'thẻ chuyển màn hình "Xóa" phải trỏ tới ../<SCR>/<trạng thái>.html (SCR-02/default.html)',
      'margin: 8px (giá trị viết trực tiếp)',
    ]);
  });
});

// ---------------------------------------------------------------- nhập và xuất

/** Tệp nén từ bản đồ đường dẫn tới văn bản. */
const zipOf = (files: Readonly<Record<string, string>>) =>
  zipSync(Object.fromEntries(Object.entries(files).map(([p, s]) => [p, strToU8(s)])));

/** Tệp màn hình và `screens.yaml` của SCR-01 trong tệp mẫu, đường dẫn tính từ `docs/UIUX`. */
function scr01Archive(edit: (html: string) => string = (h) => h): Record<string, string> {
  const files = fixtureFiles();
  const out: Record<string, string> = {};
  const rows: string[] = [];
  for (const [path, text] of Object.entries(files)) {
    const m = /^docs\/UIUX\/(prototype\/SCR-01\/([a-z-]+)\.html)$/.exec(path);
    if (!m) continue;
    out[m[1] ?? ''] = edit(text);
    rows.push(
      `  - {scr: SCR-01, state: ${m[2] ?? ''}, file: ${m[1] ?? ''}, fields: ["Họ tên", "Thư điện tử"], noDataLoad: false}`,
    );
  }
  out['screens.yaml'] = `screens:\n${rows.join('\n')}\n`;
  return out;
}

describe('nhập và xuất thiết kế (mục 5.8 của DDD-04, FR-S4-11)', () => {
  it('đường dẫn trong tệp nén: tính từ docs/UIUX; đường dẫn không an toàn bị từ chối', () => {
    expect(archivePath('prototype/SCR-01/default.html')).toBe('prototype/SCR-01/default.html');
    expect(archivePath('docs/UIUX/screens.yaml')).toBe('screens.yaml');
    for (const bad of [
      '../x',
      '/etc/passwd',
      'prototype/../x',
      'a\\b',
      'C:/x',
      'prototype//x',
      './x',
    ])
      expect(archivePath(bad)).toBeUndefined();
    expect(reason(readDesignArchive(strToU8('không phải zip')))).toMatch(
      /^ERR-PUB-02: tệp nén không đọc được/,
    );
    expect(reason(readDesignArchive(zipOf({ '../ngoai.txt': 'x' })))).toBe(
      'ERR-PUB-02: đường dẫn không an toàn',
    );
    const big = zipSync({ 'prototype/SCR-01/default.html': new Uint8Array(3 * 1024 * 1024) });
    expect(reason(readDesignArchive(big))).toMatch(/^ERR-PUB-02: tệp lớn hơn/);
    const both = readDesignArchive(zipOf({ 'docs/UIUX/screens.yaml': 'a', 'screens.yaml': 'b' }));
    expect(reason(both)).toBe('ERR-PUB-02: tệp trùng đường dẫn');
    const ok = readDesignArchive(zipOf({ 'docs/UIUX/screens.yaml': 'a', 'prototype/x/': '' }));
    expect(ok.ok ? [...ok.value.keys()] : []).toEqual(['screens.yaml']);
  });

  it('readDesignArchive: tệp nén nhỏ khai báo hàng tỉ mục (ZIP64) bị từ chối ngay, không duyệt', () => {
    // Bản ghi ZIP64 EOCD (56 byte) + bộ định vị ZIP64 (20 byte) + EOCD (22 byte) = 98 byte.
    const zip = new Uint8Array(98);
    const v = new DataView(zip.buffer);
    v.setUint32(0, 0x06064b50, true);
    v.setUint32(32, 0xffffffff, true);
    v.setUint32(56, 0x07064b50, true);
    v.setUint32(64, 0, true);
    v.setUint32(76, 0x06054b50, true);
    v.setUint16(76 + 8, 0xffff, true);
    v.setUint16(76 + 10, 0xffff, true);
    expect(declaredEntryCount(zip)).toBe(0xffffffff);
    const started = Date.now();
    expect(reason(readDesignArchive(zip))).toBe(
      `ERR-PUB-02: tệp nén có hơn ${IMPORT_LIMITS.files} tệp`,
    );
    expect(Date.now() - started).toBeLessThan(1000);
    // Số mục khai báo nhỏ hơn giới hạn nhưng không thể có trong tệp nhỏ như vậy.
    v.setUint32(32, 100, true);
    expect(reason(readDesignArchive(zip))).toMatch(/^ERR-PUB-02: tệp nén không đọc được/);
    // Quá nhiều mục thật (kể cả mục thư mục) dừng ngay khi vượt giới hạn.
    const many: Record<string, Uint8Array> = {};
    for (let i = 0; i <= IMPORT_LIMITS.files; i++) many[`prototype/d${i}/`] = new Uint8Array(0);
    expect(declaredEntryCount(zipSync(many))).toBe(IMPORT_LIMITS.files + 1);
    expect(reason(readDesignArchive(zipSync(many)))).toBe(
      `ERR-PUB-02: tệp nén có hơn ${IMPORT_LIMITS.files} tệp`,
    );
  });

  it('planImport: thay trọn SCR được nhập, giữ SCR khác, xóa tệp trạng thái không còn; tệp dùng chung phải giống repo', () => {
    const enc = (files: Record<string, string>) =>
      new Map(Object.entries(files).map(([p, s]) => [p, strToU8(s)]));
    const proto = '/* proto */\n';
    const current: DesignState = {
      screens: [row('SCR-01', 'default'), row('SCR-01', 'loading'), row('SCR-02', 'default')],
      prototype: new Map([
        ['prototype/SCR-01/default.html', 'cu'],
        ['prototype/SCR-01/loading.html', 'cu'],
        ['prototype/SCR-02/default.html', 'cu'],
        ['prototype/assets/proto.css', gitBlobHash(strToU8(proto))],
      ]),
      tokens: TOKENS,
    };
    const archive = scr01Archive();
    const plan = planImport(enc({ ...archive, 'prototype/assets/proto.css': proto }), current);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.value.screens.map((s) => `${s.scr}/${s.state}`)).toEqual([
      'SCR-01/default',
      'SCR-01/loading',
      'SCR-01/empty',
      'SCR-01/error',
      'SCR-01/role-nguoi-soan',
      'SCR-01/role-moi-quyen-chi-xem',
    ]);
    expect(plan.value.allScreens.at(-1)).toEqual(row('SCR-02', 'default'));
    expect(plan.value.files.map((f) => f.path)).toHaveLength(6);
    expect(plan.value.deletes).toEqual([]);
    expect(plan.value.screensChanged).toBe(true);

    // Bỏ trạng thái `loading`: tệp cũ bị xóa.
    const fewer = { ...archive };
    delete fewer['prototype/SCR-01/loading.html'];
    fewer['screens.yaml'] = (fewer['screens.yaml'] ?? '').replace(/.*state: loading.*\n/, '');
    const p2 = planImport(enc(fewer), current);
    expect(p2.ok ? p2.value.deletes : []).toEqual(['docs/UIUX/prototype/SCR-01/loading.html']);

    const asset = planImport(enc({ ...archive, 'prototype/assets/proto.css': 'main{}' }), current);
    expect(reason(asset)).toBe(
      'ERR-PUB-02: prototype/assets/proto.css: tệp dùng chung của prototype khác bản trong repo (sửa qua tác tử soạn)',
    );
    const stray = planImport(enc({ ...archive, 'tokens.json': '{}' }), current);
    expect(reason(stray)).toMatch(/tokens\.json: tệp ngoài quy ước/);
    const noYaml = { ...archive };
    delete noYaml['screens.yaml'];
    expect(reason(planImport(enc(noYaml), current))).toBe('ERR-PUB-02: tệp nén thiếu screens.yaml');
    expect(code(planImport(enc({ 'screens.yaml': 'screens: [{scr: 1}]\n' }), current))).toBe(
      'ERR-PUB-02',
    );
    const missing = { ...archive };
    delete missing['prototype/SCR-01/error.html'];
    expect(reason(planImport(enc(missing), current))).toBe(
      'ERR-PUB-02: prototype/SCR-01/error.html: tệp nén thiếu tệp của dòng (SCR-01, error)',
    );
    const extra = {
      ...archive,
      'prototype/SCR-01/role-khac.html': archive['prototype/SCR-01/default.html'] ?? '',
    };
    expect(reason(planImport(enc(extra), current))).toContain(
      'prototype/SCR-01/role-khac.html: tệp màn hình không có dòng trong screens.yaml',
    );
    const remote = scr01Archive((h) =>
      h.replace('</head>', '<script src="https://x.example/a.js"></script></head>'),
    );
    expect(reason(planImport(enc(remote), current))).toMatch(/nạp tài nguyên từ mạng/);
  });

  it('mergeScreens: SCR được nhập thay vào chỗ cũ, SCR mới xếp theo mã', () => {
    const cur = [row('SCR-01', 'default'), row('SCR-03', 'default'), row('SCR-10', 'default')];
    expect(
      mergeScreens(cur, [
        row('SCR-03', 'default'),
        row('SCR-03', 'error'),
        row('SCR-05', 'default'),
      ]).map((s) => `${s.scr}/${s.state}`),
    ).toEqual([
      'SCR-01/default',
      'SCR-03/default',
      'SCR-03/error',
      'SCR-05/default',
      'SCR-10/default',
    ]);
  });

  it('importDesign trên repo: xuất rồi nhập lại không đổi gì; nhập SCR-01 đã sửa là một commit; sai quy ước thì ERR-PUB-02', async () => {
    const t = await repo(fixtureFiles());
    const opened = { repo: t.repo };
    const start = await head(t);
    const exported = await exportDesign(t.repo, start);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    const names = Object.keys(unzipSync(exported.value)).sort();
    expect(names).toContain('screens.yaml');
    expect(names).toContain('prototype/assets/tokens.css');
    expect(names).toContain('prototype/SCR-02/default.html');
    // Xuất hai lần cho cùng tệp nén.
    const again = await exportDesign(t.repo, start);
    expect(again.ok && Buffer.compare(again.value, exported.value)).toBe(0);
    const round = await importDesign({}, opened, author, exported.value);
    expect(round.ok ? round.value.commit : 'lỗi').toBeUndefined();
    expect(round.ok ? round.value.screens.length : 0).toBe(11);
    expect(await head(t)).toBe(start);

    const only = await exportDesign(t.repo, start, ['SCR-02']);
    const onlyNames = only.ok ? Object.keys(unzipSync(only.value)) : [];
    expect(onlyNames.some((n) => n.startsWith('prototype/SCR-01/'))).toBe(false);
    expect(
      strFromU8(
        only.ok ? (unzipSync(only.value)['screens.yaml'] ?? new Uint8Array()) : new Uint8Array(),
      ),
    ).not.toContain('SCR-01');

    // Nhập SCR-01 đã sửa, bỏ trạng thái role-moi-quyen-chi-xem.
    const archive = scr01Archive((h) => h.replace('<h1>', '<h1 class="nhap">'));
    delete archive['prototype/SCR-01/role-moi-quyen-chi-xem.html'];
    archive['screens.yaml'] = (archive['screens.yaml'] ?? '').replace(
      /.*role-moi-quyen-chi-xem.*\n/,
      '',
    );
    expect(
      code(await importDesign({}, opened, viewer, designArchive(new Map(Object.entries(archive))))),
    ).toBe('ERR-PRJ-05');
    const done = await importDesign(
      {},
      opened,
      author,
      designArchive(new Map(Object.entries(archive))),
    );
    expect(done.ok ? done.value.screens.map((s) => s.state) : []).toEqual([
      'default',
      'loading',
      'empty',
      'error',
      'role-nguoi-soan',
    ]);
    const after = await head(t);
    expect(done.ok ? done.value.commit : '').toBe(after);
    const count = await gitText(t.repo.root, ['rev-list', '--count', `${start}..${after}`]);
    expect(count.ok ? count.value : '').toBe('1');
    expect(read(t, SCR01)).toContain('<h1 class="nhap">');
    expect(read(t, SCR02)).not.toContain('nhap');
    expect(
      existsSync(join(t.repo.root, 'docs/UIUX/prototype/SCR-01/role-moi-quyen-chi-xem.html')),
    ).toBe(false);
    const data = await readS4Data(t.repo, after);
    const rows = data.ok ? data.value.data.screens : [];
    expect(rows.filter((s) => s.scr === 'SCR-01')).toHaveLength(5);
    expect(rows.filter((s) => s.scr === 'SCR-02')).toHaveLength(5);
    const trailer = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(trailer.ok ? trailer.value : '').toContain('Sdlc-Action: s4.import');

    const wrong = scr01Archive((h) => h.replace('color:var(--color-primary)', 'color:#123456'));
    const rejected = await importDesign(
      {},
      opened,
      author,
      designArchive(new Map(Object.entries(wrong))),
    );
    expect(reason(rejected)).toMatch(
      /^ERR-PUB-02: prototype\/SCR-01\/[a-z-]+\.html:\d+: color: #123456/,
    );
    expect(await head(t)).toBe(after);
  });
});
