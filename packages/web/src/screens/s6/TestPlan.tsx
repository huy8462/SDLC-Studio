/**
 * SCR-57 Kế hoạch kiểm thử (FR-S6-18; mục 2.1 của DDD-06; TSK-109). Sửa: Người soạn.
 *
 * Giai đoạn 6 không có điểm cuối riêng cho kế hoạch: kế hoạch là tài liệu TEST
 * `ke-hoach-kiem-thu.<ngôn ngữ>.md` (template `test-plan@1`), nên màn hình đọc các tài liệu TEST bản
 * gốc (`listDocuments` rồi `getDocument`) và chia kế hoạch theo mục: phạm vi, môi trường, tiêu chí vào
 * và ra của SIT, UAT, các mục khác (chiến lược, điểm mở). "Trạng thái duyệt" là trạng thái của tài
 * liệu (mục 4.2 của DDD-00) kèm lần sửa gần nhất (`listVersions`). Nút "Sửa kế hoạch" mở SCR-07.
 *
 * Tệp này cũng giữ phần dùng chung của SCR-57 đến SCR-59: đường dẫn, móc đọc tài liệu TEST và quyền
 * của người dùng trên màn hình.
 */
import { Button } from '@mantine/core';
import { useQueries } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import {
  keys,
  useApi,
  useDocuments,
  useProject,
  useSession,
  useUsers,
  useVersions,
  type DocumentMeta,
  type DocumentView,
} from '../../api/endpoints.js';
import { AppShell, PageHeader, S6_PATHS, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Markdown } from '../../components/Markdown.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { anchorOf } from '../../lib/doc-source.js';
import { businessRoles } from './exec-text.js';
import { planContentOf, planViewOf, testLeadRoles, type PlanBlock } from './s6-text.js';

const enc = encodeURIComponent;
export const s6Path = (id: string) => `/projects/${enc(id)}/s6`;

/** Đường dẫn của SCR-57 đến SCR-59 (`/p/:projectId/stage/6/...`). */
export const s6Link = (projectId: string, screen: keyof typeof S6_PATHS) =>
  `/p/${enc(projectId)}/stage/6/${S6_PATHS[screen]}`;

/** Màu nhãn trạng thái tài liệu. */
export const DOC_STATUS_TONE: Readonly<Record<DocumentMeta['status'], Tone>> = {
  draft: 'blue',
  awaiting_sign: 'yellow',
  signed: 'green',
  needs_update: 'yellow',
  retired: 'gray',
};

/** Tài liệu TEST bản gốc còn hiệu lực. */
export const testSources = (docs: readonly DocumentMeta[]) =>
  docs.filter((d) => d.type === 'TEST' && d.translationOf === undefined && d.status !== 'retired');

export interface TestViews {
  readonly docs: readonly DocumentMeta[] | undefined;
  /** Nội dung các tài liệu TEST bản gốc; `undefined` khi còn đang tải. */
  readonly views: readonly DocumentView[] | undefined;
  readonly error: unknown;
  readonly refetch: () => void;
}

/** Đọc các tài liệu TEST bản gốc của giai đoạn 6 tại đầu nhánh. */
export function useTestViews(projectId: string): TestViews {
  const api = useApi();
  const docs = useDocuments(projectId, 6);
  const sources = testSources(docs.data ?? []);
  const views = useQueries({
    queries: sources.map((d) => ({
      queryKey: keys.document(projectId, d.docId, d.language),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.call('getDocument', `/projects/${enc(projectId)}/documents/${enc(d.docId)}`, {
          signal,
          query: { language: d.language },
        }),
    })),
  });
  const error = docs.error ?? views.find((v) => v.isError)?.error;
  const loaded = docs.data !== undefined && views.every((v) => v.data !== undefined);
  return {
    docs: docs.data === undefined ? undefined : sources,
    views: loaded ? views.map((v) => v.data as DocumentView) : undefined,
    error,
    refetch: () => {
      void docs.refetch();
      views.forEach((v) => void v.refetch());
    },
  };
}

export interface S6Roles {
  /** Có quyền Người soạn; `undefined` khi không đọc được vai trò (máy chủ kiểm lại). */
  readonly canEdit: boolean | undefined;
  /** Là người ký giữ vai trò Trưởng nhóm kiểm thử của cổng 6. */
  readonly canApprove: boolean | undefined;
  /** Là người ký giữ vai trò Người dùng nghiệp vụ của cổng 6 (ghi kết quả UAT, SCR-63). */
  readonly canUat: boolean | undefined;
  /** Quyền và vai trò ký người dùng đang giữ, để hiện trong hộp báo quyền. */
  readonly held: readonly string[];
}

/**
 * Quyền của người dùng trên SCR-57 đến SCR-64 (mục 5.7 của DDD-06). Không đọc được danh sách người dùng
 * (không phải quản trị) thì không khóa nút nào, máy chủ vẫn kiểm lại (ERR-PRJ-05).
 */
export function useS6Roles(projectId: string): S6Roles {
  const { t } = useTranslation();
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const me = session.data?.user?.id;
  const mine = users.isSuccess ? users.data.roles.find((r) => r.userId === me) : undefined;
  if (!users.isSuccess || me === undefined)
    return { canEdit: undefined, canApprove: undefined, canUat: undefined, held: [] };
  const permissions = mine?.permissions ?? [];
  const signRoles = mine?.signRoles ?? [];
  const leads = testLeadRoles(project.data?.gates ?? []);
  const business = businessRoles(project.data?.gates ?? []);
  return {
    canEdit: permissions.includes('author'),
    canApprove:
      project.data === undefined
        ? undefined
        : permissions.includes('signer') && signRoles.some((r) => leads.includes(r)),
    canUat:
      project.data === undefined
        ? undefined
        : permissions.includes('signer') && signRoles.some((r) => business.includes(r)),
    held: [...permissions.map((p) => t(`permission.${p}`)), ...signRoles],
  };
}

/** Hộp báo "Một số thao tác trên màn hình này cần quyền khác" (biến thể vai trò của prototype). */
export function RoleNotice({
  held,
  needs,
}: {
  readonly held: readonly string[];
  readonly needs: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="alert t-yellow" role="status" data-testid="role-notice">
      <span className="a-t">{t('s6.roleNoticeTitle')}</span>
      <span>
        {t('s6.roleNoticeBody', {
          held: held.length > 0 ? held.join(', ') : t('s6.noRole'),
          needs,
        })}
      </span>
    </div>
  );
}

function PlanCard({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="card" aria-label={title}>
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      <div className="card-b">{children}</div>
    </section>
  );
}

function PlanBody({ block }: { readonly block: PlanBlock | undefined }) {
  const { t } = useTranslation();
  if (!block || block.markdown === '') return <p className="dim">{t('s6.plan.missingPart')}</p>;
  return <Markdown markdown={block.markdown} />;
}

export function TestPlan() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const data = useTestViews(projectId);
  const plan = data.views ? planViewOf(data.views) : undefined;
  const versions = useVersions(projectId, plan?.document.docId ?? '');
  const base = `/p/${enc(projectId)}`;
  const state = data.error
    ? 'error'
    : !data.views
      ? 'loading'
      : plan === undefined
        ? 'empty'
        : 'default';
  const content = plan ? planContentOf(plan) : undefined;
  const last = versions.data?.at(-1);
  const docHref = (sectionId?: string) =>
    plan
      ? `${base}/doc/${enc(plan.document.docId)}${sectionId ? `#${anchorOf(sectionId)}` : ''}`
      : `${base}/stage/6`;
  const status = plan?.document.status;
  const when = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-57" state={state}>
        <PageHeader
          title={t('s6.plan.title')}
          sub={t('s6.plan.sub')}
          actions={
            <div className="row">
              {status ? (
                <Badge tone={DOC_STATUS_TONE[status]}>{t(`docStatus.${status}`)}</Badge>
              ) : null}
              {plan ? (
                <Button component={Link} variant="default" to={docHref()}>
                  {t('s6.plan.edit')}
                </Button>
              ) : null}
              <Button component={Link} to={s6Link(projectId, 'testCases')}>
                {t('s6.plan.toTestCases')}
              </Button>
            </div>
          }
        />
        {state === 'error' ? <ErrorAlert error={data.error} onRetry={data.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s6.plan.emptyTitle')}
            action={
              <Button component={Link} to={`${base}/stage/6`}>
                {t('s6.plan.toWorkspace')}
              </Button>
            }
          >
            {t('s6.plan.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && plan && content ? (
          <div className="stack">
            <div className="grid g2">
              <PlanCard title={t('s6.plan.scope')}>
                <PlanBody block={content.parts.scope} />
              </PlanCard>
              <PlanCard title={t('s6.plan.environment')}>
                <PlanBody block={content.parts.environment} />
              </PlanCard>
            </div>
            <PlanCard title={t('s6.plan.criteria')}>
              {content.parts.exit ? (
                <div className="stack">
                  <h3>{content.parts.entry?.title ?? t('s6.plan.entry')}</h3>
                  <PlanBody block={content.parts.entry} />
                  <h3>{content.parts.exit.title}</h3>
                  <PlanBody block={content.parts.exit} />
                </div>
              ) : (
                <PlanBody block={content.parts.entry} />
              )}
            </PlanCard>
            {content.others.map((b) => (
              <PlanCard key={b.sectionId} title={b.title}>
                <PlanBody block={b} />
              </PlanCard>
            ))}
            <PlanCard title={t('s6.plan.approval')}>
              <dl className="kv">
                <dt>{t('s6.plan.status')}</dt>
                <dd>
                  <Badge tone={DOC_STATUS_TONE[plan.document.status]}>
                    {t(`docStatus.${plan.document.status}`)}
                  </Badge>
                </dd>
                <dt>{t('s6.plan.version')}</dt>
                <dd>
                  <Link to={docHref()}>
                    {plan.document.docId} · {plan.document.version}
                  </Link>
                </dd>
                <dt>{t('s6.plan.lastChange')}</dt>
                <dd data-testid="plan-last-change">
                  {last ? `${last.authorName} · ${when(last.at)}` : '–'}
                </dd>
              </dl>
            </PlanCard>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
