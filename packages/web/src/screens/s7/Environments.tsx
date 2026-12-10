/**
 * SCR-65 Môi trường và mô tả hạ tầng, phần môi trường (FR-S7-01; mục 5.1 của DDD-07; TSK-145). Sửa:
 * Người soạn; mọi quyền xem. Phần mô tả hạ tầng và khác biệt với TSD ở `Infra.tsx` (TSK-162).
 *
 * Bảng môi trường (tên, mục đích, dùng dữ liệu mẫu, production, địa chỉ, bản build đang chạy: với
 * production là bản build của REL Đã triển khai mới nhất, TSK-168) theo prototype; "Thêm môi
 * trường" và "Sửa" mở biểu mẫu dưới bảng; "Lưu" gửi cả danh sách qua `saveEnvironments` (một commit).
 * Máy chủ kiểm tên trùng, tối đa một production, địa chỉ; lỗi hiện kèm trường. Thông tin xác thực
 * không nhập ở đây: chỉ tên mục trong kho bí mật (`secretRef`).
 */
import { Button, Checkbox, NativeSelect, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { useSession, useUsers } from '../../api/endpoints.js';
import {
  ENVIRONMENT_KINDS,
  useEnvironments,
  useReleases,
  useSaveEnvironments,
  type Environment,
  type EnvironmentKind,
} from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { runningBuild } from './golive-text.js';
import { InfraSection } from './Infra.js';

/** Bản nháp của biểu mẫu: chuỗi cho ô nhập, chuỗi rỗng là bỏ trường. */
interface Draft {
  readonly name: string;
  readonly kind: EnvironmentKind;
  readonly address: string;
  readonly usesSampleData: boolean;
  readonly sizing: string;
  readonly secretRef: string;
}

const EMPTY: Draft = {
  name: '',
  kind: 'sit',
  address: '',
  usesSampleData: false,
  sizing: '',
  secretRef: '',
};

const draftOf = (e: Environment): Draft => ({
  name: e.name,
  kind: e.kind,
  address: e.address ?? '',
  usesSampleData: e.usesSampleData,
  sizing: e.sizing ?? '',
  secretRef: e.secretRef ?? '',
});

/** Bản nháp thành môi trường; `isProduction` theo loại (DDD-07). Hàm thuần. */
export function environmentOf(d: Draft): Environment {
  const opt = (k: 'address' | 'sizing' | 'secretRef') =>
    d[k].trim() === '' ? {} : { [k]: d[k].trim() };
  return {
    name: d.name.trim(),
    kind: d.kind,
    ...opt('address'),
    isProduction: d.kind === 'production',
    usesSampleData: d.usesSampleData,
    ...opt('sizing'),
    ...opt('secretRef'),
  };
}

/** Danh sách sau khi thêm (`index` không có) hoặc thay môi trường ở `index`. Hàm thuần. */
export function withEnvironment(
  list: readonly Environment[],
  env: Environment,
  index: number | undefined,
): Environment[] {
  return index === undefined ? [...list, env] : list.map((e, i) => (i === index ? env : e));
}

function EnvironmentForm({
  initial,
  pending,
  onSave,
  onCancel,
  onRemove,
}: {
  readonly initial: Draft;
  readonly pending: boolean;
  readonly onSave: (d: Draft) => void;
  readonly onCancel: () => void;
  readonly onRemove?: () => void;
}) {
  const { t } = useTranslation();
  const [d, setD] = useState(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  return (
    <section className="card" aria-label={t('s7.env.form')}>
      <div className="card-b">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (d.name.trim() !== '') onSave(d);
          }}
        >
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s7.env.name')}
              required
              maxLength={100}
              value={d.name}
              onChange={(e) => set('name', e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('s7.env.kind')}
              value={d.kind}
              data={ENVIRONMENT_KINDS.map((k) => ({ value: k, label: t(`s7.kind.${k}`) }))}
              onChange={(e) => set('kind', e.currentTarget.value as EnvironmentKind)}
            />
            <TextInput
              className="field"
              label={t('s7.env.address')}
              description={t('s7.env.addressHint')}
              placeholder="http://127.0.0.1:4690"
              value={d.address}
              onChange={(e) => set('address', e.currentTarget.value)}
            />
          </div>
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s7.env.sizing')}
              maxLength={500}
              value={d.sizing}
              onChange={(e) => set('sizing', e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s7.env.secretRef')}
              description={t('s7.env.secretRefHint')}
              value={d.secretRef}
              onChange={(e) => set('secretRef', e.currentTarget.value)}
            />
          </div>
          <Checkbox
            label={t('s7.env.usesSampleData')}
            checked={d.usesSampleData}
            onChange={(e) => set('usesSampleData', e.currentTarget.checked)}
          />
          <div className="row">
            <Button type="submit" disabled={d.name.trim() === ''} loading={pending}>
              {t('s7.env.save')}
            </Button>
            <Button variant="default" onClick={onCancel}>
              {t('s7.env.cancel')}
            </Button>
            {onRemove ? (
              <Button variant="default" color="red" onClick={onRemove} loading={pending}>
                {t('s7.env.remove')}
              </Button>
            ) : null}
          </div>
        </form>
      </div>
    </section>
  );
}

export function Environments() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const users = useUsers(projectId);
  const envs = useEnvironments(projectId);
  const save = useSaveEnvironments(projectId);
  /** Bản build đang chạy trên production: REL Đã triển khai mới nhất (TSK-168). */
  const releases = useReleases(projectId);
  const running = releases.data ? runningBuild(releases.data) : undefined;
  /** `null`: không mở biểu mẫu; `undefined`: thêm mới; số: sửa môi trường ở vị trí đó. */
  const [editing, setEditing] = useState<number | undefined | null>(null);
  const me = session.data?.user?.id;
  const mine = users.data?.roles.find((r) => r.userId === me);
  const canEdit =
    users.isSuccess && me !== undefined ? (mine?.permissions ?? []).includes('author') : undefined;
  const held = [
    ...(mine?.permissions ?? []).map((p) => t(`permission.${p}`)),
    ...(mine?.signRoles ?? []),
  ];
  const list = envs.data ?? [];
  const state = envs.isError
    ? 'error'
    : envs.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const commit = (next: Environment[]) => save.mutate(next, { onSuccess: () => setEditing(null) });
  const yes = (v: boolean) => (v ? t('s7.env.yes') : t('s7.env.no'));
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-65" state={state}>
        <PageHeader
          title={t('s7.env.title')}
          sub={t('s7.env.sub')}
          actions={
            <Button
              disabled={canEdit !== true || editing !== null || state === 'loading'}
              onClick={() => {
                save.reset();
                setEditing(undefined);
              }}
            >
              {t('s7.env.add')}
            </Button>
          }
        />
        {canEdit === false ? <RoleNotice held={held} needs={t('s7.env.needs')} /> : null}
        {state === 'error' ? <ErrorAlert error={envs.error} onRetry={envs.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' && editing === null ? (
          <EmptyState title={t('s7.env.emptyTitle')}>{t('s7.env.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' ? (
          <section className="card" aria-label={t('s7.env.list')}>
            <div className="card-b">
              <table className="tbl">
                <caption>{t('s7.env.caption', { n: list.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s7.env.name')}</th>
                    <th scope="col">{t('s7.env.kind')}</th>
                    <th scope="col">{t('s7.env.usesSampleData')}</th>
                    <th scope="col">{t('s7.env.production')}</th>
                    <th scope="col">{t('s7.env.address')}</th>
                    <th scope="col">{t('s7.env.runningBuild')}</th>
                    <th scope="col">{t('s7.env.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((e, i) => (
                    <tr key={e.name} data-env={e.name}>
                      <td className="mono">{e.name}</td>
                      <td>{t(`s7.kind.${e.kind}`)}</td>
                      <td>{yes(e.usesSampleData)}</td>
                      <td>{e.isProduction ? <Badge tone="red">{yes(true)}</Badge> : yes(false)}</td>
                      <td className="mono">{e.address ?? '—'}</td>
                      <td className="mono" data-testid="running-build">
                        {e.isProduction ? (running ?? '—') : '—'}
                      </td>
                      <td>
                        <Button
                          variant="subtle"
                          size="compact-sm"
                          aria-label={t('s7.env.editNamed', { name: e.name })}
                          disabled={canEdit !== true || editing !== null}
                          onClick={() => {
                            save.reset();
                            setEditing(i);
                          }}
                        >
                          {t('s7.env.edit')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
        {editing !== null ? (
          <EnvironmentForm
            key={editing ?? 'new'}
            initial={editing === undefined ? EMPTY : draftOf(list[editing] as Environment)}
            pending={save.isPending}
            onCancel={() => setEditing(null)}
            onSave={(d) => commit(withEnvironment(list, environmentOf(d), editing))}
            {...(editing === undefined
              ? {}
              : { onRemove: () => commit(list.filter((_, i) => i !== editing)) })}
          />
        ) : null}
        {save.isError ? <ErrorAlert error={save.error} /> : null}
        {save.isSuccess ? (
          <div className="alert t-green" role="status">
            {t('s7.env.saved')}
          </div>
        ) : null}
        {state === 'default' || state === 'empty' ? (
          <InfraSection projectId={projectId} canEdit={canEdit} hasEnvironments={list.length > 0} />
        ) : null}
      </Screen>
    </AppShell>
  );
}
