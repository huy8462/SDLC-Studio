// Quy chuẩn mã và luật ranh giới mô-đun của SDLC Studio (TSK-001, ADR-016).
// Quy tắc phụ thuộc theo mục 4.1 của DDD tổng quan:
//   core không nhập từ stages, server, web, cli;
//   stages/* chỉ nhập từ core, gói giai đoạn không nhập lẫn nhau;
//   server và cli nhập từ core và stages; cli nhập thêm server để chạy `sdlc serve`
//   (yêu cầu thay đổi số 10);
//   web chỉ nhập kiểu dữ liệu sinh từ openapi.yaml (thêm khi có tệp sinh, TSK lớp frontend).
import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      'docs/**',
      '.sdlc/**',
      'tools/plan/**',
      'tools/tsd-ddd/**',
      'tools/uiux/**',
      'coverage/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  {
    files: ['packages/web/**/*.{ts,tsx}', 'packages/server/public/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['packages/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: 'tsconfig.check.json',
          conditionNames: ['sdlc-source', 'types', 'import', 'node', 'default'],
        },
        node: true,
      },
      'boundaries/elements': [
        { type: 'core', pattern: 'packages/core' },
        { type: 'stage', pattern: 'packages/stages/*', capture: ['name'] },
        { type: 'server', pattern: 'packages/server' },
        { type: 'web', pattern: 'packages/web' },
        { type: 'cli', pattern: 'packages/cli' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        2,
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'core' } },
              allow: { to: { element: { type: 'core' } } },
            },
            {
              from: { element: { type: 'stage' } },
              allow: {
                to: {
                  element: [
                    { type: 'core' },
                    { type: 'stage', captured: { name: '{{ from.element.captured.name }}' } },
                  ],
                },
              },
            },
            {
              from: { element: { type: 'server' } },
              allow: { to: { element: { types: ['core', 'stage', 'server'] } } },
            },
            {
              from: { element: { type: 'cli' } },
              allow: { to: { element: { types: ['core', 'stage', 'server', 'cli'] } } },
            },
            {
              from: { element: { type: 'web' } },
              allow: { to: { element: { type: 'web' } } },
            },
          ],
        },
      ],
    },
  },
);
