/**
 * SCR-61 Nhập kết quả thủ công (FR-S6-09, ERR-S6-06; mục 5.4 của DDD-06; TSK-139). Sửa: Người soạn.
 *
 * Bảng bước lấy từ cột Các bước và Kết quả mong đợi của TC (như SCR-58). Mỗi bước chọn Đạt hoặc Không
 * đạt; bước Không đạt cần nhận xét 5 đến 2.000 ký tự. "Lưu kết quả" gọi `saveManualResult` với các
 * bước đã chọn. Có bước Không đạt thì "Ghi DEF từ bước không đạt" mở biểu mẫu DEF của SCR-62 đã điền
 * TC, bản build, mã yêu cầu, bước tái hiện và tệp bằng chứng. Tệp bằng chứng tải lên ngay khi chọn và
 * gửi cùng lần lưu (TSK-146).
 */
import { Button } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useSaveManualResult, useTestRuns } from '../../api/s6.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import {
  draftsOf,
  newDefectQuery,
  reproOf,
  stepProblem,
  stepResultsOf,
  type StepDraft,
} from './exec-text.js';
import { allTestCases, stepsOf } from './s6-text.js';
import { StepForm } from './StepForm.js';
import { EvidenceField } from './Evidence.js';
import { RoleNotice, s6Link, useS6Roles, useTestViews } from './TestPlan.js';
import { runLink } from './TestRun.js';

export function ManualResult() {
  const { t } = useTranslation();
  const { projectId = '', seq: seqParam = '', tc = '' } = useParams();
  const seq = Number(seqParam);
  const session = useSession();
  const roles = useS6Roles(projectId);
  const runs = useTestRuns(projectId);
  const views = useTestViews(projectId);
  const save = useSaveManualResult(projectId, seq, tc);
  const run = runs.data?.find((r) => r.seq === seq);
  const result = run?.results.find((r) => r.tc === tc);
  const testCase = views.views ? allTestCases(views.views).find((c) => c.code === tc) : undefined;
  const steps = testCase ? stepsOf(testCase) : [];
  const [drafts, setDrafts] = useState<Map<number, StepDraft>>(new Map());
  const [evidence, setEvidence] = useState<string[]>([]);
  const [loadedFor, setLoadedFor] = useState('');
  const [tried, setTried] = useState(false);
  const key = `${seq}/${tc}/${result?.steps.length ?? 0}`;
  useEffect(() => {
    if (result && loadedFor !== key) {
      setDrafts(draftsOf(result.steps));
      setEvidence([...(result.evidence ?? [])]);
      setLoadedFor(key);
    }
  }, [result, key, loadedFor]);
  const error = runs.error ?? views.error;
  const state = error
    ? 'error'
    : runs.data === undefined || views.views === undefined
      ? 'loading'
      : run === undefined || result === undefined || testCase === undefined
        ? 'empty'
        : 'default';
  const problems = steps.filter((s) => stepProblem(drafts.get(s.n) ?? { message: '' }));
  const saved = save.data?.steps ?? result?.steps ?? [];
  const failed = saved.some((s) => s.outcome === 'fail');
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-61" state={state} narrow>
        <PageHeader
          crumbs={
            <>
              <Link to={run ? runLink(projectId, seq) : s6Link(projectId, 'testRuns')}>
                {t('s6x.run.title')}
              </Link>{' '}
              / {tc}
            </>
          }
          title={t('s6x.manual.title', { tc })}
          sub={
            run && testCase
              ? t('s6x.manual.sub', {
                  tc,
                  sources: testCase.sourcesText,
                  seq,
                  build: run.build,
                  environment: run.environment,
                })
              : undefined
          }
          actions={
            <Link
              className="btn"
              to={run ? runLink(projectId, seq) : s6Link(projectId, 'testRuns')}
            >
              {t('s6x.manual.back')}
            </Link>
          }
        />
        {roles.canEdit === false ? (
          <RoleNotice held={roles.held} needs={t('s6x.run.needs')} />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void runs.refetch();
              views.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={6} /> : null}
        {state === 'empty' ? (
          <EmptyState title={t('s6x.manual.emptyTitle')}>{t('s6x.manual.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' && run ? (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              if (problems.length > 0) return;
              save.mutate({ steps: stepResultsOf(drafts), evidence });
            }}
          >
            <StepForm
              steps={steps.map((s) => ({ n: s.n, action: s.action, expected: s.expected }))}
              drafts={drafts}
              disabled={roles.canEdit === false}
              showErrors={tried}
              onChange={(n, d) => setDrafts((m) => new Map(m).set(n, d))}
            />
            <section className="card" aria-label={t('s6x.evidence.label')}>
              <div className="card-b">
                <EvidenceField
                  projectId={projectId}
                  value={evidence}
                  onChange={setEvidence}
                  disabled={roles.canEdit === false}
                />
              </div>
            </section>
            {save.isError ? <ErrorAlert error={save.error} /> : null}
            {save.isSuccess ? (
              <div className="alert t-green" role="status">
                {t('s6x.manual.saved', { outcome: t(`s6x.outcome.${save.data.outcome}`) })}
              </div>
            ) : null}
            <div className="row">
              <Button type="submit" loading={save.isPending} disabled={roles.canEdit === false}>
                {t('s6x.manual.save')}
              </Button>
              {failed ? (
                <Link
                  className="btn"
                  to={`${s6Link(projectId, 'defects')}${newDefectQuery({
                    tc,
                    build: run.build,
                    ...(testCase?.sources[0] ? { requirement: testCase.sources[0] } : {}),
                    reproSteps: reproOf(steps, saved),
                    source: 'sit',
                    evidence: save.data?.evidence ?? result?.evidence ?? [],
                  })}`}
                >
                  {t('s6x.manual.logDefect')}
                </Link>
              ) : null}
            </div>
          </form>
        ) : null}
      </Screen>
    </AppShell>
  );
}
