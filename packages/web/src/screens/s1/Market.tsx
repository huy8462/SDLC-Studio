/**
 * SCR-27 Báo cáo thị trường và nguồn (FR-S1-03 đến 07, FR-S1-15, FR-S1-16; TSK-081).
 *
 * - Báo cáo: mỗi đoạn tô theo loại nội dung (dữ kiện có nguồn, ước tính, giả định; đoạn chưa phân loại
 *   gạch dưới), `[[SL-n]]` thay bằng giá trị kèm nguồn (`getDocument` của báo cáo do `listSources` chỉ).
 * - Danh mục nguồn: ngày của số liệu mới nhất, tuổi "tạm tính" so với `maxDataAgeDays` (BR-S1-21),
 *   kết quả kiểm tra đường dẫn gần nhất, nút "Không dùng" hoặc "Dùng lại" (`markSource`) và nút
 *   "Kiểm tra đường dẫn" (`checkSourceLinks`).
 * - "Hoàn tất rà soát" (`completeMarketReview`), số mục cần sửa, ô yêu cầu tìm thêm gửi cho tác tử
 *   nghiên cứu (`startRun` kèm `instruction`, 10 đến 2.000 ký tự).
 */
import { Button, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { useDocument, useProject, useSession, useStartRun } from '../../api/endpoints.js';
import {
  useCheckLinks,
  useCompleteReview,
  useMarkSource,
  useSources,
  type Claim,
  type DataPoint,
  type LinkCheck,
  type Source,
  type SourceSet,
} from '../../api/s1.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import {
  DataState,
  dataStateOf,
  EmptyState,
  ErrorAlert,
  LoadingBlock,
} from '../../components/DataState.js';
import { formatTime } from '../../components/GateTabs.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { reportBlocks, sourceCode, type ContentKind } from './s1-text.js';

export const REQUEST_MIN = 10;
export const REQUEST_MAX = 2000;
const DAY_MS = 86_400_000;

const HIGHLIGHT: Readonly<Record<ContentKind, string>> = {
  fact: 'hl-fact',
  estimate: 'hl-est',
  assumption: 'hl-asm',
  none: 'hl-none',
};

/** Số liệu và nhận định đang gắn cờ "cần sửa". */
export function needsFixCount(set: Pick<SourceSet, 'dataPoints' | 'claims'>): number {
  return [...set.dataPoints, ...set.claims].filter((x) => x.needsFix).length;
}

/** Ngày lấy số liệu mới nhất của một nguồn (không có số liệu thì `undefined`). */
export function latestRetrieved(no: number, points: readonly DataPoint[]): string | undefined {
  return points
    .filter((p) => p.sourceNo === no)
    .map((p) => p.retrievedOn)
    .sort()
    .pop();
}

/** Tuổi số liệu tạm tính tới hôm nay theo ngày lịch UTC (BR-S1-21). */
export function ageDays(retrievedOn: string, now: Date): number {
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.floor((day - Date.parse(`${retrievedOn}T00:00:00Z`)) / DAY_MS);
}

type CheckState = 'passed' | 'failed' | 'notChecked' | 'notUrl';

export function checkStateOf(source: Source, checks: readonly LinkCheck[]): CheckState {
  if (source.kind !== 'url') return 'notUrl';
  const c = checks.find((x) => x.sourceNo === source.no);
  if (!c) return 'notChecked';
  return c.passed ? 'passed' : 'failed';
}

const CHECK_TONE: Readonly<Record<CheckState, Tone>> = {
  passed: 'green',
  failed: 'red',
  notChecked: 'gray',
  notUrl: 'gray',
};

/** Ngày `YYYY-MM-DD` hiển thị dạng dd/mm/yyyy. */
const fmtDate = (iso: string) => iso.split('-').reverse().join('/');

function ReportCard({
  projectId,
  report,
  dataPoints,
  claims,
}: {
  readonly projectId: string;
  readonly report: NonNullable<SourceSet['report']>;
  readonly dataPoints: readonly DataPoint[];
  readonly claims: readonly Claim[];
}) {
  const { t } = useTranslation();
  const doc = useDocument(projectId, report.docId, report.language);
  return (
    <section className="card" aria-label={t('s1.market.report')}>
      <div className="card-h">
        <h2>{t('s1.market.report')}</h2>
        <Link to={`/p/${encodeURIComponent(projectId)}/doc/${encodeURIComponent(report.docId)}`}>
          {report.docId}
        </Link>
      </div>
      <div className="card-b">
        <DataState query={doc} loading={<LoadingBlock rows={3} />}>
          {(view) => (
            <div className="stack">
              <div className="prose" data-testid="report">
                {reportBlocks(view.source, dataPoints, claims).map((b, i) =>
                  b.kind === 'heading' ? (
                    <h3 key={i}>{b.text}</h3>
                  ) : (
                    <p key={i}>
                      <span className={HIGHLIGHT[b.content ?? 'none']} data-kind={b.content}>
                        {b.text}
                      </span>
                    </p>
                  ),
                )}
              </div>
              <div className="row">
                <Badge tone="green" plain>
                  {t('s1.market.kind.fact')}
                </Badge>
                <Badge tone="yellow" plain>
                  {t('s1.market.kind.estimate')}
                </Badge>
                <Badge tone="violet" plain>
                  {t('s1.market.kind.assumption')}
                </Badge>
              </div>
            </div>
          )}
        </DataState>
      </div>
    </section>
  );
}

/**
 * Danh mục số liệu (FR-S1-04; DEF-P4-034): chọn một số liệu để xem giá trị, nguồn, ngày lấy
 * dd/mm/yyyy và đoạn trích của nguồn, để đối chiếu với báo cáo.
 */
function DataPointsCard({ set }: { readonly set: SourceSet }) {
  const { t } = useTranslation();
  const points = [...set.dataPoints].sort((a, b) => a.id - b.id);
  const [picked, setPicked] = useState<number | undefined>(points[0]?.id);
  const point = points.find((p) => p.id === picked);
  const source = point ? set.sources.find((s) => s.no === point.sourceNo) : undefined;
  if (points.length === 0) return null;
  return (
    <section className="card" aria-label={t('s1.market.dataPoints')}>
      <div className="card-h">
        <h2>{t('s1.market.dataPoints')}</h2>
      </div>
      <div className="card-b stack">
        <div className="row wrap" role="group" aria-label={t('s1.market.dataPoints')}>
          {points.map((p) => (
            <Button
              key={p.id}
              size="xs"
              variant={p.id === picked ? 'filled' : 'default'}
              aria-pressed={p.id === picked}
              onClick={() => setPicked(p.id)}
            >
              {`SL-${p.id}`}
            </Button>
          ))}
        </div>
        {point ? (
          <dl className="kv" data-testid="data-point">
            <dt>{t('s1.market.dpValue')}</dt>
            <dd>
              {point.value}
              {point.unit ? ` ${point.unit}` : ''}
              {point.needsFix ? (
                <>
                  {' '}
                  <Badge tone="red">{t('s1.market.dpNeedsFix')}</Badge>
                </>
              ) : null}
            </dd>
            <dt>{t('s1.market.colSource')}</dt>
            <dd>
              <span className="code">{sourceCode(point.sourceNo)}</span>{' '}
              {source?.kind === 'url' ? (
                <a href={source.ref} target="_blank" rel="noreferrer noopener">
                  {source.ref}
                </a>
              ) : (
                (source?.ref ?? '')
              )}
            </dd>
            <dt>{t('s1.market.dpRetrieved')}</dt>
            <dd>{fmtDate(point.retrievedOn)}</dd>
            <dt>{t('s1.market.dpExcerpt')}</dt>
            <dd>
              <blockquote className="pre">{point.excerpt}</blockquote>
            </dd>
          </dl>
        ) : null}
      </div>
    </section>
  );
}

function SourcesCard({
  projectId,
  set,
  maxAge,
}: {
  readonly projectId: string;
  readonly set: SourceSet;
  readonly maxAge: number;
}) {
  const { t, i18n } = useTranslation();
  const mark = useMarkSource(projectId);
  const check = useCheckLinks(projectId);
  const checks = check.data ?? set.linkChecks;
  const now = new Date();
  const sources = [...set.sources].sort((a, b) => a.no - b.no);
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('s1.market.sources')}</h2>
        <Button
          size="xs"
          variant="default"
          loading={check.isPending}
          disabled={!sources.some((s) => s.kind === 'url' && s.status === 'used')}
          onClick={() => check.mutate()}
        >
          {t('s1.market.checkLinks')}
        </Button>
      </div>
      <div className="card-b flush">
        {check.isError ? <ErrorAlert error={check.error} /> : null}
        {mark.isError ? <ErrorAlert error={mark.error} /> : null}
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s1.market.sources')}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">{t('s1.market.colCode')}</th>
                <th scope="col">{t('s1.market.colSource')}</th>
                <th scope="col">{t('s1.market.colDate')}</th>
                <th scope="col">{t('s1.market.colStatus')}</th>
                <th scope="col">{t('s1.market.colCheck')}</th>
                <th scope="col">
                  <span className="vh">{t('s1.market.colAction')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => {
                const date = latestRetrieved(s.no, set.dataPoints);
                const stale = date !== undefined && ageDays(date, now) > maxAge;
                const state = checkStateOf(s, checks);
                const unused = s.status === 'unused';
                const rowClass =
                  state === 'failed' && !unused ? 'bad' : stale && !unused ? 'flag' : undefined;
                return (
                  <tr key={s.no} className={rowClass} data-source={s.no}>
                    <td>
                      <span className="code">{sourceCode(s.no)}</span>
                    </td>
                    <td>
                      {s.kind === 'url' ? (
                        <a href={s.ref} target="_blank" rel="noreferrer noopener">
                          {s.ref}
                        </a>
                      ) : (
                        s.ref
                      )}
                    </td>
                    <td className="nowrap">{date ? fmtDate(date) : ''}</td>
                    <td>
                      {unused ? (
                        <Badge tone="gray">{t('s1.market.unused')}</Badge>
                      ) : stale ? (
                        <Badge tone="yellow">{t('s1.market.stale', { days: maxAge })}</Badge>
                      ) : (
                        <Badge tone="green">{t('s1.market.used')}</Badge>
                      )}
                    </td>
                    <td>
                      <Badge tone={CHECK_TONE[state]}>{t(`s1.market.check.${state}`)}</Badge>
                    </td>
                    <td>
                      <Button
                        size="xs"
                        variant="subtle"
                        loading={mark.isPending && mark.variables.no === s.no}
                        aria-label={t(unused ? 's1.market.reuseOne' : 's1.market.unuseOne', {
                          code: sourceCode(s.no),
                        })}
                        onClick={() =>
                          mark.mutate({ no: s.no, status: unused ? 'used' : 'unused' })
                        }
                      >
                        {t(unused ? 's1.market.reuse' : 's1.market.unuse')}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {check.data ? (
          <p className="card-b dim" role="status">
            {t('s1.market.checkedAt', {
              at: formatTime(check.data[0]?.checkedAt ?? '', i18n.language),
            })}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function NeedsFixCard({ set }: { readonly set: SourceSet }) {
  const { t } = useTranslation();
  const items = [
    ...set.dataPoints.filter((d) => d.needsFix).map((d) => `SL-${d.id}`),
    ...set.claims.filter((c) => c.needsFix).map((c) => `ND-${c.id}`),
  ];
  if (items.length === 0) return null;
  return (
    <div className="alert t-red" role="status" data-testid="needs-fix">
      <span className="a-t">{t('s1.market.needsFixTitle')}</span>
      <span>{t('s1.market.needsFixBody', { items: items.join(', ') })}</span>
    </div>
  );
}

function RequestCard({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const start = useStartRun(projectId);
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const n = text.trim().length;
  const invalid = touched && (n < REQUEST_MIN || n > REQUEST_MAX);
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('s1.market.request')}</h2>
      </div>
      <div className="card-b">
        <div className="form">
          {start.isError ? <ErrorAlert error={start.error} /> : null}
          <Textarea
            label={t('s1.market.requestField')}
            placeholder={t('s1.market.requestPlaceholder')}
            autosize
            minRows={2}
            maxLength={REQUEST_MAX}
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
            error={invalid ? t('s1.market.requestError') : undefined}
          />
          <div className="form-actions">
            <Button
              variant="default"
              loading={start.isPending}
              onClick={() => {
                setTouched(true);
                if (n < REQUEST_MIN || n > REQUEST_MAX) return;
                start.mutate(
                  { stage: 1, agentType: 'research', instruction: text.trim() },
                  {
                    onSuccess: (r) =>
                      void navigate(
                        `/p/${encodeURIComponent(projectId)}/runs/${encodeURIComponent(r.runId)}`,
                      ),
                  },
                );
              }}
            >
              {t('s1.market.send')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Market() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const project = useProject(projectId);
  const sources = useSources(projectId);
  const review = useCompleteReview(projectId);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const isEmpty = (s: SourceSet) => s.report === undefined && s.sources.length === 0;
  const set = sources.data;
  const fix = set ? needsFixCount(set) : 0;
  const reviewed = set?.report?.review;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-27" state={dataStateOf(sources, isEmpty)}>
        <PageHeader
          title={t('s1.market.title')}
          sub={t('s1.market.sub')}
          actions={
            <>
              {set ? (
                <Badge tone={fix > 0 ? 'red' : 'green'}>
                  {t('s1.market.needsFix', { n: fix })}
                </Badge>
              ) : null}
              {reviewed?.current ? (
                <Badge tone="green">
                  {t('s1.market.reviewedAt', { at: formatTime(reviewed.at, i18n.language) })}
                </Badge>
              ) : null}
              <Button
                disabled={set?.report === undefined}
                loading={review.isPending}
                onClick={() => review.mutate()}
              >
                {t('s1.market.reviewDone')}
              </Button>
              <Link className="btn" to={`${base}/stage/1/objectives`}>
                {t('s1.market.toObjectives')}
              </Link>
            </>
          }
        />
        {review.isError ? <ErrorAlert error={review.error} /> : null}
        {reviewed && !reviewed.current ? (
          <div className="alert t-yellow" role="status" data-testid="review-stale">
            <span>{t('s1.market.reviewStale')}</span>
          </div>
        ) : null}
        <DataState
          query={sources}
          isEmpty={isEmpty}
          empty={
            <EmptyState
              title={t('s1.market.emptyTitle')}
              action={
                <Link className="btn" to={`${base}/stage/1/clarify`}>
                  {t('s1.market.openClarify')}
                </Link>
              }
            >
              {t('s1.market.emptyBody')}
            </EmptyState>
          }
        >
          {(s) => (
            <div className="stack">
              <NeedsFixCard set={s} />
              {s.report ? (
                <ReportCard
                  projectId={projectId}
                  report={s.report}
                  dataPoints={s.dataPoints}
                  claims={s.claims}
                />
              ) : null}
              <DataPointsCard set={s} />
              <SourcesCard
                projectId={projectId}
                set={s}
                maxAge={project.data?.params?.maxDataAgeDays ?? 90}
              />
              <RequestCard projectId={projectId} />
            </div>
          )}
        </DataState>
      </Screen>
    </AppShell>
  );
}
