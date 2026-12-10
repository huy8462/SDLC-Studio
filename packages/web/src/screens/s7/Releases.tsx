/**
 * SCR-73 Bản phát hành (FR-S7-13, FR-S7-19, BR-S7-24; mục 5.6 của DDD-07; TSK-168). Mọi quyền xem; tạo
 * REL: Người soạn; ghi kết quả triển khai: người ký giữ vai trò Vận hành của cổng 7.
 *
 * - Bảng REL (mới trước): bản build, số FR, số DEF, trạng thái, thời điểm và người triển khai, kết quả.
 * - "Tạo bản phát hành" gửi `createRelease`; danh sách FR, DEF để trống thì máy chủ lấy mặc định (FR có
 *   TSK đã nghiệm thu, DEF đã đóng kể từ REL trước).
 * - REL đang chọn (`?rel=`): các mã FR, DEF (mở tra cứu theo mã), liên kết ma trận truy vết lọc theo REL,
 *   biểu mẫu ghi kết quả triển khai (`recordDeployment`; cổng 7 chưa Đã ký: ERR-S7-08).
 */
import { Button, Radio, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useGates, useSession } from '../../api/endpoints.js';
import { useCreateRelease, useRecordDeployment, type Release } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import {
  BUILD,
  dateTimeText,
  deploymentFlags,
  isoToLocal,
  localToIso,
  RELEASE_STATUS_TONE,
  releaseMatrixHref,
  splitList,
  VERSION,
  type DeployOutcome,
} from './golive-text.js';
import { useS7Roles, useSelectedRelease } from './GoLiveParts.js';

const enc = encodeURIComponent;
const FR = /^FR-[A-Z0-9]+-\d+$/;
const DEF = /^DEF-[A-Z0-9-]+$/;

function CreateForm({
  projectId,
  existing,
  onDone,
}: {
  readonly projectId: string;
  readonly existing: readonly string[];
  readonly onDone: (rel: string) => void;
}) {
  const { t } = useTranslation();
  const create = useCreateRelease(projectId);
  const [version, setVersion] = useState('');
  const [build, setBuild] = useState('');
  const [frs, setFrs] = useState('');
  const [defs, setDefs] = useState('');
  const [tried, setTried] = useState(false);
  const frList = splitList(frs.replace(/\s+/g, '\n'));
  const defList = splitList(defs.replace(/\s+/g, '\n'));
  const badFr = frList.filter((c) => !FR.test(c));
  const badDef = defList.filter((c) => !DEF.test(c));
  const errors = {
    version: !VERSION.test(version.trim())
      ? t('s7.releases.versionError')
      : existing.includes(`REL-${version.trim()}`)
        ? t('s7.releases.versionTaken', { rel: `REL-${version.trim()}` })
        : undefined,
    build: BUILD.test(build.trim()) ? undefined : t('s7.perf.buildError'),
    frs: badFr.length > 0 ? t('s7.releases.codesInvalid', { list: badFr.join(', ') }) : undefined,
    defs:
      badDef.length > 0 ? t('s7.releases.codesInvalid', { list: badDef.join(', ') }) : undefined,
  };
  const ok = Object.values(errors).every((e) => e === undefined);
  const show = (e: string | undefined) => (tried ? e : undefined);
  return (
    <section className="card" aria-labelledby="rel-form-h">
      <div className="card-h">
        <h2 id="rel-form-h">{t('s7.releases.createTitle')}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!ok) return;
            create.mutate(
              {
                version: version.trim(),
                build: build.trim(),
                ...(frList.length > 0 ? { frCodes: frList } : {}),
                ...(defList.length > 0 ? { defCodes: defList } : {}),
              },
              { onSuccess: (r) => onDone(r.code) },
            );
          }}
        >
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s7.releases.version')}
              description={t('s7.releases.versionHint')}
              placeholder="1.0.0"
              withAsterisk
              value={version}
              error={show(errors.version)}
              onChange={(e) => setVersion(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s7.perf.build')}
              description={t('s7.perf.buildHint')}
              withAsterisk
              value={build}
              error={show(errors.build)}
              onChange={(e) => setBuild(e.currentTarget.value)}
            />
          </div>
          <Textarea
            className="field"
            label={t('s7.releases.frCodes')}
            description={t('s7.releases.frHint')}
            autosize
            minRows={2}
            value={frs}
            error={show(errors.frs)}
            onChange={(e) => setFrs(e.currentTarget.value)}
          />
          <Textarea
            className="field"
            label={t('s7.releases.defCodes')}
            description={t('s7.releases.defHint')}
            autosize
            minRows={2}
            value={defs}
            error={show(errors.defs)}
            onChange={(e) => setDefs(e.currentTarget.value)}
          />
          <div className="row">
            <Button type="submit" loading={create.isPending}>
              {t('s7.releases.create')}
            </Button>
            <Button variant="default" onClick={() => onDone('')}>
              {t('s7.env.cancel')}
            </Button>
          </div>
          {create.isError ? <ErrorAlert error={create.error} /> : null}
        </form>
      </div>
    </section>
  );
}

function DeployForm({
  projectId,
  release,
}: {
  readonly projectId: string;
  readonly release: Release;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const record = useRecordDeployment(projectId);
  const [outcome, setOutcome] = useState('');
  const [at, setAt] = useState(() => isoToLocal(new Date()));
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const iso = localToIso(at);
  const errors = {
    outcome: outcome === '' ? t('s7.releases.outcomeRequired') : undefined,
    at:
      iso === undefined
        ? t('s7.releases.atRequired')
        : new Date(iso).getTime() > Date.now() + 60_000
          ? t('s7.releases.atFuture')
          : undefined,
    note:
      outcome !== '' && outcome !== 'deployed' && note.trim() === ''
        ? t('s7.releases.noteRequired')
        : undefined,
  };
  const ok = Object.values(errors).every((e) => e === undefined);
  const show = (e: string | undefined) => (tried ? e : undefined);
  return (
    <section className="card" aria-labelledby="deploy-h">
      <div className="card-h">
        <h2 id="deploy-h">{t('s7.releases.deployTitle', { rel: release.code })}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!ok || iso === undefined) return;
            record.mutate({
              rel: release.code,
              deployedAt: iso,
              ...deploymentFlags(outcome as DeployOutcome),
              ...(note.trim() ? { result: note.trim() } : {}),
            });
          }}
        >
          <Radio.Group
            label={t('s7.releases.outcome')}
            withAsterisk
            value={outcome}
            error={show(errors.outcome)}
            onChange={setOutcome}
          >
            <div className="row wrap">
              {(['deployed', 'failed', 'rolled_back'] as const).map((o) => (
                <Radio key={o} value={o} label={t(`s7.releases.outcomeOf.${o}`)} />
              ))}
            </div>
          </Radio.Group>
          <div className="row wrap">
            <TextInput
              className="field"
              type="datetime-local"
              label={t('s7.releases.deployedAt')}
              withAsterisk
              value={at}
              error={show(errors.at)}
              onChange={(e) => setAt(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s7.releases.deployedBy')}
              description={t('s7.releases.deployedByHint')}
              readOnly
              value={session.data?.user?.displayName ?? ''}
            />
          </div>
          <Textarea
            className="field"
            label={t('s7.releases.note')}
            description={t('s7.releases.noteHint')}
            maxLength={5000}
            autosize
            minRows={2}
            value={note}
            error={show(errors.note)}
            onChange={(e) => setNote(e.currentTarget.value)}
          />
          <div className="row">
            <Button type="submit" loading={record.isPending}>
              {t('s7.releases.record')}
            </Button>
          </div>
          {record.isError ? <ErrorAlert error={record.error} /> : null}
          {record.isSuccess ? (
            <div className="alert t-green" role="status">
              {t('s7.releases.recorded', {
                rel: record.data.code,
                status: t(`s7.rel.status.${record.data.status}`),
              })}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

function CodeList({
  projectId,
  codes,
}: {
  readonly projectId: string;
  readonly codes: readonly string[];
}) {
  const { t } = useTranslation();
  if (codes.length === 0) return <span className="dim">{t('s7.releases.none')}</span>;
  return (
    <span className="row wrap">
      {codes.map((c) => (
        <Link key={c} className="code" to={`/p/${enc(projectId)}/trace/codes/${enc(c)}`}>
          {c}
        </Link>
      ))}
    </span>
  );
}

export function Releases() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS7Roles(projectId);
  const gates = useGates(projectId);
  const { releases, sorted, rel, setRel } = useSelectedRelease(projectId);
  const [creating, setCreating] = useState(false);
  const state = releases.isError
    ? 'error'
    : releases.data === undefined
      ? 'loading'
      : sorted.length === 0
        ? 'empty'
        : 'default';
  const selected = sorted.find((r) => r.code === rel);
  const gate7 = gates.data?.find((g) => g.gate === 7)?.status;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-73" state={state}>
        <PageHeader
          title={t('s7.releases.title')}
          sub={t('s7.releases.sub')}
          actions={
            <Button
              disabled={
                roles.canEdit === false || creating || state === 'loading' || state === 'error'
              }
              onClick={() => setCreating(true)}
            >
              {t('s7.releases.add')}
            </Button>
          }
        />
        {roles.canEdit === false || roles.canOperate === false ? (
          <RoleNotice
            held={roles.held}
            needs={[
              ...(roles.canEdit === false ? [t('s7.env.needs')] : []),
              ...(roles.canOperate === false ? [roles.operationsNeeds] : []),
            ].join('; ')}
          />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert error={releases.error} onRetry={releases.refetch} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {creating ? (
          <CreateForm
            projectId={projectId}
            existing={sorted.map((r) => r.code)}
            onDone={(code) => {
              setCreating(false);
              if (code) setRel(code);
            }}
          />
        ) : null}
        {state === 'empty' && !creating ? (
          <EmptyState title={t('s7.releases.emptyTitle')}>{t('s7.releases.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' ? (
          <section className="card" aria-labelledby="releases-h">
            <div className="card-h">
              <h2 id="releases-h">{t('s7.releases.list')}</h2>
            </div>
            <div className="card-b">
              <table className="tbl" data-testid="releases">
                <caption>{t('s7.releases.caption', { n: sorted.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s7.releases.rel')}</th>
                    <th scope="col">{t('s7.perf.buildCol')}</th>
                    <th scope="col">{t('s7.releases.frCount')}</th>
                    <th scope="col">{t('s7.releases.defCount')}</th>
                    <th scope="col">{t('s7.releases.status')}</th>
                    <th scope="col">{t('s7.releases.deployedAt')}</th>
                    <th scope="col">{t('s7.releases.deployedBy')}</th>
                    <th scope="col">{t('s7.releases.result')}</th>
                    <th scope="col">{t('s7.perf.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r) => (
                    <tr
                      key={r.code}
                      data-rel={r.code}
                      aria-current={r.code === rel ? 'true' : undefined}
                    >
                      <td className="mono">{r.code}</td>
                      <td className="mono">{r.build}</td>
                      <td>{r.frCodes.length}</td>
                      <td>{r.defCodes?.length ?? 0}</td>
                      <td>
                        <Badge tone={RELEASE_STATUS_TONE[r.status]}>
                          {t(`s7.rel.status.${r.status}`)}
                        </Badge>
                      </td>
                      <td>{r.deployedAt ? dateTimeText(r.deployedAt, i18n.language) : '—'}</td>
                      <td>{r.deployedBy ?? '—'}</td>
                      <td>{r.result ?? '—'}</td>
                      <td>
                        <div className="row">
                          <Button
                            variant="subtle"
                            size="compact-sm"
                            aria-label={t('s7.releases.viewNamed', { rel: r.code })}
                            disabled={r.code === rel}
                            onClick={() => setRel(r.code)}
                          >
                            {t('s7.releases.view')}
                          </Button>
                          <Link
                            to={releaseMatrixHref(projectId, r.code)}
                            aria-label={t('s7.releases.matrixNamed', { rel: r.code })}
                          >
                            {t('s7.releases.matrix')}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
        {state === 'default' && selected ? (
          <section className="card" aria-labelledby="rel-content-h">
            <div className="card-h">
              <h2 id="rel-content-h">{t('s7.releases.content', { rel: selected.code })}</h2>
            </div>
            <div className="card-b">
              <dl className="kv" data-testid="rel-content">
                <dt>{t('s7.releases.frCodes')}</dt>
                <dd>
                  <CodeList projectId={projectId} codes={selected.frCodes} />
                </dd>
                <dt>{t('s7.releases.defCodes')}</dt>
                <dd>
                  <CodeList projectId={projectId} codes={selected.defCodes ?? []} />
                </dd>
              </dl>
            </div>
          </section>
        ) : null}
        {state === 'default' && selected && gate7 !== undefined && gate7 !== 'signed' ? (
          <div className="alert t-yellow" role="status" data-testid="gate7-notice">
            {t('s7.releases.gate7Notice', { status: t(`gate.${gate7}`) })}
          </div>
        ) : null}
        {state === 'default' && selected && roles.canOperate !== false ? (
          <DeployForm key={selected.code} projectId={projectId} release={selected} />
        ) : null}
      </Screen>
    </AppShell>
  );
}
