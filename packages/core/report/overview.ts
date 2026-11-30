/**
 * Tổng quan dự án (CMP-11; điểm cuối `getProjectOverview`; FR-PRJ-05; SCR-04).
 *
 * Ở Pha 0 (căn cứ thiết kế của TSK-018 ở PLAN-P0): 8 giai đoạn với cổng Chưa mở, vì bộ máy cổng
 * CMP-04 thuộc Pha 1; tỷ lệ truy vết từng cặp tầng lấy từ `coverage` của CMP-03 trên commit đầu
 * nhánh (cùng kết quả với `sdlc check`); số CR theo trạng thái bằng 0, vì CMP-10 thuộc Pha 1.
 */
import type { Repo } from '../git/index.js';
import { ok, type Result } from '../kernel/index.js';
import { GATE_COUNT, type Project } from '../project/index.js';
import { checkTrace, type BuildOptions, type CoverageRow } from '../trace/index.js';

/** Trạng thái cổng (`GateState`), phần thuộc tính mà Pha 0 điền. */
export interface GateStateView {
  readonly gate: number;
  readonly status: 'not_open';
  readonly part: 'whole';
}

/** Tổng quan dự án (`ProjectOverview`). */
export interface ProjectOverview {
  readonly project: Project;
  readonly gates: readonly GateStateView[];
  readonly coverage: readonly CoverageRow[];
  readonly crNew: number;
  readonly crApproved: number;
  readonly crInProgress: number;
}

/** Trạng thái 8 cổng ở Pha 0: mọi cổng Chưa mở (mục 7 của PLAN-P0, `GateState` để lại). */
export function phase0Gates(): GateStateView[] {
  return Array.from({ length: GATE_COUNT }, (_, i) => ({
    gate: i + 1,
    status: 'not_open',
    part: 'whole',
  }));
}

/** Tổng quan của dự án tại đầu nhánh. `options` như của `sdlc check` (bộ nạp mã của gói giai đoạn). */
export async function getProjectOverview(
  repo: Repo,
  project: Project,
  options: BuildOptions = {},
): Promise<Result<ProjectOverview>> {
  const report = await checkTrace({ repo, commit: 'HEAD' }, options);
  if (!report.ok) return report;
  return ok({
    project,
    gates: phase0Gates(),
    coverage: report.value.coverage,
    crNew: 0,
    crApproved: 0,
    crInProgress: 0,
  });
}
