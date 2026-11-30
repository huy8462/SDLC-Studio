/**
 * Định nghĩa một CHK và sổ đăng ký CHK (mục 6.1 của DDD tổng quan; ADR-011; TSK-042).
 *
 * Sổ gom CHK-COR dùng chung của lõi, CHK của gói giai đoạn và CHK của gói miền. Lõi không nạp gói
 * giai đoạn trực tiếp: nơi gọi (máy chủ, dòng lệnh) truyền danh sách CHK của các gói vào.
 */
import type { DocLanguage } from '../../docstore/index.js';
import type { Project } from '../../project/model.js';
import type { Violation } from '../../trace/index.js';
import type { CheckKind } from '../model.js';
import type { GateSnapshot } from '../snapshot.js';

/** Dữ liệu ngoài mà một CHK cần thu trước (mục 6.2 của DDD tổng quan). */
export type CollectedKind = string;

/** Một từ mơ hồ kèm cách viết lại gợi ý (`vague-words.yaml`). */
export interface VagueWord {
  readonly word: string;
  readonly hint?: string;
}

/** Một từ không dùng của bảng thuật ngữ và thuật ngữ chuẩn thay cho nó (`glossary.yaml`). */
export interface AvoidWord {
  readonly word: string;
  readonly use?: string;
  readonly language: DocLanguage;
}

/** Mục bắt buộc và chữ mẫu của một template (CHK-COR-05). */
export interface TemplateSpec {
  readonly id: string;
  /** Tiêu đề mục bắt buộc, đã bỏ số thứ tự. */
  readonly sections: readonly string[];
  /** Dòng chữ mẫu (dòng "Hướng dẫn") không được còn trong tài liệu. */
  readonly samples: readonly string[];
}

/** Dữ liệu của gói miền mà CHK-COR dùng (từ mơ hồ, thuật ngữ, template). */
export interface DomainData {
  readonly vagueWords?: Readonly<Partial<Record<DocLanguage, readonly VagueWord[]>>>;
  readonly avoidWords?: readonly AvoidWord[];
  /** Template theo mã (`brd@1`, `srs-detail@1`). */
  readonly templates?: Readonly<Record<string, TemplateSpec>>;
}

/** Bối cảnh của một lần chạy (`CheckContext`): cấu hình dự án, pha hiện tại, gói miền, số cổng. */
export interface CheckContext {
  readonly gate: number;
  readonly currentPhase: number;
  readonly project?: Project;
  readonly domain: DomainData;
  /** Ngôn ngữ mà mọi tài liệu phải có (CHK-COR-06); mặc định cả `vi` và `en`. */
  readonly languages?: readonly DocLanguage[];
  /** Loại mã mà giai đoạn của cổng chịu trách nhiệm (CHK-COR-04); mặc định mọi loại khai báo trong `docs(g)`. */
  readonly layers?: readonly string[];
}

export interface CheckOutput {
  readonly violations: readonly Violation[];
  readonly value?: string;
}

/** Một CHK (`CheckDefinition`). Hàm `run` là hàm thuần trên ảnh chụp. */
export interface CheckDefinition {
  readonly code: string;
  readonly kind: (gate: number) => CheckKind;
  readonly gates: readonly number[] | 'all';
  readonly needs?: readonly CollectedKind[];
  readonly run: (snap: GateSnapshot, ctx: CheckContext) => CheckOutput;
}

export interface CheckRegistry {
  readonly checks: readonly CheckDefinition[];
}

/** Lập sổ: sắp theo mã; hai CHK trùng mã là lỗi lập trình. */
export function createRegistry(...groups: readonly (readonly CheckDefinition[])[]): CheckRegistry {
  const checks = groups.flat();
  const seen = new Set<string>();
  for (const c of checks) {
    if (seen.has(c.code)) throw new TypeError(`CHK trùng mã trong sổ đăng ký: ${c.code}`);
    seen.add(c.code);
  }
  return { checks: [...checks].sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0)) };
}

/** Các CHK chạy ở cổng `gate`, theo thứ tự mã. */
export function checksFor(registry: CheckRegistry, gate: number): CheckDefinition[] {
  return registry.checks.filter((c) => c.gates === 'all' || c.gates.includes(gate));
}
