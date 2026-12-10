/**
 * SCR-65 Môi trường và mô tả hạ tầng, phần mô tả hạ tầng (FR-S7-01, FR-S7-03, FR-S7-14; mục 5.1 của
 * DDD-07; TSK-162). Đặt dưới bảng môi trường của `Environments`.
 *
 * - Tài liệu mô tả hạ tầng (`REL-HT`) mở ở trình xem tài liệu; "Soạn bằng tác tử" chạy tác tử `compose`
 *   của giai đoạn 7 (Người soạn, cần ít nhất một môi trường) rồi mở màn hình lần chạy.
 * - "Khác biệt với TSD": kết quả `checkInfra` (CHK-S7-09). Mô tả có thể chứa bí mật thì hiện ERR-S7-09
 *   kèm tệp và dòng, không có giá trị.
 */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { useDocuments, useStartRun } from '../../api/endpoints.js';
import { useInfraCheck, type InfraViolation } from '../../api/s7.js';
import { ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { DOC_STATUS_TONE } from '../s6/TestPlan.js';
import { RELEASE_DOCS } from './s7-text.js';

const enc = encodeURIComponent;

/** Bảng khác biệt với TSD (dùng cả ở SCR-66). */
export function InfraDiffTable({ violations }: { readonly violations: readonly InfraViolation[] }) {
  const { t } = useTranslation();
  if (violations.length === 0)
    return (
      <div className="alert t-green" role="status" data-testid="infra-match">
        {t('s7.infra.match')}
      </div>
    );
  return (
    <table className="tbl" data-testid="infra-diff">
      <caption>{t('s7.infra.diffCaption', { n: violations.length })}</caption>
      <thead>
        <tr>
          <th scope="col">{t('s7.infra.item')}</th>
          <th scope="col">{t('s7.infra.difference')}</th>
          <th scope="col">{t('s7.infra.line')}</th>
        </tr>
      </thead>
      <tbody>
        {violations.map((v, i) => (
          <tr key={`${v.code ?? ''}-${String(i)}`}>
            <td className="mono">{v.code ?? '—'}</td>
            <td>{v.message}</td>
            <td className="mono">{v.line ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function InfraSection({
  projectId,
  canEdit,
  hasEnvironments,
}: {
  readonly projectId: string;
  readonly canEdit: boolean | undefined;
  readonly hasEnvironments: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const docs = useDocuments(projectId, 7);
  const check = useInfraCheck(projectId);
  const start = useStartRun(projectId);
  const base = `/p/${enc(projectId)}`;
  const doc = docs.data?.find((d) => d.docId === RELEASE_DOCS.infra);
  return (
    <>
      <section className="card" aria-labelledby="infra-doc-h">
        <div className="card-h">
          <h2 id="infra-doc-h">{t('s7.infra.title')}</h2>
          {doc ? (
            <Badge tone={DOC_STATUS_TONE[doc.status]}>{t(`docStatus.${doc.status}`)}</Badge>
          ) : null}
        </div>
        <div className="card-b stack">
          <p className="muted">{t('s7.infra.sub')}</p>
          <div className="row wrap">
            {doc ? (
              <Button component={Link} variant="default" to={`${base}/doc/${enc(doc.docId)}`}>
                {t('s7.infra.open', { id: doc.docId, version: doc.version })}
              </Button>
            ) : (
              <span data-testid="infra-none">{t('s7.infra.none')}</span>
            )}
            <Button
              disabled={canEdit !== true || !hasEnvironments}
              loading={start.isPending}
              onClick={() =>
                start.mutate(
                  { stage: 7, agentType: 'compose' },
                  { onSuccess: (r) => void navigate(`${base}/runs/${enc(r.runId)}`) },
                )
              }
            >
              {t('s7.infra.compose')}
            </Button>
            <Button component={Link} variant="subtle" to={`${base}/stage/7/pipeline`}>
              {t('s7.infra.toPipeline')}
            </Button>
          </div>
          {!hasEnvironments ? <p className="muted">{t('s7.infra.needEnv')}</p> : null}
          {start.isError ? <ErrorAlert error={start.error} /> : null}
        </div>
      </section>
      <section className="card" aria-labelledby="infra-diff-h">
        <div className="card-h">
          <h2 id="infra-diff-h">{t('s7.infra.diffTitle')}</h2>
        </div>
        <div className="card-b">
          {check.isPending ? <LoadingBlock rows={2} /> : null}
          {check.isError ? <ErrorAlert error={check.error} onRetry={check.refetch} /> : null}
          {check.data ? <InfraDiffTable violations={check.data.violations} /> : null}
        </div>
      </section>
    </>
  );
}
