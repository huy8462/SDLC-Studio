/**
 * SCR-64 Biên bản nghiệm thu (FR-S6-17, FR-S6-22; mục 5.6 của DDD-06; TSK-139). Lập: Người soạn; mọi
 * quyền xem.
 *
 * Biên bản là tài liệu TEST `bien-ban-nghiem-thu.<ngôn ngữ>.md` (`TEST-NGHIEM-THU`, template
 * `acceptance@1`) gồm 5 mục: phạm vi, bản build, kết quả theo UC, DEF còn mở và quyết định, kết luận.
 * "Lập biên bản" gọi `composeAcceptanceReport` cho bản build (còn DEF chặn thì ERR-S6-02; biên bản đã
 * ký thì ERR-DOC-03); lập lại giữ phiên bản và bảng ghi nhận thay đổi. "Xuất DOCX" gọi `createExport`
 * cho tài liệu; "Nộp vào cổng 6" mở kết quả CHK của cổng 6 (SCR-10). "Sửa kết luận" mở SCR-07.
 */
import { Button, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { exportFileUrl, useCreateExport, useSession } from '../../api/endpoints.js';
import { useComposeAcceptance } from '../../api/s6.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Markdown } from '../../components/Markdown.js';
import { Badge } from '../../components/StatusBadge.js';
import { ACCEPTANCE_ID, acceptanceBody, acceptanceBuild } from './exec-text.js';
import { DOC_STATUS_TONE, RoleNotice, s6Link, useS6Roles, useTestViews } from './TestPlan.js';

const enc = encodeURIComponent;
const BUILD = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function Acceptance() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const [params] = useSearchParams();
  const session = useSession();
  const roles = useS6Roles(projectId);
  const views = useTestViews(projectId);
  const compose = useComposeAcceptance(projectId);
  const exporting = useCreateExport(projectId);
  const view = views.views?.find((v) => v.document.docId === ACCEPTANCE_ID);
  const current = view ? acceptanceBuild(view.source) : undefined;
  const [build, setBuild] = useState(params.get('build') ?? '');
  const shownBuild = build.trim() === '' ? (current ?? '') : build;
  const state = views.error
    ? 'error'
    : views.views === undefined
      ? 'loading'
      : view === undefined
        ? 'empty'
        : 'default';
  const signed = view?.document.status === 'signed';
  const base = `/p/${enc(projectId)}`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-64" state={state}>
        <PageHeader
          title={t('s6x.acc.title')}
          sub={t('s6x.acc.sub')}
          actions={
            <>
              <Button
                variant="default"
                disabled={view === undefined}
                loading={exporting.isPending}
                onClick={() =>
                  exporting.mutate({
                    kind: 'document',
                    docId: ACCEPTANCE_ID,
                    format: 'docx',
                    language: i18n.language === 'en' ? 'en' : 'vi',
                  })
                }
              >
                {t('s6x.acc.export')}
              </Button>
              <Link className="btn primary" to={`${base}/gate/6/checks`}>
                {t('s6x.acc.submit')}
              </Link>
            </>
          }
        />
        {roles.canEdit === false ? (
          <RoleNotice held={roles.held} needs={t('s6x.acc.needs')} />
        ) : null}
        {exporting.isError ? <ErrorAlert error={exporting.error} /> : null}
        {exporting.data ? (
          <div className="alert" role="status">
            {t('s6x.acc.exported')}{' '}
            <a
              href={exportFileUrl(projectId, exporting.data.id)}
              download={exporting.data.fileName}
            >
              {exporting.data.fileName}
            </a>
          </div>
        ) : null}
        {state !== 'loading' && state !== 'error' && !signed ? (
          <form
            className="row wrap"
            aria-label={t('s6x.acc.compose')}
            onSubmit={(e) => {
              e.preventDefault();
              if (BUILD.test(shownBuild.trim())) compose.mutate(shownBuild.trim());
            }}
          >
            <TextInput
              className="field"
              label={t('s6x.uat.build')}
              required
              placeholder="1.0.0-rc.3"
              value={shownBuild}
              onChange={(e) => setBuild(e.currentTarget.value)}
            />
            <Button
              type="submit"
              disabled={!BUILD.test(shownBuild.trim()) || roles.canEdit === false}
              loading={compose.isPending}
            >
              {view ? t('s6x.acc.recompose') : t('s6x.acc.compose')}
            </Button>
          </form>
        ) : null}
        {compose.isError ? <ErrorAlert error={compose.error} /> : null}
        {compose.isSuccess ? (
          <div className="alert t-green" role="status">
            {t('s6x.acc.composed', { version: compose.data.version })}
          </div>
        ) : null}
        {state === 'error' ? <ErrorAlert error={views.error} onRetry={views.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock rows={8} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s6x.acc.emptyTitle')}
            action={
              <Link className="btn" to={s6Link(projectId, 'uat')}>
                {t('s6x.acc.toUat')}
              </Link>
            }
          >
            {t('s6x.acc.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && view ? (
          <section className="card" aria-label={view.document.title}>
            <div className="card-h">
              <h2>{view.document.title}</h2>
              <div className="row">
                <Badge tone={DOC_STATUS_TONE[view.document.status]}>
                  {t(`docStatus.${view.document.status}`)}
                </Badge>
                <span className="dim">
                  {t('s6x.acc.versionBuild', {
                    version: view.document.version,
                    build: current ?? '—',
                  })}
                </span>
                <Link to={`${base}/doc/${enc(ACCEPTANCE_ID)}`}>{t('s6x.acc.edit')}</Link>
              </div>
            </div>
            <div className="card-b">
              <Markdown markdown={acceptanceBody(view.source)} />
            </div>
          </section>
        ) : null}
      </Screen>
    </AppShell>
  );
}
