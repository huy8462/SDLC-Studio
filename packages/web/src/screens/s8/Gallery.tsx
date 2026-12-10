/**
 * SCR-78 Thư viện ảnh chụp (FR-S8-08, FR-S8-09, FR-S8-13; mục 5.4 của DDD-08; TSK-175). Mọi quyền xem;
 * chụp: Người soạn.
 *
 * Ảnh hướng dẫn của một REL (`listGuideScreenshots?rel=`), lọc theo ngôn ngữ giao diện, nhóm theo SCR;
 * mỗi ảnh ghi mục UG, bước, bản build, tệp ảnh trong repo. Bảng "Bước không chụp được" (ERR-S8-05). Lần
 * chụp (`captureGuideScreens`, API-07) là việc nền: chọn môi trường dùng dữ liệu mẫu, không phải
 * production (BR-S8-23, ERR-S8-03); bản build là bản build của REL (ERR-S8-04); có thể giới hạn mục UG.
 */
import { Button, NativeSelect, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useEnvironments } from '../../api/s7.js';
import {
  guideShotUrl,
  useCaptureGuideScreens,
  useGuideScreenshots,
  type UiLanguage,
} from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { dateTimeText, s7Link } from '../s7/golive-text.js';
import { ReleasePicker, useSelectedRelease } from '../s7/GoLiveParts.js';
import { useS8Roles } from './S8Parts.js';
import {
  codeList,
  failuresOf,
  s8Link,
  shotGroups,
  UG_CODE,
  UI_LANGUAGES,
  type LanguageFilter,
} from './s8-text.js';

function CaptureForm({
  projectId,
  rel,
  build,
  onClose,
}: {
  readonly projectId: string;
  readonly rel: string;
  readonly build: string;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const envs = useEnvironments(projectId);
  const [progress, setProgress] = useState('');
  const capture = useCaptureGuideScreens(projectId, setProgress);
  const usable = (envs.data ?? []).filter((e) => !e.isProduction && e.usesSampleData);
  const [env, setEnv] = useState('');
  const [ug, setUg] = useState('');
  const [tried, setTried] = useState(false);
  const environment = env || (usable[0]?.name ?? '');
  const ugCodes = codeList(ug);
  const ugError = ugCodes.some((c) => !UG_CODE.test(c)) ? t('s8.gallery.ugError') : undefined;
  return (
    <section className="card" aria-labelledby="capture-h">
      <div className="card-h">
        <h2 id="capture-h">{t('s8.gallery.formTitle')}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (environment === '' || ugError) return;
            setProgress('');
            capture.mutate({ rel, environment, ...(ugCodes.length > 0 ? { ugCodes } : {}) });
          }}
        >
          <div className="row wrap">
            <TextInput
              className="field"
              label={t('s8.gallery.build')}
              description={t('s8.gallery.buildHint', { rel })}
              readOnly
              value={build}
            />
            <NativeSelect
              className="field"
              label={t('s8.gallery.environment')}
              description={t('s8.gallery.environmentHint')}
              withAsterisk
              value={environment}
              error={tried && environment === '' ? t('s8.gallery.environmentRequired') : undefined}
              data={
                usable.length > 0
                  ? usable.map((e) => ({ value: e.name, label: e.name }))
                  : [{ value: '', label: t('s8.gallery.noEnvironment') }]
              }
              onChange={(e) => setEnv(e.currentTarget.value)}
            />
            <TextInput
              className="field"
              label={t('s8.gallery.ugCodes')}
              description={t('s8.gallery.ugCodesHint')}
              placeholder="UG-12, UG-31"
              value={ug}
              error={tried ? ugError : undefined}
              onChange={(e) => setUg(e.currentTarget.value)}
            />
          </div>
          <div className="row">
            {/* Chưa tải xong môi trường thì chưa chụp được: tránh bấm mà không có phản hồi. */}
            <Button type="submit" loading={capture.isPending} disabled={envs.isPending}>
              {t('s8.gallery.start')}
            </Button>
            <Button variant="default" onClick={onClose} disabled={capture.isPending}>
              {t('s8.close')}
            </Button>
            {usable.length === 0 && envs.data ? (
              <Link to={s7Link(projectId, 'environments')}>{t('s8.gallery.toEnvironments')}</Link>
            ) : null}
          </div>
          {capture.isPending && progress ? (
            <p role="status" className="muted">
              {t('s8.gallery.progress', { step: progress })}
            </p>
          ) : null}
          {capture.isError ? <ErrorAlert error={capture.error} /> : null}
          {capture.isSuccess ? (
            <div
              className={`alert ${capture.data.failures.length > 0 ? 't-yellow' : 't-green'}`}
              role="status"
            >
              {t('s8.gallery.done', {
                n: capture.data.screenshots.length,
                failed: capture.data.failures.length,
              })}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

export function Gallery() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const { releases, sorted, rel, setRel } = useSelectedRelease(projectId);
  const [params, setParams] = useSearchParams();
  const asked = params.get('lang') ?? '';
  const language: LanguageFilter = (UI_LANGUAGES as readonly string[]).includes(asked)
    ? (asked as UiLanguage)
    : '';
  const shots = useGuideScreenshots(projectId, rel);
  const [capturing, setCapturing] = useState(false);
  const noRelease = releases.data !== undefined && sorted.length === 0;
  const error = releases.error ?? shots.error;
  const groups = shots.data ? shotGroups(shots.data.screenshots, language) : [];
  const failures = shots.data ? failuresOf(shots.data.failures, language) : [];
  const state = error
    ? 'error'
    : noRelease
      ? 'empty'
      : shots.data === undefined
        ? 'loading'
        : groups.length === 0 && failures.length === 0
          ? 'empty'
          : 'default';
  const build = sorted.find((r) => r.code === rel)?.build ?? '';
  const when = (iso: string) => dateTimeText(iso, i18n.language);
  const ugLink = (
    <Button component={Link} variant="default" to={s8Link(projectId, 'user-guide')}>
      {t('s8.gallery.toUserGuide')}
    </Button>
  );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-78" state={state}>
        <PageHeader
          title={t('s8.gallery.title')}
          sub={t('s8.gallery.sub')}
          actions={
            <>
              <Button
                disabled={roles.canEdit === false || capturing || noRelease || rel === ''}
                onClick={() => setCapturing(true)}
              >
                {t('s8.gallery.capture')}
              </Button>
              {ugLink}
            </>
          }
        />
        {roles.canEdit === false ? <RoleNotice held={roles.held} needs={roles.editNeeds} /> : null}
        {!noRelease && sorted.length > 0 ? (
          <div className="row wrap" data-testid="filters">
            <ReleasePicker releases={sorted} value={rel} onChange={setRel} />
            <NativeSelect
              className="field"
              label={t('s8.gallery.language')}
              value={language}
              data={[
                { value: '', label: t('s8.gallery.allLanguages') },
                ...UI_LANGUAGES.map((l) => ({ value: l, label: t(`s8.languages.${l}`) })),
              ]}
              onChange={(e) => {
                const next = e.currentTarget.value;
                setParams(
                  (p) => {
                    const q = new URLSearchParams(p);
                    if (next === '') q.delete('lang');
                    else q.set('lang', next);
                    return q;
                  },
                  { replace: true },
                );
              }}
            />
          </div>
        ) : null}
        {capturing && rel !== '' ? (
          <CaptureForm
            projectId={projectId}
            rel={rel}
            build={build}
            onClose={() => setCapturing(false)}
          />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void releases.refetch();
              void shots.refetch();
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
            <EmptyState title={t('s8.gallery.emptyTitle')} action={ugLink}>
              {t('s8.gallery.emptyBody')}
            </EmptyState>
          )
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            {groups.map((g, gi) => (
              <section
                key={g.scr}
                className="card"
                aria-labelledby={`shots-${String(gi)}`}
                data-scr-group={g.scr}
              >
                <div className="card-h">
                  <h2 id={`shots-${String(gi)}`}>{g.scr}</h2>
                </div>
                <div className="card-b">
                  <div className="grid g4">
                    {g.shots.map((s) => (
                      <div key={s.file} className="tile" data-shot={s.file}>
                        <span className="t">
                          {t('s8.gallery.stepOf', { ug: s.ug ?? '—', step: s.step ?? '—' })}
                        </span>
                        <div className="row wrap">
                          {s.uiLanguage ? (
                            <Badge tone="blue" plain>
                              {s.uiLanguage.toUpperCase()}
                            </Badge>
                          ) : null}
                          {s.build ? (
                            <Badge tone="gray" plain>
                              {s.build}
                            </Badge>
                          ) : null}
                        </div>
                        <a
                          className="shot-img"
                          href={guideShotUrl(projectId, s.file)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={guideShotUrl(projectId, s.file)}
                            alt={t('s8.gallery.imgAlt', { scr: g.scr, step: s.step ?? '—' })}
                            loading="lazy"
                          />
                        </a>
                        <span className="mono dim">{s.file}</span>
                        <span className="dim">
                          {t('s8.gallery.takenAt', { at: when(s.takenAt) })}
                          {s.environment ? ` · ${s.environment}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ))}
            {groups.length === 0 ? <p className="muted">{t('s8.gallery.noShots')}</p> : null}
            <section className="card" aria-labelledby="failures-h">
              <div className="card-h">
                <h2 id="failures-h">{t('s8.gallery.failures')}</h2>
              </div>
              <div className="card-b">
                {failures.length === 0 ? (
                  <p className="muted">{t('s8.gallery.noFailures')}</p>
                ) : (
                  <table className="tbl" data-testid="failures">
                    <caption>{t('s8.gallery.failuresCaption', { n: failures.length })}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('s8.gallery.ug')}</th>
                        <th scope="col">{t('s8.gallery.step')}</th>
                        <th scope="col">{t('s8.gallery.language')}</th>
                        <th scope="col">{t('s8.gallery.build')}</th>
                        <th scope="col">{t('s8.gallery.reason')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {failures.map((f) => (
                        <tr
                          key={`${f.ug}-${String(f.step)}-${f.uiLanguage}`}
                          data-failure={`${f.ug}-${String(f.step)}`}
                        >
                          <td className="mono">{f.ug}</td>
                          <td>{f.step}</td>
                          <td>{f.uiLanguage.toUpperCase()}</td>
                          <td className="mono">{f.build}</td>
                          <td>{f.error}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
