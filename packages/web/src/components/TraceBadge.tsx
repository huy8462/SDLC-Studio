/**
 * Số vi phạm truy vết theo loại ở đầu SCR-07 (FR-TRC-05; TSK-024 bước 3), cập nhật sau mỗi lần
 * lưu (giao diện tải lại `DocumentView` của commit mới). Bấm vào mở danh sách vi phạm.
 */
import { useTranslation } from 'react-i18next';

/** Bốn loại của FR-TRC-02, cộng loại `rule` khi có. */
export const TRACE_KINDS = ['bad_format', 'duplicate', 'dangling', 'orphan'] as const;

export interface TraceBadgeProps {
  readonly counts: Readonly<Record<string, number>>;
  readonly expanded: boolean;
  readonly onToggle: () => void;
}

export function TraceBadge({ counts, expanded, onToggle }: TraceBadgeProps) {
  const { t } = useTranslation();
  const kinds = [...TRACE_KINDS, ...((counts['rule'] ?? 0) > 0 ? ['rule'] : [])];
  const total = kinds.reduce((a, k) => a + (counts[k] ?? 0), 0);
  return (
    <button
      type="button"
      className={total > 0 ? 'trace-badge bad' : 'trace-badge'}
      aria-expanded={expanded}
      aria-controls="violation-list"
      onClick={onToggle}
      data-testid="trace-badge"
    >
      <span className="tb-total">{t('doc.violations', { n: total })}</span>
      {kinds.map((k) => (
        <span key={k} className="tb-kind" data-kind={k}>
          {t(`violation.${k}`)}: <b>{counts[k] ?? 0}</b>
        </span>
      ))}
    </button>
  );
}
