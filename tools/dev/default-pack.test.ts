// Template của gói miền mặc định (TSK-030, FR-S2-14): `parseDocument` đọc được, và khi đặt vào một
// repo theo đúng thư mục của loại tài liệu thì kiểm tra truy vết báo 0 vi phạm.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parseDocument } from '@sdlc-studio/core/docstore';
import { DEFAULT_SIGN_ROLES, RISK_LEVEL_GATES } from '@sdlc-studio/core/project';
import {
  DEFAULT_SIGN_ROLES as WEB_SIGN_ROLES,
  RISK_LEVEL_GATES as WEB_RISK_LEVEL_GATES,
} from '../../packages/web/src/lib/risk.js';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { checkTrace } from '@sdlc-studio/core/trace';
import { parse as parseYaml } from 'yaml';
import { describe, expect, it } from 'vitest';

const PACK = fileURLToPath(new URL('../../packs/default/', import.meta.url));

interface PackTemplate {
  id: string;
  type: string;
  language: string;
  file: string;
}

const pack = parseYaml(readFileSync(`${PACK}pack.yaml`, 'utf8')) as {
  name: string;
  templates: PackTemplate[];
  riskLevels: unknown;
};

/** Chỗ đặt từng template trong repo thử, theo tên tệp ở DDD-01, DDD-02 mục 2.1. */
const PLACE: Record<string, string> = {
  'brd@1': 'docs/BRD/brd-tong-quan.vi.md',
  'srs-overview@1': 'docs/SRS/srs-tong-quan.vi.md',
  'srs-detail@1': 'docs/SRS/srs-01-mau.vi.md',
  'test-plan@1': 'docs/TEST/ke-hoach-kiem-thu.vi.md',
  'test-cases@1': 'docs/TEST/test-case-mau.vi.md',
  'uat@1': 'docs/TEST/kich-ban-uat.vi.md',
  'acceptance@1': 'docs/TEST/bien-ban-nghiem-thu.vi.md',
  'infra@1': 'docs/RELEASE/ha-tang.vi.md',
  'cicd@1': 'docs/RELEASE/ci-cd.vi.md',
  'rollback@1': 'docs/RELEASE/rollback.vi.md',
  'perf-report@1': 'docs/RELEASE/bao-cao-hieu-nang.vi.md',
  'sec-report@1': 'docs/RELEASE/bao-cao-bao-mat.vi.md',
};

const read = (t: PackTemplate): string => readFileSync(`${PACK}${t.file}`, 'utf8');

describe('gói miền mặc định (TSK-030)', () => {
  it('pack.yaml liệt kê BRD 14 mục, hai template SRS, bốn template TEST, năm template RELEASE, hai template OPS và một template UG', () => {
    expect(pack.name).toBe('default');
    expect(pack.templates.map((t) => t.id)).toEqual([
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
  });

  it('bảng mức rủi ro của gói khớp bảng của lõi (TSK-158, Open item 22)', () => {
    expect(pack.riskLevels).toEqual(RISK_LEVEL_GATES);
    expect(WEB_RISK_LEVEL_GATES).toEqual(RISK_LEVEL_GATES);
    expect(WEB_SIGN_ROLES).toEqual(DEFAULT_SIGN_ROLES);
  });

  it.each(pack.templates)('parseDocument đọc được $id', (t) => {
    const parsed = parseDocument(t.file, new TextEncoder().encode(read(t)));
    expect(parsed.ok, JSON.stringify(!parsed.ok && parsed.error)).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.meta?.template).toBe(t.id);
    expect(parsed.value.meta?.type).toBe(t.type);
  });

  it('BRD có đủ 14 mục đánh số của FR-S1-08', () => {
    const brd = pack.templates.find((t) => t.id === 'brd@1');
    const titles = [...read(brd as PackTemplate).matchAll(/^## (\d+)\. (.+)$/gm)].map((m) => m[2]);
    expect(titles).toEqual([
      'Tóm tắt điều hành',
      'Bối cảnh và vấn đề',
      'Tầm nhìn và mục tiêu kinh doanh',
      'Các bên liên quan',
      'Phạm vi',
      'Quy trình nghiệp vụ tổng quan',
      'Yêu cầu nghiệp vụ',
      'Ràng buộc',
      'Giả định',
      'Rủi ro',
      'Tiêu chí thành công',
      'Thuật ngữ',
      'Điểm mở',
      'Phê duyệt',
    ]);
  });

  it('kiểm tra truy vết trên bộ template báo 0 vi phạm', async () => {
    const t = await createTempRepo();
    try {
      const head = await t.write(
        Object.fromEntries(pack.templates.map((p) => [PLACE[p.id] ?? p.file, read(p)])),
      );
      const report = await checkTrace({ repo: t.repo, commit: head });
      expect(report.ok, JSON.stringify(!report.ok && report.error)).toBe(true);
      if (!report.ok) return;
      expect(report.value.violations).toEqual([]);
    } finally {
      t.dispose();
    }
  });
});
