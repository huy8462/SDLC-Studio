#!/usr/bin/env node
// Sinh chủ đề Mantine và biến CSS của giao diện web từ bộ quy chuẩn giao diện
// `docs/UIUX/tokens.json` (TSK-019; mục 5.16 của DDD-00; ADR-010).
//
// Đầu ra (không sửa tay):
//   packages/web/src/theme.generated.json         phần ghi đè chủ đề, đọc bởi `src/theme.ts`
//   packages/web/src/styles/tokens.generated.css  biến `--color-*`, `--spacing-*`... như tokens.css
//                                                 của prototype, cộng biến CSS của Mantine
//
// Vì sao sinh sẵn biến CSS của Mantine: máy chủ gửi `Content-Security-Policy: default-src 'self'`
// (mục 7 của DDD tổng quan), nên thẻ `<style>` mà MantineProvider tự chèn bị trình duyệt chặn.
// Giao diện tắt hai thẻ đó (`withCssVariables`, `withGlobalClasses` bằng false) và nạp tệp CSS này.
//
// Chạy: `node tools/dev/tokens-to-theme.mjs` để ghi; thêm `--check` để chỉ so, mã thoát 1 khi lệch.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TOKENS = `${ROOT}docs/UIUX/tokens.json`;
export const THEME_OUT = `${ROOT}packages/web/src/theme.generated.json`;
export const CSS_OUT = `${ROOT}packages/web/src/styles/tokens.generated.css`;

/** Đọc cây token thành bảng phẳng `color.gray.0` → giá trị, đã thay tham chiếu `{...}`. */
export function flattenTokens(tree) {
  const flat = new Map();
  const walk = (node, path) => {
    if (node && typeof node === 'object' && '$value' in node) {
      flat.set(path.join('.'), node.$value);
      return;
    }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [...path, k]);
    }
  };
  walk(tree, []);
  const resolve = (value, seen = new Set()) => {
    const m = /^\{(.+)\}$/.exec(String(value));
    if (!m) return String(value);
    if (seen.has(m[1]) || !flat.has(m[1])) throw new Error(`Tham chiếu token sai: ${value}`);
    return resolve(flat.get(m[1]), new Set([...seen, m[1]]));
  };
  return new Map([...flat].map(([k, v]) => [k, resolve(v)]));
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

/**
 * Dải 10 sắc độ cho Mantine. Bộ quy chuẩn chỉ định nghĩa một số bậc (ví dụ 0, 1, 2, 5, 6, 8, 9);
 * bậc thiếu nội suy tuyến tính theo RGB giữa hai bậc có sẵn gần nhất.
 */
export function tenShades(known) {
  const idx = Object.keys(known)
    .map(Number)
    .sort((a, b) => a - b);
  if (idx[0] !== 0 || idx.at(-1) !== 9) throw new Error('Dải màu phải có bậc 0 và bậc 9');
  return Array.from({ length: 10 }, (_, i) => {
    if (known[i] !== undefined) return known[i].toLowerCase();
    const lo = idx.filter((k) => k < i).at(-1);
    const hi = idx.find((k) => k > i);
    const t = (i - lo) / (hi - lo);
    const a = hex(known[lo]);
    const b = hex(known[hi]);
    return toHex(a.map((c, j) => c + (b[j] - c) * t));
  });
}

/** Phần ghi đè chủ đề Mantine (dữ liệu JSON thuần, `createTheme` dùng trực tiếp). */
export function buildThemeOverride(flat) {
  const get = (k) => {
    if (!flat.has(k)) throw new Error(`Thiếu token ${k}`);
    return flat.get(k);
  };
  const palette = (name) => {
    const known = {};
    for (const [k, v] of flat) {
      const m = new RegExp(`^color\\.${name}\\.(\\d)$`).exec(k);
      if (m) known[Number(m[1])] = v;
    }
    return tenShades(known);
  };
  return {
    // Màu chính là `primary` của bộ quy chuẩn, bậc 6 (nút chính, liên kết).
    colors: {
      primary: palette('primary'),
      gray: palette('gray'),
      green: palette('green'),
      red: palette('red'),
      yellow: palette('yellow'),
      violet: palette('violet'),
      // Mantine dùng `blue` và `dark` ở một số thành phần mặc định; trỏ về bộ quy chuẩn.
      blue: palette('primary'),
      dark: [...palette('gray')].reverse(),
    },
    primaryColor: 'primary',
    primaryShade: 6,
    white: get('color.white'),
    black: get('color.text'),
    fontFamily: get('typography.font-family.body'),
    fontFamilyMonospace: get('typography.font-family.mono'),
    headings: {
      fontFamily: get('typography.font-family.body'),
      fontWeight: get('typography.font-weight.bold'),
      sizes: {
        h1: {
          fontSize: get('typography.font-size.xl'),
          lineHeight: get('typography.line-height.tight'),
        },
        h2: {
          fontSize: get('typography.font-size.md'),
          lineHeight: get('typography.line-height.tight'),
        },
        h3: {
          fontSize: get('typography.font-size.sm'),
          lineHeight: get('typography.line-height.tight'),
        },
      },
    },
    fontSizes: Object.fromEntries(
      ['xs', 'sm', 'md', 'lg', 'xl'].map((k) => [k, get(`typography.font-size.${k}`)]),
    ),
    lineHeights: {
      xs: get('typography.line-height.normal'),
      sm: get('typography.line-height.normal'),
      md: get('typography.line-height.normal'),
      lg: get('typography.line-height.normal'),
      xl: get('typography.line-height.tight'),
    },
    spacing: Object.fromEntries(
      ['xs', 'sm', 'md', 'lg', 'xl'].map((k) => [k, get(`spacing.${k}`)]),
    ),
    radius: {
      xs: get('radius.sm'),
      sm: get('radius.sm'),
      md: get('radius.md'),
      lg: get('radius.md'),
      xl: get('radius.pill'),
    },
    defaultRadius: 'md',
    shadows: {
      xs: get('shadow.sm'),
      sm: get('shadow.sm'),
      md: get('shadow.md'),
      lg: get('shadow.md'),
      xl: get('shadow.md'),
    },
    focusRing: 'auto',
    other: {
      headerHeight: get('size.header'),
      navbarWidth: get('size.navbar'),
      contentWidth: get('size.content'),
      formWidth: get('size.form'),
      controlHeight: get('size.control'),
    },
  };
}

/** Biến CSS theo tên trong tokens.json: `color.primary.6` → `--color-primary-6`. */
export function tokenCss(flat) {
  const lines = [...flat]
    .filter(([k]) => !k.startsWith('size.protobar'))
    .map(([k, v]) => `  --${k.replace(/^typography\./, '').replaceAll('.', '-')}: ${v};`);
  return `:root {\n${lines.join('\n')}\n}\n`;
}

/** Biến CSS và lớp toàn cục của Mantine cho chủ đề, như MantineProvider tự chèn. */
export async function mantineCss(override) {
  const m = await import('@mantine/core');
  const theme = m.mergeMantineTheme(m.DEFAULT_THEME, m.createTheme(override));
  const vars = m.defaultCssVariablesResolver(theme);
  const css = m.convertCssVariables(vars, ':root');
  const scheme = m.convertCssVariables(
    {
      variables: {},
      light: { '--mantine-color-scheme': 'light' },
      dark: { '--mantine-color-scheme': 'dark' },
    },
    ':root',
  );
  const px = (v) => parseFloat(v) * (v.endsWith('em') ? 16 : 1);
  const classes = Object.entries(theme.breakpoints)
    .map(([bp, v]) => {
      const max = `${(px(v) - 0.1) / 16}em`;
      const min = `${px(v) / 16}em`;
      return (
        `@media (max-width: ${max}) {.mantine-visible-from-${bp} {display: none !important;}}\n` +
        `@media (min-width: ${min}) {.mantine-hidden-from-${bp} {display: none !important;}}`
      );
    })
    .join('\n');
  return `${css}\n${scheme}\n${classes}\n`;
}

const HEADER =
  '/* Sinh từ docs/UIUX/tokens.json bằng tools/dev/tokens-to-theme.mjs. Không sửa tay. */\n';

export async function generate() {
  const flat = flattenTokens(JSON.parse(readFileSync(TOKENS, 'utf8')));
  const override = buildThemeOverride(flat);
  const theme = `${JSON.stringify(override, null, 2)}\n`;
  const css = `${HEADER}${tokenCss(flat)}\n${await mantineCss(override)}`;
  return { theme, css };
}

async function main() {
  const check = process.argv.includes('--check');
  const { theme, css } = await generate();
  const outputs = [
    [THEME_OUT, theme],
    [CSS_OUT, css],
  ];
  const stale = outputs.filter(([path, text]) => {
    try {
      return readFileSync(path, 'utf8') !== text;
    } catch {
      return true;
    }
  });
  if (check) {
    for (const [path] of stale) console.error(`Tệp sinh đã cũ, chạy lại tokens-to-theme: ${path}`);
    process.exitCode = stale.length === 0 ? 0 : 1;
    return;
  }
  for (const [path, text] of outputs) writeFileSync(path, text);
  console.log(`Đã sinh ${outputs.length} tệp chủ đề từ tokens.json.`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
