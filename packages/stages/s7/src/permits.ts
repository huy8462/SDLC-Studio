/**
 * Văn bản cho phép pentest (FR-S7-06; mục 5.3 của DDD-07; BR-S7-21, BR-S7-22; TSK-163).
 *
 * - `addPermit`: người ký giữ vai trò An toàn thông tin của cổng 7. Phải có tệp đính kèm; `addresses`
 *   không rỗng, mỗi phần tử là tên miền, địa chỉ IP (v4, v6) hoặc dải CIDR hợp lệ; `endsAt` sau
 *   `startsAt`; `targetSystem`, `grantedBy` không trống. Vi phạm: ERR-S7-05 kèm trường. Văn bản và tệp
 *   đính kèm ghi bằng một commit (`permits/<nnn>.yaml`, `permits/<nnn>-van-ban.<đuôi>`); không sửa,
 *   không xóa được (ghi nhầm thì ghi văn bản mới).
 * - `listPermits`: mọi văn bản tại đầu nhánh (quyền đọc).
 * - Phạm vi (BR-S7-22): tên miền so trùng đúng từng ký tự sau khi viết thường và bỏ dấu chấm cuối; tên
 *   miền con không thuộc phạm vi. Địa chỉ IP thuộc phạm vi khi trùng một IP hoặc nằm trong một dải CIDR.
 */
import { BlockList, isIP } from 'node:net';

import { commit, headCommit } from '@sdlc-studio/core/git';
import { err, ok, toTimestamp, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';

import { validatePermit, type PentestPermit } from './model.js';
import { authorizeSecurity } from './roles.js';
import { formatS7, nextId, readS7Data, s7Path, s7Writes, S7_STATE_DIR } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/** Tên miền viết thường, bỏ dấu chấm cuối. */
export const normalizeHost = (host: string): string => host.trim().toLowerCase().replace(/\.$/, '');

/** Tên miền hợp lệ (nhãn chữ, số, gạch ngang; ít nhất một nhãn; tổng không quá 253 ký tự). */
export function isDomain(host: string): boolean {
  const h = normalizeHost(host);
  if (h === '' || h.length > 253 || isIP(h) !== 0) return false;
  return h.split('.').every((l) => LABEL.test(l));
}

/** Dải CIDR hợp lệ: `<IP>/<độ dài tiền tố>` (v4 tới 32, v6 tới 128). */
export function parseCidr(s: string): { ip: string; prefix: number; family: 4 | 6 } | undefined {
  const m = /^([^/\s]+)\/(\d{1,3})$/.exec(s.trim());
  if (!m) return undefined;
  const ip = m[1] ?? '';
  const family = isIP(ip);
  const prefix = Number(m[2]);
  if (family === 0 || prefix > (family === 4 ? 32 : 128)) return undefined;
  return { ip, prefix, family: family as 4 | 6 };
}

/** Một phần tử phạm vi hợp lệ: tên miền, IP hoặc CIDR. */
export const isScopeEntry = (s: string): boolean =>
  isIP(s.trim()) !== 0 || parseCidr(s) !== undefined || isDomain(s);

/**
 * Máy của địa chỉ đích: địa chỉ dạng URL thì lấy phần máy (bỏ ngoặc vuông của IPv6), không thì chính
 * chuỗi. Không đọc được thì `undefined`.
 */
export function hostOf(address: string): string | undefined {
  const a = address.trim();
  if (a === '') return undefined;
  if (a.includes('://')) {
    try {
      const h = new URL(a).hostname;
      return h.startsWith('[') ? h.slice(1, -1) : normalizeHost(h);
    } catch {
      return undefined;
    }
  }
  return isIP(a) !== 0 ? a : normalizeHost(a);
}

/** `host` thuộc phạm vi `addresses` của một văn bản không (BR-S7-22). Hàm thuần. */
export function inScope(host: string, addresses: readonly string[]): boolean {
  const family = isIP(host);
  if (family === 0) {
    const h = normalizeHost(host);
    return addresses.some(
      (a) => isIP(a.trim()) === 0 && !a.includes('/') && normalizeHost(a) === h,
    );
  }
  const type = family === 4 ? 'ipv4' : 'ipv6';
  const list = new BlockList();
  for (const a of addresses) {
    const c = parseCidr(a);
    if (c) {
      if (c.family === family) list.addSubnet(c.ip, c.prefix, type);
      continue;
    }
    if (isIP(a.trim()) === family) list.addAddress(a.trim(), type);
  }
  return list.check(host, type);
}

export interface PermitMeta {
  readonly targetSystem?: unknown;
  readonly addresses?: unknown;
  readonly includesProduction?: unknown;
  readonly startsAt?: unknown;
  readonly endsAt?: unknown;
  readonly grantedBy?: unknown;
}

export interface PermitFile {
  readonly fileName: string;
  readonly data: Uint8Array;
}

const KEEP_EXT = ['pdf', 'png', 'jpg', 'jpeg', 'docx', 'zip', 'txt', 'md'];

/** Tên tệp đính kèm trong kho: `<nnn>-van-ban.<đuôi>` (đuôi lạ thành `bin`). */
export function attachmentPath(id: number, fileName: string): string {
  const ext = /\.([A-Za-z0-9]{1,5})$/.exec(fileName)?.[1]?.toLowerCase() ?? '';
  return `${S7_STATE_DIR}/permits/${String(id).padStart(3, '0')}-van-ban.${KEEP_EXT.includes(ext) ? ext : 'bin'}`;
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const bad = (field: string, reason: string) => err('ERR-S7-05', { field, reason });

/** Kiểm thông tin văn bản (mục 5.3, ERR-S7-05). Trả văn bản chưa có số và tệp. Hàm thuần. */
export function checkPermit(
  meta: PermitMeta,
  file: PermitFile | undefined,
): Result<Omit<PentestPermit, 'id' | 'file'>> {
  if (file === undefined || file.data.length === 0) return bad('file', 'thiếu tệp văn bản');
  const targetSystem = text(meta.targetSystem);
  if (targetSystem === '') return bad('targetSystem', 'trống');
  const list = Array.isArray(meta.addresses) ? meta.addresses : [];
  const addresses = list.map(text).filter((a) => a !== '');
  if (addresses.length === 0) return bad('addresses', 'phạm vi rỗng');
  const wrong = addresses.find((a) => !isScopeEntry(a));
  if (wrong !== undefined) return bad('addresses', `không phải tên miền, IP hay CIDR: ${wrong}`);
  const startsAt = text(meta.startsAt);
  const endsAt = text(meta.endsAt);
  const s = Date.parse(startsAt);
  const e = Date.parse(endsAt);
  if (!Number.isFinite(s)) return bad('startsAt', 'không phải thời điểm');
  if (!Number.isFinite(e)) return bad('endsAt', 'không phải thời điểm');
  if (e <= s) return bad('endsAt', 'phải sau thời điểm bắt đầu');
  const grantedBy = text(meta.grantedBy);
  if (grantedBy === '') return bad('grantedBy', 'trống');
  return ok({
    targetSystem,
    addresses,
    includesProduction: meta.includesProduction === true,
    startsAt: toTimestamp(new Date(s)),
    endsAt: toTimestamp(new Date(e)),
    grantedBy,
  });
}

/** Đọc `meta` (chuỗi JSON của biểu mẫu nhiều phần, hoặc đối tượng). Sai JSON: ERR-S7-05. */
export function permitMetaOf(meta: unknown): Result<PermitMeta> {
  if (typeof meta === 'object' && meta !== null) return ok(meta as PermitMeta);
  if (typeof meta !== 'string' || meta.trim() === '') return bad('meta', 'thiếu thông tin văn bản');
  try {
    const v = JSON.parse(meta) as unknown;
    return typeof v === 'object' && v !== null && !Array.isArray(v)
      ? ok(v as PermitMeta)
      : bad('meta', 'không phải đối tượng JSON');
  } catch {
    return bad('meta', 'không phải JSON');
  }
}

/** `addPermit` (FR-S7-06): ghi văn bản và tệp đính kèm bằng một commit. */
export async function addPermit(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  meta: unknown,
  file: PermitFile | undefined,
): Promise<Result<PentestPermit>> {
  const allowed = authorizeSecurity(actor, opened.project.value);
  if (!allowed.ok) return allowed;
  const m = permitMetaOf(meta);
  if (!m.ok) return m;
  const checked = checkPermit(m.value, file);
  if (!checked.ok) return checked;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  if (!read.ok) return read;
  const id = nextId(read.value.data.permits);
  const permit: PentestPermit = {
    id,
    ...checked.value,
    file: attachmentPath(id, file?.fileName ?? ''),
  };
  const valid = validatePermit(permit, { file: s7Path.permit(id) });
  if (!valid.ok) return err('ERR-S7-05', { reason: valid.error.code });
  const files = s7Writes(read.value, [
    { path: s7Path.permit(id), content: formatS7.permit(permit) },
    { path: permit.file, content: file?.data ?? new Uint8Array() },
  ]);
  if (!files.ok) return files;
  const done = await commit(
    opened.repo,
    {
      files: files.value,
      message: `Ghi văn bản cho phép pentest số ${id} (${permit.targetSystem}, tới ${permit.endsAt})`,
      trailers: { 'Sdlc-Action': 's7.permit.add' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(permit) : done;
}

/** `listPermits`: văn bản cho phép tại đầu nhánh. */
export async function listPermits(
  opened: OpenedProject,
  actor: Actor,
): Promise<Result<readonly PentestPermit[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS7Data(opened.repo, head.value);
  return read.ok ? ok(read.value.data.permits) : read;
}
