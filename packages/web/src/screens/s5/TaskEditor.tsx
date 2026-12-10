/**
 * Thẻ sửa một TSK trên SCR-53 (FR-S5-02, FR-S5-19; TSK-125): mô tả, lớp, mốc, CMP, FR, mục thiết kế,
 * phụ thuộc, điều kiện hoàn thành và các bước thực hiện. Sửa ở đây chỉ đổi bảng đang soạn; "Lưu TSK"
 * trên bảng gửi cả bảng một lần (`saveTasks`). Phạm vi sửa theo trạng thái (mục 5.8 của DDD-05): Mới,
 * Sẵn sàng sửa mọi trường; Đang làm, Chờ nhận chỉ sửa bước; Đã nhận, Không áp dụng chỉ xem.
 */
import { Button, NativeSelect, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { TASK_LAYERS, type TaskLayer, type TaskStep } from '../../api/s5.js';
import { editScope, listOf, renumber, without, type EditTask } from './plan-text.js';
import { taskLink } from './task-text.js';

/** Ô nhập một danh sách (cách nhau bằng dấu phẩy); giữ nguyên chữ đang gõ. */
function ListInput({
  id,
  field,
  label,
  hint,
  value,
  readOnly,
  onChange,
}: {
  readonly id: string;
  readonly field: string;
  readonly label: string;
  readonly hint?: string;
  readonly value: readonly string[] | undefined;
  readonly readOnly: boolean;
  readonly onChange: (v: string[]) => void;
}) {
  const [text, setText] = useState((value ?? []).join(', '));
  return (
    <TextInput
      id={id}
      className="field"
      data-field={field}
      label={label}
      description={hint}
      inputWrapperOrder={['label', 'input', 'description', 'error']}
      spellCheck={false}
      readOnly={readOnly}
      value={text}
      onChange={(e) => {
        setText(e.currentTarget.value);
        onChange(listOf(e.currentTarget.value));
      }}
    />
  );
}

const blankStep = (order: number): TaskStep => ({ order, action: '', verify: '' });

export function TaskEditor({
  projectId,
  task,
  milestones,
  canEdit,
  onChange,
}: {
  /** Có thì phần đầu có liên kết mở SCR-54 của TSK (TSK-132). */
  readonly projectId?: string;
  readonly task: EditTask;
  readonly milestones: readonly string[];
  /** Kế hoạch sửa được và người dùng có quyền Người soạn. */
  readonly canEdit: boolean;
  readonly onChange: (t: EditTask) => void;
}) {
  const { t } = useTranslation();
  const scope = canEdit ? editScope(task.status) : 'none';
  const lockAll = scope !== 'all';
  const lockSteps = scope === 'none';
  const name = task.code ?? t('s5.plan.newTask');
  const id = (f: string) => `tsk-${task.key}-${f}`;
  const set = (patch: Partial<EditTask>) => onChange({ ...task, ...patch });
  const steps = task.steps ?? [];
  const setStep = (i: number, patch: Partial<TaskStep>) =>
    set({ steps: steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  return (
    <section
      className="card"
      data-testid="task-editor"
      aria-label={t('s5.plan.editorTitle', { name })}
    >
      <div className="card-h">
        <h2>{t('s5.plan.editorTitle', { name })}</h2>
        {scope === 'steps' ? <span className="dim">{t('s5.plan.stepsOnly')}</span> : null}
        {task.code !== undefined && projectId !== undefined ? (
          <Link to={taskLink(projectId, task.code)}>{t('s5.plan.openTask')}</Link>
        ) : null}
      </div>
      <div className="card-b">
        <div className="form">
          <TextInput
            id={id('desc')}
            className="field"
            data-field="Công việc"
            label={t('s5.plan.colTask')}
            required
            readOnly={lockAll}
            value={task.description}
            onChange={(e) => set({ description: e.currentTarget.value })}
          />
          <div className="fgrid">
            <NativeSelect
              id={id('layer')}
              className="field"
              data-field="Lớp"
              label={t('s5.plan.layer')}
              required
              disabled={lockAll}
              data={[
                // TSK sửa tay thiếu lớp (DEF-P4-053): ô trống cho tới khi chọn lớp
                ...(task.layer === undefined ? [{ value: '', label: '—' }] : []),
                ...TASK_LAYERS.map((l) => ({ value: l, label: t(`s5.plan.layers.${l}`) })),
              ]}
              value={task.layer ?? ''}
              onChange={(e) => set({ layer: e.currentTarget.value as TaskLayer })}
            />
            <NativeSelect
              id={id('milestone')}
              className="field"
              data-field="Mốc"
              label={t('s5.plan.milestone')}
              disabled={lockAll}
              data={[
                { value: '', label: t('s5.plan.noMilestone') },
                ...milestones.map((m) => ({ value: m, label: m })),
              ]}
              value={task.milestone ?? ''}
              onChange={(e) => {
                const v = e.currentTarget.value;
                if (v !== '') set({ milestone: v });
                else onChange(without(task, ['milestone']));
              }}
            />
            <TextInput
              id={id('cmp')}
              className="field"
              data-field="CMP"
              label="CMP"
              required
              readOnly={lockAll}
              value={task.cmp}
              onChange={(e) => set({ cmp: e.currentTarget.value.trim() })}
            />
            <ListInput
              id={id('fr')}
              field="FR"
              label="FR"
              readOnly={lockAll}
              value={task.frCodes}
              onChange={(v) => set({ frCodes: v })}
            />
          </div>
          <ListInput
            id={id('design')}
            field="Mục thiết kế phải hiện thực"
            label={t('s5.plan.designRefs')}
            hint={t('s5.plan.designRefsHint')}
            readOnly={lockAll}
            value={task.designRefs}
            onChange={(v) => set({ designRefs: v })}
          />
          <ListInput
            id={id('deps')}
            field="Phụ thuộc"
            label={t('s5.plan.colDepends')}
            hint={t('s5.plan.dependsHint')}
            readOnly={lockAll}
            value={task.dependsOn}
            onChange={(v) => set({ dependsOn: v })}
          />
          <TextInput
            id={id('done')}
            className="field"
            data-field="Điều kiện hoàn thành"
            label={t('s5.plan.doneCriteria')}
            required
            readOnly={lockAll}
            value={task.doneCriteria}
            onChange={(e) => set({ doneCriteria: e.currentTarget.value })}
          />
          {steps.map((s, i) => (
            <fieldset key={i} className="stack" data-step={s.order}>
              <legend className="h3">
                {t('s5.plan.stepOf', { n: s.order, total: steps.length })}
              </legend>
              <Textarea
                id={id(`s${i}-action`)}
                className="field"
                data-field="Bước: việc làm"
                label={t('s5.plan.stepAction')}
                description={t('s5.plan.stepActionHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                required
                autosize
                minRows={2}
                readOnly={lockSteps}
                value={s.action}
                onChange={(e) => setStep(i, { action: e.currentTarget.value })}
              />
              <div className="fgrid">
                <ListInput
                  id={id(`s${i}-files`)}
                  field="Bước: tệp dự kiến"
                  label={t('s5.plan.stepFiles')}
                  hint={t('s5.plan.stepFilesHint')}
                  readOnly={lockSteps}
                  value={s.files}
                  onChange={(v) => setStep(i, { files: v })}
                />
                <ListInput
                  id={id(`s${i}-br`)}
                  field="Bước: mã BR của test"
                  label={t('s5.plan.stepBr')}
                  readOnly={lockSteps}
                  value={s.brCodes}
                  onChange={(v) => setStep(i, { brCodes: v })}
                />
              </div>
              <TextInput
                id={id(`s${i}-verify`)}
                className="field"
                data-field="Bước: cách kiểm tra xong"
                label={t('s5.plan.stepVerify')}
                required
                readOnly={lockSteps}
                value={s.verify}
                onChange={(e) => setStep(i, { verify: e.currentTarget.value })}
              />
              {!lockSteps && steps.length > 1 ? (
                <div className="form-actions">
                  <Button
                    variant="subtle"
                    size="xs"
                    onClick={() => set({ steps: renumber(steps.filter((_, j) => j !== i)) })}
                  >
                    {t('s5.plan.removeStep', { n: s.order })}
                  </Button>
                </div>
              ) : null}
            </fieldset>
          ))}
          {!lockSteps ? (
            <div className="form-actions">
              <Button
                variant="default"
                onClick={() => set({ steps: [...steps, blankStep(steps.length + 1)] })}
              >
                {t('s5.plan.addStep')}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
