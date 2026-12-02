import { describe, expect, it } from 'vitest';

import { CLI_FLAG_TABLES, compactDirs, MAX_ADD_DIRS } from './cli-flags.js';

describe('compactDirs: số --add-dir có giới hạn (test Windows Pha 2)', () => {
  it('ít thư mục: giữ nguyên, bỏ trùng và thư mục nằm trong thư mục khác', () => {
    expect(compactDirs(['/a/b', '/a/b', '/c'])).toEqual(['/a/b', '/c']);
    expect(compactDirs(['/a/b/c', '/a/b'])).toEqual(['/a/b']);
    expect(compactDirs(['C:\\x\\y', 'c:/x'])).toEqual(['c:/x']);
  });

  it('77 thư mục ảnh của một commit gộp về thư mục cha chung', () => {
    const base = 'C:\\Users\\A\\AppData\\Local\\Temp\\sdlc\\cache\\SDLC\\0123456789abcdef';
    const dirs = Array.from(
      { length: 77 },
      (_, i) => `${base}\\SCR-${String(i + 1).padStart(2, '0')}`,
    );
    const out = compactDirs([...dirs, 'C:\\packs\\default']);
    expect(out).toEqual([base, 'C:\\packs\\default']);
    expect(out.length).toBeLessThanOrEqual(MAX_ADD_DIRS);
  });

  it('nhánh khác độ sâu: nhánh sâu lên cha trước; không vượt quá gốc', () => {
    const deep = Array.from({ length: 10 }, (_, i) => `/d/e/f/${i}`);
    expect(compactDirs([...deep, '/z'], 3)).toEqual(['/d/e/f', '/z']);
    const roots = Array.from({ length: 5 }, (_, i) => `/r${i}`);
    expect(compactDirs(roots, 2).length).toBeGreaterThan(0);
  });

  it('bảng tham số dùng thư mục đã gộp', () => {
    const dirs = Array.from({ length: 30 }, (_, i) => `/cache/c1/SCR-${i}`);
    const args = CLI_FLAG_TABLES[0]?.build({ model: 'm', allowedTools: ['Read'], addDirs: dirs });
    expect(args?.filter((a) => a === '--add-dir')).toHaveLength(1);
    expect(args).toContain('/cache/c1');
  });
});

describe('quy tắc lệnh shell được phép (TSK-113)', () => {
  it('--tools nhận tên công cụ gốc, --allowedTools nhận nguyên quy tắc', () => {
    const args =
      CLI_FLAG_TABLES[0]?.build({
        model: 'm',
        allowedTools: ['Read', 'Edit', 'Bash(npm run build)', 'Bash(git diff:*)'],
      }) ?? [];
    const at = (flag: string) => args[args.indexOf(flag) + 1];
    expect(at('--tools')).toBe('Read,Edit,Bash');
    expect(at('--allowedTools')).toBe('Read,Edit,Bash(npm run build),Bash(git diff:*)');
  });
});
