import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { definitionFor, REVIEW_DEFINITION } from '@sdlc-studio/core/agent';
import { createTempRepo, type TempRepo } from '@sdlc-studio/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  CLARIFY_DEFINITION,
  COMPOSE_DEFINITION,
  marketReportCommit,
  RESEARCH_DEFINITION,
  S1_AGENTS,
  S1_SKILLS,
} from '../src/agents.js';
import type { IdeaBrief } from '../src/model.js';
import { formatMarketReview, formatS1File, MARKET_REVIEW_PATH, S1_FILES } from '../src/store.js';

const dir = fileURLToPath(new URL('.', import.meta.url));

describe('skill giai đoạn 1 (TSK-078)', () => {
  it('đủ 4 skill; không chứa tên mô hình hay khóa API', () => {
    const names = readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    expect(names).toEqual([...S1_SKILLS].sort());
    for (const n of names) {
      const text = readFileSync(`${dir}/${n}/SKILL.md`, 'utf8');
      expect(text, n).not.toMatch(/claude-/i);
      expect(text, n).not.toMatch(/api[ _-]?key|khóa api/i);
      expect(text.startsWith('# Skill'), n).toBe(true);
    }
  });

  it('định nghĩa tác tử: chỉ research được dùng web; review cổng 1 thay định nghĩa dùng chung', () => {
    const web = S1_AGENTS.filter((d) => d.allowedTools.some((t) => t.startsWith('Web')));
    expect(web.map((d) => d.agentType)).toEqual(['research']);
    expect(CLARIFY_DEFINITION.writeFiles).toEqual([S1_FILES.questions]);
    expect(RESEARCH_DEFINITION.writeFiles).toContain('docs/BRD/bao-cao-thi-truong.vi.md');
    const registry = [...S1_AGENTS, REVIEW_DEFINITION];
    const review = definitionFor(registry, 1, 'review');
    expect(review?.skill).toContain('CHK-S1-09');
    expect(definitionFor(registry, 2, 'review')).toBe(REVIEW_DEFINITION);
    expect(definitionFor(registry, 2, 'compose')).toBeUndefined();
  });
});

const IDEA: IdeaBrief = {
  problem: 'Quy trình SDLC rời rạc giữa nhiều công cụ',
  users: 'Một người làm sản phẩm phần mềm',
  outcome: 'Tài liệu ký theo cổng, truy vết đầy đủ',
  constraints: 'Chạy trên máy cá nhân',
};

describe('điều kiện trước của tác tử giai đoạn 1 (ERR-S1-01, 02, 05)', () => {
  let t: TempRepo;
  beforeEach(async () => {
    t = await createTempRepo();
  });
  afterEach(() => t.dispose());

  const ctx = async () => ({
    repo: t.repo,
    project: {} as never,
    stage: 1,
    commit: (await t.write({ 'x.txt': `${Date.now()}\n` })) as string,
  });
  const code = async (p: Promise<{ ok: boolean; error?: { code: string } }>) => {
    const r = await p;
    return r.ok ? 'ok' : r.error?.code;
  };

  it('clarify cần phiếu ý tưởng hợp lệ; research cần mọi câu hỏi đã xử lý; compose cần rà soát còn hiệu lực', async () => {
    expect(await code(CLARIFY_DEFINITION.precondition?.(await ctx()) as never)).toBe('ERR-S1-01');
    await t.write({
      [S1_FILES.idea]: formatS1File('idea', IDEA),
      [S1_FILES.questions]: formatS1File('questions', [
        { id: 1, content: 'Ai dùng?', status: 'unanswered' },
      ]),
    });
    const c1 = await ctx();
    expect(await code(CLARIFY_DEFINITION.precondition?.(c1) as never)).toBe('ok');
    expect(await code(RESEARCH_DEFINITION.precondition?.(c1) as never)).toBe('ERR-S1-02');
    expect(await code(COMPOSE_DEFINITION.precondition?.(c1) as never)).toBe('ERR-S1-02');
    const inputs = await CLARIFY_DEFINITION.inputs(c1);
    expect(inputs.ok && inputs.value).toEqual([S1_FILES.idea, S1_FILES.questions]);

    const reportCommit = await t.write({
      [S1_FILES.questions]: formatS1File('questions', [
        { id: 1, content: 'Ai dùng?', status: 'answered', answer: 'Huy' },
      ]),
      'docs/BRD/bao-cao-thi-truong.vi.md': '# Báo cáo\n',
    });
    const c2 = await ctx();
    expect(await code(RESEARCH_DEFINITION.precondition?.(c2) as never)).toBe('ok');
    expect(await code(COMPOSE_DEFINITION.precondition?.(c2) as never)).toBe('ERR-S1-05');
    const rc = await marketReportCommit(t.repo, 'HEAD');
    expect(rc.ok && rc.value).toBe(reportCommit);
    await t.write({
      [MARKET_REVIEW_PATH]: formatMarketReview({
        reviewer: 'huy',
        at: '2026-11-30T08:00:00Z',
        contentCommit: reportCommit,
      }),
    });
    expect(await code(COMPOSE_DEFINITION.precondition?.(await ctx()) as never)).toBe('ok');
    // Báo cáo đổi sau khi rà soát: bản ghi mất hiệu lực.
    await t.write({ 'docs/BRD/bao-cao-thi-truong.vi.md': '# Báo cáo\n\nThêm.\n' });
    expect(await code(COMPOSE_DEFINITION.precondition?.(await ctx()) as never)).toBe('ERR-S1-05');
  });
});
