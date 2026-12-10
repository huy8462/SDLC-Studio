/** Ảnh trong bản xuất (TSK-171; mục 5.7 của DDD-08; FR-S8-12). */
import { afterEach, describe, expect, it } from 'vitest';

import { createTempRepo, type TempRepo } from '../git/temp-repo.js';
import { imagesOf } from '../project/exports.js';
import { dataUri, imageRefs, isPngPath, localizeImage, repoPathOf } from './images.js';

const DOC = 'docs/UG/huong-dan.vi.md';
const SOURCE = `# Hướng dẫn

![Màn hình đăng nhập](images/REL-0.1.0/vi/UG-01-1.png)

| STT | Thao tác | SCR | Ảnh |
|---|---|---|---|
| 1 | Bấm "Đăng nhập" | SCR-01 | images/REL-0.1.0/vi/UG-01-2.png |
| 2 | Xem | SCR-02 | Không |

![ngoài](https://example.invalid/a.png)
`;

let t: TempRepo | undefined;
afterEach(() => t?.dispose());

describe('ảnh của tài liệu', () => {
  it('đọc ảnh Markdown và ô bảng chỉ gồm đường dẫn PNG; bỏ địa chỉ ngoài', () => {
    expect(imageRefs(SOURCE)).toEqual([
      'images/REL-0.1.0/vi/UG-01-1.png',
      'images/REL-0.1.0/vi/UG-01-2.png',
    ]);
    expect(isPngPath('images/a.png')).toBe(true);
    expect(isPngPath('https://x/a.png')).toBe(false);
    expect(localizeImage('images/REL-0.1.0/vi/UG-01-1.png', 'en')).toBe(
      'images/REL-0.1.0/en/UG-01-1.png',
    );
    expect(repoPathOf(DOC, 'images/REL-0.1.0/vi/UG-01-1.png')).toBe(
      'docs/UG/images/REL-0.1.0/vi/UG-01-1.png',
    );
    expect(dataUri(new Uint8Array([1, 2]))).toBe('data:image/png;base64,AQI=');
  });

  it('bản xuất en dùng ảnh thư mục en; chưa có ảnh en thì dùng ảnh gốc', async () => {
    t = await createTempRepo();
    const vi1 = new Uint8Array([1]);
    const en1 = new Uint8Array([2]);
    const vi2 = new Uint8Array([3]);
    const done = await t.commit({
      files: [
        { path: DOC, content: SOURCE },
        { path: 'docs/UG/images/REL-0.1.0/vi/UG-01-1.png', content: vi1 },
        { path: 'docs/UG/images/REL-0.1.0/en/UG-01-1.png', content: en1 },
        { path: 'docs/UG/images/REL-0.1.0/vi/UG-01-2.png', content: vi2 },
      ],
      message: 'ảnh',
    });
    expect(done.ok).toBe(true);
    const en = await imagesOf(t.repo, 'HEAD', DOC, SOURCE, 'en');
    expect(en.ok && [...en.value]).toEqual([
      ['images/REL-0.1.0/vi/UG-01-1.png', en1],
      ['images/REL-0.1.0/vi/UG-01-2.png', vi2],
    ]);
    const vi = await imagesOf(t.repo, 'HEAD', DOC, SOURCE, 'vi');
    expect(vi.ok && vi.value.get('images/REL-0.1.0/vi/UG-01-1.png')).toEqual(vi1);
  });
});
