/**
 * Bộ dựng của kiểm thử giao diện (TSK-032 bước 1): máy chủ `sdlc serve` thật với thư mục dữ liệu
 * tạm, repo mẫu tạm, bộ nối Claude giả; theo dõi vi phạm CSP và lỗi trên trang.
 */
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { parse, stringify } from 'yaml';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const CLI = join(ROOT, 'packages', 'cli', 'bin', 'sdlc.js');
const FIXTURES = join(ROOT, 'packages', 'core', 'trace', '__fixtures__');
/** Dự án mẫu nhỏ qua được cổng 1 và 2 (TSK-088): BRD-01, SRS-01 song ngữ. */
const SAMPLE = join(ROOT, 'packages', 'web', 'e2e', 'sample');
/** Phần của repo SDLC-Studio mà `repo('self')` cần khi ROOT không phải repo git. */
const SELF_ENTRIES = ['.sdlc', 'docs', 'README.md', 'LICENSE'];
/**
 * Trạng thái của dự án SDLC-STUDIO trong repo (gộp ở TSK-143: khai báo dự án, hồ sơ cổng và ký, đợt
 * SIT, lần chạy). `repo('self')` bỏ các phần này để test đăng ký bản sao với mã dự án riêng như trước.
 */
const SELF_PROJECT_STATE = [
  '.sdlc/project',
  '.sdlc/gates',
  '.sdlc/signoffs',
  '.sdlc/audit',
  '.sdlc/counters.yaml',
  '.sdlc/runs',
  '.sdlc/cr',
  '.sdlc/stages/S1',
  '.sdlc/stages/S6',
];

export interface Studio {
  /** Địa chỉ gốc, ví dụ http://127.0.0.1:4685 */
  readonly origin: string;
  /** Địa chỉ có mã khởi động mà `sdlc serve` in ra. */
  readonly bootUrl: string;
  readonly home: string;
  readonly tmp: string;
  /** Cookie phiên đã đổi từ mã khởi động, dùng cho mọi trang của luồng. */
  readonly storageState: Awaited<ReturnType<APIRequestContext['storageState']>>;
  /**
   * Tạo repo git tạm chứa một dự án mẫu (`broken`, `clean` của bộ kiểm truy vết; `sample` qua được
   * cổng 1 và 2) hoặc bản sao repo SDLC-Studio.
   */
  repo(kind: 'broken' | 'clean' | 'sample' | 'self'): string;
  /** Bật hoặc tắt chế độ chạy chậm của `claude` giả. */
  slowClaude(on: boolean): void;
}

function git(cwd: string, args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

/** Bỏ trạng thái dự án SDLC-STUDIO khỏi bản sao repo bằng một commit (không đổi thì thôi). */
function withoutProjectState(dir: string): void {
  let removed = false;
  for (const e of SELF_PROJECT_STATE) {
    if (!existsSync(join(dir, e))) continue;
    rmSync(join(dir, e), { recursive: true, force: true });
    removed = true;
  }
  if (removed) commitAll(dir);
}

function commitAll(dir: string): void {
  git(dir, ['add', '-A']);
  git(dir, [
    '-c',
    'user.name=Kiểm Thử',
    '-c',
    'user.email=thu@example.invalid',
    'commit',
    '-q',
    '-m',
    'TSK-032: dự án mẫu',
  ]);
}

/**
 * Tệp `claude` giả: in luồng JSON của một phiên thành công (TSK-025 dùng cho kiểm tra kết nối). Tệp
 * `slow` trong cùng thư mục làm phiên chạy chậm (`Studio.slowClaude`). Phiên của tác tử review ghi
 * `review.json` rỗng để lần nộp ký được.
 */
function fakeClaude(dir: string): void {
  const js = join(dir, 'fake-claude.mjs');
  writeFileSync(
    js,
    [
      "import { existsSync, writeFileSync } from 'node:fs';",
      'const args = process.argv.slice(2);',
      "if (args.includes('--version')) { console.log('2.1.332 (Claude Code)'); process.exit(0); }",
      // Có tệp `slow` cạnh tệp giả thì phiên chờ 60 giây trước khi trả lời (để kiểm nút Dừng).
      "if (existsSync(new URL('./slow', import.meta.url))) await new Promise((r) => setTimeout(r, 60_000));",
      // Đọc chỉ dẫn từ stdin (tối đa 2 giây); phiên review ghi `review.json` rỗng (không gắn cờ).
      'const input = await new Promise((r) => { let b = ""; const t = setTimeout(() => r(b), 2000); process.stdin.on("data", (d) => { b += d; }); process.stdin.on("end", () => { clearTimeout(t); r(b); }); });',
      "if (/review\\.json/.test(input + args.join(' '))) writeFileSync('review.json', '[]');",
      "const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');",
      "out({ type: 'system', subtype: 'init', model: 'claude-sonnet-5-5', tools: [] });",
      "out({ type: 'assistant', message: { content: [{ type: 'text', text: 'OK' }], usage: { input_tokens: 5, output_tokens: 1 } } });",
      "out({ type: 'result', subtype: 'success', is_error: false, result: 'OK', usage: { input_tokens: 5, output_tokens: 1 }, permission_denials: [] });",
    ].join('\n'),
  );
  if (process.platform === 'win32') {
    writeFileSync(join(dir, 'claude.cmd'), `@echo off\r\n"${process.execPath}" "${js}" %*\r\n`);
  } else {
    const sh = join(dir, 'claude');
    writeFileSync(sh, `#!/bin/sh\nexec "${process.execPath}" "${js}" "$@"\n`);
    chmodSync(sh, 0o755);
  }
}

async function startServer(
  home: string,
  binDir: string,
): Promise<{ proc: ChildProcess; url: string }> {
  const proc = spawn(process.execPath, [CLI, 'serve', '--no-open'], {
    env: {
      ...process.env,
      SDLC_HOME: home,
      PATH: `${binDir}${delimiter}${process.env['PATH'] ?? ''}`,
      ANTHROPIC_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const url = await new Promise<string>((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error(`sdlc serve không khởi động: ${out}`)), 30_000);
    const onData = (b: Buffer) => {
      out += b.toString('utf8');
      const m = /http:\/\/127\.0\.0\.1:\d+\/#token=[A-Za-z0-9_-]+/.exec(out);
      if (m) {
        clearTimeout(timer);
        resolve(m[0]);
      }
    };
    proc.stdout?.on('data', onData);
    proc.stderr?.on('data', onData);
    proc.on('exit', (code) => reject(new Error(`sdlc serve thoát ${code}: ${out}`)));
  });
  return { proc, url };
}

export const test = base.extend<{ csp: string[] }, { studio: Studio; studioName: string }>({
  // Tên máy chủ của tệp kiểm thử. Tệp nào cần máy chủ mới (chưa thiết lập lần đầu) đặt
  // `test.use({ studioName: '<tên>' })`: giá trị khác làm Playwright mở tiến trình chạy mới, nên
  // có `sdlc serve` và thư mục dữ liệu riêng.
  studioName: ['chung', { scope: 'worker', option: true }],
  storageState: async ({ studio }, use) => {
    await use(studio.storageState);
  },
  studio: [
    async ({ playwright, studioName }, use) => {
      const tmp = mkdtempSync(join(tmpdir(), `sdlc e2e ${studioName} `));
      const home = join(tmp, 'home');
      const bin = join(tmp, 'bin');
      mkdirSync(home);
      mkdirSync(bin);
      fakeClaude(bin);
      const { proc, url } = await startServer(home, bin);
      const origin = new URL(url).origin;
      const req = await playwright.request.newContext({ baseURL: origin });
      const exchanged = await req.post('/api/v1/session/exchange', {
        headers: { Origin: origin },
        data: { token: new URL(url).hash.replace('#token=', '') },
      });
      if (exchanged.status() !== 204) throw new Error(`đổi mã khởi động: ${exchanged.status()}`);
      const storageState = await req.storageState();
      await req.dispose();
      let n = 0;
      const studio: Studio = {
        origin,
        bootUrl: url,
        storageState,
        home,
        tmp,
        slowClaude(on) {
          if (on) writeFileSync(join(bin, 'slow'), '');
          else rmSync(join(bin, 'slow'), { force: true });
        },
        repo(kind) {
          n += 1;
          const dir = join(tmp, `repo ${n} ${kind}`);
          if (kind === 'self' && existsSync(join(ROOT, '.git'))) {
            git(tmp, ['clone', '-q', '--no-hardlinks', ROOT, dir]);
            git(dir, ['checkout', '-q', '-B', 'main']);
            withoutProjectState(dir);
          } else if (kind === 'self') {
            // Bản mã nguồn không phải repo git (ví dụ thư mục chép tay trên máy chủ sản phẩm): dựng
            // repo mới từ tài liệu nguồn của dự án.
            mkdirSync(dir);
            git(dir, ['init', '-q', '-b', 'main']);
            for (const e of SELF_ENTRIES) {
              if (existsSync(join(ROOT, e)))
                cpSync(join(ROOT, e), join(dir, e), { recursive: true });
            }
            for (const e of SELF_PROJECT_STATE)
              rmSync(join(dir, e), { recursive: true, force: true });
            commitAll(dir);
          } else {
            mkdirSync(dir);
            git(dir, ['init', '-q', '-b', 'main']);
            const from = kind === 'sample' ? SAMPLE : join(FIXTURES, kind);
            for (const e of readdirSync(from)) {
              cpSync(join(from, e), join(dir, e), { recursive: true });
            }
            commitAll(dir);
          }
          return dir;
        },
      };
      await use(studio);
      proc.kill();
      await new Promise((r) => setTimeout(r, 300));
      rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
    },
    { scope: 'worker' },
  ],
  // Mọi vi phạm CSP trên trang trong một luồng; luồng kết thúc phải không có vi phạm nào.
  csp: async ({ page }, use) => {
    const list: string[] = [];
    await page.exposeFunction('__sdlcCsp', (v: string) => list.push(v));
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        (window as unknown as { __sdlcCsp: (v: string) => void }).__sdlcCsp(
          `${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`,
        );
      });
    });
    page.on('console', (m) => {
      if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) list.push(m.text());
    });
    await use(list);
  },
});

export { expect };

/** Ghi tệp vào repo tạm của luồng rồi commit lên nhánh hiện tại (dữ liệu mẫu do tác tử soạn). */
export function commitFiles(dir: string, files: Record<string, string>, message: string): void {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  git(dir, ['add', '-A']);
  git(dir, [
    '-c',
    'user.name=Kiểm Thử',
    '-c',
    'user.email=thu@example.invalid',
    'commit',
    '-q',
    '-m',
    message,
  ]);
}

/**
 * Nội dung `project.yaml` của dự án trong repo tạm với các cổng trước `gate` không bắt buộc (pha hiện
 * tại lên ít nhất 4), để giai đoạn của `gate` mở mà không cần ký các cổng trước. Ghi vào repo bằng
 * `commitFiles` cùng dữ liệu mẫu.
 */
export function optionalGatesBefore(dir: string, gate: number): Record<string, string> {
  const path = '.sdlc/project/project.yaml';
  const project = parse(readFileSync(join(dir, path), 'utf8')) as {
    currentPhase: number;
    gates: { gate: number; required: boolean }[];
  };
  project.currentPhase = Math.max(project.currentPhase, 4);
  for (const g of project.gates) if (g.gate < gate) g.required = false;
  return { [path]: stringify(project) };
}

/** Gọi API với cookie phiên của trang. */
export async function api(
  page: Page,
  studio: Studio,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH',
  path: string,
  data?: unknown,
): Promise<unknown> {
  const r = await page.request.fetch(`${studio.origin}/api/v1${path}`, {
    method,
    headers: { Origin: studio.origin },
    ...(data === undefined ? {} : { data }),
  });
  const text = await r.text();
  if (r.status() >= 400) throw new Error(`${method} ${path}: ${r.status()} ${text}`);
  return text === '' ? undefined : JSON.parse(text);
}

/** Thiết lập lần đầu (nếu chưa) và đăng ký một dự án bằng API. */
export async function ensureProject(
  page: Page,
  studio: Studio,
  code: string,
  repoPath: string,
): Promise<void> {
  const session = (await api(page, studio, 'GET', '/session')) as { setupDone: boolean };
  if (!session.setupDone) {
    await api(page, studio, 'POST', '/setup', {
      displayName: 'Huy',
      email: 'huy@example.invalid',
      uiLanguage: 'vi',
    });
  }
  // Một tệp test khác trên cùng máy chủ có thể đã tạo dự án này.
  const projects = (await api(page, studio, 'GET', '/projects')) as { code: string }[];
  if (projects.some((p) => p.code === code)) return;
  await api(page, studio, 'POST', '/projects', {
    code,
    name: `Dự án ${code}`,
    repoPath,
    riskLevel: 'medium',
    domainPack: 'default',
    sourceLanguage: 'vi',
  });
  // Làm ấm bộ đệm phân tích: lần đọc tài liệu đầu trên repo lớn có thể quá 30 giây trên máy chậm (máy
  // Windows của buổi test Pha 4), vượt thời hạn yêu cầu của giao diện web.
  await page.request.get(`${studio.origin}/api/v1/projects/${code}/documents`, {
    headers: { Origin: studio.origin },
    timeout: 180_000,
  });
}

/** Lưu kết nối Claude thuê bao (bộ nối giả của fixtures) để tác tử chạy được. */
export async function connectClaude(page: Page, studio: Studio): Promise<void> {
  await api(page, studio, 'PUT', '/connection', {
    mode: 'subscription',
    models: ['claude-haiku-5-5'],
    currency: 'USD',
  });
}

/** Nộp tài liệu của giai đoạn vào cổng từ SCR-06 và đợi kết quả CHK đạt trên SCR-10. */
export async function submitGate(page: Page, studio: Studio, code: string, stage: number) {
  await page.goto(`${studio.origin}/p/${code}/stage/${stage}`);
  await expect(page.locator('main[data-scr="SCR-06"]')).toHaveAttribute('data-state', 'default');
  await page.getByRole('button', { name: 'Nộp vào cổng' }).click();
  await expect(page.locator('main[data-scr="SCR-10"]')).toHaveAttribute('data-state', 'default', {
    timeout: 60_000,
  });
  await expect(page.getByText('Mọi kiểm tra loại Chặn đạt').first()).toBeVisible();
}

/**
 * Ký lần nộp mới nhất của cổng trên SCR-11, sau khi tác tử review (bộ nối giả) chạy xong; cổng cần
 * nhiều vai trò ký thì ký lần lượt từng vai trò cho tới khi cổng Đã ký.
 */
export async function signGate(page: Page, studio: Studio, code: string, gate: number) {
  for (let i = 0; i < 4; i++) {
    await page.goto(`${studio.origin}/p/${code}/gate/${gate}/sign`);
    await expect(page.locator('main[data-scr="SCR-11"]')).toHaveAttribute('data-state', 'default');
    const approve = page.getByRole('button', { name: 'Duyệt', exact: true });
    await expect(approve).toBeEnabled({ timeout: 60_000 });
    const [approved] = await Promise.all([
      page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/approve')),
      approve.click(),
    ]);
    // 201: chữ ký mới; 200: vai trò này đã ký lần nộp đó (máy chủ trả chữ ký cũ, ví dụ trang nạp
    // lại trước khi trạng thái cổng cập nhật). Cả hai đều hợp lệ, vòng lặp kiểm trạng thái cổng.
    expect([200, 201]).toContain(approved.status());
    const gates = (await api(page, studio, 'GET', `/projects/${code}/gates`)) as {
      gate: number;
      status: string;
    }[];
    if (gates.find((g) => g.gate === gate)?.status === 'signed') return;
  }
  throw new Error(`cổng ${gate} chưa Đã ký sau 4 lần ký`);
}

/** Kiểm axe-core trên phần tử gốc của màn hình; trả các vi phạm mức nghiêm trọng và cao. */
export async function axeSerious(page: Page, scr: string): Promise<string[]> {
  const result = await new AxeBuilder({
    page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'],
  })
    .include(`[data-scr="${scr}"]`)
    .analyze();
  return result.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}
