// Môi trường SIT là phiên `sdlc serve` thứ hai (TSK-141): ghi hoặc cập nhật môi trường trong
// `environments.yaml` mà không đổi các môi trường khác.
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { withSitEnvironment } from './sit-env.mjs';

describe('withSitEnvironment', () => {
  it('tệp mới có một môi trường SIT', () => {
    expect(parse(withSitEnvironment('', 'sit-studio', 'http://127.0.0.1:4690'))).toEqual({
      environments: [
        {
          name: 'sit-studio',
          kind: 'sit',
          address: 'http://127.0.0.1:4690',
          isProduction: false,
          usesSampleData: true,
        },
      ],
    });
  });

  it('giữ môi trường khác, thay địa chỉ của môi trường cùng tên', () => {
    const before = `environments:
  - name: dev
    kind: dev
    isProduction: false
    usesSampleData: true
  - name: sit-studio
    kind: sit
    address: http://127.0.0.1:4691
    isProduction: false
    usesSampleData: true
    secretRef: sit
`;
    const after = parse(withSitEnvironment(before, 'sit-studio', 'http://127.0.0.1:4690'));
    expect(after.environments.map((e) => [e.name, e.address, e.secretRef])).toEqual([
      ['dev', undefined, undefined],
      ['sit-studio', 'http://127.0.0.1:4690', 'sit'],
    ]);
  });
});
