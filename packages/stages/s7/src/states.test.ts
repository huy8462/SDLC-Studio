/** Trạng thái giai đoạn 7 (TSK-159; mục 4 của DDD-07, BR-S7-21, BR-S7-24). */
import { describe, expect, it } from 'vitest';

import { RELEASE_STATUSES } from './model.js';
import { canMoveFinding, canMoveRelease, permitValidity, releaseStatusAfter } from './states.js';

const PERMIT = {
  startsAt: '2026-12-01T01:00:00Z',
  endsAt: '2026-12-05T11:00:00Z',
  file: 'permits/001.pdf',
  grantedBy: 'Huy',
};

describe('hiệu lực văn bản cho phép (BR-S7-21)', () => {
  it('ví dụ của SRS: tới 18:00 thì 18:00 được chạy, 18:01 hết hạn; trước thời điểm bắt đầu là chưa hiệu lực', () => {
    expect(permitValidity(PERMIT, new Date('2026-12-05T11:00:00Z'))).toBe('valid');
    expect(permitValidity(PERMIT, new Date('2026-12-05T11:01:00Z'))).toBe('expired');
    expect(permitValidity(PERMIT, new Date('2026-12-01T00:59:59Z'))).toBe('not_yet');
    expect(permitValidity(PERMIT, new Date('2026-12-01T01:00:00Z'))).toBe('valid');
    expect(permitValidity({ ...PERMIT, grantedBy: ' ' }, new Date('2026-12-02T00:00:00Z'))).toBe(
      'expired',
    );
  });
});

describe('REL (BR-S7-24)', () => {
  it('REL chuyển planned sang deployed chỉ qua recordDeployment', () => {
    expect(canMoveRelease('planned', 'deployed', 'recordDeployment')).toBe(true);
    expect(canMoveRelease('planned', 'deployed', 'edit')).toBe(false);
    expect(canMoveRelease('planned', 'failed', 'recordDeployment')).toBe(true);
    expect(canMoveRelease('planned', 'rolled_back', 'recordDeployment')).toBe(false);
    expect(canMoveRelease('deployed', 'rolled_back', 'recordDeployment')).toBe(true);
    expect(canMoveRelease('failed', 'rolled_back', 'recordDeployment')).toBe(true);
    for (const to of RELEASE_STATUSES) {
      expect(canMoveRelease('rolled_back', to, 'recordDeployment')).toBe(false);
    }
  });

  it('trạng thái sau khi ghi kết quả triển khai', () => {
    expect(releaseStatusAfter({ success: true, rolledBack: false })).toBe('deployed');
    expect(releaseStatusAfter({ success: false, rolledBack: false })).toBe('failed');
    expect(releaseStatusAfter({ success: true, rolledBack: true })).toBe('rolled_back');
  });
});

describe('phát hiện bảo mật', () => {
  it('chuyển theo sơ đồ; mở lại từ Chấp nhận rủi ro về Đang xử lý', () => {
    expect(canMoveFinding('new', 'in_progress')).toBe(true);
    expect(canMoveFinding('new', 'risk_accepted')).toBe(true);
    expect(canMoveFinding('new', 'resolved')).toBe(false);
    expect(canMoveFinding('in_progress', 'resolved')).toBe(true);
    expect(canMoveFinding('risk_accepted', 'in_progress')).toBe(true);
    expect(canMoveFinding('resolved', 'in_progress')).toBe(false);
  });
});
