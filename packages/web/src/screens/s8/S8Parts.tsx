/**
 * Phần dùng chung của SCR-74 đến SCR-80 (TSK-175): quyền của người dùng theo mục 5.8 của DDD-08, nút
 * mở tài liệu của giai đoạn 8 trong trình soạn (SCR-07), thông báo đã chạy tác tử kèm liên kết SCR-22.
 */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import {
  useDocuments,
  useProject,
  useSession,
  useUsers,
  type AgentRun,
  type DocumentMeta,
} from '../../api/endpoints.js';
import { gate8OpsRoles } from './s8-text.js';

const enc = encodeURIComponent;

export interface S8Roles {
  /** Có quyền Người soạn; `undefined` khi không đọc được vai trò (máy chủ kiểm lại). */
  readonly canEdit: boolean | undefined;
  /** Người ký giữ vai trò Vận hành của cổng 8 (khai báo cảnh báo, ghi kết quả chạy thử). */
  readonly canOperate: boolean | undefined;
  /** Câu "cần quyền" cho hộp báo quyền. */
  readonly editNeeds: string;
  readonly operationsNeeds: string;
  /** Quyền và vai trò ký người dùng đang giữ. */
  readonly held: readonly string[];
}

/**
 * Quyền trên SCR-74 đến SCR-80. Như `useS7Roles`: không đọc được danh sách người dùng (không phải quản
 * trị) thì không khóa nút nào, máy chủ vẫn kiểm lại (ERR-PRJ-05).
 */
export function useS8Roles(projectId: string): S8Roles {
  const { t } = useTranslation();
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const operations = gate8OpsRoles(project.data?.gates ?? []);
  const operationsNeeds = t('s8.roles.signer', {
    roles: operations.length > 0 ? operations.join(', ') : t('s8.roles.operations'),
  });
  const editNeeds = t('permission.author');
  const me = session.data?.user?.id;
  if (!users.isSuccess || me === undefined)
    return { canEdit: undefined, canOperate: undefined, editNeeds, operationsNeeds, held: [] };
  const mine = users.data.roles.find((r) => r.userId === me);
  const permissions = mine?.permissions ?? [];
  const signRoles = mine?.signRoles ?? [];
  return {
    canEdit: permissions.includes('author'),
    canOperate:
      project.data === undefined
        ? undefined
        : permissions.includes('signer') && signRoles.some((r) => operations.includes(r)),
    editNeeds,
    operationsNeeds,
    held: [...permissions.map((p) => t(`permission.${p}`)), ...signRoles],
  };
}

/** Tài liệu nguồn (không phải bản dịch) của giai đoạn 8 thuộc loại `type`, theo mã. */
export function stageDocs(docs: readonly DocumentMeta[] | undefined, type: 'OPS' | 'UG') {
  return (docs ?? [])
    .filter((d) => d.type === type && d.translationOf === undefined)
    .sort((a, b) => a.docId.localeCompare(b.docId));
}

/** Nút "Mở <mã> <phiên bản>" cho từng tài liệu loại `type` của giai đoạn 8 (sửa trên SCR-07). */
export function DocButtons({
  projectId,
  type,
}: {
  readonly projectId: string;
  readonly type: 'OPS' | 'UG';
}) {
  const { t } = useTranslation();
  const docs = useDocuments(projectId, 8);
  return (
    <>
      {stageDocs(docs.data, type).map((d) => (
        <Button
          key={d.docId}
          component={Link}
          variant="default"
          to={`/p/${enc(projectId)}/doc/${enc(d.docId)}`}
        >
          {t('s8.openDoc', { id: d.docId, version: d.version })}
        </Button>
      ))}
    </>
  );
}

/** Thông báo đã chạy tác tử, kèm liên kết tới lần chạy trên SCR-22. */
export function RunStarted({
  projectId,
  run,
}: {
  readonly projectId: string;
  readonly run: AgentRun;
}) {
  const { t } = useTranslation();
  return (
    <div className="alert t-green" role="status" data-testid="run-started">
      <span className="a-t">{t('s8.runStarted')}</span>
      <span>
        {t('s8.runStartedBody')}{' '}
        <Link to={`/p/${enc(projectId)}/runs/${enc(run.runId)}`}>{run.runId}</Link>
      </span>
    </div>
  );
}
