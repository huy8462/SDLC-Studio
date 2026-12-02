/**
 * Gói giai đoạn 6 đăng ký với lõi (mục 2 của DDD-06, `StagePack` ở mục 5 của DDD tổng quan; TSK-106):
 * loại tài liệu TEST, tầng TC và DEF cho CHK-COR-04, các CHK-S6, hàm thu thập `tc-approval` cho
 * CHK-S6-08 và `s6-exec` cho CHK của phần SIT, UAT (TSK-137). Lõi không nạp gói giai đoạn (ADR-011):
 * máy chủ và dòng lệnh lấy gói này rồi truyền vào bộ máy cổng.
 */
import { Buffer } from 'node:buffer';

import type { DocType } from '@sdlc-studio/core/docstore';
import type { CheckDefinition, Collector } from '@sdlc-studio/core/gate';
import { listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { ok, type Result } from '@sdlc-studio/core/kernel';

import {
  expectedValues,
  S6_CHECKS,
  TC_APPROVAL_KIND,
  type ApprovalCollected,
  type ExpectedValue,
} from './checks.js';
import { s6ExecCollector, S6_EXEC_KIND } from './exec-checks.js';
import { readS6Data, TEST_DIR } from './store.js';

/** Phần mà một gói giai đoạn đăng ký với bộ máy cổng (cùng dạng với gói giai đoạn 1, 2, 3). */
export interface StagePack {
  readonly stage: number;
  readonly docTypes: readonly DocType[];
  /** Loại mã mà cổng của giai đoạn chịu trách nhiệm cho CHK-COR-04. */
  readonly layers: readonly string[];
  readonly checks: readonly CheckDefinition[];
  readonly collectors: Readonly<Record<string, Collector>>;
}

const reasonOf = (r: Result<unknown>) =>
  r.ok ? '' : String(r.error.params['reason'] ?? r.error.code);

/** Cột kết quả mong đợi của các tệp TEST tại `commit`. */
export async function expectedAt(repo: Repo, commit: string): Promise<Result<ExpectedValue[]>> {
  const listed = await listFiles(repo, commit, [TEST_DIR]);
  if (!listed.ok) return listed;
  const files = listed.value.filter((e) => /\.(vi|en)\.md$/.test(e.path));
  const blobs = await readBlobs(
    repo,
    files.map((f) => f.blobHash),
  );
  if (!blobs.ok) return blobs;
  return ok(
    expectedValues(
      files.map((f, i) => ({
        path: f.path,
        text: Buffer.from(blobs.value[i] ?? []).toString('utf8'),
      })),
    ),
  );
}

/**
 * Hàm thu thập `tc-approval`: bản ghi duyệt ở đầu nhánh (hồ sơ `.sdlc` không đổi commit nội dung của
 * cổng) và cột kết quả mong đợi tại commit duyệt. Không đọc được bộ test case tại commit duyệt thì ghi
 * lý do vào kết quả để CHK-S6-08 gắn cờ, không làm bước thu thập lỗi.
 */
export const tcApprovalCollector: Collector = async ({ repo }) => {
  const read = await readS6Data(repo, 'HEAD');
  if (!read.ok) return read;
  const approval = read.value.data.approval;
  if (!approval) return ok({ expected: [] } satisfies ApprovalCollected);
  const expected = await expectedAt(repo, approval.commit);
  return ok(
    (expected.ok
      ? { approval, expected: expected.value }
      : { approval, expected: [], problem: reasonOf(expected) }) satisfies ApprovalCollected,
  );
};

/** Gói giai đoạn 6 (thiết kế test, SIT và UAT). */
export function s6Pack(): StagePack {
  return {
    stage: 6,
    docTypes: ['TEST'],
    layers: ['TC', 'DEF'],
    checks: S6_CHECKS,
    collectors: { [TC_APPROVAL_KIND]: tcApprovalCollector, [S6_EXEC_KIND]: s6ExecCollector },
  };
}
