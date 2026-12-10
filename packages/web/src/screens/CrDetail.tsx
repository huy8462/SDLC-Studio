/**
 * SCR-16 Chi tiết CR (FR-CHG-01 đến 05, FR-CHG-08; TSK-072).
 *
 * - `/p/:projectId/cr/new`: tạo CR. Tiêu đề, mô tả, mã bị thay đổi (`?code=` điền sẵn mã đang xem
 *   từ SCR-14); đổi tập mã thì hệ thống tính lại danh sách tác động (`previewImpact`). Mở từ SCR-31
 *   ("Tạo CR trên BRD", FR-S2-02) thì biểu mẫu nhận dữ liệu điền sẵn qua trạng thái điều hướng và,
 *   sau khi tạo, ghi mã CR vào dòng đánh giá BRD (`answerBrdReviewLine`).
 * - `/p/:projectId/cr/:crCode`: chi tiết. Khi CR còn Mới, danh sách tác động sửa được
 *   (`editImpact`) và người duyệt duyệt hoặc từ chối; sau đó màn hình chỉ để đọc kèm tiến trình
 *   ký lại của các cổng được mở lại.
 *
 * Dòng sửa tay (thêm hoặc bỏ) lấy lý do ở ô "Lý do thêm hoặc bớt dòng tác động" lúc bấm; nút tắt
 * khi lý do ngoài 5 đến 500 ký tự. Máy chủ kiểm lại mọi quy tắc (ERR-CHG-01 đến 03, ERR-GAT-05).
 */
import { Button, NativeSelect, Table, TagsInput, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import {
  useApi,
  useApproveCr,
  useCr,
  useCreateCr,
  useDocuments,
  useEditImpact,
  useGates,
  usePreviewImpact,
  useProject,
  useRejectCr,
  useSession,
  useUsers,
  type Cr,
  type DocumentMeta,
  type GateStatus,
  type ImpactLine,
} from '../api/endpoints.js';
import type { ApiError } from '../api/client.js';
import { useAnswerReviewLine, type CrPrefill } from '../api/s2.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import {
  DataState,
  dataStateOf,
  EmptyState,
  ErrorAlert,
  LoadingBlock,
} from '../components/DataState.js';
import { formatTime } from '../components/GateTabs.js';
import { Badge, GateBadge } from '../components/StatusBadge.js';
import { crPrefillOf } from '../lib/cr-link.js';
import { anchorOf } from '../lib/doc-source.js';
import { CrBadge, useUserName } from './CrList.js';

export const CODE_PATTERN = /^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\.[0-9]+)?$/;
export const TITLE_MAX = 150;
export const DESC_MIN = 10;
export const DESC_MAX = 5000;
export const LINE_REASON_MIN = 5;
export const LINE_REASON_MAX = 500;
export const REJECT_MIN = 10;
export const REJECT_MAX = 2000;

const lineKey = (l: ImpactLine): string => `${l.docId}\0${l.sectionId ?? ''}\0${l.code ?? ''}`;

const between = (s: string, min: number, max: number): boolean =>
  s.trim().length >= min && s.trim().length <= max;

/** Dòng còn tác động: bỏ dòng `manual_remove` (như `effectiveImpact` của lõi). */
export const effective = (lines: readonly ImpactLine[]): ImpactLine[] =>
  lines.filter((l) => l.source !== 'manual_remove');

/** Các cổng chịu tác động, tăng dần. */
export const impactGates = (lines: readonly ImpactLine[]): number[] =>
  [...new Set(effective(lines).map((l) => l.gate))].sort((a, b) => a - b);

/** Bỏ một dòng: dòng hệ thống thành `manual_remove` kèm lý do, dòng thêm tay thì xóa hẳn. */
export function removeLine(
  lines: readonly ImpactLine[],
  key: string,
  reason: string,
): ImpactLine[] {
  return lines.flatMap((l) => {
    if (lineKey(l) !== key) return [l];
    if (l.source === 'manual_add') return [];
    return [{ ...l, source: 'manual_remove' as const, reason: reason.trim() }];
  });
}

/** Giữ lại dòng hệ thống đã bỏ. */
export function restoreLine(lines: readonly ImpactLine[], key: string): ImpactLine[] {
  return lines.map((l) => {
    if (lineKey(l) !== key || l.source !== 'manual_remove') return l;
    return {
      stage: l.stage,
      docId: l.docId,
      gate: l.gate,
      source: 'system' as const,
      ...(l.sectionId === undefined ? {} : { sectionId: l.sectionId }),
      ...(l.code === undefined ? {} : { code: l.code }),
    };
  });
}

/** Thêm dòng tay cho một tài liệu (và mã nếu có); trùng dòng đã có thì không thêm. */
export function addLine(
  lines: readonly ImpactLine[],
  doc: Pick<DocumentMeta, 'docId' | 'stage'>,
  code: string,
  reason: string,
): ImpactLine[] {
  const line: ImpactLine = {
    stage: doc.stage,
    docId: doc.docId,
    gate: doc.stage,
    source: 'manual_add',
    reason: reason.trim(),
    ...(code ? { code } : {}),
  };
  return lines.some((l) => lineKey(l) === lineKey(line)) ? [...lines] : [...lines, line];
}

/** Hồ sơ YAML trong `.sdlc` (TSK, DEF, REL) có `docId` là loại hồ sơ, không mở được như tài liệu. */
const isRecord = (l: ImpactLine): boolean => /^[A-Z]{2,4}$/.test(l.docId);

interface ImpactTableProps {
  readonly projectId: string;
  readonly lines: readonly ImpactLine[];
  readonly changedCodes: readonly string[];
  /** CR còn chờ cập nhật tài liệu (Mới, Đã duyệt, Đang thực hiện). */
  readonly pending: boolean;
  readonly gateStatus: (gate: number) => GateStatus | undefined;
  readonly onChange?: (lines: ImpactLine[]) => void;
}

function ImpactTable({
  projectId,
  lines,
  changedCodes,
  pending,
  gateStatus,
  onChange,
}: ImpactTableProps) {
  const { t } = useTranslation();
  const base = `/p/${encodeURIComponent(projectId)}`;
  const docs = useDocuments(projectId);
  const [reason, setReason] = useState('');
  const [docId, setDocId] = useState('');
  const [code, setCode] = useState('');
  const [reasonTried, setReasonTried] = useState(false);
  const reasonOk = between(reason, LINE_REASON_MIN, LINE_REASON_MAX);
  const codeText = code.trim().toUpperCase();
  const codeOk = codeText === '' || CODE_PATTERN.test(codeText);
  const docList = docs.data ?? [];
  const picked = docList.find((d) => d.docId === docId) ?? docList[0];
  const gates = impactGates(lines);
  const why = (l: ImpactLine): string => {
    if (l.source !== 'system') return l.reason ?? '';
    if (!l.code) return '';
    return changedCodes.includes(l.code)
      ? t('cr.whyChanged', { code: l.code })
      : t('cr.whyTraced', { code: l.code });
  };
  const rows = lines.map((l) => {
    const key = lineKey(l);
    const removed = l.source === 'manual_remove';
    return (
      <Table.Tr key={key} data-line={key} data-source={l.source}>
        <Table.Td className={removed ? 'strike' : ''}>
          {isRecord(l) ? (
            <span className="code">{l.code ?? l.docId}</span>
          ) : (
            <>
              {l.docId}
              {l.sectionId ? <span className="dim"> § {l.sectionId}</span> : null}
            </>
          )}
        </Table.Td>
        <Table.Td>{t(isRecord(l) ? 'cr.kindRecord' : 'cr.kindDoc')}</Table.Td>
        <Table.Td>{why(l)}</Table.Td>
        <Table.Td>
          {l.source === 'manual_add' ? (
            <Badge tone="gray">{t('cr.manualAdd')}</Badge>
          ) : removed ? (
            <Badge tone="gray">{t('cr.manualRemove')}</Badge>
          ) : pending ? (
            <Badge tone="yellow">{t('cr.needsUpdate')}</Badge>
          ) : null}
        </Table.Td>
        <Table.Td>
          <div className="row">
            {isRecord(l) || removed ? null : (
              <Button
                component={Link}
                size="xs"
                variant="default"
                to={`${base}/doc/${encodeURIComponent(l.docId)}${l.sectionId ? `#${anchorOf(l.sectionId)}` : ''}`}
              >
                {t('cr.openDoc')}
              </Button>
            )}
            {!onChange ? null : removed ? (
              <Button size="xs" variant="subtle" onClick={() => onChange(restoreLine(lines, key))}>
                {t('cr.keepLine')}
              </Button>
            ) : (
              <Button
                size="xs"
                variant="subtle"
                disabled={l.source === 'system' && !reasonOk}
                title={l.source === 'system' && !reasonOk ? t('cr.reasonFirst') : undefined}
                onClick={() => onChange(removeLine(lines, key, reason))}
              >
                {t('cr.removeLine')}
              </Button>
            )}
          </div>
        </Table.Td>
      </Table.Tr>
    );
  });
  const gateRows = gates.map((g) => {
    const status = gateStatus(g);
    const ofGate = [
      ...new Set(
        effective(lines)
          .filter((l) => l.gate === g)
          .map((l) => l.docId),
      ),
    ];
    return (
      <Table.Tr key={`gate-${g}`} data-gate={g}>
        <Table.Td>{t('gate.label', { n: g })}</Table.Td>
        <Table.Td>{t('cr.kindGate')}</Table.Td>
        <Table.Td>{t('cr.whyGate', { docs: ofGate.join(', '), n: g })}</Table.Td>
        <Table.Td>{status ? <GateBadge status={status} /> : null}</Table.Td>
        <Table.Td>
          <Button component={Link} size="xs" variant="default" to={`${base}/stage/${g}`}>
            {t('cr.openStage')}
          </Button>
        </Table.Td>
      </Table.Tr>
    );
  });
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('cr.impact')}</h2>
      </div>
      <div className="card-b flush">
        {lines.length === 0 ? (
          <EmptyState title={t('cr.noImpactTitle')}>{t('cr.noImpactBody')}</EmptyState>
        ) : (
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('cr.impact')}>
            <Table className="tbl">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">{t('cr.colItem')}</Table.Th>
                  <Table.Th scope="col">{t('cr.colKind')}</Table.Th>
                  <Table.Th scope="col">{t('cr.colWhy')}</Table.Th>
                  <Table.Th scope="col">{t('cr.colStatus')}</Table.Th>
                  <Table.Th scope="col">
                    <span className="sr-only">{t('cr.colActions')}</span>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows}
                {gateRows}
              </Table.Tbody>
            </Table>
          </div>
        )}
        {onChange ? (
          <div className="card-b form">
            <TextInput
              label={t('cr.lineReason')}
              description={t('cr.lineReasonHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              maxLength={LINE_REASON_MAX}
              value={reason}
              error={
                reasonTried && !reasonOk
                  ? `${t('errors.ERR-CHG-02.message')} (ERR-CHG-02)`
                  : undefined
              }
              onChange={(e) => {
                setReason(e.currentTarget.value);
                setReasonTried(false);
              }}
            />
            <div className="row bottom">
              <NativeSelect
                label={t('cr.addDoc')}
                value={picked?.docId ?? ''}
                onChange={(e) => setDocId(e.currentTarget.value)}
                data={
                  docList.length === 0
                    ? [{ value: '', label: '–' }]
                    : docList.map((d) => ({ value: d.docId, label: `${d.docId} · ${d.title}` }))
                }
              />
              <TextInput
                label={t('cr.addCode')}
                placeholder="TC-0214"
                value={code}
                error={codeOk ? undefined : t('cr.codeInvalid')}
                onChange={(e) => setCode(e.currentTarget.value)}
              />
              <Button
                variant="default"
                disabled={!picked || !codeOk}
                onClick={() => {
                  if (!picked) return;
                  // Thiếu lý do: báo ERR-CHG-02 tại trường lý do (DEF-P4-023).
                  if (!reasonOk) return setReasonTried(true);
                  onChange(addLine(lines, picked, codeText, reason));
                  setCode('');
                }}
              >
                {t('cr.addLine')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Hàm tra trạng thái hiện tại của một cổng. */
function useGateStatus(projectId: string): (gate: number) => GateStatus | undefined {
  const gates = useGates(projectId);
  return (g) => gates.data?.find((x) => x.gate === g)?.status;
}

/** Trạng thái điều hướng khi mở biểu mẫu từ một dòng đánh giá BRD (SCR-31). */
export interface CrFromReview {
  readonly prefill: CrPrefill;
  readonly reviewLine: number;
}

function fromReview(state: unknown): CrFromReview | undefined {
  const s = state as Partial<CrFromReview> | null | undefined;
  return s?.prefill && typeof s.reviewLine === 'number'
    ? { prefill: s.prefill, reviewLine: s.reviewLine }
    : undefined;
}

/** Đặt nhận xét thiết kế sang "Chuyển thành CR" kèm mã CR (`resolveDesignComment`; DEF-P4-022). */
function useCommentToCr(projectId: string) {
  const api = useApi();
  return useMutation<unknown, ApiError, { id: number; crCode: string }>({
    mutationFn: ({ id, crCode }) =>
      api.call(
        'resolveDesignComment',
        `/projects/${encodeURIComponent(projectId)}/s4/comments/${id}`,
        {
          method: 'PUT',
          body: { status: 'to_cr', crCode },
        },
      ),
  });
}

function CreateForm({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [review] = useState(() => fromReview(location.state));
  const [params] = useSearchParams();
  // Ngữ cảnh điền sẵn theo quy ước chung của `crNewLink` (DEF-P4-021).
  const [query] = useState(() => crPrefillOf(params));
  const [title, setTitle] = useState(
    (review?.prefill.title ?? query.title ?? '').slice(0, TITLE_MAX),
  );
  const [description, setDescription] = useState(
    (review?.prefill.description ?? query.description ?? '').slice(0, DESC_MAX),
  );
  const [codes, setCodes] = useState<string[]>(
    (review ? review.prefill.changedCodes : (query.codes ?? [])).filter((c) =>
      CODE_PATTERN.test(c),
    ),
  );
  // Chạm vào trường hoặc bấm "Tạo CR" thì hiện lỗi tại trường (DEF-P4-023).
  const [touched, setTouched] = useState<
    Readonly<Record<'title' | 'description' | 'codes', boolean>>
  >({ title: false, description: false, codes: false });
  const touch = (k: 'title' | 'description' | 'codes') => setTouched((x) => ({ ...x, [k]: true }));
  const titleError = touched.title && !between(title, 1, TITLE_MAX);
  const descError = touched.description && !between(description, DESC_MIN, DESC_MAX);
  const codesError = touched.codes && codes.length === 0;
  const answer = useAnswerReviewLine(projectId);
  const toCr = useCommentToCr(projectId);
  // Danh sách tác động người dùng đã sửa, gắn với tập mã lúc sửa; đổi mã thì dùng lại bản hệ thống.
  const [edited, setEdited] = useState<{ key: string; lines: ImpactLine[] } | undefined>();
  const preview = usePreviewImpact(projectId, codes);
  const create = useCreateCr(projectId);
  const gateStatus = useGateStatus(projectId);
  const codesKey = codes.join(',');
  const lines = edited?.key === codesKey ? edited.lines : (preview.data ?? []);
  const fieldsOk =
    between(title, 1, TITLE_MAX) && between(description, DESC_MIN, DESC_MAX) && codes.length > 0;
  const valid = fieldsOk && preview.isSuccess;
  return (
    <div className="split">
      <div className="stack">
        <section className="card">
          <div className="card-h">
            <h2>{t('cr.content')}</h2>
          </div>
          <div className="card-b form">
            <TextInput
              label={t('cr.colTitle')}
              required
              maxLength={TITLE_MAX}
              value={title}
              error={titleError ? t('cr.titleError') : undefined}
              onBlur={() => touch('title')}
              onChange={(e) => setTitle(e.currentTarget.value)}
            />
            <Textarea
              label={t('cr.description')}
              description={t('cr.descriptionHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              required
              autosize
              minRows={3}
              maxLength={DESC_MAX}
              value={description}
              error={descError ? t('cr.descriptionError') : undefined}
              onBlur={() => touch('description')}
              onChange={(e) => setDescription(e.currentTarget.value)}
            />
            <TagsInput
              label={t('cr.changedCodes')}
              description={t('cr.changedCodesHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              placeholder={t('cr.codePlaceholder')}
              required
              splitChars={[',', ' ']}
              value={codes}
              error={codesError ? t('cr.codesError') : undefined}
              onBlur={() => touch('codes')}
              onChange={(v) =>
                setCodes([
                  ...new Set(
                    v.map((c) => c.trim().toUpperCase()).filter((c) => CODE_PATTERN.test(c)),
                  ),
                ])
              }
            />
          </div>
        </section>
        {codes.length === 0 ? (
          <section className="card">
            <div className="card-h">
              <h2>{t('cr.impact')}</h2>
            </div>
            <EmptyState title={t('cr.noImpactTitle')}>{t('cr.noImpactBody')}</EmptyState>
          </section>
        ) : preview.isPending ? (
          <LoadingBlock rows={3} />
        ) : preview.isError ? (
          <ErrorAlert error={preview.error} onRetry={() => void preview.refetch()} />
        ) : (
          <ImpactTable
            projectId={projectId}
            lines={lines}
            changedCodes={codes}
            pending
            gateStatus={gateStatus}
            onChange={(next) => setEdited({ key: codesKey, lines: next })}
          />
        )}
      </div>
      <div className="stack">
        <section className="card">
          <div className="card-h">
            <h2>{t('cr.decision')}</h2>
          </div>
          <div className="card-b stack">
            <p className="dim">{t('cr.createHint')}</p>
            {review ? (
              <p className="dim" data-testid="from-review">
                {t('cr.fromReview', { n: review.reviewLine })}
              </p>
            ) : null}
            {query.fromComment !== undefined ? (
              <p className="dim" data-testid="from-comment">
                {t('cr.fromComment', { n: query.fromComment })}
              </p>
            ) : null}
            {create.isError ? <ErrorAlert error={create.error} /> : null}
            {(answer.isError || toCr.isError) && create.data ? (
              <>
                <ErrorAlert error={(answer.error ?? toCr.error) as ApiError} />
                <Link
                  to={`/p/${encodeURIComponent(projectId)}/cr/${encodeURIComponent(create.data.code)}`}
                >
                  {t('cr.openCreated', { code: create.data.code })}
                </Link>
              </>
            ) : null}
            <div className="row">
              <Button
                disabled={create.isSuccess}
                loading={create.isPending || answer.isPending || toCr.isPending}
                aria-describedby={!fieldsOk ? 'cr-create-why' : undefined}
                onClick={() => {
                  // Thiếu dữ liệu: báo tại trường, không gọi máy chủ (DEF-P4-023).
                  if (!valid) {
                    setTouched({ title: true, description: true, codes: true });
                    return;
                  }
                  create.mutate(
                    {
                      title: title.trim(),
                      description: description.trim(),
                      changedCodes: codes,
                      impact: lines,
                    },
                    {
                      onSuccess: (cr) => {
                        const open = () =>
                          void navigate(
                            `/p/${encodeURIComponent(projectId)}/cr/${encodeURIComponent(cr.code)}`,
                            { replace: true },
                          );
                        // Mở từ nhận xét thiết kế: nhận xét sang "Chuyển thành CR" kèm mã CR
                        // (FR-S4-09, DEF-P4-022); lỗi thì ở lại báo lỗi.
                        if (query.fromComment !== undefined)
                          return toCr.mutate(
                            { id: query.fromComment, crCode: cr.code },
                            { onSuccess: open },
                          );
                        if (!review) return open();
                        // Ghi mã CR vào dòng đánh giá BRD (FR-S2-02); lỗi thì ở lại báo lỗi.
                        answer.mutate(
                          { lineId: review.reviewLine, body: { status: 'cr', crCode: cr.code } },
                          { onSuccess: open },
                        );
                      },
                    },
                  );
                }}
              >
                {t('cr.create')}
              </Button>
            </div>
            {!fieldsOk && !create.isSuccess ? (
              <p className="dim" id="cr-create-why" data-testid="create-why">
                {t('cr.createWhy')}
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

interface Step {
  readonly tone: 'blue' | 'green' | 'red' | 'yellow' | 'gray';
  readonly label: string;
  readonly when: string;
}

/** Các bước của tiến trình CR: tạo, duyệt hoặc từ chối, cổng mở lại, ký lại từng cổng, đóng. */
export function crSteps(
  cr: Cr,
  gateStatus: (gate: number) => GateStatus | undefined,
  t: (key: string, o?: { readonly n: number }) => string,
  fmt: (iso: string) => string,
  nameOf: (id: string) => string,
): Step[] {
  const steps: Step[] = [
    {
      tone: 'blue',
      label: t('cr.stepCreate'),
      when: `${fmt(cr.createdAt)} · ${nameOf(cr.createdBy)}`,
    },
  ];
  const d = cr.decision;
  if (!d) return steps;
  const by = `${fmt(d.at ?? '')} · ${nameOf(d.by ?? '')}`;
  if (!d.approved) return [...steps, { tone: 'red', label: t('cr.stepReject'), when: by }];
  steps.push({ tone: 'green', label: t('cr.stepApprove'), when: by });
  const reopened = d.reopenedGates ?? [];
  for (const g of reopened) {
    steps.push({ tone: 'yellow', label: t('cr.stepReopen', { n: g }), when: fmt(d.at ?? '') });
  }
  for (const g of reopened) {
    const signed = cr.status === 'closed' || gateStatus(g) === 'signed';
    steps.push(
      signed
        ? { tone: 'green', label: t('cr.stepResigned', { n: g }), when: '' }
        : { tone: 'gray', label: t('cr.stepWait', { n: g }), when: '' },
    );
  }
  if (cr.status === 'closed') steps.push({ tone: 'gray', label: t('cr.stepClosed'), when: '' });
  return steps;
}

/** Cổng gốc của CR: cổng của các dòng tác động có mã nằm trong `changedCodes` (như `sourceGates` của lõi). */
export function crSourceGates(cr: Pick<Cr, 'changedCodes' | 'impact' | 'systemImpact'>): number[] {
  const changed = new Set(cr.changedCodes);
  const gates = new Set<number>();
  for (const l of [...cr.systemImpact, ...cr.impact]) {
    if (l.code !== undefined && changed.has(l.code)) gates.add(l.gate);
  }
  return [...gates].sort((a, b) => a - b);
}

/**
 * Người dùng có được duyệt, từ chối CR không (FR-CHG-04, DEF-P4-013): cần quyền `signer` và một vai
 * trò ký của cổng gốc, như `checkDecider` của lõi. `allowed` undefined khi chưa tải xong.
 */
function useCrDecider(
  projectId: string,
  cr: Cr,
): { readonly allowed: boolean | undefined; readonly gates: number[] } {
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const gates = crSourceGates(cr);
  const me = session.data?.user?.id;
  if (!users.isSuccess || !project.isSuccess || me === undefined)
    return { allowed: undefined, gates };
  const mine = users.data.roles.find((r) => r.userId === me);
  return { allowed: canDecideCr(mine, project.data.gates, gates), gates };
}

export function canDecideCr(
  mine:
    { readonly permissions: readonly string[]; readonly signRoles?: readonly string[] } | undefined,
  projectGates: readonly { readonly gate: number; readonly signRoles?: readonly string[] }[],
  gates: readonly number[],
): boolean {
  if (!mine?.permissions.includes('signer')) return false;
  const roles = new Set(
    gates.flatMap((g) => projectGates.find((x) => x.gate === g)?.signRoles ?? []),
  );
  return (mine.signRoles ?? []).some((r) => roles.has(r));
}

function DetailBody({ projectId, cr }: { readonly projectId: string; readonly cr: Cr }) {
  const { t, i18n } = useTranslation();
  const gateStatus = useGateStatus(projectId);
  const nameOf = useUserName(projectId);
  const [lines, setLines] = useState<ImpactLine[] | undefined>();
  const [reason, setReason] = useState('');
  const edit = useEditImpact(projectId, cr.code);
  const approve = useApproveCr(projectId, cr.code);
  const reject = useRejectCr(projectId, cr.code);
  const isNew = cr.status === 'new';
  const current = lines ?? cr.impact;
  const dirty = lines !== undefined;
  const busy = approve.isPending || reject.isPending || edit.isPending;
  const fmt = (iso: string) => formatTime(iso, i18n.language);
  const d = cr.decision;
  const pending = cr.status !== 'closed' && cr.status !== 'rejected';
  const decider = useCrDecider(projectId, cr);
  const [rejectTried, setRejectTried] = useState(false);
  const reasonOk = between(reason, REJECT_MIN, REJECT_MAX);
  return (
    <div className="split">
      <div className="stack">
        <section className="card">
          <div className="card-h">
            <h2>{t('cr.content')}</h2>
          </div>
          <div className="card-b">
            <dl className="kv">
              <dt>{t('cr.colTitle')}</dt>
              <dd>{cr.title}</dd>
              <dt>{t('cr.description')}</dt>
              <dd className="pre">{cr.description}</dd>
              <dt>{t('cr.changedCodes')}</dt>
              <dd>
                {cr.changedCodes.map((c) => (
                  <Link
                    key={c}
                    className="code"
                    to={`/p/${encodeURIComponent(projectId)}/trace/codes/${encodeURIComponent(c)}`}
                  >
                    {c}{' '}
                  </Link>
                ))}
              </dd>
            </dl>
          </div>
        </section>
        <ImpactTable
          projectId={projectId}
          lines={current}
          changedCodes={cr.changedCodes}
          pending={pending}
          gateStatus={gateStatus}
          {...(isNew ? { onChange: setLines } : {})}
        />
        {isNew && dirty ? (
          <div className="row">
            {edit.isError ? <ErrorAlert error={edit.error} /> : null}
            <Button
              loading={edit.isPending}
              disabled={busy}
              onClick={() => edit.mutate(current, { onSuccess: () => setLines(undefined) })}
            >
              {t('cr.saveImpact')}
            </Button>
            <Button variant="default" disabled={busy} onClick={() => setLines(undefined)}>
              {t('doc.cancel')}
            </Button>
          </div>
        ) : null}
      </div>
      <div className="stack">
        <section className="card">
          <div className="card-h">
            <h2>{t('cr.decision')}</h2>
          </div>
          <div className="card-b stack">
            {d ? (
              <dl className="kv">
                <dt>{t(d.approved ? 'cr.approver' : 'cr.rejecter')}</dt>
                <dd>{nameOf(d.by ?? '')}</dd>
                <dt>{t(d.approved ? 'cr.approvedAt' : 'cr.rejectedAt')}</dt>
                <dd>{fmt(d.at ?? '')}</dd>
                {d.approved ? (
                  <>
                    <dt>{t('cr.colReopened')}</dt>
                    <dd>{(d.reopenedGates ?? []).join(', ') || t('cr.noneReopened')}</dd>
                  </>
                ) : (
                  <>
                    <dt>{t('cr.rejectReason')}</dt>
                    <dd className="pre">{d.reason}</dd>
                  </>
                )}
              </dl>
            ) : (
              <>
                {decider.allowed === false ? (
                  <p
                    className="alert t-yellow"
                    role="status"
                    data-testid="cr-no-right"
                    id="cr-no-right"
                  >
                    {t('cr.noDecideRight', { gates: decider.gates.join(', ') || '–' })}
                  </p>
                ) : null}
                <Textarea
                  label={t('cr.rejectReason')}
                  description={t('cr.rejectReasonHint')}
                  inputWrapperOrder={['label', 'input', 'description', 'error']}
                  autosize
                  minRows={2}
                  maxLength={REJECT_MAX}
                  value={reason}
                  disabled={decider.allowed === false}
                  error={rejectTried && !reasonOk ? t('cr.rejectReasonError') : undefined}
                  onChange={(e) => {
                    setReason(e.currentTarget.value);
                    setRejectTried(false);
                  }}
                />
                {dirty ? <p className="dim">{t('cr.saveFirst')}</p> : null}
                {approve.isError ? <ErrorAlert error={approve.error} /> : null}
                {reject.isError ? <ErrorAlert error={reject.error} /> : null}
                <div className="row">
                  <Button
                    disabled={busy || dirty || decider.allowed === false}
                    aria-describedby={decider.allowed === false ? 'cr-no-right' : undefined}
                    loading={approve.isPending}
                    onClick={() => approve.mutate()}
                  >
                    {t('cr.approve')}
                  </Button>
                  <Button
                    color="red"
                    disabled={busy || dirty || decider.allowed === false}
                    aria-describedby={decider.allowed === false ? 'cr-no-right' : undefined}
                    loading={reject.isPending}
                    onClick={() => {
                      // Lý do ngắn: báo tại trường, không gọi máy chủ (DEF-P4-023).
                      if (!reasonOk) return setRejectTried(true);
                      reject.mutate(reason.trim());
                    }}
                  >
                    {t('cr.reject')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
        <section className="card">
          <div className="card-h">
            <h2>{t('cr.progress')}</h2>
          </div>
          <div className="card-b">
            <ol className="tl" data-testid="cr-steps">
              {crSteps(cr, gateStatus, (k, o) => (o ? t(k, o) : t(k)), fmt, nameOf).map((s) => (
                <li key={s.label} className={`t-${s.tone}`}>
                  <div>{s.label}</div>
                  {s.when ? <div className="when">{s.when}</div> : null}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}

export function CrDetail() {
  const { t, i18n } = useTranslation();
  const { projectId = '', crCode } = useParams();
  const session = useSession();
  const isCreate = crCode === undefined;
  const cr = useCr(projectId, crCode);
  const nameOf = useUserName(projectId);
  const list = `/p/${encodeURIComponent(projectId)}/cr`;
  const back = (
    <Button component={Link} variant="default" to={list}>
      {t('cr.back')}
    </Button>
  );
  const crumbs = (
    <>
      <Link to={list}>{t('cr.listTitle')}</Link> / {isCreate ? t('cr.new') : crCode}
    </>
  );
  const sub = isCreate
    ? t('cr.createSub')
    : cr.data
      ? t('cr.detailSub', {
          code: cr.data.code,
          by: nameOf(cr.data.createdBy),
          at: formatTime(cr.data.createdAt, i18n.language),
        })
      : crCode;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-16" state={isCreate ? 'default' : dataStateOf(cr)}>
        <PageHeader
          crumbs={crumbs}
          title={isCreate ? t('cr.createTitle') : t('cr.detailTitle')}
          sub={sub}
          actions={
            <>
              {cr.data ? <CrBadge status={cr.data.status} /> : null}
              {back}
            </>
          }
        />
        {isCreate ? (
          <CreateForm projectId={projectId} />
        ) : (
          <DataState query={cr}>{(c) => <DetailBody projectId={projectId} cr={c} />}</DataState>
        )}
      </Screen>
    </AppShell>
  );
}
