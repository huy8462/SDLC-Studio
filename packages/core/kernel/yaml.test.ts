import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { compileSchema } from './schema.js';
import { parseYaml, parseYamlValue, setYamlScalar, stringifyYaml, toYamlText } from './yaml.js';

const repoRoot = new URL('../../../', import.meta.url);

function yamlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return yamlFiles(path);
    return /\.ya?ml$/.test(name) ? [path] : [];
  });
}

describe('YAML', () => {
  const sdlcDir = fileURLToPath(new URL('.sdlc/', repoRoot));
  const files = yamlFiles(sdlcDir);

  it('repo có tệp YAML mẫu trong .sdlc', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files.map((f) => [relative(sdlcDir, f), f]))(
    'đọc rồi ghi lại .sdlc/%s cho kết quả giống từng byte',
    (_name, file) => {
      const text = readFileSync(file, 'utf8');
      const parsed = parseYaml(text, file);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(toYamlText(parsed.value)).toBe(text);
    },
  );

  it('sửa một giá trị chỉ đổi đúng chỗ đó, giữ chú thích, kiểu viết và thứ tự khóa', () => {
    const text =
      '# chú thích\ncode: TSK-005\nstatus: ready # trạng thái\nsummary: {a: 1, b: 2}\n' +
      "title: 'Kiểu dùng chung'\nsteps:\n  - order: 1\n";
    const parsed = parseYaml(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const file = parsed.value;
    expect(setYamlScalar(file, ['status'], 'done').ok).toBe(true);
    expect(setYamlScalar(file, ['summary', 'b'], 3).ok).toBe(true);
    expect(setYamlScalar(file, ['title'], "Lõi's types").ok).toBe(true);
    expect(setYamlScalar(file, ['steps', 0, 'order'], '2').ok).toBe(true);
    const out = toYamlText(file);
    expect(out).toBe(
      '# chú thích\ncode: TSK-005\nstatus: done # trạng thái\nsummary: {a: 1, b: 3}\n' +
        "title: 'Lõi''s types'\nsteps:\n  - order: \"2\"\n",
    );
    expect(parseYamlValue(out)).toEqual({
      ok: true,
      value: {
        code: 'TSK-005',
        status: 'done',
        summary: { a: 1, b: 3 },
        title: "Lõi's types",
        steps: [{ order: '2' }],
      },
    });
  });

  it('sửa chỗ không phải giá trị đơn thì báo lỗi', () => {
    const parsed = parseYaml('a:\n  b: 1\n');
    if (!parsed.ok) throw new Error('parse');
    expect(setYamlScalar(parsed.value, ['a'], 1).ok).toBe(false);
    expect(setYamlScalar(parsed.value, ['x'], 1).ok).toBe(false);
  });

  it('tệp có hai tài liệu thì báo lỗi', () => {
    const r = parseYaml('a: 1\n---\nb: 2\n', 'x.yaml');
    expect(r.ok ? '' : r.error.code).toBe('ERR-TRC-01');
  });

  it('ghi giá trị mới theo thứ tự khóa chèn vào, danh sách không thụt lề', () => {
    expect(stringifyYaml({ z: 1, a: [{ order: 1, files: ['x'] }] })).toBe(
      'z: 1\na:\n- order: 1\n  files:\n  - x\n',
    );
  });

  it('cú pháp sai trả ERR-TRC-01 kèm tên tệp và dòng', () => {
    const r = parseYamlValue('a: 1\nb: [1, 2\nc: 3\n', '.sdlc/x.yaml');
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.code).toBe('ERR-TRC-01');
    expect(r.error.params['file']).toBe('.sdlc/x.yaml');
    expect(r.error.params['line']).toBeGreaterThan(0);
  });
});

describe('Kiểm lược đồ', () => {
  const check = compileSchema<{ code: string; at: string }>({
    type: 'object',
    required: ['code', 'at'],
    properties: {
      code: { type: 'string', pattern: '^TSK-\\d{3}$' },
      at: { type: 'string', format: 'date-time' },
    },
    additionalProperties: false,
  });

  it('dữ liệu đúng lược đồ', () => {
    expect(check({ code: 'TSK-005', at: '2026-11-29T07:13:59Z' })).toEqual({
      ok: true,
      value: { code: 'TSK-005', at: '2026-11-29T07:13:59Z' },
    });
  });

  it('sai lược đồ trả ERR-TRC-01 mặc định, hoặc mã do nơi gọi chọn', () => {
    const r = check({ code: 'X', at: 'hôm qua' }, { file: '.sdlc/t.yaml' });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.error.code).toBe('ERR-TRC-01');
    expect(r.error.params['file']).toBe('.sdlc/t.yaml');
    expect(String(r.error.params['reason'])).toContain('/code');
    const r2 = check({}, { code: 'SYS-02' });
    expect(r2.ok ? '' : r2.error.code).toBe('SYS-02');
  });
});
