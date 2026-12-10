/**
 * SCR-66 Quy trình triển khai (FR-S7-02, FR-S7-03; mục 5.1 của DDD-07; TSK-162). Mọi quyền xem.
 *
 * Bảng các bước lấy từ mục "Các bước" của tài liệu CI/CD (`REL-CICD`, template `cicd@1`) do tác tử
 * `compose` soạn; dưới đó là kết quả `checkInfra` (khác biệt giữa mô tả hạ tầng và TSD). Chưa có tài liệu
 * CI/CD thì trạng thái rỗng, chỉ về SCR-65 để soạn.
 */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useDocument, useDocuments, useSession } from '../../api/endpoints.js';
import { useInfraCheck } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { InfraDiffTable } from './Infra.js';
import { pipelineSteps, RELEASE_DOCS } from './s7-text.js';

const enc = encodeURIComponent;

function Steps({ projectId, docId }: { readonly projectId: string; readonly docId: string }) {
  const { t } = useTranslation();
  const doc = useDocument(projectId, docId, undefined);
  if (doc.isError) return <ErrorAlert error={doc.error} onRetry={doc.refetch} />;
  if (!doc.data) return <LoadingBlock rows={4} />;
  const steps = pipelineSteps(doc.data.source);
  if (!steps || steps.rows.length === 0)
    return (
      <p className="muted" data-testid="steps-none">
        {t('s7.pipeline.noSteps')}
      </p>
    );
  return (
    <table className="tbl" data-testid="pipeline-steps">
      <caption>{t('s7.pipeline.stepsCaption', { n: steps.rows.length })}</caption>
      <thead>
        <tr>
          {steps.header.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {steps.rows.map((r, i) => (
          <tr key={String(i)}>
            {steps.header.map((h, j) => (
              <td key={h} className={/lệnh|command/i.test(h) ? 'mono' : undefined}>
                {r[j] ?? ''}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Pipeline() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const docs = useDocuments(projectId, 7);
  const check = useInfraCheck(projectId);
  const base = `/p/${enc(projectId)}`;
  const doc = docs.data?.find((d) => d.docId === RELEASE_DOCS.cicd);
  const state = docs.isError
    ? 'error'
    : docs.data === undefined
      ? 'loading'
      : doc === undefined
        ? 'empty'
        : 'default';
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-66" state={state}>
        <PageHeader
          title={t('s7.pipeline.title')}
          sub={t('s7.pipeline.sub')}
          actions={
            <div className="row">
              {doc ? (
                <Button component={Link} variant="default" to={`${base}/doc/${enc(doc.docId)}`}>
                  {t('s7.pipeline.openDoc', { id: doc.docId, version: doc.version })}
                </Button>
              ) : null}
              <Button component={Link} to={`${base}/stage/7/performance`}>
                {t('s7.pipeline.toPerformance')}
              </Button>
            </div>
          }
        />
        {state === 'error' ? <ErrorAlert error={docs.error} onRetry={docs.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s7.pipeline.emptyTitle')}
            action={
              <Button component={Link} to={`${base}/stage/7/environments`}>
                {t('s7.pipeline.toInfra')}
              </Button>
            }
          >
            {t('s7.pipeline.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && doc ? (
          <div className="stack">
            <section className="card" aria-labelledby="steps-h">
              <div className="card-h">
                <h2 id="steps-h">{t('s7.pipeline.steps')}</h2>
              </div>
              <div className="card-b">
                <Steps projectId={projectId} docId={doc.docId} />
              </div>
            </section>
            <section className="card" aria-labelledby="pipe-diff-h">
              <div className="card-h">
                <h2 id="pipe-diff-h">{t('s7.infra.diffTitle')}</h2>
              </div>
              <div className="card-b">
                {check.isPending ? <LoadingBlock rows={2} /> : null}
                {check.isError ? <ErrorAlert error={check.error} onRetry={check.refetch} /> : null}
                {check.data ? <InfraDiffTable violations={check.data.violations} /> : null}
              </div>
            </section>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
