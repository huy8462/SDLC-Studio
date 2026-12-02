/**
 * SCR-70 Checklist go-live (FR-S7-10, BR-S7-25; mục 5.5 của DDD-07; TSK-168). Mọi quyền xem; đánh dấu
 * và thêm mục: người ký giữ vai trò Vận hành của cổng 7 (mục 5.8).
 *
 * Checklist theo từng bản phát hành (chọn REL ở đầu trang, `?rel=`): 8 mục cố định và các mục dự án
 * thêm, mỗi mục có người chịu trách nhiệm, trạng thái, ghi chú. "Đổi trạng thái" và "Sửa" gửi
 * `saveChecklistItem`; "Thêm mục" gửi cùng điểm cuối với khóa mới. Mục "tài liệu vận hành" (`ops_docs`)
 * lấy trạng thái từ cổng 8 và chỉ đọc.
 */
import { Button, Checkbox, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useGates, useSession } from '../../api/endpoints.js';
import { useChecklist, useSaveChecklistItem, type ChecklistItem } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import {
  CHECKLIST_KEY,
  checklistRows,
  isFixedChecklistKey,
  OPS_DOCS,
  s7Link,
} from './golive-text.js';
import { ReleasePicker, useS7Roles, useSelectedRelease } from './GoLiveParts.js';

const enc = encodeURIComponent;

function ItemForm({
  projectId,
  rel,
  item,
  existing,
  onClose,
}: {
  readonly projectId: string;
  readonly rel: string;
  /** Mục đang sửa; không có là thêm mục mới. */
  readonly item: ChecklistItem | undefined;
  readonly existing: readonly string[];
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const save = useSaveChecklistItem(projectId, rel);
  const [key, setKey] = useState('');
  const [owner, setOwner] = useState(item?.owner ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  const [done, setDone] = useState(item?.done ?? false);
  const [tried, setTried] = useState(false);
  const k = item ? item.key : key.trim();
  const keyError =
    item !== undefined
      ? undefined
      : !CHECKLIST_KEY.test(k)
        ? t('s7.checklist.keyError')
        : existing.includes(k)
          ? t('s7.checklist.keyTaken')
          : undefined;
  const label = item ? itemLabel(t, item.key) : '';
  return (
    <section className="card" aria-labelledby="checklist-form-h">
      <div className="card-h">
        <h2 id="checklist-form-h">
          {item ? t('s7.checklist.editTitle', { item: label }) : t('s7.checklist.addTitle')}
        </h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (keyError !== undefined) return;
            save.mutate(
              {
                item: k,
                done,
                ...(owner.trim() ? { owner: owner.trim() } : {}),
                ...(note.trim() ? { note: note.trim() } : {}),
              },
              { onSuccess: onClose },
            );
          }}
        >
          {item ? null : (
            <TextInput
              className="field"
              label={t('s7.checklist.key')}
              description={t('s7.checklist.keyHint')}
              withAsterisk
              maxLength={40}
              value={key}
              error={tried ? keyError : undefined}
              onChange={(e) => setKey(e.currentTarget.value)}
            />
          )}
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s7.checklist.owner')}
              maxLength={150}
              value={owner}
              onChange={(e) => setOwner(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s7.checklist.note')}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.currentTarget.value)}
            />
          </div>
          <Checkbox
            label={t('s7.checklist.doneLabel')}
            checked={done}
            onChange={(e) => setDone(e.currentTarget.checked)}
          />
          <div className="row">
            <Button type="submit" loading={save.isPending}>
              {t('s7.env.save')}
            </Button>
            <Button variant="default" onClick={onClose}>
              {t('s7.env.cancel')}
            </Button>
          </div>
          {save.isError ? <ErrorAlert error={save.error} /> : null}
        </form>
      </div>
    </section>
  );
}

function itemLabel(t: (k: string) => string, key: string): string {
  return isFixedChecklistKey(key) ? t(`s7.checklist.keys.${key}`) : key;
}

export function Checklist() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS7Roles(projectId);
  const { releases, sorted, rel, setRel } = useSelectedRelease(projectId);
  const items = useChecklist(projectId, rel);
  const gates = useGates(projectId);
  const toggle = useSaveChecklistItem(projectId, rel);
  /** `null`: không mở biểu mẫu; `undefined`: thêm mục; chuỗi: sửa mục có khóa đó. */
  const [editing, setEditing] = useState<string | undefined | null>(null);
  const error = releases.error ?? items.error;
  const rows = items.data ? checklistRows(items.data) : undefined;
  const state = error
    ? 'error'
    : releases.data === undefined
      ? 'loading'
      : sorted.length === 0
        ? 'empty'
        : rows === undefined
          ? 'loading'
          : rows.length === 0
            ? 'empty'
            : 'default';
  const can = roles.canOperate !== false;
  const done = rows?.filter((r) => r.done).length ?? 0;
  const gate8 = gates.data?.find((g) => g.gate === 8)?.status;
  const base = `/p/${enc(projectId)}`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-70" state={state}>
        <PageHeader
          title={t('s7.checklist.title')}
          sub={t('s7.checklist.sub')}
          actions={
            <>
              {rows ? (
                <span data-testid="checklist-progress">
                  {t('s7.checklist.progress', { done, n: rows.length })}
                </span>
              ) : null}
              <Button
                disabled={!can || state !== 'default' || editing !== null}
                onClick={() => setEditing(undefined)}
              >
                {t('s7.checklist.add')}
              </Button>
            </>
          }
        />
        {roles.canOperate === false ? (
          <RoleNotice held={roles.held} needs={roles.operationsNeeds} />
        ) : null}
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
        {state === 'loading' ? <LoadingBlock rows={8} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s7.checklist.emptyTitle')}
            action={
              <Button component={Link} variant="default" to={s7Link(projectId, 'releases')}>
                {t('s7.checklist.toReleases')}
              </Button>
            }
          >
            {sorted.length === 0 ? t('s7.checklist.noRelease') : t('s7.checklist.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && rows ? (
          <section className="card" aria-labelledby="checklist-h">
            <div className="card-h">
              <h2 id="checklist-h">{t('s7.checklist.list', { rel })}</h2>
            </div>
            <div className="card-b">
              <table className="tbl" data-testid="checklist">
                <caption>{t('s7.checklist.caption', { n: rows.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s7.checklist.item')}</th>
                    <th scope="col">{t('s7.checklist.owner')}</th>
                    <th scope="col">{t('s7.checklist.status')}</th>
                    <th scope="col">{t('s7.checklist.note')}</th>
                    <th scope="col">{t('s7.perf.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const label = itemLabel(t, r.key);
                    const ops = r.key === OPS_DOCS;
                    return (
                      <tr key={r.key} data-item={r.key}>
                        <td>
                          {label}
                          {isFixedChecklistKey(r.key) ? null : (
                            <span className="dim"> {t('s7.checklist.custom')}</span>
                          )}
                        </td>
                        <td>{ops ? t('s7.checklist.gate8Owner') : r.owner || '—'}</td>
                        <td>
                          <Badge tone={r.done ? 'green' : 'yellow'}>
                            {r.done ? t('s7.checklist.done') : t('s7.checklist.notDone')}
                          </Badge>
                        </td>
                        <td>
                          {ops ? (
                            <span data-testid="ops-docs-note">
                              {t('s7.checklist.opsDocsNote', {
                                status: gate8 ? t(`gate.${gate8}`) : '—',
                              })}{' '}
                              ·{' '}
                              <Link to={`${base}/gate/8/checks`}>
                                {t('s7.checklist.openGate8')}
                              </Link>
                            </span>
                          ) : (
                            (r.note ?? '')
                          )}
                        </td>
                        <td>
                          {ops ? (
                            <Badge tone="gray">{t('s7.checklist.readOnly')}</Badge>
                          ) : (
                            <div className="row">
                              <Button
                                variant="subtle"
                                size="compact-sm"
                                aria-label={t('s7.checklist.toggleNamed', { item: label })}
                                disabled={!can || toggle.isPending || editing !== null}
                                onClick={() =>
                                  toggle.mutate({
                                    item: r.key,
                                    done: !r.done,
                                    ...(r.owner ? { owner: r.owner } : {}),
                                    ...(r.note ? { note: r.note } : {}),
                                  })
                                }
                              >
                                {t('s7.checklist.toggle')}
                              </Button>
                              <Button
                                variant="subtle"
                                size="compact-sm"
                                aria-label={t('s7.checklist.editNamed', { item: label })}
                                disabled={!can || editing !== null}
                                onClick={() => setEditing(r.key)}
                              >
                                {t('s7.env.edit')}
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="muted">{t('s7.checklist.opsDocsHint')}</p>
            </div>
          </section>
        ) : null}
        {toggle.isError ? <ErrorAlert error={toggle.error} /> : null}
        {editing !== null && rows ? (
          <ItemForm
            key={editing ?? 'new'}
            projectId={projectId}
            rel={rel}
            item={editing === undefined ? undefined : rows.find((r) => r.key === editing)}
            existing={rows.map((r) => r.key)}
            onClose={() => setEditing(null)}
          />
        ) : null}
        {state === 'default' ? (
          <div className="row wrap">
            <Button component={Link} variant="subtle" to={s7Link(projectId, 'rollback')}>
              {t('s7.checklist.toRollback')}
            </Button>
            <Button
              component={Link}
              variant="subtle"
              to={`${s7Link(projectId, 'evidence')}?rel=${enc(rel)}`}
            >
              {t('s7.checklist.toEvidence')}
            </Button>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
