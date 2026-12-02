/**
 * SCR-72 Gói bằng chứng (FR-S7-12; mục 5.5 của DDD-07; TSK-168). Mọi quyền xem; "Lập gói": Người soạn.
 *
 * Chọn REL ở đầu trang (`?rel=`); gói đã lập đọc bằng `getEvidencePack` (chưa lập: máy chủ trả 404,
 * màn hình hiện trạng thái rỗng). "Lập gói" gọi `buildEvidencePack`; bảng 9 thành phần có dấu Có hoặc
 * Thiếu và nguồn của từng thành phần; dưới bảng là commit lúc lập, mã băm và liên kết tải tệp nén
 * (`downloadEvidencePack`). Thành phần thiếu thì CHK-S7-07 chặn nộp cổng 7.
 */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { evidencePackUrl, useBuildEvidencePack, useEvidencePack } from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { evidenceRows, s7Link } from './golive-text.js';
import { ReleasePicker, useS7Roles, useSelectedRelease } from './GoLiveParts.js';

const enc = encodeURIComponent;

export function EvidencePack() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS7Roles(projectId);
  const { releases, sorted, rel, setRel } = useSelectedRelease(projectId);
  const pack = useEvidencePack(projectId, rel);
  const build = useBuildEvidencePack(projectId, rel);
  /** Chưa lập gói: máy chủ trả 404 cho REL đã có. */
  const notBuilt = pack.isError && pack.error.status === 404;
  const error = releases.error ?? (notBuilt ? null : pack.error);
  const state = error
    ? 'error'
    : releases.data === undefined
      ? 'loading'
      : sorted.length === 0 || notBuilt
        ? 'empty'
        : pack.data === undefined
          ? 'loading'
          : 'default';
  const rows = pack.data ? evidenceRows(pack.data.components) : undefined;
  const present = rows?.filter((r) => r.present).length ?? 0;
  const base = `/p/${enc(projectId)}`;
  const zip = `goi-bang-chung-${rel}.zip`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-72" state={state}>
        <PageHeader
          title={t('s7.evidence.title')}
          sub={rel ? t('s7.evidence.sub', { rel }) : t('s7.evidence.subNone')}
          actions={
            <>
              {rows ? (
                <span data-testid="evidence-progress">
                  {t('s7.evidence.progress', { n: present, total: rows.length })}
                </span>
              ) : null}
              <Button
                disabled={
                  roles.canEdit === false || rel === '' || state === 'loading' || state === 'error'
                }
                loading={build.isPending}
                onClick={() => build.mutate()}
              >
                {t('s7.evidence.build')}
              </Button>
              {pack.data ? (
                <Button
                  component="a"
                  variant="default"
                  href={evidencePackUrl(projectId, rel)}
                  download={zip}
                >
                  {t('s7.evidence.download')}
                </Button>
              ) : null}
            </>
          }
        />
        {roles.canEdit === false ? (
          <RoleNotice held={roles.held} needs={t('s7.env.needs')} />
        ) : null}
        {sorted.length > 0 ? (
          <div className="row wrap">
            <ReleasePicker releases={sorted} value={rel} onChange={setRel} />
          </div>
        ) : null}
        {build.isError ? <ErrorAlert error={build.error} /> : null}
        {build.isSuccess ? (
          <div className="alert t-green" role="status">
            {t('s7.evidence.built', { rel })}
          </div>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void releases.refetch();
              void pack.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={9} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={sorted.length === 0 ? t('s7.releases.emptyTitle') : t('s7.evidence.emptyTitle')}
            action={
              <Button
                component={Link}
                variant="default"
                to={s7Link(projectId, sorted.length === 0 ? 'releases' : 'checklist')}
              >
                {sorted.length === 0 ? t('s7.checklist.toReleases') : t('s7.drills.toChecklist')}
              </Button>
            }
          >
            {sorted.length === 0 ? t('s7.checklist.noRelease') : t('s7.evidence.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && rows && pack.data ? (
          <div className="stack">
            <section className="card" aria-labelledby="evidence-h">
              <div className="card-h">
                <h2 id="evidence-h">{t('s7.evidence.components')}</h2>
              </div>
              <div className="card-b">
                <table className="tbl" data-testid="evidence">
                  <caption>{t('s7.evidence.caption', { n: present, total: rows.length })}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('s7.evidence.no')}</th>
                      <th scope="col">{t('s7.evidence.component')}</th>
                      <th scope="col">{t('s7.evidence.state')}</th>
                      <th scope="col">{t('s7.evidence.source')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c, i) => (
                      <tr key={c.key} data-component={c.key}>
                        <td>{i + 1}</td>
                        <td>{t(`s7.evidence.keys.${c.key}`)}</td>
                        <td>
                          <Badge tone={c.present ? 'green' : 'red'}>
                            {c.present ? t('s7.evidence.present') : t('s7.evidence.missing')}
                          </Badge>
                        </td>
                        <td className="mono">{c.source ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {present < rows.length ? (
                  <p className="muted" data-testid="evidence-missing">
                    {t('s7.evidence.blocked')}
                  </p>
                ) : null}
              </div>
            </section>
            <section className="card" aria-labelledby="evidence-file-h">
              <div className="card-h">
                <h2 id="evidence-file-h">{t('s7.evidence.fileTitle')}</h2>
              </div>
              <div className="card-b">
                <dl className="kv">
                  <dt>{t('s7.evidence.file')}</dt>
                  <dd>
                    <a className="code" href={evidencePackUrl(projectId, rel)} download={zip}>
                      {zip}
                    </a>
                  </dd>
                  <dt>{t('s7.evidence.rel')}</dt>
                  <dd className="mono">{pack.data.rel}</dd>
                  <dt>{t('s7.evidence.commit')}</dt>
                  <dd className="mono" data-testid="evidence-commit">
                    {pack.data.commit}
                  </dd>
                  <dt>{t('s7.evidence.hash')}</dt>
                  <dd className="mono" data-testid="evidence-hash">
                    {pack.data.fileHash ?? '—'}
                  </dd>
                </dl>
              </div>
            </section>
            <div className="row wrap">
              <Button component={Link} variant="subtle" to={`${base}/gate/7/checks`}>
                {t('s7.evidence.toGate')}
              </Button>
              <Button component={Link} variant="subtle" to={s7Link(projectId, 'releases')}>
                {t('s7.evidence.toReleases')}
              </Button>
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
