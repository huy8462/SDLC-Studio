/**
 * Tệp bằng chứng người dùng tải lên cho bước TC thủ công (SCR-61), DEF (SCR-62) và bước UAT (SCR-63)
 * (FR-S6-09, FR-S6-10, FR-S6-14; mục 5 của DDD-06; TSK-146).
 *
 * - `uploadEvidence`: PNG, JPEG, PDF hoặc TXT, tối đa 10 MB; loại kiểm bằng chữ ký đầu tệp (TXT là UTF-8
 *   không có byte 0); sai: SYS-02 kèm `field: file` và `reason` (`size`, `type`, `signature`). Tệp lưu ở
 *   `.sdlc/stages/S6/evidence/files/<sha256>.<đuôi>` bằng một commit; cùng nội dung tải lần hai không
 *   ghi thêm. Tên gốc chỉ cho đuôi, không thành đường dẫn. Quyền: Người soạn hoặc người ký giữ vai trò
 *   nghiệp vụ của cổng 6 (người ghi UAT).
 * - `downloadEvidence`: đường dẫn dưới `evidence/` (gồm cả bằng chứng của đợt SIT tự động), không nhận
 *   `..`, đoạn rỗng hay dấu `\`; trả nội dung tại đầu nhánh; không có: SYS-03.
 * - `evidenceListOf`: danh sách `evidence` trong thân của `saveManualResult`, `createDefect`,
 *   `saveUatResult`: mỗi phần tử là đường dẫn dưới thư mục bằng chứng và có trong repo tại `head`.
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';

import { commit, headCommit, listFiles, readBlobs, type Repo } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { businessSignRoles } from './uat.js';

type Ctx = Pick<ProjectContext, 'commitOptions'>;

export const EVIDENCE_DIR = '.sdlc/stages/S6/evidence';
export const UPLOAD_DIR = `${EVIDENCE_DIR}/files`;
export const EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;
export const EVIDENCE_TYPES = ['png', 'jpg', 'pdf', 'txt'] as const;
type EvidenceType = (typeof EVIDENCE_TYPES)[number];

const MIME: Readonly<Record<EvidenceType, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  pdf: 'application/pdf',
  txt: 'text/plain; charset=utf-8',
};

const startsWith = (b: Uint8Array, sig: readonly number[]) => sig.every((x, i) => b[i] === x);

function isText(b: Uint8Array): boolean {
  if (b.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(b);
    return true;
  } catch {
    return false;
  }
}

const SIGNATURES: Readonly<Record<EvidenceType, (b: Uint8Array) => boolean>> = {
  png: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  jpg: (b) => startsWith(b, [0xff, 0xd8, 0xff]),
  pdf: (b) => startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d]),
  txt: isText,
};

export interface CheckedEvidence {
  readonly path: string;
  readonly sha256: string;
}

/** Kiểm tệp tải lên; trả đường dẫn lưu theo mã băm. Hàm thuần. */
export function checkEvidence(name: string, bytes: Uint8Array): Result<CheckedEvidence> {
  const bad = (reason: string) =>
    err('SYS-02', {
      field: 'file',
      reason,
      maxBytes: EVIDENCE_MAX_BYTES,
      types: EVIDENCE_TYPES.join(', '),
    });
  if (bytes.byteLength === 0 || bytes.byteLength > EVIDENCE_MAX_BYTES) return bad('size');
  const raw = /\.([A-Za-z0-9]+)$/.exec(name.split(/[\\/]/).pop() ?? '')?.[1]?.toLowerCase();
  const ext = raw === 'jpeg' ? 'jpg' : raw;
  if (ext === undefined || !(EVIDENCE_TYPES as readonly string[]).includes(ext)) return bad('type');
  if (!SIGNATURES[ext as EvidenceType](bytes)) return bad('signature');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  return ok({ path: `${UPLOAD_DIR}/${sha256}.${ext}`, sha256 });
}

/** Đường dẫn trong repo của tham số `evidenceId` (đường dẫn dưới `evidence/`); sai dạng: SYS-02. */
export function evidencePathOf(rel: string): Result<string> {
  const parts = rel.split('/');
  if (
    rel === '' ||
    rel.length > 500 ||
    rel.includes('\\') ||
    parts.some((p) => p === '' || p === '.' || p === '..')
  )
    return err('SYS-02', { field: 'evidenceId' });
  return ok(`${EVIDENCE_DIR}/${rel}`);
}

/** Kiểu nội dung khi tải về theo đuôi; đuôi khác là `application/octet-stream`. */
export function evidenceMime(path: string): string {
  const raw = /\.([A-Za-z0-9]+)$/.exec(path)?.[1]?.toLowerCase();
  const ext = raw === 'jpeg' ? 'jpg' : raw;
  return ext !== undefined && ext in MIME ? MIME[ext as EvidenceType] : 'application/octet-stream';
}

/** Danh sách `evidence` của thân yêu cầu: chuỗi dưới thư mục bằng chứng, có trong repo tại `head`. */
export async function evidenceListOf(
  repo: Repo,
  head: string,
  value: unknown,
): Promise<Result<string[] | undefined>> {
  if (value === undefined) return ok(undefined);
  if (!Array.isArray(value) || value.length > 50 || value.some((e) => typeof e !== 'string'))
    return err('SYS-02', { field: 'evidence' });
  const list = [...new Set(value as string[])];
  for (const p of list) {
    const rel = p.startsWith(`${EVIDENCE_DIR}/`) ? p.slice(EVIDENCE_DIR.length + 1) : '';
    if (!evidencePathOf(rel).ok) return err('SYS-02', { field: 'evidence', value: p });
  }
  if (list.length === 0) return ok([]);
  const files = await listFiles(repo, head, list);
  if (!files.ok) return files;
  const have = new Set(files.value.map((f) => f.path));
  const missing = list.find((p) => !have.has(p));
  return missing === undefined ? ok(list) : err('SYS-02', { field: 'evidence', value: missing });
}

/** `uploadEvidence`: lưu tệp theo mã băm (một commit; đã có thì không ghi). */
export async function uploadEvidence(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  name: string,
  bytes: Uint8Array,
): Promise<Result<CheckedEvidence>> {
  const author = authorize(actor, 'document.edit');
  if (!author.ok) {
    const business = authorize(actor, 'gate.approve', {
      signRoles: businessSignRoles(opened.project.value),
    });
    if (!business.ok) return author;
  }
  const checked = checkEvidence(name, bytes);
  if (!checked.ok) return checked;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const present = await listFiles(opened.repo, head.value, [checked.value.path]);
  if (!present.ok) return present;
  if (present.value.some((f) => f.path === checked.value.path)) return checked;
  const done = await commit(
    opened.repo,
    {
      files: [{ path: checked.value.path, content: bytes }],
      message: `Bằng chứng ${checked.value.sha256.slice(0, 12)}`,
      trailers: { 'Sdlc-Action': 's6.evidence.upload' },
      author: { name: actor.displayName, email: actor.email },
    },
    ctx.commitOptions,
  );
  return done.ok ? checked : done;
}

/** `downloadEvidence`: nội dung và kiểu của tệp bằng chứng tại đầu nhánh. */
export async function downloadEvidence(
  opened: OpenedProject,
  actor: Actor,
  rel: string,
): Promise<Result<{ path: string; mime: string; data: Buffer }>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const path = evidencePathOf(rel);
  if (!path.ok) return path;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const files = await listFiles(opened.repo, head.value, [path.value]);
  if (!files.ok) return files;
  const entry = files.value.find((f) => f.path === path.value);
  if (entry === undefined) return err('SYS-03', { evidenceId: rel });
  const blobs = await readBlobs(opened.repo, [entry.blobHash]);
  if (!blobs.ok) return blobs;
  return ok({
    path: path.value,
    mime: evidenceMime(path.value),
    data: Buffer.from(blobs.value[0] ?? []),
  });
}
