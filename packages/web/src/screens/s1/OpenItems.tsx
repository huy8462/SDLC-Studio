/**
 * SCR-29 Điểm mở và quyết định (FR-S1-11, FR-S1-12; bảng trường mục 7.2 của SRS-01; TSK-081).
 *
 * Bảng điểm mở (`listOpenItems`), chọn một điểm để quyết định: phương án của điểm mở (mặc định là
 * khuyến nghị) hoặc "Quyết định khác" (5 đến 2.000 ký tự), ghi chú tối đa 500 ký tự. `decideOpenItem`
 * chỉ nhận chuỗi quyết định nên ghi chú được nối vào sau quyết định. BRD Đã ký trả ERR-S1-03, màn hình
 * mở SCR-16 với mã liên quan. Cột bên phải là lịch sử quyết định (quyết định hiện tại và trước đó).
 */
import { Button, Radio, Stack, Textarea, TextInput } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useDocument, useDocuments, useSession } from '../../api/endpoints.js';
import { useDecideOpenItem, useOpenItems, type OpenItem } from '../../api/s1.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../../components/DataState.js';
import { Badge } from '../../components/StatusBadge.js';
import { crNewLink, openItemCodes } from '../../lib/cr-link.js';

export const OTHER = '__other__';
export const OTHER_MIN = 5;
export const OTHER_MAX = 2000;
export const NOTE_MAX = 500;

const decided = (o: OpenItem) => o.decision !== undefined && o.decision !== '';

/** Điểm mở chưa quyết định trước, rồi theo số. */
export function sortItems(items: readonly OpenItem[]): OpenItem[] {
  return [...items].sort((a, b) => Number(decided(a)) - Number(decided(b)) || a.no - b.no);
}

/** Phương án mặc định: khuyến nghị nếu là một phương án, không thì phương án đầu. */
export function defaultChoice(item: OpenItem): string {
  const rec = item.recommendation?.trim();
  if (rec && item.options.includes(rec)) return rec;
  return item.options[0] ?? OTHER;
}

/** Chuỗi gửi lên `decideOpenItem`: phương án hoặc nội dung khác, kèm ghi chú nếu có. */
export function decisionText(choice: string, other: string, note: string): string {
  const main = choice === OTHER ? other.trim() : choice;
  const n = note.trim();
  return n === '' ? main : `${main}. Ghi chú: ${n}`;
}

export interface DecisionErrors {
  other?: string;
  note?: string;
}

export function validateDecision(choice: string, other: string, note: string): DecisionErrors {
  const e: DecisionErrors = {};
  const n = other.trim().length;
  if (choice === OTHER && (n < OTHER_MIN || n > OTHER_MAX)) e.other = 's1.openItems.otherError';
  if (note.trim().length > NOTE_MAX) e.note = 's1.openItems.noteError';
  return e;
}

function DecisionForm({
  item,
  projectId,
}: {
  readonly item: OpenItem;
  readonly projectId: string;
}) {
  const { t } = useTranslation();
  const decide = useDecideOpenItem(projectId);
  const [choice, setChoice] = useState(() => defaultChoice(item));
  const [other, setOther] = useState('');
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);
  const errors = touched ? validateDecision(choice, other, note) : {};
  const signed = decide.error?.code === 'ERR-S1-03';
  const title = t('s1.openItems.formTitle', { n: item.no, content: item.content });
  return (
    <section className="card" aria-label={title}>
      <div className="card-h">
        <h2>{title}</h2>
      </div>
      <div className="card-b">
        <form
          className="form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (Object.keys(validateDecision(choice, other, note)).length > 0) return;
            decide.mutate({ no: item.no, decision: decisionText(choice, other, note) });
          }}
        >
          {decide.isError ? <ErrorAlert error={decide.error} /> : null}
          {decide.isSuccess ? (
            <div className="info" role="status">
              <span>{t('s1.openItems.saved')}</span>
            </div>
          ) : null}
          <Radio.Group
            label={t('s1.openItems.choice')}
            required
            value={choice}
            onChange={setChoice}
          >
            <Stack gap="xs" mt="xs">
              {item.options.map((o) => (
                <Radio
                  key={o}
                  value={o}
                  label={
                    o === item.recommendation?.trim()
                      ? t('s1.openItems.recommended', { option: o })
                      : o
                  }
                />
              ))}
              <Radio value={OTHER} label={t('s1.openItems.other')} />
            </Stack>
          </Radio.Group>
          <Textarea
            label={t('s1.openItems.otherText')}
            description={t('s1.openItems.otherHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            autosize
            minRows={2}
            maxLength={OTHER_MAX}
            disabled={choice !== OTHER}
            value={other}
            onChange={(e) => setOther(e.currentTarget.value)}
            error={errors.other ? t(errors.other) : undefined}
          />
          <TextInput
            label={t('s1.openItems.note')}
            description={t('s1.openItems.noteHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            maxLength={NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.currentTarget.value)}
            error={errors.note ? t(errors.note) : undefined}
          />
          <div className="form-actions">
            <Button type="submit" loading={decide.isPending}>
              {t('s1.openItems.save')}
            </Button>
            <CrLink projectId={projectId} item={item} primary={signed} />
          </div>
        </form>
      </div>
    </section>
  );
}

/** Tài liệu BRD gốc (không phải bản dịch) của dự án, nếu có. */
function useBrdId(projectId: string): { readonly pending: boolean; readonly id?: string } {
  const docs = useDocuments(projectId, 1);
  const id = docs.data?.find((d) => d.type === 'BRD' && d.translationOf === undefined)?.docId;
  return { pending: docs.isPending, ...(id ? { id } : {}) };
}

function BrdCodes({
  projectId,
  docId,
  n,
  children,
}: {
  readonly projectId: string;
  readonly docId: string;
  readonly n: number;
  readonly children: (codes: readonly string[]) => ReactNode;
}) {
  const view = useDocument(projectId, docId, undefined);
  // Chờ đọc xong BRD mới hiện liên kết, tránh bấm sớm mở SCR-16 thiếu mã liên quan (DEF-P4-063);
  // đọc lỗi thì vẫn hiện liên kết không kèm mã.
  if (view.isPending) return null;
  return <>{children(view.data ? openItemCodes(view.data.source, n) : [])}</>;
}

/**
 * Nút "Tạo CR trên BRD" mở SCR-16 với mã liên quan (mã BO, BRQ của các đoạn nhắc điểm mở) và
 * nội dung điểm mở (BR-S1-04, ERR-S1-03; DEF-P4-021).
 */
function CrLink({
  projectId,
  item,
  primary,
}: {
  readonly projectId: string;
  readonly item: OpenItem;
  readonly primary: boolean;
}) {
  const { t } = useTranslation();
  const brd = useBrdId(projectId);
  const link = (codes: readonly string[]) => (
    <Link
      className={primary ? 'btn primary' : 'btn'}
      to={crNewLink(projectId, {
        codes,
        title: t('s1.openItems.crTitle', { n: item.no }),
        description: t('s1.openItems.crDescription', { n: item.no, content: item.content }),
      })}
    >
      {t('s1.openItems.createCr')}
    </Link>
  );
  // Chờ danh sách tài liệu để liên kết mang mã liên quan (DEF-P4-063).
  if (brd.pending) return null;
  return brd.id ? (
    <BrdCodes projectId={projectId} docId={brd.id} n={item.no}>
      {link}
    </BrdCodes>
  ) : (
    link([])
  );
}

function History({ items }: { readonly items: readonly OpenItem[] }) {
  const { t } = useTranslation();
  const entries = items
    .filter(decided)
    .flatMap((o) => [
      {
        key: `${o.no}-now`,
        text: t('s1.openItems.chose', { n: o.no, decision: o.decision }),
        when: o.decidedOn,
        current: true,
      },
      ...(o.history ?? []).map((h, i) => ({
        key: `${o.no}-${i}`,
        text: t('s1.openItems.chose', { n: o.no, decision: h }),
        when: undefined,
        current: false,
      })),
    ])
    .sort((a, b) => (b.when ?? '').localeCompare(a.when ?? ''));
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('s1.openItems.history')}</h2>
      </div>
      <div className="card-b">
        {entries.length === 0 ? (
          <p className="dim">{t('s1.openItems.historyEmpty')}</p>
        ) : (
          <ol className="tl" data-testid="history">
            {entries.map((e) => (
              <li key={e.key} className={e.current ? 't-green' : undefined}>
                <div>{e.text}</div>
                {e.when ? (
                  <div className="when">{e.when.split('-').reverse().join('/')}</div>
                ) : (
                  <div className="when">{t('s1.openItems.replaced')}</div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function Body({ items, projectId }: { readonly items: OpenItem[]; readonly projectId: string }) {
  const { t } = useTranslation();
  const sorted = sortItems(items);
  const [selected, setSelected] = useState<number | undefined>(sorted[0]?.no);
  const item = sorted.find((o) => o.no === selected) ?? sorted[0];
  return (
    <div className="split">
      <div className="stack">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('s1.openItems.table')}>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col" className="num">
                  {t('s1.openItems.colNo')}
                </th>
                <th scope="col">{t('s1.openItems.colContent')}</th>
                <th scope="col">{t('s1.openItems.colRecommendation')}</th>
                <th scope="col">{t('s1.openItems.colStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((o) => (
                <tr key={o.no} className={o.no === item?.no ? 'flag' : undefined} data-item={o.no}>
                  <td className="num">
                    <Button
                      size="compact-xs"
                      variant="subtle"
                      aria-pressed={o.no === item?.no}
                      aria-label={t('s1.openItems.select', { n: o.no })}
                      onClick={() => setSelected(o.no)}
                    >
                      {o.no}
                    </Button>
                  </td>
                  <td>{o.content}</td>
                  <td>{o.recommendation ?? ''}</td>
                  <td>
                    {decided(o) ? (
                      <Badge tone="green">{t('s1.openItems.decided')}</Badge>
                    ) : (
                      <Badge tone="yellow">{t('s1.openItems.undecided')}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {item ? <DecisionForm key={item.no} item={item} projectId={projectId} /> : null}
      </div>
      <div className="stack">
        <History items={items} />
      </div>
    </div>
  );
}

export function OpenItems() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const items = useOpenItems(projectId);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const pending = (items.data ?? []).filter((o) => !decided(o)).length;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-29" state={dataStateOf(items, (x) => x.length === 0)}>
        <PageHeader
          title={t('s1.openItems.title')}
          sub={t('s1.openItems.sub')}
          actions={
            items.data ? (
              <Badge tone={pending > 0 ? 'yellow' : 'green'}>
                {t('s1.openItems.pending', { n: pending })}
              </Badge>
            ) : undefined
          }
        />
        <DataState
          query={items}
          isEmpty={(x) => x.length === 0}
          empty={
            <EmptyState
              title={t('s1.openItems.emptyTitle')}
              action={
                <Link className="btn" to={`${base}/stage/1/objectives`}>
                  {t('s1.openItems.toObjectives')}
                </Link>
              }
            >
              {t('s1.openItems.emptyBody')}
            </EmptyState>
          }
        >
          {(list) => <Body items={list} projectId={projectId} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
