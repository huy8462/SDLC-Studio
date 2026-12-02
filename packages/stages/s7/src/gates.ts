/**
 * Trạng thái cổng tại đầu nhánh cho các quy tắc của giai đoạn 7: REL chỉ ghi kết quả triển khai sau
 * khi cổng 7 Đã ký (ERR-S7-08, mục 5.6 của DDD-07); mục checklist `ops_docs` Hoàn thành khi cổng 8 Đã
 * ký (BR-S7-25, mục 5.5). Test thay hàm đọc bằng `GateStatusOf`.
 */
import { gateStates, readGateInputs, type GateState } from '@sdlc-studio/core/gate';
import { ok, type Result } from '@sdlc-studio/core/kernel';
import type { OpenedProject } from '@sdlc-studio/core/project';

export type GateStatusOf = (gate: number) => Promise<Result<GateState['status']>>;

/** Hàm đọc trạng thái cổng của dự án tại đầu nhánh. */
export function gateStatusReader(opened: OpenedProject): GateStatusOf {
  let cached: Promise<Result<readonly GateState[]>> | undefined;
  return async (gate) => {
    cached ??= readGateInputs(opened.repo, 'HEAD', opened.project.value).then((r) =>
      r.ok ? ok(gateStates(r.value)) : r,
    );
    const states = await cached;
    if (!states.ok) return states;
    return ok(states.value.find((s) => s.gate === gate)?.status ?? 'not_open');
  };
}
