/**
 * SCR-56 Cấu hình công cụ kiểm tra (FR-S5-10, BR-S5-23, BR-S5-24; bảng trường mục 7.2 của SRS-05;
 * TSK-120).
 *
 * Một thẻ cho mỗi loại kiểm tra của TSK (build, unit test, quy chuẩn mã, hợp đồng API, migration, quét
 * mã tĩnh, quét bí mật, quét thư viện phụ thuộc). Lệnh nhập mỗi dòng một tham số (không qua trình thông
 * dịch lệnh); lệnh trống là loại đó chưa cấu hình. Thời gian chờ nhập theo phút (1 đến 240), lưu theo
 * giây. "Lưu cấu hình" thay cả `tools.yaml` trong một commit (`saveToolConfig`); loại Chặn chưa cấu hình
 * hiện cảnh báo, không chặn lưu. "Chạy thử" chạy cấu hình đang soạn của một loại (`testToolConfig`,
 * chạy nền) và hiện kết quả. Dòng `load_test`, `active_scan` (giai đoạn 7) được giữ nguyên khi lưu.
 */
import {
  Alert,
  Autocomplete,
  Badge,
  Button,
  Code,
  Group,
  NumberInput,
  Select,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import type { ApiError, Ok, Schemas } from '../../api/client.js';
import { runEventsUrl, useApi, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { dataStateOf, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { useS4Roles } from '../s4/Prototype.js';
import './s5.css';

export type ToolConfig = Schemas['ToolConfig'];
export type ResultMode = ToolConfig['resultMode'];
export type FindingLevel = NonNullable<ToolConfig['highLevel']>;
export type ToolConfigView = Ok<'getToolConfig'>;
export type ToolRun = Ok<'testToolConfig'>;

/** Loại kiểm tra của TSK, theo thứ tự trên màn hình (mục 7.2 của SRS-05). */
export const TASK_CHECKS = [
  'build',
  'unit_test',
  'lint',
  'api_contract',
  'migration',
  'sast',
  'secrets',
  'dependencies',
] as const;
export type TaskCheck = (typeof TASK_CHECKS)[number];

/** Loại quét: "Mức được coi là cao" bắt buộc (BR-S5-24). */
export const SCAN_CHECKS: readonly TaskCheck[] = ['sast', 'secrets', 'dependencies'];
export const RESULT_MODES: readonly ResultMode[] = ['exit_code', 'sarif', 'junit', 'json_map'];
/**
 * Gợi ý cho ô "Mức được coi là cao" (DEF-P4-048): ô là văn bản, nhập tên mức trong thang của công cụ
 * (SRS-05 SCR-56); gợi ý gồm thang thường gặp của công cụ quét và ba mức SARIF.
 */
export const LEVELS: readonly string[] = [
  'low',
  'medium',
  'high',
  'critical',
  'note',
  'warning',
  'error',
];
/** Tên mức hợp lệ (như lược đồ `tools.yaml` của lõi). */
export const LEVEL_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
export const TIMEOUT_MIN = { min: 1, max: 240, default: 30 } as const;
export const COMMAND_MAX = 500;

const enc = encodeURIComponent;
const s5Path = (id: string) => `/projects/${enc(id)}/s5`;
const toolsKey = (id: string) => ['project', id, 's5', 'tools'] as const;

/** Bản soạn của một loại: các trường dạng chuỗi như trên biểu mẫu. */
export interface ToolDraft {
  readonly checkType: TaskCheck;
  /** Mỗi dòng một tham số. */
  readonly command: string;
  readonly cwd: string;
  readonly minutes: number;
  /** Giây đã lưu; giữ nguyên khi số phút không đổi (giá trị không chia hết cho 60). */
  readonly seconds?: number;
  readonly resultMode: ResultMode;
  readonly reportPath: string;
  readonly highLevel: FindingLevel | '';
  readonly jsonPath: string;
  /** Tệp json-summary của độ phủ (kiểm thử đơn vị; TSK-151). */
  readonly coverageReport: string;
  readonly tool: string;
}

export function blankDraft(checkType: TaskCheck): ToolDraft {
  return {
    checkType,
    command: '',
    cwd: '.',
    minutes: TIMEOUT_MIN.default,
    resultMode: 'exit_code',
    reportPath: '',
    // SRS-05 SCR-56: mặc định trống (DEF-P4-048).
    highLevel: '',
    jsonPath: '',
    coverageReport: '',
    tool: '',
  };
}

/** Bản soạn từ cấu hình đã lưu. */
export function draftOf(t: ToolConfig): ToolDraft {
  return {
    checkType: t.checkType as TaskCheck,
    command: t.command.join('\n'),
    cwd: t.cwd,
    minutes: Math.max(1, Math.round(t.timeoutSeconds / 60)),
    seconds: t.timeoutSeconds,
    resultMode: t.resultMode,
    reportPath: t.reportPath ?? '',
    highLevel: t.highLevel ?? '',
    jsonPath: t.jsonPath ?? '',
    coverageReport: t.coverageReport ?? '',
    tool: t.tool ?? '',
  };
}

/** Tham số của lệnh: mỗi dòng một tham số, bỏ dòng trống. */
export const argsOf = (command: string): string[] =>
  command
    .split(/\r?\n/)
    .map((a) => a.trim())
    .filter((a) => a !== '');

/** Loại đã cấu hình: lệnh có ít nhất một tham số. */
export const configured = (d: ToolDraft) => argsOf(d.command).length > 0;

/** Cấu hình gửi lên từ bản soạn (bỏ trường tùy chọn rỗng; `reportPath`, `jsonPath` theo cách đọc). */
export function configOf(d: ToolDraft): ToolConfig {
  const reportPath = d.resultMode === 'exit_code' ? '' : d.reportPath.trim();
  const jsonPath = d.resultMode === 'json_map' ? d.jsonPath.trim() : '';
  const coverageReport = d.checkType === 'unit_test' ? d.coverageReport.trim() : '';
  const seconds =
    d.seconds !== undefined && Math.max(1, Math.round(d.seconds / 60)) === d.minutes
      ? d.seconds
      : d.minutes * 60;
  return {
    checkType: d.checkType,
    ...(d.tool.trim() !== '' ? { tool: d.tool.trim() } : {}),
    command: argsOf(d.command),
    cwd: d.cwd.trim(),
    timeoutSeconds: seconds,
    resultMode: d.resultMode,
    ...(reportPath !== '' ? { reportPath } : {}),
    ...(d.highLevel !== '' ? { highLevel: d.highLevel.trim() } : {}),
    ...(jsonPath !== '' ? { jsonPath } : {}),
    ...(coverageReport !== '' ? { coverageReport } : {}),
  };
}

/** Lỗi trên biểu mẫu của một loại đã cấu hình, theo trường; không có thì rỗng. */
export function draftProblems(
  d: ToolDraft,
): Partial<Record<'command' | 'cwd' | 'minutes' | 'reportPath' | 'highLevel', string>> {
  if (!configured(d)) return {};
  const out: Partial<Record<'command' | 'cwd' | 'minutes' | 'reportPath' | 'highLevel', string>> =
    {};
  if (argsOf(d.command).join(' ').length > COMMAND_MAX) out.command = 'tooLong';
  const cwd = d.cwd.trim();
  if (cwd === '' || /^([\\/]|[A-Za-z]:)/.test(cwd) || cwd.split(/[\\/]/).includes('..'))
    out.cwd = 'cwd';
  if (!Number.isInteger(d.minutes) || d.minutes < TIMEOUT_MIN.min || d.minutes > TIMEOUT_MIN.max)
    out.minutes = 'minutes';
  if (
    d.resultMode !== 'exit_code' &&
    d.reportPath.trim() === '' &&
    !argsOf(d.command).some((a) => a.includes('{report}'))
  )
    out.reportPath = 'reportPath';
  const level = d.highLevel.trim();
  if (SCAN_CHECKS.includes(d.checkType) && level === '') out.highLevel = 'highLevel';
  else if (level !== '' && !LEVEL_PATTERN.test(level)) out.highLevel = 'highLevelFormat';
  return out;
}

/** Bản soạn của tám loại từ cấu hình; dòng loại khác (`load_test`, `active_scan`) giữ riêng. */
export function draftsOf(tools: readonly ToolConfig[]): {
  drafts: ToolDraft[];
  others: ToolConfig[];
} {
  const byType = new Map(tools.map((t) => [t.checkType, t]));
  return {
    drafts: TASK_CHECKS.map((c) => {
      const t = byType.get(c);
      return t ? draftOf(t) : blankDraft(c);
    }),
    others: tools.filter((t) => !(TASK_CHECKS as readonly string[]).includes(t.checkType)),
  };
}

/** Danh sách lưu: các loại đã cấu hình theo thứ tự màn hình, rồi dòng loại khác. */
export const toolsOf = (drafts: readonly ToolDraft[], others: readonly ToolConfig[]) => [
  ...drafts.filter(configured).map(configOf),
  ...others,
];

export function useToolConfig(id: string): UseQueryResult<ToolConfigView, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: toolsKey(id),
    queryFn: ({ signal }) => api.call('getToolConfig', `${s5Path(id)}/tools`, { signal }),
  });
}

export function useSaveToolConfig(
  id: string,
): UseMutationResult<Ok<'saveToolConfig'>, ApiError, ToolConfig[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tools) =>
      api.call('saveToolConfig', `${s5Path(id)}/tools`, { method: 'PUT', body: { tools } }),
    onSuccess: (res) => qc.setQueryData<ToolConfigView>(toolsKey(id), { ...res, isDefault: false }),
  });
}

export function useTestTool(id: string): UseMutationResult<ToolRun, ApiError, ToolConfig> {
  const api = useApi();
  return useMutation({
    mutationFn: (tool) =>
      api.call('testToolConfig', `${s5Path(id)}/tools/test`, {
        method: 'POST',
        body: { tool },
        timeoutMs: (tool.timeoutSeconds + 60) * 1000,
        job: { events: (runId) => runEventsUrl(id, runId) },
      }),
  });
}

const OUTCOME_COLOR = { pass: 'green', fail: 'red', not_run: 'gray' } as const;

function RunResult({ run }: { readonly run: ToolRun }) {
  const { t } = useTranslation();
  return (
    <div className="stack" data-testid="tool-run" data-outcome={run.outcome}>
      <Group gap="sm">
        <Badge color={OUTCOME_COLOR[run.outcome]} variant="light">
          {t(`s5.tools.outcome.${run.outcome}`)}
        </Badge>
        <Text size="sm">
          {run.tool}
          {run.exitCode !== undefined ? ` · ${t('s5.tools.exitCode')} ${run.exitCode}` : ''} ·{' '}
          {(run.durationMs / 1000).toFixed(1)} s
        </Text>
      </Group>
      {run.outcome === 'not_run' ? (
        <Text size="sm" data-err="ERR-S5-05">
          {t('errors.ERR-S5-05.message')}: {run.reason}
        </Text>
      ) : null}
      {run.findings.length > 0 && run.outcome !== 'not_run' ? (
        <ul className="findings">
          {run.findings.slice(0, 20).map((f, i) => (
            <li key={i}>
              <Badge size="xs" variant="outline">
                {f.level}
              </Badge>{' '}
              {f.location ? <Code>{f.location}</Code> : null} {f.description}
            </li>
          ))}
        </ul>
      ) : null}
      {run.output !== '' ? (
        <pre className="src tool-output" tabIndex={0} aria-label={t('s5.tools.output')}>
          {run.output}
        </pre>
      ) : null}
    </div>
  );
}

function ToolCard({
  draft,
  onChange,
  projectId,
  canEdit,
  showErrors,
}: {
  readonly draft: ToolDraft;
  readonly onChange: (d: ToolDraft) => void;
  readonly projectId: string;
  readonly canEdit: boolean;
  readonly showErrors: boolean;
}) {
  const { t } = useTranslation();
  const test = useTestTool(projectId);
  const c = draft.checkType;
  const id = (f: string) => `tool-${c}-${f}`;
  const problems = showErrors ? draftProblems(draft) : {};
  const isScan = SCAN_CHECKS.includes(c);
  const title = t(`s5.tools.checks.${c}`);
  const set = (patch: Partial<ToolDraft>) => onChange({ ...draft, ...patch });
  return (
    <section className="card" id={`tool-${c}`} data-check={c} aria-label={title}>
      <div className="card-h">
        <h2>{title}</h2>
        {configured(draft) ? (
          <Badge color="green" variant="light">
            {t('s5.tools.configured')}
          </Badge>
        ) : (
          <Badge color="red" variant="light">
            {t('s5.tools.notConfigured')}
          </Badge>
        )}
      </div>
      <div className="card-b">
        <div className="form">
          <div className="fgrid">
            <Textarea
              id={id('command')}
              className="field"
              data-field="Lệnh chạy"
              label={t('s5.tools.command')}
              description={t('s5.tools.commandHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              autosize
              minRows={2}
              spellCheck={false}
              readOnly={!canEdit}
              value={draft.command}
              onChange={(e) => set({ command: e.currentTarget.value })}
              error={
                problems.command ? t('s5.tools.errors.tooLong', { max: COMMAND_MAX }) : undefined
              }
            />
            <TextInput
              id={id('cwd')}
              className="field"
              data-field="Thư mục chạy"
              label={t('s5.tools.cwd')}
              description={t('s5.tools.cwdHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              required
              readOnly={!canEdit}
              value={draft.cwd}
              onChange={(e) => set({ cwd: e.currentTarget.value })}
              error={problems.cwd ? t('s5.tools.errors.cwd') : undefined}
            />
            <NumberInput
              id={id('timeout')}
              className="field"
              data-field="Thời gian chờ"
              label={t('s5.tools.timeout')}
              description={t('s5.tools.timeoutHint', TIMEOUT_MIN)}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              required
              min={TIMEOUT_MIN.min}
              max={TIMEOUT_MIN.max}
              // Không tự kẹp giá trị ngoài khoảng: giữ giá trị người dùng nhập để báo lỗi, không lưu âm thầm
              clampBehavior="none"
              allowDecimal={false}
              readOnly={!canEdit}
              value={draft.minutes}
              onChange={(v) => set({ minutes: typeof v === 'number' ? v : Number(v) || 0 })}
              error={problems.minutes ? t('s5.tools.errors.minutes', TIMEOUT_MIN) : undefined}
            />
            <Select
              id={id('mode')}
              className="field"
              data-field="Cách đọc kết quả"
              label={t('s5.tools.resultMode')}
              required
              allowDeselect={false}
              readOnly={!canEdit}
              data={RESULT_MODES.map((m) => ({ value: m, label: t(`s5.tools.modes.${m}`) }))}
              value={draft.resultMode}
              onChange={(v) => set({ resultMode: (v ?? 'exit_code') as ResultMode })}
            />
            {draft.resultMode !== 'exit_code' ? (
              <TextInput
                id={id('report')}
                className="field"
                data-field="Tệp báo cáo"
                label={t('s5.tools.reportPath')}
                description={t('s5.tools.reportPathHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                readOnly={!canEdit}
                value={draft.reportPath}
                onChange={(e) => set({ reportPath: e.currentTarget.value })}
                error={problems.reportPath ? t('s5.tools.errors.reportPath') : undefined}
              />
            ) : null}
            {draft.checkType === 'unit_test' ? (
              <TextInput
                id={id('coverage')}
                className="field"
                data-field="Tệp tóm tắt độ phủ"
                label={t('s5.tools.coverageReport')}
                description={t('s5.tools.coverageReportHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                readOnly={!canEdit}
                value={draft.coverageReport}
                onChange={(e) => set({ coverageReport: e.currentTarget.value })}
              />
            ) : null}
            {isScan || draft.resultMode === 'sarif' ? (
              <Autocomplete
                id={id('level')}
                className="field"
                data-field='Mức được coi là "cao"'
                label={t('s5.tools.highLevel')}
                description={t('s5.tools.highLevelHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                required={isScan}
                readOnly={!canEdit}
                maxLength={40}
                data={[...LEVELS]}
                value={draft.highLevel}
                onChange={(v) => set({ highLevel: v })}
                error={
                  problems.highLevel === 'highLevelFormat'
                    ? t('s5.tools.errors.highLevelFormat')
                    : problems.highLevel
                      ? t('s5.tools.errors.highLevel')
                      : undefined
                }
              />
            ) : null}
            {draft.resultMode === 'json_map' ? (
              <TextInput
                id={id('json')}
                className="field"
                data-field="Vị trí mảng khác biệt"
                label={t('s5.tools.jsonPath')}
                description={t('s5.tools.jsonPathHint')}
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                readOnly={!canEdit}
                value={draft.jsonPath}
                onChange={(e) => set({ jsonPath: e.currentTarget.value })}
              />
            ) : null}
          </div>
          {canEdit ? (
            <div className="form-actions">
              <Button
                variant="default"
                loading={test.isPending}
                disabled={!configured(draft) || Object.keys(draftProblems(draft)).length > 0}
                onClick={() => test.mutate(configOf(draft))}
              >
                {t('s5.tools.test')}
              </Button>
            </div>
          ) : null}
          {test.isError ? <ErrorAlert error={test.error} /> : null}
          {test.data ? <RunResult run={test.data} /> : null}
        </div>
      </div>
    </section>
  );
}

export function ToolConfigScreen() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useToolConfig(projectId);
  const save = useSaveToolConfig(projectId);
  const [drafts, setDrafts] = useState<ToolDraft[] | undefined>();
  const [others, setOthers] = useState<ToolConfig[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  useEffect(() => {
    if (query.data && drafts === undefined) {
      const d = draftsOf(query.data.tools);
      setDrafts(d.drafts);
      setOthers(d.others);
    }
  }, [query.data, drafts]);
  // Không đọc được vai trò thì không khóa; máy chủ kiểm lại (ERR-PRJ-05).
  const canEdit = useS4Roles(projectId).canEdit !== false;
  const state = dataStateOf(query);
  const view = save.data ? { ...save.data, isDefault: false } : query.data;
  const submit = () => {
    if (!drafts) return;
    setShowErrors(true);
    if (drafts.some((d) => Object.keys(draftProblems(d)).length > 0)) return;
    save.mutate(toolsOf(drafts, others));
  };
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-56" state={state}>
        <PageHeader
          title={t('s5.tools.title')}
          sub={t('s5.tools.sub')}
          actions={
            canEdit ? (
              <Button loading={save.isPending} disabled={!drafts} onClick={submit}>
                {t('s5.tools.save')}
              </Button>
            ) : undefined
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' || (state === 'default' && !drafts) ? <LoadingBlock rows={8} /> : null}
        {save.isError ? <ErrorAlert error={save.error} /> : null}
        {save.isSuccess ? (
          <Alert color="green" variant="light" role="status" data-testid="saved">
            {t('s5.tools.saved')}
          </Alert>
        ) : null}
        {view?.isDefault ? (
          <Alert color="blue" variant="light" data-testid="default-config">
            {t('s5.tools.defaultNote')}
          </Alert>
        ) : null}
        {view && view.missingBlocking.length > 0 ? (
          <Alert color="yellow" variant="light" role="status" title={t('s5.tools.missingTitle')}>
            <span data-testid="missing-blocking">
              {view.missingBlocking.map((c) => t(`s5.tools.checks.${c}`)).join(', ')}
            </span>
          </Alert>
        ) : null}
        {state === 'default' && drafts ? (
          <div className="stack">
            <nav className="tabs" aria-label={t('s5.tools.checkTypes')}>
              {drafts.map((d) => (
                <a key={d.checkType} href={`#tool-${d.checkType}`}>
                  <span>{t(`s5.tools.checks.${d.checkType}`)}</span>
                </a>
              ))}
            </nav>
            {drafts.map((d, i) => (
              <ToolCard
                key={d.checkType}
                draft={d}
                projectId={projectId}
                canEdit={canEdit}
                showErrors={showErrors}
                onChange={(next) => setDrafts(drafts.map((x, j) => (j === i ? next : x)))}
              />
            ))}
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
