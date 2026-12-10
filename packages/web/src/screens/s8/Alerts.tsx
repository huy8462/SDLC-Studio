/**
 * SCR-75 Cảnh báo và mục xử lý (FR-S8-03; mục 5.2 của DDD-08; TSK-175). Mọi quyền xem; khai báo, sửa:
 * người ký giữ vai trò Vận hành của cổng 8 (mục 5.8).
 *
 * Bảng cảnh báo kèm mục OPS xử lý; cảnh báo không trỏ tới mục OPS có bước bị gắn "Chưa có bước xử lý"
 * (CHK-S8-03 chặn cổng 8). Biểu mẫu theo bảng trường SCR-75 (mục 7.2 của SRS-08): `addAlert` khi khai
 * báo mới, `saveAlert` với mã là tên hiện tại khi sửa; tên trùng báo ERR-S8-01 tại trường tên.
 */
import { Button, NativeSelect, Radio, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useAddAlert,
  useAlerts,
  useOpsItems,
  useSaveAlert,
  type Alert,
  type AlertLevel,
} from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, errorCodeOf, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { useS8Roles } from './S8Parts.js';
import { ALERT_LEVELS, alertErrors, alertsWithoutSteps, LEVEL_TONE, s8Link } from './s8-text.js';

const DUPLICATE = 'ERR-S8-01';

function AlertForm({
  projectId,
  editing,
  onDone,
}: {
  readonly projectId: string;
  /** Cảnh báo đang sửa; vắng là khai báo mới. */
  readonly editing: Alert | undefined;
  readonly onDone: () => void;
}) {
  const { t } = useTranslation();
  const ops = useOpsItems(projectId);
  const add = useAddAlert(projectId);
  const save = useSaveAlert(projectId);
  const [name, setName] = useState(editing?.name ?? '');
  const [meaning, setMeaning] = useState(editing?.meaning ?? '');
  const [level, setLevel] = useState<AlertLevel>(editing?.level ?? 'warning');
  const [emitter, setEmitter] = useState(editing?.emitter ?? '');
  const [cmp, setCmp] = useState(editing?.cmp ?? '');
  const [opsCode, setOpsCode] = useState(editing?.ops ?? '');
  const [tried, setTried] = useState(false);
  const mutation = editing ? save : add;
  const errors = alertErrors({ name, meaning, emitter, cmp });
  const show = (k: keyof typeof errors) =>
    tried && errors[k] ? t(`s8.alerts.errors.${errors[k]}`) : undefined;
  const duplicate = mutation.isError && errorCodeOf(mutation.error) === DUPLICATE;
  const items = ops.data ?? [];
  const title = editing
    ? t('s8.alerts.editTitle', { name: editing.name })
    : t('s8.alerts.formTitle');
  return (
    <section className="card" aria-labelledby="alert-form-h">
      <div className="card-h">
        <h2 id="alert-form-h">{title}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (Object.keys(errors).length > 0) return;
            const body = {
              name: name.trim().replace(/\s+/g, ' '),
              meaning: meaning.trim(),
              level,
              ...(emitter.trim() ? { emitter: emitter.trim() } : {}),
              ...(cmp.trim() ? { cmp: cmp.trim() } : {}),
              ...(opsCode ? { ops: opsCode } : {}),
            };
            const done = {
              onSuccess: () => {
                setTried(false);
                onDone();
                if (!editing) {
                  setName('');
                  setMeaning('');
                  setEmitter('');
                  setCmp('');
                  setOpsCode('');
                  setLevel('warning');
                }
              },
            };
            if (editing) save.mutate({ alertId: editing.name, ...body }, done);
            else add.mutate(body, done);
          }}
        >
          <TextInput
            label={t('s8.alerts.name')}
            description={t('s8.alerts.nameHint')}
            withAsterisk
            maxLength={150}
            value={name}
            error={
              duplicate ? (
                <span data-err={DUPLICATE}>{t(`errors.${DUPLICATE}.message`)}</span>
              ) : (
                show('name')
              )
            }
            onChange={(e) => {
              setName(e.currentTarget.value);
              mutation.reset();
            }}
          />
          <Textarea
            label={t('s8.alerts.meaning')}
            description={t('s8.alerts.meaningHint')}
            withAsterisk
            autosize
            minRows={2}
            maxLength={2000}
            value={meaning}
            error={show('meaning')}
            onChange={(e) => setMeaning(e.currentTarget.value)}
          />
          <Radio.Group
            label={t('s8.alerts.level')}
            withAsterisk
            value={level}
            onChange={(v) => setLevel(v as AlertLevel)}
          >
            <div className="row">
              {ALERT_LEVELS.map((l) => (
                <Radio key={l} value={l} label={t(`s8.alerts.levels.${l}`)} />
              ))}
            </div>
          </Radio.Group>
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s8.alerts.emitter')}
              description={t('s8.alerts.emitterHint')}
              maxLength={150}
              value={emitter}
              error={show('emitter')}
              onChange={(e) => setEmitter(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s8.alerts.cmp')}
              description={t('s8.alerts.cmpHint')}
              placeholder="CMP-01"
              value={cmp}
              error={show('cmp')}
              onChange={(e) => setCmp(e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('s8.alerts.ops')}
              description={t('s8.alerts.opsHint')}
              value={opsCode}
              data={[
                { value: '', label: t('s8.alerts.noOps') },
                ...items.map((i) => ({ value: i.code, label: `${i.code} ${i.title}` })),
              ]}
              onChange={(e) => setOpsCode(e.currentTarget.value)}
            />
          </div>
          <div className="row">
            <Button type="submit" loading={mutation.isPending}>
              {t('s8.alerts.save')}
            </Button>
            {editing ? (
              <Button variant="default" onClick={onDone} disabled={mutation.isPending}>
                {t('s8.cancel')}
              </Button>
            ) : null}
          </div>
          {mutation.isError && !duplicate ? <ErrorAlert error={mutation.error} /> : null}
          {add.isSuccess && !editing ? (
            <div className="alert t-green" role="status">
              {t('s8.alerts.saved')}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

export function Alerts() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const alerts = useAlerts(projectId);
  const ops = useOpsItems(projectId);
  const [editing, setEditing] = useState<Alert | undefined>(undefined);
  const list = alerts.data ?? [];
  const state = alerts.isError
    ? 'error'
    : alerts.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const missing = ops.data ? alertsWithoutSteps(list, ops.data) : [];
  const missingNames = new Set(missing.map((a) => a.name));
  const canOperate = roles.canOperate !== false;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-75" state={state}>
        <PageHeader
          title={t('s8.alerts.title')}
          sub={t('s8.alerts.sub')}
          actions={
            <Button component={Link} variant="default" to={s8Link(projectId, 'ops')}>
              {t('s8.toOps')}
            </Button>
          }
        />
        {roles.canOperate === false ? (
          <RoleNotice held={roles.held} needs={roles.operationsNeeds} />
        ) : null}
        {state === 'error' ? <ErrorAlert error={alerts.error} onRetry={alerts.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          <EmptyState title={t('s8.alerts.emptyTitle')}>{t('s8.alerts.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            {missing.length > 0 ? (
              <div className="alert t-yellow" role="status" data-testid="no-steps">
                {t('s8.alerts.missing', { n: missing.length })}
              </div>
            ) : null}
            <section className="card" aria-labelledby="alerts-h">
              <div className="card-h">
                <h2 id="alerts-h">{t('s8.alerts.list')}</h2>
              </div>
              <div className="card-b">
                <table className="tbl">
                  <caption>{t('s8.alerts.caption', { n: list.length })}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('s8.alerts.name')}</th>
                      <th scope="col">{t('s8.alerts.level')}</th>
                      <th scope="col">{t('s8.alerts.emitter')}</th>
                      <th scope="col">{t('s8.alerts.cmp')}</th>
                      <th scope="col">{t('s8.alerts.ops')}</th>
                      <th scope="col">{t('s8.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a.name} data-alert={a.name}>
                        <td>
                          {a.name}
                          <div className="dim">{a.meaning}</div>
                        </td>
                        <td>
                          <Badge tone={LEVEL_TONE[a.level]}>
                            {t(`s8.alerts.levels.${a.level}`)}
                          </Badge>
                        </td>
                        <td>{a.emitter || '—'}</td>
                        <td className="mono">{a.cmp ?? '—'}</td>
                        <td>
                          {a.ops ? <span className="mono">{a.ops}</span> : null}
                          {missingNames.has(a.name) ? (
                            <>
                              {a.ops ? ' ' : null}
                              <Badge tone="red">{t('s8.alerts.noSteps')}</Badge>
                            </>
                          ) : null}
                        </td>
                        <td>
                          {canOperate ? (
                            <Button
                              size="xs"
                              variant="subtle"
                              aria-label={t('s8.alerts.editNamed', { name: a.name })}
                              onClick={() => setEditing(a)}
                            >
                              {t('s8.edit')}
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : null}
        {(state === 'default' || state === 'empty') && canOperate ? (
          <AlertForm
            key={editing?.name ?? ''}
            projectId={projectId}
            editing={editing}
            onDone={() => setEditing(undefined)}
          />
        ) : null}
      </Screen>
    </AppShell>
  );
}
