/**
 * SCR-77 Hướng dẫn sử dụng (FR-S8-05 đến 07, FR-S8-12, FR-S8-16; mục 5.4 của DDD-08; TSK-175). Mọi quyền
 * xem; sửa: Người soạn, trên trình soạn tài liệu (SCR-07); xuất HTML, DOCX trên SCR-09.
 *
 * Mục lục theo vai trò (tệp hướng dẫn) và UC; độ phủ từ `getUgCoverage`: SCR dành cho người dùng cuối
 * chưa có mục UG, ERR hiển thị cho người dùng cuối chưa có mục xử lý, bảng mục xử lý lỗi theo ERR và vấn
 * đề của từng mục UG (bước thiếu SCR, ảnh...).
 */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useUgCoverage, useUgItems, type UgCoverage, type UgItem } from '../../api/s8.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import { ViolationTable } from './OpsDocs.js';
import { DocButtons, useS8Roles } from './S8Parts.js';
import { s8Link } from './s8-text.js';

const enc = encodeURIComponent;

/** Mục UG theo vai trò của tệp hướng dẫn, giữ thứ tự xuất hiện. */
export function itemsByGuide(items: readonly UgItem[]): [string, UgItem[]][] {
  const out = new Map<string, UgItem[]>();
  for (const i of items) out.set(i.guide, [...(out.get(i.guide) ?? []), i]);
  return [...out.entries()];
}

const codes = (list: readonly string[]) => (list.length > 0 ? list.join(', ') : '—');

function Coverage({ projectId, cov }: { readonly projectId: string; readonly cov: UgCoverage }) {
  const { t } = useTranslation();
  return (
    <>
      <section className="card" aria-labelledby="ug-err-h">
        <div className="card-h">
          <h2 id="ug-err-h">{t('s8.ug.errorHelp')}</h2>
        </div>
        <div className="card-b stack">
          {cov.errorHelp.length === 0 ? (
            <p className="muted">{t('s8.ug.noErrorHelp')}</p>
          ) : (
            <table className="tbl" data-testid="error-help">
              <caption>{t('s8.ug.errorHelpCaption', { n: cov.errorHelp.length })}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('s8.ug.err')}</th>
                  <th scope="col">{t('s8.ug.message')}</th>
                  <th scope="col">{t('s8.ug.cause')}</th>
                  <th scope="col">{t('s8.ug.fix')}</th>
                  <th scope="col">{t('s8.ug.item')}</th>
                </tr>
              </thead>
              <tbody>
                {cov.errorHelp.map((e) => (
                  <tr key={e.err} data-err-help={e.err}>
                    <td className="mono">{e.err}</td>
                    <td>{e.message}</td>
                    <td>{e.cause}</td>
                    <td>{e.fix}</td>
                    <td className="mono">{e.ug}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {cov.missingErrors.length > 0 ? (
            <div className="alert t-yellow" role="status" data-testid="missing-errors">
              <span className="a-t">
                {t('s8.ug.missingErrors', { n: cov.missingErrors.length })}
              </span>
              <span className="mono">{cov.missingErrors.join(', ')}</span>
            </div>
          ) : null}
        </div>
      </section>
      <section className="card" aria-labelledby="ug-scr-h">
        <div className="card-h">
          <h2 id="ug-scr-h">{t('s8.ug.missingScreensTitle')}</h2>
        </div>
        <div className="card-b">
          {cov.missingScreens.length === 0 ? (
            <p className="muted">{t('s8.ug.allScreens')}</p>
          ) : (
            <div className="codes" data-testid="missing-screens">
              {cov.missingScreens.map((s) => (
                <Link key={s} className="mono" to={`/p/${enc(projectId)}/trace/codes/${enc(s)}`}>
                  {s}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
      {cov.itemIssues.length > 0 ? (
        <section className="card" aria-labelledby="ug-issues-h">
          <div className="card-h">
            <h2 id="ug-issues-h">{t('s8.ug.issues')}</h2>
          </div>
          <div className="card-b">
            <ViolationTable
              projectId={projectId}
              violations={cov.itemIssues}
              caption={t('s8.ug.issuesCaption', { n: cov.itemIssues.length })}
            />
          </div>
        </section>
      ) : null}
    </>
  );
}

export function UserGuide() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS8Roles(projectId);
  const items = useUgItems(projectId);
  const coverage = useUgCoverage(projectId);
  const list = items.data ?? [];
  const error = items.error ?? coverage.error;
  const state = error
    ? 'error'
    : items.data === undefined || coverage.data === undefined
      ? 'loading'
      : list.length === 0
        ? 'empty'
        : 'default';
  const cov = coverage.data;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-77" state={state}>
        <PageHeader
          title={t('s8.ug.title')}
          sub={t('s8.ug.sub')}
          actions={
            <>
              <DocButtons projectId={projectId} type="UG" />
              <Button component={Link} variant="default" to={`/p/${enc(projectId)}/export`}>
                {t('s8.ug.export')}
              </Button>
              <Button component={Link} variant="default" to={s8Link(projectId, 'gallery')}>
                {t('s8.ug.toGallery')}
              </Button>
            </>
          }
        />
        {roles.canEdit === false ? <RoleNotice held={roles.held} needs={roles.editNeeds} /> : null}
        {cov && cov.missingScreens.length > 0 ? (
          <div className="alert t-yellow" role="status" data-testid="missing-count">
            {t('s8.ug.missingScreens', { n: cov.missingScreens.length })}
          </div>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void items.refetch();
              void coverage.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={5} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s8.ug.emptyTitle')}
            action={
              <Button component={Link} to={`/p/${enc(projectId)}/stage/8`}>
                {t('s8.toWorkspace')}
              </Button>
            }
          >
            {t('s8.ug.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && cov ? (
          <div className="stack">
            <p className="muted">{t('s8.ug.editHint')}</p>
            {itemsByGuide(list).map(([guide, rows], gi) => (
              <section key={guide} className="card" aria-labelledby={`ug-guide-${String(gi)}`}>
                <div className="card-h">
                  <h2 id={`ug-guide-${String(gi)}`}>{t('s8.ug.guideOf', { role: guide })}</h2>
                </div>
                <div className="card-b">
                  <table className="tbl">
                    <caption className="vh">{t('s8.ug.caption', { role: guide })}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('s8.ug.item')}</th>
                        <th scope="col">{t('s8.ug.name')}</th>
                        <th scope="col">{t('s8.ug.ucs')}</th>
                        <th scope="col">{t('s8.ug.scrs')}</th>
                        <th scope="col">{t('s8.ug.roles')}</th>
                        <th scope="col">{t('s8.ug.steps')}</th>
                        <th scope="col">{t('s8.ug.images')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((i) => {
                        const withImage = i.steps.filter((s) => s.image !== undefined).length;
                        return (
                          <tr key={i.code} data-ug={i.code}>
                            <td className="mono">
                              <Link to={`/p/${enc(projectId)}/trace/codes/${enc(i.code)}`}>
                                {i.code}
                              </Link>
                            </td>
                            <td>
                              {i.title}
                              {i.purpose ? <div className="dim">{i.purpose}</div> : null}
                            </td>
                            <td className="mono">{codes(i.ucs)}</td>
                            <td className="mono">{codes(i.scrs)}</td>
                            <td>{i.roles.length > 0 ? i.roles.join(', ') : '—'}</td>
                            <td>{i.steps.length}</td>
                            <td>
                              {i.steps.length === 0 ? (
                                '—'
                              ) : (
                                <Badge
                                  tone={withImage === i.steps.length ? 'green' : 'yellow'}
                                  plain
                                >
                                  {t('s8.ug.imagesOf', { n: withImage, total: i.steps.length })}
                                </Badge>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
            <Coverage projectId={projectId} cov={cov} />
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
