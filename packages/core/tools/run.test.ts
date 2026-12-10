import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { parseToolsFile, type ToolConfig } from './model.js';
import { readCoverageSummary } from './results.js';
import { runTool, toolEnv } from './run.js';

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function repo(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'sdlc tools '));
  dirs.push(root);
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    writeFileSync(path.join(root, p), text);
  }
  return root;
}

const NODE = process.execPath;
const config = (over: Partial<ToolConfig>): ToolConfig => ({
  checkType: 'build',
  command: [NODE, '-e', ''],
  cwd: '.',
  timeoutSeconds: 30,
  resultMode: 'exit_code',
  ...over,
});

/** Tiến trình còn chạy; tiến trình đã dừng mà chưa được thu dọn (zombie, Linux) tính là đã dừng. */
const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  try {
    return !/^\d+ \(.*\) Z/.test(readFileSync(`/proc/${pid}/stat`, 'utf8'));
  } catch {
    return true;
  }
};

describe('tools.run (API-09; TSK-118)', () => {
  it('tham số có dấu cách, dấu nháy, &, | truyền nguyên vẹn; {ref}, {report} được thay', async () => {
    const root = repo({
      'echo.mjs':
        "import { writeFileSync } from 'node:fs';\nconst [out, ...rest] = process.argv.slice(2);\nwriteFileSync(out, JSON.stringify(rest));\n",
    });
    const args = ['a b', '"q"', "it's", 'x&y', 'p|q', '%PATH%', '$HOME', ''];
    const r = await runTool(
      config({
        checkType: 'api_contract',
        command: [NODE, 'echo.mjs', '{report}', ...args, 'ref={ref}'],
        resultMode: 'json_map',
        reportPath: 'out/args.json',
      }),
      { root, ref: 'abc123' },
    );
    expect(r.outcome).toBe('fail');
    expect(r.findings.map((f) => f.description)).toEqual([...args, 'ref=abc123']);
    expect(r.reportPath).toBe(path.join(root, 'out/args.json'));
    expect(r.tool).toBe(path.basename(NODE).replace(/\.exe$/i, ''));
    expect(r.via).toBe('direct');
  });

  it('mã thoát: 0 đạt, khác 0 không đạt; lệnh không có là not_run', async () => {
    const root = repo();
    expect((await runTool(config({}), { root })).outcome).toBe('pass');
    const failed = await runTool(config({ command: [NODE, '-e', 'process.exit(3)'] }), { root });
    expect([failed.outcome, failed.exitCode]).toEqual(['fail', 3]);
    const claude = await runTool(config({ command: ['C:\\npm\\claude.cmd', '-p', 'x'] }), { root });
    expect(claude.reason).toBe('không chạy Claude Code như một công cụ kiểm tra');
    const missing = await runTool(config({ command: ['khong-co-lenh-nay-xyz'] }), { root });
    expect([missing.outcome, missing.reason]).toEqual([
      'not_run',
      'Không tìm thấy lệnh khong-co-lenh-nay-xyz',
    ]);
  });

  it('quá thời gian chờ thì cả cây dừng và kết quả not_run', async () => {
    const root = repo({
      'tree.mjs': [
        "import { spawn } from 'node:child_process';",
        "import { writeFileSync } from 'node:fs';",
        "const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });",
        "writeFileSync('child.pid', String(child.pid));",
        'setInterval(() => {}, 1000);',
      ].join('\n'),
    });
    const r = await runTool(config({ command: [NODE, 'tree.mjs'], timeoutSeconds: 1 }), { root });
    expect(r.outcome).toBe('not_run');
    expect(r.reason).toBe('Quá thời gian chờ 1 giây');
    const pid = Number(readFileSync(path.join(root, 'child.pid'), 'utf8'));
    await new Promise((res) => setTimeout(res, 200));
    expect(alive(pid)).toBe(false);
  });

  it('cwd hoặc báo cáo thoát khỏi repo bị từ chối, kể cả qua liên kết tượng trưng', async () => {
    const root = repo({ 'sub/.keep': '' });
    const outside = mkdtempSync(path.join(tmpdir(), 'sdlc ngoai '));
    dirs.push(outside);
    symlinkSync(outside, path.join(root, 'link'));
    expect((await runTool(config({ cwd: '../' }), { root })).reason).toBe(
      'cwd phải là đường dẫn tương đối nằm trong repo',
    );
    expect((await runTool(config({ cwd: 'link' }), { root })).outcome).toBe('not_run');
    expect((await runTool(config({ cwd: 'sub' }), { root })).outcome).toBe('pass');
    const viaLink = await runTool(
      config({ command: [NODE, '-e', ''], resultMode: 'sarif', reportPath: 'link/r.sarif' }),
      { root },
    );
    expect(viaLink.reason).toBe('Thư mục của tệp báo cáo nằm ngoài repo');
    expect(existsSync(path.join(outside, 'r.sarif'))).toBe(false);
  });

  it('môi trường theo danh sách cho phép; node_modules/.bin đứng đầu PATH', async () => {
    const root = repo({
      'env.mjs':
        "import { writeFileSync } from 'node:fs';\nwriteFileSync(process.argv[2], JSON.stringify(Object.keys(process.env).map((k) => ({ description: k + '=' + (k === 'PATH' ? process.env[k].split(':')[0] : '') }))));\n",
    });
    // Phần chạy thật giả lập máy Linux (PATH dạng /usr/bin, dấu phân cách ':'), chỉ chạy được trên
    // máy không phải Windows; trên Windows chỉ kiểm toolEnv (test Windows Pha 3).
    if (process.platform !== 'win32') {
      const r = await runTool(
        config({
          command: [NODE, 'env.mjs', '{report}'],
          resultMode: 'json_map',
          reportPath: 'env.json',
        }),
        {
          root,
          env: { PATH: '/usr/bin', ANTHROPIC_API_KEY: 'sk-bi-mat', HOME: '/home/x' },
          platform: 'linux',
        },
      );
      const vars = r.findings.map((f) => f.description).sort();
      expect(vars).toContain(`PATH=${path.join(root, 'node_modules', '.bin')}`);
      expect(vars).toContain('CI=');
      expect(vars.some((v) => v.startsWith('ANTHROPIC_API_KEY'))).toBe(false);
    }
    expect(
      toolEnv({ Path: 'C:\\x', SystemRoot: 'C:\\Windows', SECRET: 's' }, ['C:\\r\\.bin'], 'win32'),
    ).toEqual({
      Path: 'C:\\r\\.bin;C:\\x',
      SystemRoot: 'C:\\Windows',
      CI: '1',
      NO_COLOR: '1',
      FORCE_COLOR: '0',
      PYTHONUTF8: '1',
    });
  });

  it('SARIF qua tệp báo cáo; báo cáo cũ bị xóa trước khi chạy', async () => {
    const sarif = readFileSync(new URL('./__fixtures__/eslint.sarif', import.meta.url), 'utf8');
    const root = repo({ 'fixture.sarif': sarif, 'reports/lint.sarif': '{"runs":[]}' });
    const copy = [
      NODE,
      '-e',
      "require('fs').copyFileSync('fixture.sarif', process.argv[1])",
      '{report}',
    ];
    const r = await runTool(
      config({
        checkType: 'lint',
        command: copy,
        resultMode: 'sarif',
        reportPath: 'reports/lint.sarif',
      }),
      { root },
    );
    expect(r.outcome).toBe('pass');
    expect(r.findings).toHaveLength(1);
    const stale = await runTool(
      config({
        checkType: 'lint',
        command: [NODE, '-e', ''],
        resultMode: 'sarif',
        reportPath: 'reports/lint.sarif',
      }),
      { root },
    );
    expect(stale.outcome).toBe('fail');
    expect(stale.findings[0]?.description).toContain('không ghi tệp báo cáo');
  });

  it('tỷ lệ phủ dòng đọc từ coverageReport (json-summary); tệp cũ bị xóa trước khi chạy (TSK-151)', async () => {
    const summary = readFileSync(
      new URL('./__fixtures__/coverage-summary.json', import.meta.url),
      'utf8',
    );
    const root = repo({ 'fixture.json': summary, 'coverage/coverage-summary.json': '{}' });
    const write = [
      NODE,
      '-e',
      "require('fs').copyFileSync('fixture.json', 'coverage/coverage-summary.json')",
    ];
    const r = await runTool(
      config({
        checkType: 'unit_test',
        command: write,
        coverageReport: 'coverage/coverage-summary.json',
      }),
      { root },
    );
    expect([r.outcome, r.coveragePercent]).toEqual(['pass', 83.5]);
    const none = await runTool(
      config({
        checkType: 'unit_test',
        command: [NODE, '-e', ''],
        coverageReport: 'coverage/coverage-summary.json',
      }),
      { root },
    );
    expect(none.coveragePercent).toBeUndefined();
    expect(existsSync(path.join(root, 'coverage/coverage-summary.json'))).toBe(false);
    expect(readCoverageSummary('{"total":{"lines":{"pct":"x"}}}')).toBeUndefined();
    expect(readCoverageSummary('không phải JSON')).toBeUndefined();
    expect(readCoverageSummary('{"total":{"lines":{"pct":66.666}}}')).toBe(66.7);
  });

  it('tools.yaml: lược đồ, cwd thoát khỏi repo, thiếu reportPath là ERR-TRC-01', () => {
    expect(parseToolsFile(undefined)).toEqual({ ok: true, value: { tools: [] } });
    const ok = parseToolsFile(
      'tools:\n  - checkType: lint\n    command: [npx, eslint, ., --format, sarif, -o, "{report}"]\n    cwd: .\n    timeoutSeconds: 600\n    resultMode: sarif\n    reportPath: .sdlc/tmp/lint.sarif\n',
    );
    expect(ok.ok).toBe(true);
    const escape = parseToolsFile(
      'tools:\n  - checkType: build\n    command: [npm, run, build]\n    cwd: ../khac\n    timeoutSeconds: 60\n    resultMode: exit_code\n',
    );
    expect(escape.ok || escape.error.params).toEqual({
      file: '.sdlc/project/tools.yaml',
      path: '/tools/0/cwd',
      reason: 'cwd phải là đường dẫn tương đối nằm trong repo',
    });
    const noReport = parseToolsFile(
      'tools:\n  - checkType: lint\n    command: [eslint]\n    cwd: .\n    timeoutSeconds: 60\n    resultMode: sarif\n',
    );
    expect(noReport.ok || noReport.error.params['path']).toBe('/tools/0/reportPath');
    // `{report}` trong lệnh: báo cáo ghi vào thư mục tạm, không cần reportPath.
    const temp = parseToolsFile(
      'tools:\n  - checkType: unit_test\n    command: [vitest, run, --reporter=junit, "--outputFile={report}"]\n    cwd: .\n    timeoutSeconds: 60\n    resultMode: junit\n',
    );
    expect(temp.ok).toBe(true);
  });
});
