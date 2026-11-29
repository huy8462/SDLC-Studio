// Kiểm luật ranh giới mô-đun ở eslint.config.js (mục 4.1 của DDD tổng quan) bằng mã giả lập,
// để luật không bị tắt lặng lẽ. Mỗi trường hợp lint một tệp ảo đặt trong gói nguồn.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function boundaryErrors(filePath: string, code: string): Promise<number> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).filter((m) => m.ruleId === 'boundaries/dependencies').length;
}

const cases: [string, string, string, boolean][] = [
  // [mô tả, tệp nhập, câu import, được phép]
  ['core nhập core', 'packages/core/kernel/x.ts', "import './index.js';", true],
  ['core nhập server', 'packages/core/kernel/x.ts', "import '@sdlc-studio/server';", false],
  [
    'core nhập server bằng đường dẫn tương đối',
    'packages/core/kernel/x.ts',
    "import '../../server/src/index.js';",
    false,
  ],
  [
    'core nhập gói giai đoạn',
    'packages/core/kernel/x.ts',
    "import '@sdlc-studio/stage-s1';",
    false,
  ],
  ['core nhập cli', 'packages/core/kernel/x.ts', "import '@sdlc-studio/cli';", false],
  ['core nhập web', 'packages/core/kernel/x.ts', "import '../../web/src/index.js';", false],
  [
    'giai đoạn nhập core',
    'packages/stages/s1/src/x.ts',
    "import '@sdlc-studio/core/kernel';",
    true,
  ],
  ['giai đoạn nhập chính nó', 'packages/stages/s1/src/x.ts', "import './index.js';", true],
  [
    'giai đoạn nhập giai đoạn khác',
    'packages/stages/s1/src/x.ts',
    "import '@sdlc-studio/stage-s2';",
    false,
  ],
  ['giai đoạn nhập server', 'packages/stages/s1/src/x.ts', "import '@sdlc-studio/server';", false],
  [
    'server nhập core và giai đoạn',
    'packages/server/src/x.ts',
    "import '@sdlc-studio/core/kernel';\nimport '@sdlc-studio/stage-s5';",
    true,
  ],
  ['server nhập cli', 'packages/server/src/x.ts', "import '@sdlc-studio/cli';", false],
  [
    'cli nhập core và giai đoạn',
    'packages/cli/src/x.ts',
    "import '@sdlc-studio/core/kernel';\nimport '@sdlc-studio/stage-s3';",
    true,
  ],
  // Lệnh `sdlc serve` khởi động CMP-15 (mục 5.17 của DDD-00); đề xuất của yêu cầu thay đổi số 10.
  ['cli nhập server', 'packages/cli/src/x.ts', "import '@sdlc-studio/server';", true],
  ['web nhập core', 'packages/web/src/x.ts', "import '@sdlc-studio/core/kernel';", false],
  ['web nhập server', 'packages/web/src/x.ts', "import '@sdlc-studio/server';", false],
];

describe('luật ranh giới mô-đun', () => {
  it.each(cases)('%s', async (_name, filePath, code, allowed) => {
    const errors = await boundaryErrors(filePath, code);
    if (allowed) expect(errors).toBe(0);
    else expect(errors).toBeGreaterThan(0);
  });
});
