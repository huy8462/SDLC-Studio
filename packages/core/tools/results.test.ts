import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { MAX_FINDINGS, readJsonMap, readJunit, readResult, readSarif } from './results.js';

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), 'utf8');

describe('đọc kết quả công cụ (TSK-118; BR-S5-24)', () => {
  it('BR-S5-24: SARIF có 1 phát hiện warning, highLevel = error thì đạt; đổi thành error thì không đạt', () => {
    const sarif = fixture('eslint.sarif');
    const r = readSarif(sarif, 'error');
    expect(r.outcome).toBe('pass');
    expect(r.findings).toEqual([
      {
        level: 'warning',
        location: 'repo/src/a.ts:3',
        description: "no-unused-vars: 'x' is assigned a value but never used.",
      },
    ]);
    expect(
      readSarif(sarif.replace('"level": "warning"', '"level": "error"'), 'error').outcome,
    ).toBe('fail');
    // Ngưỡng thấp hơn: warning cũng là "cao".
    expect(readSarif(sarif, 'warning').outcome).toBe('fail');
    // Thiếu level: theo SARIF là warning; none là note.
    expect(readSarif(sarif.replace('"level": "warning",', ''), 'error').findings[0]?.level).toBe(
      'warning',
    );
    expect(
      readSarif(sarif.replace('"level": "warning"', '"level": "none"'), 'error').findings[0]?.level,
    ).toBe('note');
  });

  it('DEF-P4-048: highLevel là tên mức trong thang của công cụ (high): high, critical không đạt; medium đạt', () => {
    const sarif = (sev: string) =>
      JSON.stringify({
        version: '2.1.0',
        runs: [
          {
            results: [
              {
                level: 'warning',
                ruleId: 'r1',
                message: { text: 'm' },
                properties: { severity: sev },
              },
            ],
          },
        ],
      });
    expect(readSarif(sarif('high'), 'high').outcome).toBe('fail');
    expect(readSarif(sarif('CRITICAL'), 'high').outcome).toBe('fail');
    expect(readSarif(sarif('medium'), 'high').outcome).toBe('pass');
    expect(readSarif(sarif('moderate'), 'medium').outcome).toBe('fail');
    // Không có severity: điểm security-severity (CVSS), rồi mức SARIF (error là high).
    const cvss = (score: string) =>
      JSON.stringify({
        runs: [
          {
            results: [
              { level: 'note', message: { text: 'm' }, properties: { 'security-severity': score } },
            ],
          },
        ],
      });
    expect(readSarif(cvss('7.5'), 'high').outcome).toBe('fail');
    expect(readSarif(cvss('5.0'), 'high').outcome).toBe('pass');
    const plain = fixture('eslint.sarif');
    expect(readSarif(plain, 'high').outcome).toBe('pass');
    expect(readSarif(plain, 'medium').outcome).toBe('fail');
    // Tên lạ ngoài thang: chỉ đúng tên đó.
    expect(readSarif(sarif('P1'), 'p1').outcome).toBe('fail');
    expect(readSarif(sarif('P2'), 'p1').outcome).toBe('pass');
  });

  it('SARIF hỏng hoặc thiếu runs: không đạt kèm lý do', () => {
    expect(readSarif('không phải json')).toEqual({
      outcome: 'fail',
      findings: [{ level: 'error', description: 'Báo cáo SARIF không phải JSON hợp lệ' }],
    });
    expect(readSarif('{}').outcome).toBe('fail');
  });

  it('JUnit: đếm testcase không đạt, giải mã thực thể XML', () => {
    const r = readJunit(fixture('vitest.junit.xml'));
    expect(r.outcome).toBe('fail');
    expect(r.findings).toEqual([
      {
        level: 'error',
        location: 'src/a.test.ts',
        description: 'chia cho 0: expected 1 to be 2 // Object.is equality',
      },
    ]);
    const passing = fixture('vitest.junit.xml').replace(/<failure[\s\S]*?<\/failure>/, '');
    expect(readJunit(passing)).toEqual({ outcome: 'pass', findings: [] });
    expect(readJunit('<html/>').outcome).toBe('fail');
  });

  it('JSON có ánh xạ: số khác biệt ở gốc hoặc ở jsonPath', () => {
    expect(readJsonMap('[]').outcome).toBe('pass');
    const r = readJsonMap(
      JSON.stringify({
        result: { differences: [{ path: '/x', message: 'thiếu thuộc tính' }, 'lạ'] },
      }),
      'result.differences',
    );
    expect(r).toEqual({
      outcome: 'fail',
      findings: [
        { level: 'error', location: '/x', description: 'thiếu thuộc tính' },
        { level: 'error', description: 'lạ' },
      ],
    });
    expect(readJsonMap('{"a":1}', 'b').findings[0]?.description).toBe(
      'Báo cáo JSON không có mảng ở b',
    );
  });

  it('mã thoát; báo cáo vắng; số phát hiện được cắt', () => {
    expect(readResult({ resultMode: 'exit_code' }, 0, undefined).outcome).toBe('pass');
    expect(readResult({ resultMode: 'exit_code' }, 2, undefined).findings[0]?.description).toBe(
      'Mã thoát 2',
    );
    expect(readResult({ resultMode: 'sarif' }, 1, undefined).findings[0]?.description).toContain(
      'không ghi tệp báo cáo',
    );
    const many = JSON.stringify(Array.from({ length: MAX_FINDINGS + 5 }, (_, i) => `k${i}`));
    const capped = readJsonMap(many);
    expect(capped.findings).toHaveLength(MAX_FINDINGS + 1);
    expect(capped.findings.at(-1)?.description).toBe('Còn 5 phát hiện không hiện');
  });
});
