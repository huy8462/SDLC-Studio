/**
 * Làm nóng bộ đệm phân tích của các dự án đã đăng ký khi máy chủ khởi động và khi tạo dự án
 * (TSK-114 bước 1; NFR-09, L2 của test Windows Pha 2): lần mở tài liệu đầu tiên không phải chờ phân
 * tích mọi tệp Markdown. Chạy nền, lần lượt từng dự án; lỗi bị bỏ qua (yêu cầu thật sẽ báo lỗi).
 */
import { loadCrCodes } from '@sdlc-studio/core/change';
import { readInstallConfig } from '@sdlc-studio/core/install';
import {
  openProject,
  projectCache,
  statusResolver,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import { checkTrace } from '@sdlc-studio/core/trace';
import { loadTaskCodes } from '@sdlc-studio/stage-s5';
import { loadDefectCodes } from '@sdlc-studio/stage-s6';
import { loadReleaseCodes } from '@sdlc-studio/stage-s7';

/** Bộ nạp mã của gói giai đoạn, như của `sdlc check`, để web và dòng lệnh cho cùng tỷ lệ phủ. */
export const CODE_LOADERS = [loadTaskCodes, loadDefectCodes, loadReleaseCodes, loadCrCodes];

/** Dựng chỉ mục và trạng thái tài liệu tại đầu nhánh của dự án `code`. */
export async function warmProject(ctx: Pick<ProjectContext, 'paths'>, code: string): Promise<void> {
  const opened = await openProject(ctx, code);
  if (!opened.ok) return;
  const report = await checkTrace(
    { repo: opened.value.repo, commit: 'HEAD' },
    { loaders: CODE_LOADERS, ...projectCache(ctx, opened.value) },
  );
  if (!report.ok) return;
  await statusResolver(opened.value, report.value.commit);
}

/** Làm nóng mọi dự án đã đăng ký. */
export async function warmProjects(ctx: Pick<ProjectContext, 'paths'>): Promise<void> {
  const config = await readInstallConfig(ctx.paths);
  if (!config.ok) return;
  for (const p of config.value.projects) await warmProject(ctx, p.code);
}
