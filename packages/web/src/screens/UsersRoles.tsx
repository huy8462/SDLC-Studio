/**
 * SCR-19 Người dùng và vai trò (FR-PRJ-06, FR-PRJ-07; bảng trường mục 7.2 của SRS-00; TSK-021).
 *
 * Mỗi người dùng: quyền hệ thống (ít nhất 1) và vai trò ký (chỉ chọn trong vai trò ký đã cấu hình
 * cho các cổng trên SCR-05). Lưu gọi `assignRoles` cho từng người có thay đổi; mỗi lần là một
 * commit kèm một dòng lưu vết. Ở Pha 0 chỉ người dùng cục bộ đăng nhập; người dùng khác chỉ để
 * ghi tên vào vai trò ký (`addUser`).
 */
import { Button, Checkbox, Group, Modal, MultiSelect, Table, TextInput } from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import {
  useAddUser,
  useAssignRoles,
  useProject,
  useSession,
  useUsers,
  type Project,
  type RoleAssignment,
  type User,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import { Badge } from '../components/StatusBadge.js';

export const PERMISSIONS = ['admin', 'author', 'signer', 'viewer'] as const;
type Permission = (typeof PERMISSIONS)[number];

interface Row {
  roles: Permission[];
  signRoles: string[];
}

/** Vai trò ký đã cấu hình cho các cổng của dự án, không trùng, theo thứ tự cổng. */
export function configuredSignRoles(project: Project | undefined): string[] {
  const all = [...(project?.gates ?? [])]
    .sort((a, b) => a.gate - b.gate)
    .flatMap((g) => g.signRoles);
  return [...new Set(all)];
}

function rowsOf(roles: readonly RoleAssignment[]): Record<string, Row> {
  return Object.fromEntries(
    roles.map((r) => [
      r.userId,
      { roles: [...r.permissions], signRoles: [...(r.signRoles ?? [])] },
    ]),
  );
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');

function AddUserModal({
  projectId,
  opened,
  onClose,
}: {
  readonly projectId: string;
  readonly opened: boolean;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const add = useAddUser(projectId);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const nameError = touched && (displayName.trim().length < 1 || displayName.trim().length > 100);
  const emailError = touched && !/^[^\s@]+@[^\s@]+$/.test(email.trim());
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const name = displayName.trim();
    if (name.length < 1 || name.length > 100 || !/^[^\s@]+@[^\s@]+$/.test(email.trim())) return;
    add.mutate(
      { displayName: name, email: email.trim() },
      {
        onSuccess: () => {
          setDisplayName('');
          setEmail('');
          setTouched(false);
          onClose();
        },
      },
    );
  };
  return (
    <Modal opened={opened} onClose={onClose} title={t('users.addTitle')}>
      <form className="form" noValidate onSubmit={onSubmit}>
        {add.isError ? <ErrorAlert error={add.error} /> : null}
        <TextInput
          label={t('users.addName')}
          required
          maxLength={100}
          value={displayName}
          onChange={(e) => setDisplayName(e.currentTarget.value)}
          error={nameError ? t('setup.displayNameError') : undefined}
        />
        <TextInput
          label={t('users.addEmail')}
          required
          type="email"
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          error={emailError ? t('setup.emailError') : undefined}
        />
        <Group gap="sm">
          <Button type="submit" loading={add.isPending}>
            {t('users.addSubmit')}
          </Button>
          <Button variant="default" onClick={onClose}>
            {t('users.addCancel')}
          </Button>
        </Group>
      </form>
    </Modal>
  );
}

function UsersTable({
  projectId,
  users,
  roles,
  signRoleOptions,
  localUserId,
}: {
  readonly projectId: string;
  readonly users: readonly User[];
  readonly roles: readonly RoleAssignment[];
  readonly signRoleOptions: readonly string[];
  readonly localUserId: string | undefined;
}) {
  const { t } = useTranslation();
  const assign = useAssignRoles(projectId);
  const [rows, setRows] = useState<Record<string, Row>>(() => rowsOf(roles));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<unknown>(undefined);
  const [busy, setBusy] = useState(false);
  const original = rowsOf(roles);
  const invalid = users.filter((u) => (rows[u.id]?.roles.length ?? 0) === 0).map((u) => u.id);
  const changed = users.filter((u) => {
    const a = rows[u.id];
    const b = original[u.id];
    if (!a) return false;
    return !b || !same(a.roles, b.roles) || !same(a.signRoles, b.signRoles);
  });
  const update = (id: string, patch: Partial<Row>) => {
    setSaved(false);
    setRows((r) => ({ ...r, [id]: { roles: [], signRoles: [], ...r[id], ...patch } }));
  };

  const onSave = async () => {
    setError(undefined);
    if (invalid.length > 0) return;
    setBusy(true);
    try {
      for (const u of changed) {
        const row = rows[u.id];
        if (row)
          await assign.mutateAsync({ userId: u.id, roles: row.roles, signRoles: row.signRoles });
      }
      setSaved(true);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      {error !== undefined ? <ErrorAlert error={error} /> : null}
      {saved ? (
        <div className="info" role="status">
          <span>{t('users.saved')}</span>
        </div>
      ) : null}
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('users.title')}>
        <Table className="tbl">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">{t('users.colUser')}</Table.Th>
              <Table.Th scope="col">{t('users.colPermissions')}</Table.Th>
              <Table.Th scope="col">{t('users.colSignRoles')}</Table.Th>
              <Table.Th scope="col">{t('users.colStatus')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {users.map((u) => {
              const row = rows[u.id] ?? { roles: [], signRoles: [] };
              const options = [...new Set([...signRoleOptions, ...row.signRoles])];
              return (
                <Table.Tr key={u.id} data-user={u.id}>
                  <Table.Td>{u.displayName}</Table.Td>
                  <Table.Td>
                    <Checkbox.Group
                      label={
                        <span className="vh">
                          {t('users.permissions', { name: u.displayName })}
                        </span>
                      }
                      value={row.roles}
                      onChange={(v) =>
                        update(u.id, {
                          roles: v.filter((x): x is Permission =>
                            (PERMISSIONS as readonly string[]).includes(x),
                          ),
                        })
                      }
                      error={invalid.includes(u.id) ? t('users.permissionsError') : undefined}
                    >
                      <div className="perm-opts">
                        {PERMISSIONS.map((p) => (
                          <Checkbox key={p} value={p} label={t(`permission.${p}`)} />
                        ))}
                      </div>
                    </Checkbox.Group>
                  </Table.Td>
                  <Table.Td>
                    <MultiSelect
                      aria-label={t('users.signRoles', { name: u.displayName })}
                      data={options}
                      value={row.signRoles}
                      onChange={(v) => update(u.id, { signRoles: v })}
                      searchable
                      clearable={false}
                    />
                  </Table.Td>
                  <Table.Td>
                    {u.id === localUserId ? (
                      <Badge tone="green">{t('users.inUse')}</Badge>
                    ) : (
                      <Badge tone="gray">{t('users.nameOnly')}</Badge>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </div>
      <div className="row">
        <Button
          onClick={() => void onSave()}
          loading={busy}
          disabled={changed.length === 0 && !busy}
        >
          {t('users.save')}
        </Button>
      </div>
    </div>
  );
}

export function UsersRoles() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const project = useProject(projectId);
  const users = useUsers(projectId);
  const [adding, setAdding] = useState(false);
  const isEmpty = (d: { users: User[] }) => d.users.length === 0;
  return (
    <AppShell
      user={session.data?.user}
      project={{ code: projectId, ...(project.data ? { name: project.data.name } : {}) }}
    >
      <Screen scr="SCR-19" state={dataStateOf(users, isEmpty)}>
        <PageHeader
          title={t('users.title')}
          sub={t('users.sub')}
          actions={<Button onClick={() => setAdding(true)}>{t('users.add')}</Button>}
        />
        <div className="info" role="status">
          <span className="a-t">{t('users.localTitle')}</span>
          <span>{t('users.localBody')}</span>
        </div>
        <DataState
          query={users}
          isEmpty={isEmpty}
          empty={<EmptyState title={t('users.emptyTitle')}>{t('users.emptyBody')}</EmptyState>}
        >
          {(d) => (
            <UsersTable
              key={d.users.map((u) => u.id).join(',')}
              projectId={projectId}
              users={d.users}
              roles={d.roles}
              signRoleOptions={configuredSignRoles(project.data)}
              localUserId={session.data?.user?.id}
            />
          )}
        </DataState>
        <AddUserModal projectId={projectId} opened={adding} onClose={() => setAdding(false)} />
      </Screen>
    </AppShell>
  );
}
