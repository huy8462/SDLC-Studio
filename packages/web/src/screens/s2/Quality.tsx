/**
 * SCR-37 Từ mơ hồ và ví dụ số (FR-S2-06, FR-S2-13; TSK-087). Mọi quyền.
 *
 * Từ mơ hồ trong phát biểu FR, BR, NFR (`scanVagueWords`) kèm vị trí, câu chứa từ và gợi ý viết lại;
 * ví dụ số tính lại bằng bộ tính tất định (`recomputeExamples`) với kết quả khai báo, kết quả tính
 * lại và khớp hay không. Ví dụ thiếu phần ghi "Không tính lại được" kèm phần thiếu (ERR-S2-02). Nút
 * "Quét lại" chạy lại cả hai.
 */
import { Button } from '@mantine/core';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { useRecomputeExamples, useVagueWords, type ExampleResult } from '../../api/s2.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { formatNumberString } from '../../lib/format.js';
import { CodeLink, docLink, useSrsViews } from './SrsData.js';

export type ExampleOutcome = 'match' | 'mismatch' | 'incomplete';

export function outcomeOf(r: ExampleResult): ExampleOutcome {
  if (r.matches) return 'match';
  return r.computed === undefined ? 'incomplete' : 'mismatch';
}

const OUTCOME_TONE: Readonly<Record<ExampleOutcome, Tone>> = {
  match: 'green',
  mismatch: 'red',
  incomplete: 'yellow',
};

/** Biểu thức kèm giá trị biến, ví dụ "A ÷ B × 100 (A = 39, B = 41)". */
export function exampleText(r: ExampleResult): string {
  const e = r.example;
  if (!e) return '';
  const vars = Object.entries(e.variables ?? {})
    .map(([k, v]) => `${k} = ${String(v)}`)
    .join(', ');
  return `${e.expression ?? ''}${vars ? ` (${vars})` : ''}`.trim();
}

/**
 * Kết quả khai báo theo định dạng số của ngôn ngữ giao diện, như cột "Tính lại" (DEF-P4-062):
 * nhận cả "95,2" (văn bản SRS) và "95.2"; giá trị không phải số giữ nguyên.
 */
export function declaredText(r: ExampleResult, lang: string): string {
  const v = r.example?.result;
  if (v === undefined) return '';
  const s = String(v).trim();
  return formatNumberString(/^-?\d+,\d+$/.test(s) ? s.replace(',', '.') : s, lang);
}

/** Câu chứa từ: ô bảng có từ đó, hoặc cả dòng khi không phải dòng bảng. */
export function sentenceOf(line: string, word: string): string {
  const text = line.trim();
  if (!text.startsWith('|')) return text;
  const cells = text
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  const w = word.toLocaleLowerCase('vi');
  return cells.find((c) => c.toLocaleLowerCase('vi').includes(w)) ?? cells.slice(1).join(' · ');
}

export function Quality() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const vague = useVagueWords(projectId);
  const examples = useRecomputeExamples(projectId);
  const srs = useSrsViews(projectId);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const { mutate } = examples;
  useEffect(() => mutate(), [mutate]);
  const results = examples.data ?? [];
  const counts = {
    match: results.filter((r) => outcomeOf(r) === 'match').length,
    mismatch: results.filter((r) => outcomeOf(r) === 'mismatch').length,
    incomplete: results.filter((r) => outcomeOf(r) === 'incomplete').length,
  };
  const failed = vague.error ?? (examples.isError ? examples.error : undefined);
  const loading = vague.isPending || (examples.isPending && examples.data === undefined);
  const state = failed ? 'error' : loading ? 'loading' : 'default';
  const views = srs.views ?? [];
  const lineText = (docId: string, line: number, word: string) =>
    sentenceOf(
      views.find((v) => v.document.docId === docId)?.source.split('\n')[line - 1] ?? '',
      word,
    );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-37" state={state}>
        <PageHeader
          title={t('s2.quality.title')}
          sub={t('s2.quality.sub')}
          actions={
            <Button
              loading={vague.isFetching || examples.isPending}
              onClick={() => {
                void vague.refetch();
                mutate();
              }}
            >
              {t('s2.quality.rescan')}
            </Button>
          }
        />
        {vague.error ? (
          <ErrorAlert error={vague.error} onRetry={() => void vague.refetch()} />
        ) : null}
        {examples.isError ? <ErrorAlert error={examples.error} onRetry={() => mutate()} /> : null}
        {state === 'loading' ? (
          <LoadingBlock />
        ) : state === 'error' ? null : (
          <div className="stack">
            <div className="row" data-testid="quality-counts">
              <Badge tone={(vague.data?.length ?? 0) > 0 ? 'red' : 'green'}>
                {t('s2.quality.vagueCount', { n: vague.data?.length ?? 0 })}
              </Badge>
              <Badge tone="blue">{t('s2.quality.exampleCount', { n: results.length })}</Badge>
              <Badge tone="green">{t('s2.quality.matchCount', { n: counts.match })}</Badge>
              <Badge tone={counts.mismatch > 0 ? 'red' : 'gray'}>
                {t('s2.quality.mismatchCount', { n: counts.mismatch })}
              </Badge>
              <Badge tone={counts.incomplete > 0 ? 'yellow' : 'gray'}>
                {t('s2.quality.incompleteCount', { n: counts.incomplete })}
              </Badge>
            </div>
            <section className="card">
              <div className="card-h">
                <h2>{t('s2.quality.vague')}</h2>
              </div>
              {(vague.data ?? []).length === 0 ? (
                <div className="card-b">
                  <p className="dim">{t('s2.quality.noVague')}</p>
                </div>
              ) : (
                <div className="card-b flush">
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s2.quality.vague')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s2.quality.colWord')}</th>
                          <th scope="col">{t('s2.quality.colWhere')}</th>
                          <th scope="col">{t('s2.quality.colSentence')}</th>
                          <th scope="col">{t('s2.quality.colSuggestion')}</th>
                          <th scope="col">{t('s2.spec.colActions')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(vague.data ?? []).map((h) => (
                          <tr key={`${h.docId}-${h.line}-${h.word}`} data-word={h.word}>
                            <td>
                              <Badge tone="red">{h.word}</Badge>
                            </td>
                            <td>
                              {h.docId}
                              {h.code ? (
                                <>
                                  {' · '}
                                  <CodeLink code={h.code} base={base} />
                                </>
                              ) : null}
                            </td>
                            <td>{lineText(h.docId, h.line, h.word)}</td>
                            <td>{h.suggestion}</td>
                            <td>
                              <Link
                                to={docLink(
                                  base,
                                  views.find((v) => v.document.docId === h.docId),
                                  h.docId,
                                  h.line,
                                )}
                              >
                                {t('s2.quality.open')}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
            <section className="card">
              <div className="card-h">
                <h2>{t('s2.quality.examples')}</h2>
              </div>
              {results.length === 0 ? (
                <div className="card-b">
                  <p className="dim">{t('s2.quality.noExamples')}</p>
                </div>
              ) : (
                <div className="card-b flush">
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s2.quality.examples')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s2.quality.colBr')}</th>
                          <th scope="col">{t('s2.quality.colExample')}</th>
                          <th scope="col">{t('s2.quality.colDeclared')}</th>
                          <th scope="col">{t('s2.quality.colComputed')}</th>
                          <th scope="col">{t('s2.quality.colMatch')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.map((r, i) => {
                          const o = outcomeOf(r);
                          return (
                            <tr
                              key={`${r.br}-${r.docId ?? ''}-${r.line ?? i}`}
                              data-br={r.br}
                              className={o === 'match' ? undefined : 'bad'}
                            >
                              <td>
                                <CodeLink code={r.br} base={base} />
                              </td>
                              <td>{exampleText(r)}</td>
                              <td>{declaredText(r, i18n.language)}</td>
                              <td>
                                {r.computed === undefined
                                  ? null
                                  : formatNumberString(r.computed, i18n.language)}
                              </td>
                              <td>
                                <Badge tone={OUTCOME_TONE[o]}>{t(`s2.quality.outcome.${o}`)}</Badge>
                                {o === 'incomplete' && r.missing?.length ? (
                                  <span className="dim">
                                    {' '}
                                    {/* Câu ERR-S2-02 kèm phần thiếu đã dịch, không lộ tên trường (DEF-P4-038). */}
                                    {t('s2.quality.missing', {
                                      parts: r.missing
                                        .map((k) =>
                                          t(`s2.quality.missingParts.${k}`, { defaultValue: k }),
                                        )
                                        .join(', '),
                                    })}
                                  </span>
                                ) : o === 'incomplete' && r.problem ? (
                                  <span className="dim">
                                    {' '}
                                    {/^ERR-/.test(r.problem)
                                      ? `${t(`errors.${r.problem}.message`, { defaultValue: r.problem })} (${r.problem})`
                                      : r.problem}
                                  </span>
                                ) : null}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
