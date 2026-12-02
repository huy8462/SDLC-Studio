/**
 * Biểu mẫu kết quả từng bước dùng chung của SCR-61 (nhập kết quả thủ công) và SCR-63 (phiên UAT):
 * mỗi bước một thẻ với thao tác, kết quả mong đợi, lựa chọn Đạt hoặc Không đạt và nhận xét (bắt buộc 5
 * đến 2.000 ký tự khi Không đạt, ERR-S6-06).
 */
import { Radio, Textarea } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { charCount, stepProblem, STEP_MESSAGE, type StepDraft } from './exec-text.js';

export interface StepSpec {
  readonly n: number;
  readonly action: string;
  readonly expected: string;
  /** Nhãn phụ cạnh "Bước n" (ví dụ mã FR của bước UAT). */
  readonly tag?: string;
}

export function StepForm({
  steps,
  drafts,
  onChange,
  disabled,
  showErrors,
}: {
  readonly steps: readonly StepSpec[];
  readonly drafts: ReadonlyMap<number, StepDraft>;
  readonly onChange: (n: number, d: StepDraft) => void;
  readonly disabled?: boolean;
  /** Hiện lỗi của từng bước (sau lần bấm Lưu đầu tiên). */
  readonly showErrors: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="stack">
      {steps.map((s) => {
        const d = drafts.get(s.n) ?? { message: '' };
        const problem = d.outcome === undefined ? undefined : stepProblem(d);
        const title = s.tag
          ? t('s6x.step.titleTag', { n: s.n, tag: s.tag })
          : t('s6x.step.title', { n: s.n });
        return (
          <section className="card" key={s.n} aria-label={title} data-step={s.n}>
            <div className="card-h">
              <h2>{title}</h2>
            </div>
            <div className="card-b">
              <div className="form">
                <dl className="kv">
                  <dt>{t('s6x.step.action')}</dt>
                  <dd>{s.action || '—'}</dd>
                  <dt>{t('s6x.step.expected')}</dt>
                  <dd>{s.expected || '—'}</dd>
                </dl>
                <Radio.Group
                  className="field"
                  label={t('s6x.step.result')}
                  withAsterisk
                  value={d.outcome ?? ''}
                  onChange={(v) => onChange(s.n, { ...d, outcome: v === 'fail' ? 'fail' : 'pass' })}
                  error={
                    showErrors && d.outcome === undefined ? t('s6x.step.pickResult') : undefined
                  }
                >
                  <div className="opts">
                    <Radio
                      value="pass"
                      label={t('s6x.outcome.pass')}
                      disabled={disabled === true}
                    />
                    <Radio
                      value="fail"
                      label={t('s6x.outcome.fail')}
                      disabled={disabled === true}
                    />
                  </div>
                </Radio.Group>
                <Textarea
                  className="field"
                  label={t('s6x.step.message')}
                  description={t('s6x.step.messageHint')}
                  value={d.message}
                  disabled={disabled === true}
                  autosize
                  minRows={2}
                  maxLength={STEP_MESSAGE.max + 200}
                  onChange={(e) => onChange(s.n, { ...d, message: e.currentTarget.value })}
                  error={
                    (showErrors || charCount(d.message) > STEP_MESSAGE.max) && problem === 'message'
                      ? // DEF-P4-052: nhận xét trống báo câu ERR-S6-06 (SRS-06), sai độ dài báo cỡ kèm mã
                        d.message.trim() === ''
                        ? `${t('errors.ERR-S6-06.message')} (ERR-S6-06)`
                        : `${t('s6x.step.messageError', { n: charCount(d.message) })} (ERR-S6-06)`
                      : undefined
                  }
                />
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
