import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { createProgram, readVersion } from './program.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  version: string;
};

function runVersion(flag: string): string {
  let out = '';
  const program = createProgram()
    .exitOverride()
    .configureOutput({ writeOut: (s) => (out += s) });
  expect(() => program.parse(['node', 'sdlc', flag])).toThrow(
    expect.objectContaining({ code: 'commander.version' }) as Error,
  );
  return out.trim();
}

describe('sdlc --version', () => {
  it('đọc đúng số phiên bản trong package.json của gói cli', () => {
    expect(readVersion()).toBe(pkg.version);
  });

  it.each(['--version', '-v'])('%s in đúng số phiên bản', (flag) => {
    expect(runVersion(flag)).toBe(pkg.version);
  });
});
