/**
 * Phần dùng chung của SCR-33 đến SCR-36 (TSK-087): đọc các SRS bản gốc của giai đoạn 2
 * (`listDocuments` rồi `getDocument`), mã có liên kết tra cứu, và hộp "Viết lại mục" gọi tác tử viết
 * lại (`rewriteSection`, FR-S2-12) rồi mở SCR-22 theo dõi lần chạy.
 */
import { Button, Modal, Textarea } from '@mantine/core';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import {
  keys,
  useApi,
  useDocuments,
  type DocumentMeta,
  type DocumentView,
} from '../../api/endpoints.js';
import { useRewriteSection } from '../../api/s2.js';
import { ErrorAlert } from '../../components/DataState.js';
import { anchorOf } from '../../lib/doc-source.js';
import { sectionAt } from './s2-text.js';

export const INSTRUCTION_MIN = 10;
export const INSTRUCTION_MAX = 2000;

/** SRS bản gốc còn hiệu lực. */
export const srsSources = (docs: readonly DocumentMeta[]) =>
  docs.filter((d) => d.type === 'SRS' && d.translationOf === undefined && d.status !== 'retired');

export interface SrsData {
  readonly views: readonly DocumentView[] | undefined;
  readonly error: unknown;
  readonly refetch: () => void;
}

/** Nội dung các SRS bản gốc; `views` là `undefined` khi còn đang tải. */
export function useSrsViews(projectId: string): SrsData {
  const api = useApi();
  const docs = useDocuments(projectId, 2);
  const sources = srsSources(docs.data ?? []);
  const views = useQueries({
    queries: sources.map((d) => ({
      queryKey: keys.document(projectId, d.docId, d.language),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.call(
          'getDocument',
          `/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(d.docId)}`,
          { signal, query: { language: d.language } },
        ),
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

/** Trạng thái màn hình theo dữ liệu SRS và một điều kiện rỗng. */
export function srsState(data: SrsData, empty: boolean) {
  if (data.error) return 'error' as const;
  if (!data.views) return 'loading' as const;
  return empty ? ('empty' as const) : ('default' as const);
}

export function CodeLink({ code, base }: { readonly code: string; readonly base: string }) {
  return (
    <Link className="code" to={`${base}/trace/codes/${encodeURIComponent(code)}`}>
      {code}
    </Link>
  );
}

/** Đường dẫn tới mục chứa dòng `line` của tài liệu trên SCR-07. */
export function docLink(base: string, view: DocumentView | undefined, docId: string, line: number) {
  const s = view ? sectionAt(view.sections, line) : undefined;
  return `${base}/doc/${encodeURIComponent(docId)}${s ? `#${anchorOf(s.id)}` : ''}`;
}

export interface RewriteTarget {
  readonly docId: string;
  readonly sectionId: string;
  readonly title: string;
}

/** Mục được viết lại cho một dòng của tài liệu. */
export function rewriteTargetOf(
  views: readonly DocumentView[],
  docId: string,
  line: number,
): RewriteTarget | undefined {
  const v = views.find((x) => x.document.docId === docId);
  const s = v ? sectionAt(v.sections, line) : undefined;
  return s ? { docId, sectionId: s.id, title: s.title } : undefined;
}

export function RewriteButton({
  target,
  code,
  onOpen,
}: {
  readonly target: RewriteTarget | undefined;
  /** Mã của dòng chứa nút, để mỗi nút có tên riêng cho trình đọc màn hình. */
  readonly code: string;
  readonly onOpen: (t: RewriteTarget) => void;
}) {
  const { t } = useTranslation();
  if (!target) return null;
  return (
    <Button
      size="xs"
      variant="default"
      aria-label={t('s2.rewrite.openFor', { code, doc: target.docId, section: target.title })}
      onClick={() => onOpen(target)}
    >
      {t('s2.rewrite.open')}
    </Button>
  );
}

export function RewriteDialog({
  projectId,
  target,
  onClose,
}: {
  readonly projectId: string;
  readonly target: RewriteTarget | undefined;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const rewrite = useRewriteSection(projectId);
  const [instruction, setInstruction] = useState('');
  const [touched, setTouched] = useState(false);
  const n = [...instruction.trim()].length;
  const invalid = n < INSTRUCTION_MIN || n > INSTRUCTION_MAX;
  const close = () => {
    setInstruction('');
    setTouched(false);
    rewrite.reset();
    onClose();
  };
  return (
    <Modal
      opened={target !== undefined}
      onClose={close}
      title={t('s2.rewrite.title')}
      size="lg"
      centered
      lockScroll={false}
    >
      {target ? (
        <div className="stack">
          <p>{t('s2.rewrite.target', { doc: target.docId, section: target.title })}</p>
          <p className="dim">{t('s2.rewrite.scopeHint')}</p>
          {rewrite.isError ? <ErrorAlert error={rewrite.error} /> : null}
          <Textarea
            label={t('s2.rewrite.instruction')}
            required
            autosize
            minRows={3}
            maxLength={INSTRUCTION_MAX}
            value={instruction}
            onChange={(e) => setInstruction(e.currentTarget.value)}
            error={touched && invalid ? t('s2.rewrite.instructionError') : undefined}
          />
          <div className="row">
            <Button
              loading={rewrite.isPending}
              onClick={() => {
                setTouched(true);
                if (invalid) return;
                rewrite.mutate(
                  {
                    docId: target.docId,
                    sectionId: target.sectionId,
                    instruction: instruction.trim(),
                  },
                  {
                    onSuccess: (run) =>
                      void navigate(
                        `/p/${encodeURIComponent(projectId)}/runs/${encodeURIComponent(run.runId)}`,
                      ),
                  },
                );
              }}
            >
              {t('s2.rewrite.submit')}
            </Button>
            <Button variant="default" onClick={close}>
              {t('s2.rewrite.cancel')}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
