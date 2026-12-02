/**
 * SCR-05 Cấu hình dự án (FR-PRJ-09, FR-PRJ-10; bảng trường mục 7.2 của SRS-00; TSK-021).
 *
 * Sửa tên, mô tả, mức rủi ro, tham số (`updateProject`) và vai trò ký của từng cổng
 * (`saveGateConfig`); mỗi lần lưu là một commit kèm một dòng lưu vết, hiện ở bảng lưu vết cuối màn
 * hình (`listAudit`). Mã dự án, gói miền, nhánh chính chỉ đọc. Phần kích thước chụp ảnh thuộc
 * SRS-04 (Pha 1), màn hình này gửi lại nguyên giá trị đang lưu. Thẻ mô hình theo tác tử
 * (`saveAgentModels`, FR-AIC-04; TSK-056) dùng chung với SCR-20.
 */
import { Button, Checkbox, NumberInput, Select, Table, Textarea, TextInput } from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import {
  useAudit,
  useProject,
  useSaveGateConfig,
  useSession,
  useUpdateProject,
  type AuditRecord,
  type GateConfig,
  type Project,
} from '../api/endpoints.js';
import { AgentModelTable } from '../components/AgentModelTable.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, ErrorAlert } from '../components/DataState.js';
import { Badge } from '../components/StatusBadge.js';
import { requiredGates, riskSignRoles } from '../lib/risk.js';

type Risk = Project['riskLevel'];

interface FormValues {
  name: string;
  description: string;
  riskLevel: NonNullable<Risk>;
  /** Vai trò ký của 8 cổng, mỗi ô là tên vai trò cách nhau bằng dấu phẩy. */
  gateRoles: string[];
  /** Cổng bắt buộc (FR-PRJ-10; TSK-158). */
  gateRequired: boolean[];
  maxDataAgeDays: number | string;
}

interface FormErrors {
  name?: string;
  description?: string;
  gateRoles?: Record<number, string>;
  maxDataAgeDays?: string;
}

/** Tách ô vai trò ký thành danh sách tên, bỏ khoảng trắng thừa và ô trống. */
export function splitRoles(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

export function valuesOf(p: Project): FormValues {
  const gates = [...(p.gates ?? [])].sort((a, b) => a.gate - b.gate);
  return {
    name: p.name,
    description: p.description ?? '',
    riskLevel: p.riskLevel ?? 'medium',
    gateRoles: Array.from({ length: 8 }, (_, i) =>
      (gates.find((g) => g.gate === i + 1)?.signRoles ?? []).join(', '),
    ),
    gateRequired: Array.from(
      { length: 8 },
      (_, i) => gates.find((g) => g.gate === i + 1)?.required ?? true,
    ),
    maxDataAgeDays: p.params?.maxDataAgeDays ?? 90,
  };
}

/** Kiểm tại chỗ theo bảng trường của SCR-05 (SRS-00 mục 7.2). */
export function validateSettings(v: FormValues): FormErrors {
  const e: FormErrors = {};
  const name = v.name.trim();
  if (name.length < 1 || name.length > 100) e.name = 'settings.nameError';
  if (v.description.length > 1000) e.description = 'settings.descriptionError';
  const gateErrors: Record<number, string> = {};
  v.gateRoles.forEach((text, i) => {
    const roles = splitRoles(text);
    if (roles.length === 0 || roles.some((r) => r.length > 50))
      gateErrors[i + 1] = 'settings.gateRolesError';
  });
  if (Object.keys(gateErrors).length > 0) e.gateRoles = gateErrors;
  const days = Number(v.maxDataAgeDays);
  if (!Number.isInteger(days) || days < 1 || days > 3650)
    e.maxDataAgeDays = 'settings.maxDataAgeDaysError';
  return e;
}

/**
 * Phần thay đổi so với giá trị đang lưu: thông tin chung và tham số, và cấu hình cổng. Đổi mức rủi ro
 * thì máy chủ áp cấu hình cổng của mức mới cho cổng chưa Đã ký (TSK-158), nên lần lưu đó không gửi
 * cấu hình cổng của biểu mẫu.
 */
export function diffSettings(
  p: Project,
  v: FormValues,
): { patch?: Record<string, unknown>; gates?: GateConfig[] } {
  const before = valuesOf(p);
  const patch: Record<string, unknown> = {};
  if (v.name.trim() !== before.name) patch['name'] = v.name.trim();
  if (v.description !== before.description) patch['description'] = v.description;
  if (v.riskLevel !== before.riskLevel) patch['riskLevel'] = v.riskLevel;
  if (Number(v.maxDataAgeDays) !== before.maxDataAgeDays) {
    patch['params'] = { ...p.params, maxDataAgeDays: Number(v.maxDataAgeDays) };
  }
  const gatesChanged =
    patch['riskLevel'] === undefined &&
    (v.gateRoles.some(
      (text, i) => splitRoles(text).join(',') !== splitRoles(before.gateRoles[i] ?? '').join(','),
    ) ||
      v.gateRequired.some((r, i) => r !== before.gateRequired[i]));
  const gates = gatesChanged
    ? Array.from({ length: 8 }, (_, i) => ({
        gate: i + 1,
        required: v.gateRequired[i] ?? true,
        signRoles: splitRoles(v.gateRoles[i] ?? ''),
      }))
    : undefined;
  return {
    ...(Object.keys(patch).length > 0 ? { patch } : {}),
    ...(gates ? { gates } : {}),
  };
}

/**
 * Xem trước cấu hình cổng khi đổi mức rủi ro trên biểu mẫu: cổng bắt buộc và vai trò ký theo bảng của
 * mức mới (cổng Đã ký giữ cấu hình cũ khi lưu; máy chủ quyết định).
 */
export function riskPreview(v: Pick<FormValues, 'riskLevel' | 'gateRoles'>): {
  required: boolean[];
  roles: string[];
} {
  const req = requiredGates(v.riskLevel);
  return {
    required: Array.from({ length: 8 }, (_, i) => req.includes(i + 1)),
    roles: v.gateRoles.map((_, i) => riskSignRoles(v.riskLevel, i + 1).join(', ')),
  };
}

function AuditTable({ records }: { readonly records: readonly AuditRecord[] }) {
  const { t, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  if (records.length === 0) return <p className="card-b dim">{t('settings.auditEmpty')}</p>;
  const sorted = [...records].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('settings.audit')}>
      <Table className="tbl">
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">{t('settings.colAt')}</Table.Th>
            <Table.Th scope="col">{t('settings.colUser')}</Table.Th>
            <Table.Th scope="col">{t('settings.colAction')}</Table.Th>
            <Table.Th scope="col">{t('settings.colTarget')}</Table.Th>
            <Table.Th scope="col">{t('settings.colResult')}</Table.Th>
            <Table.Th scope="col">{t('settings.colOld')}</Table.Th>
            <Table.Th scope="col">{t('settings.colNew')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {sorted.map((r, i) => (
            <Table.Tr key={`${r.at}-${i}`}>
              <Table.Td className="nowrap">{fmt.format(new Date(r.at))}</Table.Td>
              <Table.Td>{r.userId}</Table.Td>
              <Table.Td>
                {t(`settings.auditAction.${r.action}`, { defaultValue: r.action })}
              </Table.Td>
              <Table.Td className="mono">{r.target}</Table.Td>
              <Table.Td>
                <Badge tone={r.result === 'ok' ? 'green' : 'red'}>
                  {t(`settings.auditResult.${r.result}`)}
                </Badge>
              </Table.Td>
              <Table.Td className="mono">{r.oldValue ?? ''}</Table.Td>
              <Table.Td className="mono">{r.newValue ?? ''}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

function SettingsForm({
  project,
  projectId,
}: {
  readonly project: Project;
  readonly projectId: string;
}) {
  const { t } = useTranslation();
  const update = useUpdateProject(projectId);
  const saveGates = useSaveGateConfig(projectId);
  const [values, setValues] = useState<FormValues>(() => valuesOf(project));
  const [touched, setTouched] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<unknown>(undefined);
  const errors = touched ? validateSettings(values) : {};
  const riskChanged = values.riskLevel !== (project.riskLevel ?? 'medium');
  const preview = riskPreview(values);
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => {
    setSaved(false);
    setValues((s) => ({ ...s, [k]: v }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(undefined);
    if (Object.keys(validateSettings(values)).length > 0) return;
    const { patch, gates } = diffSettings(project, values);
    try {
      if (patch) await update.mutateAsync(patch);
      if (gates) await saveGates.mutateAsync(gates);
      setSaved(true);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <form className="stack" noValidate onSubmit={(e) => void onSubmit(e)} id="settings-form">
      {error !== undefined ? <ErrorAlert error={error} /> : null}
      {saved ? (
        <div className="info" role="status">
          <span>{t('settings.saved')}</span>
        </div>
      ) : null}
      <section className="card">
        <div className="card-h">
          <h2>{t('settings.general')}</h2>
        </div>
        <div className="card-b">
          <div className="form">
            <div className="fgrid">
              <TextInput
                label={t('settings.code')}
                value={project.code}
                readOnly
                variant="filled"
              />
              <TextInput
                label={t('settings.domainPack')}
                value={t(`pack.${project.domainPack}`, { defaultValue: project.domainPack ?? '' })}
                readOnly
                variant="filled"
              />
              <TextInput
                label={t('settings.mainBranch')}
                value={project.mainBranch ?? ''}
                readOnly
                variant="filled"
              />
            </div>
            <div className="fgrid">
              <TextInput
                label={t('settings.name')}
                required
                maxLength={100}
                value={values.name}
                onChange={(e) => set('name', e.currentTarget.value)}
                error={errors.name ? t(errors.name) : undefined}
              />
              <Select
                label={t('settings.riskLevel')}
                description={t('settings.riskLevelHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                required
                allowDeselect={false}
                data={(['low', 'medium', 'high'] as const).map((r) => ({
                  value: r,
                  label: t(`risk.${r}`),
                }))}
                value={values.riskLevel}
                onChange={(v) =>
                  (v === 'low' || v === 'medium' || v === 'high') && set('riskLevel', v)
                }
              />
            </div>
            <Textarea
              label={t('settings.description')}
              autosize
              minRows={2}
              maxLength={1000}
              value={values.description}
              onChange={(e) => set('description', e.currentTarget.value)}
              error={errors.description ? t(errors.description) : undefined}
            />
          </div>
        </div>
      </section>
      <section className="card">
        <div className="card-h">
          <h2>{t('settings.gates')}</h2>
        </div>
        {riskChanged ? (
          <div className="card-b">
            <div className="info" role="status">
              <span>{t('settings.riskPreview', { level: t(`risk.${values.riskLevel}`) })}</span>
            </div>
          </div>
        ) : null}
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('settings.gates')}>
            <Table className="tbl">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">{t('settings.colGate')}</Table.Th>
                  <Table.Th scope="col">{t('settings.colRequired')}</Table.Th>
                  <Table.Th scope="col">{t('settings.colSignRoles')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {values.gateRoles.map((text, i) => (
                  <Table.Tr key={i}>
                    <Table.Td className="nowrap">{t('gate.label', { n: i + 1 })}</Table.Td>
                    <Table.Td>
                      <Checkbox
                        aria-label={t('settings.gateRequired', { n: i + 1 })}
                        label={
                          (riskChanged ? preview.required[i] : values.gateRequired[i])
                            ? t('settings.required')
                            : t('settings.optional')
                        }
                        disabled={riskChanged}
                        checked={
                          (riskChanged ? preview.required[i] : values.gateRequired[i]) ?? true
                        }
                        onChange={(e) => {
                          const next = [...values.gateRequired];
                          next[i] = e.currentTarget.checked;
                          set('gateRequired', next);
                        }}
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        label={t('settings.gateRoles', { n: i + 1 })}
                        required
                        disabled={riskChanged}
                        value={riskChanged ? (preview.roles[i] ?? text) : text}
                        onChange={(e) => {
                          const next = [...values.gateRoles];
                          next[i] = e.currentTarget.value;
                          set('gateRoles', next);
                        }}
                        error={
                          errors.gateRoles?.[i + 1] ? t(errors.gateRoles[i + 1] ?? '') : undefined
                        }
                      />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
        </div>
      </section>
      <section className="card">
        <div className="card-h">
          <h2>{t('settings.params')}</h2>
        </div>
        <div className="card-b">
          <NumberInput
            label={t('settings.maxDataAgeDays')}
            description={t('settings.maxDataAgeDaysHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            required
            min={1}
            max={3650}
            // Không tự kẹp giá trị ngoài khoảng: giữ giá trị người dùng nhập để báo lỗi, không lưu âm thầm
            clampBehavior="none"
            allowDecimal={false}
            value={values.maxDataAgeDays}
            onChange={(v) => set('maxDataAgeDays', v)}
            error={errors.maxDataAgeDays ? t(errors.maxDataAgeDays) : undefined}
          />
        </div>
      </section>
    </form>
  );
}

export function ProjectSettings() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const project = useProject(projectId);
  const audit = useAudit(projectId);
  return (
    <AppShell
      user={session.data?.user}
      project={{ code: projectId, ...(project.data ? { name: project.data.name } : {}) }}
    >
      <Screen scr="SCR-05" state={dataStateOf(project)}>
        <PageHeader
          title={t('settings.title')}
          sub={t('settings.sub')}
          actions={
            project.data ? (
              <Button type="submit" form="settings-form">
                {t('settings.save')}
              </Button>
            ) : undefined
          }
        />
        <DataState query={project}>
          {(p) => <SettingsForm key={projectId} project={p} projectId={projectId} />}
        </DataState>
        {project.data ? <AgentModelTable projectId={projectId} /> : null}
        <section className="card">
          <div className="card-h">
            <h2>{t('settings.audit')}</h2>
            <span className="dim">{t('settings.auditSub')}</span>
          </div>
          <div className="card-b flush">
            <DataState query={audit}>{(records) => <AuditTable records={records} />}</DataState>
          </div>
        </section>
      </Screen>
    </AppShell>
  );
}
