/**
 * CSS của prototype (mục 2.1, 2.2 và 5.5 của DDD-04; TSK-099): sinh `tokens.css` từ `tokens.json` cho
 * cùng kết quả với `tools/uiux/gen.py`, và quét giá trị màu, cỡ chữ, khoảng cách viết ngoài bộ quy
 * chuẩn (CHK-S4-05) bằng thư viện `postcss`. Mọi hàm ở đây là hàm thuần.
 *
 * Cách quét giống `tools/uiux/verify.py`: mỗi `var(--tên)` phải có tên trong bộ quy chuẩn; sau khi bỏ
 * các `var(...)`, thuộc tính màu không được còn màu viết trực tiếp (`#rrggbb`, `rgb(...)`, tên màu),
 * thuộc tính cỡ chữ và khoảng cách không được còn số khác 0. Phần không phải màu của khai báo gộp
 * (`border: 1px solid var(--màu)`) không bị tính.
 */
import postcss, { CssSyntaxError, type Root } from 'postcss';

import { tokenCssName, tokenEntries, type DesignTokensFile, type TokenNode } from './model.js';

// ---------------------------------------------------------------- sinh tokens.css

/** Dòng chú thích đầu tệp, giữ nguyên như bản của `tools/uiux/gen.py` để hai bộ sinh cho cùng tệp. */
export const TOKENS_CSS_HEADER =
  '/* Sinh từ tokens.json bằng tools/uiux/gen.py. Không sửa tay (DDD-04 mục 2.1). */';

/** Nhóm của `tokens.json` theo thứ tự ghi vào `tokens.css` (như `gen.py`); nhóm khác ghi sau. */
export const TOKENS_CSS_GROUPS = ['color', 'typography', 'spacing', 'radius', 'shadow', 'size'];

/** Giá trị của một mục như `str()` của Python (cách `gen.py` ghi). */
function cssValue(v: unknown): string {
  if (typeof v === 'string') {
    const ref = /^\{([a-z0-9.-]+)\}$/.exec(v);
    return ref ? `var(--${(ref[1] ?? '').replaceAll('.', '-')})` : v;
  }
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return String(v);
  return JSON.stringify(v);
}

const isNode = (v: unknown): v is TokenNode =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Nội dung `prototype/assets/tokens.css` sinh từ `tokens.json`. */
export function generateTokensCss(file: DesignTokensFile): string {
  const lines: string[] = [];
  const walk = (node: TokenNode, path: readonly string[]) => {
    if ('$value' in node) {
      lines.push(`  --${tokenCssName(path)}: ${cssValue(node.$value)};`);
      return;
    }
    for (const [k, v] of Object.entries(node))
      if (!k.startsWith('$') && isNode(v)) walk(v, [...path, k]);
  };
  const extra = Object.keys(file).filter(
    (g) => g !== 'components' && !g.startsWith('$') && !TOKENS_CSS_GROUPS.includes(g),
  );
  for (const group of [...TOKENS_CSS_GROUPS, ...extra]) {
    const node = file[group];
    if (isNode(node)) walk(node, [group]);
  }
  return `${TOKENS_CSS_HEADER}\n:root {\n${lines.join('\n')}\n}\n`;
}

/** Bỏ chú thích và khoảng trắng thừa, để so hai tệp CSS theo nội dung khai báo. */
export function cssContent(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '')
    .join('\n');
}

/** `tokens.css` có đúng là kết quả sinh từ `tokens.json` không (bỏ qua chú thích). */
export function tokensCssMatches(actual: string, file: DesignTokensFile): boolean {
  return cssContent(actual) === cssContent(generateTokensCss(file));
}

/** Tên biến CSS (không có `--`) của mọi mục trong bộ quy chuẩn. */
export function tokenNames(file: DesignTokensFile): Set<string> {
  return new Set(tokenEntries(file).map((e) => e.name));
}

// ---------------------------------------------------------------- quét giá trị (mục 5.5)

/** Nhóm thuộc tính chịu kiểm tra của mục 5.5. */
export type ValueCategory = 'color' | 'font' | 'spacing';

const CATEGORY: readonly (readonly [RegExp, ValueCategory])[] = [
  [
    /^(color|background(-[a-z-]+)?|border(-[a-z-]+)?|fill|stroke|box-shadow|outline(-color)?)$/,
    'color',
  ],
  [/^(font-size|font|line-height)$/, 'font'],
  [/^(margin(-[a-z-]+)?|padding(-[a-z-]+)?|gap|row-gap|column-gap)$/, 'spacing'],
];

/** Nhóm của một thuộc tính CSS; thuộc tính ngoài ba nhóm thì `undefined`. */
export function valueCategory(prop: string): ValueCategory | undefined {
  const p = prop.trim().toLowerCase();
  if (p.startsWith('--')) return undefined;
  return CATEGORY.find(([re]) => re.test(p))?.[1];
}

/** Tên màu của CSS (trừ `transparent`, `currentcolor` là giá trị được phép). */
const NAMED_COLORS =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen';

const COLOR_LITERAL = new RegExp(
  `#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\(|(?<![\\w-])(?:${NAMED_COLORS.split(' ').join('|')})(?![\\w-])`,
  'i',
);
const NUMBER = /(?<![\w-])(\d*\.?\d+)(?:[a-z%]+)?(?![\w-])/gi;
const VAR_NAME = /var\(\s*--([A-Za-z0-9_-]+)/g;

/** Bỏ mọi `var(...)` (kể cả lồng nhau) khỏi một giá trị. */
export function stripVars(value: string): string {
  let out = '';
  let i = 0;
  while (i < value.length) {
    const at = value.toLowerCase().indexOf('var(', i);
    if (at < 0 || (at > 0 && /[\w-]/.test(value[at - 1] ?? ''))) {
      if (at < 0) {
        out += value.slice(i);
        break;
      }
      out += value.slice(i, at + 4);
      i = at + 4;
      continue;
    }
    out += value.slice(i, at);
    let depth = 0;
    let j = at + 3;
    for (; j < value.length; j++) {
      if (value[j] === '(') depth++;
      else if (value[j] === ')' && --depth === 0) break;
    }
    out += ' ';
    i = j + 1;
  }
  return out;
}

export type ValueProblem = 'unknown-token' | 'literal-color' | 'literal-value' | 'syntax';

/** Một giá trị ngoài bộ quy chuẩn. */
export interface CssValueViolation {
  /** Dòng trong tệp chứa CSS (đếm từ 1). */
  readonly line: number;
  readonly property: string;
  readonly value: string;
  readonly problem: ValueProblem;
  /** Tên biến không có trong bộ quy chuẩn (`unknown-token`). */
  readonly token?: string;
}

/** Kiểm một khai báo; trả các vấn đề (rỗng là đạt). */
export function checkDeclaration(
  prop: string,
  value: string,
  tokens: ReadonlySet<string>,
): { problem: ValueProblem; token?: string }[] {
  const category = valueCategory(prop);
  if (category === undefined) return [];
  const out: { problem: ValueProblem; token?: string }[] = [];
  for (const m of value.matchAll(VAR_NAME)) {
    const name = m[1] ?? '';
    if (!tokens.has(name)) out.push({ problem: 'unknown-token', token: name });
  }
  const plain = stripVars(value);
  if (category === 'color' && COLOR_LITERAL.test(plain)) out.push({ problem: 'literal-color' });
  if (category !== 'color' && [...plain.matchAll(NUMBER)].some((n) => Number(n[1]) !== 0))
    out.push({ problem: 'literal-value' });
  return out;
}

/**
 * Quét một đoạn CSS (tệp `.css`, nội dung `<style>`, hoặc giá trị thuộc tính `style` khi `inline`).
 * `line` là dòng của đoạn trong tệp chứa nó. CSS không đọc được là một vi phạm `syntax`.
 */
export function scanCss(
  css: string,
  tokens: ReadonlySet<string>,
  options: { readonly line?: number; readonly inline?: boolean } = {},
): CssValueViolation[] {
  const base = (options.line ?? 1) - 1;
  const out: CssValueViolation[] = [];
  let root: Root;
  try {
    root = postcss.parse(options.inline ? css.replace(/;?\s*$/, ';') : css);
  } catch (e) {
    const line = e instanceof CssSyntaxError ? (e.line ?? 1) : 1;
    return [
      {
        line: base + line,
        property: '',
        value: e instanceof CssSyntaxError ? e.reason : String(e),
        problem: 'syntax',
      },
    ];
  }
  root.walkDecls((d) => {
    for (const p of checkDeclaration(d.prop, d.value, tokens))
      out.push({
        line: base + (d.source?.start?.line ?? 1),
        property: d.prop,
        value: d.value,
        ...p,
      });
  });
  return out;
}

/** Mô tả một vi phạm của mục 5.5 bằng tiếng Việt. */
export function describeValueViolation(v: CssValueViolation): string {
  switch (v.problem) {
    case 'unknown-token':
      return `${v.property}: ${v.value} (biến --${v.token ?? ''} không có trong tokens.json)`;
    case 'literal-color':
      return `${v.property}: ${v.value} (màu viết trực tiếp)`;
    case 'literal-value':
      return `${v.property}: ${v.value} (giá trị viết trực tiếp)`;
    case 'syntax':
      return `CSS không đọc được: ${v.value}`;
  }
}
