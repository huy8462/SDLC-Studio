// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createI18n } from '../i18n.js';
import { extractStyles, sanitizeSvg, STYLE_DATA_ATTR } from '../lib/svg-safe.js';
import { claimOf, Markdown } from './Markdown.js';

// Khung vẽ mermaid cần trình duyệt thật; ở jsdom thay bằng bản giả trả SVG có mã độc để kiểm
// bước làm sạch. Bản thật được thử ở kiểm thử giao diện (Playwright).
vi.mock('../lib/mermaid-client.js', () => ({
  renderMermaid: vi.fn(async () => ({
    svg:
      '<svg xmlns="http://www.w3.org/2000/svg" id="m1" onload="window.__pwned=1">' +
      '<style>#x{fill:red}</style><script>window.__pwned=2</script>' +
      '<a href="javascript:alert(1)"><text style="fill:blue">A</text></a>' +
      '<foreignObject><div>html</div></foreignObject></svg>',
    css: '',
  })),
}));

afterEach(cleanup);

function show(markdown: string) {
  return render(
    <I18nextProvider i18n={createI18n('vi')}>
      <Markdown markdown={markdown} />
    </I18nextProvider>,
  );
}

describe('Markdown của SCR-07 (TSK-023)', () => {
  it('khối mermaid có thẻ script không chạy mã', async () => {
    const { container } = show(
      '# Sơ đồ\n\n```mermaid\nflowchart LR\n  A["<script>window.__pwned=3</script>"] --> B\n```\n',
    );
    await waitFor(() => expect(container.querySelector('svg')).not.toBeNull());
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('foreignObject, foreignobject')).toBeNull();
    expect(container.querySelector('[onload]')).toBeNull();
    expect(container.querySelector('a[href]')).toBeNull();
    expect(container.querySelector('style')).toBeNull();
    expect((window as { __pwned?: number }).__pwned).toBeUndefined();
    const text = container.querySelector('svg text') as SVGElement;
    expect(text.style.fill).toBe('blue');
    expect(text.hasAttribute(STYLE_DATA_ATTR)).toBe(false);
  });

  it('HTML thô trong Markdown không được hiển thị', () => {
    const { container } = show(
      'Đoạn văn <script>window.__pwned=4</script><img src=x onerror="window.__pwned=5">\n\n<!-- sdlc:table declares=FR -->\n\n[liên kết](javascript:alert(1))',
    );
    expect(container.querySelector('script, img')).toBeNull();
    expect(container.textContent).not.toContain('sdlc:table');
    expect(container.querySelector('a')?.getAttribute('href') ?? '').not.toContain('javascript');
    expect((window as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it('bảng 6 cột hiển thị đủ cột trong vùng cuộn ngang dùng được bằng bàn phím', () => {
    const head = '| A | B | C | D | E | F |\n|---|---|---|---|---|---|\n';
    const { container } = show(`${head}| 1 | 2 | 3 | 4 | 5 | 6 |\n`);
    const wrap = container.querySelector('.tbl-wrap');
    expect(wrap?.getAttribute('tabindex')).toBe('0');
    expect(wrap?.getAttribute('role')).toBe('region');
    expect(wrap?.querySelectorAll('th')).toHaveLength(6);
    expect(wrap?.querySelectorAll('td')).toHaveLength(6);
  });

  it('extractStyles (chạy trong khung vẽ) trả SVG không còn kiểu nội tuyến cho trang chính', () => {
    const out = extractStyles(
      '<svg xmlns="http://www.w3.org/2000/svg" style="max-width:10px">' +
        '<style>.a{fill:red}</style><g class="a"><text style="fill:blue">A</text></g></svg>',
    );
    expect(out?.css).toBe('.a{fill:red}');
    expect(out?.markup).not.toMatch(/<style|\sstyle=/);
    expect(out?.markup).toContain(`${STYLE_DATA_ATTR}="max-width:10px"`);
    expect(out?.markup).toContain(`${STYLE_DATA_ATTR}="fill:blue"`);
    expect(extractStyles('<div>x</div>')).toBeUndefined();
  });

  it('sanitizeSvg từ chối chuỗi không phải SVG', () => {
    expect(sanitizeSvg('<div>x</div>')).toBeUndefined();
    expect(sanitizeSvg('<svg')).toBeUndefined();
  });

  it('DEF-P4-025: đoạn đã xác nhận, "(đề xuất)", "(chờ xác nhận, Open item n)" hiển thị ba trạng thái khác nhau', () => {
    const { container } = show(
      [
        'Phí cố định 10.000 đồng.',
        '',
        'Hạn mức 5 triệu đồng (đề xuất).',
        '',
        'Thời gian giữ 24 giờ (chờ xác nhận, `Open item 1`).',
      ].join('\n'),
    );
    const ps = [...container.querySelectorAll('.md p')];
    expect(ps.map((p) => p.getAttribute('data-claim'))).toEqual([null, 'proposed', 'pending']);
    expect(ps[1]?.querySelector('.badge')?.textContent).toBe('Đề xuất');
    expect(ps[2]?.querySelector('.badge')?.textContent).toBe('Chờ xác nhận · Điểm mở 1');
    expect(
      claimOf('Fee (to be confirmed, Open item 2) and (to be confirmed, Open item 3).'),
    ).toEqual({
      kind: 'pending',
      items: [2, 3],
    });
  });
});
