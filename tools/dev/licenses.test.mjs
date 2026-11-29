import { describe, expect, it } from 'vitest';

import { ALLOWED, depsFromLock, isAllowed, renderThirdParty, violations } from './licenses.mjs';

describe('isAllowed', () => {
  it.each([
    ['MIT', true],
    ['GPL-3.0-only', false],
    ['(MIT OR GPL-3.0-only)', true],
    ['(MIT AND GPL-3.0-only)', false],
    ['MIT AND ISC', true],
    ['', false],
    [undefined, false],
  ])('%s → %s', (expr, ok) => {
    expect(isAllowed(expr, ALLOWED)).toBe(ok);
  });
});

const lock = {
  packages: {
    '': { name: 'root' },
    'node_modules/@sdlc-studio/core': { resolved: 'packages/core', link: true },
    'node_modules/commander': { version: '14.0.3', license: 'MIT' },
    'node_modules/argparse': { version: '2.0.1', license: 'Python-2.0', dev: true },
    'node_modules/a/node_modules/argparse': { version: '2.0.1', license: 'Python-2.0', dev: true },
    'node_modules/gpl-lib': { version: '1.0.0', license: 'GPL-3.0-only' },
    'node_modules/py-lib': { version: '1.0.0', license: 'Python-2.0' },
    'node_modules/nolicense': { version: '1.0.0', dev: true },
  },
};

describe('depsFromLock và violations', () => {
  const deps = depsFromLock(lock);

  it('bỏ gói gốc, gói workspace và gộp bản trùng', () => {
    expect(deps.map((d) => d.name)).toEqual([
      'argparse',
      'commander',
      'gpl-lib',
      'nolicense',
      'py-lib',
    ]);
  });

  it('chặn GPL, thiếu giấy phép, và giấy phép chỉ dành cho dev ở thư viện sản phẩm', () => {
    expect(violations(deps).map((d) => d.name)).toEqual(['gpl-lib', 'nolicense', 'py-lib']);
  });

  it('danh mục ghi đủ tên, phiên bản, giấy phép của mọi thư viện', () => {
    const text = renderThirdParty(deps);
    for (const d of deps) {
      expect(text).toContain(`| ${d.name} | ${d.version} | ${d.license} |`);
    }
  });
});
