/**
 * SCR-62 Sổ lỗi và chi tiết DEF (FR-S6-10, FR-S6-11, FR-S6-12, FR-S6-16; BR-S6-02, BR-S6-06,
 * BR-S6-07, BR-S6-22; mục 4, 5.5 của DDD-06; TSK-139). Ghi và chuyển: Người soạn; Hoãn: người ký giữ
 * vai trò Trưởng nhóm kiểm thử của cổng 6.
 *
 * Sổ lỗi đọc bằng `listDefects`, lọc theo trạng thái (đang mở, đã đóng), mức và mã yêu cầu (giữ trong
 * địa chỉ trang). "Lỗi lọt sau SIT" đếm DEF nguồn UAT mà mã yêu cầu có TC Đạt trong SIT trên cùng bản
 * build (BR-S6-22). `/stage/6/defects/:def` mở chi tiết với lịch sử trạng thái và các chuyển hợp lệ
 * theo sơ đồ DEF; Hoãn và Không phải lỗi cần lý do 10 đến 2.000 ký tự; Chờ kiểm thử lại cần bản build
 * chứa bản sửa và chạy lại TC trong việc nền. `?new=1` mở biểu mẫu Ghi DEF, điền sẵn từ SCR-60, SCR-61,
 * SCR-63. Bảng có cột Tiêu đề ngay sau cột Mã như prototype. Biểu mẫu có trường Tiêu đề 5 đến 150 ký tự
 * và Bước tái hiện 10 đến 5.000 ký tự (SRS-06 mục 7.2; DEF-P4-016); DEF ghi trước bản sửa không có
 * tiêu đề thì cột hiện dòng đầu không rỗng của Bước tái hiện, quá 80 ký tự thì cắt kèm "…"
 * (`defectTitle`, TSK-142). Cột TC hoặc bước UAT phát hiện vẫn giữ.
 */
import { Button, Checkbox, NativeSelect, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useChangeDefectStatus,
  useCreateDefect,
  useDefects,
  useTestRuns,
  type CreateDefectBody,
  type Defect,
  type DefectStatus,
  type Severity,
} from '../../api/s6.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import {
  charCount,
  DECISION_REASON,
  DEFECT_TRANSITIONS,
  defectPrefill,
  defectTitle,
  inRange,
  REPRO_LEN,
  TITLE_LEN,
  filterDefects,
  isClosed,
  leakedDefects,
  needsReason,
  SEVERITIES,
  type DefectFilter,
} from './exec-text.js';
import { EvidenceField, EvidenceLinks } from './Evidence.js';
import { allTestCases } from './s6-text.js';
import { RoleNotice, s6Link, useS6Roles, useTestViews } from './TestPlan.js';

const enc = encodeURIComponent;
const BUILD = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export const DEFECT_TONE: Readonly<Record<DefectStatus, Tone>> = {
  new: 'blue',
  fixing: 'yellow',
  awaiting_retest: 'yellow',
  deferred: 'gray',
  closed: 'green',
  not_a_defect: 'gray',
};
const SEVERITY_TONE: Readonly<Record<Severity, Tone>> = {
  critical: 'red',
  high: 'red',
  medium: 'yellow',
  low: 'gray',
};

function NewDefect({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pre = defectPrefill(params);
  const create = useCreateDefect(projectId);
  const [title, setTitle] = useState('');
  const [tc, setTc] = useState(pre.tc);
  const [uatStep, setUatStep] = useState(pre.uatStep);
  const [requirement, setRequirement] = useState(pre.requirement);
  const [outOfScope, setOutOfScope] = useState(false);
  const [crCode, setCrCode] = useState('');
  const [build, setBuild] = useState(pre.build);
  const [severity, setSeverity] = useState<Severity | ''>('');
  const [reproSteps, setReproSteps] = useState(pre.reproSteps);
  const [source, setSource] = useState<Defect['source']>(pre.source);
  const [evidence, setEvidence] = useState<string[]>([...pre.evidence]);
  // Giao diện chặn trước (DEF-P4-056, mẫu của DEF-P4-023): nút Lưu DEF luôn bấm được; thiếu hoặc sai
  // dữ liệu thì báo lỗi tại trường và không gọi máy chủ. Thiếu mã yêu cầu (hoặc mã CR khi ngoài yêu
  // cầu) báo câu ERR-S6-05 (BR-S6-02).
  const [tried, setTried] = useState(false);
  const buildOk = BUILD.test(build.trim());
  const titleOk = inRange(title.trim(), TITLE_LEN);
  const reproOk = inRange(reproSteps.trim(), REPRO_LEN);
  const traceOk = outOfScope ? crCode.trim() !== '' : requirement.trim() !== '';
  const ready = buildOk && titleOk && reproOk && traceOk;
  const traceError = `${t('errors.ERR-S6-05.message')} (ERR-S6-05)`;
  return (
    <section className="card" aria-label={t('s6x.def.newTitle')}>
      <div className="card-h">
        <h2>{t('s6x.def.newTitle')}</h2>
      </div>
      <div className="card-b">
        <form
          className="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!ready) return;
            const body: CreateDefectBody = {
              title: title.trim(),
              build: build.trim(),
              reproSteps: reproSteps.trim(),
              source,
              outOfScope,
              ...(tc.trim() ? { tc: tc.trim() } : {}),
              ...(uatStep.trim() ? { uatStep: uatStep.trim() } : {}),
              ...(requirement.trim() ? { requirement: requirement.trim() } : {}),
              ...(outOfScope && crCode.trim() ? { crCode: crCode.trim() } : {}),
              ...(severity ? { severity } : {}),
              ...(evidence.length > 0 ? { evidence } : {}),
            };
            create.mutate(body, {
              onSuccess: (d) =>
                void navigate(`${s6Link(projectId, 'defects')}/${enc(d.code)}`, {
                  replace: true,
                }),
            });
          }}
        >
          <TextInput
            className="field"
            label={t('s6x.def.colTitle')}
            required
            maxLength={TITLE_LEN.max}
            value={title}
            error={
              tried && !titleOk
                ? t('s6x.def.titleError', { n: charCount(title.trim()) })
                : undefined
            }
            onChange={(e) => setTitle(e.currentTarget.value)}
          />
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s6x.def.tc')}
              placeholder="TC-0215"
              value={tc}
              onChange={(e) => setTc(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s6x.def.uatStep')}
              placeholder="UC-14.4#2"
              value={uatStep}
              onChange={(e) => setUatStep(e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('s6x.def.source')}
              value={source}
              onChange={(e) => setSource(e.currentTarget.value as Defect['source'])}
              data={(['sit', 'uat', 'performance', 'security'] as const).map((s) => ({
                value: s,
                label: t(`s6x.source.${s}`),
              }))}
            />
          </div>
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s6x.def.requirement')}
              required={!outOfScope}
              placeholder="BR-S4-23"
              value={requirement}
              error={tried && !outOfScope && !traceOk ? traceError : undefined}
              onChange={(e) => setRequirement(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s6x.def.build')}
              required
              placeholder="1.0.0-rc.2"
              value={build}
              error={tried && !buildOk ? t('s6x.def.buildError') : undefined}
              onChange={(e) => setBuild(e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('s6x.def.severity')}
              description={t('s6x.def.severityHint')}
              value={severity}
              onChange={(e) => setSeverity(e.currentTarget.value as Severity | '')}
              data={[
                { value: '', label: t('s6x.def.severitySuggested') },
                ...SEVERITIES.map((s) => ({ value: s, label: t(`s6x.severity.${s}`) })),
              ]}
            />
          </div>
          <Checkbox
            label={t('s6x.def.outOfScope')}
            description={t('s6x.def.outOfScopeHint')}
            checked={outOfScope}
            onChange={(e) => setOutOfScope(e.currentTarget.checked)}
          />
          {outOfScope ? (
            <TextInput
              className="field"
              label={t('s6x.def.crCode')}
              required
              placeholder="CR-15"
              value={crCode}
              error={tried && outOfScope && !traceOk ? traceError : undefined}
              onChange={(e) => setCrCode(e.currentTarget.value)}
            />
          ) : null}
          <Textarea
            className="field"
            label={t('s6x.def.repro')}
            required
            autosize
            minRows={3}
            maxLength={REPRO_LEN.max}
            value={reproSteps}
            error={
              tried && !reproOk
                ? t('s6x.def.reproError', { n: charCount(reproSteps.trim()) })
                : undefined
            }
            onChange={(e) => setReproSteps(e.currentTarget.value)}
          />
          <EvidenceField projectId={projectId} value={evidence} onChange={setEvidence} />
          {create.isError ? <ErrorAlert error={create.error} /> : null}
          <div className="row">
            <Button type="submit" loading={create.isPending}>
              {t('s6x.def.create')}
            </Button>
            <Link className="btn" to={s6Link(projectId, 'defects')}>
              {t('s6x.def.cancel')}
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}

function DefectDetail({
  projectId,
  def,
  canEdit,
  canApprove,
}: {
  readonly projectId: string;
  readonly def: Defect;
  readonly canEdit: boolean | undefined;
  readonly canApprove: boolean | undefined;
}) {
  const { t, i18n } = useTranslation();
  const [progress, setProgress] = useState('');
  const change = useChangeDefectStatus(projectId, def.code, setProgress);
  // Người chỉ giữ vai trò ký cổng 6 (không có quyền soạn) chỉ chuyển được sang Hoãn, như API
  // (BR-S6-07; DEF-P4-013).
  const signOnly = canEdit === false && canApprove === true;
  const next = DEFECT_TRANSITIONS[def.status].filter((s) => !signOnly || s === 'deferred');
  const [to, setTo] = useState<DefectStatus | ''>('');
  const [reason, setReason] = useState('');
  const [fixBuild, setFixBuild] = useState(def.fixBuild ?? '');
  const target = to !== '' && next.includes(to) ? to : '';
  const reasonN = charCount(reason);
  const reasonBad =
    target !== '' &&
    needsReason(target) &&
    (reasonN < DECISION_REASON.min || reasonN > DECISION_REASON.max);
  const needsBuild = target === 'awaiting_retest';
  const ready =
    target !== '' &&
    !reasonBad &&
    (!needsBuild || BUILD.test(fixBuild.trim())) &&
    !(target === 'deferred' && canApprove === false);
  const time = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  return (
    <section className="card" aria-label={def.code} data-testid="defect-detail">
      <div className="card-h">
        <h2>{def.code}</h2>
        <Badge tone={DEFECT_TONE[def.status]}>{t(`s6x.status.${def.status}`)}</Badge>
      </div>
      <div className="card-b stack">
        <dl className="kv">
          <dt>{t('s6x.def.found')}</dt>
          <dd>{def.tc ?? def.uatStep ?? '—'}</dd>
          <dt>{t('s6x.def.colTitle')}</dt>
          <dd>{def.title ?? defectTitle(def.reproSteps)}</dd>
          <dt>{t('s6x.def.requirement')}</dt>
          <dd>{def.requirement ?? '—'}</dd>
          {def.outOfScope ? (
            <>
              <dt>{t('s6x.def.crCode')}</dt>
              <dd>{def.crCode ?? '—'}</dd>
            </>
          ) : null}
          <dt>{t('s6x.def.build')}</dt>
          <dd>{def.build}</dd>
          <dt>{t('s6x.def.severity')}</dt>
          <dd>
            <Badge tone={SEVERITY_TONE[def.severity]}>{t(`s6x.severity.${def.severity}`)}</Badge>
          </dd>
          <dt>{t('s6x.def.source')}</dt>
          <dd>{t(`s6x.source.${def.source}`)}</dd>
          <dt>{t('s6x.def.repro')}</dt>
          <dd className="pre">{def.reproSteps}</dd>
          {def.evidence && def.evidence.length > 0 ? (
            <>
              <dt>{t('s6x.run.colEvidence')}</dt>
              <dd>
                <EvidenceLinks projectId={projectId} paths={def.evidence} />
              </dd>
            </>
          ) : null}
          {def.fixBuild ? (
            <>
              <dt>{t('s6x.def.fixBuild')}</dt>
              <dd>{def.fixBuild}</dd>
            </>
          ) : null}
          {def.decisionReason ? (
            <>
              <dt>{t('s6x.def.reason')}</dt>
              <dd>{def.decisionReason}</dd>
              <dt>{t('s6x.def.decidedBy')}</dt>
              <dd>{def.decidedBy ?? '—'}</dd>
            </>
          ) : null}
        </dl>
        {next.length > 0 ? (
          <form
            className="form"
            aria-label={t('s6x.def.changeStatus')}
            onSubmit={(e) => {
              e.preventDefault();
              if (!ready) return;
              setProgress('');
              change.mutate(
                {
                  to: target as Exclude<DefectStatus, 'new'>,
                  ...(needsReason(target) ? { decisionReason: reason.trim() } : {}),
                  ...(needsBuild || (target === 'closed' && fixBuild.trim())
                    ? { fixBuild: fixBuild.trim() }
                    : {}),
                },
                {
                  onSuccess: () => {
                    setTo('');
                    setReason('');
                  },
                },
              );
            }}
          >
            <NativeSelect
              className="field"
              label={t('s6x.def.moveTo')}
              value={target}
              disabled={canEdit === false && !signOnly}
              onChange={(e) => setTo(e.currentTarget.value as DefectStatus | '')}
              data={[
                { value: '', label: t('s6x.def.pick') },
                ...next.map((s) => ({ value: s, label: t(`s6x.status.${s}`) })),
              ]}
            />
            {signOnly ? (
              <p className="dim" data-testid="sign-only">
                {t('s6x.def.signOnlyHint')}
              </p>
            ) : null}
            {target === 'deferred' ? <p className="dim">{t('s6x.def.deferHint')}</p> : null}
            {target !== '' && needsReason(target) ? (
              <Textarea
                className="field"
                label={t('s6x.def.reason')}
                description={t('s6x.def.reasonHint')}
                required
                autosize
                minRows={2}
                value={reason}
                onChange={(e) => setReason(e.currentTarget.value)}
                error={
                  reason !== '' && reasonBad ? t('s6x.def.reasonError', { n: reasonN }) : undefined
                }
              />
            ) : null}
            {needsBuild || target === 'closed' ? (
              <TextInput
                className="field"
                label={t('s6x.def.fixBuild')}
                description={needsBuild ? t('s6x.def.retestHint') : undefined}
                required={needsBuild}
                value={fixBuild}
                onChange={(e) => setFixBuild(e.currentTarget.value)}
              />
            ) : null}
            {change.isPending && progress !== '' ? (
              <p className="dim" role="status">
                {progress}
              </p>
            ) : null}
            {change.isError ? <ErrorAlert error={change.error} /> : null}
            <div className="row">
              <Button
                type="submit"
                disabled={!ready || (canEdit === false && !signOnly)}
                loading={change.isPending}
              >
                {t('s6x.def.apply')}
              </Button>
            </div>
          </form>
        ) : null}
        <div>
          <h3>{t('s6x.def.history')}</h3>
          <ol className="timeline">
            {def.history.map((h, i) => (
              <li key={`${h.at}-${i}`}>
                <strong>{t(`s6x.status.${h.to}`, { defaultValue: h.to })}</strong>{' '}
                <span className="dim">
                  {time(h.at)} · {h.by}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function Defects() {
  const { t } = useTranslation();
  const { projectId = '', def: code } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const roles = useS6Roles(projectId);
  const defects = useDefects(projectId);
  const runs = useTestRuns(projectId);
  const views = useTestViews(projectId);
  const list = defects.data ?? [];
  const creating = params.get('new') === '1';
  const st = params.get('st');
  const sev = params.get('sev') ?? '';
  const filter: DefectFilter = {
    status: st === 'open' || st === 'closed' ? st : '',
    severity: (SEVERITIES as readonly string[]).includes(sev) ? (sev as Severity) : '',
    requirement: params.get('req') ?? '',
  };
  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };
  const shown = filterDefects(list, filter);
  const cases = views.views ? allTestCases(views.views) : [];
  const leaks = leakedDefects(list, runs.data ?? [], cases);
  const selected = code === undefined ? undefined : list.find((d) => d.code === code);
  const state = defects.isError
    ? 'error'
    : defects.data === undefined
      ? 'loading'
      : list.length === 0 && !creating
        ? 'empty'
        : 'default';
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-62" state={state}>
        <PageHeader
          title={t('s6x.def.title')}
          sub={t('s6x.def.sub')}
          actions={
            <>
              <Badge tone={leaks.length > 0 ? 'yellow' : 'gray'}>
                {t('s6x.def.leaks', { n: leaks.length })}
              </Badge>
              <Link className="btn primary" to={`${s6Link(projectId, 'defects')}?new=1`}>
                {t('s6x.def.log')}
              </Link>
            </>
          }
        />
        {roles.canEdit === false ? (
          <RoleNotice held={roles.held} needs={t('s6x.def.needs')} />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert error={defects.error} onRetry={() => void defects.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={6} /> : null}
        {creating ? <NewDefect projectId={projectId} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s6x.def.emptyTitle')}
            action={
              <Link className="btn" to={s6Link(projectId, 'testRuns')}>
                {t('s6x.def.toRuns')}
              </Link>
            }
          >
            {t('s6x.def.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && list.length > 0 ? (
          <div className="stack">
            <div className="row wrap" role="group" aria-label={t('s6x.def.filters')}>
              <NativeSelect
                className="field"
                label={t('s6x.def.filterStatus')}
                value={filter.status}
                onChange={(e) => setParam('st', e.currentTarget.value)}
                data={[
                  { value: '', label: t('s6x.def.all') },
                  { value: 'open', label: t('s6x.def.open') },
                  { value: 'closed', label: t('s6x.def.closed') },
                ]}
              />
              <NativeSelect
                className="field"
                label={t('s6x.def.severity')}
                value={filter.severity}
                onChange={(e) => setParam('sev', e.currentTarget.value)}
                data={[
                  { value: '', label: t('s6x.def.all') },
                  ...SEVERITIES.map((s) => ({ value: s, label: t(`s6x.severity.${s}`) })),
                ]}
              />
              <TextInput
                className="field"
                type="search"
                label={t('s6x.def.requirement')}
                placeholder="FR-S4-09"
                value={filter.requirement}
                onChange={(e) => setParam('req', e.currentTarget.value)}
              />
            </div>
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6x.def.table')}>
              <table className="tbl">
                <caption>{t('s6x.def.caption', { n: shown.length, total: list.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s6x.def.colCode')}</th>
                    <th scope="col">{t('s6x.def.colTitle')}</th>
                    <th scope="col">{t('s6x.def.found')}</th>
                    <th scope="col">{t('s6x.def.requirement')}</th>
                    <th scope="col">{t('s6x.def.severity')}</th>
                    <th scope="col">{t('s6x.def.colStatus')}</th>
                    <th scope="col">{t('s6x.def.build')}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((d) => (
                    <tr
                      key={d.code}
                      data-def={d.code}
                      aria-current={d.code === code ? 'true' : undefined}
                      className={leaks.includes(d.code) ? 'flag' : undefined}
                    >
                      <td>
                        <Link to={`${s6Link(projectId, 'defects')}/${enc(d.code)}`}>{d.code}</Link>
                      </td>
                      <td data-col="title" title={d.reproSteps}>
                        {d.title ?? defectTitle(d.reproSteps)}
                      </td>
                      <td>{d.tc ?? d.uatStep ?? ''}</td>
                      <td>{d.outOfScope ? (d.crCode ?? '') : (d.requirement ?? '')}</td>
                      <td>
                        <Badge tone={SEVERITY_TONE[d.severity]}>
                          {t(`s6x.severity.${d.severity}`)}
                        </Badge>
                      </td>
                      <td>
                        <Badge tone={DEFECT_TONE[d.status]}>{t(`s6x.status.${d.status}`)}</Badge>
                        {!isClosed(d.status) && leaks.includes(d.code) ? (
                          <span className="dim"> {t('s6x.def.leak')}</span>
                        ) : null}
                      </td>
                      <td>{d.build}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {shown.length === 0 ? <p className="dim">{t('s6x.def.filterEmpty')}</p> : null}
            {code !== undefined && selected === undefined ? (
              <EmptyState title={t('s6x.def.notFound', { code })}>{null}</EmptyState>
            ) : null}
            {selected ? (
              <DefectDetail
                key={`${selected.code}-${selected.status}`}
                projectId={projectId}
                def={selected}
                canEdit={roles.canEdit}
                canApprove={roles.canApprove}
              />
            ) : null}
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
