/**
 * Phần dùng chung của SCR-68 đến SCR-73 (TSK-168): quyền của người dùng theo mục 5.8 của DDD-07, ô
 * chọn tệp, ô chọn bản phát hành (REL) giữ trong chuỗi truy vấn `?rel=`.
 */
import { Button, Input, NativeSelect } from '@mantine/core';
import { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useProject, useSession, useUsers } from '../../api/endpoints.js';
import { useReleases, type Release } from '../../api/s7.js';
import {
  compareReleases,
  defaultRelease,
  gate7Roles,
  OPERATIONS_ROLE,
  SECURITY_ROLE,
} from './golive-text.js';

export interface S7Roles {
  /** Có quyền Người soạn; `undefined` khi không đọc được vai trò (máy chủ kiểm lại). */
  readonly canEdit: boolean | undefined;
  /** Người ký giữ vai trò An toàn thông tin của cổng 7 (văn bản cho phép, quét, nhập báo cáo, chấp nhận rủi ro). */
  readonly canSecurity: boolean | undefined;
  /** Người ký giữ vai trò Vận hành của cổng 7 (checklist, diễn tập, ghi kết quả triển khai). */
  readonly canOperate: boolean | undefined;
  /** Câu "cần quyền" cho hộp báo quyền. */
  readonly securityNeeds: string;
  readonly operationsNeeds: string;
  /** Quyền và vai trò ký người dùng đang giữ. */
  readonly held: readonly string[];
}

/**
 * Quyền trên SCR-68 đến SCR-73. Như `useS6Roles`: không đọc được danh sách người dùng (không phải quản
 * trị) thì không khóa nút nào, máy chủ vẫn kiểm lại (ERR-PRJ-05).
 */
export function useS7Roles(projectId: string): S7Roles {
  const { t } = useTranslation();
  const session = useSession();
  const users = useUsers(projectId);
  const project = useProject(projectId);
  const gates = project.data?.gates ?? [];
  const security = gate7Roles(gates, SECURITY_ROLE);
  const operations = gate7Roles(gates, OPERATIONS_ROLE);
  const needs = (roles: readonly string[], fallback: string) =>
    t('s7.roles.signer', { roles: roles.length > 0 ? roles.join(', ') : fallback });
  const securityNeeds = needs(security, t('s7.roles.security'));
  const operationsNeeds = needs(operations, t('s7.roles.operations'));
  const me = session.data?.user?.id;
  if (!users.isSuccess || me === undefined)
    return {
      canEdit: undefined,
      canSecurity: undefined,
      canOperate: undefined,
      securityNeeds,
      operationsNeeds,
      held: [],
    };
  const mine = users.data.roles.find((r) => r.userId === me);
  const permissions = mine?.permissions ?? [];
  const signRoles = mine?.signRoles ?? [];
  const holds = (roles: readonly string[]) =>
    project.data === undefined
      ? undefined
      : permissions.includes('signer') && signRoles.some((r) => roles.includes(r));
  return {
    canEdit: permissions.includes('author'),
    canSecurity: holds(security),
    canOperate: holds(operations),
    securityNeeds,
    operationsNeeds,
    held: [...permissions.map((p) => t(`permission.${p}`)), ...signRoles],
  };
}

/** Ô chọn một tệp: nút "Chọn tệp", tên tệp đã chọn, gợi ý và lỗi của trường. */
export function FilePicker({
  label,
  hint,
  accept,
  file,
  onFile,
  error,
  required = false,
  disabled = false,
}: {
  readonly label: string;
  readonly hint: string;
  readonly accept: string;
  readonly file: File | undefined;
  readonly onFile: (file: File | undefined) => void;
  readonly error?: string | undefined;
  readonly required?: boolean;
  readonly disabled?: boolean;
}) {
  const { t } = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <Input.Wrapper
      className="field"
      data-field="file"
      id={id}
      label={label}
      description={hint}
      error={error}
      withAsterisk={required}
    >
      <div className="row">
        <input
          ref={input}
          id={id}
          type="file"
          className="vh"
          accept={accept}
          aria-required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-description${error ? ` ${id}-error` : ''}`}
          disabled={disabled}
          onChange={(e) => {
            onFile(e.currentTarget.files?.[0]);
          }}
        />
        <Button
          size="xs"
          variant="default"
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          {t('s7.file.choose')}
        </Button>
        <span className={file ? 'code' : 'dim'} data-testid="file-name">
          {file ? file.name : t('s7.file.none')}
        </span>
      </div>
    </Input.Wrapper>
  );
}

/** Danh sách REL (mới trước) và REL đang chọn theo `?rel=`, mặc định REL Dự kiến mới nhất. */
export function useSelectedRelease(projectId: string): {
  readonly releases: ReturnType<typeof useReleases>;
  readonly sorted: readonly Release[];
  readonly rel: string;
  readonly setRel: (rel: string) => void;
} {
  const releases = useReleases(projectId);
  const [params, setParams] = useSearchParams();
  const sorted = [...(releases.data ?? [])].sort(compareReleases);
  const asked = params.get('rel') ?? '';
  const rel = sorted.some((r) => r.code === asked) ? asked : (defaultRelease(sorted)?.code ?? '');
  return {
    releases,
    sorted,
    rel,
    setRel: (next) =>
      setParams(
        (p) => {
          const q = new URLSearchParams(p);
          q.set('rel', next);
          return q;
        },
        { replace: true },
      ),
  };
}

export function ReleasePicker({
  releases,
  value,
  onChange,
}: {
  readonly releases: readonly Release[];
  readonly value: string;
  readonly onChange: (rel: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <NativeSelect
      className="field"
      label={t('s7.rel.picker')}
      value={value}
      data={releases.map((r) => ({
        value: r.code,
        label: `${r.code} · ${t(`s7.rel.status.${r.status}`)}`,
      }))}
      onChange={(e) => onChange(e.currentTarget.value)}
    />
  );
}
