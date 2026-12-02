/**
 * SCR-25 Phiếu ý tưởng (FR-S1-01; bảng trường mục 7.2 của SRS-01; TSK-080).
 *
 * Bốn trường bắt buộc 10 đến 5.000 ký tự (ERR-S1-01) và tệp tham khảo (ERR-S1-04). Tệp được tải lên
 * ngay khi chọn (`uploadIdeaAttachment`), đường dẫn trả về vào danh sách tệp của phiếu. Nút "Lưu và
 * sang hỏi đáp làm rõ" lưu phiếu (`saveIdeaBrief`), chạy tác tử hỏi làm rõ (`startRun`, bước 2 của
 * quy trình mục 3 SRS-01) rồi mở SCR-26.
 */
import { Button, Textarea } from '@mantine/core';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import { ApiError } from '../../api/client.js';
import { useSession, useStartRun } from '../../api/endpoints.js';
import { useIdea, useSaveIdea, useUploadAttachment, type IdeaBrief as Idea } from '../../api/s1.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { DataState, dataStateOf, ErrorAlert } from '../../components/DataState.js';

export const IDEA_FIELDS = ['problem', 'users', 'outcome', 'constraints'] as const;
export type IdeaField = (typeof IDEA_FIELDS)[number];

export const FIELD_MIN = 10;
export const FIELD_MAX = 5000;
/** Định dạng tệp tham khảo theo bảng trường của SCR-25. */
export const ATTACHMENT_TYPES = ['pdf', 'docx', 'xlsx', 'md', 'txt'] as const;
export const ATTACHMENT_MAX_BYTES = 20 * 1024 * 1024;

/** "Không có" (bản en "None") là giá trị hợp lệ của Ràng buộc đã biết, như máy chủ (DEF-P4-033). */
export const NO_CONSTRAINTS = ['Không có', 'None'] as const;

/** Trường sai độ dài (tính trên nội dung đã bỏ khoảng trắng đầu cuối, như máy chủ). */
export function invalidFields(idea: Pick<Idea, IdeaField>): IdeaField[] {
  return IDEA_FIELDS.filter((f) => {
    const v = idea[f].trim();
    if (
      f === 'constraints' &&
      NO_CONSTRAINTS.some((x) => x.toLocaleLowerCase('vi') === v.toLocaleLowerCase('vi'))
    )
      return false;
    const n = v.length;
    return n < FIELD_MIN || n > FIELD_MAX;
  });
}

/** Tệp hợp lệ để tải lên: đúng định dạng và không quá 20 MB (ERR-S1-04). */
export function attachmentOk(file: Pick<File, 'name' | 'size'>): boolean {
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  return (ATTACHMENT_TYPES as readonly string[]).includes(ext) && file.size <= ATTACHMENT_MAX_BYTES;
}

const fileName = (path: string) => path.split('/').pop() ?? path;

function IdeaForm({ idea, projectId }: { readonly idea: Idea; readonly projectId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const save = useSaveIdea(projectId);
  const upload = useUploadAttachment(projectId);
  const start = useStartRun(projectId);
  const fileInput = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Record<IdeaField, string>>({
    problem: idea.problem,
    users: idea.users,
    outcome: idea.outcome,
    constraints: idea.constraints,
  });
  const [attachments, setAttachments] = useState<string[]>(idea.attachments ?? []);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<unknown>(undefined);
  const [savedNoRun, setSavedNoRun] = useState(false);
  const invalid = touched ? invalidFields(values) : [];
  const base = `/p/${encodeURIComponent(projectId)}`;

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.currentTarget.files ?? [])];
    e.currentTarget.value = '';
    setError(undefined);
    for (const file of files) {
      if (!attachmentOk(file)) {
        // Kèm giới hạn cỡ và định dạng cho phép như lỗi của máy chủ (DEF-P4-002); định dạng viết hoa như SRS-01 (DEF-P4-061).
        setError(
          new ApiError('ERR-S1-04', 422, 'ERR-S1-04', {
            file: file.name,
            maxBytes: ATTACHMENT_MAX_BYTES,
            extensions: ATTACHMENT_TYPES.map((x) => x.toUpperCase()).join(', '),
          }),
        );
        return;
      }
      try {
        const r = await upload.mutateAsync(file);
        setAttachments((list) => (list.includes(r.path) ? list : [...list, r.path]));
      } catch (err) {
        setError(err);
        return;
      }
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(undefined);
    setSavedNoRun(false);
    if (invalidFields(values).length > 0) {
      setError(new ApiError('ERR-S1-01', 422, 'ERR-S1-01'));
      return;
    }
    try {
      await save.mutateAsync({ ...values, attachments });
    } catch (err) {
      setError(err);
      return;
    }
    try {
      await start.mutateAsync({ stage: 1, agentType: 'clarify' });
    } catch (err) {
      setSavedNoRun(true);
      setError(err);
      return;
    }
    void navigate(`${base}/stage/1/clarify`);
  };

  return (
    <>
      {error !== undefined ? <ErrorAlert error={error} /> : null}
      {savedNoRun ? (
        <div className="info" role="status">
          <span>{t('s1.idea.savedNoRun')}</span>
        </div>
      ) : null}
      <section className="card">
        <div className="card-h">
          <h2>{t('s1.idea.card')}</h2>
        </div>
        <div className="card-b">
          <form className="form" noValidate onSubmit={(e) => void onSubmit(e)}>
            {IDEA_FIELDS.map((f) => (
              <Textarea
                key={f}
                data-field={f}
                label={t(`s1.idea.${f}`)}
                required
                autosize
                minRows={3}
                maxLength={FIELD_MAX}
                description={t(
                  f === 'constraints' ? 's1.idea.constraintsHint' : 's1.idea.lengthHint',
                )}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                value={values[f]}
                onChange={(e) => {
                  const v = e.currentTarget.value;
                  setValues((s) => ({ ...s, [f]: v }));
                }}
                error={invalid.includes(f) ? t('s1.idea.lengthError') : undefined}
              />
            ))}
            <div className="field" data-field="attachments">
              <label htmlFor="idea-files">{t('s1.idea.attachments')}</label>
              <div className="file">
                <input
                  ref={fileInput}
                  id="idea-files"
                  type="file"
                  className="vh"
                  multiple
                  accept={ATTACHMENT_TYPES.map((x) => `.${x}`).join(',')}
                  aria-describedby="idea-files-h"
                  onChange={(e) => void onFiles(e)}
                />
                <Button
                  size="xs"
                  variant="default"
                  loading={upload.isPending}
                  onClick={() => fileInput.current?.click()}
                >
                  {t('s1.idea.chooseFile')}
                </Button>
                {attachments.map((p) => (
                  <span key={p} className="code">
                    {fileName(p)}
                  </span>
                ))}
              </div>
              <span className="hint" id="idea-files-h">
                {t('s1.idea.attachmentsHint')}
              </span>
            </div>
            <div className="form-actions">
              <Button type="submit" loading={save.isPending || start.isPending}>
                {t('s1.idea.save')}
              </Button>
              <Link className="btn" to={`${base}/stage/1`}>
                {t('s1.idea.back')}
              </Link>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}

export function IdeaBrief() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const idea = useIdea(projectId);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-25" state={dataStateOf(idea)} narrow>
        <PageHeader title={t('s1.idea.title')} sub={t('s1.idea.sub')} />
        <DataState query={idea}>
          {(i) => <IdeaForm key={projectId} idea={i} projectId={projectId} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
