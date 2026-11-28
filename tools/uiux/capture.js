#!/usr/bin/env node
/* Phần cần trình duyệt của cổng 4 (DDD-04 mục 5.3, 5.4): chụp ảnh, kiểm tra khả năng truy cập, bấm thử luồng.

   node tools/uiux/capture.js --axe <đường dẫn axe.min.js> [--out <thư mục>] [--shots default|all|none] [--commit <mã>]

   Cần Playwright và axe-core (MPL-2.0) cài sẵn trên máy; hai gói này không nằm trong repo.
   Kết quả theo DDD-04: screenshots/<SCR>/<trạng thái>@<kích thước>.png và index.yaml; a11y/<commit>.yaml; flows/<commit>.yaml.
   Mã thoát 1 khi có vi phạm khả năng truy cập mức critical, serious (BR-S4-24) hoặc có cạnh không bấm được (CHK-S4-04). */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = {};
process.argv.slice(2).forEach((a, i, all) => { if (a.startsWith('--')) args[a.slice(2)] = all[i + 1]; });
const ROOT = path.resolve(__dirname, '..', '..');
const UIUX = path.join(ROOT, 'docs', 'UIUX');
const OUT = path.resolve(args.out || path.join(ROOT, '.sdlc', 'stages', 'S4'));
const SHOTS = args.shots || 'default';
const COMMIT = args.commit || 'worktree';
const VIEWPORTS = [{ name: 'may-tinh', label: 'Máy tính', width: 1440, height: 900 }, { name: 'dien-thoai', label: 'Điện thoại', width: 390, height: 844 }];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const designs = [];
let cur = null;
for (const line of fs.readFileSync(path.join(UIUX, 'screens.yaml'), 'utf8').split('\n')) {
  let m = line.match(/^\s+- scr: (SCR-\d+)/);
  if (m) { cur = { scr: m[1] }; continue; }
  m = line.match(/^\s+(state|file): (.*)/);
  if (m && cur) { cur[m[1]] = m[2]; if (m[1] === 'file') designs.push(cur); }
}
const flows = [];
for (const line of fs.readFileSync(path.join(UIUX, 'flows.yaml'), 'utf8').split('\n')) {
  let m = line.match(/^\s+- uc: (UC-[\d.]+)/);
  if (m) { flows.push({ uc: m[1], nodes: [], edges: [] }); continue; }
  m = line.match(/^\s+nodes: \[(.*)\]/);
  if (m) { flows[flows.length - 1].nodes = m[1].split(',').map((s) => s.trim()); continue; }
  m = line.match(/^\s+- \{from: (SCR-\d+), to: (SCR-\d+), action: (".*")\}/);
  if (m) flows[flows.length - 1].edges.push({ from: m[1], to: m[2], action: JSON.parse(m[3]) });
}
const url = (rel) => 'file://' + path.join(UIUX, rel).replace(/\\/g, '/');
const q = (s) => JSON.stringify(String(s));

(async () => {
  const axeSrc = args.axe ? fs.readFileSync(args.axe, 'utf8') : null;
  const browser = await chromium.launch();
  const now = new Date().toISOString();
  const shots = [];
  const violations = [];
  const openErrors = [];
  const overflow = [];
  for (const [vi, vp] of VIEWPORTS.entries()) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    for (const d of designs) {
      try {
        await page.goto(url(d.file), { timeout: 30000 });
      } catch (e) {
        openErrors.push(`${d.scr} ${d.state} ${vp.name}`);   // ERR-S4-04: bỏ qua màn hình, tiếp tục
        continue;
      }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (wide > 1) overflow.push(`${d.scr} ${d.state} @${vp.name}: trang tràn ngang ${wide}px`);
      if (SHOTS === 'all' || (SHOTS === 'default' && d.state === 'default')) {
        const file = path.join(OUT, 'screenshots', d.scr, `${d.state}@${vp.name}.png`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        await page.screenshot({ path: file, fullPage: true });
        shots.push({ scr: d.scr, state: d.state, viewport: vp.name, file: path.relative(path.join(OUT, 'screenshots'), file).replace(/\\/g, '/') });
      }
      if (vi === 0 && axeSrc) {
        await page.evaluate(axeSrc);
        const res = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), TAGS);
        for (const v of res.violations) for (const n of v.nodes) violations.push({ scr: d.scr, state: d.state, rule: v.id, impact: v.impact, element: n.target.join(' ') });
      }
    }
    await ctx.close();
  }
  // Bấm thử luồng (CHK-S4-04)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const flowRes = [];
  for (const f of flows) {
    const r = { uc: f.uc, steps: [], pass: true };
    try {
      await page.goto(url(`prototype/${f.nodes[0]}/default.html`), { timeout: 30000 });
      await page.waitForSelector(`main[data-scr="${f.nodes[0]}"]`, { timeout: 10000 });
      for (const e of f.edges) {
        const link = page.locator(`a[data-action=${q(e.action)}][href$="${e.to}/default.html"]`).first();
        try {
          await link.click({ timeout: 10000 });
          await page.waitForSelector(`main[data-scr="${e.to}"]`, { timeout: 10000 });
          r.steps.push({ ...e, pass: true });
        } catch (err) {
          r.steps.push({ ...e, pass: false });
          r.pass = false;
          break;
        }
      }
    } catch (err) { r.pass = false; }
    flowRes.push(r);
  }
  await browser.close();

  fs.mkdirSync(path.join(OUT, 'a11y'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'flows'), { recursive: true });
  if (shots.length) {
    fs.writeFileSync(path.join(OUT, 'screenshots', 'index.yaml'),
      '# Thực thể Screenshot của DDD-04. Sinh bằng tools/uiux/capture.js.\nviewports:\n'
      + VIEWPORTS.map((v) => `  - {name: ${v.name}, label: ${q(v.label)}, width: ${v.width}, height: ${v.height}}`).join('\n')
      + '\nscreenshots:\n' + shots.map((s) => `  - {scr: ${s.scr}, state: ${s.state}, viewport: ${s.viewport}, commit: ${COMMIT}, file: ${s.file}, takenAt: ${q(now)}}`).join('\n') + '\n');
  }
  const byImpact = {};
  violations.forEach((v) => { byImpact[v.impact] = (byImpact[v.impact] || 0) + 1; });
  fs.writeFileSync(path.join(OUT, 'a11y', `${COMMIT}.yaml`),
    `# Thực thể A11yViolation của DDD-04. axe-core, thẻ ${TAGS.join(', ')}. Kiểm ${designs.length} thiết kế ở kích thước ${VIEWPORTS[0].width} x ${VIEWPORTS[0].height}.\n`
    + `checkedAt: ${q(now)}\ncommit: ${COMMIT}\nchecked: ${designs.length}\nsummary: {critical: ${byImpact.critical || 0}, serious: ${byImpact.serious || 0}, moderate: ${byImpact.moderate || 0}, minor: ${byImpact.minor || 0}}\nviolations:`
    + (violations.length ? '\n' + violations.map((v) => `  - {scr: ${v.scr}, state: ${v.state}, rule: ${v.rule}, impact: ${v.impact}, element: ${q(v.element)}, commit: ${COMMIT}}`).join('\n') : ' []') + '\n');
  fs.writeFileSync(path.join(OUT, 'flows', `${COMMIT}.yaml`),
    `# Kết quả bấm thử luồng màn hình (CHK-S4-04). Sinh bằng tools/uiux/capture.js.\ncheckedAt: ${q(now)}\ncommit: ${COMMIT}\nflows:\n`
    + flowRes.map((r) => `  - {uc: ${r.uc}, steps: ${r.steps.length}, pass: ${r.pass}}`).join('\n') + '\n');
  const severe = (byImpact.critical || 0) + (byImpact.serious || 0);
  const failed = flowRes.filter((r) => !r.pass);
  console.log(`Ảnh chụp: ${shots.length}. Trang không mở được: ${openErrors.length}. Trang tràn ngang: ${overflow.length}.`);
  overflow.slice(0, 30).forEach((o) => console.log('   -', o));
  console.log(`Khả năng truy cập trên ${designs.length} thiết kế: critical ${byImpact.critical || 0}, serious ${byImpact.serious || 0}, moderate ${byImpact.moderate || 0}, minor ${byImpact.minor || 0}.`);
  const seen = {};
  violations.forEach((v) => { const k = `${v.impact} ${v.rule} ${v.element}`; seen[k] = (seen[k] || 0) + 1; });
  Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, n]) => console.log(`   - ${n} x ${k}`));
  console.log(`Luồng bấm được: ${flowRes.length - failed.length} trên ${flowRes.length}.`);
  failed.forEach((r) => console.log('   -', r.uc, JSON.stringify(r.steps.filter((s) => !s.pass))));
  process.exit(severe || failed.length || openErrors.length ? 1 : 0);
})();
