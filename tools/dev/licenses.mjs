// @ts-check
// Hàm thuần của tập lệnh kiểm giấy phép (TSK-001, ADR-022). Không đọc đĩa để test được.

/**
 * Giấy phép mà thư viện liên kết vào sản phẩm được phép mang (ADR-022).
 * MPL-2.0 chỉ dùng nguyên bản, không sửa tệp nguồn của thư viện.
 */
export const ALLOWED = Object.freeze([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'MPL-2.0',
  'CC0-1.0',
  'Unlicense',
  'BlueOak-1.0.0',
  '0BSD',
]);

/**
 * Giấy phép chỉ chấp nhận cho công cụ phát triển (phụ thuộc dev): không liên kết, không đóng
 * gói vào sản phẩm nên nằm ngoài phạm vi của danh sách trên. Mỗi dòng ghi lý do.
 */
export const DEV_ONLY = Object.freeze({
  'Python-2.0': 'Giấy phép dễ dãi; gặp ở argparse, thư viện con của ESLint',
  'CC-BY-4.0': 'Dữ liệu (không phải mã); gặp ở caniuse-lite, thư viện con của công cụ build',
});

/**
 * Giấy phép của thư viện không khai báo trường `license` trong package.json, đọc từ tệp giấy phép
 * kèm theo gói (khóa là tên@phiên bản). Chỉ thêm sau khi đã đọc tệp giấy phép trong gói.
 */
export const DECLARED = Object.freeze({
  'khroma@2.1.0': 'MIT',
});

/**
 * Kiểm một biểu thức giấy phép SPDX đơn giản: "A", "(A OR B)", "A AND B".
 * Biểu thức OR đạt khi một vế đạt; AND đạt khi mọi vế đạt.
 * @param {string | undefined} expr
 * @param {readonly string[]} allowed
 * @returns {boolean}
 */
export function isAllowed(expr, allowed) {
  if (!expr) return false;
  const e = expr
    .trim()
    .replace(/^\((.*)\)$/s, '$1')
    .trim();
  if (/\s+OR\s+/i.test(e)) return e.split(/\s+OR\s+/i).some((p) => isAllowed(p, allowed));
  if (/\s+AND\s+/i.test(e)) return e.split(/\s+AND\s+/i).every((p) => isAllowed(p, allowed));
  return allowed.includes(e);
}

/**
 * @typedef {{ name: string, version: string, license: string, dev: boolean }} Dep
 */

/**
 * Lấy danh sách thư viện bên thứ ba từ package-lock.json (lockfileVersion 3).
 * Bỏ gói gốc và các gói workspace (link). Gộp trùng theo tên và phiên bản; một thư viện là
 * "dev" chỉ khi mọi bản sao của nó đều là dev.
 * @param {{ packages?: Record<string, any> }} lock
 * @returns {Dep[]}
 */
export function depsFromLock(lock) {
  /** @type {Map<string, Dep>} */
  const map = new Map();
  for (const [path, entry] of Object.entries(lock.packages ?? {})) {
    if (path === '' || entry.link || !path.includes('node_modules/')) continue;
    const name =
      entry.name ?? path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
    const version = String(entry.version ?? '');
    const key = `${name}@${version}`;
    const dev = entry.dev === true;
    const prev = map.get(key);
    if (prev) prev.dev = prev.dev && dev;
    else {
      const declared = /** @type {Record<string, string>} */ (DECLARED)[key];
      map.set(key, { name, version, license: String(entry.license ?? declared ?? ''), dev });
    }
  }
  return [...map.values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version, 'en'),
  );
}

/**
 * Trả về các thư viện vi phạm chính sách giấy phép.
 * @param {Dep[]} deps
 * @returns {Dep[]}
 */
export function violations(deps) {
  const devAllowed = [...ALLOWED, ...Object.keys(DEV_ONLY)];
  return deps.filter((d) => !isAllowed(d.license, d.dev ? devAllowed : ALLOWED));
}

/** Công cụ chạy như tiến trình ngoài, không đóng gói cùng sản phẩm (mục 7.3 của TSD). */
export const EXTERNAL_TOOLS = Object.freeze([
  ['git', '2.40 trở lên', 'GPL-2.0-only'],
  ['Claude Code', '2 trở lên', 'Điều khoản thương mại và điều khoản người dùng của Anthropic'],
  ['Semgrep (bản cộng đồng)', '1', 'LGPL-2.1'],
  ['Gitleaks', '8', 'MIT'],
  ['OSV-Scanner', '2', 'Apache-2.0'],
  ['k6', '1 trở lên', 'AGPL-3.0'],
  ['OWASP ZAP', '2', 'Apache-2.0'],
]);

/**
 * Sinh nội dung THIRD-PARTY.md. Kết quả chỉ phụ thuộc đầu vào (không có ngày giờ) để
 * CI so được tệp trong repo với tệp sinh lại.
 * @param {Dep[]} deps
 * @returns {string}
 */
export function renderThirdParty(deps) {
  const prod = deps.filter((d) => !d.dev);
  const dev = deps.filter((d) => d.dev);
  /** @param {Dep[]} list */
  const table = (list) =>
    list.length === 0
      ? '(không có)\n'
      : '| Tên | Phiên bản | Giấy phép |\n|---|---|---|\n' +
        list.map((d) => `| ${d.name} | ${d.version} | ${d.license} |`).join('\n') +
        '\n';
  /** @type {Record<string, number>} */
  const count = {};
  for (const d of deps) count[d.license] = (count[d.license] ?? 0) + 1;
  const summary = Object.entries(count)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
    .map(([l, n]) => `${l}: ${n}`)
    .join('; ');
  return [
    '# Danh mục thành phần bên thứ ba',
    '',
    'Tệp sinh tự động bằng `npm run licenses` từ `package-lock.json`; không sửa tay. Chính sách giấy phép theo ADR-022: thư viện liên kết vào sản phẩm chỉ mang ' +
      ALLOWED.join(', ') +
      '. SDLC Studio phát hành theo Apache-2.0 (tệp `LICENSE`).',
    '',
    `Tổng: ${deps.length} thư viện (${prod.length} liên kết vào sản phẩm, ${dev.length} công cụ phát triển). Theo giấy phép: ${summary}.`,
    '',
    '## 1. Thư viện liên kết vào sản phẩm',
    '',
    table(prod),
    '## 2. Công cụ phát triển (không đóng gói cùng sản phẩm)',
    '',
    'Ngoài danh sách của ADR-022, công cụ phát triển được mang thêm: ' +
      Object.entries(DEV_ONLY)
        .map(([l, why]) => `${l} (${why})`)
        .join('; ') +
      '.',
    '',
    table(dev),
    '## 3. Công cụ ngoài chạy như tiến trình riêng',
    '',
    'Không đóng gói cùng sản phẩm; người dùng tự cài (mục 7.3 của TSD, ADR-022).',
    '',
    '| Tên | Phiên bản | Giấy phép |',
    '|---|---|---|',
    ...EXTERNAL_TOOLS.map(([n, v, l]) => `| ${n} | ${v} | ${l} |`),
    '',
  ].join('\n');
}
