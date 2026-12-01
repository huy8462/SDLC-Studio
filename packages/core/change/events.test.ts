/** Bộ phát sự kiện `cr.approved` (TSK-122; mục 5.8 của DDD-05). */
import { describe, expect, it } from 'vitest';

import { createCrEvents, type CrApprovedEvent } from './events.js';

const EVENT = { cr: { code: 'CR-01' }, commit: 'c' } as unknown as CrApprovedEvent;

describe('createCrEvents', () => {
  it('gọi bộ nghe theo thứ tự đăng ký, gom lỗi ném ra và Result lỗi, hủy đăng ký được', async () => {
    const events = createCrEvents();
    const seen: string[] = [];
    events.onCrApproved(() => seen.push('a'));
    const off = events.onCrApproved(async () => {
      seen.push('b');
      return { ok: false, error: { code: 'SYS-01' } };
    });
    events.onCrApproved(() => {
      seen.push('c');
      throw new Error('hỏng');
    });
    const errors = await events.emitCrApproved(EVENT);
    expect(seen).toEqual(['a', 'b', 'c']);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toEqual({ code: 'SYS-01' });
    off();
    off();
    seen.length = 0;
    await events.emitCrApproved(EVENT);
    expect(seen).toEqual(['a', 'c']);
  });
});
