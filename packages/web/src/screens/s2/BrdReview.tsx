/**
 * SCR-31 Đánh giá BRD và hỏi đáp (FR-S2-01, FR-S2-02; bảng trường mục 7 của SRS-02; TSK-086).
 *
 * Ba thẻ Thiếu thông tin, Mâu thuẫn, Câu hỏi kèm số mục. Mỗi dòng có ô "Câu trả lời" (1 đến 5.000
 * ký tự, bắt buộc khi chọn "Đã trả lời"), "Cách xử lý" và "Khuyến nghị cho điểm mở" (tối đa 500 ký
 * tự). "Ghi thành điểm mở" làm máy chủ thêm một điểm mở chặn SRS (`answerBrdReviewLine`). "Tạo CR
 * trên BRD" lấy dữ liệu điền sẵn (`createCrFromReviewLine`) rồi mở SCR-16; tạo xong CR thì mã CR được
 * ghi vào dòng.
 */
import { Button, Radio, Tabs, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useAnswerReviewLine,
  useBrdReview,
  useCrPrefill,
  type BrdReviewLine,
} from '../../api/s2.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import type { CrFromReview } from '../CrDetail.js';

export const ANSWER_MAX = 5000;
export const RECOMMENDATION_MAX = 500;
export const REVIEW_KINDS = ['missing_info', 'conflict', 'question'] as const;
export const RESOLUTIONS = ['answered', 'open_item', 'cr'] as const;
type Resolution = (typeof RESOLUTIONS)[number];

export const LINE_TONE: Readonly<Record<BrdReviewLine['status'], Tone>> = {
  new: 'gray',
  answered: 'green',
  open_item: 'yellow',
  cr: 'violet',
};

/** Số dòng còn Mới (chưa có cách xử lý). */
export function pendingOf(lines: readonly BrdReviewLine[]): number {
  return lines.filter((l) => l.status === 'new').length;
}

/** Ô câu trả lời không hợp lệ với cách xử lý đã chọn. */
export function answerInvalid(resolution: Resolution, answer: string): boolean {
  const n = [...answer.trim()].length;
  return n > ANSWER_MAX || (resolution === 'answered' && n < 1);
}

function LineCard({
  line,
  projectId,
}: {
  readonly line: BrdReviewLine;
  readonly projectId: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const save = useAnswerReviewLine(projectId);
  const prefill = useCrPrefill(projectId);
  const [resolution, setResolution] = useState<Resolution>(
    line.status === 'new' ? 'answered' : line.status,
  );
  const [answer, setAnswer] = useState(line.answer ?? '');
  const [recommendation, setRecommendation] = useState('');
  const [touched, setTouched] = useState(false);
  const invalid = touched && answerInvalid(resolution, answer);
  const title = t('s2.review.lineTitle', {
    codes: line.brqCodes.join(', '),
    kind: t(`s2.review.kindLower.${line.kind}`),
  });
  const openCr = () =>
    prefill.mutate(line.id, {
      onSuccess: (p) => {
        const state: CrFromReview = { prefill: p, reviewLine: line.id };
        void navigate(`/p/${encodeURIComponent(projectId)}/cr/new`, { state });
      },
    });
  const submit = () => {
    setTouched(true);
    if (resolution === 'cr') return openCr();
    if (answerInvalid(resolution, answer)) return;
    const a = answer.trim();
    const r = recommendation.trim();
    save.mutate({
      lineId: line.id,
      body: {
        status: resolution,
        ...(a === '' ? {} : { answer: a }),
        ...(resolution === 'open_item' && r !== '' ? { recommendation: r } : {}),
      },
    });
  };
  return (
    <section className="card" data-line={line.id} aria-label={title}>
      <div className="card-h">
        <h2>{title}</h2>
        <Badge tone={LINE_TONE[line.status]}>{t(`s2.review.status.${line.status}`)}</Badge>
      </div>
      <div className="card-b">
        <div className="stack">
          <p>{line.content}</p>
          {line.status === 'cr' && line.crCode ? (
            <p>
              <Link
                to={`/p/${encodeURIComponent(projectId)}/cr/${encodeURIComponent(line.crCode)}`}
              >
                {t('s2.review.crCode', { code: line.crCode })}
              </Link>
            </p>
          ) : null}
          {save.isError ? <ErrorAlert error={save.error} /> : null}
          {prefill.isError ? <ErrorAlert error={prefill.error} /> : null}
          <Textarea
            label={t('s2.review.answer')}
            description={t('s2.review.answerHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            autosize
            minRows={2}
            maxLength={ANSWER_MAX}
            value={answer}
            onChange={(e) => setAnswer(e.currentTarget.value)}
            error={invalid ? t('s2.review.answerError') : undefined}
          />
          <Radio.Group
            label={t('s2.review.resolution')}
            required
            value={resolution}
            onChange={(v) => setResolution(v as Resolution)}
          >
            <div className="row">
              {RESOLUTIONS.map((r) => (
                <Radio key={r} value={r} label={t(`s2.review.resolutions.${r}`)} />
              ))}
            </div>
          </Radio.Group>
          <TextInput
            label={t('s2.review.recommendation')}
            description={t('s2.review.recommendationHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            maxLength={RECOMMENDATION_MAX}
            disabled={resolution !== 'open_item'}
            value={recommendation}
            onChange={(e) => setRecommendation(e.currentTarget.value)}
          />
          <div className="row">
            <Button size="xs" loading={save.isPending || prefill.isPending} onClick={submit}>
              {t('s2.review.save')}
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={line.status === 'cr'}
              loading={prefill.isPending}
              onClick={openCr}
            >
              {t('s2.review.createCr')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BrdReview() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const review = useBrdReview(projectId);
  const [tab, setTab] = useState<string | null>(REVIEW_KINDS[0]);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const lines = [...(review.data ?? [])].sort((a, b) => a.id - b.id);
  const pending = pendingOf(lines);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-31" state={dataStateOf(review, (ls) => ls.length === 0)} narrow>
        <PageHeader
          title={t('s2.review.title')}
          sub={t('s2.review.sub')}
          actions={
            review.data && review.data.length > 0 ? (
              <>
                <Badge tone={pending === 0 ? 'green' : 'red'}>
                  {pending === 0 ? t('s2.review.allDone') : t('s2.review.pending', { n: pending })}
                </Badge>
                <Link className="btn" to={`${base}/stage/2/functions`}>
                  {t('s2.review.toFunctions')}
                </Link>
              </>
            ) : undefined
          }
        />
        <DataState
          query={review}
          isEmpty={(ls) => ls.length === 0}
          empty={
            <EmptyState title={t('s2.review.emptyTitle')}>{t('s2.review.emptyBody')}</EmptyState>
          }
        >
          {() => (
            <Tabs value={tab} onChange={setTab} keepMounted={false}>
              <Tabs.List>
                {REVIEW_KINDS.map((k) => (
                  <Tabs.Tab key={k} value={k}>
                    {t(`s2.review.kind.${k}`)} {lines.filter((l) => l.kind === k).length}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
              {REVIEW_KINDS.map((k) => {
                const group = lines.filter((l) => l.kind === k);
                return (
                  <Tabs.Panel key={k} value={k} pt="md">
                    <div className="stack">
                      {group.length === 0 ? (
                        <p className="dim">{t('s2.review.emptyKind')}</p>
                      ) : (
                        group.map((l) => (
                          <LineCard
                            key={`${l.id}-${l.status}-${l.answer ?? ''}`}
                            line={l}
                            projectId={projectId}
                          />
                        ))
                      )}
                    </div>
                  </Tabs.Panel>
                );
              })}
            </Tabs>
          )}
        </DataState>
      </Screen>
    </AppShell>
  );
}
