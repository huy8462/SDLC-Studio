/**
 * SCR-68 Văn bản cho phép pentest (FR-S7-06, BR-S7-21; mục 5.3 của DDD-07; TSK-168). Mọi quyền xem;
 * ghi nhận văn bản: người ký giữ vai trò An toàn thông tin của cổng 7.
 *
 * Bảng văn bản đã ghi kèm hiệu lực tính tại thời điểm xem (Chưa hiệu lực, Còn hiệu lực, Hết hiệu lực;
 * gồm cả hai mốc). Biểu mẫu "Ghi nhận văn bản mới" gửi `addPermit` dạng multipart: trường `file` là tệp
 * văn bản, trường `meta` là chuỗi JSON. Văn bản không sửa, không xóa được; ghi nhầm thì ghi văn bản mới.
 * Lịch sử lần quét nằm ở SCR-69.
 */
import { Button, Checkbox, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useProject, useSession } from '../../api/endpoints.js';
import { useAddPermit, usePermits, type PermitMeta } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import {
  addressOk,
  dateTimeText,
  localToIso,
  permitValidity,
  s7Link,
  splitList,
  VALIDITY_TONE,
} from './golive-text.js';
import { FilePicker, useS7Roles } from './GoLiveParts.js';

/** Tệp văn bản: PDF hoặc ảnh, tối đa 20 MB (bảng trường SCR-68). */
const MAX_FILE = 20 * 1024 * 1024;
const PERMIT_ACCEPT = 'application/pdf,.pdf,image/*';
const fileTypeOk = (f: File) =>
  f.type === 'application/pdf' ||
  f.type.startsWith('image/') ||
  /\.(pdf|png|jpe?g|gif|webp)$/i.test(f.name);

const fileName = (path: string) => path.split('/').pop() ?? path;

function PermitForm({
  projectId,
  defaultTarget,
}: {
  readonly projectId: string;
  readonly defaultTarget: string;
}) {
  const { t } = useTranslation();
  const add = useAddPermit(projectId);
  const [target, setTarget] = useState<string | undefined>(undefined);
  const [addresses, setAddresses] = useState('');
  const [production, setProduction] = useState(false);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [grantedBy, setGrantedBy] = useState('');
  const [file, setFile] = useState<File | undefined>(undefined);
  const [tried, setTried] = useState(false);
  const targetSystem = (target ?? defaultTarget).trim();
  const list = splitList(addresses);
  const bad = list.filter((a) => !addressOk(a));
  const start = localToIso(startsAt);
  const end = localToIso(endsAt);
  const errors = {
    target:
      targetSystem.length < 1 || targetSystem.length > 150
        ? t('s7.permits.targetError')
        : undefined,
    addresses:
      list.length === 0
        ? t('s7.permits.addressesRequired')
        : bad.length > 0
          ? t('s7.permits.addressesInvalid', { list: bad.join(', ') })
          : undefined,
    startsAt: start === undefined ? t('s7.permits.startRequired') : undefined,
    endsAt:
      end === undefined
        ? t('s7.permits.endRequired')
        : start !== undefined && end <= start
          ? t('s7.permits.endAfterStart')
          : undefined,
    grantedBy:
      grantedBy.trim().length < 3 || grantedBy.trim().length > 150
        ? t('s7.permits.grantedByError')
        : undefined,
    file:
      file === undefined
        ? t('s7.permits.fileRequired')
        : !fileTypeOk(file) || file.size > MAX_FILE
          ? t('s7.permits.fileInvalid')
          : undefined,
  };
  const ok = Object.values(errors).every((e) => e === undefined);
  const show = (e: string | undefined) => (tried ? e : undefined);
  return (
    <section className="card" aria-labelledby="permit-form-h">
      <div className="card-h">
        <h2 id="permit-form-h">{t('s7.permits.formTitle')}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!ok || file === undefined || start === undefined || end === undefined) return;
            const meta: PermitMeta = {
              targetSystem,
              addresses: list,
              includesProduction: production,
              startsAt: start,
              endsAt: end,
              grantedBy: grantedBy.trim(),
            };
            add.mutate(
              { file, meta },
              {
                onSuccess: () => {
                  setTried(false);
                  setAddresses('');
                  setProduction(false);
                  setStartsAt('');
                  setEndsAt('');
                  setGrantedBy('');
                  setFile(undefined);
                },
              },
            );
          }}
        >
          <TextInput
            className="field"
            label={t('s7.permits.target')}
            withAsterisk
            maxLength={150}
            value={target ?? defaultTarget}
            error={show(errors.target)}
            onChange={(e) => setTarget(e.currentTarget.value)}
          />
          <Textarea
            className="field"
            label={t('s7.permits.addresses')}
            description={t('s7.permits.addressesHint')}
            withAsterisk
            autosize
            minRows={2}
            value={addresses}
            error={show(errors.addresses)}
            onChange={(e) => setAddresses(e.currentTarget.value)}
          />
          <Checkbox
            label={t('s7.permits.includesProduction')}
            description={t('s7.permits.includesProductionHint')}
            checked={production}
            onChange={(e) => setProduction(e.currentTarget.checked)}
          />
          <div className="row wrap">
            <TextInput
              className="field"
              type="datetime-local"
              label={t('s7.permits.startsAt')}
              withAsterisk
              value={startsAt}
              error={show(errors.startsAt)}
              onChange={(e) => setStartsAt(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              type="datetime-local"
              label={t('s7.permits.endsAt')}
              description={t('s7.permits.endsAtHint')}
              withAsterisk
              value={endsAt}
              error={show(errors.endsAt)}
              onChange={(e) => setEndsAt(e.currentTarget.value)}
            />
          </div>
          <TextInput
            className="field"
            label={t('s7.permits.grantedBy')}
            description={t('s7.permits.grantedByHint')}
            withAsterisk
            maxLength={150}
            value={grantedBy}
            error={show(errors.grantedBy)}
            onChange={(e) => setGrantedBy(e.currentTarget.value)}
          />
          <FilePicker
            label={t('s7.permits.file')}
            hint={t('s7.permits.fileHint')}
            accept={PERMIT_ACCEPT}
            file={file}
            onFile={setFile}
            error={show(errors.file)}
            required
          />
          <div className="row">
            <Button type="submit" loading={add.isPending}>
              {t('s7.permits.save')}
            </Button>
          </div>
          {add.isError ? <ErrorAlert error={add.error} /> : null}
          {add.isSuccess ? (
            <div className="alert t-green" role="status">
              {t('s7.permits.saved', { id: add.data.id })}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

export function Permits() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const project = useProject(projectId);
  const roles = useS7Roles(projectId);
  const permits = usePermits(projectId);
  const list = permits.data ?? [];
  const state = permits.isError
    ? 'error'
    : permits.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const now = new Date();
  const when = (iso: string) => dateTimeText(iso, i18n.language);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-68" state={state}>
        <PageHeader
          title={t('s7.permits.title')}
          sub={t('s7.permits.sub')}
          actions={
            <Button component={Link} variant="default" to={s7Link(projectId, 'findings')}>
              {t('s7.permits.toFindings')}
            </Button>
          }
        />
        {roles.canSecurity === false ? (
          <RoleNotice held={roles.held} needs={roles.securityNeeds} />
        ) : null}
        {state === 'error' ? <ErrorAlert error={permits.error} onRetry={permits.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          <EmptyState title={t('s7.permits.emptyTitle')}>{t('s7.permits.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' ? (
          <section className="card" aria-labelledby="permits-h">
            <div className="card-h">
              <h2 id="permits-h">{t('s7.permits.list')}</h2>
            </div>
            <div className="card-b stack">
              <table className="tbl">
                <caption>{t('s7.permits.caption', { n: list.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s7.permits.target')}</th>
                    <th scope="col">{t('s7.permits.scope')}</th>
                    <th scope="col">{t('s7.permits.production')}</th>
                    <th scope="col">{t('s7.permits.from')}</th>
                    <th scope="col">{t('s7.permits.to')}</th>
                    <th scope="col">{t('s7.permits.grantedBy')}</th>
                    <th scope="col">{t('s7.permits.fileCol')}</th>
                    <th scope="col">{t('s7.permits.validity')}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => {
                    const v = permitValidity(p, now);
                    return (
                      <tr key={p.id} data-permit={p.id}>
                        <td>{p.targetSystem}</td>
                        <td className="mono">{p.addresses.join(', ')}</td>
                        <td>
                          <Badge tone={p.includesProduction ? 'red' : 'gray'}>
                            {p.includesProduction ? t('s7.env.yes') : t('s7.env.no')}
                          </Badge>
                        </td>
                        <td>{when(p.startsAt)}</td>
                        <td>{when(p.endsAt)}</td>
                        <td>{p.grantedBy}</td>
                        <td className="mono" title={p.file}>
                          {fileName(p.file)}
                        </td>
                        <td>
                          <Badge tone={VALIDITY_TONE[v]}>{t(`s7.permits.validityOf.${v}`)}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="muted">{t('s7.permits.immutable')}</p>
            </div>
          </section>
        ) : null}
        {(state === 'default' || state === 'empty') && roles.canSecurity !== false ? (
          <PermitForm
            projectId={projectId}
            defaultTarget={project.data?.name ?? project.data?.code ?? projectId}
          />
        ) : null}
      </Screen>
    </AppShell>
  );
}
