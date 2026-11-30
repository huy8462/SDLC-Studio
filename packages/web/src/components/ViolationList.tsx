/**
 * Danh sách vi phạm truy vết của tài liệu đang xem (TSK-024 bước 3): loại, mã, nội dung, liên kết
 * tới mục và dòng trong tệp nguồn. Dữ liệu từ `checkTrace` tại đầu nhánh.
 */
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { ApiError } from '../api/client.js';
import type { TraceReport, Violation } from '../api/endpoints.js';
import { anchorOf } from '../lib/doc-source.js';
import { ErrorAlert, LoadingBlock } from './DataState.js';

export interface ViolationListProps {
  readonly query: UseQueryResult<TraceReport, ApiError>;
  readonly violations: readonly Violation[];
  readonly onSelect: (sectionId: string) => void;
}

export function ViolationList({ query, violations, onSelect }: ViolationListProps) {
  const { t } = useTranslation();
  if (query.isError) return <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />;
  if (query.isPending) return <LoadingBlock rows={3} />;
  return (
    <section id="violation-list" className="card" aria-label={t('doc.violationList')}>
      <div className="card-h">
        <h2>{t('doc.violationList')}</h2>
      </div>
      <div className="card-b">
        {violations.length === 0 ? (
          <p>{t('doc.noViolations')}</p>
        ) : (
          <ul className="vlist">
            {violations.map((v, i) => (
              <li key={`${v.kind}-${v.code ?? ''}-${v.line ?? i}-${i}`}>
                <span className="badge t-red">{t(`violation.${v.kind}`)}</span>{' '}
                {v.code ? <span className="code">{v.code}</span> : null} {v.message}{' '}
                {v.sectionId ? (
                  <a
                    href={`#${anchorOf(v.sectionId)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelect(v.sectionId ?? '');
                    }}
                  >
                    {v.line === undefined
                      ? t('doc.goToSection')
                      : t('doc.goToLine', { line: v.line })}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
