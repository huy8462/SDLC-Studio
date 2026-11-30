/**
 * Làm sạch SVG do mermaid vẽ trước khi gắn vào trang (mục 5.16 của DDD-00: `securityLevel:
 * 'strict'`; NFR-09) và tách kiểu dáng để chạy được dưới `Content-Security-Policy: default-src
 * 'self'`:
 *
 * - Bỏ `<script>`, `<foreignObject>`, mọi thuộc tính `on*`, liên kết không trỏ vào chính tài liệu.
 * - Thẻ `<style>` và thuộc tính `style` bị CSP chặn khi gắn bằng mã đánh dấu, nên được tách ra: CSS
 *   của thẻ `<style>` nạp qua `CSSStyleSheet` dựng bằng mã (CSSOM), thuộc tính `style` gán lại qua
 *   `element.style.cssText` sau khi gắn.
 */
export const STYLE_DATA_ATTR = 'data-sdlc-style';

export interface SafeSvg {
  readonly svg: SVGSVGElement;
  /** CSS của các thẻ `<style>` đã bỏ. */
  readonly css: string;
}

const LINK_ATTRS = ['href', 'xlink:href', 'src'];

/** Phân tích và làm sạch một chuỗi SVG; chuỗi không phải SVG hợp lệ thì `undefined`. */
export function sanitizeSvg(markup: string, doc: Document = document): SafeSvg | undefined {
  const parsed = new (doc.defaultView ?? window).DOMParser().parseFromString(
    markup,
    'image/svg+xml',
  );
  const root = parsed.documentElement;
  if (root.nodeName.toLowerCase() !== 'svg' || parsed.getElementsByTagName('parsererror').length) {
    return undefined;
  }
  const css: string[] = [];
  for (const el of [...root.querySelectorAll('script, foreignObject, foreignobject')]) el.remove();
  for (const el of [...root.querySelectorAll('style')]) {
    css.push(el.textContent ?? '');
    el.remove();
  }
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if (LINK_ATTRS.includes(name) && !attr.value.trim().startsWith('#')) {
        el.removeAttribute(attr.name);
      } else if (name === 'style') {
        el.setAttribute(STYLE_DATA_ATTR, attr.value);
        el.removeAttribute(attr.name);
      }
    }
  }
  return { svg: root as unknown as SVGSVGElement, css: css.join('\n') };
}

export interface ExtractedSvg {
  /** SVG không còn thẻ `<style>`, thuộc tính `style` đổi thành `data-sdlc-style`. */
  readonly markup: string;
  /** CSS của các thẻ `<style>` đã bỏ. */
  readonly css: string;
}

/**
 * Tách kiểu dáng khỏi SVG ngay trong khung vẽ, trang duy nhất được phép kiểu nội tuyến. Trang
 * chính chỉ phân tích chuỗi đã tách: Chromium từ bản 159 áp CSP của trang cho cả tài liệu dựng bằng
 * `DOMParser`, nên phân tích SVG còn thuộc tính `style` ở trang chính sinh vi phạm CSP.
 */
export function extractStyles(markup: string, doc: Document = document): ExtractedSvg | undefined {
  const win = doc.defaultView ?? window;
  const parsed = new win.DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = parsed.documentElement;
  if (root.nodeName.toLowerCase() !== 'svg' || parsed.getElementsByTagName('parsererror').length) {
    return undefined;
  }
  const css: string[] = [];
  for (const el of [...root.querySelectorAll('style')]) {
    css.push(el.textContent ?? '');
    el.remove();
  }
  for (const el of [root, ...root.querySelectorAll('[style]')]) {
    const style = el.getAttribute('style');
    if (style === null) continue;
    el.setAttribute(STYLE_DATA_ATTR, style);
    el.removeAttribute('style');
  }
  return { markup: new win.XMLSerializer().serializeToString(root), css: css.join('\n') };
}

/** Gán lại kiểu dáng nội dòng đã tách, qua CSSOM (được phép dưới CSP). */
export function restoreInlineStyles(host: Element): void {
  for (const el of host.querySelectorAll(`[${STYLE_DATA_ATTR}]`)) {
    const css = el.getAttribute(STYLE_DATA_ATTR) ?? '';
    el.removeAttribute(STYLE_DATA_ATTR);
    (el as SVGElement | HTMLElement).style.cssText = css;
  }
}

/** Nạp CSS qua bảng kiểu dựng bằng mã; trả hàm gỡ. Trình duyệt không hỗ trợ thì bỏ qua. */
export function adoptCss(doc: Document, css: string): () => void {
  if (css.trim() === '' || typeof CSSStyleSheet === 'undefined') return () => undefined;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    return () => {
      doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((s) => s !== sheet);
    };
  } catch {
    return () => undefined;
  }
}
