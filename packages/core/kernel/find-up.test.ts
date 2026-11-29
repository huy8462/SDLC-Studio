import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { findUp } from './find-up.js';

let root: string;
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('findUp', () => {
  it('tìm được ở cả bố cục repo và bố cục gói npm', () => {
    root = mkdtempSync(join(tmpdir(), 'sdlc-findup-'));
    // Bố cục gói npm: <gói>/node_modules/@sdlc-studio/server/dist/routes/eval.js, <gói>/evals/.
    const mod = join(root, 'node_modules', '@sdlc-studio', 'server', 'dist', 'routes');
    mkdirSync(mod, { recursive: true });
    mkdirSync(join(root, 'evals'));
    writeFileSync(join(root, 'evals', 'suite.yaml'), 'x');
    const url = pathToFileURL(join(mod, 'eval.js'));
    expect(findUp(url, 'evals/suite.yaml')).toBe(join(root, 'evals', 'suite.yaml'));
    expect(findUp(url.href, 'evals/suite.yaml')).toBe(join(root, 'evals', 'suite.yaml'));
    expect(findUp(join(mod, 'eval.js'), 'evals/suite.yaml')).toBe(
      join(root, 'evals', 'suite.yaml'),
    );
    expect(findUp(url, 'khong-co/tep.yaml')).toBeUndefined();
  });
});
