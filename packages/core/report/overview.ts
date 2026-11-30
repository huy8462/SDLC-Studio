/**
 * Tổng quan dự án (CMP-11; điểm cuối `getProjectOverview`; FR-PRJ-05; SCR-04).
 *
 * 8 giai đoạn với trạng thái cổng tính từ hồ sơ cổng (mục 4.3 của DDD-00; TSK-047); tỷ lệ truy vết
 * từng cặp tầng lấy từ `coverage` của CMP-03 trên commit đầu nhánh (cùng kết quả với `sdlc
 * check`); số CR theo trạng thái do CMP-10 truyền vào (trước TSK-070 bằng 0).
 */
import type { Repo } from '../git/index.js';
import { gateStates, readGateInputs, type ActiveCr, type GateState } from '../gate/index.js';
import { ok, type Result } from '../kernel/index.js';
import type { Project } from '../project/model.js';
import { checkTrace, type BuildOptions, type CoverageRow } from '../trace/index.js';

/** Tổng quan dự án (`ProjectOverview`). */
export interface ProjectOverview {
  readonly project: Project;
  readonly gates: readonly GateState[];
  readonly coverage: readonly CoverageRow[];
  readonly crNew: number;
  readonly crApproved: number;
  readonly crInProgress: number;
}

/** Tổng quan của dự án tại đầu nhánh. `options` như của `sdlc check` (bộ nạp mã của gói giai đoạn). */
export async function getProjectOverview(
  repo: Repo,
  project: Project,
  options: BuildOptions = {},
  activeCrs: readonly ActiveCr[] = [],
): Promise<Result<ProjectOverview>> {
  const report = await checkTrace({ repo, commit: 'HEAD' }, options);
  if (!report.ok) return report;
  const inputs = await readGateInputs(repo, report.value.commit, project, activeCrs);
  if (!inputs.ok) return inputs;
  return ok({
    project,
    gates: gateStates(inputs.value),
    coverage: report.value.coverage,
    crNew: 0,
    crApproved: 0,
    crInProgress: 0,
  });
}
