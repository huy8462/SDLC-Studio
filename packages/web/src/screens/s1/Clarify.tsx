/**
 * SCR-26 Hỏi đáp làm rõ (FR-S1-02; bảng trường mục 7.2 của SRS-01; TSK-080).
 *
 * Mỗi câu hỏi của tác tử hỏi làm rõ có ô trả lời (1 đến 5.000 ký tự), nút "Lưu câu trả lời" và nút
 * "Chưa quyết định"; câu chưa quyết định được máy chủ ghi thành một điểm mở
 * (`answerClarifyQuestion`). Nút "Chạy nghiên cứu thị trường" chỉ bấm được khi không còn câu chưa
 * trả lời (ERR-S1-02), chạy tác tử nghiên cứu (`startRun`) rồi mở SCR-22 theo dõi tiến độ.
 */
import { Button, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { useSession, useStartRun } from '../../api/endpoints.js';
import { useAnswerQuestion, useQuestions, type ClarifyQuestion } from '../../api/s1.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';

export const ANSWER_MAX = 5000;

export const QUESTION_TONE: Readonly<Record<ClarifyQuestion['status'], Tone>> = {
  unanswered: 'gray',
  answered: 'green',
  undecided: 'yellow',
};

/** Số câu đã xử lý (đã trả lời hoặc chưa quyết định) trên tổng số câu. */
export function progressOf(questions: readonly ClarifyQuestion[]): { done: number; total: number } {
  return {
    done: questions.filter((q) => q.status !== 'unanswered').length,
    total: questions.length,
  };
}

function QuestionCard({
  q,
  projectId,
}: {
  readonly q: ClarifyQuestion;
  readonly projectId: string;
}) {
  const { t } = useTranslation();
  const answer = useAnswerQuestion(projectId);
  const [text, setText] = useState(q.answer ?? '');
  const [touched, setTouched] = useState(false);
  const trimmed = text.trim();
  const invalid = touched && (trimmed.length < 1 || trimmed.length > ANSWER_MAX);
  const label = t('s1.clarify.question', { n: q.id });
  return (
    <section className="card" data-question={q.id} aria-label={label}>
      <div className="card-h">
        <h2>{label}</h2>
        <Badge tone={QUESTION_TONE[q.status]}>{t(`s1.clarify.status.${q.status}`)}</Badge>
      </div>
      <div className="card-b">
        <div className="stack">
          <p>{q.content}</p>
          {answer.isError ? <ErrorAlert error={answer.error} /> : null}
          <Textarea
            label={t('s1.clarify.answer')}
            autosize
            minRows={2}
            maxLength={ANSWER_MAX}
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
            error={invalid ? t('s1.clarify.answerError') : undefined}
          />
          {q.status === 'undecided' && q.openItem !== undefined ? (
            <p className="dim">{t('s1.clarify.openItem', { n: q.openItem })}</p>
          ) : null}
          <div className="row">
            <Button
              size="xs"
              loading={answer.isPending && answer.variables.status === 'answered'}
              onClick={() => {
                setTouched(true);
                if (trimmed.length < 1 || trimmed.length > ANSWER_MAX) return;
                answer.mutate({ questionId: q.id, status: 'answered', answer: trimmed });
              }}
            >
              {t('s1.clarify.saveAnswer')}
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={q.status === 'undecided'}
              loading={answer.isPending && answer.variables.status === 'undecided'}
              onClick={() =>
                answer.mutate({
                  questionId: q.id,
                  status: 'undecided',
                  ...(trimmed === '' ? {} : { answer: trimmed }),
                })
              }
            >
              {t('s1.clarify.undecide')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Clarify() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projectId = '' } = useParams();
  const session = useSession();
  const questions = useQuestions(projectId);
  const start = useStartRun(projectId);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const list = [...(questions.data ?? [])].sort((a, b) => a.id - b.id);
  const { done, total } = progressOf(list);
  const remaining = total - done;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-26" state={dataStateOf(questions, (qs) => qs.length === 0)} narrow>
        <PageHeader
          title={t('s1.clarify.title')}
          sub={t('s1.clarify.sub')}
          actions={
            questions.data ? (
              <>
                <Badge tone={remaining === 0 && total > 0 ? 'green' : 'gray'}>
                  {t('s1.clarify.progress', { done, total })}
                </Badge>
                <Button
                  disabled={remaining > 0 || total === 0}
                  loading={start.isPending}
                  onClick={() =>
                    start.mutate(
                      { stage: 1, agentType: 'research' },
                      {
                        onSuccess: (r) =>
                          void navigate(`${base}/runs/${encodeURIComponent(r.runId)}`),
                      },
                    )
                  }
                >
                  {t('s1.clarify.runResearch')}
                </Button>
              </>
            ) : undefined
          }
        />
        {start.isError ? <ErrorAlert error={start.error} /> : null}
        {remaining > 0 ? (
          <div className="alert t-yellow" role="status" data-testid="remaining">
            <span>{t('s1.clarify.remaining', { n: remaining })}</span>
          </div>
        ) : null}
        <DataState
          query={questions}
          isEmpty={(qs) => qs.length === 0}
          empty={
            <EmptyState
              title={t('s1.clarify.emptyTitle')}
              action={
                <Link className="btn" to={`${base}/stage/1/idea`}>
                  {t('s1.clarify.openIdea')}
                </Link>
              }
            >
              {t('s1.clarify.emptyBody')}
            </EmptyState>
          }
        >
          {() => (
            <div className="stack">
              {list.map((q) => (
                <QuestionCard key={`${q.id}-${q.status}`} q={q} projectId={projectId} />
              ))}
            </div>
          )}
        </DataState>
      </Screen>
    </AppShell>
  );
}
