/**
 * Sửa một mục của SCR-07 (FR-DOC-03, FR-DOC-05; TSK-024 bước 1, 2): ô văn bản Markdown kèm xem
 * trước, nút Lưu gửi `baseHash` là mã băm của mục lúc mở. Máy chủ trả 409 ERR-DOC-02 khi mục đã đổi:
 * nội dung đang gõ được giữ nguyên và thông báo hiện ngay dưới ô. Nút "Cấp mã" xin mã kế tiếp cho
 * tiền tố đã nhập và chèn vào vị trí con trỏ (mã đã cấp không bao giờ bị cấp lại).
 *
 * Tài liệu Đã ký mà không có CR được duyệt (ERR-DOC-03 kèm `confirmable`, TSK-072): hỏi xác nhận;
 * "Vẫn lưu" gửi lại với `confirmUnsigned` (cổng mất chữ ký theo BR-COR-04), hoặc mở SCR-16 tạo CR.
 */
import { Button, Group, Textarea, TextInput } from '@mantine/core';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { isApiError } from '../api/client.js';
import {
  useAllocateCode,
  useSaveSection,
  type DocLanguage,
  type SaveSectionResult,
  type Section,
} from '../api/endpoints.js';
import { ErrorAlert } from '../components/DataState.js';
import { Markdown } from '../components/Markdown.js';
import { insertAt } from '../lib/doc-source.js';

export interface SectionEditorProps {
  readonly projectId: string;
  readonly docId: string;
  readonly language: DocLanguage;
  readonly section: Section;
  readonly initial: string;
  readonly onCancel: () => void;
  readonly onSaved: (result: SaveSectionResult) => void;
}

const PREFIX = /^[A-Z]{2,4}(-[A-Z0-9]+)?$/;

export function SectionEditor(props: SectionEditorProps) {
  const { projectId, docId, language, section, initial, onCancel, onSaved } = props;
  const { t } = useTranslation();
  const [text, setText] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [prefix, setPrefix] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);
  const save = useSaveSection(projectId);
  const allocate = useAllocateCode(projectId, docId);
  const submit = (confirmUnsigned: boolean) =>
    save.mutate(
      {
        docId,
        sectionId: section.id,
        content: text,
        baseHash: section.hash,
        language,
        ...(confirmUnsigned ? { confirmUnsigned } : {}),
      },
      { onSuccess: onSaved },
    );
  const unsigned =
    isApiError(save.error) &&
    save.error.code === 'ERR-DOC-03' &&
    save.error.details['confirmable'] === true;

  const insertCode = () => {
    const p = prefix.trim().toUpperCase();
    if (!PREFIX.test(p)) return;
    allocate.mutate(p, {
      onSuccess: ({ code }) => {
        const el = area.current;
        const next = insertAt(
          text,
          el?.selectionStart ?? text.length,
          el?.selectionEnd ?? text.length,
          code,
        );
        setText(next.text);
        requestAnimationFrame(() => {
          el?.focus();
          el?.setSelectionRange(next.caret, next.caret);
        });
      },
    });
  };

  return (
    <div className="card editor" data-testid="section-editor">
      <div className="card-h">
        <h2>{t('doc.editing', { title: section.title })}</h2>
        <Group gap="xs">
          <Button
            size="compact-sm"
            variant={preview ? 'default' : 'filled'}
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
          >
            {t('doc.write')}
          </Button>
          <Button
            size="compact-sm"
            variant={preview ? 'filled' : 'default'}
            aria-pressed={preview}
            onClick={() => setPreview(true)}
          >
            {t('doc.preview')}
          </Button>
        </Group>
      </div>
      <form
        className="card-b form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        {preview ? (
          <div className="preview" data-testid="preview">
            <Markdown markdown={text} />
          </div>
        ) : (
          <Textarea
            ref={area}
            label={t('doc.content')}
            description={t('doc.contentHint')}
            autosize
            minRows={8}
            maxRows={30}
            className="mono-input"
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
          />
        )}
        <Group gap="xs" align="flex-end" wrap="wrap">
          <TextInput
            label={t('doc.codePrefix')}
            placeholder="FR-DOC"
            value={prefix}
            onChange={(e) => setPrefix(e.currentTarget.value)}
            error={
              prefix !== '' && !PREFIX.test(prefix.trim().toUpperCase())
                ? t('doc.codePrefixInvalid')
                : undefined
            }
          />
          <Button
            variant="default"
            onClick={insertCode}
            loading={allocate.isPending}
            disabled={preview || !PREFIX.test(prefix.trim().toUpperCase())}
          >
            {t('doc.allocate')}
          </Button>
        </Group>
        {allocate.isError ? <ErrorAlert error={allocate.error} /> : null}
        {unsigned ? (
          <div className="alert t-yellow" role="alert" data-testid="unsigned-confirm">
            <span className="a-t">{t('doc.unsignedTitle')}</span>
            <span>{t('doc.unsignedBody')}</span>
            <Group gap="xs">
              <Button size="xs" color="red" loading={save.isPending} onClick={() => submit(true)}>
                {t('doc.saveAnyway')}
              </Button>
              <Button
                size="xs"
                variant="default"
                component={Link}
                to={`/p/${encodeURIComponent(projectId)}/cr/new`}
              >
                {t('doc.createCr')}
              </Button>
            </Group>
          </div>
        ) : save.isError ? (
          <ErrorAlert error={save.error} />
        ) : null}
        <div className="form-actions">
          <Button type="submit" loading={save.isPending}>
            {t('doc.save')}
          </Button>
          <Button variant="default" onClick={onCancel}>
            {t('doc.cancel')}
          </Button>
        </div>
      </form>
    </div>
  );
}
