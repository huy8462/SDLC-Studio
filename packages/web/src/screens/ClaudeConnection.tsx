/**
 * SCR-20 Kết nối Claude (FR-AIC-01 đến 03; bảng trường mục 7.2 của SRS-00; TSK-027).
 *
 * Chọn cách kết nối (thuê bao hoặc khóa API), nhập khóa API (chỉ nhập, không hiện lại: sau khi lưu
 * chỉ thấy `••••` và 4 ký tự cuối), danh sách mô hình, đơn giá theo mô hình và đơn vị tiền. Máy chủ
 * kiểm tra kết nối trước khi lưu; nút "Kiểm tra" kiểm lại kết nối đã lưu. Với thuê bao, màn hình
 * chỉ hướng dẫn người dùng tự đăng nhập trong Claude Code: SDLC Studio không nhận và không lưu
 * thông tin đăng nhập. Trường 5 chọn mô hình cho từng tác tử (FR-AIC-04; TSK-056) nằm ở thẻ
 * `AgentModelTable`, lưu vào dự án đang mở.
 */
import {
  Button,
  Code,
  Group,
  PasswordInput,
  Radio,
  Table,
  TagsInput,
  TextInput,
} from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { ApiError } from '../api/client.js';
import {
  useConnection,
  useSaveConnection,
  useSession,
  useTestConnection,
  type ClaudeConnection as Connection,
  type ConnectionTestResult,
  type SaveConnectionBody,
} from '../api/endpoints.js';
import { AgentModelTable } from '../components/AgentModelTable.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, ErrorAlert } from '../components/DataState.js';
import { Badge } from '../components/StatusBadge.js';

type Mode = Connection['mode'];
type Outcome = ConnectionTestResult['outcome'];

/** Mã lỗi mà mỗi kết quả kiểm tra không đạt tương ứng (mục 5.7 của DDD-00). */
export const OUTCOME_ERROR: Readonly<Record<Exclude<Outcome, 'ok'>, string>> = {
  claude_code_missing: 'ERR-AIC-01',
  auth_failed: 'ERR-AIC-02',
  quota_exceeded: 'ERR-AIC-03',
  unreachable: 'ERR-AIC-05',
};

/** Gợi ý tên mô hình; người dùng gõ được tên khác. */
export const MODEL_SUGGESTIONS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];

const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._\-[\]]{0,99}$/;
const PRICE_RE = /^[0-9]{1,9}(\.[0-9]{1,4})?$/;
export const API_KEY_MIN = 20;
export const API_KEY_MAX = 512;

export interface ConnectionForm {
  mode: Mode | '';
  apiKey: string;
  models: string[];
  /** Đơn giá theo mô hình: [vào, ra], chuỗi số thập phân. */
  prices: Record<string, [string, string]>;
  currency: string;
}

export interface ConnectionErrors {
  mode?: string;
  apiKey?: string;
  models?: string;
  prices?: Record<string, string>;
  currency?: string;
}

export function formOf(c: Connection | null): ConnectionForm {
  const prices: Record<string, [string, string]> = {};
  for (const p of c?.prices ?? []) prices[p.model] = [p.inputPerMTok, p.outputPerMTok];
  return {
    mode: c?.mode ?? '',
    apiKey: '',
    models: [...(c?.models ?? [])],
    prices,
    currency: c?.currency ?? 'USD',
  };
}

/** Kiểm tại chỗ theo bảng trường của SCR-20. `savedKey`: đã có khóa API lưu từ trước. */
export function validateConnection(v: ConnectionForm, savedKey: boolean): ConnectionErrors {
  const e: ConnectionErrors = {};
  if (v.mode === '') e.mode = 'connection.modeError';
  const key = v.apiKey.trim();
  if (v.mode === 'api_key') {
    if (key === '' && !savedKey) e.apiKey = 'connection.apiKeyRequired';
    else if (key !== '' && (key.length < API_KEY_MIN || key.length > API_KEY_MAX || /\s/.test(key)))
      e.apiKey = 'connection.apiKeyError';
  }
  if (v.models.length === 0 || v.models.some((m) => !MODEL_RE.test(m)))
    e.models = 'connection.modelsError';
  if (v.mode === 'api_key') {
    const priceErrors: Record<string, string> = {};
    for (const m of v.models) {
      const [input = '', output = ''] = v.prices[m] ?? [];
      const filled = [input.trim(), output.trim()].filter((x) => x !== '');
      if (filled.length === 0) continue;
      if (filled.length === 1 || !filled.every((x) => PRICE_RE.test(x)))
        priceErrors[m] = 'connection.priceError';
    }
    if (Object.keys(priceErrors).length > 0) e.prices = priceErrors;
  }
  if (!/^[A-Z]{3}$/.test(v.currency.trim().toUpperCase())) e.currency = 'connection.currencyError';
  return e;
}

/** Thân của `saveConnection`. Khóa bỏ trống thì không gửi: máy chủ giữ khóa đã lưu. */
export function bodyOf(v: ConnectionForm): SaveConnectionBody {
  const mode = v.mode === '' ? 'subscription' : v.mode;
  const key = v.apiKey.trim();
  const prices =
    mode === 'api_key'
      ? v.models
          .map((model) => {
            const [input = '', output = ''] = v.prices[model] ?? [];
            return { model, inputPerMTok: input.trim(), outputPerMTok: output.trim() };
          })
          .filter((p) => p.inputPerMTok !== '' && p.outputPerMTok !== '')
      : [];
  return {
    mode,
    models: v.models,
    currency: v.currency.trim().toUpperCase(),
    ...(mode === 'api_key' && key !== '' ? { apiKey: key } : {}),
    ...(prices.length > 0 ? { prices } : {}),
  };
}

function TestStatus({ test }: { readonly test: ConnectionTestResult | undefined }) {
  const { t, i18n } = useTranslation();
  if (test === undefined) return <Badge tone="gray">{t('connection.notTested')}</Badge>;
  const fmt = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  return (
    <Group gap="xs" wrap="wrap">
      <Badge tone={test.outcome === 'ok' ? 'green' : 'red'}>
        {t(`connection.outcome.${test.outcome}`)}
      </Badge>
      <span className="dim">{t('connection.lastTest', { at: fmt.format(new Date(test.at)) })}</span>
    </Group>
  );
}

/** Kết quả kiểm tra: thành công, hoặc thông báo của mã lỗi tương ứng. */
export function TestResult({ result }: { readonly result: ConnectionTestResult }) {
  const { t } = useTranslation();
  if (result.outcome === 'ok') {
    return (
      <div className="info" role="status" data-testid="test-ok">
        <span>{t('connection.testOk')}</span>
      </div>
    );
  }
  return <ErrorAlert error={new ApiError(OUTCOME_ERROR[result.outcome], 200)} />;
}

function ConnectionFormView({ saved }: { readonly saved: Connection | null }) {
  const { t } = useTranslation();
  const save = useSaveConnection();
  const test = useTestConnection();
  const [values, setValues] = useState<ConnectionForm>(() => formOf(saved));
  const [touched, setTouched] = useState(false);
  const [notice, setNotice] = useState<'saved' | undefined>(undefined);
  const [result, setResult] = useState<ConnectionTestResult | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const savedKey = saved?.mode === 'api_key' && saved.last4 !== undefined;
  const errors = touched ? validateConnection(values, savedKey) : {};
  const busy = save.isPending || test.isPending;
  const set = <K extends keyof ConnectionForm>(k: K, v: ConnectionForm[K]) => {
    setNotice(undefined);
    setValues((s) => ({ ...s, [k]: v }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(undefined);
    setResult(undefined);
    setNotice(undefined);
    if (Object.keys(validateConnection(values, savedKey)).length > 0) return;
    try {
      await save.mutateAsync(bodyOf(values));
      setValues((s) => ({ ...s, apiKey: '' }));
      setTouched(false);
      setNotice('saved');
    } catch (err) {
      setError(err);
    }
  };

  const onTest = async () => {
    setError(undefined);
    setResult(undefined);
    setNotice(undefined);
    try {
      setResult(await test.mutateAsync());
    } catch (err) {
      setError(err);
    }
  };

  const setPrice = (model: string, i: 0 | 1, value: string) => {
    const current = values.prices[model] ?? ['', ''];
    const next: [string, string] = i === 0 ? [value, current[1]] : [current[0], value];
    set('prices', { ...values.prices, [model]: next });
  };

  return (
    <form className="stack" noValidate onSubmit={(e) => void onSubmit(e)} id="connection-form">
      {busy ? (
        <div className="info" role="status">
          <span>{t('connection.checking')}</span>
        </div>
      ) : null}
      {error !== undefined ? <ErrorAlert error={error} /> : null}
      {result !== undefined ? <TestResult result={result} /> : null}
      {notice === 'saved' ? (
        <div className="info" role="status" data-testid="saved">
          <span>{t('connection.saved')}</span>
        </div>
      ) : null}
      <section className="card">
        <div className="card-h">
          <h2>{t('connection.modeTitle')}</h2>
        </div>
        <div className="card-b">
          <div className="form">
            <Radio.Group
              label={t('connection.mode')}
              required
              value={values.mode}
              onChange={(v) => (v === 'api_key' || v === 'subscription') && set('mode', v)}
              error={errors.mode ? t(errors.mode) : undefined}
            >
              <Group gap="lg" mt={4}>
                <Radio value="subscription" label={t('connection.subscription')} />
                <Radio value="api_key" label={t('connection.apiKeyMode')} />
              </Group>
            </Radio.Group>
            {values.mode === 'api_key' ? (
              <PasswordInput
                label={t('connection.apiKey')}
                required={!savedKey}
                autoComplete="off"
                description={
                  savedKey
                    ? t('connection.apiKeySavedHint', { tail: `••••${saved?.last4 ?? ''}` })
                    : t('connection.apiKeyHint')
                }
                inputWrapperOrder={['label', 'input', 'description', 'error']}
                value={values.apiKey}
                onChange={(e) => set('apiKey', e.currentTarget.value)}
                error={errors.apiKey ? t(errors.apiKey) : undefined}
              />
            ) : null}
            {savedKey && values.mode === 'api_key' ? (
              <p className="mono" data-testid="key-tail">
                {t('connection.savedKey')}: ••••{saved?.last4}
              </p>
            ) : null}
            {values.mode === 'subscription' ? (
              <div className="stack tight">
                <h3>{t('connection.loginStatus')}</h3>
                <TestStatus test={saved?.mode === 'subscription' ? saved.lastTest : undefined} />
                <p className="dim">
                  {t('connection.loginHint')} <Code>claude</Code> <Code>/login</Code>
                </p>
              </div>
            ) : null}
            {values.mode === 'api_key' && saved?.mode === 'api_key' ? (
              <TestStatus test={saved.lastTest} />
            ) : null}
            <Group gap="sm">
              <Button
                variant="default"
                onClick={() => void onTest()}
                disabled={saved === null || busy}
                loading={test.isPending}
              >
                {t('connection.test')}
              </Button>
              {saved?.claudeCodeVersion ? (
                <span className="dim">
                  {t('connection.claudeVersion', { version: saved.claudeCodeVersion })}
                </span>
              ) : null}
            </Group>
          </div>
        </div>
      </section>
      <section className="card">
        <div className="card-h">
          <h2>{t('connection.modelsTitle')}</h2>
        </div>
        <div className="card-b">
          <TagsInput
            label={t('connection.models')}
            description={t('connection.modelsHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            required
            data={MODEL_SUGGESTIONS}
            value={values.models}
            onChange={(v) => set('models', v)}
            splitChars={[',', ' ']}
            clearable
            error={errors.models ? t(errors.models) : undefined}
          />
        </div>
      </section>
      {values.mode === 'api_key' ? (
        <section className="card">
          <div className="card-h">
            <h2>{t('connection.pricesTitle')}</h2>
            <span className="dim">{t('connection.pricesSub')}</span>
          </div>
          <div className="card-b flush">
            <div
              className="tbl-wrap"
              tabIndex={0}
              role="region"
              aria-label={t('connection.pricesTitle')}
            >
              <Table className="tbl">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th scope="col">{t('connection.colModel')}</Table.Th>
                    <Table.Th scope="col">{t('connection.colInput')}</Table.Th>
                    <Table.Th scope="col">{t('connection.colOutput')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {values.models.map((m) => (
                    <Table.Tr key={m}>
                      <Table.Td className="mono">{m}</Table.Td>
                      <Table.Td>
                        <TextInput
                          label={t('connection.priceIn', { model: m })}
                          inputMode="decimal"
                          value={values.prices[m]?.[0] ?? ''}
                          onChange={(e) => setPrice(m, 0, e.currentTarget.value)}
                          error={errors.prices?.[m] ? t(errors.prices[m] ?? '') : undefined}
                        />
                      </Table.Td>
                      <Table.Td>
                        <TextInput
                          label={t('connection.priceOut', { model: m })}
                          inputMode="decimal"
                          value={values.prices[m]?.[1] ?? ''}
                          onChange={(e) => setPrice(m, 1, e.currentTarget.value)}
                        />
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </div>
          </div>
          <div className="card-b">
            <TextInput
              label={t('connection.currency')}
              maxLength={3}
              value={values.currency}
              onChange={(e) => set('currency', e.currentTarget.value)}
              error={errors.currency ? t(errors.currency) : undefined}
            />
          </div>
        </section>
      ) : null}
    </form>
  );
}

export function ClaudeConnection() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const connection = useConnection();
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-20" state={dataStateOf(connection, (c) => c === null)}>
        <PageHeader
          title={t('connection.title')}
          sub={t('connection.sub')}
          actions={
            connection.data !== undefined ? (
              <Button type="submit" form="connection-form">
                {t('connection.save')}
              </Button>
            ) : undefined
          }
        />
        <DataState query={connection}>{(c) => <ConnectionFormView saved={c} />}</DataState>
        {connection.data && projectId !== '' ? <AgentModelTable projectId={projectId} /> : null}
      </Screen>
    </AppShell>
  );
}
