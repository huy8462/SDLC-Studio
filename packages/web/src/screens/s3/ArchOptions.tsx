/**
 * SCR-40 So sánh phương án kiến trúc (FR-S3-02, FR-S3-03, BR-S3-23; bảng trường mục 7.2 của SRS-03;
 * sơ đồ UC-13.2 của DDD-03; TSK-095).
 *
 * Phương án đọc bằng `listArchOptions`, nhóm theo `decisionKey`. Với mỗi quyết định: bảng so sánh mỗi
 * dòng một NFR, mỗi cột một phương án (mức đáp ứng và lý do, ô trống ghi "Chưa có"); thẻ ưu, nhược
 * điểm của từng phương án kèm cảnh báo khi phương án chạm một ràng buộc "Không được dùng"; nút "Sửa"
 * mở hộp sửa mức đáp ứng (`saveOptionRatings`); biểu mẫu "Chọn phương án" (phương án được chọn, lý do
 * 10 đến 2.000 ký tự) gọi `chooseArchOption` rồi mở ADR vừa tạo trên SCR-41. Quyết định đã có phương án
 * được chọn thì phương án đó bị khóa trong biểu mẫu và có ghi chú: chọn phương án khác sẽ thay ADR
 * hiện có (máy chủ chuyển ADR cũ sang Bị thay thế).
 *
 * Mã phương án trong đường dẫn là `decisionKey.n` với `n` là thứ tự trong quyết định, từ 1 (lược đồ
 * `ArchOption` không có mã, xem `routes.ts` của gói giai đoạn 3). Dòng NFR gồm các NFR có pha nhỏ hơn
 * hoặc bằng pha hiện tại của dự án (đọc từ `getAssignment`, cùng nguồn mà máy chủ dùng cho ERR-S3-04)
 * cùng mọi NFR đã được chấm; không đọc được bảng gán thì chỉ có NFR đã được chấm. Giao diện kiểm trước
 * ERR-S3-01 (dưới 2 phương án) và ERR-S3-04 (còn ô trống); máy chủ kiểm lại.
 */
import { Button, Modal, NativeSelect, Radio, Textarea, TextInput } from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import type { ApiError, Ok } from '../../api/client.js';
import { useApi, useProject, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { CodeLink } from '../s2/SrsData.js';
import {
  normName,
  ruleError,
  s3aKeys,
  s3Path,
  S3ErrorAlert,
  useConstraints,
  type ArchOption,
  type NfrRating,
  type TechConstraint,
} from './Constraints.js';

export const NFR_LEVELS: readonly NfrRating['level'][] = ['meets', 'partial', 'fails'];
export const REASON_MIN = 10;
export const REASON_MAX = 2000;
export const RATING_REASON_MAX = 500;
const LEVEL_CLASS: Readonly<Record<NfrRating['level'], string>> = {
  meets: 'cell-ok',
  partial: 'cell-part',
  fails: 'cell-no',
};
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const enc = encodeURIComponent;

export function useArchOptions(id: string): UseQueryResult<ArchOption[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s3aKeys.options(id),
    queryFn: ({ signal }) => api.call('listArchOptions', `${s3Path(id)}/options`, { signal }),
  });
}

/** Một NFR của SRS: mã, phát biểu, pha (dòng NFR của `getAssignment`). */
export interface NfrInfo {
  readonly code: string;
  readonly statement: string;
  readonly phase?: number;
}

/** Dòng NFR của bảng gán; phản hồi `getAssignment` khai báo `rows` là đối tượng tự do. */
export function nfrInfosOf(rows: readonly unknown[]): NfrInfo[] {
  return rows.flatMap((r) => {
    if (typeof r !== 'object' || r === null) return [];
    const o = r as Record<string, unknown>;
    if (o['kind'] !== 'NFR' || typeof o['code'] !== 'string') return [];
    const statement = typeof o['statement'] === 'string' ? o['statement'] : '';
    return [
      {
        code: o['code'],
        statement,
        ...(typeof o['phase'] === 'number' ? { phase: o['phase'] } : {}),
      },
    ];
  });
}

/** NFR của SRS đọc qua bảng gán; lỗi không chặn màn hình. */
function useNfrInfos(id: string): UseQueryResult<NfrInfo[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s3aKeys.nfrs(id),
    queryFn: async ({ signal }) => {
      const res = await api.call('getAssignment', `${s3Path(id)}/assignment`, { signal });
      return nfrInfosOf(res.rows as readonly unknown[]);
    },
    retry: false,
  });
}

function useSaveRatings(
  id: string,
): UseMutationResult<
  ArchOption,
  ApiError,
  { optionId: string; index: number; ratings: NfrRating[] }
> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ optionId, ratings }) =>
      api.call('saveOptionRatings', `${s3Path(id)}/options/${enc(optionId)}/ratings`, {
        method: 'PUT',
        body: { ratings },
      }),
    onSuccess: (option, { index }) =>
      qc.setQueryData<ArchOption[]>(s3aKeys.options(id), (old) =>
        old?.map((o, i) => (i === index ? option : o)),
      ),
  });
}

function useChoose(
  id: string,
): UseMutationResult<Ok<'chooseArchOption'>, ApiError, { optionId: string; reason: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ optionId, reason }) =>
      api.call('chooseArchOption', `${s3Path(id)}/options/${enc(optionId)}/choose`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: s3aKeys.options(id) });
      // Sổ ADR nằm trong TSD: đọc lại tài liệu.
      void qc.invalidateQueries({ queryKey: ['project', id, 'documents'] });
      void qc.invalidateQueries({ queryKey: ['project', id, 'document'] });
    },
  });
}

/** Một phương án kèm mã trong đường dẫn, chữ cái thứ tự và vị trí trong danh sách. */
export interface OptionItem {
  readonly id: string;
  readonly letter: string;
  readonly index: number;
  readonly option: ArchOption;
}

export interface Decision {
  readonly key: string;
  readonly options: readonly OptionItem[];
}

/** Nhóm phương án theo quyết định, giữ thứ tự xuất hiện; mã `decisionKey.n` với `n` từ 1. */
export function decisionsOf(options: readonly ArchOption[]): Decision[] {
  const out: { key: string; options: OptionItem[] }[] = [];
  options.forEach((option, index) => {
    let d = out.find((x) => x.key === option.decisionKey);
    if (!d) {
      d = { key: option.decisionKey, options: [] };
      out.push(d);
    }
    const n = d.options.length;
    d.options.push({
      id: `${option.decisionKey}.${n + 1}`,
      letter: LETTERS[n] ?? String(n + 1),
      index,
      option,
    });
  });
  return out;
}

/** Nhãn cột của phương án: "A. Tên", trừ khi tên đã có chữ cái thứ tự. */
export const optionLabel = (o: OptionItem) =>
  /^[A-Z]\.\s/.test(o.option.name) ? o.option.name : `${o.letter}. ${o.option.name}`;

/** NFR có pha nhỏ hơn hoặc bằng pha hiện tại (NFR không đọc được pha luôn được tính, như máy chủ). */
export const nfrsInPhase = (nfrs: readonly NfrInfo[], phase: number) =>
  nfrs.filter((n) => (n.phase ?? 0) <= phase).map((n) => n.code);

/** Dòng của bảng so sánh: NFR của pha, rồi NFR đã được chấm mà chưa có trong danh sách. */
export function nfrRowsOf(d: Decision, phaseNfrs: readonly string[]): string[] {
  const out = [...phaseNfrs];
  for (const o of d.options)
    for (const r of o.option.ratings) if (!out.includes(r.nfr)) out.push(r.nfr);
  return out;
}

/** Mức đáp ứng của một ô; ô trống khi không có dòng hoặc lý do rỗng (BR-S3-23). */
export function ratingAt(option: ArchOption, nfr: string): NfrRating | undefined {
  const r = option.ratings.find((x) => x.nfr === nfr);
  return r && r.reason.trim() !== '' ? r : undefined;
}

/** Lỗi của việc chọn phương án mà giao diện biết trước: ERR-S3-01, ERR-S3-04 kèm NFR còn trống. */
export function chooseProblem(
  d: Decision,
  item: OptionItem,
  phaseNfrs: readonly string[] | undefined,
): ApiError | undefined {
  if (d.options.length < 2)
    return ruleError('ERR-S3-01', { decisionKey: d.key, count: d.options.length });
  const missing = (phaseNfrs ?? []).filter((n) => !ratingAt(item.option, n));
  return missing.length > 0 ? ruleError('ERR-S3-04', { nfrs: missing.join(', ') }) : undefined;
}

/**
 * Ràng buộc "Không được dùng" mà phương án chạm: tên ràng buộc (đã chuẩn hóa) nằm trong tên hoặc mô
 * tả của phương án.
 */
export function forbiddenHits(
  option: ArchOption,
  constraints: readonly TechConstraint[],
): string[] {
  const text = normName(`${option.name} ${option.description}`);
  return constraints
    .filter((c) => c.kind === 'must_not_use' && text.includes(normName(c.name)))
    .map((c) => c.name);
}

const reasonOk = (s: string) => {
  const n = [...s.trim()].length;
  return n >= REASON_MIN && n <= REASON_MAX;
};

function RatingCell({ rating }: { readonly rating: NfrRating | undefined }) {
  const { t } = useTranslation();
  if (!rating)
    return (
      <div className="dim" data-level="none">
        {t('s3a.options.unrated')}
      </div>
    );
  return (
    <div className={LEVEL_CLASS[rating.level]} data-level={rating.level}>
      <strong>{t(`s3a.options.levels.${rating.level}`)}</strong>
      <br />
      <span>{rating.reason}</span>
    </div>
  );
}

interface RatingDraft {
  readonly level: NfrRating['level'] | '';
  readonly reason: string;
}

/** Lỗi của một dòng trong hộp sửa: có mức thì cần lý do 1 đến 500 ký tự; có lý do thì cần mức. */
export function ratingDraftError(d: RatingDraft): 'level' | 'reason' | undefined {
  const n = [...d.reason.trim()].length;
  if (d.level === '') return n > 0 ? 'level' : undefined;
  return n < 1 || n > RATING_REASON_MAX ? 'reason' : undefined;
}

function RatingsDialog({
  projectId,
  item,
  rows,
  names,
  onClose,
}: {
  readonly projectId: string;
  readonly item: OptionItem | undefined;
  readonly rows: readonly string[];
  readonly names: ReadonlyMap<string, string>;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const save = useSaveRatings(projectId);
  const [drafts, setDrafts] = useState<Record<string, RatingDraft>>({});
  const [touched, setTouched] = useState(false);
  const [openFor, setOpenFor] = useState<string | undefined>();
  if (item && openFor !== item.id) {
    // Mở cho phương án khác: nạp lại nháp từ mức đáp ứng hiện có.
    setOpenFor(item.id);
    setTouched(false);
    setDrafts(
      Object.fromEntries(
        rows.map((n) => {
          const r = item.option.ratings.find((x) => x.nfr === n);
          return [n, { level: r?.level ?? '', reason: r?.reason ?? '' }];
        }),
      ),
    );
  }
  const close = () => {
    setOpenFor(undefined);
    save.reset();
    onClose();
  };
  const draftOf = (n: string): RatingDraft => drafts[n] ?? { level: '', reason: '' };
  const errors = rows.map((n) => ratingDraftError(draftOf(n)));
  const submit = () => {
    setTouched(true);
    if (!item || errors.some((e) => e !== undefined)) return;
    const ratings: NfrRating[] = rows.flatMap((n) => {
      const d = draftOf(n);
      return d.level === '' ? [] : [{ nfr: n, level: d.level, reason: d.reason.trim() }];
    });
    save.mutate({ optionId: item.id, index: item.index, ratings }, { onSuccess: close });
  };
  return (
    <Modal
      opened={item !== undefined}
      onClose={close}
      title={item ? optionLabel(item) : ''}
      size="xl"
      centered
      lockScroll={false}
    >
      {item ? (
        <div className="stack">
          {save.isError ? <S3ErrorAlert error={save.error} /> : null}
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={optionLabel(item)}>
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">{t('s3a.options.nfr')}</th>
                  <th scope="col">{t('s3a.options.level')}</th>
                  <th scope="col">{t('s3a.options.reason')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((n, i) => {
                  const d = draftOf(n);
                  const e = touched ? errors[i] : undefined;
                  return (
                    <tr key={n} data-nfr={n}>
                      <td>
                        <span className="code">{n}</span> {names.get(n) ?? ''}
                      </td>
                      <td>
                        <NativeSelect
                          aria-label={`${t('s3a.options.level')} ${n}`}
                          data={[
                            { value: '', label: t('s3a.options.unrated') },
                            ...NFR_LEVELS.map((l) => ({
                              value: l,
                              label: t(`s3a.options.levels.${l}`),
                            })),
                          ]}
                          value={d.level}
                          onChange={(ev) =>
                            setDrafts({
                              ...drafts,
                              [n]: { ...d, level: ev.currentTarget.value as RatingDraft['level'] },
                            })
                          }
                          error={e === 'level' ? t('s3a.options.ratingError') : undefined}
                        />
                      </td>
                      <td>
                        <TextInput
                          aria-label={`${t('s3a.options.reason')} ${n}`}
                          maxLength={RATING_REASON_MAX}
                          value={d.reason}
                          onChange={(ev) =>
                            setDrafts({ ...drafts, [n]: { ...d, reason: ev.currentTarget.value } })
                          }
                          error={e === 'reason' ? t('s3a.options.ratingError') : undefined}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="row">
            <Button loading={save.isPending} onClick={submit}>
              {t('s3a.options.save')}
            </Button>
            <Button variant="default" onClick={close}>
              {t('s3a.options.cancel')}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function ChooseForm({
  projectId,
  decision,
  phaseNfrs,
  onProblem,
}: {
  readonly projectId: string;
  readonly decision: Decision;
  readonly phaseNfrs: readonly string[] | undefined;
  readonly onProblem: (e: ApiError | undefined) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const choose = useChoose(projectId);
  const [picked, setPicked] = useState('');
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const item = decision.options.find((o) => o.id === picked && !o.option.chosen);
  // Quyết định đã có lựa chọn: phương án đang chọn không chọn lại được; chọn phương án khác thì máy
  // chủ chuyển ADR của lựa chọn trước sang Bị thay thế (BR-S3-22).
  const decided = decision.options.some((o) => o.option.chosen);
  const submit = () => {
    setTouched(true);
    if (!item || !reasonOk(reason)) return;
    const problem = chooseProblem(decision, item, phaseNfrs);
    onProblem(problem);
    if (problem) return;
    choose.mutate(
      { optionId: item.id, reason: reason.trim() },
      {
        onSuccess: (res) => void navigate(`/p/${enc(projectId)}/stage/3/adrs/${enc(res.adr)}`),
        onError: (e) => onProblem(e),
      },
    );
  };
  return (
    <section className="card" aria-label={t('s3a.options.chooseTitle')}>
      <div className="card-h">
        <h2>{t('s3a.options.chooseTitle')}</h2>
      </div>
      <div className="card-b">
        <div className="form">
          <Radio.Group
            className="field"
            data-field="Phương án được chọn"
            label={t('s3a.options.picked')}
            description={decided ? t('s3a.options.rechooseHint') : undefined}
            required
            value={picked}
            onChange={setPicked}
            error={touched && !item ? t('s3a.options.pickError') : undefined}
          >
            <div className="row wrap">
              {decision.options.map((o) => (
                <Radio key={o.id} value={o.id} label={optionLabel(o)} disabled={o.option.chosen} />
              ))}
            </div>
          </Radio.Group>
          <Textarea
            className="field"
            data-field="Lý do chọn"
            label={t('s3a.options.reasonLabel')}
            description={t('s3a.options.reasonHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            required
            autosize
            minRows={3}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            error={touched && !reasonOk(reason) ? t('s3a.options.reasonError') : undefined}
          />
          <div className="form-actions">
            <Button loading={choose.isPending} onClick={submit}>
              {t('s3a.options.choose')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function DecisionBlock({
  projectId,
  decision,
  showKey,
  phaseNfrs,
  names,
  constraints,
  onProblem,
}: {
  readonly projectId: string;
  readonly decision: Decision;
  readonly showKey: boolean;
  readonly phaseNfrs: readonly string[] | undefined;
  readonly names: ReadonlyMap<string, string>;
  readonly constraints: readonly TechConstraint[];
  readonly onProblem: (e: ApiError | undefined) => void;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<OptionItem | undefined>();
  const rows = nfrRowsOf(decision, phaseNfrs ?? []);
  const base = `/p/${enc(projectId)}`;
  return (
    <div className="stack" data-decision={decision.key}>
      {showKey ? <h2 className="code">{decision.key}</h2> : null}
      <section className="card">
        <div className="card-h">
          <h2>{t('s3a.options.table')}</h2>
        </div>
        <div className="card-b flush">
          <div
            className="tbl-wrap"
            tabIndex={0}
            role="region"
            aria-label={`${t('s3a.options.table')} ${decision.key}`}
          >
            <table className="tbl">
              <thead>
                <tr>
                  <th scope="col">{t('s3a.options.nfr')}</th>
                  {decision.options.map((o) => (
                    <th scope="col" key={o.id}>
                      {optionLabel(o)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((n) => (
                  <tr key={n} data-nfr={n}>
                    <td>
                      <CodeLink code={n} base={base} /> {names.get(n) ?? ''}
                    </td>
                    {decision.options.map((o) => (
                      <td key={o.id}>
                        <RatingCell rating={ratingAt(o.option, n)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <div className="grid g2">
        {decision.options.map((o) => {
          const hits = forbiddenHits(o.option, constraints);
          return (
            <section className="card" key={o.id} data-option={o.id}>
              <div className="card-h">
                <h2>{optionLabel(o)}</h2>
                <div className="row">
                  {o.option.chosen ? <Badge tone="green">{t('s3a.options.chosen')}</Badge> : null}
                  <Button
                    size="xs"
                    variant="default"
                    aria-label={`${t('s3a.options.edit')} ${optionLabel(o)}`}
                    onClick={() => setEditing(o)}
                  >
                    {t('s3a.options.edit')}
                  </Button>
                </div>
              </div>
              <div className="card-b">
                <dl className="kv">
                  <dt>{t('s3a.options.pros')}</dt>
                  <dd>{o.option.pros}</dd>
                  <dt>{t('s3a.options.cons')}</dt>
                  <dd>{o.option.cons}</dd>
                </dl>
                {hits.length > 0 ? (
                  <div className="alert t-red" role="alert" data-testid="forbidden">
                    <span className="a-t">{t('s3a.options.forbidden')}</span>
                    <span>{hits.join(', ')}</span>
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
      <ChooseForm
        projectId={projectId}
        decision={decision}
        phaseNfrs={phaseNfrs}
        onProblem={onProblem}
      />
      <RatingsDialog
        projectId={projectId}
        item={editing}
        rows={rows}
        names={names}
        onClose={() => setEditing(undefined)}
      />
    </div>
  );
}

export function ArchOptions() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useArchOptions(projectId);
  const constraints = useConstraints(projectId);
  const project = useProject(projectId);
  const nfrs = useNfrInfos(projectId);
  const [problem, setProblem] = useState<ApiError | undefined>();
  const base = `/p/${enc(projectId)}`;
  const phase = project.data?.currentPhase;
  // NFR của pha chỉ có khi đọc được cả bảng gán và pha hiện tại.
  const phaseNfrs = nfrs.data && phase !== undefined ? nfrsInPhase(nfrs.data, phase) : undefined;
  const names = new Map((nfrs.data ?? []).map((n) => [n.code, n.statement]));
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-40" state={dataStateOf(query, (l) => l.length === 0)}>
        <PageHeader
          title={t('s3a.options.title')}
          sub={t('s3a.options.sub')}
          actions={
            <Link className="btn" to={`${base}/stage/3/adrs`}>
              {t('s3a.options.toAdrs')}
            </Link>
          }
        />
        {problem ? <S3ErrorAlert error={problem} /> : null}
        <DataState
          query={query}
          isEmpty={(l) => l.length === 0}
          empty={
            <EmptyState
              title={t('s3a.options.emptyTitle')}
              action={
                <Link className="btn primary" to={`${base}/stage/3/constraints`}>
                  {t('s3a.options.toConstraints')}
                </Link>
              }
            >
              {t('s3a.options.emptyBody')}
            </EmptyState>
          }
        >
          {(options) => {
            const decisions = decisionsOf(options);
            return (
              <div className="stack">
                {decisions.map((d) => (
                  <DecisionBlock
                    key={d.key}
                    projectId={projectId}
                    decision={d}
                    showKey={decisions.length > 1}
                    phaseNfrs={phaseNfrs}
                    names={names}
                    constraints={constraints.data ?? []}
                    onProblem={setProblem}
                  />
                ))}
              </div>
            );
          }}
        </DataState>
      </Screen>
    </AppShell>
  );
}
