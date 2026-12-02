/**
 * Cảnh báo và mục OPS xử lý (mục 5.1 của DDD-08; FR-S8-03; TSK-170).
 *
 * `addAlert`, `saveAlert`: người ký giữ vai trò Vận hành của cổng 8. Tên duy nhất trong dự án sau khi
 * chuẩn hóa hoa thường và khoảng trắng (ERR-S8-01); `ops` nếu có phải là mã OPS tồn tại, `cmp` nếu có
 * phải là CMP khai báo trong TSD (SYS-02 kèm trường). Mã của cảnh báo trên đường dẫn (`alertId`) là tên
 * hiện tại của nó. Lưu `docs/OPS/_data/alerts.yaml` bằng một commit.
 */
import { commit, headCommit } from '@sdlc-studio/core/git';
import { err, ok, type Result } from '@sdlc-studio/core/kernel';
import {
  authorize,
  type Actor,
  type OpenedProject,
  type ProjectContext,
} from '@sdlc-studio/core/project';
import { textsUnder, TSD_DIR, tsdCmps } from './s7-data.js';

import { ALERT_LEVELS, normalizeName, validateAlert, type Alert } from './model.js';
import { readOpsItems } from './ops.js';
import { authorizeOps8 } from './roles.js';
import { ALERTS_FILE, formatS8, readS8Data } from './store.js';

type Ctx = Pick<ProjectContext, 'clock' | 'commitOptions'>;

const author = (actor: Actor) => ({ name: actor.displayName, email: actor.email });

export interface AlertInput {
  readonly name?: unknown;
  readonly meaning?: unknown;
  readonly level?: unknown;
  readonly emitter?: unknown;
  readonly cmp?: unknown;
  readonly ops?: unknown;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** `listAlerts` (FR-S8-03). */
export async function listAlerts(opened: OpenedProject, actor: Actor): Promise<Result<Alert[]>> {
  const allowed = authorize(actor, 'project.read');
  if (!allowed.ok) return allowed;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS8Data(opened.repo, head.value);
  return read.ok ? ok([...read.value.data.alerts]) : read;
}

async function upsert(
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  input: AlertInput,
  current: string | undefined,
): Promise<Result<Alert>> {
  const allowed = authorizeOps8(actor, opened.project.value);
  if (!allowed.ok) return allowed;
  const cmp = str(input.cmp);
  const ops = str(input.ops);
  const alert: Alert = {
    name: str(input.name).replace(/\s+/g, ' '),
    meaning: str(input.meaning),
    level: input.level as Alert['level'],
    emitter: str(input.emitter),
    ...(cmp === '' ? {} : { cmp }),
    ...(ops === '' ? {} : { ops }),
  };
  if (!(ALERT_LEVELS as readonly unknown[]).includes(input.level))
    return err('SYS-02', { field: 'level' });
  const valid = validateAlert(alert, {});
  if (!valid.ok) return valid;
  const head = await headCommit(opened.repo);
  if (!head.ok) return head;
  const read = await readS8Data(opened.repo, head.value);
  if (!read.ok) return read;
  const list = [...read.value.data.alerts];
  const at = current === undefined ? -1 : list.findIndex((a) => a.name === current);
  if (current !== undefined && at < 0) return err('SYS-03', { alertId: current });
  const key = normalizeName(alert.name);
  if (list.some((a, i) => i !== at && normalizeName(a.name) === key))
    return err('ERR-S8-01', { name: alert.name });
  if (ops !== '') {
    const items = await readOpsItems(opened.repo, head.value, opened.project.value.sourceLanguage);
    if (!items.ok) return items;
    if (!items.value.some((i) => i.code === ops))
      return err('SYS-02', { field: 'ops', value: ops, reason: 'không có mục OPS' });
  }
  if (cmp !== '') {
    const tsd = await textsUnder(opened.repo, head.value, [TSD_DIR]);
    if (!tsd.ok) return tsd;
    if (!tsd.value.some((f) => tsdCmps(f.text).some((c) => c.code === cmp)))
      return err('SYS-02', { field: 'cmp', value: cmp, reason: 'không có CMP trong TSD' });
  }
  if (at >= 0) list[at] = alert;
  else list.push(alert);
  const done = await commit(
    opened.repo,
    {
      files: [
        {
          path: ALERTS_FILE,
          content: formatS8.alerts(list),
          baseBlobHash: read.value.blobs.get(ALERTS_FILE) ?? '',
        },
      ],
      message:
        current === undefined ? `Khai báo cảnh báo ${alert.name}` : `Sửa cảnh báo ${current}`,
      trailers: { 'Sdlc-Action': current === undefined ? 's8.alert.add' : 's8.alert.save' },
      author: author(actor),
    },
    ctx.commitOptions,
  );
  return done.ok ? ok(alert) : done;
}

/** `addAlert` (FR-S8-03). */
export const addAlert = (ctx: Ctx, opened: OpenedProject, actor: Actor, input: AlertInput) =>
  upsert(ctx, opened, actor, input, undefined);

/** `saveAlert` (FR-S8-03): `alertId` là tên hiện tại của cảnh báo. */
export const saveAlert = (
  ctx: Ctx,
  opened: OpenedProject,
  actor: Actor,
  alertId: string,
  input: AlertInput,
) => upsert(ctx, opened, actor, input, alertId);
