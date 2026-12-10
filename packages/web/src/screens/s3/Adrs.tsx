/**
 * SCR-41 ADR (FR-S3-03, BR-S3-22; mục 3.3 và 4 của DDD-03; TSK-095). Mọi quyền xem.
 *
 * Giai đoạn 3 không có điểm cuối liệt kê ADR: sổ ADR nằm trong TSD (mục 3.3 của DDD-03), nên màn hình
 * đọc các TSD bản gốc (`listDocuments` rồi `getDocument`) và lấy:
 * - danh sách: dòng của bảng `<!-- sdlc:table declares=ADR -->` (mã, tiêu đề, trạng thái, NFR liên
 *   quan, ADR thay thế; cột ngày nếu có);
 * - chi tiết: mục `## ADR-nnn` hoặc `<!-- sdlc:item code=ADR-nnn -->` với bảng hai cột (trạng thái,
 *   bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan).
 *
 * Danh sách chia thẻ theo trạng thái; đường dẫn `/stage/3/adrs/:adr` mở chi tiết một ADR. ADR Đã chọn
 * có nút "Thay thế" (`supersedeAdr`, lý do 10 đến 2.000 ký tự); ADR Bị thay thế có liên kết tới ADR
 * thay nó (BR-S3-22).
 */
import { Button, Tabs, Textarea } from '@mantine/core';
import {
  useMutation,
  useQueries,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import type { ApiError, Ok } from '../../api/client.js';
import {
  keys,
  useApi,
  useDocuments,
  useSession,
  type DocumentMeta,
  type DocumentView,
} from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { CodeLink } from '../s2/SrsData.js';
import { columnOf, tablesOf } from '../s2/s2-text.js';
import { s3Path, S3ErrorAlert } from './Constraints.js';
import { REASON_MAX, REASON_MIN } from './ArchOptions.js';

export const ADR_STATUSES = ['chosen', 'proposed', 'superseded'] as const;
export type AdrStatus = (typeof ADR_STATUSES)[number];
export const ADR_TONE: Readonly<Record<AdrStatus, Tone>> = {
  chosen: 'green',
  proposed: 'blue',
  superseded: 'gray',
};

const enc = encodeURIComponent;

/** Trạng thái ADR từ nhãn trong văn bản (như `adrStatusOf` của gói giai đoạn 3). */
export function adrStatusOf(label: string): AdrStatus | undefined {
  const l = label.trim().toLocaleLowerCase('vi');
  if (/^(đề xuất|proposed)/.test(l)) return 'proposed';
  if (/^(đã chọn|đã chấp nhận|chosen|accepted)/.test(l)) return 'chosen';
  if (/^(bị thay thế|superseded)/.test(l)) return 'superseded';
  return undefined;
}

export interface AdrDetail {
  readonly status?: string;
  readonly context?: string;
  readonly decision?: string;
  readonly rejected?: string;
  readonly consequences?: string;
  readonly nfrs?: string;
}

export interface AdrView {
  readonly docId: string;
  readonly code: string;
  readonly title: string;
  /** Trạng thái đọc được; nhãn lạ thì xếp vào Đề xuất. */
  readonly status: AdrStatus;
  readonly date: string;
  /** Mã nêu ở cột NFR liên quan và ở dòng "NFR liên quan" của chi tiết. */
  readonly related: readonly string[];
  readonly replacedBy?: string;
  readonly line: number;
  readonly detail?: AdrDetail;
}

const ADR_CODE = /^ADR-\d{3}$/;
const CODES = /\b[A-Z]{2,5}(?:-[A-Z0-9]+)+\b/g;
const codesIn = (s: string | undefined) => [...new Set(s?.match(CODES) ?? [])];

const ADR_COLUMNS = {
  code: /^(mã|code|id)$/i,
  title: /^(tiêu đề|title|tên|name)$/i,
  status: /^(trạng thái|status)$/i,
  nfr: /^(nfr liên quan|related nfrs?|nfr)$/i,
  replacedBy: /^(adr thay thế|superseded by|replaced by)$/i,
  date: /^(ngày|date)$/i,
};

const DETAIL_KEYS: readonly [keyof AdrDetail, RegExp][] = [
  ['status', /^(trạng thái|status)$/i],
  ['context', /^(bối cảnh|context)$/i],
  ['decision', /^(quyết định|decision)$/i],
  ['rejected', /^(phương án đã loại|rejected options?|alternatives)$/i],
  ['consequences', /^(hệ quả|consequences)$/i],
  ['nfrs', /^(nfr liên quan|related nfrs?)$/i],
];

const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'));

/**
 * Chi tiết từng ADR: mục bắt đầu bằng tiêu đề `## ADR-nnn` hoặc chỉ thị `sdlc:item code=ADR-nnn`, kèm
 * bảng hai cột đầu tiên của mục. Bỏ qua khối mã.
 */
export function adrDetailsOf(source: string): Map<string, AdrDetail> {
  const lines = source.split('\n');
  const out = new Map<string, AdrDetail>();
  let fence: string | undefined;
  let current: { code: string; d: Record<string, string>; done: boolean } | undefined;
  for (const text of lines) {
    const f = /^\s*(`{3,}|~{3,})/.exec(text);
    if (f) {
      const mark = f[1] ?? '';
      if (fence === undefined) fence = mark;
      else if (mark.startsWith(fence)) fence = undefined;
      continue;
    }
    if (fence !== undefined) continue;
    const start =
      /^#{2,4}\s+(ADR-\d{3})\b/.exec(text) ?? /^<!--\s*sdlc:item\s+code=(ADR-\d{3})\b/.exec(text);
    if (start?.[1]) {
      if (current?.code !== start[1]) {
        current = { code: start[1], d: {}, done: false };
        out.set(current.code, current.d);
      }
      continue;
    }
    if (/^#{1,6}\s/.test(text)) {
      current = undefined;
      continue;
    }
    if (!current || current.done) continue;
    if (text.trim().startsWith('|')) {
      const cells = cellsOf(text);
      if (cells.length !== 2 || /^:?-{2,}:?$/.test(cells[0] ?? '')) continue;
      const key = DETAIL_KEYS.find(([, re]) => re.test(cells[0] ?? ''))?.[0];
      if (key) current.d[key] = cells[1] ?? '';
    } else if (Object.keys(current.d).length > 0 && text.trim() !== '') {
      current.done = true;
    }
  }
  return out;
}

/** ADR của một TSD: dòng của bảng `declares=ADR` ghép với chi tiết cùng mã. */
export function adrsOf(docId: string, source: string): AdrView[] {
  const details = adrDetailsOf(source);
  return tablesOf(docId, source, 'ADR').flatMap((t) => {
    const ix = {
      code: Math.max(columnOf(t.header, ADR_COLUMNS.code), 0),
      title: columnOf(t.header, ADR_COLUMNS.title),
      status: columnOf(t.header, ADR_COLUMNS.status),
      nfr: columnOf(t.header, ADR_COLUMNS.nfr),
      replacedBy: columnOf(t.header, ADR_COLUMNS.replacedBy),
      date: columnOf(t.header, ADR_COLUMNS.date),
    };
    const cell = (cells: readonly string[], i: number) => (i < 0 ? '' : (cells[i] ?? '').trim());
    return t.rows
      .filter((r) => ADR_CODE.test(cell(r.cells, ix.code)))
      .map((r) => {
        const code = cell(r.cells, ix.code);
        const detail = details.get(code);
        const statusText = cell(r.cells, ix.status) || (detail?.status ?? '');
        // "Bị thay thế bởi ADR-nnn" ở cột trạng thái cũng cho biết ADR thay thế.
        const replacedBy =
          codesIn(cell(r.cells, ix.replacedBy)).find((c) => ADR_CODE.test(c)) ??
          codesIn(statusText).find((c) => ADR_CODE.test(c) && c !== code);
        return {
          docId,
          code,
          title: cell(r.cells, ix.title),
          status: adrStatusOf(statusText) ?? 'proposed',
          date: cell(r.cells, ix.date),
          related: codesIn(`${cell(r.cells, ix.nfr)} ${detail?.nfrs ?? ''}`).filter(
            (c) => c !== code,
          ),
          ...(replacedBy ? { replacedBy } : {}),
          line: r.line,
          ...(detail ? { detail } : {}),
        };
      });
  });
}

/** TSD bản gốc còn hiệu lực. */
export const tsdSources = (docs: readonly DocumentMeta[]) =>
  docs.filter((d) => d.type === 'TSD' && d.translationOf === undefined && d.status !== 'retired');

interface TsdData {
  readonly views: readonly DocumentView[] | undefined;
  readonly error: unknown;
  readonly refetch: () => void;
}

function useTsdViews(projectId: string): TsdData {
  const api = useApi();
  const docs = useDocuments(projectId, 3);
  const sources = tsdSources(docs.data ?? []);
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
    views: loaded ? views.map((v) => v.data as DocumentView) : undefined,
    error,
    refetch: () => {
      void docs.refetch();
      views.forEach((v) => void v.refetch());
    },
  };
}

function useSupersede(
  id: string,
): UseMutationResult<Ok<'supersedeAdr'>, ApiError, { adr: string; reason: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ adr, reason }) =>
      api.call('supersedeAdr', `${s3Path(id)}/adrs/${enc(adr)}/supersede`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['project', id, 'documents'] });
      await qc.invalidateQueries({ queryKey: ['project', id, 'document'] });
    },
  });
}

const reasonOk = (s: string) => {
  const n = [...s.trim()].length;
  return n >= REASON_MIN && n <= REASON_MAX;
};

function SupersedeForm({
  projectId,
  adr,
  onDone,
  onCancel,
}: {
  readonly projectId: string;
  readonly adr: string;
  readonly onDone: (next: string) => void;
  readonly onCancel: () => void;
}) {
  const { t } = useTranslation();
  const supersede = useSupersede(projectId);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  return (
    <div className="form" data-testid="supersede-form">
      {supersede.isError ? <S3ErrorAlert error={supersede.error} /> : null}
      <Textarea
        label={t('s3a.adrs.reason')}
        description={t('s3a.adrs.reasonHint')}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        required
        autosize
        minRows={3}
        maxLength={REASON_MAX}
        value={reason}
        onChange={(e) => setReason(e.currentTarget.value)}
        error={touched && !reasonOk(reason) ? t('s3a.adrs.reasonHint') : undefined}
      />
      <div className="form-actions">
        <Button
          loading={supersede.isPending}
          onClick={() => {
            setTouched(true);
            if (!reasonOk(reason)) return;
            supersede.mutate(
              { adr, reason: reason.trim() },
              { onSuccess: (res) => onDone(res.adr) },
            );
          }}
        >
          {t('s3a.adrs.supersede')}
        </Button>
        <Button variant="default" onClick={onCancel}>
          {t('s3a.adrs.cancel')}
        </Button>
      </div>
    </div>
  );
}

function AdrCard({
  adr,
  projectId,
  adrLink,
}: {
  readonly adr: AdrView;
  readonly projectId: string;
  readonly adrLink: (code: string) => string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const base = `/p/${enc(projectId)}`;
  const d = adr.detail;
  return (
    <section className="card" data-adr={adr.code} aria-label={adr.code}>
      <div className="card-h">
        <h2>
          {adr.code}: {adr.title}
        </h2>
        {adr.status === 'chosen' && !open ? (
          <Button size="xs" variant="default" onClick={() => setOpen(true)}>
            {t('s3a.adrs.supersede')}
          </Button>
        ) : null}
      </div>
      <div className="card-b">
        <dl className="kv">
          <dt>{t('s3a.adrs.status')}</dt>
          <dd>
            <Badge tone={ADR_TONE[adr.status]}>{t(`s3a.adrs.statuses.${adr.status}`)}</Badge>
          </dd>
          <dt>{t('s3a.adrs.context')}</dt>
          <dd>{d?.context}</dd>
          <dt>{t('s3a.adrs.options')}</dt>
          <dd>{d?.rejected}</dd>
          <dt>{t('s3a.adrs.decision')}</dt>
          <dd>{d?.decision}</dd>
          <dt>{t('s3a.adrs.consequences')}</dt>
          <dd>{d?.consequences}</dd>
          <dt>{t('s3a.adrs.related')}</dt>
          <dd>
            {adr.related.length === 0
              ? t('s3a.adrs.none')
              : adr.related.map((c, i) => (
                  <span key={c}>
                    {i > 0 ? ' ' : ''}
                    <CodeLink code={c} base={base} />
                  </span>
                ))}
          </dd>
          <dt>{t('s3a.adrs.replacedBy')}</dt>
          <dd>
            {adr.replacedBy ? (
              <Link className="code" to={adrLink(adr.replacedBy)}>
                {adr.replacedBy}
              </Link>
            ) : (
              t('s3a.adrs.none')
            )}
          </dd>
        </dl>
        {open ? (
          <SupersedeForm
            projectId={projectId}
            adr={adr.code}
            onCancel={() => setOpen(false)}
            onDone={(next) => {
              setOpen(false);
              void navigate(adrLink(next));
            }}
          />
        ) : null}
      </div>
    </section>
  );
}

export function Adrs() {
  const { t } = useTranslation();
  const { projectId = '', adr: selected } = useParams();
  const session = useSession();
  const data = useTsdViews(projectId);
  const base = `/p/${enc(projectId)}`;
  const adrLink = (code: string) => `${base}/stage/3/adrs/${enc(code)}`;
  const all = (data.views ?? []).flatMap((v) => adrsOf(v.document.docId, v.source));
  const picked = all.find((a) => a.code === selected);
  const [tab, setTab] = useState<AdrStatus>(picked?.status ?? 'chosen');
  const [tabFor, setTabFor] = useState(picked?.code);
  if (picked && tabFor !== picked.code) {
    // Mở một ADR qua đường dẫn (ví dụ liên kết "Thay thế"): chuyển sang thẻ chứa ADR đó.
    setTabFor(picked.code);
    setTab(picked.status);
  }
  const state = data.error
    ? 'error'
    : !data.views
      ? 'loading'
      : all.length === 0
        ? 'empty'
        : 'default';
  const inTab = all.filter((a) => a.status === tab);
  const shown = picked && picked.status === tab ? picked : inTab[0];
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-41" state={state}>
        <PageHeader
          title={t('s3a.adrs.title')}
          sub={t('s3a.adrs.sub')}
          actions={
            <Link className="btn" to={`${base}/stage/3/architecture`}>
              {t('s3a.adrs.toArchitecture')}
            </Link>
          }
        />
        {state === 'error' ? <ErrorAlert error={data.error} onRetry={data.refetch} /> : null}
        {state === 'loading' ? <LoadingBlock /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s3a.adrs.emptyTitle')}
            action={
              <Link className="btn primary" to={`${base}/stage/3/options`}>
                {t('s3a.adrs.toOptions')}
              </Link>
            }
          >
            {t('s3a.adrs.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="split wide-aside">
            <div className="stack">
              <Tabs
                value={tab}
                onChange={(v) => setTab((v as AdrStatus | null) ?? 'chosen')}
                aria-label={t('s3a.adrs.tabs')}
              >
                <Tabs.List>
                  {ADR_STATUSES.map((s) => (
                    <Tabs.Tab key={s} value={s}>
                      {t(`s3a.adrs.statuses.${s}`)}{' '}
                      <span className="cnt">{all.filter((a) => a.status === s).length}</span>
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
                {/* Mỗi tab có bảng điều khiển của nó (aria-controls của tab trỏ tới bảng có thật). */}
                {ADR_STATUSES.map((s) => (
                  <Tabs.Panel key={s} value={s} pt="sm">
                    {s !== tab ? null : inTab.length === 0 ? (
                      <p className="dim" data-testid="tab-empty">
                        {t('s3a.adrs.emptyTab')}
                      </p>
                    ) : (
                      <div
                        className="tbl-wrap"
                        tabIndex={0}
                        role="region"
                        aria-label={t('s3a.adrs.list')}
                      >
                        <table className="tbl">
                          <thead>
                            <tr>
                              <th scope="col">{t('s3a.adrs.code')}</th>
                              <th scope="col">{t('s3a.adrs.colTitle')}</th>
                              <th scope="col">{t('s3a.adrs.status')}</th>
                              <th scope="col">{t('s3a.adrs.date')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {inTab.map((a) => (
                              <tr
                                key={a.code}
                                data-adr={a.code}
                                aria-current={a.code === shown?.code ? 'true' : undefined}
                              >
                                <td>
                                  <Link className="code" to={adrLink(a.code)}>
                                    {a.code}
                                  </Link>
                                </td>
                                <td>{a.title}</td>
                                <td>
                                  <Badge tone={ADR_TONE[a.status]}>
                                    {t(`s3a.adrs.statuses.${a.status}`)}
                                  </Badge>
                                  {/* DEF-P4-042: ADR Bị thay thế liên kết tới ADR mới ngay ở danh sách. */}
                                  {a.status === 'superseded' && a.replacedBy ? (
                                    <>
                                      {' → '}
                                      <Link
                                        className="code"
                                        to={adrLink(a.replacedBy)}
                                        data-testid="adr-replaced-by"
                                      >
                                        {a.replacedBy}
                                      </Link>
                                    </>
                                  ) : null}
                                </td>
                                <td>{a.date}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Tabs.Panel>
                ))}
              </Tabs>
            </div>
            <div className="stack">
              {shown ? (
                <AdrCard key={shown.code} adr={shown} projectId={projectId} adrLink={adrLink} />
              ) : null}
            </div>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
