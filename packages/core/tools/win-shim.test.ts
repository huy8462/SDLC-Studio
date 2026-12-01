import { describe, expect, it } from 'vitest';

import {
  commandFor,
  escapeCmdArgument,
  findExecutable,
  resolveCommand,
  shimScript,
  type ResolveDeps,
} from './win-shim.js';

const VITEST_CMD = `@ECHO off
GOTO start
:find_dp0
SET dp0=%~dp0
EXIT /b
:start
SETLOCAL
CALL :find_dp0

IF EXIST "%dp0%\\node.exe" (
  SET "_prog=%dp0%\\node.exe"
) ELSE (
  SET "_prog=node"
  SET PATHEXT=%PATHEXT:;.JS;=;%
)

endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\..\\vitest\\vitest.mjs" %*
`;

const NPM_CMD = `:: Created by npm, please don't edit manually.
@ECHO OFF

SETLOCAL

SET "NODE_EXE=%~dp0\\node.exe"
IF NOT EXIST "%NODE_EXE%" (
  SET "NODE_EXE=node"
)

SET "NPM_PREFIX_JS=%~dp0\\node_modules\\npm\\bin\\npm-prefix.js"
SET "NPM_CLI_JS=%~dp0\\node_modules\\npm\\bin\\npm-cli.js"
FOR /F "delims=" %%F IN ('CALL "%NODE_EXE%" "%NPM_PREFIX_JS%"') DO (
  SET "NPM_PREFIX_NPM_CLI_JS=%%F\\node_modules\\npm\\bin\\npm-cli.js"
)
IF EXIST "%NPM_PREFIX_NPM_CLI_JS%" (
  SET "NPM_CLI_JS=%NPM_PREFIX_NPM_CLI_JS%"
)

"%NODE_EXE%" "%NPM_CLI_JS%" %*
`;

const FILES: Record<string, string> = {
  'C:\\repo\\node_modules\\.bin\\vitest.cmd': VITEST_CMD,
  'C:\\repo\\node_modules\\.bin\\vitest': '#!/bin/sh',
  'C:\\Program Files\\nodejs\\npm.cmd': NPM_CMD,
  'C:\\Program Files\\nodejs\\node.exe': '',
  'C:\\tools\\semgrep.exe': '',
  'C:\\tools\\legacy.bat': '@echo off\r\nperl legacy.pl %*\r\n',
};

const win = (over: Partial<ResolveDeps> = {}): ResolveDeps => ({
  platform: 'win32',
  cwd: 'C:\\repo',
  dirs: ['C:\\repo\\node_modules\\.bin', 'C:\\Program Files\\nodejs', 'C:\\tools'],
  pathExt: '.COM;.EXE;.BAT;.CMD',
  exists: (f) => f in FILES,
  readText: (f) => FILES[f],
  nodePath: 'C:\\Program Files\\nodejs\\node.exe',
  comspec: 'C:\\Windows\\system32\\cmd.exe',
  ...over,
});

describe('chạy lệnh công cụ trên Windows không qua chuỗi lệnh ghép (TSK-118)', () => {
  it('tìm theo PATHEXT, bỏ tệp không có phần mở rộng (lớp vỏ sh của npm)', () => {
    expect(findExecutable('vitest', win())).toBe('C:\\repo\\node_modules\\.bin\\vitest.cmd');
    expect(findExecutable('semgrep', win())).toBe('C:\\tools\\semgrep.exe');
    expect(findExecutable('semgrep.exe', win())).toBe('C:\\tools\\semgrep.exe');
    expect(findExecutable('khong-co', win())).toBeUndefined();
    expect(
      findExecutable('vitest', {
        ...win(),
        platform: 'linux',
        dirs: ['/repo/node_modules/.bin'],
        exists: (f) => f === '/repo/node_modules/.bin/vitest',
      }),
    ).toBe('/repo/node_modules/.bin/vitest');
  });

  it('lớp vỏ cmd-shim và npm.cmd chạy bằng node với tệp js, tham số giữ nguyên', () => {
    expect(shimScript(VITEST_CMD, 'C:\\repo\\node_modules\\.bin\\vitest.cmd')).toBe(
      'C:\\repo\\node_modules\\vitest\\vitest.mjs',
    );
    expect(shimScript(NPM_CMD, 'C:\\Program Files\\nodejs\\npm.cmd')).toBe(
      'C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js',
    );
    const args = ['run', '--reporter=junit', 'a b', 'x&y', 'p|q', '"q"'];
    expect(resolveCommand(['vitest', ...args], win())).toEqual({
      file: 'C:\\Program Files\\nodejs\\node.exe',
      args: ['C:\\repo\\node_modules\\vitest\\vitest.mjs', ...args],
      via: 'node',
    });
    expect(resolveCommand(['npm', 'run', 'build'], win())).toMatchObject({
      via: 'node',
      args: ['C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js', 'run', 'build'],
    });
    expect(resolveCommand(['semgrep', '--sarif'], win())).toEqual({
      file: 'C:\\tools\\semgrep.exe',
      args: ['--sarif'],
      via: 'direct',
    });
  });

  it('lớp vỏ không phải của npm: cmd.exe /d /s /c với từng phần được thoát', () => {
    const r = commandFor('C:\\tools\\legacy.bat', ['a b', 'x&y', 'p|q', '"q"', '100%'], win());
    expect(r).toEqual({
      file: 'C:\\Windows\\system32\\cmd.exe',
      args: [
        '/d',
        '/s',
        '/c',
        '"C:\\tools\\legacy.bat ^"a^ b^" ^"x^&y^" ^"p^|q^" ^"\\^"q\\^"^" ^"100^%^""',
      ],
      via: 'cmd',
      verbatim: true,
    });
  });

  it('thoát tham số theo CommandLineToArgvW rồi theo cmd.exe', () => {
    expect(escapeCmdArgument('a b')).toBe('^"a^ b^"');
    expect(escapeCmdArgument('a\\"b')).toBe('^"a\\\\\\^"b^"');
    expect(escapeCmdArgument('dir\\')).toBe('^"dir\\\\^"');
    expect(escapeCmdArgument('x&y', true)).toBe('^^^"x^^^&y^^^"');
    expect(escapeCmdArgument('')).toBe('^"^"');
  });

  it('macOS, Linux: chạy thẳng mọi tệp', () => {
    expect(
      commandFor('/repo/node_modules/.bin/vitest', ['x&y'], { ...win(), platform: 'linux' }),
    ).toEqual({
      file: '/repo/node_modules/.bin/vitest',
      args: ['x&y'],
      via: 'direct',
    });
  });
});
