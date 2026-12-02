import { describe, expect, it } from 'vitest';

import { unsafeTools } from '@sdlc-studio/core/agent';

import { AGENT_REGISTRY } from './agents.js';
import { MERMAID_FRAME_PATH, SECURITY_HEADERS, securityHeadersFor } from './security.js';

describe('tiêu đề an toàn theo đường dẫn', () => {
  it('mọi trang giữ default-src self; chỉ khung vẽ mermaid được kiểu nội tuyến', () => {
    expect(securityHeadersFor('/p/X/doc/SRS-00')).toBe(SECURITY_HEADERS);
    expect(securityHeadersFor('/api/v1/session')['Content-Security-Policy']).toBe(
      "default-src 'self'",
    );
    const frame = securityHeadersFor(MERMAID_FRAME_PATH);
    expect(frame['Content-Security-Policy']).toBe(
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'",
    );
    expect(frame['X-Frame-Options']).toBe('SAMEORIGIN');
    expect(frame['Content-Security-Policy']).not.toContain('script-src');
  });
});

describe('công cụ của tác tử (TSK-113)', () => {
  it('không tác tử nào có shell tự do hoặc lệnh git đổi ref', () => {
    const bad = AGENT_REGISTRY.flatMap((d) =>
      unsafeTools(d.allowedTools).map((t) => `${d.agentType}: ${t}`),
    );
    expect(bad).toEqual([]);
  });
});
