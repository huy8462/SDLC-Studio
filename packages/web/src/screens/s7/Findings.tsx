/**
 * SCR-69 Phát hiện bảo mật (FR-S7-07 đến FR-S7-09, FR-S7-15 đến FR-S7-17, FR-S7-20; mục 5.3, 5.4 của
 * DDD-07; TSK-168). Mọi quyền xem.
 *
 * - "Chạy quét" (`requestScan`) và "Nhập báo cáo" (`importPentestReport`, multipart `file` và `meta`
 *   JSON `{build}`): người ký giữ vai trò An toàn thông tin của cổng 7. Lần bị từ chối (ERR-S7-01 đến
 *   04, ERR-S7-06) vẫn được máy chủ ghi, nên danh sách lần quét được làm mới cả khi lỗi.
 * - Bảng phát hiện lọc theo trạng thái và mức; "Tạo DEF" mở biểu mẫu SCR-62 với nguồn bảo mật điền sẵn;
 *   "Đổi trạng thái" theo sơ đồ trạng thái ở mục 4; chấp nhận rủi ro cần lý do và vai trò An toàn
 *   thông tin.
 * - Lịch sử lần quét và lần từ chối kèm lý do từ chối (thông báo của mã ERR) và địa chỉ đã phân giải.
 */
import { Button, NativeSelect, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useChangeFindingStatus,
  useEnvironments,
  useFindings,
  useImportPentestReport,
  usePermits,
  useRequestScan,
  useScans,
  type FindingFilter,
  type FindingLevel,
  type FindingStatus,
  type ScanRun,
  type SecurityFinding,
} from '../../api/s7.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { RoleNotice } from '../s6/TestPlan.js';
import {
  BUILD,
  dateTimeText,
  FINDING_LEVELS,
  FINDING_STATUS_TONE,
  FINDING_STATUSES,
  findingCode,
  isOpenSevere,
  LEVEL_TONE,
  nextStatuses,
  s7Link,
  securityDefectHref,
  type FindingTarget,
} from './golive-text.js';
import { FilePicker, useS7Roles } from './GoLiveParts.js';

/** Công cụ quét chủ động đã hỗ trợ (API-12: OWASP ZAP, mục 9 của DDD-07). */
const SCAN_TOOLS = [{ value: 'zap', label: 'OWASP ZAP' }] as const;
/** Báo cáo pentest ngoài: SARIF 2.1.0 hoặc CSV (API-13); tối đa 20 MB. */
const REPORT_ACCEPT = '.sarif,.json,.csv';
const MAX_REPORT = 20 * 1024 * 1024;

const OUTCOME_TONE: Readonly<Record<ScanRun['outcome'], Tone>> = {
  completed: 'green',
  stopped_at_deadline: 'yellow',
  failed: 'red',
  refused: 'red',
};

/** Thẻ "Chạy quét": địa chỉ đích, công cụ, bản build; nhập báo cáo pentest bên ngoài. */
function ScanCard({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const permits = usePermits(projectId);
  const envs = useEnvironments(projectId);
  const scan = useRequestScan(projectId);
  const imp = useImportPentestReport(projectId);
  const [address, setAddress] = useState('');
  const [tool, setTool] = useState<string>(SCAN_TOOLS[0].value);
  const [build, setBuild] = useState('');
  const [file, setFile] = useState<File | undefined>(undefined);
  const [tried, setTried] = useState<'scan' | 'import' | undefined>(undefined);
  const suggestions = [
    ...new Set([
      ...(permits.data ?? []).flatMap((p) => p.addresses),
      ...(envs.data ?? []).flatMap((e) => {
        if (!e.address) return [];
        try {
          return [new URL(e.address).hostname];
        } catch {
          return [];
        }
      }),
    ]),
  ];
  const buildOk = BUILD.test(build.trim());
  const addressOk = address.trim() !== '';
  const fileError =
    file === undefined
      ? t('s7.findings.fileRequired')
      : file.size > MAX_REPORT
        ? t('s7.findings.fileTooLarge')
        : undefined;
  const busy = scan.isPending || imp.isPending;
  return (
    <section className="card" aria-labelledby="scan-h">
      <div className="card-h">
        <h2 id="scan-h">{t('s7.findings.scanTitle')}</h2>
      </div>
      <div className="card-b stack">
        <div className="row wrap">
          <TextInput
            className="field"
            label={t('s7.findings.address')}
            description={t('s7.findings.addressHint')}
            withAsterisk
            list="scan-address-list"
            value={address}
            error={tried === 'scan' && !addressOk ? t('s7.findings.addressRequired') : undefined}
            onChange={(e) => setAddress(e.currentTarget.value)}
          />
          <datalist id="scan-address-list">
            {suggestions.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
          <NativeSelect
            className="field"
            label={t('s7.findings.tool')}
            value={tool}
            data={SCAN_TOOLS.map((x) => ({ value: x.value, label: x.label }))}
            onChange={(e) => setTool(e.currentTarget.value)}
          />
          <TextInput
            className="field"
            label={t('s7.perf.build')}
            description={t('s7.perf.buildHint')}
            withAsterisk
            value={build}
            error={tried !== undefined && !buildOk ? t('s7.perf.buildError') : undefined}
            onChange={(e) => setBuild(e.currentTarget.value)}
          />
        </div>
        <FilePicker
          label={t('s7.findings.report')}
          hint={t('s7.findings.reportHint')}
          accept={REPORT_ACCEPT}
          file={file}
          onFile={setFile}
          error={tried === 'import' ? fileError : undefined}
        />
        <div className="row wrap">
          <Button
            loading={scan.isPending}
            disabled={busy}
            onClick={() => {
              setTried('scan');
              imp.reset();
              if (!addressOk || !buildOk) return;
              scan.mutate({ address: address.trim(), tool, build: build.trim() });
            }}
          >
            {t('s7.findings.runScan')}
          </Button>
          <Button
            variant="default"
            loading={imp.isPending}
            disabled={busy}
            onClick={() => {
              setTried('import');
              scan.reset();
              if (file === undefined || fileError !== undefined || !buildOk) return;
              imp.mutate({ file, build: build.trim() }, { onSuccess: () => setFile(undefined) });
            }}
          >
            {t('s7.findings.import')}
          </Button>
        </div>
        {scan.isPending ? (
          <p className="muted" role="status">
            {t('s7.findings.scanning')}
          </p>
        ) : null}
        {scan.isError ? <ErrorAlert error={scan.error} /> : null}
        {scan.isSuccess ? (
          <div className="alert t-green" role="status">
            {t('s7.findings.scanDone', {
              id: scan.data.id,
              outcome: t(`s7.findings.outcome.${scan.data.outcome}`),
            })}
          </div>
        ) : null}
        {imp.isError ? <ErrorAlert error={imp.error} /> : null}
        {imp.isSuccess ? (
          <div className="alert t-green" role="status" data-testid="import-result">
            {t('s7.findings.imported', { n: imp.data.findings.length, m: imp.data.skippedRows })}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Biểu mẫu "Đổi trạng thái" của một phát hiện. */
function StatusForm({
  projectId,
  finding,
  canAccept,
  onClose,
}: {
  readonly projectId: string;
  readonly finding: SecurityFinding;
  readonly canAccept: boolean;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const change = useChangeFindingStatus(projectId);
  const options = nextStatuses(finding.status).filter((s) => s !== 'risk_accepted' || canAccept);
  const [to, setTo] = useState<FindingTarget | undefined>(options[0]);
  const [def, setDef] = useState(finding.def ?? '');
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const code = findingCode(finding.id);
  const reasonMissing = to === 'risk_accepted' && reason.trim() === '';
  const defBad = to === 'in_progress' && def.trim() !== '' && !/^DEF-[A-Z0-9-]+$/i.test(def.trim());
  return (
    <section className="card" aria-labelledby="finding-status-h">
      <div className="card-h">
        <h2 id="finding-status-h">{t('s7.findings.statusTitle', { code })}</h2>
      </div>
      <div className="card-b">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (to === undefined || reasonMissing || defBad) return;
            change.mutate(
              {
                findingId: finding.id,
                to,
                ...(to === 'risk_accepted' ? { acceptReason: reason.trim() } : {}),
                ...(to === 'in_progress' && def.trim() !== '' ? { def: def.trim() } : {}),
              },
              { onSuccess: onClose },
            );
          }}
        >
          <p>{finding.description}</p>
          {options.length === 0 ? (
            <p className="muted">{t('s7.findings.noTransition')}</p>
          ) : (
            <NativeSelect
              className="field"
              label={t('s7.findings.to')}
              value={to ?? ''}
              data={options.map((s) => ({ value: s, label: t(`s7.findings.status.${s}`) }))}
              onChange={(e) => setTo(e.currentTarget.value as FindingTarget)}
            />
          )}
          {to === 'in_progress' ? (
            <TextInput
              className="field"
              label={t('s7.findings.def')}
              description={t('s7.findings.defHint')}
              placeholder="DEF-0031"
              value={def}
              error={tried && defBad ? t('s7.findings.defError') : undefined}
              onChange={(e) => setDef(e.currentTarget.value)}
            />
          ) : null}
          {to === 'risk_accepted' ? (
            <Textarea
              className="field"
              label={t('s7.findings.acceptReason')}
              description={t('s7.findings.acceptReasonHint')}
              withAsterisk
              maxLength={5000}
              autosize
              minRows={2}
              value={reason}
              error={tried && reasonMissing ? t('s7.findings.acceptReasonRequired') : undefined}
              onChange={(e) => setReason(e.currentTarget.value)}
            />
          ) : null}
          <div className="row">
            <Button type="submit" loading={change.isPending} disabled={options.length === 0}>
              {t('s7.findings.saveStatus')}
            </Button>
            <Button variant="default" onClick={onClose}>
              {t('s7.env.cancel')}
            </Button>
          </div>
          {change.isError ? <ErrorAlert error={change.error} /> : null}
        </form>
      </div>
    </section>
  );
}

function ScanTable({ scans }: { readonly scans: readonly ScanRun[] }) {
  const { t, i18n } = useTranslation();
  const sorted = [...scans].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  return (
    <table className="tbl" data-testid="scans">
      <caption>{t('s7.findings.scansCaption', { n: scans.length })}</caption>
      <thead>
        <tr>
          <th scope="col">{t('s7.findings.at')}</th>
          <th scope="col">{t('s7.findings.address')}</th>
          <th scope="col">{t('s7.findings.tool')}</th>
          <th scope="col">{t('s7.perf.buildCol')}</th>
          <th scope="col">{t('s7.findings.outcomeCol')}</th>
          <th scope="col">{t('s7.findings.resolved')}</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((s) => (
          <tr key={s.id} data-scan={s.id}>
            <td>{dateTimeText(s.requestedAt, i18n.language)}</td>
            <td className="mono">{s.address}</td>
            <td>{SCAN_TOOLS.find((x) => x.value === s.tool)?.label ?? s.tool}</td>
            <td className="mono">{s.build ?? '—'}</td>
            <td>
              <Badge tone={OUTCOME_TONE[s.outcome]}>{t(`s7.findings.outcome.${s.outcome}`)}</Badge>
              {s.outcome === 'refused' && s.refusalCode ? (
                <span className="dim" data-refusal={s.refusalCode}>
                  {' '}
                  {t(`errors.${s.refusalCode}.message`, { defaultValue: s.refusalCode })} (
                  <span className="mono">{s.refusalCode}</span>)
                </span>
              ) : null}
            </td>
            <td className="mono">
              {s.resolvedAddresses && s.resolvedAddresses.length > 0
                ? s.resolvedAddresses.join(', ')
                : '—'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Findings() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const roles = useS7Roles(projectId);
  const [filter, setFilter] = useState<FindingFilter>({});
  const all = useFindings(projectId, {});
  const findings = useFindings(projectId, filter);
  const scans = useScans(projectId);
  const [changing, setChanging] = useState<SecurityFinding | null>(null);
  const error = all.error ?? scans.error;
  const state = error
    ? 'error'
    : all.data === undefined || scans.data === undefined
      ? 'loading'
      : all.data.length === 0 && scans.data.length === 0
        ? 'empty'
        : 'default';
  const canChange = roles.canEdit !== false || roles.canSecurity !== false;
  const severe = (all.data ?? []).filter(isOpenSevere).length;
  const refused = (scans.data ?? []).filter((s) => s.outcome === 'refused').length;
  const rows = findings.data ?? [];
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-69" state={state}>
        <PageHeader
          title={t('s7.findings.title')}
          sub={t('s7.findings.sub')}
          actions={
            <Button component={Link} variant="default" to={s7Link(projectId, 'permits')}>
              {t('s7.findings.toPermits')}
            </Button>
          }
        />
        {roles.canSecurity === false ? (
          <RoleNotice held={roles.held} needs={roles.securityNeeds} />
        ) : null}
        {state === 'error' ? (
          <ErrorAlert
            error={error}
            onRetry={() => {
              void all.refetch();
              void scans.refetch();
            }}
          />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={4} /> : null}
        {(state === 'default' || state === 'empty') && roles.canSecurity !== false ? (
          <ScanCard projectId={projectId} />
        ) : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s7.findings.emptyTitle')}
            action={
              <Button component={Link} variant="default" to={s7Link(projectId, 'permits')}>
                {t('s7.findings.openPermits')}
              </Button>
            }
          >
            {t('s7.findings.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="grid">
              <div className="stat" data-testid="stat-severe">
                <span className="l">{t('s7.findings.statSevere')}</span>
                <span className="v">{severe}</span>
              </div>
              <div className="stat" data-testid="stat-scans">
                <span className="l">{t('s7.findings.statScans')}</span>
                <span className="v">{scans.data?.length ?? 0}</span>
              </div>
              <div className="stat" data-testid="stat-refused">
                <span className="l">{t('s7.findings.statRefused')}</span>
                <span className="v">{refused}</span>
              </div>
            </div>
            <section className="card" aria-labelledby="findings-h">
              <div className="card-h">
                <h2 id="findings-h">{t('s7.findings.list')}</h2>
              </div>
              <div className="card-b stack">
                <div className="row wrap">
                  <NativeSelect
                    className="field"
                    label={t('s7.findings.statusFilter')}
                    value={filter.status ?? ''}
                    data={[
                      { value: '', label: t('s7.findings.all') },
                      ...FINDING_STATUSES.map((s) => ({
                        value: s,
                        label: t(`s7.findings.status.${s}`),
                      })),
                    ]}
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      setFilter((f) => ({
                        ...f,
                        status: v === '' ? undefined : (v as FindingStatus),
                      }));
                    }}
                  />
                  <NativeSelect
                    className="field"
                    label={t('s7.findings.levelFilter')}
                    value={filter.severity ?? ''}
                    data={[
                      { value: '', label: t('s7.findings.all') },
                      ...FINDING_LEVELS.map((l) => ({
                        value: l,
                        label: t(`s7.findings.level.${l}`),
                      })),
                    ]}
                    onChange={(e) => {
                      const v = e.currentTarget.value;
                      setFilter((f) => ({
                        ...f,
                        severity: v === '' ? undefined : (v as FindingLevel),
                      }));
                    }}
                  />
                </div>
                {findings.isError ? (
                  <ErrorAlert error={findings.error} onRetry={findings.refetch} />
                ) : findings.data === undefined ? (
                  <LoadingBlock rows={3} />
                ) : rows.length === 0 ? (
                  <p className="muted" data-testid="findings-none">
                    {t('s7.findings.noMatch')}
                  </p>
                ) : (
                  <table className="tbl" data-testid="findings">
                    <caption>{t('s7.findings.caption', { n: rows.length })}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('s7.findings.code')}</th>
                        <th scope="col">{t('s7.findings.finding')}</th>
                        <th scope="col">{t('s7.findings.levelCol')}</th>
                        <th scope="col">{t('s7.findings.statusCol')}</th>
                        <th scope="col">{t('s7.findings.source')}</th>
                        <th scope="col">{t('s7.perf.buildCol')}</th>
                        <th scope="col">{t('s7.findings.def')}</th>
                        <th scope="col">{t('s7.perf.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((f) => {
                        const code = findingCode(f.id);
                        const open = f.status === 'new' || f.status === 'in_progress';
                        return (
                          <tr key={f.id} data-finding={f.id}>
                            <td className="mono">{code}</td>
                            <td>
                              <div>{f.description}</div>
                              <div className="dim mono">{f.location}</div>
                              {f.status === 'risk_accepted' && f.acceptReason ? (
                                <div className="dim">
                                  {t('s7.findings.acceptedBy', {
                                    who: f.acceptedBy ?? '—',
                                    reason: f.acceptReason,
                                  })}
                                </div>
                              ) : null}
                            </td>
                            <td>
                              <Badge tone={LEVEL_TONE[f.level]}>
                                {t(`s7.findings.level.${f.level}`)}
                              </Badge>
                            </td>
                            <td>
                              <Badge tone={FINDING_STATUS_TONE[f.status]}>
                                {t(`s7.findings.status.${f.status}`)}
                              </Badge>
                            </td>
                            <td>{t(`s7.findings.sourceOf.${f.source}`)}</td>
                            <td className="mono">{f.build}</td>
                            <td className="mono">
                              {f.def ? (
                                <Link
                                  to={`/p/${encodeURIComponent(projectId)}/stage/6/defects/${encodeURIComponent(f.def)}`}
                                >
                                  {f.def}
                                </Link>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td>
                              <div className="row">
                                {open && !f.def ? (
                                  <Link
                                    to={securityDefectHref(projectId, f)}
                                    aria-label={t('s7.findings.defNamed', { code })}
                                  >
                                    {t('s7.perf.createDef')}
                                  </Link>
                                ) : null}
                                {nextStatuses(f.status).length > 0 && canChange ? (
                                  <Button
                                    variant="subtle"
                                    size="compact-sm"
                                    aria-label={t('s7.findings.changeNamed', { code })}
                                    disabled={changing !== null}
                                    onClick={() => setChanging(f)}
                                  >
                                    {t('s7.findings.change')}
                                  </Button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
            {changing ? (
              <StatusForm
                key={changing.id}
                projectId={projectId}
                finding={changing}
                canAccept={roles.canSecurity !== false}
                onClose={() => setChanging(null)}
              />
            ) : null}
            <section className="card" aria-labelledby="scans-h">
              <div className="card-h">
                <h2 id="scans-h">{t('s7.findings.scansTitle')}</h2>
              </div>
              <div className="card-b">
                {(scans.data ?? []).length === 0 ? (
                  <p className="muted">{t('s7.findings.noScans')}</p>
                ) : (
                  <ScanTable scans={scans.data ?? []} />
                )}
              </div>
            </section>
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
