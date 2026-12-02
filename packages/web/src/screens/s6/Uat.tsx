/**
 * SCR-63 Phiên UAT (FR-S6-13, FR-S6-14, FR-S6-20, FR-S6-21; BR-S6-03; mục 5.6 của DDD-06; TSK-139).
 * Ghi: người ký giữ vai trò Người dùng nghiệp vụ của cổng 6.
 *
 * Bản build UAT giữ trong địa chỉ trang (`?build=`). Bảng "Kịch bản theo UC" đọc `listUatResults`:
 * mỗi UC với số bước và kết quả trên bản build. `/stage/6/uat/:uc` mở một kịch bản: "Bắt đầu phiên UAT"
 * gọi `startUat` (còn DEF mức Nghiêm trọng hoặc Cao chưa đóng thì ERR-S6-02 kèm danh sách mã), rồi
 * từng bước chọn Đạt hoặc Không đạt; "Lưu kết quả" gọi `saveUatResult`. Bước Không đạt có liên kết
 * "Ghi DEF" mở biểu mẫu DEF điền sẵn bước UAT (`UC-x#n`), FR của bước, bản build và tệp bằng chứng.
 * Tệp bằng chứng của phiên tải lên khi chọn và gửi cùng lần lưu (TSK-146).
 */
import { Button, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useSaveUatResult,
  useStartUat,
  useTestRuns,
  useUatResults,
  type UatResult,
  type UatScript,
} from '../../api/s6.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import {
  draftsOf,
  newDefectQuery,
  stepProblem,
  stepResultsOf,
  uatState,
  uatStepRef,
  usedValues,
  type StepDraft,
  type UatState,
} from './exec-text.js';
import { EvidenceField } from './Evidence.js';
import { StepForm } from './StepForm.js';
import { RoleNotice, s6Link, useS6Roles } from './TestPlan.js';

const enc = encodeURIComponent;
const BUILD = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

const UAT_TONE: Readonly<Record<UatState, Tone>> = {
  passed: 'green',
  failed: 'red',
  inProgress: 'blue',
  notStarted: 'gray',
};

function Session({
  projectId,
  script,
  build,
  recorded,
  canUat,
}: {
  readonly projectId: string;
  readonly script: UatScript;
  readonly build: string;
  readonly recorded: UatResult | undefined;
  readonly canUat: boolean | undefined;
}) {
  const { t } = useTranslation();
  const start = useStartUat(projectId);
  const save = useSaveUatResult(projectId);
  const [drafts, setDrafts] = useState<Map<number, StepDraft>>(() =>
    draftsOf(recorded?.steps ?? []),
  );
  const [evidence, setEvidence] = useState<string[]>(() => [...(recorded?.evidence ?? [])]);
  const [tried, setTried] = useState(false);
  const started = start.isSuccess || recorded !== undefined;
  const saved = save.data?.steps ?? recorded?.steps ?? [];
  const done = saved.length;
  const problems = script.steps.filter((s) =>
    drafts.has(s.step) ? stepProblem(drafts.get(s.step) ?? { message: '' }) : false,
  );
  const failedSteps = saved.filter((s) => s.outcome === 'fail');
  return (
    <section className="card" aria-label={script.uc} data-testid="uat-session">
      <div className="card-h">
        <h2>
          {t('s6x.uat.sessionTitle', {
            uc: script.uc,
            done,
            n: script.steps.length,
          })}
        </h2>
      </div>
      <div className="card-b stack">
        <p>{script.title}</p>
        {!started ? (
          <div className="row">
            <Button
              disabled={canUat === false}
              loading={start.isPending}
              onClick={() =>
                start.mutate(
                  { uc: script.uc, build },
                  { onSuccess: (r) => setDrafts(draftsOf(r.steps)) },
                )
              }
            >
              {t('s6x.uat.start')}
            </Button>
          </div>
        ) : null}
        {start.isError ? <ErrorAlert error={start.error} /> : null}
        {started ? (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              const steps = stepResultsOf(drafts);
              if (problems.length > 0 || steps.length === 0) return;
              save.mutate({ uc: script.uc, build, steps, evidence });
            }}
          >
            <StepForm
              steps={script.steps.map((s) => ({
                n: s.step,
                action: s.description,
                expected: s.expected,
                ...(s.frs.length > 0 ? { tag: s.frs.join(', ') } : {}),
              }))}
              drafts={drafts}
              disabled={canUat === false}
              showErrors={tried}
              onChange={(n, d) => setDrafts((m) => new Map(m).set(n, d))}
            />
            <EvidenceField
              projectId={projectId}
              value={evidence}
              onChange={setEvidence}
              disabled={canUat === false}
            />
            {save.isError ? <ErrorAlert error={save.error} /> : null}
            {save.isSuccess ? (
              <div className="alert t-green" role="status">
                {t('s6x.uat.saved', { done: save.data.steps.length, n: script.steps.length })}
              </div>
            ) : null}
            <div className="row wrap">
              <Button type="submit" loading={save.isPending} disabled={canUat === false}>
                {t('s6x.manual.save')}
              </Button>
              {failedSteps.map((f) => {
                const spec = script.steps.find((s) => s.step === f.step);
                return (
                  <Link
                    key={f.step}
                    className="btn"
                    to={`${s6Link(projectId, 'defects')}${newDefectQuery({
                      uatStep: uatStepRef(script.uc, f.step),
                      build,
                      ...(spec?.frs[0] ? { requirement: spec.frs[0] } : {}),
                      reproSteps: `${f.step}. ${spec?.description ?? ''}${f.message ? ` (${f.message})` : ''}`,
                      source: 'uat',
                      evidence: save.data?.evidence ?? recorded?.evidence ?? [],
                    })}`}
                  >
                    {t('s6x.uat.logDefect', { n: f.step })}
                  </Link>
                );
              })}
            </div>
          </form>
        ) : null}
      </div>
    </section>
  );
}

export function Uat() {
  const { t } = useTranslation();
  const { projectId = '', uc } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const roles = useS6Roles(projectId);
  const runs = useTestRuns(projectId);
  const build = params.get('build')?.trim() ?? '';
  const valid = BUILD.test(build);
  const uat = useUatResults(projectId, valid ? build : '');
  const [draftBuild, setDraftBuild] = useState(build);
  const scripts = uat.data?.scripts ?? [];
  const results = uat.data?.results ?? [];
  const builds = [
    ...new Set([...usedValues(runs.data ?? [], (r) => r.build), ...results.map((r) => r.build)]),
  ];
  const resultOf = (code: string) =>
    valid ? results.find((r) => r.uc === code && r.build === build) : undefined;
  const script = uc === undefined ? undefined : scripts.find((s) => s.uc === uc);
  const state = uat.isError
    ? 'error'
    : uat.data === undefined
      ? 'loading'
      : scripts.length === 0
        ? 'empty'
        : 'default';
  const withBuild = (path: string) => (valid ? `${path}?build=${enc(build)}` : path);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-63" state={state}>
        <PageHeader
          title={t('s6x.uat.title')}
          sub={t('s6x.uat.sub')}
          actions={
            <Link className="btn" to={withBuild(s6Link(projectId, 'acceptance'))}>
              {t('s6x.uat.toAcceptance')}
            </Link>
          }
        />
        {roles.canUat === false ? (
          <RoleNotice held={roles.held} needs={t('s6x.uat.needs')} />
        ) : null}
        <form
          className="row wrap"
          aria-label={t('s6x.uat.buildForm')}
          onSubmit={(e) => {
            e.preventDefault();
            const p = new URLSearchParams(params);
            if (draftBuild.trim()) p.set('build', draftBuild.trim());
            else p.delete('build');
            setParams(p, { replace: true });
          }}
        >
          <TextInput
            className="field"
            label={t('s6x.uat.build')}
            placeholder="1.0.0-rc.3"
            list="s6-uat-builds"
            value={draftBuild}
            onChange={(e) => setDraftBuild(e.currentTarget.value)}
            error={
              draftBuild.trim() !== '' && !BUILD.test(draftBuild.trim())
                ? t('s6x.run.buildError')
                : undefined
            }
          />
          <datalist id="s6-uat-builds">
            {builds.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
          <Button type="submit" variant="default">
            {t('s6x.uat.useBuild')}
          </Button>
        </form>
        {state === 'error' ? (
          <ErrorAlert error={uat.error} onRetry={() => void uat.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={6} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s6x.uat.emptyTitle')}
            action={
              <Link className="btn" to={s6Link(projectId, 'defects')}>
                {t('s6x.uat.toDefects')}
              </Link>
            }
          >
            {t('s6x.uat.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            {!valid ? <p className="dim">{t('s6x.uat.pickBuild')}</p> : null}
            {valid && script ? (
              <Session
                key={`${script.uc}/${build}`}
                projectId={projectId}
                script={script}
                build={build}
                recorded={resultOf(script.uc)}
                canUat={roles.canUat}
              />
            ) : null}
            {uc !== undefined && script === undefined ? (
              <EmptyState title={t('s6x.uat.notFound', { uc })}>{null}</EmptyState>
            ) : null}
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s6x.uat.table')}>
              <table className="tbl">
                <caption>{t('s6x.uat.table')}</caption>
                <thead>
                  <tr>
                    <th scope="col">UC</th>
                    <th scope="col">{t('s6x.uat.colScript')}</th>
                    <th scope="col" className="num">
                      {t('s6x.uat.colSteps')}
                    </th>
                    <th scope="col">{t('s6x.run.colResult')}</th>
                  </tr>
                </thead>
                <tbody>
                  {scripts.map((s) => {
                    const st = uatState(s, resultOf(s.uc));
                    return (
                      <tr key={s.uc} data-uc={s.uc} aria-current={s.uc === uc ? 'true' : undefined}>
                        <td>
                          <Link to={withBuild(`${s6Link(projectId, 'uat')}/${enc(s.uc)}`)}>
                            {s.uc}
                          </Link>
                        </td>
                        <td>{s.title}</td>
                        <td className="num">{s.steps.length}</td>
                        <td>
                          <Badge tone={UAT_TONE[st]}>{t(`s6x.uat.state.${st}`)}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
