/**
 * Gửi mã sơ đồ tới khung vẽ mermaid ẩn (`/mermaid-frame.html`) và nhận lại chuỗi SVG. Một khung
 * dùng chung cho cả trang, tạo khi cần.
 */
const MESSAGE = 'sdlc-mermaid';
export const FRAME_PATH = '/mermaid-frame.html';

/** SVG nhận từ khung vẽ: đã tách kiểu dáng, chưa làm sạch; `css` là CSS của các thẻ `<style>`. */
export interface RenderedSvg {
  readonly svg: string;
  readonly css: string;
}

interface Pending {
  resolve: (out: RenderedSvg) => void;
  reject: (e: Error) => void;
}

let frame: Promise<Window> | undefined;
const pending = new Map<string, Pending>();
let next = 0;

function ensureFrame(): Promise<Window> {
  frame ??= new Promise<Window>((resolve, reject) => {
    const el = document.createElement('iframe');
    el.src = FRAME_PATH;
    el.title = 'mermaid';
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    el.className = 'mmd-frame';
    const timer = setTimeout(() => reject(new Error('khung vẽ không phản hồi')), 30_000);
    window.addEventListener('message', (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== el.contentWindow) return;
      const d = e.data as {
        type?: string;
        ready?: boolean;
        id?: string;
        svg?: string;
        css?: string;
      };
      if (d.type !== MESSAGE) return;
      if (d.ready && el.contentWindow) {
        clearTimeout(timer);
        resolve(el.contentWindow);
        return;
      }
      const p = d.id === undefined ? undefined : pending.get(d.id);
      if (!p || d.id === undefined) return;
      pending.delete(d.id);
      if (typeof d.svg === 'string') p.resolve({ svg: d.svg, css: d.css ?? '' });
      else p.reject(new Error('không vẽ được sơ đồ'));
    });
    document.body.appendChild(el);
  });
  return frame;
}

/** Vẽ một sơ đồ; trả SVG đã tách kiểu dáng, chưa làm sạch. */
export async function renderMermaid(code: string): Promise<RenderedSvg> {
  const win = await ensureFrame();
  next += 1;
  const id = String(next);
  return new Promise<RenderedSvg>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    win.postMessage({ type: MESSAGE, id, code }, location.origin);
  });
}
