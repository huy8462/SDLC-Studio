/**
 * SCR-80 Mục cần cập nhật (FR-S8-11; BR-S8-22; mục 5.6 của DDD-08; TSK-175). Mọi quyền xem; đổi trạng
 * thái: Người soạn.
 *
 * Theo REL (`?rel=`): mã SCR, FR, CMP, cảnh báo đã đổi (hợp các lý do), mục OPS, UG cần cập nhật kèm lý
 * do và trạng thái (`listUpdateItems`). Mỗi mục đổi sang "Đã cập nhật" hoặc "Không cần" kèm lý do 5 đến
 * 500 ký tự (`resolveUpdateItem`); "Đã cập nhật" chỉ được nhận khi nội dung của mục đã đổi (máy chủ kiểm).
 */
import { Button, NativeSelect, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useResolveUpdateItem,
  useUpdateItems,
  type UpdateItem,
  type UpdateStatus,
} from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { s7Link } from '../s7/golive-text.js';
import { ReleasePicker, useSelectedRelease } from '../s7/GoLiveParts.js';
import { useS8Roles } from './S8Parts.js';
import {
  changedCodes,
  codeKind,
  REASON_MAX,
  reasonOk,
  s8Link,
  UPDATE_TONE,
  updateStats,
  updateTargetPath,
} from './s8-text.js';

const STATUSES: readonly UpdateStatus[] = ['pending', 'updated', 'no_change'];

function ItemRow({
  projectId,
  rel,
  item,
  canEdit,
}: {
  readonly projectId: string;
  readonly rel: string;
  readonly item: UpdateItem;
  readonly canEdit: boolean;
}) {
  const { t } = useTranslation();
  const resolve = useResolveUpdateItem(projectId, rel);
  const [status, setStatus] = useState<UpdateStatus>(item.status);
  const [reason, setReason] = useState(item.noChangeReason ?? '');
  const [tried, setTried] = useState(false);
  const changed =
    status !== item.status || (status === 'no_change' && reason.trim() !== item.noChangeReason);
  const reasonError =
    status === 'no_change' && !reasonOk(reason) ? t('s8.updates.reasonError') : undefined;
  return (
    <tr data-item={item.target}>
      <td className="mono">{item.target}</td>
      <td>{codeKind(item.target)}</td>
      <td>
        {item.cause.length > 0 ? <span className="mono">{item.cause.join(', ')}</span> : '—'}
        {item.status === 'no_change' && item.noChangeReason ? (
          <div className="dim">{t('s8.updates.reasonOf', { reason: item.noChangeReason })}</div>
        ) : null}
      </td>
      <td>
        <Badge tone={UPDATE_TONE[item.status]}>{t(`s8.updates.status.${item.status}`)}</Badge>
      </td>
      <td>
        {canEdit ? (
          <form
            className="stack"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              if (status === 'pending' || reasonError) return;
              resolve.mutate(
                {
                  itemId: item.target,
                  status,
                  ...(status === 'no_change' ? { noChangeReason: reason.trim() } : {}),
                },
                { onSuccess: () => setTried(false) },
              );
            }}
          >
            <NativeSelect
              size="xs"
              label={t('s8.updates.statusOf', { item: item.target })}
              value={status}
              data={STATUSES.map((s) => ({
                value: s,
                label: t(`s8.updates.status.${s}`),
                disabled: s === 'pending' && item.status !== 'pending',
              }))}
              onChange={(e) => {
                setStatus(e.currentTarget.value as UpdateStatus);
                resolve.reset();
              }}
            />
            {status === 'no_change' ? (
              <Textarea
                size="xs"
                label={t('s8.updates.reason')}
                description={t('s8.updates.reasonHint')}
                withAsterisk
                autosize
                minRows={2}
                maxLength={REASON_MAX}
                value={reason}
                error={tried ? reasonError : undefined}
                onChange={(e) => setReason(e.currentTarget.value)}
              />
            ) : null}
            <div className="row">
              <Button
                type="submit"
                size="xs"
                loading={resolve.isPending}
                disabled={!changed || status === 'pending'}
              >
                {t('s8.updates.save')}
              </Button>
              <Link to={s8Link(projectId, updateTargetPath(item.target))}>
                {t(
                  updateTargetPath(item.target) === 'ops'
                    ? 's8.updates.openOps'
                    : 's8.updates.openUg',
                )}
              </Link>
            </div>
            {resolve.isError ? <ErrorAlert error={resolve.error} /> : null}
          </form>
        ) : (
          <Link to={s8Link(projectId, updateTargetPath(item.target))}>
            {t(
              updateTargetPath(item.target) === 'ops' ? 's8.updates.openOps' : 's8.updates.openUg',
            )}
          </Link>
        )}
      </td>
    </tr>
  );
}

export function Updates() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const { releases, sorted, rel, setRel } = useSelectedRelease(projectId);
  const items = useUpdateItems(projectId, rel);
  const noRelease = releases.data !== undefined && sorted.length === 0;
  const list = items.data ?? [];
  const error = releases.error ?? items.error;
  const state = error
    ? 'error'
    : noRelease
      ? 'empty'
      : items.data === undefined
        ? 'loading'
        : list.length === 0
          ? 'empty'
          : 'default';
  const stats = updateStats(list);
  const changed = changedCodes(list);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-80" state={state}>
        <PageHeader
          title={t('s8.updates.title')}
          sub={t('s8.updates.sub')}
          actions={
            <Button component={Link} variant="default" to={s8Link(projectId, 'gallery')}>
              {t('s8.updates.toGallery')}
            </Button>
          }
        />
        {roles.canEdit === false ? <RoleNotice held={roles.held} needs={roles.editNeeds} /> : null}
        {sorted.length > 0 ? (
          <div className="row wrap">
            <ReleasePicker releases={sorted} value={rel} onChange={setRel} />
          </div>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void releases.refetch();
              void items.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          noRelease ? (
            <EmptyState
              title={t('s8.noReleaseTitle')}
              action={
                <Button component={Link} to={s7Link(projectId, 'releases')}>
                  {t('s8.toReleases')}
                </Button>
              }
            >
              {t('s8.noReleaseBody')}
            </EmptyState>
          ) : (
            <EmptyState
              title={t('s8.updates.emptyTitle')}
              action={
                <Button component={Link} to={s8Link(projectId, 'release-notes')}>
                  {t('s8.updates.toNotes')}
                </Button>
              }
            >
              {t('s8.updates.emptyBody')}
            </EmptyState>
          )
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid">
              <div className="stat" data-testid="stat-changed">
                <span className="l">{t('s8.updates.statChanged')}</span>
                <span className="v">{changed.length}</span>
              </div>
              <div className="stat" data-testid="stat-pending">
                <span className="l">{t('s8.updates.statPending')}</span>
                <span className="v">{stats.pending}</span>
                <span className="h">{t('s8.updates.statOf', { n: list.length })}</span>
              </div>
              <div className="stat" data-testid="stat-done">
                <span className="l">{t('s8.updates.statDone')}</span>
                <span className="v">
                  {stats.updated} / {stats.noChange}
                </span>
                <span className="h">{t('s8.updates.statDoneHint')}</span>
              </div>
            </div>
            <section className="card" aria-labelledby="changed-h">
              <div className="card-h">
                <h2 id="changed-h">{t('s8.updates.changed', { rel })}</h2>
              </div>
              <div className="card-b">
                <table className="tbl" data-testid="changed">
                  <caption className="vh">{t('s8.updates.changed', { rel })}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('s8.updates.changedCode')}</th>
                      <th scope="col">{t('s8.updates.kind')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {changed.map((c) => (
                      <tr key={c}>
                        <td className="mono">{c}</td>
                        <td>{codeKind(c)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="card" aria-labelledby="items-h">
              <div className="card-h">
                <h2 id="items-h">{t('s8.updates.items')}</h2>
              </div>
              <div className="card-b">
                <table className="tbl" data-testid="items">
                  <caption>{t('s8.updates.caption', { n: list.length })}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('s8.updates.item')}</th>
                      <th scope="col">{t('s8.updates.kind')}</th>
                      <th scope="col">{t('s8.updates.cause')}</th>
                      <th scope="col">{t('s8.updates.statusCol')}</th>
                      <th scope="col">{t('s8.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((i) => (
                      <ItemRow
                        key={`${i.target}-${i.status}-${i.noChangeReason ?? ''}`}
                        projectId={projectId}
                        rel={rel}
                        item={i}
                        canEdit={roles.canEdit !== false}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
