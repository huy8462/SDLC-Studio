import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { openRepo } from '../../git/index.js';
import { runGate } from '../run.js';
import { buildGateSnapshot } from '../snapshot.js';
import { COR_CHECKS } from './cor.js';
import { readDomainData } from './domain.js';
import { createRegistry } from './registry.js';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

describe('11 CHK-COR trên repo SDLC-Studio (TSK-044)', () => {
  it('gói miền mặc định đọc được; mọi CHK-COR chạy được ở cổng 1 và 2', async () => {
    const domain = await readDomainData(`${ROOT}packs/default`);
    if (!domain.ok) throw new Error(domain.error.code);
    expect(Object.keys(domain.value.templates ?? {})).toEqual([
      'brd@1',
      'srs-overview@1',
      'srs-detail@1',
      'test-plan@1',
      'test-cases@1',
      'uat@1',
      'acceptance@1',
      'infra@1',
      'cicd@1',
      'rollback@1',
      'perf-report@1',
      'sec-report@1',
      'ops@1',
      'release-notes@1',
      'ug@1',
    ]);
    expect(domain.value.vagueWords?.vi?.length).toBeGreaterThan(5);
    expect(domain.value.avoidWords?.length).toBeGreaterThan(0);
    const missing = await readDomainData(`${ROOT}packs/khong-co`);
    expect(!missing.ok && missing.error.code).toBe('SYS-03');

    const repo = await openRepo(ROOT);
    if (!repo.ok) throw new Error(repo.error.code);
    for (const gate of [1, 2]) {
      const snap = await buildGateSnapshot(repo.value, 'HEAD', gate);
      if (!snap.ok) throw new Error(snap.error.code);
      const results = runGate(
        snap.value,
        { gate, currentPhase: 1, domain: domain.value },
        createRegistry(COR_CHECKS),
      );
      expect(results.map((r) => r.check)).toHaveLength(11);
      const crashed = results
        .flatMap((r) => r.violations)
        .filter((v) => v.message.startsWith('CHK không chạy được'));
      expect(crashed).toEqual([]);
      for (const code of ['CHK-COR-01', 'CHK-COR-02', 'CHK-COR-05', 'CHK-COR-08']) {
        expect(results.find((r) => r.check === code)?.outcome).toBe('pass');
      }
    }
  });
});
