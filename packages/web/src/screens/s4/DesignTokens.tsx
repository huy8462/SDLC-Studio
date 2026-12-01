/**
 * SCR-47 Bộ quy chuẩn giao diện (FR-S4-01, FR-S4-12; mục 7.1 của SRS-04; TSK-103). Sửa: Người soạn;
 * duyệt: Trưởng thiết kế.
 *
 * Đọc bằng `getDesignTokens`: bốn nhóm màu, kiểu chữ, khoảng cách, thành phần dùng lại (khung nhìn của
 * `docs/UIUX/tokens.json`) và bản ghi duyệt khi bộ quy chuẩn đang Đã duyệt; máy chủ không trả bản ghi
 * duyệt có dấu nội dung khác tệp hiện tại, nên vắng bản ghi là "Chờ duyệt". Nút "Duyệt bộ quy chuẩn"
 * gọi `approveDesignTokens` (người giữ vai trò ký Trưởng thiết kế của cổng 4); nút "Soạn lại bằng
 * tác tử" chạy tác tử `tokens` của giai đoạn 4 (`startRun`). Bốn nhóm đều rỗng là trạng thái rỗng.
 *
 * Tệp này cũng giữ phần dùng chung của SCR-47 đến SCR-49: đường dẫn, móc đọc điểm cuối giai đoạn 4,
 * quyền của người dùng và hộp báo quyền.
 */
import { Button } from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import type { ApiError, Ok, Schemas } from '../../api/client.js';
import {
  useApi,
  useProject,
  useSession,
  useStartRun,
  useUsers,
  type AgentRun,
} from '../../api/endpoints.js';
import { AppShell, PageHeader, S4_PATHS, Screen } from '../../components/AppShell.js';
import { dataStateOf, EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { formatTime } from '../../components/GateTabs.js';
import { Badge } from '../../components/StatusBadge.js';
import './s4a.css';

export type DesignTokens = Schemas['DesignTokens'];
export type TokensApproval = Schemas['TokensApproval'];
export type ScreenFlow = Schemas['ScreenFlow'] & { readonly name?: string };
export type ScreenDesign = Schemas['ScreenDesign'];

/** Trạng thái thiết kế của một SCR (sơ đồ "Thiết kế màn hình" ở mục 4 của DDD-04). */
export type DesignStatus = 'not_designed' | 'missing_states' | 'complete' | 'field_mismatch';

/**
 * Một dòng của `listScreenDesigns`: `ScreenDesign` kèm phần máy chủ tính ở mức SCR (TSK-102). Các
 * thuộc tính thêm là tùy chọn để màn hình vẫn chạy với dòng chỉ có phần của hợp đồng.
 */
export interface ScreenDesignView extends ScreenDesign {
  readonly designed?: boolean;
  readonly fileExists?: boolean;
  readonly name?: string;
  readonly frCodes?: readonly string[];
  readonly srsDocId?: string;
  readonly phase?: number;
  readonly designStatus?: DesignStatus;
  readonly requiredStates?: readonly string[];
  readonly missingStates?: readonly string[];
  readonly missingFields?: readonly string[];
  readonly extraFields?: readonly string[];
}

const enc = encodeURIComponent;
export const s4Path = (id: string) => `/projects/${enc(id)}/s4`;

/** Đường dẫn của màn hình giai đoạn 4 (`/p/:projectId/stage/4/...`); `scr` mở đúng màn hình đó. */
export const s4Link = (projectId: string, screen: keyof typeof S4_PATHS, scr?: string) =>
  `/p/${enc(projectId)}/stage/4/${S4_PATHS[screen]}${scr === undefined ? '' : `/${enc(scr)}`}`;

/** Khóa bộ đệm của SCR-47 đến SCR-49. */
export const s4aKeys = {
  tokens: (id: string) => ['project', id, 's4', 'tokens'] as const,
  flows: (id: string) => ['project', id, 's4', 'flows'] as const,
  screens: (id: string) => ['project', id, 's4', 'screens'] as const,
  screenshots: (id: string) => ['project', id, 's4', 'screenshots'] as const,
  a11y: (id: string) => ['project', id, 's4', 'a11y'] as const,
  newComments: (id: string) => ['project', id, 's4', 'comments', 'new'] as const,
};

export function useDesignTokens(id: string): UseQueryResult<Ok<'getDesignTokens'>, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4aKeys.tokens(id),
    queryFn: ({ signal }) => api.call('getDesignTokens', `${s4Path(id)}/tokens`, { signal }),
  });
}

export function useApproveTokens(id: string): UseMutationResult<TokensApproval, ApiError, void> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.call('approveDesignTokens', `${s4Path(id)}/tokens/approve`, { method: 'POST' }),
    onSuccess: (approval) => {
      qc.setQueryData(
        s4aKeys.tokens(id),
        (old: { tokens: DesignTokens; approval?: TokensApproval } | undefined) =>
          old ? { ...old, approval } : old,
      );
    },
  });
}

export function useScreenFlows(id: string): UseQueryResult<ScreenFlow[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4aKeys.flows(id),
    queryFn: ({ signal }) => api.call('listScreenFlows', `${s4Path(id)}/flows`, { signal }),
  });
}

export function useScreenDesigns(id: string): UseQueryResult<ScreenDesignView[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4aKeys.screens(id),
    queryFn: ({ signal }) => api.call('listScreenDesigns', `${s4Path(id)}/screens`, { signal }),
  });
}

// ---------------------------------------------------------------------------------- quyền

/**
 * Vai trò ký được duyệt bộ quy chuẩn: vai trò ký Trưởng thiết kế của cổng 4; cổng 4 không có vai trò
 * nào mang tên đó thì mọi vai trò ký của cổng 4 (như máy chủ, `designLeadSignRoles`). Hàm thuần.
 */
export function designLeadRoles(
  gates: readonly { readonly gate: number; readonly signRoles: readonly string[] }[],
): string[] {
  const roles = gates.find((g) => g.gate === 4)?.signRoles ?? [];
  const leads = roles.filter((r) => /trưởng thiết kế|design lead/i.test(r));
  return leads.length > 0 ? leads : [...roles];
}

export interface S4Roles {
  /** Có quyền Người soạn; `undefined` khi không đọc được vai trò (máy chủ kiểm lại). */
  readonly canEdit: boolean | undefined;
  /** Là người ký giữ vai trò Trưởng thiết kế của cổng 4. */
  readonly canApprove: boolean | undefined;
  /** Quyền và vai trò ký người dùng đang giữ, để hiện trong hộp báo quyền. */
  readonly held: readonly string[];
  /** Tên hiển thị theo định danh người dùng (đọc được danh sách người dùng). */
  readonly names: ReadonlyMap<string, string>;
  /** Vai trò ký Trưởng thiết kế theo định danh người dùng. */
  readonly leadRoleOf: ReadonlyMap<string, string>;
}

/**
 * Quyền của người dùng trên màn hình giai đoạn 4 (mục 5.9 của DDD-04). Không đọc được danh sách người
 * dùng thì không khóa nút nào, máy chủ vẫn kiểm lại (ERR-PRJ-05).
 */
export function useS4Roles(projectId: string): S4Roles {
  const { t } = useTranslation();
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const me = session.data?.user?.id;
  const leads = designLeadRoles(project.data?.gates ?? []);
  const names = new Map((users.data?.users ?? []).map((u) => [u.id, u.displayName]));
  const leadRoleOf = new Map<string, string>();
  for (const r of users.data?.roles ?? []) {
    const lead = (r.signRoles ?? []).find((s) => leads.includes(s));
    if (lead !== undefined) leadRoleOf.set(r.userId, lead);
  }
  if (!users.isSuccess || me === undefined)
    return { canEdit: undefined, canApprove: undefined, held: [], names, leadRoleOf };
  const mine = users.data.roles.find((r) => r.userId === me);
  const permissions = mine?.permissions ?? [];
  const signRoles = mine?.signRoles ?? [];
  return {
    canEdit: permissions.includes('author'),
    canApprove:
      project.data === undefined
        ? undefined
        : permissions.includes('signer') && signRoles.some((r) => leads.includes(r)),
    held: [...permissions.map((p) => t(`permission.${p}`)), ...signRoles],
    names,
    leadRoleOf,
  };
}

/** Hộp báo "Một số thao tác trên màn hình này cần quyền khác" (biến thể vai trò của prototype). */
export function S4RoleNotice({
  held,
  needs,
}: {
  readonly held: readonly string[];
  readonly needs: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="alert t-yellow" role="status" data-testid="role-notice">
      <span className="a-t">{t('s4a.roleNoticeTitle')}</span>
      <span>
        {t('s4a.roleNoticeBody', {
          held: held.length > 0 ? held.join(', ') : t('s4a.noRole'),
          needs,
        })}
      </span>
    </div>
  );
}

/** Thuộc tính của nút bị khóa vì thiếu quyền: vẫn đọc được, bấm không làm gì. */
export function lockProps(locked: boolean, title: string) {
  return locked ? { 'aria-disabled': true, 'data-disabled': true, title } : {};
}

// ---------------------------------------------------------------- dòng của bộ quy chuẩn

/** Một giá trị có tên của bộ quy chuẩn. */
export interface TokenRow {
  /** Tên hiển thị, các đoạn nối bằng dấu chấm (`primary.6`, `font-size.md`, `spacing.xs`). */
  readonly name: string;
  readonly path: readonly string[];
  readonly type?: string;
  readonly value: unknown;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Các mục có `$value` của một nhóm Design Tokens theo thứ tự trong tệp; `prefix` đặt trước tên
 * (nhóm khoảng cách hiện `spacing.xs` như prototype). Kiểu (`$type`) kế thừa từ nhóm cha. Hàm thuần.
 */
export function tokenRows(group: unknown, prefix: readonly string[] = []): TokenRow[] {
  const out: TokenRow[] = [];
  const walk = (node: unknown, path: string[], inherited?: string) => {
    if (!isObject(node)) return;
    const type = typeof node['$type'] === 'string' ? node['$type'] : inherited;
    if ('$value' in node) {
      out.push({
        name: [...prefix, ...path].join('.'),
        path,
        ...(type === undefined ? {} : { type }),
        value: node['$value'],
      });
      return;
    }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [...path, k], type);
  };
  walk(group, []);
  return out;
}

/**
 * Màu theo họ (đoạn đầu của tên: `primary`, `gray`...), giữ thứ tự xuất hiện; màu một cấp (`white`)
 * chung một hàng. Hàm thuần.
 */
export function colorFamilies(rows: readonly TokenRow[]): { family: string; rows: TokenRow[] }[] {
  const out: { family: string; rows: TokenRow[] }[] = [];
  for (const r of rows) {
    const family = r.path.length > 1 ? (r.path[0] ?? '') : '';
    const hit = out.find((f) => f.family === family);
    if (hit) hit.rows.push(r);
    else out.push({ family, rows: [r] });
  }
  return out;
}

/** Giá trị để hiện: chuỗi, số, kích thước `{value, unit}`, màu `{hex}`; khác thì JSON. Hàm thuần. */
export function tokenText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (isObject(value)) {
    if (typeof value['hex'] === 'string') return value['hex'];
    if (
      (typeof value['value'] === 'number' || typeof value['value'] === 'string') &&
      typeof value['unit'] === 'string'
    )
      return `${String(value['value'])}${value['unit']}`;
  }
  return JSON.stringify(value) ?? '';
}

/**
 * Giá trị dùng được làm thuộc tính CSS của hình minh họa; giá trị có thể nạp tài nguyên ngoài
 * (`url(`), chứa ký tự kết thúc khai báo, hoặc không phải giá trị đơn thì không dùng. Hàm thuần.
 */
export function cssValue(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const parts = value.map(cssValue);
    return parts.every((p) => p !== undefined) && parts.length > 0 ? parts.join(', ') : undefined;
  }
  const text = typeof value === 'object' && !isObject(value) ? '' : tokenText(value);
  if (text === '' || text.length > 200) return undefined;
  if (/url\(|expression\(|[;{}<>\\]|@import/i.test(text)) return undefined;
  if (isObject(value) && typeof value['hex'] !== 'string' && value['unit'] === undefined)
    return undefined;
  return text;
}

/** Kiểu của mẫu chữ theo nhóm con của kiểu chữ. Hàm thuần. */
export function typographyStyle(row: TokenRow): CSSProperties | undefined {
  const v = cssValue(row.value);
  if (v === undefined) return undefined;
  switch (row.path[0]) {
    case 'font-size':
      return { fontSize: v };
    case 'font-weight':
      return { fontWeight: v };
    case 'font-family':
      return { fontFamily: v };
    case 'line-height':
      return { lineHeight: v };
    default:
      return undefined;
  }
}

/** Dấu nội dung rút gọn: `sha256:8c1f…e2a0`. Hàm thuần. */
export const shortHash = (hash: string) =>
  hash.length > 8 ? `sha256:${hash.slice(0, 4)}…${hash.slice(-4)}` : `sha256:${hash}`;

/** Bốn nhóm đều rỗng: chưa có bộ quy chuẩn. Hàm thuần. */
export function tokensEmpty(tokens: DesignTokens): boolean {
  return (
    tokenRows(tokens.colors).length === 0 &&
    tokenRows(tokens.typography).length === 0 &&
    tokenRows(tokens.spacing).length === 0 &&
    tokens.components.length === 0
  );
}

// ------------------------------------------------------------------------------ giao diện

function TableCard({
  title,
  head,
  children,
}: {
  readonly title: string;
  readonly head: readonly string[];
  readonly children: ReactNode;
}) {
  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      <div className="card-b flush">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={title}>
          <table className="tbl">
            <thead>
              <tr>
                {head.map((h) => (
                  <th scope="col" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function TokenCards({ tokens }: { readonly tokens: DesignTokens }) {
  const { t } = useTranslation();
  const colors = colorFamilies(tokenRows(tokens.colors));
  const typography = tokenRows(tokens.typography);
  const spacing = tokenRows(tokens.spacing, ['spacing']);
  return (
    <div className="stack">
      <section className="card" aria-label={t('s4a.tokens.colors')}>
        <div className="card-h">
          <h2>{t('s4a.tokens.colors')}</h2>
        </div>
        <div className="card-b">
          {colors.length === 0 ? (
            <p className="dim">{t('s4a.tokens.noneInGroup')}</p>
          ) : (
            <div className="stack">
              {colors.map((f) => (
                <div className="swatches" key={f.family} data-family={f.family}>
                  {f.rows.map((r) => {
                    const bg = cssValue(r.value);
                    return (
                      <div className="swatch" key={r.name} data-token={r.name}>
                        <span
                          className="chip"
                          style={bg === undefined ? undefined : { background: bg }}
                        />
                        <span>{r.name}</span>
                        <span>{tokenText(r.value)}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <TableCard
        title={t('s4a.tokens.typography')}
        head={[t('s4a.tokens.name'), t('s4a.tokens.size'), t('s4a.tokens.sample')]}
      >
        {typography.map((r) => (
          <tr key={r.name} data-token={r.name}>
            <td>
              <span className="code">{r.name}</span>
            </td>
            <td>{tokenText(r.value)}</td>
            <td>
              <span style={typographyStyle(r)}>{t('s4a.tokens.sampleText')}</span>
            </td>
          </tr>
        ))}
      </TableCard>
      <TableCard
        title={t('s4a.tokens.spacing')}
        head={[t('s4a.tokens.name'), t('s4a.tokens.value'), t('s4a.tokens.sample')]}
      >
        {spacing.map((r) => {
          const w = cssValue(r.value);
          return (
            <tr key={r.name} data-token={r.name}>
              <td>
                <span className="code">{r.name}</span>
              </td>
              <td>{tokenText(r.value)}</td>
              <td>
                <div className="spacebar" style={w === undefined ? undefined : { width: w }} />
              </td>
            </tr>
          );
        })}
      </TableCard>
      <TableCard title={t('s4a.tokens.components')} head={[t('s4a.tokens.component')]}>
        {tokens.components.map((c) => (
          <tr key={c}>
            <td>
              <span className="code">{c}</span>
            </td>
          </tr>
        ))}
      </TableCard>
    </div>
  );
}

function ApprovalCard({
  approval,
  roles,
}: {
  readonly approval: TokensApproval | undefined;
  readonly roles: S4Roles;
}) {
  const { t, i18n } = useTranslation();
  const who = approval
    ? [
        roles.names.get(approval.approvedBy) ?? approval.approvedBy,
        roles.leadRoleOf.get(approval.approvedBy),
      ]
        .filter((x) => x !== undefined)
        .join(' · ')
    : undefined;
  return (
    <section className="card" aria-label={t('s4a.tokens.approvalTitle')}>
      <div className="card-h">
        <h2>{t('s4a.tokens.approvalTitle')}</h2>
      </div>
      <div className="card-b">
        <dl className="kv">
          <dt>{t('s4a.tokens.status')}</dt>
          <dd data-testid="approval-status">
            <ApprovalBadge approved={approval !== undefined} />
          </dd>
          {approval ? (
            <>
              <dt>{t('s4a.tokens.approver')}</dt>
              <dd data-testid="approver">{who}</dd>
              <dt>{t('s4a.tokens.approvedAt')}</dt>
              <dd>{formatTime(approval.approvedAt, i18n.language)}</dd>
              <dt>{t('s4a.tokens.hash')}</dt>
              <dd>
                <span className="code" title={approval.tokensHash}>
                  {shortHash(approval.tokensHash)}
                </span>
              </dd>
            </>
          ) : null}
        </dl>
        <p className="dim">{t('s4a.tokens.approvalNote')}</p>
      </div>
    </section>
  );
}

function ApprovalBadge({ approved }: { readonly approved: boolean }) {
  const { t } = useTranslation();
  return approved ? (
    <Badge tone="green">{t('s4a.tokens.approved')}</Badge>
  ) : (
    <Badge tone="yellow">{t('s4a.tokens.pending')}</Badge>
  );
}

/**
 * Phần "Nhận diện có sẵn" (bảng trường mục 7.2 của SRS-04). Hợp đồng API của Pha 2 chưa có thao tác
 * tải tệp nhận diện, nên trường hiện theo prototype nhưng bị khóa, kèm ghi chú.
 */
function BrandCard({ canEdit }: { readonly canEdit: boolean | undefined }) {
  const { t } = useTranslation();
  return (
    <section className="card" aria-label={t('s4a.tokens.brandTitle')}>
      <div className="card-h">
        <h2>{t('s4a.tokens.brandTitle')}</h2>
      </div>
      <div className="card-b">
        <div className="form">
          <div className="field" data-field="Tệp nhận diện">
            <label htmlFor="s4-brand-files">{t('s4a.tokens.brandFiles')}</label>
            <div className="file">
              <input
                id="s4-brand-files"
                type="file"
                className="vh"
                multiple
                accept=".png,.jpg,.jpeg,.svg,.pdf"
                disabled
                aria-describedby="s4-brand-files-h"
              />
              <span className="btn sm" aria-hidden="true">
                {t('s4a.tokens.chooseFile')}
              </span>
              <span className="dim">{t('s4a.tokens.noFile')}</span>
            </div>
            <span className="hint" id="s4-brand-files-h">
              {t('s4a.tokens.brandHint')}
              {canEdit === false ? null : ` ${t('s4a.tokens.brandUnavailable')}`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DesignTokensScreen() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useDesignTokens(projectId);
  const approve = useApproveTokens(projectId);
  const start = useStartRun(projectId);
  const roles = useS4Roles(projectId);
  const [run, setRun] = useState<AgentRun | undefined>();
  const state = dataStateOf(query, (d) => tokensEmpty(d.tokens));
  const approval = query.data?.approval;
  const lockedEdit = roles.canEdit === false;
  const lockedApprove = roles.canApprove === false;
  const lockTitle = t('errors.ERR-PRJ-05.message');
  const canApproveNow = state === 'default' && approval === undefined;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-47" state={state}>
        <PageHeader
          title={t('s4a.tokens.title')}
          sub={t('s4a.tokens.sub')}
          actions={
            <>
              {state === 'default' ? <ApprovalBadge approved={approval !== undefined} /> : null}
              <Button
                variant="default"
                loading={start.isPending}
                {...lockProps(lockedEdit, lockTitle)}
                onClick={() => {
                  if (lockedEdit) return;
                  setRun(undefined);
                  start.mutate({ stage: 4, agentType: 'tokens' }, { onSuccess: setRun });
                }}
              >
                {t('s4a.tokens.redraft')}
              </Button>
              <Button
                loading={approve.isPending}
                disabled={!lockedApprove && !canApproveNow}
                title={
                  !lockedApprove && approval !== undefined
                    ? t('s4a.tokens.alreadyApproved')
                    : undefined
                }
                {...lockProps(lockedApprove, lockTitle)}
                onClick={() => {
                  if (lockedApprove || !canApproveNow) return;
                  approve.mutate();
                }}
              >
                {t('s4a.tokens.approve')}
              </Button>
              <Link className="btn" to={s4Link(projectId, 'screenFlows')}>
                {t('s4a.tokens.toFlows')}
              </Link>
            </>
          }
        />
        {lockedEdit || lockedApprove ? (
          <S4RoleNotice held={roles.held} needs={t('s4a.tokens.needs')} />
        ) : null}
        {approve.isError ? <ErrorAlert error={approve.error} /> : null}
        {start.isError ? <ErrorAlert error={start.error} /> : null}
        {run ? (
          <div className="info" role="status" data-testid="run-started">
            <span>{t('s4a.tokens.runStarted')} </span>
            <Link to={`/p/${enc(projectId)}/runs/${enc(run.runId)}`}>
              {t('s4a.tokens.viewRun')}
            </Link>
          </div>
        ) : null}
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState title={t('s4a.tokens.emptyTitle')}>{t('s4a.tokens.emptyBody')}</EmptyState>
        ) : null}
        {state === 'default' && query.data ? (
          <div className="split">
            <TokenCards tokens={query.data.tokens} />
            <div className="stack">
              <ApprovalCard approval={approval} roles={roles} />
              <BrandCard canEdit={roles.canEdit} />
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}

export { DesignTokensScreen as DesignTokens };
