import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { openRepo } from '@sdlc-studio/core/git';
import { parseYamlValue } from '@sdlc-studio/core/kernel';
import { createTempRepo } from '@sdlc-studio/core/testing';
import { describe, expect, it } from 'vitest';

import {
  A11Y_VIOLATION_SCHEMA,
  APPROVAL_SCHEMA,
  DESIGN_COMMENT_SCHEMA,
  DESIGN_TOKENS_SCHEMA,
  designFile,
  designTokensView,
  FIELDS,
  FLOW_EDGE_SCHEMA,
  isSevere,
  nextCommentId,
  SCREEN_DESIGN_SCHEMA,
  SCREEN_FLOW_SCHEMA,
  SCREENSHOT_SCHEMA,
  screenshotFile,
  tokenEntries,
  validateComment,
  validateDesignTokens,
  type A11yViolation,
  type DesignComment,
  type DesignTokensFile,
  type ScreenDesign,
  type ScreenFlow,
  type Screenshot,
} from './model.js';
import {
  a11yReport,
  a11yReportFile,
  a11yReportPath,
  EMPTY_S4_DATA,
  flowCheckFile,
  formatApproval,
  formatComments,
  formatFlows,
  formatScreens,
  formatScreenshotIndex,
  formatTokens,
  isTokensApproved,
  quoteCommits,
  readPrototypeTexts,
  readS4Data,
  readScreenshotImage,
  S4_FILES,
  s4DataFrom,
  s4DataFromSnapshot,
  s4File,
  screenshotCachePath,
  screenshotImageFile,
  tokensHash,
  UIUX_DIR,
} from './store.js';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

const spec = parseYamlValue(readFileSync(join(ROOT, 'docs/DDD/api/openapi.yaml'), 'utf8'));
const schemas = (spec.ok ? spec.value : {}) as {
  components: {
    schemas: Record<
      string,
      { properties: Record<string, { type?: string; enum?: string[] }>; required?: string[] }
    >;
  };
};

/** Mọi tệp dưới một thư mục của repo SDLC-Studio, theo đường dẫn từ gốc repo. */
function walk(dir: string): string[] {
  const abs = join(ROOT, dir);
  return readdirSync(abs, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => relative(ROOT, join(d.parentPath, d.name)).split('\\').join('/'));
}

const TOKENS: DesignTokensFile = {
  color: {
    primary: { '6': { $value: '#13699b', $type: 'color' } },
    body: { $value: '{color.primary.6}', $type: 'color' },
  },
  typography: { 'font-size': { md: { $value: '1rem', $type: 'dimension' } } },
  spacing: { md: { $value: '1rem', $type: 'dimension' } },
  components: [{ name: 'Button', description: 'Nút' }, 'Badge'],
};

const FLOW: ScreenFlow = {
  uc: 'UC-14.1',
  name: 'Soạn và duyệt bộ quy chuẩn giao diện',
  nodes: ['SCR-06', 'SCR-47'],
  edges: [{ from: 'SCR-06', to: 'SCR-47', action: 'Mở bộ quy chuẩn' }],
};

const SCREEN: ScreenDesign = {
  scr: 'SCR-47',
  state: 'default',
  file: 'prototype/SCR-47/default.html',
  fields: ['Tệp nhận diện'],
  noDataLoad: false,
};

const SHOT: Screenshot = {
  scr: 'SCR-47',
  state: 'default',
  viewport: 'may-tinh',
  commit: '0123456',
  file: 'SCR-47/default@may-tinh.png',
  takenAt: '2026-11-29T01:51:54.674Z',
};

const VIOLATION: A11yViolation = {
  scr: 'SCR-47',
  state: 'error',
  rule: 'color-contrast',
  impact: 'serious',
  element: '.badge',
  commit: '0123456',
};

const COMMENT: DesignComment = {
  id: 1,
  scr: 'SCR-47',
  content: 'Nút duyệt nên ở bên phải',
  author: 'nguyen.van.a',
  at: '2026-11-29T02:00:00Z',
  status: 'wont_fix',
  wontFixReason: 'Theo quy ước nhóm nút',
};

describe('lược đồ thực thể giai đoạn 4 khớp openapi.yaml (TSK-098)', () => {
  it.each([
    ['DesignTokens', DESIGN_TOKENS_SCHEMA],
    ['TokensApproval', APPROVAL_SCHEMA],
    ['ScreenFlow', SCREEN_FLOW_SCHEMA],
    ['FlowEdge', FLOW_EDGE_SCHEMA],
    ['ScreenDesign', SCREEN_DESIGN_SCHEMA],
    ['Screenshot', SCREENSHOT_SCHEMA],
    ['A11yViolation', A11Y_VIOLATION_SCHEMA],
    ['DesignComment', DESIGN_COMMENT_SCHEMA],
  ] as const)('%s', (name, ours) => {
    const theirs = schemas.components.schemas[name];
    expect(theirs, name).toBeDefined();
    const props = Object.keys(theirs?.properties ?? {});
    expect([...FIELDS[name]]).toEqual(props);
    expect(Object.keys(ours.properties)).toEqual(props);
    expect([...ours.required].sort()).toEqual([...(theirs?.required ?? [])].sort());
    for (const [p, def] of Object.entries(theirs?.properties ?? {})) {
      const mine = (ours.properties as Record<string, { enum?: readonly string[] }>)[p];
      if (def.enum) expect([...(mine?.enum ?? [])], `${name}.${p}`).toEqual(def.enum);
    }
  });

  it('khung nhìn DesignTokens của API từ tokens.json', () => {
    const view = designTokensView(TOKENS);
    expect(view.components).toEqual(['Button', 'Badge']);
    expect(view.colors).toBe(TOKENS.color);
    expect(validateDesignTokens(view).ok).toBe(true);
    expect(tokenEntries(TOKENS).map((e) => e.name)).toEqual([
      'color-primary-6',
      'color-body',
      'font-size-md',
      'spacing-md',
    ]);
  });

  it('nhận xét: độ dài nội dung, lý do không sửa, mã CR', () => {
    expect(validateComment(COMMENT).ok).toBe(true);
    expect(validateComment({ ...COMMENT, content: 'abcd' }).ok).toBe(false);
    expect(validateComment({ ...COMMENT, content: 'x'.repeat(2001) }).ok).toBe(false);
    expect(validateComment({ ...COMMENT, wontFixReason: undefined }).ok).toBe(false);
    expect(validateComment({ ...COMMENT, wontFixReason: 'x'.repeat(1001) }).ok).toBe(false);
    expect(validateComment({ ...COMMENT, status: 'to_cr', wontFixReason: undefined }).ok).toBe(
      false,
    );
    expect(
      validateComment({ ...COMMENT, status: 'to_cr', wontFixReason: undefined, crCode: 'CR-04' })
        .ok,
    ).toBe(true);
    expect(nextCommentId([])).toBe(1);
    expect(nextCommentId([{ id: 3 }, { id: 1 }])).toBe(4);
  });

  it('mức nghiêm trọng theo BR-S4-24', () => {
    expect(['minor', 'moderate', 'serious', 'critical'].map((i) => isSevere(i as never))).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });
});

describe('đọc dữ liệu UI/UX của SDLC-Studio (TSK-098)', () => {
  const paths = [...walk(UIUX_DIR), ...walk('.sdlc/stages/S4')];
  const texts = new Map(
    paths
      .filter((p) => /\.(json|ya?ml)$/.test(p))
      .map((p) => [p, readFileSync(join(ROOT, p), 'utf8')] as const),
  );
  const read = s4DataFrom(texts, paths);
  if (!read.ok) throw new Error(JSON.stringify(read.error));
  const data = read.value;

  it('đủ 77 SCR, mỗi thiết kế có tệp trong prototype', () => {
    const scrs = new Set(data.screens.map((s) => s.scr));
    expect(scrs.size).toBe(77);
    expect(data.screens.length).toBeGreaterThanOrEqual(77 * 2);
    const files = new Set(data.prototypeFiles);
    for (const s of data.screens) {
      expect(files.has(s.file), s.file).toBe(true);
      expect(s.file).toBe(designFile(s.scr, s.state));
    }
    expect(data.screens.filter((s) => s.state === 'default')).toHaveLength(77);
  });

  it('luồng màn hình: mỗi UC một luồng, nút là SCR có thiết kế', () => {
    expect(data.flows.length).toBeGreaterThanOrEqual(67);
    const scrs = new Set(data.screens.map((s) => s.scr));
    for (const f of data.flows) for (const n of f.nodes) expect(scrs.has(n), n).toBe(true);
  });

  it('bộ quy chuẩn: ba nhóm bắt buộc, thành phần dùng lại, tên khớp tokens.css', () => {
    const tokens = data.tokens;
    if (!tokens) throw new Error('thiếu tokens.json');
    const view = designTokensView(tokens);
    expect(view.components.length).toBeGreaterThan(0);
    expect(validateDesignTokens(view).ok).toBe(true);
    expect(data.tokensHash).toBe(tokensHash(texts.get(S4_FILES.tokens) ?? ''));
    expect(formatTokens(tokens)).toBe(texts.get(S4_FILES.tokens));
    const css = readFileSync(join(ROOT, 'docs/UIUX/prototype/assets/tokens.css'), 'utf8');
    const vars = [...css.matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]);
    expect(tokenEntries(tokens).map((e) => e.name)).toEqual(vars);
  });

  it('ảnh chụp và kết quả khả năng truy cập của tools/uiux', () => {
    expect(data.viewports.map((v) => v.name)).toEqual(['may-tinh', 'dien-thoai']);
    expect(data.screenshots.length).toBe(77 * 2);
    const images = new Set(data.screenshotImages);
    for (const s of data.screenshots) {
      expect(images.has(s.file), s.file).toBe(true);
      expect(s.file).toBe(screenshotFile(s.scr, s.state ?? '', s.viewport));
    }
    expect(data.a11yReports.length).toBeGreaterThan(0);
    expect(data.a11yReports[0]?.commit).toMatch(/^[0-9a-f]{7,40}$/);
    expect(data.flowChecks[0]?.flows.length).toBe(data.flows.length);
  });

  it('đọc tại HEAD của repo SDLC-Studio', async () => {
    const repo = await openRepo(ROOT);
    if (!repo.ok) throw new Error('không mở được repo');
    const at = await readS4Data(repo.value, 'HEAD');
    if (!at.ok) throw new Error(JSON.stringify(at.error));
    expect(new Set(at.value.data.screens.map((s) => s.scr)).size).toBe(77);
    expect(at.value.data.flows.length).toBeGreaterThanOrEqual(67);
    expect(at.value.blobs.tokens).toMatch(/^[0-9a-f]{40}$/);
    const html = await readPrototypeTexts(repo.value, 'HEAD', ['prototype/SCR-01/default.html']);
    expect(html.ok && html.value.get('prototype/SCR-01/default.html')).toMatch(/data-scr="SCR-01"/);
  });
});

describe('đọc ghi dữ liệu giai đoạn 4 (TSK-098)', () => {
  it('chưa có tệp nào: danh sách rỗng, chưa có bộ quy chuẩn', () => {
    expect(s4DataFrom(new Map())).toEqual({ ok: true, value: EMPTY_S4_DATA });
  });

  it('ghi rồi đọc lại tại commit và từ ảnh chụp của cổng giữ nguyên dữ liệu', async () => {
    const t = await createTempRepo();
    try {
      const tokensText = formatTokens(TOKENS);
      const approval = {
        approvedBy: 'tran.thi.b',
        approvedAt: '2026-11-29T03:00:00Z',
        tokensHash: tokensHash(tokensText),
      };
      const report = a11yReport('0123456', '2026-11-29T01:51:54.674Z', [VIOLATION], 1);
      const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 255]);
      const files = [
        s4File('tokens', tokensText),
        s4File('flows', formatFlows([FLOW])),
        s4File('screens', formatScreens([SCREEN])),
        s4File('approval', formatApproval(approval)),
        s4File('comments', formatComments([COMMENT])),
        s4File(
          'screenshots',
          formatScreenshotIndex({
            viewports: [{ name: 'may-tinh', label: 'Máy tính', width: 1440, height: 900 }],
            screenshots: [SHOT, { ...SHOT, highlight: { x: 1, y: 2, width: 3, height: 4 } }].map(
              (s, i) => (i === 0 ? s : { ...s, file: 'SCR-47/khac.png' }),
            ),
          }),
        ),
        screenshotImageFile(SHOT.file, png),
        a11yReportFile(report),
        flowCheckFile({
          checkedAt: '2026-11-29T01:51:54.674Z',
          commit: '0123456',
          flows: [{ uc: 'UC-14.1', steps: 1, pass: true }],
        }),
        { path: 'docs/UIUX/prototype/SCR-47/default.html', content: '<main data-scr="SCR-47">' },
      ];
      const done = await t.commit({ files });
      if (!done.ok) throw new Error(JSON.stringify(done.error));
      const head = done.value.commit;
      const read = await readS4Data(t.repo, head);
      if (!read.ok) throw new Error(JSON.stringify(read.error));
      const d = read.value.data;
      expect(d.tokens).toEqual(TOKENS);
      expect(d.approval).toEqual(approval);
      expect(d.tokensApproved).toBe(true);
      expect(d.flows).toEqual([FLOW]);
      expect(d.screens).toEqual([SCREEN]);
      expect(d.comments).toEqual([COMMENT]);
      expect(d.screenshots[0]).toEqual(SHOT);
      expect(d.screenshots[1]?.highlight).toEqual({ x: 1, y: 2, width: 3, height: 4 });
      expect(d.screenshotImages).toEqual([SHOT.file]);
      expect(d.prototypeFiles).toEqual(['prototype/SCR-47/default.html']);
      expect(d.a11yReports).toEqual([report]);
      expect(report.summary).toEqual({ critical: 0, serious: 1, moderate: 0, minor: 0 });
      expect(d.flowChecks[0]?.commit).toBe('0123456');
      expect(Object.keys(read.value.blobs).sort()).toEqual(Object.keys(S4_FILES).sort());
      const img = await readScreenshotImage(t.repo, head, SHOT.file);
      expect(img.ok && [...img.value]).toEqual([...png]);

      // Ảnh chụp của cổng: tệp docs/UIUX lấy từ texts, bản ghi .sdlc đọc tại commit.
      const changed = { ...TOKENS, components: ['Badge'] };
      const snap = await s4DataFromSnapshot({
        repo: t.repo,
        commit: head,
        texts: new Map([[S4_FILES.tokens, formatTokens(changed)]]),
      });
      if (!snap.ok) throw new Error(JSON.stringify(snap.error));
      expect(snap.value.data.tokens?.components).toEqual(['Badge']);
      expect(snap.value.data.tokensApproved).toBe(false);
      expect(snap.value.data.comments).toEqual([COMMENT]);
    } finally {
      t.dispose();
    }
  });

  it('bộ quy chuẩn về chờ duyệt khi tokens.json đổi sau khi duyệt', () => {
    const text = formatTokens(TOKENS);
    const approval = { approvedBy: 'a', approvedAt: '2026-11-29T03:00:00Z', tokensHash: '' };
    expect(isTokensApproved(undefined, text)).toBe(false);
    expect(isTokensApproved({ ...approval, tokensHash: tokensHash(text) }, text)).toBe(true);
    expect(isTokensApproved({ ...approval, tokensHash: tokensHash(text) }, text + ' ')).toBe(false);
  });

  it('mã commit chỉ gồm chữ số không mất số 0 ở đầu', () => {
    expect(quoteCommits('commit: 0123456\n- {scr: SCR-01, commit: 9246230, file: a.png}')).toBe(
      'commit: "0123456"\n- {scr: SCR-01, commit: "9246230", file: a.png}',
    );
    const r = s4DataFrom(
      new Map([
        [
          a11yReportPath('0123456abc'),
          'checkedAt: "2026-11-29T01:51:54Z"\ncommit: 0123456\nviolations: []\n',
        ],
      ]),
    );
    expect(r.ok && r.value.a11yReports[0]?.commit).toBe('0123456');
  });

  it.each([
    ['tokens.json không phải JSON', S4_FILES.tokens, '{', undefined],
    [
      'thiếu nhóm spacing',
      S4_FILES.tokens,
      JSON.stringify({ color: {}, typography: {}, components: [] }),
      undefined,
    ],
    [
      'mục có $value lại có nút con',
      S4_FILES.tokens,
      formatTokens({ ...TOKENS, spacing: { md: { $value: '1rem', sm: { $value: '1px' } } } }),
      undefined,
    ],
    [
      'cạnh có nút ngoài nodes',
      S4_FILES.flows,
      formatFlows([{ ...FLOW, nodes: ['SCR-06'] }]),
      /không thuộc nodes/,
    ],
    ['UC có hai luồng', S4_FILES.flows, formatFlows([FLOW, FLOW]), /lặp lại/],
    ['cặp (SCR, trạng thái) lặp lại', S4_FILES.screens, formatScreens([SCREEN, SCREEN]), /lặp lại/],
    [
      'không tải dữ liệu mà không có lý do',
      S4_FILES.screens,
      formatScreens([{ ...SCREEN, noDataLoad: true }]),
      undefined,
    ],
    [
      'tệp thiết kế ngoài prototype (FR-S4-13)',
      S4_FILES.screens,
      formatScreens([{ ...SCREEN, file: 'packages/web/SCR-47.html' }]),
      undefined,
    ],
    [
      'tệp thiết kế thoát khỏi prototype',
      S4_FILES.screens,
      formatScreens([{ ...SCREEN, file: 'prototype/../x.html' }]),
      undefined,
    ],
    ['trạng thái lạ', S4_FILES.screens, formatScreens([{ ...SCREEN, state: 'hover' }]), undefined],
    [
      'mức vi phạm lạ',
      a11yReportPath('0123456'),
      'checkedAt: "2026-11-29T01:51:54Z"\ncommit: "0123456"\nviolations:\n- {scr: SCR-01, state: default, rule: r, impact: high, element: e, commit: "0123456"}\n',
      undefined,
    ],
    ['số nhận xét lặp lại', S4_FILES.comments, formatComments([COMMENT, COMMENT]), /lặp lại/],
    [
      'ảnh không phải PNG',
      S4_FILES.screenshots,
      formatScreenshotIndex({ viewports: [], screenshots: [{ ...SHOT, file: 'SCR-47/a.jpg' }] }),
      undefined,
    ],
    [
      'bản ghi duyệt có mã băm sai dạng',
      S4_FILES.approval,
      formatApproval({ approvedBy: 'a', approvedAt: '2026-11-29T03:00:00Z', tokensHash: 'x' }),
      undefined,
    ],
  ] as const)('%s: ERR-TRC-01 kèm tên tệp', (_name, path, text, reason) => {
    const r = s4DataFrom(new Map([[path, text]]));
    expect(!r.ok && [r.error.code, r.error.params['file']]).toEqual(['ERR-TRC-01', path]);
    if (reason && !r.ok) expect(r.error.params['reason']).toMatch(reason);
  });

  it('trạng thái theo quyền, không tải dữ liệu kèm lý do là hợp lệ', () => {
    const r = s4DataFrom(
      new Map([
        [
          S4_FILES.screens,
          formatScreens([
            { ...SCREEN, state: 'role-nguoi-soan', file: 'prototype/SCR-47/role-nguoi-soan.html' },
            {
              ...SCREEN,
              state: 'role:Trưởng thiết kế',
              noDataLoad: true,
              noDataLoadReason: 'Lý do',
            },
          ]),
        ],
      ]),
    );
    expect(r.ok && r.value.screens.map((s) => s.state)).toEqual([
      'role-nguoi-soan',
      'role:Trưởng thiết kế',
    ]);
  });

  it('đường dẫn của ảnh và kết quả theo commit', () => {
    expect(a11yReportPath('9246230abcdef')).toBe('.sdlc/stages/S4/a11y/9246230.yaml');
    expect(screenshotFile('SCR-01', 'role-nguoi-soan', 'dien-thoai')).toBe(
      'SCR-01/role-nguoi-soan@dien-thoai.png',
    );
    expect(screenshotCachePath('/data/', 'du-an', 'abc1234', 'SCR-01/error@may-tinh.png')).toBe(
      join(
        '/data',
        'cache',
        'du-an',
        's4',
        'screenshots',
        'abc1234',
        'SCR-01',
        'error@may-tinh.png',
      ),
    );
  });
});
