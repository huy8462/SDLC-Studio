/**
 * Thiết lập lần đầu (SCR-01; điểm cuối `completeSetup`; FR-PRJ-08): tạo người dùng cục bộ của bản
 * cài đặt. Ở Pha 0 đến Pha 2 người này giữ cả bốn quyền và mọi vai trò ký của mọi dự án họ tạo.
 */
import { readInstallConfig, updateInstallConfig, type InstallPaths } from '../install/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import type { UpdateConfigOptions } from '../install/index.js';
import { USER_ID_PATTERN, type Language, type User } from './model.js';

export interface SetupInput {
  readonly displayName: string;
  /** Tùy chọn theo đề xuất của yêu cầu thay đổi số 10 (SCR-01 chỉ có hai trường). */
  readonly email?: string;
  readonly uiLanguage: Language;
}

const EMAIL = /^[^\s<>@]+@[^\s<>@]+$/;

/**
 * Định danh người dùng từ tên hiển thị: bỏ dấu tiếng Việt, chữ thường, ký tự khác chữ số thành
 * gạch nối, tối đa 40 ký tự; ngắn hơn 3 ký tự thì thêm hậu tố. `taken` là các định danh đã dùng.
 */
export function userIdFrom(displayName: string, taken: readonly string[] = []): string {
  const base =
    displayName
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36)
      .replace(/-+$/, '') || 'user';
  const padded = base.length >= 3 ? base : `${base}-01`;
  if (!taken.includes(padded)) return padded;
  for (let n = 2; ; n += 1) {
    const candidate = `${padded}-${n}`;
    if (!taken.includes(candidate)) return candidate;
  }
}

/** Kiểm tên hiển thị và địa chỉ thư; sai thì SYS-02 kèm tên trường. */
export function checkUserInput(input: {
  readonly displayName: string;
  readonly email?: string;
}): Result<void> {
  const name = input.displayName.trim();
  if (name.length < 1 || name.length > 100) return err('SYS-02', { field: 'displayName' });
  if (input.email !== undefined && input.email !== '' && !EMAIL.test(input.email)) {
    return err('SYS-02', { field: 'email' });
  }
  return ok();
}

/**
 * Tạo người dùng cục bộ, lưu vào `config.yaml`. Bản cài đặt đã thiết lập thì từ chối với
 * ERR-PRJ-05 (SCR-01 chỉ dùng ở lần chạy đầu).
 */
export async function completeSetup(
  paths: InstallPaths,
  input: SetupInput,
  options: UpdateConfigOptions = {},
): Promise<Result<User>> {
  const checked = checkUserInput(input);
  if (!checked.ok) return checked;
  const current = await readInstallConfig(paths);
  if (!current.ok) return current;
  if (current.value.localUser !== undefined) return err('ERR-PRJ-05', { action: 'setup' });
  const user: User = {
    id: userIdFrom(input.displayName),
    displayName: input.displayName.trim(),
    ...(input.email ? { email: input.email } : {}),
    uiLanguage: input.uiLanguage,
  };
  if (!USER_ID_PATTERN.test(user.id)) return err('SYS-02', { field: 'displayName' });
  const saved = await updateInstallConfig(
    paths,
    (config) =>
      config.localUser !== undefined
        ? err('ERR-PRJ-05', { action: 'setup' })
        : ok({ ...config, localUser: user }),
    options,
  );
  return saved.ok ? ok(user) : saved;
}
