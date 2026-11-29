/**
 * Khung vẽ sơ đồ mermaid (mục 5.16 của DDD-00; yêu cầu thay đổi số 12).
 *
 * mermaid đo chữ và chèn thẻ `<style>`, thuộc tính `style` vào trang khi vẽ; trang chính có
 * `Content-Security-Policy: default-src 'self'` nên chặn các thao tác đó. Vì vậy sơ đồ được vẽ trong
 * khung ẩn cùng nguồn này, là trang duy nhất mà máy chủ cho phép kiểu nội tuyến (`style-src 'self'
 * 'unsafe-inline'`; script vẫn chỉ từ chính máy chủ). Khung chỉ nhận tin từ trang cha cùng nguồn và
 * trả chuỗi SVG; trang cha làm sạch SVG trước khi gắn (`sanitizeSvg`).
 */
import mermaid from 'mermaid';

export const FRAME_MESSAGE = 'sdlc-mermaid';

mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'neutral',
  htmlLabels: false,
  flowchart: { htmlLabels: false },
  fontFamily: 'Arial, Helvetica, sans-serif',
});

let seq = 0;

window.addEventListener('message', (e: MessageEvent) => {
  if (e.origin !== location.origin || e.source !== window.parent) return;
  const data = e.data as { type?: string; id?: string; code?: string };
  if (data.type !== FRAME_MESSAGE || typeof data.id !== 'string' || typeof data.code !== 'string')
    return;
  const id = data.id;
  seq += 1;
  mermaid
    .render(`mmd${seq}`, data.code)
    .then(({ svg }) => window.parent.postMessage({ type: FRAME_MESSAGE, id, svg }, location.origin))
    .catch(() => {
      document.getElementById(`dmmd${seq}`)?.remove();
      window.parent.postMessage({ type: FRAME_MESSAGE, id, error: true }, location.origin);
    });
});

window.parent.postMessage({ type: FRAME_MESSAGE, ready: true }, location.origin);
