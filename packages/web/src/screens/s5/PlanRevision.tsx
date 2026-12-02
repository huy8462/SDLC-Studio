/**
 * Thẻ "Bản sửa đổi" của SCR-53 (FR-S5-21; mục 5.8 của DDD-05; TSK-125): các bản đã duyệt, bản đang
 * mở kèm TSK thay đổi, ô lý do và nút mở bản sửa đổi (kế hoạch Đã duyệt), nút hủy (Đang sửa đổi). Duyệt
 * bản sửa đổi dùng nút "Duyệt kế hoạch" ở đầu trang.
 */
import { Button, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  useCancelRevision,
  useOpenRevision,
  type WorkPlan,
  type WorkPlanView,
} from '../../api/s5.js';
import { ErrorAlert } from '../../components/DataState.js';
import { Codes } from './Codes.js';

export const REVISION_REASON = { min: 10, max: 5000 } as const;

const len = (s: string) => [...s.trim()].length;

export function PlanRevision({
  projectId,
  plan,
  open,
  canEdit,
  formatTime,
}: {
  readonly projectId: string;
  readonly plan: WorkPlan;
  readonly open: WorkPlanView['revision'];
  readonly canEdit: boolean;
  readonly formatTime: (iso: string | undefined) => string;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [shown, setShown] = useState(false);
  const opening = useOpenRevision(projectId, plan.batch);
  const cancel = useCancelRevision(projectId, plan.batch);
  const bad = len(reason) < REVISION_REASON.min || len(reason) > REVISION_REASON.max;
  const done = (plan.revisions ?? [])
    .filter((r) => r.approvedAt !== undefined)
    .sort((a, b) => b.number - a.number);
  const first = plan.approvedAt !== undefined && !done.some((r) => r.number === 1);
  return (
    <section className="card" aria-label={t('s5.plan.revisions')} data-testid="revisions">
      <div className="card-h">
        <h2>{t('s5.plan.revisions')}</h2>
      </div>
      <div className="card-b">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s5.plan.revisions')}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{t('s5.plan.revNumber')}</th>
                <th scope="col">{t('s5.plan.revReason')}</th>
                <th scope="col">{t('s5.plan.revApprover')}</th>
                <th scope="col">{t('s5.plan.revAt')}</th>
                <th scope="col">{t('s5.plan.revTasks')}</th>
              </tr>
            </thead>
            <tbody>
              {open ? (
                <tr className="flag" data-revision={open.number}>
                  <td>{open.number}</td>
                  <td>{open.reason}</td>
                  <td colSpan={2}>{t('s5.plan.revOpen')}</td>
                  <td>
                    <Codes list={open.changedTasks} />
                  </td>
                </tr>
              ) : null}
              {done.map((r) => (
                <tr key={r.number} data-revision={r.number}>
                  <td>{r.number}</td>
                  <td>{r.reason}</td>
                  <td>{r.approvedBy}</td>
                  <td>{formatTime(r.approvedAt)}</td>
                  <td>
                    <Codes list={r.changedTasks} />
                  </td>
                </tr>
              ))}
              {first ? (
                <tr data-revision={1}>
                  <td>1</td>
                  <td>{t('s5.plan.firstApproval')}</td>
                  <td>{plan.approvedBy}</td>
                  <td>{formatTime(plan.approvedAt)}</td>
                  <td />
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {!open && done.length === 0 && !first ? (
          <p className="dim">{t('s5.plan.noRevisions')}</p>
        ) : null}
        {canEdit && plan.status === 'approved' ? (
          <div className="form">
            <Textarea
              id="plan-revision-reason"
              className="field"
              data-field="Lý do sửa đổi"
              label={t('s5.plan.revisionReason')}
              description={t('s5.plan.revisionReasonHint', REVISION_REASON)}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              placeholder={t('s5.plan.revisionReasonPlaceholder')}
              autosize
              minRows={2}
              value={reason}
              onChange={(e) => setReason(e.currentTarget.value)}
              error={
                shown && bad
                  ? // DEF-P4-054: câu ERR-S5-10 kèm nguyên nhân (thiếu lý do hoặc sai độ dài), SRS-05 mục 9
                    `${t('errors.ERR-S5-10.message')}. ${t('s5.plan.revisionReason')}: ${t('s5.plan.revisionReasonError', REVISION_REASON)} (ERR-S5-10)`
                  : undefined
              }
            />
            <div className="form-actions">
              <Button
                variant="default"
                loading={opening.isPending}
                onClick={() => {
                  setShown(true);
                  if (!bad) opening.mutate(reason.trim(), { onSuccess: () => setReason('') });
                }}
              >
                {t('s5.plan.openRevision')}
              </Button>
            </div>
          </div>
        ) : null}
        {canEdit && plan.status === 'revising' ? (
          <div className="form-actions">
            <Button variant="default" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              {t('s5.plan.cancelRevision')}
            </Button>
          </div>
        ) : null}
        {opening.isError ? <ErrorAlert error={opening.error} /> : null}
        {cancel.isError ? <ErrorAlert error={cancel.error} /> : null}
      </div>
    </section>
  );
}
