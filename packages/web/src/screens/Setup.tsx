/**
 * SCR-01 Thiết lập lần đầu (FR-PRJ-08, FR-PUB-09; bảng trường mục 7.2 của SRS-00; TSK-020).
 *
 * Tạo người dùng cục bộ (`completeSetup`) và hiện bảng kiểm công cụ ngoài (`runDoctor`). Bảng kiểm
 * chỉ để người dùng biết máy còn thiếu gì; nó không chặn việc thiết lập.
 */
import { Button, Group, Radio, Table, TextInput } from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { isApiError } from '../api/client.js';
import { useCompleteSetup, useDoctor, type DoctorCheck, type SetupBody } from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, ErrorAlert, LoadingBlock } from '../components/DataState.js';
import { Badge } from '../components/StatusBadge.js';
import { changeLanguage, isLanguage, type Language } from '../i18n.js';

/** Kiểm tại chỗ theo bảng trường: tên 1 đến 100 ký tự; thư điện tử tùy chọn, dạng tên@miền. */
export function validateSetup(v: { displayName: string; email: string }): {
  displayName?: string;
  email?: string;
} {
  const errors: { displayName?: string; email?: string } = {};
  const name = v.displayName.trim();
  if (name.length < 1 || name.length > 100) errors.displayName = 'setup.displayNameError';
  const email = v.email.trim();
  if (
    email !== '' &&
    (email.length < 3 || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email))
  ) {
    errors.email = 'setup.emailError';
  }
  return errors;
}

function DoctorTable({ checks }: { readonly checks: readonly DoctorCheck[] }) {
  const { t } = useTranslation();
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('setup.doctorTitle')}>
      <Table className="tbl">
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">{t('setup.doctorTool')}</Table.Th>
            <Table.Th scope="col">{t('setup.doctorFound')}</Table.Th>
            <Table.Th scope="col">{t('setup.doctorRequired')}</Table.Th>
            <Table.Th scope="col">{t('setup.doctorMandatory')}</Table.Th>
            <Table.Th scope="col">{t('setup.doctorResult')}</Table.Th>
            <Table.Th scope="col">{t('setup.doctorNote')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {checks.map((c) => (
            <Table.Tr key={c.name}>
              <Table.Td>{t(`setup.doctorItem.${c.name}`, { defaultValue: c.name })}</Table.Td>
              <Table.Td className="mono">{c.found ?? ''}</Table.Td>
              <Table.Td className="mono">{c.required ?? ''}</Table.Td>
              <Table.Td>{c.mandatory ? t('setup.yes') : t('setup.no')}</Table.Td>
              <Table.Td>
                <Badge tone={c.ok ? 'green' : c.mandatory ? 'red' : 'yellow'}>
                  {c.ok ? t('setup.pass') : t('setup.fail')}
                </Badge>
              </Table.Td>
              <Table.Td className="dim">{c.detail ?? ''}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

export function Setup() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const doctor = useDoctor();
  const setup = useCompleteSetup();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [uiLanguage, setUiLanguage] = useState<Language>(
    isLanguage(i18n.language) ? i18n.language : 'vi',
  );
  const [touched, setTouched] = useState(false);
  const errors = touched ? validateSetup({ displayName, email }) : {};

  const submit = (body: SetupBody) =>
    setup.mutate(body, {
      onSuccess: async () => {
        await changeLanguage(i18n, body.uiLanguage);
        await navigate('/projects', { replace: true });
      },
    });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(validateSetup({ displayName, email })).length > 0) return;
    const trimmed = email.trim();
    submit({ displayName: displayName.trim(), uiLanguage, ...(trimmed ? { email: trimmed } : {}) });
  };

  // Lỗi kiểm dữ liệu của máy chủ (SYS-02) gắn vào trường nó chỉ ra; lỗi khác hiện ở đầu màn hình.
  const serverField =
    isApiError(setup.error) && setup.error.serverCode === 'SYS-02'
      ? String(setup.error.details['field'] ?? '')
      : '';
  const state = setup.isError && serverField === '' ? 'error' : 'default';

  return (
    <AppShell>
      <Screen scr="SCR-01" state={state} narrow>
        <PageHeader title={t('setup.title')} sub={t('setup.sub')} />
        {state === 'error' ? (
          <ErrorAlert
            error={setup.error}
            onRetry={() => {
              if (setup.variables) submit(setup.variables);
            }}
          />
        ) : null}
        <section className="card">
          <div className="card-h">
            <h2>{t('setup.card')}</h2>
          </div>
          <div className="card-b">
            <form className="form" noValidate onSubmit={onSubmit}>
              <TextInput
                label={t('setup.displayName')}
                description={t('setup.displayNameHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.currentTarget.value)}
                error={
                  errors.displayName
                    ? t(errors.displayName)
                    : serverField === 'displayName'
                      ? t('errors.SYS-02.message')
                      : undefined
                }
              />
              <TextInput
                label={t('setup.email')}
                description={t('setup.emailHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                type="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
                error={
                  errors.email
                    ? t(errors.email)
                    : serverField === 'email'
                      ? t('errors.SYS-02.message')
                      : undefined
                }
              />
              <Radio.Group
                label={t('setup.uiLanguage')}
                description={t('setup.uiLanguageHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                required
                value={uiLanguage}
                onChange={(v) => {
                  if (!isLanguage(v)) return;
                  setUiLanguage(v);
                  void changeLanguage(i18n, v);
                }}
              >
                <Group gap="lg" mt={4}>
                  <Radio value="vi" label={t('lang.vi')} />
                  <Radio value="en" label={t('lang.en')} />
                </Group>
              </Radio.Group>
              <div className="info" role="status">
                <span className="a-t">{t('setup.localTitle')}</span>
                <span>{t('setup.localBody')}</span>
              </div>
              <div className="form-actions">
                <Button type="submit" loading={setup.isPending}>
                  {t('setup.submit')}
                </Button>
              </div>
            </form>
          </div>
        </section>
        <section className="card">
          <div className="card-h">
            <h2>{t('setup.doctorTitle')}</h2>
            <span className="dim">{t('setup.doctorSub')}</span>
          </div>
          <div className="card-b flush">
            <DataState query={doctor} loading={<LoadingBlock rows={3} />}>
              {(checks) => <DoctorTable checks={checks} />}
            </DataState>
          </div>
        </section>
      </Screen>
    </AppShell>
  );
}
