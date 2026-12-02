/**
 * Bỏ một mục có mã (FR-DOC-06; TSK-024 bước 2): chọn mã trong mục, nhập lý do không áp dụng
 * (5 đến 500 ký tự theo bảng trường SCR-07 ở mục 7.2 của SRS-00). Chưa có lý do hợp lệ thì nút xác
 * nhận bị khóa; máy chủ vẫn kiểm lại và trả ERR-DOC-04 khi lý do trống.
 */
import { Button, Group, Modal, Select, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useRetireItem } from '../api/endpoints.js';
import { declaredCodesIn } from '../lib/doc-source.js';
import { ErrorAlert } from './DataState.js';

export const REASON_MIN = 5;
export const REASON_MAX = 500;

export interface RetireDialogProps {
  readonly projectId: string;
  readonly docId: string;
  /** Toàn văn của mục, để lấy danh sách mã khai báo trong mục. */
  readonly text: string;
  readonly onClose: () => void;
}

export function RetireDialog({ projectId, docId, text, onClose }: RetireDialogProps) {
  const { t } = useTranslation();
  const codes = declaredCodesIn(text);
  const [code, setCode] = useState<string | null>(codes[0] ?? null);
  const [reason, setReason] = useState('');
  // Bấm xác nhận khi thiếu lý do: báo ERR-DOC-04 tại trường, không gọi máy chủ (DEF-P4-023).
  const [tried, setTried] = useState(false);
  const retire = useRetireItem(projectId, docId);
  const len = reason.trim().length;
  const valid = code !== null && len >= REASON_MIN && len <= REASON_MAX;
  return (
    <Modal opened onClose={onClose} title={t('doc.retireTitle')} centered lockScroll={false}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid || code === null) return setTried(true);
          retire.mutate({ code, reason: reason.trim() }, { onSuccess: onClose });
        }}
      >
        {codes.length === 0 ? <p>{t('doc.retireNoCodes')}</p> : null}
        <Select
          label={t('doc.retireCode')}
          data={codes}
          value={code}
          onChange={setCode}
          allowDeselect={false}
          comboboxProps={{ withinPortal: false }}
        />
        <Textarea
          label={t('doc.retireReason')}
          description={t('doc.retireReasonHint')}
          withAsterisk
          autosize
          minRows={2}
          maxLength={REASON_MAX}
          value={reason}
          error={
            tried && !valid && code !== null
              ? `${t('errors.ERR-DOC-04.message')} (ERR-DOC-04)`
              : undefined
          }
          onChange={(e) => {
            setReason(e.currentTarget.value);
            setTried(false);
          }}
        />
        {retire.isError ? <ErrorAlert error={retire.error} /> : null}
        <Group justify="flex-end" gap="xs">
          <Button variant="default" onClick={onClose}>
            {t('doc.cancel')}
          </Button>
          <Button type="submit" color="red" disabled={code === null} loading={retire.isPending}>
            {t('doc.retireConfirm')}
          </Button>
        </Group>
      </form>
    </Modal>
  );
}
