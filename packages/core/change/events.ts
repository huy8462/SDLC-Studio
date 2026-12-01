/**
 * Sự kiện của CMP-10 cho thành phần khác (mục 5.8 của DDD-05; TSK-122): `cr.approved` phát sau khi
 * commit duyệt CR thành công, kèm bản ghi CR (danh sách tác động trong đó). Giai đoạn 5 (CMP-25) nghe
 * sự kiện này để gắn dấu cần rà lại cho TSK.
 *
 * Bộ phát là một đối tượng do bên ghép nối tạo (máy chủ web, dòng lệnh) và đặt vào `ProjectContext`,
 * không phải biến toàn cục. Lỗi của một bộ nghe không làm hỏng việc duyệt CR (commit đã có): bộ phát
 * gom lỗi và trả về cho bên gọi ghi nhật ký.
 */
import type { OpenedProject, ProjectContext } from '../project/context.js';
import type { Actor } from '../project/model.js';
import type { CrRecord } from './model.js';

export interface CrApprovedEvent {
  readonly ctx: Pick<ProjectContext, 'paths' | 'commitOptions' | 'clock'>;
  readonly opened: OpenedProject;
  readonly actor: Actor;
  readonly cr: CrRecord;
  /** Commit duyệt CR. */
  readonly commit: string;
}

export type CrApprovedListener = (event: CrApprovedEvent) => unknown;

export interface CrEvents {
  /** Đăng ký bộ nghe; trả hàm hủy đăng ký. */
  onCrApproved(listener: CrApprovedListener): () => void;
  /** Gọi lần lượt từng bộ nghe theo thứ tự đăng ký; trả các lỗi bắt được. */
  emitCrApproved(event: CrApprovedEvent): Promise<readonly unknown[]>;
}

export function createCrEvents(): CrEvents {
  const listeners: CrApprovedListener[] = [];
  return {
    onCrApproved(listener) {
      listeners.push(listener);
      return () => {
        const i = listeners.indexOf(listener);
        if (i !== -1) listeners.splice(i, 1);
      };
    },
    async emitCrApproved(event) {
      const errors: unknown[] = [];
      for (const l of [...listeners]) {
        try {
          const r = await l(event);
          if (isFailedResult(r)) errors.push(r.error);
        } catch (e) {
          errors.push(e);
        }
      }
      return errors;
    },
  };
}

/** Bộ nghe trả `Result` lỗi cũng được tính là lỗi. */
function isFailedResult(r: unknown): r is { ok: false; error: unknown } {
  return typeof r === 'object' && r !== null && (r as { ok?: unknown }).ok === false;
}
