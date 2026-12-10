/**
 * Bản đọc `plans/<đợt>.md` của kế hoạch (mục 5.1 của DDD-05; ADR-023; TSK-121): sinh lại ở mỗi lần
 * duyệt, không phải nguồn dữ liệu. Các mục: phạm vi của đợt; cách tiếp cận; thứ tự xây theo lớp và các
 * mốc; bảng TSK theo thứ tự tô-pô; bảng bước của từng TSK; bảng phủ thiết kế; mục để lại; rủi ro và giả
 * định; lịch sử bản sửa đổi. Hàm thuần, cùng đầu vào cho cùng văn bản.
 */
import { planCoverage, type DesignModel } from './coverage.js';
import type { Task, WorkPlan } from './model.js';
import { topoOrder } from './topo.js';

const LAYER_NAMES: Record<string, string> = {
  database: 'Cơ sở dữ liệu',
  backend: 'Backend',
  api: 'API',
  frontend: 'Frontend',
  integration: 'Tích hợp',
  other: 'Khác',
};
export const KIND_NAMES = {
  entity: 'Thực thể',
  endpoint: 'Điểm cuối',
  screen: 'Màn hình',
  integration: 'Tích hợp',
} as const;
export const STATUS_NAMES: Record<string, string> = {
  new: 'Mới',
  ready: 'Sẵn sàng',
  in_progress: 'Đang làm',
  awaiting_accept: 'Chờ nhận',
  accepted: 'Đã nhận',
  not_applicable: 'Không áp dụng',
};
const PLAN_STATUS: Record<string, string> = {
  draft: 'Chưa duyệt',
  approved: 'Đã duyệt',
  revising: 'Đang sửa đổi',
};

/** Ô bảng Markdown: một dòng, thoát `|`. */
const cell = (s: string | undefined) =>
  (s ?? '').replace(/\r?\n/g, ' ').replaceAll('|', '\\|').trim();
const percent = (n: number) => `${n.toFixed(1).replace('.', ',')} %`;

/** Nội dung `plans/<đợt>.md`. `tasks`: mọi TSK của mọi đợt. */
export function renderPlan(plan: WorkPlan, tasks: readonly Task[], model: DesignModel): string {
  const own = tasks.filter((t) => t.batch === plan.batch);
  const live = own.filter((t) => t.status !== 'not_applicable');
  const { order, cycle } = topoOrder(live);
  const ordered = [...order, ...live.filter((t) => cycle.includes(t.code))];
  const coverage = planCoverage(plan, tasks, model);
  const out: string[] = [];
  const A = (s = '') => out.push(s);

  A(`# Kế hoạch triển khai chi tiết đợt ${plan.batch}`);
  A();
  A(
    `Bản đọc do SDLC Studio sinh lại khi duyệt; nguồn dữ liệu là \`plans/${plan.batch}.yaml\` và các tệp \`tasks/TSK-<nnn>.yaml\`.`,
  );
  A();
  A('| Mục | Nội dung |');
  A('|---|---|');
  A(`| Trạng thái | ${PLAN_STATUS[plan.status] ?? plan.status} |`);
  A(`| Số bản | ${plan.version} |`);
  if (plan.approvedBy) A(`| Người duyệt | ${cell(plan.approvedBy)}, ${plan.approvedAt ?? ''} |`);
  A(`| Commit cơ sở | \`${plan.baselineCommit}\` |`);
  A();
  A('## 1. Phạm vi của đợt');
  A();
  A(`FR: ${plan.frCodes.join(', ')}.`);
  if ((plan.defCodes ?? []).length > 0) A(`DEF: ${(plan.defCodes ?? []).join(', ')}.`);
  A(
    `Số TSK: ${live.length} (không tính ${own.length - live.length} TSK không áp dụng). Mục thiết kế: ${coverage.total}; tỷ lệ phủ ${percent(coverage.coveragePercent)}.`,
  );
  A();
  A('## 2. Cách tiếp cận');
  A();
  A(plan.approach.trim());
  A();
  A('## 3. Thứ tự xây và các mốc');
  A();
  A(`Thứ tự xây theo lớp: ${plan.buildOrder.map((l) => LAYER_NAMES[l] ?? l).join(', ')}.`);
  A();
  for (const m of plan.milestones ?? []) A(`- ${m}`);
  if ((plan.milestones ?? []).length > 0) A();
  A('## 4. Bảng TSK');
  A();
  A('| Mã | Mô tả | Lớp | Mốc | CMP | FR, DEF | Phụ thuộc | Trạng thái |');
  A('|---|---|---|---|---|---|---|---|');
  for (const t of ordered)
    A(
      `| ${t.code} | ${cell(t.description)} | ${LAYER_NAMES[t.layer] ?? t.layer ?? ''} | ${cell(t.milestone?.split('. ')[0])} | ${t.cmp} | ${[...(t.frCodes ?? []), ...(t.defCodes ?? [])].join(', ')} | ${(t.dependsOn ?? []).join(', ')} | ${STATUS_NAMES[t.status] ?? t.status} |`,
    );
  A();
  A('## 5. Bước thực hiện');
  A();
  for (const t of ordered) {
    A(`### ${t.code}. ${cell(t.description)}`);
    A();
    A('| Bước | Việc | Tệp dự kiến | BR | Kiểm chứng |');
    A('|---|---|---|---|---|');
    for (const s of t.steps ?? [])
      A(
        `| ${s.order} | ${cell(s.action)} | ${(s.files ?? []).map((f) => `\`${f}\``).join(', ')} | ${(s.brCodes ?? []).join(', ')} | ${cell(s.verify)} |`,
      );
    A();
    A(`Điều kiện hoàn thành: ${cell(t.doneCriteria)}`);
    A();
  }
  A('## 6. Bảng phủ thiết kế');
  A();
  A(
    `Theo BR-S5-26. Tổng ${coverage.total} mục, được phủ ${coverage.covered} mục, tỷ lệ phủ ${percent(coverage.coveragePercent)}.`,
  );
  A();
  A('| Loại | Mục thiết kế | TSK của đợt | Ghi chú |');
  A('|---|---|---|---|');
  for (const r of coverage.rows) {
    const note =
      r.tasks.length > 0
        ? ''
        : r.earlier.length > 0
          ? `Đã có TSK ở đợt khác: ${r.earlier.join(', ')}`
          : r.deferred !== undefined
            ? 'Để lại'
            : 'CHƯA PHỦ';
    A(`| ${KIND_NAMES[r.kind]} | \`${r.ref}\` | ${r.tasks.join(', ') || 'Không'} | ${note} |`);
  }
  A();
  A('## 7. Mục thiết kế để lại');
  A();
  if ((plan.deferred ?? []).length === 0) A('Không có.');
  else {
    A('| Mục thiết kế | Lý do để lại |');
    A('|---|---|');
    for (const d of plan.deferred ?? []) A(`| \`${d.ref}\` | ${cell(d.reason)} |`);
  }
  A();
  A('## 8. Rủi ro và giả định');
  A();
  A(plan.risks?.trim() || 'Không có.');
  A();
  A('## 9. Lịch sử bản sửa đổi');
  A();
  if ((plan.revisions ?? []).length === 0) A('Chưa có bản sửa đổi.');
  else {
    A('| Bản | Lý do | Người mở | Người duyệt | TSK thay đổi |');
    A('|---|---|---|---|---|');
    for (const r of plan.revisions ?? [])
      A(
        `| ${r.number} | ${cell(r.reason)} | ${cell(r.openedBy)}, ${r.openedAt} | ${r.approvedBy ? `${cell(r.approvedBy)}, ${r.approvedAt ?? ''}` : 'Chưa duyệt'} | ${r.changedTasks.join(', ')} |`,
      );
  }
  return `${out.join('\n')}\n`;
}
