/**
 * SCR-11 Ký duyệt (FR-GAT-08, FR-GAT-09; TSK-051 bước 2) ở `/p/:projectId/gate/:n/sign/:seq?`:
 * tài liệu trình ký, điểm gắn cờ và cách xử lý, vai trò ký, ghi chú, duyệt hoặc trả lại kèm lý do.
 *
 * Nút Duyệt tắt khi lần nộp không đạt CHK Chặn, chưa có kết quả review, còn điểm gắn cờ chưa xử lý
 * hoặc người dùng không giữ vai trò ký nào của cổng; nút Trả lại cần lý do từ 10 ký tự. Máy chủ
 * vẫn kiểm lại mọi điều kiện (ERR-GAT-02 đến 07).
 *
 * Cổng 8 có hai nhóm ký (FR-S8-17; TSK-169 bước 2): người ký chỉ thấy tài liệu và điểm gắn cờ của nhóm
 * mình theo vai trò ký đang chọn (`docs/OPS` cho nhóm Vận hành, `docs/UG` cho nhóm nghiệp vụ); vai trò
 * thuộc cả hai nhóm thấy cả hai. Cổng khác không lọc.
 */
import { Button, NativeSelect, Radio, Table, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import {
  useApprove,
  useGates,
  useProject,
  useResolveFlag,
  useReturn,
  useReview,
  useRunReview,
  useSession,
  useSubmission,
  useSubmissions,
  useUsers,
  type Flag,
  type FlagResolution,
  type Review,
  type Submission,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import {
  GateCrumbs,
  GateTabs,
  pickSeq,
  useGateParams,
  type GateParams,
} from '../components/GateTabs.js';
import { violationHref } from './GateChecks.js';

export const REASON_MIN = 10;
export const TEXT_MAX = 2000;
const RESOLUTIONS: readonly FlagResolution[] = ['fixed', 'accepted', 'not_applicable'];

/** Lý do không duyệt được, theo thứ tự kiểm của bước 2 đến 4 ở FR-GAT-08; `null` là duyệt được. */
export function approveBlocker(
  sub: Pick<Submission, 'result'>,
  review: Review | null | undefined,
  roles: readonly string[],
): string | null {
  if (sub.result !== 'pass') return 'checkFailed';
  if (!review) return 'noReview';
  if (review.flags.some((f) => f.resolution === undefined)) return 'openFlags';
  if (roles.length === 0) return 'noRole';
  return null;
}

/** Vai trò ký người dùng chọn được: vai trò của cổng mà người dùng giữ, vai trò còn thiếu lên trước. */
export function signRoleOptions(
  gateRoles: readonly string[],
  mine: readonly string[] | undefined,
  missing: readonly string[] = [],
): string[] {
  const held = mine === undefined ? [...gateRoles] : gateRoles.filter((r) => mine.includes(r));
  return [...held.filter((r) => missing.includes(r)), ...held.filter((r) => !missing.includes(r))];
}

/** Nhóm ký của cổng 8 (như `roles.ts` của gói giai đoạn 8). */
export type SignGroup = 'ops' | 'business';

const OPERATIONS = /vận hành|operation/i;

/** Loại tài liệu của giai đoạn 8 và nhóm ký của nó. */
const S8_DOCUMENT_GROUPS: readonly {
  readonly type: string;
  readonly dir: string;
  readonly group: SignGroup;
}[] = [
  { type: 'OPS', dir: 'docs/OPS', group: 'ops' },
  { type: 'UG', dir: 'docs/UG', group: 'business' },
];

/**
 * Nhóm ký mà `signRole` thuộc ở cổng 8 có các vai trò ký `gateRoles`: vai trò khớp "Vận hành" là nhóm
 * Vận hành, vai trò còn lại là nhóm nghiệp vụ; cổng 8 chỉ có vai trò của một nhóm thì mọi vai trò ký cả
 * hai nhóm. Hàm thuần (bản sao `signGroupsOf` của máy chủ).
 */
export function signGroupsOf(gateRoles: readonly string[], signRole: string): SignGroup[] {
  const named = gateRoles.filter((r) => OPERATIONS.test(r));
  const rest = gateRoles.filter((r) => !OPERATIONS.test(r));
  const ops = named.length > 0 ? named : gateRoles;
  const business = rest.length > 0 ? rest : gateRoles;
  const out: SignGroup[] = [];
  if (ops.includes(signRole)) out.push('ops');
  if (business.includes(signRole)) out.push('business');
  return out;
}

/** Nhóm ký của tài liệu theo đường dẫn tệp hoặc mã tài liệu; ngoài giai đoạn 8 thì `undefined`. */
export function signGroupOfDoc(pathOrId: string): SignGroup | undefined {
  const p = pathOrId.replace(/\\/g, '/');
  for (const t of S8_DOCUMENT_GROUPS)
    if (p.startsWith(`${t.dir}/`) || p.startsWith(`${t.type}-`)) return t.group;
  return undefined;
}

/**
 * Tài liệu (hoặc điểm gắn cờ của tài liệu) `docId` có hiện cho người ký với vai trò `signRole` không:
 * chỉ lọc ở cổng 8; tài liệu không thuộc nhóm nào, hoặc vai trò không thuộc nhóm nào, thì hiện.
 */
export function visibleToSigner(
  gate: number,
  gateRoles: readonly string[],
  signRole: string,
  docId: string,
): boolean {
  if (gate !== 8) return true;
  const groups = signGroupsOf(gateRoles, signRole);
  const group = signGroupOfDoc(docId);
  return groups.length === 0 || group === undefined || groups.includes(group);
}

function FlagRow({
  flag,
  p,
  seq,
}: {
  readonly flag: Flag;
  readonly p: GateParams;
  readonly seq: number;
}) {
  const { t } = useTranslation();
  const resolve = useResolveFlag(p.projectId, p.gate, seq);
  return (
    <Table.Tr data-flag={flag.id}>
      <Table.Td className="code">{flag.check}</Table.Td>
      <Table.Td>
        {flag.content}{' '}
        <Link to={violationHref(p.base, flag.docId, flag.sectionId)}>
          {flag.docId}
          {flag.line === undefined ? '' : ` · ${t('checks.line', { line: flag.line })}`}
        </Link>
      </Table.Td>
      <Table.Td>
        <Radio.Group
          aria-label={t('sign.flagResolution', { id: flag.id })}
          value={flag.resolution ?? null}
          onChange={(v) => resolve.mutate({ flagId: flag.id, resolution: v as FlagResolution })}
        >
          <div className="row">
            {RESOLUTIONS.map((r) => (
              <Radio key={r} value={r} label={t(`resolution.${r}`)} disabled={resolve.isPending} />
            ))}
          </div>
        </Radio.Group>
        {resolve.isError ? <ErrorAlert error={resolve.error} /> : null}
      </Table.Td>
    </Table.Tr>
  );
}

function SignBody({
  sub,
  review,
  p,
}: {
  readonly sub: Submission;
  readonly review: Review | null | undefined;
  readonly p: GateParams;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const project = useProject(p.projectId);
  const users = useUsers(p.projectId);
  const gates = useGates(p.projectId);
  const gateRoles = project.data?.gates.find((g) => g.gate === p.gate)?.signRoles ?? [];
  const me = session.data?.user?.id;
  // Không đọc được danh sách người dùng (không phải quản trị) thì để máy chủ kiểm vai trò.
  const mine = users.isSuccess
    ? (users.data.roles.find((r) => r.userId === me)?.signRoles ?? [])
    : undefined;
  const missing = gates.data?.find((g) => g.gate === p.gate)?.missingSignRoles ?? [];
  const roles = signRoleOptions(gateRoles, mine, missing);
  const [role, setRole] = useState('');
  const signRole = roles.includes(role) ? role : (roles[0] ?? '');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  // Trả lại thiếu lý do: báo ERR-GAT-03 tại trường lý do, không gọi máy chủ (mục 7 của SRS-00).
  const [reasonMissing, setReasonMissing] = useState(false);
  const approve = useApprove(p.projectId, p.gate, sub.seq);
  const ret = useReturn(p.projectId, p.gate, sub.seq);
  // Cổng 8: chỉ tài liệu và điểm gắn cờ của nhóm ký mà vai trò đang chọn thuộc về (FR-S8-17).
  const visible = (docId: string) => visibleToSigner(p.gate, gateRoles, signRole, docId);
  const documents = sub.documents.filter((d) => visible(d.docId));
  const flags = (review?.flags ?? []).filter((f) => visible(f.docId));
  const blocker = approveBlocker(sub, review ? { ...review, flags } : review, roles);
  const rerun = useRunReview(p.projectId, p.gate, sub.seq);
  const busy = approve.isPending || ret.isPending;
  const canReturn = sub.result === 'pass' && !!review && signRole !== '';
  return (
    <div className="split">
      <div className="stack">
        {blocker ? (
          <div className="alert t-yellow" role="status" data-testid="blocker">
            <span className="a-t">{t(`sign.blocker.${blocker}`)}</span>
            {blocker === 'noReview' ? (
              <span>
                {t('sign.rerunHint')}{' '}
                <Button
                  size="xs"
                  variant="default"
                  loading={rerun.isPending}
                  onClick={() =>
                    rerun.mutate(undefined, {
                      onSuccess: (r) =>
                        void navigate(
                          `/p/${encodeURIComponent(p.projectId)}/runs/${encodeURIComponent(r.runId)}`,
                        ),
                    })
                  }
                >
                  {t('sign.rerun')}
                </Button>
              </span>
            ) : null}
          </div>
        ) : null}
        {rerun.isError ? <ErrorAlert error={rerun.error} /> : null}
        {p.gate === 8 && signRole !== '' ? (
          <p className="muted" data-testid="sign-group">
            {t('sign.group', {
              groups: signGroupsOf(gateRoles, signRole)
                .map((g) => t(`sign.groups.${g}`))
                .join(', '),
            })}
          </p>
        ) : null}
        <section className="card">
          <div className="card-h">
            <h2>{t('sign.documents')}</h2>
          </div>
          <div className="card-b flush">
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('sign.documents')}>
              <Table className="tbl">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th scope="col">{t('docs.colId')}</Table.Th>
                    <Table.Th scope="col">{t('docs.colVersion')}</Table.Th>
                    <Table.Th scope="col" />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {documents.map((d) => {
                    const doc = `${p.base}/doc/${encodeURIComponent(d.docId)}`;
                    return (
                      <Table.Tr key={d.docId}>
                        <Table.Td className="code">{d.docId}</Table.Td>
                        <Table.Td>
                          {d.previousVersion ? `${d.previousVersion} → ${d.version}` : d.version}
                        </Table.Td>
                        <Table.Td>
                          <Link to={d.previousVersion ? `${doc}/diff` : doc}>
                            {t(d.previousVersion ? 'sign.compare' : 'sign.open')}
                          </Link>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </div>
          </div>
        </section>
        <section className="card">
          <div className="card-h">
            <h2>{t('sign.flags')}</h2>
          </div>
          <div className="card-b flush">
            {flags.length === 0 ? (
              <div className="card-b">
                <p>{t(review ? 'sign.noFlags' : 'sign.noReview')}</p>
              </div>
            ) : (
              <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('sign.flags')}>
                <Table className="tbl">
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th scope="col">{t('checks.colCheck')}</Table.Th>
                      <Table.Th scope="col">{t('sign.flag')}</Table.Th>
                      <Table.Th scope="col">{t('sign.resolution')}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {flags.map((f) => (
                      <FlagRow key={f.id} flag={f} p={p} seq={sub.seq} />
                    ))}
                  </Table.Tbody>
                </Table>
              </div>
            )}
          </div>
        </section>
      </div>
      <div className="stack">
        <section className="card">
          <div className="card-h">
            <h2>{t('sign.decision')}</h2>
          </div>
          <div className="card-b stack">
            <NativeSelect
              label={t('sign.role')}
              description={t('sign.roleHint')}
              required
              value={signRole}
              onChange={(e) => setRole(e.currentTarget.value)}
              data={roles.length === 0 ? [{ value: '', label: '–' }] : roles}
            />
            <Textarea
              label={t('sign.note')}
              description={t('sign.noteHint')}
              maxLength={TEXT_MAX}
              autosize
              minRows={2}
              value={note}
              onChange={(e) => setNote(e.currentTarget.value)}
            />
            <Textarea
              label={t('sign.reason')}
              description={t('sign.reasonHint')}
              maxLength={TEXT_MAX}
              autosize
              minRows={2}
              value={reason}
              error={
                reasonMissing ? (
                  <span data-err="ERR-GAT-03">{t('errors.ERR-GAT-03.message')}</span>
                ) : undefined
              }
              onChange={(e) => {
                setReason(e.currentTarget.value);
                setReasonMissing(false);
              }}
            />
            {approve.isError ? <ErrorAlert error={approve.error} /> : null}
            {ret.isError ? <ErrorAlert error={ret.error} /> : null}
            <div className="row">
              <Button
                disabled={blocker !== null || busy}
                loading={approve.isPending}
                onClick={() =>
                  approve.mutate(
                    { signRole, ...(note.trim() ? { note: note.trim() } : {}) },
                    { onSuccess: () => void navigate(`${p.gateBase}/signoffs`) },
                  )
                }
              >
                {t('sign.approve')}
              </Button>
              <Button
                variant="default"
                disabled={!canReturn || busy}
                loading={ret.isPending}
                onClick={() => {
                  if (reason.trim().length < REASON_MIN) {
                    setReasonMissing(true);
                    return;
                  }
                  ret.mutate(
                    { signRole, reason: reason.trim() },
                    { onSuccess: () => void navigate(`${p.base}/stage/${p.gate}`) },
                  );
                }}
              >
                {t('sign.return')}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function GateSign() {
  const { t } = useTranslation();
  const p = useGateParams();
  const session = useSession();
  const list = useSubmissions(p.projectId, p.gate);
  const seq = pickSeq(p.seq, list.data);
  const sub = useSubmission(p.projectId, p.gate, seq);
  const review = useReview(p.projectId, p.gate, seq);
  const noSubmission = list.data !== undefined && list.data.length === 0;
  const state = noSubmission ? 'empty' : list.isError ? 'error' : dataStateOf(sub);
  return (
    <AppShell user={session.data?.user} project={{ code: p.projectId }}>
      <Screen scr="SCR-11" state={state}>
        <PageHeader
          crumbs={<GateCrumbs p={p} />}
          title={t('sign.title')}
          sub={
            sub.data
              ? t('sign.sub', { n: p.gate, seq: sub.data.seq, commit: sub.data.commit.slice(0, 7) })
              : t('gate.label', { n: p.gate })
          }
        />
        <GateTabs p={p} seq={seq} />
        {noSubmission ? (
          <EmptyState title={t('checks.emptyTitle')}>{t('checks.emptyBody')}</EmptyState>
        ) : list.isError ? (
          <ErrorAlert error={list.error} onRetry={() => void list.refetch()} />
        ) : review.isError ? (
          <ErrorAlert error={review.error} onRetry={() => void review.refetch()} />
        ) : (
          <DataState query={sub}>
            {(s) => <SignBody sub={s} review={review.data} p={p} />}
          </DataState>
        )}
      </Screen>
    </AppShell>
  );
}
