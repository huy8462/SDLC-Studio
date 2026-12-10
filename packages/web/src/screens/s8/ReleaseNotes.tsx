/**
 * SCR-79 Release notes (FR-S8-10; BR-S8-25; mục 5.5 của DDD-08; TSK-175). Mọi quyền xem; soạn bằng tác
 * tử: Người soạn.
 *
 * Chọn REL và ngôn ngữ (`?rel=`, `?lang=`): nội dung tệp release notes (`getReleaseNotes`), FR và DEF đã
 * nêu, mã FR, DEF của REL chưa được nêu (BR-S8-25). Chưa soạn thì máy chủ trả 404: trạng thái rỗng.
 * Nút "Soạn bằng tác tử" chạy tác tử `release-notes` cho REL (`composeReleaseNotes`) rồi trỏ tới lần chạy
 * trên SCR-22. Cuối trang là bảng các REL.
 */
import { Button, NativeSelect } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useComposeReleaseNotes, useReleaseNotes, type UiLanguage } from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { RELEASE_STATUS_TONE, s7Link } from '../s7/golive-text.js';
import { ReleasePicker, useSelectedRelease } from '../s7/GoLiveParts.js';
import { RunStarted, useS8Roles } from './S8Parts.js';
import { codeKind, s8Link, UI_LANGUAGES } from './s8-text.js';

export function ReleaseNotes() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const { releases, sorted, rel, setRel } = useSelectedRelease(projectId);
  const [params, setParams] = useSearchParams();
  const language: UiLanguage = params.get('lang') === 'en' ? 'en' : 'vi';
  const notes = useReleaseNotes(projectId, rel, language);
  const compose = useComposeReleaseNotes(projectId, rel);
  const noRelease = releases.data !== undefined && sorted.length === 0;
  const notComposed = notes.isError && notes.error.status === 404;
  const error = releases.error ?? (notComposed ? null : notes.error);
  const state = error
    ? 'error'
    : noRelease || notComposed
      ? 'empty'
      : notes.data === undefined
        ? 'loading'
        : 'default';
  const missing = notes.data?.missing ?? [];
  const setLanguage = (next: string) =>
    setParams(
      (p) => {
        const q = new URLSearchParams(p);
        q.set('lang', next);
        return q;
      },
      { replace: true },
    );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-79" state={state}>
        <PageHeader
          title={t('s8.notes.title')}
          sub={t('s8.notes.sub')}
          actions={
            <>
              <Button
                disabled={roles.canEdit === false || rel === '' || compose.isPending}
                loading={compose.isPending}
                onClick={() => compose.mutate()}
              >
                {t('s8.notes.compose')}
              </Button>
              <Button component={Link} variant="default" to={s8Link(projectId, 'updates')}>
                {t('s8.notes.toUpdates')}
              </Button>
            </>
          }
        />
        {roles.canEdit === false ? <RoleNotice held={roles.held} needs={roles.editNeeds} /> : null}
        {compose.isSuccess ? <RunStarted projectId={projectId} run={compose.data} /> : null}
        {compose.isError ? <ErrorAlert error={compose.error} /> : null}
        {sorted.length > 0 ? (
          <div className="row wrap" data-testid="filters">
            <ReleasePicker releases={sorted} value={rel} onChange={setRel} />
            <NativeSelect
              className="field"
              label={t('s8.notes.language')}
              value={language}
              data={UI_LANGUAGES.map((l) => ({ value: l, label: t(`s8.languages.${l}`) }))}
              onChange={(e) => setLanguage(e.currentTarget.value)}
            />
          </div>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void releases.refetch();
              void notes.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {state === 'empty' ? (
          noRelease ? (
            <EmptyState
              title={t('s8.noReleaseTitle')}
              action={
                <Button component={Link} to={s7Link(projectId, 'releases')}>
                  {t('s8.toReleases')}
                </Button>
              }
            >
              {t('s8.noReleaseBody')}
            </EmptyState>
          ) : (
            <EmptyState
              title={t('s8.notes.emptyTitle')}
              action={
                <Button component={Link} to={s7Link(projectId, 'releases')}>
                  {t('s8.toReleases')}
                </Button>
              }
            >
              {t('s8.notes.emptyBody', { rel, language: t(`s8.languages.${language}`) })}
            </EmptyState>
          )
        ) : null}
        {state === 'default' && notes.data ? (
          <div className="stack">
            {missing.length > 0 ? (
              <div className="alert t-yellow" role="status" data-testid="missing-count">
                {t('s8.notes.missingCount', { n: missing.length })}
              </div>
            ) : null}
            <section className="card" aria-labelledby="notes-h">
              <div className="card-h">
                <h2 id="notes-h">{t('s8.notes.of', { rel: notes.data.rel })}</h2>
              </div>
              <div className="card-b stack">
                <dl className="kv">
                  <dt>{t('s8.notes.frCodes')}</dt>
                  <dd className="mono" data-testid="fr-codes">
                    {notes.data.frCodes.length > 0 ? notes.data.frCodes.join(', ') : '—'}
                  </dd>
                  <dt>{t('s8.notes.defCodes')}</dt>
                  <dd className="mono" data-testid="def-codes">
                    {notes.data.defCodes.length > 0 ? notes.data.defCodes.join(', ') : '—'}
                  </dd>
                </dl>
                <pre
                  className="pre"
                  data-testid="notes-content"
                  tabIndex={0}
                  role="region"
                  aria-label={t('s8.notes.content')}
                >
                  {notes.data.content ?? ''}
                </pre>
              </div>
            </section>
            <section className="card" aria-labelledby="notes-missing-h">
              <div className="card-h">
                <h2 id="notes-missing-h">{t('s8.notes.missing')}</h2>
              </div>
              <div className="card-b">
                {missing.length === 0 ? (
                  <p className="muted">{t('s8.notes.noMissing')}</p>
                ) : (
                  <table className="tbl" data-testid="missing">
                    <caption>{t('s8.notes.missingCaption', { n: missing.length })}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('s8.notes.code')}</th>
                        <th scope="col">{t('s8.notes.kind')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {missing.map((c) => (
                        <tr key={c} data-missing={c}>
                          <td className="mono">
                            <Link
                              to={`/p/${encodeURIComponent(projectId)}/trace/codes/${encodeURIComponent(c)}`}
                            >
                              {c}
                            </Link>
                          </td>
                          <td>{codeKind(c)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>
        ) : null}
        {sorted.length > 0 ? (
          <section className="card" aria-labelledby="notes-rels-h">
            <div className="card-h">
              <h2 id="notes-rels-h">{t('s8.notes.releases')}</h2>
            </div>
            <div className="card-b">
              <table className="tbl">
                <caption>{t('s8.notes.releasesCaption', { n: sorted.length })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s8.notes.rel')}</th>
                    <th scope="col">{t('s8.notes.status')}</th>
                    <th scope="col">{t('s8.notes.frCount')}</th>
                    <th scope="col">{t('s8.notes.defCount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r) => (
                    <tr key={r.code} data-rel={r.code}>
                      <td className="mono">
                        {r.code === rel ? (
                          <span aria-current="true">{r.code}</span>
                        ) : (
                          <Button
                            size="xs"
                            variant="subtle"
                            title={t('s8.notes.select', { rel: r.code })}
                            onClick={() => setRel(r.code)}
                          >
                            {r.code}
                          </Button>
                        )}
                      </td>
                      <td>
                        <Badge tone={RELEASE_STATUS_TONE[r.status]}>
                          {t(`s7.rel.status.${r.status}`)}
                        </Badge>
                      </td>
                      <td>{r.frCodes.length}</td>
                      <td>{r.defCodes?.length ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </Screen>
    </AppShell>
  );
}
