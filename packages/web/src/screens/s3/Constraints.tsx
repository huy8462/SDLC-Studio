/**
 * SCR-39 Ràng buộc kỹ thuật (FR-S3-01, BR-S3-06; bảng trường mục 7.2 của SRS-03; TSK-095).
 *
 * Danh sách đọc bằng `listConstraints`; mỗi lần thêm hoặc xóa một dòng lưu cả danh sách
 * (`saveConstraints`, một commit của `docs/TSD/_data/constraints.yaml`). Biểu mẫu: "Loại" chọn một
 * (mặc định Bắt buộc dùng), "Tên công nghệ hoặc hạ tầng" 1 đến 100 ký tự, "Phiên bản" tối đa 50 ký
 * tự, "Ghi chú" tối đa 500 ký tự. Một tên vừa "Bắt buộc dùng" vừa "Không được dùng" là ERR-S3-02: giao
 * diện kiểm trước khi gửi (so tên như mục 5.1 của DDD-03: bỏ khoảng trắng thừa, không phân biệt hoa
 * thường) và máy chủ kiểm lại. Danh sách rỗng là hợp lệ: nút "Xác nhận không có ràng buộc" lưu danh
 * sách rỗng để tác tử kiến trúc chạy được.
 *
 * Tệp này cũng giữ phần dùng chung của SCR-39 đến SCR-41: móc gọi điểm cuối giai đoạn 3 và hộp báo lỗi
 * ERR-S3 (thông báo và cách xử lý ở khóa `errors.ERR-S3-nn`, trùng bảng thông báo của lõi).
 */
import { Alert, Button, Code, Group, Radio, Text, TextInput } from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { ApiError, type Ok, type Schemas } from '../../api/client.js';
import { useApi, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import {
  dataStateOf,
  EmptyState,
  ErrorAlert,
  errorCodeOf,
  LoadingBlock,
} from '../../components/DataState.js';

export type TechConstraint = Schemas['TechConstraint'];
export type ConstraintKind = TechConstraint['kind'];
export type ArchOption = Schemas['ArchOption'];
export type NfrRating = Schemas['NfrRating'];

export const CONSTRAINT_KINDS: readonly ConstraintKind[] = [
  'must_use',
  'must_not_use',
  'available',
];
export const NAME_MAX = 100;
export const VERSION_MAX = 50;
export const NOTE_MAX = 500;

const enc = encodeURIComponent;
export const s3Path = (id: string) => `/projects/${enc(id)}/s3`;

/** Khóa bộ đệm của SCR-39 đến SCR-41. */
export const s3aKeys = {
  constraints: (id: string) => ['project', id, 's3', 'constraints'] as const,
  options: (id: string) => ['project', id, 's3', 'options'] as const,
  nfrs: (id: string) => ['project', id, 's3', 'phase-nfrs'] as const,
};

export function useConstraints(id: string): UseQueryResult<TechConstraint[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s3aKeys.constraints(id),
    queryFn: ({ signal }) => api.call('listConstraints', `${s3Path(id)}/constraints`, { signal }),
  });
}

export function useSaveConstraints(
  id: string,
): UseMutationResult<Ok<'saveConstraints'>, ApiError, TechConstraint[]> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (constraints) =>
      api.call('saveConstraints', `${s3Path(id)}/constraints`, {
        method: 'PUT',
        body: { constraints },
      }),
    onSuccess: (res) => qc.setQueryData(s3aKeys.constraints(id), res.constraints),
  });
}

/** Tên đã chuẩn hóa để so sánh (mục 5.1 của DDD-03). */
export const normName = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');

/** Tên của dòng "Không được dùng" trùng tên một dòng "Bắt buộc dùng" (ERR-S3-02), nếu có. */
export function conflictOf(list: readonly TechConstraint[]): string | undefined {
  const must = new Set(list.filter((c) => c.kind === 'must_use').map((c) => normName(c.name)));
  return list.find((c) => c.kind === 'must_not_use' && must.has(normName(c.name)))?.name;
}

/** Tên hợp lệ: 1 đến 100 ký tự sau khi bỏ khoảng trắng thừa. */
export function nameValid(name: string): boolean {
  const n = [...name.trim()].length;
  return n >= 1 && n <= NAME_MAX;
}

export interface ConstraintDraft {
  readonly kind: ConstraintKind;
  readonly name: string;
  readonly version: string;
  readonly note: string;
}

const clean = (s: string) => s.trim().replace(/\s+/g, ' ');

/** Dòng mới từ biểu mẫu: bỏ khoảng trắng thừa, bỏ trường tùy chọn rỗng. */
export function constraintOf(d: ConstraintDraft): TechConstraint {
  const version = clean(d.version);
  const note = clean(d.note);
  return {
    kind: d.kind,
    name: clean(d.name),
    ...(version === '' ? {} : { version }),
    ...(note === '' ? {} : { note }),
  };
}

/** Lỗi nghiệp vụ dựng ở giao diện (kiểm trước khi gửi), cùng dạng lỗi của máy chủ. */
export const ruleError = (code: string, details: Record<string, unknown> = {}) =>
  new ApiError(code, 422, code, details);

const S3_ERRORS = ['ERR-S3-01', 'ERR-S3-02', 'ERR-S3-03', 'ERR-S3-04'];

/**
 * Hộp báo lỗi của SCR-39 đến SCR-41: lỗi ERR-S3 dùng thông báo và cách xử lý ở mục 9 của SRS-03 kèm
 * chi tiết (tên mâu thuẫn, NFR còn trống); lỗi khác như `ErrorAlert`.
 */
export function S3ErrorAlert({
  error,
  onRetry,
}: {
  readonly error: unknown;
  readonly onRetry?: () => void;
}) {
  const { t } = useTranslation();
  const code = errorCodeOf(error);
  if (!S3_ERRORS.includes(code))
    return <ErrorAlert error={error} {...(onRetry ? { onRetry } : {})} />;
  const details = error instanceof ApiError ? error.details : {};
  const name = typeof details['name'] === 'string' ? details['name'] : undefined;
  const nfrs = typeof details['nfrs'] === 'string' ? details['nfrs'] : undefined;
  return (
    <Alert
      color="red"
      variant="light"
      role="alert"
      title={<span data-err={code}>{t(`errors.${code}.message`)}</span>}
      className="err-alert"
    >
      <div className="stack">
        {code === 'ERR-S3-02' && name ? (
          <Text size="sm" data-testid="conflict-name">
            «{name}»
          </Text>
        ) : null}
        {code === 'ERR-S3-04' && nfrs ? (
          <Text size="sm" className="mono" data-testid="missing-nfrs">
            {nfrs}
          </Text>
        ) : null}
        <Text size="sm">
          {t('state.resolution')}: {t(`errors.${code}.action`)}. <Code>{code}</Code>
        </Text>
      </div>
    </Alert>
  );
}

const BLANK: ConstraintDraft = { kind: 'must_use', name: '', version: '', note: '' };

function AddForm({
  list,
  save,
  onRuleError,
}: {
  readonly list: readonly TechConstraint[];
  readonly save: UseMutationResult<Ok<'saveConstraints'>, ApiError, TechConstraint[]>;
  readonly onRuleError: (e: ApiError | undefined) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<ConstraintDraft>(BLANK);
  const [touched, setTouched] = useState(false);
  const invalid = touched && !nameValid(draft.name);
  const submit = () => {
    setTouched(true);
    if (!nameValid(draft.name)) return;
    const next = [...list, constraintOf(draft)];
    const conflict = conflictOf(next);
    if (conflict !== undefined) {
      onRuleError(ruleError('ERR-S3-02', { name: conflict }));
      return;
    }
    onRuleError(undefined);
    save.mutate(next, {
      onSuccess: () => {
        setDraft(BLANK);
        setTouched(false);
      },
    });
  };
  return (
    <section className="card" aria-label={t('s3a.constraints.addTitle')}>
      <div className="card-h">
        <h2>{t('s3a.constraints.addTitle')}</h2>
      </div>
      <div className="card-b">
        <div className="form">
          <div className="fgrid">
            <Radio.Group
              className="field"
              data-field="Loại"
              label={t('s3a.constraints.kind')}
              required
              value={draft.kind}
              onChange={(v) => setDraft({ ...draft, kind: v as ConstraintKind })}
            >
              <Group gap="md" mt={4}>
                {CONSTRAINT_KINDS.map((k) => (
                  <Radio key={k} value={k} label={t(`s3a.constraints.kinds.${k}`)} />
                ))}
              </Group>
            </Radio.Group>
            <TextInput
              className="field"
              data-field="Tên công nghệ hoặc hạ tầng"
              label={t('s3a.constraints.name')}
              description={t('s3a.constraints.nameHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              required
              maxLength={NAME_MAX}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
              error={invalid ? t('s3a.constraints.nameHint') : undefined}
            />
            <TextInput
              className="field"
              data-field="Phiên bản"
              label={t('s3a.constraints.version')}
              maxLength={VERSION_MAX}
              value={draft.version}
              onChange={(e) => setDraft({ ...draft, version: e.currentTarget.value })}
            />
            <TextInput
              className="field"
              data-field="Ghi chú"
              label={t('s3a.constraints.note')}
              maxLength={NOTE_MAX}
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.currentTarget.value })}
            />
          </div>
          <div className="form-actions">
            <Button loading={save.isPending} onClick={submit}>
              {t('s3a.constraints.add')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function KindCard({
  kind,
  list,
  onRemove,
  busy,
}: {
  readonly kind: ConstraintKind;
  readonly list: readonly TechConstraint[];
  readonly onRemove: (index: number) => void;
  readonly busy: boolean;
}) {
  const { t } = useTranslation();
  const title = t(`s3a.constraints.kinds.${kind}`);
  const rows = list.map((c, i) => ({ c, i })).filter(({ c }) => c.kind === kind);
  return (
    <section className="card" data-kind={kind}>
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      {rows.length === 0 ? (
        <div className="card-b">
          <p className="dim">{t('s3a.constraints.noneOfKind')}</p>
        </div>
      ) : (
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={title}>
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">{t('s3a.constraints.name')}</th>
                  <th scope="col">{t('s3a.constraints.version')}</th>
                  <th scope="col">{t('s3a.constraints.note')}</th>
                  <th scope="col">
                    <span className="vh">{t('s3a.constraints.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ c, i }) => (
                  <tr key={`${i}-${c.name}`}>
                    <td>{c.name}</td>
                    <td>{c.version}</td>
                    <td>{c.note}</td>
                    <td>
                      <Button
                        size="xs"
                        variant="subtle"
                        aria-label={`${t('s3a.constraints.remove')} ${c.name}`}
                        disabled={busy}
                        onClick={() => onRemove(i)}
                      >
                        {t('s3a.constraints.remove')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export function Constraints() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useConstraints(projectId);
  const save = useSaveConstraints(projectId);
  const [ruleErr, setRuleErr] = useState<ApiError | undefined>();
  const base = `/p/${enc(projectId)}`;
  const list = query.data ?? [];
  const state = dataStateOf(query, (l) => l.length === 0);
  const alertError = ruleErr ?? (save.isError ? save.error : undefined);
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-39" state={state}>
        <PageHeader
          title={t('s3a.constraints.title')}
          sub={t('s3a.constraints.sub')}
          actions={
            <Link className="btn primary" to={`${base}/stage/3/options`}>
              {t('s3a.constraints.toOptions')}
            </Link>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {alertError ? <S3ErrorAlert error={alertError} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s3a.constraints.emptyTitle')}
            action={
              <Button
                variant="default"
                loading={save.isPending}
                onClick={() => {
                  setRuleErr(undefined);
                  save.mutate([]);
                }}
              >
                {t('s3a.constraints.confirmNone')}
              </Button>
            }
          >
            {t('s3a.constraints.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'empty' || state === 'default' ? (
          <div className="stack">
            <AddForm list={list} save={save} onRuleError={setRuleErr} />
            {state === 'default'
              ? CONSTRAINT_KINDS.map((k) => (
                  <KindCard
                    key={k}
                    kind={k}
                    list={list}
                    busy={save.isPending}
                    onRemove={(i) => {
                      setRuleErr(undefined);
                      save.mutate(list.filter((_, j) => j !== i));
                    }}
                  />
                ))
              : null}
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
