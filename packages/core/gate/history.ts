/**
 * Lịch sử hồ sơ ký của một cổng kèm hiệu lực của từng hồ sơ (`listSignoffs`; FR-GAT-14, FR-GAT-16;
 * BR-COR-04; TSK-046). Hiệu lực là giá trị tính trên đầu nhánh, hồ sơ không bao giờ bị sửa.
 */
import type { Repo } from '../git/index.js';
import { err, ok, type Result } from '../kernel/index.js';
import type { Project } from '../project/model.js';
import type { Signoff } from './model.js';
import { readGateInputs } from './stage-open.js';
import { signoffValidity, type SignoffValidity } from './state.js';

export type SignoffView = Signoff & { readonly validity: SignoffValidity };

/** Hồ sơ ký của cổng `gate`, mới nhất trước, kèm hiệu lực. */
export async function listSignoffs(
  repo: Repo,
  project: Pick<Project, 'gates'>,
  gate: number,
  commit = 'HEAD',
): Promise<Result<SignoffView[]>> {
  if (!Number.isInteger(gate) || gate < 1 || gate > 8) return err('SYS-02', { gate });
  const all = await readGateInputs(repo, commit, project);
  if (!all.ok) return all;
  const inputs = all.value.find((i) => i.gate === gate);
  if (inputs === undefined) return ok([]);
  return ok(
    [...inputs.records.signoffs]
      .reverse()
      .map((x) => ({ ...x, validity: signoffValidity(inputs, x) })),
  );
}
