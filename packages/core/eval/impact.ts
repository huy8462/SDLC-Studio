/**
 * Chấm danh sách tác động của CR mẫu theo BR-COR-24 (mục 5.12 của DDD-00; TSK-073).
 *
 * `F` là số dòng của đáp án, `E` là số dòng đáp án có trong danh sách do hệ thống lập (trước khi
 * người dùng sửa tay), tỷ lệ `truncate1(E, F)`; số dòng hệ thống không có trong đáp án là "số dòng
 * thừa". Một dòng hệ thống khớp một dòng đáp án khi trùng tài liệu và mã, và trùng mục nếu đáp án
 * ghi mục. Ví dụ: đáp án 12 dòng, hệ thống 13 dòng trong đó 11 dòng trùng: 91.6 %, 2 dòng thừa.
 */
import type { ImpactLine } from '../change/model.js';
import { truncate1 } from '../trace/index.js';
import type { ExpectedImpactLine } from './model.js';

export interface ImpactScore {
  /** `F`: số dòng của đáp án. */
  readonly expected: number;
  /** `E`: số dòng đáp án có trong danh sách hệ thống. */
  readonly matched: number;
  /** `truncate1(E, F)`; `null` khi đáp án rỗng. */
  readonly percent: string | null;
  /** Số dòng hệ thống không có trong đáp án. */
  readonly extra: number;
  /** Dòng đáp án hệ thống bỏ sót, để báo cho người viết bộ đề. */
  readonly missing: readonly ExpectedImpactLine[];
  /** Dòng hệ thống thừa. */
  readonly extraLines: readonly ImpactLine[];
}

/** Dòng hệ thống có khớp dòng đáp án không. */
export function lineMatches(exp: ExpectedImpactLine, sys: ImpactLine): boolean {
  if (exp.docId !== sys.docId || exp.code !== sys.code) return false;
  return exp.sectionId === undefined || exp.sectionId === sys.sectionId;
}

/** Chấm danh sách hệ thống (`systemImpact`) theo đáp án. */
export function scoreImpact(
  expected: readonly ExpectedImpactLine[],
  system: readonly ImpactLine[],
): ImpactScore {
  const missing = expected.filter((e) => !system.some((s) => lineMatches(e, s)));
  const extraLines = system.filter((s) => !expected.some((e) => lineMatches(e, s)));
  const matched = expected.length - missing.length;
  return {
    expected: expected.length,
    matched,
    percent: truncate1(matched, expected.length),
    extra: extraLines.length,
    missing,
    extraLines,
  };
}
