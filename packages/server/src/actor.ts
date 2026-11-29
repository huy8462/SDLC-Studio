/**
 * Nạp dự án và `Actor` cho một yêu cầu (bước 4 của trình tự ở mục 5.15 của DDD-00): dự án theo
 * `projectId` (mã dự án) trong sổ đăng ký, người thực hiện là người dùng cục bộ với quyền và vai trò
 * ký đọc từ `users.yaml` của dự án. Máy chủ không tự kiểm quyền; hàm của lõi kiểm.
 */
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  loadActor,
  openProject,
  type Actor,
  type OpenedProject,
  type User,
} from '@sdlc-studio/core/project';

import type { Call } from './app.js';

/** Người dùng cục bộ; bản cài đặt chưa thiết lập lần đầu thì từ chối (ERR-PRJ-05). */
export function localUser(call: Pick<Call, 'config'>): Result<User> {
  const user = call.config.localUser;
  return user === undefined ? err('ERR-PRJ-05', { action: 'setup.required' }) : ok(user);
}

/** Dự án của tham số đường dẫn `projectId` và người thực hiện trong dự án đó. */
export async function projectAndActor(
  call: Pick<Call, 'config' | 'ctx' | 'params'>,
): Promise<Result<{ opened: OpenedProject; actor: Actor }>> {
  const user = localUser(call);
  if (!user.ok) return user;
  const opened = await openProject(call.ctx, call.params['projectId'] ?? '');
  if (!opened.ok) return opened;
  return ok({ opened: opened.value, actor: loadActor(opened.value, user.value) });
}
