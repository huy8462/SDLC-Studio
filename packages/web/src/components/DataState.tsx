/**
 * Bốn trạng thái dữ liệu của mỗi màn hình theo thiết kế giai đoạn 4: đang tải, rỗng, lỗi, có dữ
 * liệu (mục 5.16 của DDD-00). Trạng thái lỗi hiện mã ERR của máy chủ, hoặc ERR-PRJ-06 "Không tải
 * được dữ liệu" kèm nút "Thử lại".
 */
import { Alert, Button, Code, Group, Text } from '@mantine/core';
import type { UseQueryResult } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { isApiError, LOAD_ERROR } from '../api/client.js';

export type DataStateName = 'loading' | 'empty' | 'error' | 'default';

/** Trạng thái của một truy vấn; `default` là có dữ liệu, như tên trạng thái của prototype. */
export function dataStateOf<T>(
  query: Pick<UseQueryResult<T, unknown>, 'isPending' | 'isError' | 'data'>,
  isEmpty: (data: T) => boolean = () => false,
): DataStateName {
  if (query.isError) return 'error';
  if (query.isPending || query.data === undefined) return 'loading';
  return isEmpty(query.data) ? 'empty' : 'default';
}

/** Mã lỗi hiển thị cho một lỗi bất kỳ. */
export function errorCodeOf(error: unknown): string {
  return isApiError(error) ? error.code : LOAD_ERROR;
}

export interface ErrorAlertProps {
  readonly error: unknown;
  readonly onRetry?: () => void;
  /** Ẩn dòng dữ liệu kèm khi màn hình đã tự hiện `details` theo cách riêng. */
  readonly hideDetails?: boolean;
}

/** Một giá trị của `details` hiển thị được: chuỗi, số, hoặc mảng chuỗi/số. */
function detailText(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim() === '' ? undefined : value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) {
    const parts = value.filter((v) => typeof v === 'string' || typeof v === 'number');
    return parts.length > 0 ? parts.join(', ') : undefined;
  }
  return undefined;
}

/**
 * Dữ liệu kèm của lỗi (`details`, cột "kèm ..." của bảng mã lỗi SRS) thành các cặp nhãn, giá trị
 * (DEF-P4-002). Chỉ hiện khóa có nhãn trong `errorDetails.labels` để không lộ tên trường kỹ thuật;
 * cỡ tệp tính bằng byte đổi sang MB; nguyên nhân dạng mã dịch qua `errorDetails.reasons`.
 */
export function errorDetailRows(
  details: Readonly<Record<string, unknown>>,
  t: TFunction,
): { key: string; label: string; value: string }[] {
  const rows: { key: string; label: string; value: string }[] = [];
  for (const [key, raw] of Object.entries(details)) {
    const label = t(`errorDetails.labels.${key}`, { defaultValue: '' });
    if (label === '') continue;
    let value = detailText(raw);
    if (value === undefined) continue;
    if (/Bytes$/.test(key) && typeof raw === 'number') value = `${Math.round(raw / 1048576)} MB`;
    else if (key === 'reason' && /^[a-z]+$/.test(value))
      value = t(`errorDetails.reasons.${value}`, { defaultValue: value });
    rows.push({ key, label, value });
  }
  return rows;
}

/** Hộp báo lỗi: thông báo, dữ liệu kèm, cách xử lý và mã ERR (SRS-00 mục 9), nút "Thử lại" khi có. */
export function ErrorAlert({ error, onRetry, hideDetails = false }: ErrorAlertProps) {
  const { t } = useTranslation();
  const code = errorCodeOf(error);
  const fallback = isApiError(error) ? error.serverMessage : undefined;
  const details = isApiError(error) ? error.details : {};
  const message = t(`errors.${code}.message`, { defaultValue: fallback ?? code });
  const action = t(`errors.${code}.action`, { defaultValue: '' });
  const rows = hideDetails ? [] : errorDetailRows(details, t);
  return (
    <Alert
      color="red"
      variant="light"
      role="alert"
      title={<span data-err={code}>{message}</span>}
      className="err-alert"
    >
      {rows.length > 0 ? (
        <Text size="sm" className="err-details" data-testid="err-details">
          {rows.map((r, i) => (
            <span key={r.key} data-detail={r.key}>
              {i > 0 ? '; ' : ''}
              {r.label}: {r.value}
            </span>
          ))}
        </Text>
      ) : null}
      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Text size="sm">
          {action ? `${t('state.resolution')}: ${action}. ` : ''}
          <Code>{code}</Code>
        </Text>
        {onRetry ? (
          <Button size="xs" variant="default" onClick={onRetry}>
            {t('state.retry')}
          </Button>
        ) : null}
      </Group>
    </Alert>
  );
}

/** Khung xương khi đang tải; trình đọc màn hình nghe "Đang tải dữ liệu". */
export function LoadingBlock({ rows = 5 }: { readonly rows?: number }) {
  const { t } = useTranslation();
  return (
    <>
      <p className="vh" role="status">
        {t('state.loading')}
      </p>
      <div className="card" aria-hidden="true">
        <div className="card-b sk-rows">
          {Array.from({ length: rows }, (_, i) => (
            <div className="row nowrap-row" key={i}>
              <span className="sk w30" />
              <span className="sk w50" />
              <span className="sk w30" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export interface EmptyStateProps {
  readonly title: string;
  readonly children?: ReactNode;
  readonly action?: ReactNode;
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="empty">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect className="dg-box alt" x="8" y="6" width="32" height="36" rx="3" />
        <path className="dg-line" d="M15 17h18M15 24h18M15 31h10" strokeWidth="2" />
      </svg>
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

export interface DataStateProps<T> {
  readonly query: UseQueryResult<T, unknown>;
  readonly isEmpty?: (data: T) => boolean;
  readonly empty?: ReactNode;
  readonly loading?: ReactNode;
  readonly children: (data: T) => ReactNode;
}

/** Hiện đúng một trong bốn trạng thái của truy vấn. */
export function DataState<T>({ query, isEmpty, empty, loading, children }: DataStateProps<T>) {
  const state = dataStateOf(query, isEmpty);
  if (state === 'error')
    return <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />;
  if (state === 'loading') return <>{loading ?? <LoadingBlock />}</>;
  if (state === 'empty') return <>{empty}</>;
  return <>{children(query.data as T)}</>;
}
