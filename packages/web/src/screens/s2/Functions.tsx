/**
 * SCR-32 Phạm vi và danh sách chức năng (FR-S2-03, FR-S2-16; bảng trường mục 7 của SRS-02; TSK-086).
 *
 * Bảng phạm vi theo pha đọc từ SRS (`listFunctions`.scope); bảng chức năng sửa, thêm, bỏ được, mỗi
 * thay đổi lưu cả danh sách (`saveFunctions`). "Tên chức năng" 1 đến 150 ký tự, không trùng; "Pha"
 * chọn từ bảng phạm vi (mặc định pha đầu tiên); "Ghi chú" tối đa 500 ký tự. Nút "Duyệt danh sách chức
 * năng" ghi bản duyệt (`approveFunctions`); sửa sau khi duyệt làm bản duyệt mất hiệu lực (BR-S2-19).
 */
import { Button, NativeSelect, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import {
  useApproveFunctions,
  useFunctions,
  useSaveFunctions,
  type FunctionItem,
  type ScopeTable,
} from '../../api/s2.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { DataState, dataStateOf, ErrorAlert } from '../../components/DataState.js';
import { formatTime } from '../../components/GateTabs.js';
import { Badge } from '../../components/StatusBadge.js';
import { useUserName } from '../CrList.js';

export const NAME_MAX = 150;
export const NOTE_MAX = 500;
/** Pha khi SRS chưa có bảng phạm vi theo pha (như `DEFAULT_SCOPE_PHASES` của gói giai đoạn 2). */
export const DEFAULT_PHASES = [0, 1, 2, 3, 4] as const;

/** Số mã BRQ khác nhau nêu trong ghi chú của một chức năng. */
export function brqCount(note: string | undefined): number {
  return new Set((note ?? '').match(/\bBRQ(?:-[A-Z0-9]+)+\b/g) ?? []).size;
}

/** Tên hợp lệ: 1 đến 150 ký tự sau khi bỏ khoảng trắng, không trùng chức năng khác (`no` khác). */
export function nameOk(name: string, list: readonly FunctionItem[], no?: number): boolean {
  const n = name.trim();
  const len = [...n].length;
  if (len < 1 || len > NAME_MAX) return false;
  const key = n.toLocaleLowerCase('vi');
  return !list.some((f) => f.no !== no && f.name.trim().toLocaleLowerCase('vi') === key);
}

interface Draft {
  readonly name: string;
  readonly phase: string;
  readonly note: string;
}

const toItem = (no: number, d: Draft): FunctionItem => ({
  no,
  name: d.name.trim(),
  phase: Number(d.phase),
  ...(d.note.trim() === '' ? {} : { note: d.note.trim() }),
});

function phaseOptions(scope: ScopeTable | undefined, label: (n: number) => string) {
  return scope && scope.phases.length > 0
    ? scope.phases.map((p) => ({ value: String(p.no), label: p.label }))
    : DEFAULT_PHASES.map((n) => ({ value: String(n), label: label(n) }));
}

function ScopeCard({ scope }: { readonly scope: ScopeTable | undefined }) {
  const { t } = useTranslation();
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('s2.functions.scope')}</h2>
      </div>
      {scope ? (
        <div className="card-b flush">
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s2.functions.scope')}>
            <table className="tbl">
              <thead>
                <tr>
                  {scope.header.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scope.rows.map((r) => (
                  <tr key={r.join('|')}>
                    {r.map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card-b">
          <p className="dim">{t('s2.functions.noScope')}</p>
        </div>
      )}
    </section>
  );
}

function DraftFields({
  draft,
  onChange,
  options,
  nameError,
  compact = false,
}: {
  readonly draft: Draft;
  readonly onChange: (d: Draft) => void;
  readonly options: readonly { value: string; label: string }[];
  readonly nameError: boolean;
  readonly compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <TextInput
        label={t('s2.functions.colName')}
        required
        maxLength={NAME_MAX}
        value={draft.name}
        onChange={(e) => onChange({ ...draft, name: e.currentTarget.value })}
        error={nameError ? t('s2.functions.nameError') : undefined}
      />
      <NativeSelect
        label={t('s2.functions.colPhase')}
        required
        data={[...options]}
        value={draft.phase}
        onChange={(e) => onChange({ ...draft, phase: e.currentTarget.value })}
      />
      <Textarea
        label={t('s2.functions.colNote')}
        {...(compact ? {} : { description: t('s2.functions.noteHint') })}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        autosize
        minRows={compact ? 1 : 2}
        maxLength={NOTE_MAX}
        value={draft.note}
        onChange={(e) => onChange({ ...draft, note: e.currentTarget.value })}
      />
    </>
  );
}

export function Functions() {
  const { t, i18n } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useFunctions(projectId);
  const save = useSaveFunctions(projectId);
  const approve = useApproveFunctions(projectId);
  const userName = useUserName(projectId);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const list = [...(query.data?.functions ?? [])].sort((a, b) => a.no - b.no);
  const options = phaseOptions(query.data?.scope, (n) => t('s2.functions.phaseOption', { n }));
  const blank: Draft = { name: '', phase: options[0]?.value ?? '0', note: '' };
  const [rawAdding, setAdding] = useState<Draft>(blank);
  // Pha mặc định là pha đầu tiên của bảng phạm vi, kể cả khi bảng tới sau lần vẽ đầu.
  const adding = options.some((o) => o.value === rawAdding.phase)
    ? rawAdding
    : { ...rawAdding, phase: blank.phase };
  const [addTouched, setAddTouched] = useState(false);
  const [editing, setEditing] = useState<{ no: number; draft: Draft } | undefined>();
  const approval = query.data?.approval;
  const phaseLabel = (n: number) => options.find((o) => o.value === String(n))?.label ?? String(n);
  const addInvalid = addTouched && !nameOk(adding.name, list);
  const editInvalid = editing !== undefined && !nameOk(editing.draft.name, list, editing.no);

  const persist = (next: FunctionItem[], done?: () => void) =>
    save.mutate(next, { onSuccess: () => done?.() });

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-32" state={dataStateOf(query)}>
        <PageHeader
          title={t('s2.functions.title')}
          sub={t('s2.functions.sub')}
          actions={
            query.data ? (
              <>
                <Badge tone={approval ? 'green' : 'gray'}>
                  {approval ? t('s2.functions.approved') : t('s2.functions.notApproved')}
                </Badge>
                <Button
                  disabled={list.length === 0 || approval !== undefined}
                  loading={approve.isPending}
                  onClick={() => approve.mutate()}
                >
                  {t('s2.functions.approve')}
                </Button>
              </>
            ) : undefined
          }
        />
        {approve.isError ? <ErrorAlert error={approve.error} /> : null}
        {save.isError ? <ErrorAlert error={save.error} /> : null}
        {approval ? (
          <p className="dim" data-testid="approval">
            {t('s2.functions.approvedBy', {
              name: userName(approval.approvedBy),
              at: formatTime(approval.approvedAt, i18n.language),
            })}{' '}
            {t('s2.functions.editedHint')}
          </p>
        ) : null}
        <DataState query={query}>
          {(data) => (
            <div className="stack">
              <ScopeCard scope={data.scope} />
              <section className="card">
                <div className="card-h">
                  <h2>{t('s2.functions.list')}</h2>
                  <Link to={`${base}/stage/2/spec`}>{t('s2.functions.toSpec')}</Link>
                </div>
                {list.length === 0 ? (
                  <div className="card-b">
                    <p className="dim" data-testid="functions-empty">
                      <strong>{t('s2.functions.emptyTitle')}</strong> {t('s2.functions.emptyBody')}
                    </p>
                  </div>
                ) : (
                  <div className="card-b flush">
                    <div
                      className="tbl-wrap"
                      tabIndex={0}
                      role="region"
                      aria-label={t('s2.functions.list')}
                    >
                      <table className="tbl">
                        <thead>
                          <tr>
                            <th scope="col">{t('s2.functions.colNo')}</th>
                            <th scope="col">{t('s2.functions.colName')}</th>
                            <th scope="col">{t('s2.functions.colPhase')}</th>
                            <th scope="col">{t('s2.functions.colBrq')}</th>
                            <th scope="col">{t('s2.functions.colNote')}</th>
                            <th scope="col">{t('s2.functions.colActions')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {list.map((f) =>
                            editing?.no === f.no ? (
                              <tr key={f.no} data-no={f.no}>
                                <td>{f.no}</td>
                                <td colSpan={4}>
                                  <div className="form">
                                    <DraftFields
                                      draft={editing.draft}
                                      onChange={(d) => setEditing({ no: f.no, draft: d })}
                                      options={options}
                                      nameError={editInvalid}
                                      compact
                                    />
                                  </div>
                                </td>
                                <td>
                                  <div className="row">
                                    <Button
                                      size="xs"
                                      disabled={editInvalid}
                                      loading={save.isPending}
                                      onClick={() =>
                                        persist(
                                          list.map((x) =>
                                            x.no === f.no ? toItem(f.no, editing.draft) : x,
                                          ),
                                          () => setEditing(undefined),
                                        )
                                      }
                                    >
                                      {t('s2.functions.save')}
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="default"
                                      onClick={() => setEditing(undefined)}
                                    >
                                      {t('s2.functions.cancel')}
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ) : (
                              <tr key={f.no} data-no={f.no}>
                                <td>{f.no}</td>
                                <td>{f.name}</td>
                                <td>{phaseLabel(f.phase)}</td>
                                <td>{brqCount(f.note)}</td>
                                <td>{f.note}</td>
                                <td>
                                  <div className="row">
                                    <Button
                                      size="xs"
                                      variant="default"
                                      aria-label={`${t('s2.functions.edit')} ${f.name}`}
                                      disabled={save.isPending}
                                      onClick={() =>
                                        setEditing({
                                          no: f.no,
                                          draft: {
                                            name: f.name,
                                            phase: String(f.phase),
                                            note: f.note ?? '',
                                          },
                                        })
                                      }
                                    >
                                      {t('s2.functions.edit')}
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="default"
                                      color="red"
                                      aria-label={`${t('s2.functions.remove')} ${f.name}`}
                                      disabled={save.isPending}
                                      onClick={() => persist(list.filter((x) => x.no !== f.no))}
                                    >
                                      {t('s2.functions.remove')}
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
              <section className="card" aria-label={t('s2.functions.addTitle')}>
                <div className="card-h">
                  <h2>{t('s2.functions.addTitle')}</h2>
                </div>
                <div className="card-b form">
                  <DraftFields
                    draft={adding}
                    onChange={setAdding}
                    options={options}
                    nameError={addInvalid}
                  />
                  <div className="row">
                    <Button
                      loading={save.isPending}
                      onClick={() => {
                        setAddTouched(true);
                        if (!nameOk(adding.name, list)) return;
                        const no = list.reduce((m, f) => Math.max(m, f.no), 0) + 1;
                        persist([...list, toItem(no, adding)], () => {
                          setAdding(blank);
                          setAddTouched(false);
                        });
                      }}
                    >
                      {t('s2.functions.add')}
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          )}
        </DataState>
      </Screen>
    </AppShell>
  );
}
