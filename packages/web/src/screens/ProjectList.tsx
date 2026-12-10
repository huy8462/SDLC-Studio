/**
 * SCR-02 Danh sách dự án (FR-PRJ-04; TSK-020): mã, tên, giai đoạn đang làm, trạng thái cổng của
 * giai đoạn đó (`ProjectSummary` của `listProjects`); trạng thái rỗng kèm nút tạo dự án.
 */
import { Button, Table } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import {
  useInstallPermissions,
  useProjects,
  useSession,
  type ProjectSummary,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';
import { GateBadge } from '../components/StatusBadge.js';

function CreateButton() {
  const { t } = useTranslation();
  const install = useInstallPermissions();
  // Tạo dự án cần Quản trị dự án (quyền cấp bản cài đặt): không có thì nút khóa kèm lý do (DEF-P4-065).
  if (install.isSuccess && !install.data.includes('admin'))
    return (
      <span className="row">
        <Button disabled aria-describedby="create-project-why">
          {t('projects.create')}
        </Button>
        <span className="dim" id="create-project-why">
          {t('errors.ERR-PRJ-05.message')}
        </span>
      </span>
    );
  return (
    <Button component={Link} to="/projects/new">
      {t('projects.create')}
    </Button>
  );
}

function ProjectTable({ projects }: { readonly projects: readonly ProjectSummary[] }) {
  const { t } = useTranslation();
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('projects.title')}>
      <Table className="tbl">
        <caption>{t('projects.caption', { count: projects.length })}</caption>
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">{t('projects.colCode')}</Table.Th>
            <Table.Th scope="col">{t('projects.colName')}</Table.Th>
            <Table.Th scope="col">{t('projects.colStage')}</Table.Th>
            <Table.Th scope="col">{t('projects.colGate')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {projects.map((p) => (
            <Table.Tr key={p.code}>
              <Table.Td>
                <Link className="code" to={`/p/${encodeURIComponent(p.code)}`}>
                  {p.code}
                </Link>
              </Table.Td>
              <Table.Td>{p.name}</Table.Td>
              <Table.Td>
                {t('stage.numbered', { n: p.activeStage, name: t(`stage.${p.activeStage}`) })}
              </Table.Td>
              <Table.Td>
                <GateBadge status={p.gateStatus} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

export function ProjectList() {
  const { t } = useTranslation();
  const session = useSession();
  const projects = useProjects();
  const isEmpty = (d: readonly ProjectSummary[]) => d.length === 0;
  return (
    <AppShell user={session.data?.user}>
      <Screen scr="SCR-02" state={dataStateOf(projects, isEmpty)}>
        <PageHeader
          title={t('projects.title')}
          sub={t('projects.sub')}
          actions={<CreateButton />}
        />
        <DataState
          query={projects}
          isEmpty={isEmpty}
          empty={
            <EmptyState title={t('projects.emptyTitle')} action={<CreateButton />}>
              {t('projects.emptyBody')}
            </EmptyState>
          }
        >
          {(data) => <ProjectTable projects={data} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
