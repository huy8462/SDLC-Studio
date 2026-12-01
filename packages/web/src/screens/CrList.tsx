/**
 * SCR-15 Danh sách CR (FR-CHG-09; TSK-072) ở `/p/:projectId/cr`: các thẻ lọc theo trạng thái kèm số
 * đếm (thẻ đang chọn ở chuỗi truy vấn `status`), bảng CR mới nhất trước, nút "Tạo CR". Mọi quyền
 * được xem.
 */
import { Button, Table } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useCrs, useSession, useUsers, type Cr, type CrStatus } from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';
import { Badge, type Tone } from '../components/StatusBadge.js';

export const CR_STATUSES: readonly CrStatus[] = [
  'new',
  'approved',
  'in_progress',
  'closed',
  'rejected',
];

/** Màu của trạng thái CR (mục 4.5 của DDD-00), như prototype SCR-15. */
export const CR_TONE: Readonly<Record<CrStatus, Tone>> = {
  new: 'blue',
  approved: 'violet',
  in_progress: 'yellow',
  closed: 'gray',
  rejected: 'red',
};

export function CrBadge({ status }: { readonly status: CrStatus }) {
  const { t } = useTranslation();
  return <Badge tone={CR_TONE[status]}>{t(`cr.status.${status}`)}</Badge>;
}

/** Tên hiển thị của người dùng khi đọc được danh sách người dùng; không thì định danh. */
export function useUserName(projectId: string): (id: string) => string {
  const users = useUsers(projectId);
  return (id) => users.data?.users.find((u) => u.id === id)?.displayName ?? id;
}

export function formatDay(iso: string, lang: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

const isStatus = (s: string | null): s is CrStatus =>
  s !== null && (CR_STATUSES as readonly string[]).includes(s);

function CrTable({ projectId, list }: { readonly projectId: string; readonly list: Cr[] }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const raw = params.get('status');
  const filter = isStatus(raw) ? raw : undefined;
  const nameOf = useUserName(projectId);
  const base = `/p/${encodeURIComponent(projectId)}/cr`;
  const shown = filter ? list.filter((c) => c.status === filter) : list;
  const tabs: readonly (CrStatus | 'all')[] = ['all', ...CR_STATUSES];
  return (
    <div className="stack">
      <nav className="tabs" aria-label={t('cr.filter')}>
        {tabs.map((k) => (
          <a
            key={k}
            href={k === 'all' ? '?' : `?status=${k}`}
            aria-current={(filter ?? 'all') === k ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              setParams(k === 'all' ? {} : { status: k }, { replace: true });
            }}
          >
            <span>{k === 'all' ? t('cr.all') : t(`cr.status.${k}`)}</span>
            <span className="cnt">
              {k === 'all' ? list.length : list.filter((c) => c.status === k).length}
            </span>
          </a>
        ))}
      </nav>
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('cr.listTitle')}>
        <Table className="tbl">
          <caption>{t('cr.caption', { n: shown.length, total: list.length })}</caption>
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">{t('cr.colCode')}</Table.Th>
              <Table.Th scope="col">{t('cr.colTitle')}</Table.Th>
              <Table.Th scope="col">{t('cr.changedCodes')}</Table.Th>
              <Table.Th scope="col">{t('cr.colStatus')}</Table.Th>
              <Table.Th scope="col">{t('cr.colReopened')}</Table.Th>
              <Table.Th scope="col">{t('cr.colCreatedBy')}</Table.Th>
              <Table.Th scope="col">{t('cr.colCreatedAt')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {shown.map((c) => (
              <Table.Tr key={c.code} data-cr={c.code}>
                <Table.Td>
                  <Link className="code" to={`${base}/${encodeURIComponent(c.code)}`}>
                    {c.code}
                  </Link>
                </Table.Td>
                <Table.Td>{c.title}</Table.Td>
                <Table.Td>
                  {c.changedCodes.map((x) => (
                    <span key={x} className="code">
                      {x}{' '}
                    </span>
                  ))}
                </Table.Td>
                <Table.Td>
                  <CrBadge status={c.status} />
                </Table.Td>
                <Table.Td>{(c.decision?.reopenedGates ?? []).join(', ')}</Table.Td>
                <Table.Td>{nameOf(c.createdBy)}</Table.Td>
                <Table.Td>{formatDay(c.createdAt, i18n.language)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
    </div>
  );
}

export function CrList() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const crs = useCrs(projectId);
  const isEmpty = (list: readonly Cr[]) => list.length === 0;
  const create = (
    <Button component={Link} to={`/p/${encodeURIComponent(projectId)}/cr/new`}>
      {t('cr.create')}
    </Button>
  );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-15" state={dataStateOf(crs, isEmpty)}>
        <PageHeader title={t('cr.listTitle')} sub={t('cr.listSub')} actions={create} />
        <DataState
          query={crs}
          isEmpty={isEmpty}
          empty={
            <EmptyState title={t('cr.emptyTitle')} action={create}>
              {t('cr.emptyBody')}
            </EmptyState>
          }
        >
          {(list) => <CrTable projectId={projectId} list={list} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
