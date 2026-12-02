/**
 * Trạng thái của các thực thể giai đoạn 7 (mục 4 của DDD-07; TSK-159). Hàm thuần.
 *
 * - Văn bản cho phép: hiệu lực là giá trị tính tại thời điểm `t` theo BR-S7-21; văn bản không sửa được.
 * - Phát hiện bảo mật: trạng thái lưu, chuyển theo sơ đồ (mở lại từ Chấp nhận rủi ro về Đang xử lý).
 * - REL: trạng thái lưu (BR-S7-24); rời Dự kiến chỉ qua `recordDeployment`, sau khi cổng 7 Đã ký.
 */
import type { FindingStatus, PentestPermit, ReleaseStatus } from './model.js';

export type PermitValidity = 'not_yet' | 'valid' | 'expired';

/**
 * Hiệu lực của văn bản tại `t` (BR-S7-21): có tệp, có người cho phép và `startsAt ≤ t ≤ endsAt` (hai
 * đầu tính là còn hiệu lực). Ví dụ của SRS: văn bản tới 18:00 thì yêu cầu lúc 18:00 được chạy, 18:01
 * bị từ chối.
 */
export function permitValidity(
  p: Pick<PentestPermit, 'startsAt' | 'endsAt' | 'file' | 'grantedBy'>,
  t: Date,
): PermitValidity {
  const now = t.getTime();
  if (now < Date.parse(p.startsAt)) return 'not_yet';
  if (now > Date.parse(p.endsAt) || p.file.trim() === '' || p.grantedBy.trim() === '')
    return 'expired';
  return 'valid';
}

/** Chuyển trạng thái được phép của phát hiện bảo mật (sơ đồ ở mục 4 của DDD-07). */
const FINDING_MOVES: Readonly<Record<FindingStatus, readonly FindingStatus[]>> = {
  new: ['in_progress', 'risk_accepted'],
  in_progress: ['resolved', 'risk_accepted'],
  risk_accepted: ['in_progress'],
  resolved: [],
};

/** Phát hiện chuyển được từ `from` sang `to` không. */
export function canMoveFinding(from: FindingStatus, to: FindingStatus): boolean {
  return FINDING_MOVES[from].includes(to);
}

/** Hành động làm đổi trạng thái REL. Chỉ `recordDeployment` đổi được trạng thái. */
export type ReleaseAction = 'recordDeployment' | 'edit';

const RELEASE_MOVES: Readonly<Record<ReleaseStatus, readonly ReleaseStatus[]>> = {
  planned: ['deployed', 'failed'],
  deployed: ['rolled_back'],
  failed: ['rolled_back'],
  rolled_back: [],
};

/**
 * REL chuyển được từ `from` sang `to` qua hành động `action` không (BR-S7-24). Mọi chuyển trạng thái
 * chỉ đi qua `recordDeployment`; việc kiểm cổng 7 Đã ký (ERR-S7-08) thuộc nơi gọi.
 */
export function canMoveRelease(
  from: ReleaseStatus,
  to: ReleaseStatus,
  action: ReleaseAction,
): boolean {
  return action === 'recordDeployment' && RELEASE_MOVES[from].includes(to);
}

/**
 * Trạng thái REL sau khi ghi kết quả triển khai (mục 5.6 của DDD-07): `rolledBack` đúng là Đã rollback;
 * không thì `success` quyết định Đã triển khai hay Triển khai thất bại.
 */
export function releaseStatusAfter(input: {
  readonly success: boolean;
  readonly rolledBack: boolean;
}): ReleaseStatus {
  if (input.rolledBack) return 'rolled_back';
  return input.success ? 'deployed' : 'failed';
}
