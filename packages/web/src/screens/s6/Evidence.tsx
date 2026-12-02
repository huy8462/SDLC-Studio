/**
 * Tệp bằng chứng của SCR-61 (kết quả TC thủ công), SCR-62 (DEF) và SCR-63 (UAT) (FR-S6-09, FR-S6-10,
 * FR-S6-14; TSK-146). "Chọn tệp" tải tệp lên ngay (`uploadEvidence`: PNG, JPEG, PDF, TXT, tối đa
 * 10 MB); đường dẫn trả về vào danh sách, gửi cùng lần lưu. Mỗi tệp có liên kết tải về
 * (`downloadEvidence`) và nút bỏ khỏi danh sách.
 */
import { Button } from '@mantine/core';
import { useId, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError } from '../../api/client.js';
import { evidenceUrl, useUploadEvidence } from '../../api/s6.js';
import { ErrorAlert } from '../../components/DataState.js';

export const EVIDENCE_TYPES = ['png', 'jpg', 'jpeg', 'pdf', 'txt'] as const;
export const EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;

/** Tệp được nhận ở phía trình duyệt (máy chủ kiểm lại chữ ký đầu tệp). Hàm thuần. */
export function evidenceFileOk(file: Pick<File, 'name' | 'size'>): boolean {
  const ext = /\.([A-Za-z0-9]+)$/.exec(file.name)?.[1]?.toLowerCase() ?? '';
  return (
    (EVIDENCE_TYPES as readonly string[]).includes(ext) &&
    file.size > 0 &&
    file.size <= EVIDENCE_MAX_BYTES
  );
}

const fileName = (p: string) => p.split('/').pop() ?? p;

/** Liên kết tải về của các tệp bằng chứng; đường dẫn ngoài thư mục bằng chứng hiện dạng chữ. */
export function EvidenceLinks({
  projectId,
  paths,
}: {
  readonly projectId: string;
  readonly paths: readonly string[];
}) {
  if (paths.length === 0) return <>—</>;
  return (
    <span className="row wrap">
      {paths.map((p) => {
        const url = evidenceUrl(projectId, p);
        return url ? (
          <a key={p} className="code" href={url} download={fileName(p)} title={p}>
            {fileName(p)}
          </a>
        ) : (
          <span key={p} className="code">
            {p}
          </span>
        );
      })}
    </span>
  );
}

export function EvidenceField({
  projectId,
  value,
  onChange,
  disabled,
}: {
  readonly projectId: string;
  readonly value: readonly string[];
  readonly onChange: (next: string[]) => void;
  readonly disabled?: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadEvidence(projectId);
  const [error, setError] = useState<unknown>(undefined);
  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.currentTarget.files ?? [])];
    e.currentTarget.value = '';
    setError(undefined);
    let next = [...value];
    for (const file of files) {
      if (!evidenceFileOk(file)) {
        setError(new ApiError('SYS-02', 400, 'SYS-02', { field: 'file', file: file.name }));
        break;
      }
      try {
        const r = await upload.mutateAsync(file);
        if (!next.includes(r.path)) next = [...next, r.path];
      } catch (err) {
        setError(err);
        break;
      }
    }
    onChange(next);
  };
  return (
    <div className="field" data-field="evidence">
      <label htmlFor={id}>{t('s6x.evidence.label')}</label>
      <div className="file">
        <input
          ref={input}
          id={id}
          type="file"
          className="vh"
          multiple
          accept={EVIDENCE_TYPES.map((x) => `.${x}`).join(',')}
          aria-describedby={`${id}-h`}
          disabled={disabled === true}
          onChange={(e) => void onFiles(e)}
        />
        <Button
          size="xs"
          variant="default"
          loading={upload.isPending}
          disabled={disabled === true}
          onClick={() => input.current?.click()}
        >
          {t('s6x.evidence.choose')}
        </Button>
        {value.map((p) => {
          const url = evidenceUrl(projectId, p);
          return (
            <span key={p} className="row" data-evidence={p}>
              {url ? (
                <a className="code" href={url} download={fileName(p)} title={p}>
                  {fileName(p)}
                </a>
              ) : (
                <span className="code">{p}</span>
              )}
              <Button
                size="compact-xs"
                variant="subtle"
                disabled={disabled === true}
                aria-label={t('s6x.evidence.removeNamed', { name: fileName(p) })}
                onClick={() => onChange(value.filter((x) => x !== p))}
              >
                {t('s6x.evidence.remove')}
              </Button>
            </span>
          );
        })}
      </div>
      <span className="hint" id={`${id}-h`}>
        {t('s6x.evidence.hint')}
      </span>
      {error ? <ErrorAlert error={error} /> : null}
    </div>
  );
}
