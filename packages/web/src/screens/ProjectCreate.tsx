/**
 * SCR-03 Tạo dự án (FR-PRJ-01 đến 03; bảng trường mục 7.2 của SRS-00; TSK-021).
 *
 * Kiểm tại chỗ theo bảng trường trước khi gửi; lỗi của máy chủ hiện dưới đúng trường: ERR-PRJ-01
 * dưới mã dự án, ERR-PRJ-02 đến 04 dưới đường dẫn repo. Tạo xong mở SCR-04 của dự án mới.
 *
 * Gói miền: điểm cuối `listDomainPacks` thuộc FR-PUB-08 (Pha 1) chưa có ở máy chủ, nên danh sách
 * lấy từ {@link DOMAIN_PACKS}; bản cài đặt Pha 0 chỉ có gói `default`.
 */
import { Button, Select, Textarea, TextInput } from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { ApiError, isApiError } from '../api/client.js';
import {
  useCreateProject,
  useInstallPermissions,
  useSession,
  type CreateProjectBody,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { ErrorAlert } from '../components/DataState.js';
import { requiredGates } from '../lib/risk.js';

/** Gói miền của bản cài đặt; thay bằng `listDomainPacks` khi điểm cuối đó có (FR-PUB-08). */
export const DOMAIN_PACKS = ['default'] as const;

export const CODE_PATTERN = /^[A-Z0-9-]{3,20}$/;

type Field = 'code' | 'name' | 'description' | 'repoPath';
type FieldErrors = Partial<Record<Field, string>>;

/** Kiểm tại chỗ theo bảng trường của SCR-03; trả khóa chuỗi lỗi theo trường. */
export function validateCreate(v: CreateProjectBody): FieldErrors {
  const e: FieldErrors = {};
  if (!CODE_PATTERN.test(v.code)) e.code = 'create.codeHint';
  const name = v.name.trim();
  if (name.length < 1 || name.length > 100) e.name = 'create.nameHint';
  if ((v.description ?? '').length > 1000) e.description = 'create.descriptionHint';
  if (v.repoPath.trim() === '') e.repoPath = 'create.repoPathError';
  return e;
}

/** Trường mà một mã lỗi của máy chủ thuộc về (cột "Màn hình" của SRS-00 mục 9). */
export function fieldOfError(
  code: string | undefined,
  details: Readonly<Record<string, unknown>>,
): Field | undefined {
  if (code === 'ERR-PRJ-01') return 'code';
  if (code === 'ERR-PRJ-02' || code === 'ERR-PRJ-03' || code === 'ERR-PRJ-04') return 'repoPath';
  if (code === 'SYS-02') {
    const f = details['field'];
    if (f === 'code' || f === 'name' || f === 'description' || f === 'repoPath') return f;
  }
  return undefined;
}

export function ProjectCreate() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const create = useCreateProject();
  // Người không giữ Quản trị dự án (quyền cấp bản cài đặt) thấy ERR-PRJ-05 ngay khi mở (DEF-P4-065).
  const install = useInstallPermissions();
  const denied = install.isSuccess && !install.data.includes('admin');
  const [form, setForm] = useState<CreateProjectBody>({
    code: '',
    name: '',
    description: '',
    repoPath: '',
    domainPack: DOMAIN_PACKS[0],
    sourceLanguage: 'vi',
    riskLevel: 'medium',
  });
  const [touched, setTouched] = useState(false);
  const set = <K extends keyof CreateProjectBody>(k: K, v: CreateProjectBody[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const local = touched ? validateCreate(form) : {};
  const err = create.error;
  const serverField = isApiError(err) ? fieldOfError(err.serverCode, err.details) : undefined;
  const fieldError = (f: Field): string | undefined => {
    if (local[f]) return t(local[f]);
    if (serverField === f && isApiError(err)) {
      return t(`errors.${err.serverCode ?? ''}.message`, {
        defaultValue: err.serverMessage ?? err.code,
      });
    }
    return undefined;
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(validateCreate(form)).length > 0) return;
    const { description: rawDescription, ...rest } = form;
    const description = (rawDescription ?? '').trim();
    create.mutate(
      {
        ...rest,
        name: form.name.trim(),
        repoPath: form.repoPath.trim(),
        ...(description ? { description } : {}),
      },
      { onSuccess: (p) => void navigate(`/p/${encodeURIComponent(p.code)}`) },
    );
  };

  const generalError = create.isError && serverField === undefined;
  return (
    <AppShell user={session.data?.user}>
      <Screen scr="SCR-03" state={generalError ? 'error' : 'default'} narrow>
        <PageHeader
          title={t('create.title')}
          sub={t('create.sub')}
          crumbs={<Link to="/projects">{t('projects.title')}</Link>}
        />
        {denied ? <ErrorAlert error={new ApiError('ERR-PRJ-05', 403, 'ERR-PRJ-05')} /> : null}
        {generalError ? <ErrorAlert error={err} /> : null}
        <section className="card">
          <div className="card-h">
            <h2>{t('create.card')}</h2>
          </div>
          <div className="card-b">
            <form className="form" noValidate onSubmit={onSubmit}>
              <div className="fgrid">
                <TextInput
                  label={t('create.code')}
                  description={t('create.codeHint')}
                  inputWrapperOrder={['label', 'input', 'description', 'error']}
                  required
                  maxLength={20}
                  value={form.code}
                  onChange={(e) => set('code', e.currentTarget.value.toUpperCase())}
                  error={fieldError('code')}
                  classNames={{ input: 'mono-input' }}
                />
                <TextInput
                  label={t('create.name')}
                  description={t('create.nameHint')}
                  inputWrapperOrder={['label', 'input', 'description', 'error']}
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => set('name', e.currentTarget.value)}
                  error={fieldError('name')}
                />
              </div>
              <Textarea
                label={t('create.description')}
                description={t('create.descriptionHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                autosize
                minRows={3}
                maxLength={1000}
                value={form.description ?? ''}
                onChange={(e) => set('description', e.currentTarget.value)}
                error={fieldError('description')}
              />
              <TextInput
                label={t('create.repoPath')}
                description={t('create.repoPathHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                required
                value={form.repoPath}
                onChange={(e) => set('repoPath', e.currentTarget.value)}
                error={fieldError('repoPath')}
              />
              <div className="fgrid">
                <Select
                  label={t('create.domainPack')}
                  description={t('create.domainPackHint')}
                  inputWrapperOrder={['label', 'input', 'description', 'error']}
                  required
                  allowDeselect={false}
                  data={DOMAIN_PACKS.map((p) => ({
                    value: p,
                    label: t(`pack.${p}`, { defaultValue: p }),
                  }))}
                  value={form.domainPack}
                  onChange={(v) => v && set('domainPack', v)}
                />
                <Select
                  label={t('create.sourceLanguage')}
                  required
                  allowDeselect={false}
                  data={(['vi', 'en'] as const).map((l) => ({
                    value: l,
                    label: t(`sourceLang.${l}`),
                  }))}
                  value={form.sourceLanguage}
                  onChange={(v) => (v === 'vi' || v === 'en') && set('sourceLanguage', v)}
                />
                <Select
                  label={t('create.riskLevel')}
                  description={t('create.riskLevelHint')}
                  inputWrapperOrder={['label', 'input', 'description', 'error']}
                  required
                  allowDeselect={false}
                  data={(['low', 'medium', 'high'] as const).map((r) => ({
                    value: r,
                    label: t(`risk.${r}`),
                  }))}
                  value={form.riskLevel}
                  onChange={(v) =>
                    (v === 'low' || v === 'medium' || v === 'high') && set('riskLevel', v)
                  }
                />
              </div>
              <p className="dim" data-testid="risk-gates">
                {t('create.riskGates', { gates: requiredGates(form.riskLevel).join(', ') })}
              </p>
              <div className="form-actions">
                <Button type="submit" loading={create.isPending} disabled={denied}>
                  {t('create.submit')}
                </Button>
                <Button component={Link} to="/projects" variant="default">
                  {t('create.cancel')}
                </Button>
              </div>
            </form>
          </div>
        </section>
      </Screen>
    </AppShell>
  );
}
