/**
 * SCR-08 So sánh phiên bản (FR-DOC-08; TSK-037): chọn tài liệu, phiên bản cũ và phiên bản mới
 * (mặc định là bản đang soạn), ba ô số liệu, rồi mỗi mục khác nhau một thẻ kèm nhãn trạng thái và
 * các dòng thêm, bớt. Lựa chọn nằm ở chuỗi truy vấn `from`, `to` để chép đường dẫn được.
 */
import { Button, NativeSelect } from '@mantine/core';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import {
  DRAFT_VERSION,
  useCompareVersions,
  useDocuments,
  useSession,
  useVersions,
  type DocumentVersion,
  type SectionDiff,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';

/** Mã truy vết trong một dòng: tiền tố 2 đến 5 chữ in hoa, các phần giữa, số thứ tự. */
const CODE = /\b[A-Z]{2,5}(?:-[A-Z0-9]{1,8})*-\d{2,4}\b/g;

/** Mã có ở dòng thêm mà không có ở dòng bớt (và ngược lại), sắp theo thứ tự xuất hiện. */
export function codeChanges(sections: readonly SectionDiff[]): {
  added: string[];
  removed: string[];
} {
  const plus = new Set<string>();
  const minus = new Set<string>();
  for (const s of sections)
    for (const l of s.lines ?? []) {
      if (l.kind === ' ') continue;
      for (const m of l.text.matchAll(CODE)) (l.kind === '+' ? plus : minus).add(m[0]);
    }
  return {
    added: [...plus].filter((c) => !minus.has(c)),
    removed: [...minus].filter((c) => !plus.has(c)),
  };
}

/** Số dòng sửa, thêm, bớt của một mục: một dòng bớt đi liền một dòng thêm tính là một dòng sửa. */
export function lineCounts(s: SectionDiff): { edited: number; added: number; removed: number } {
  let edited = 0;
  let added = 0;
  let removed = 0;
  const lines = s.lines ?? [];
  let i = 0;
  while (i < lines.length) {
    let del = 0;
    let add = 0;
    while (lines[i]?.kind === '-') {
      del += 1;
      i += 1;
    }
    while (lines[i]?.kind === '+') {
      add += 1;
      i += 1;
    }
    if (del === 0 && add === 0) {
      i += 1;
      continue;
    }
    const pair = Math.min(del, add);
    edited += pair;
    added += add - pair;
    removed += del - pair;
  }
  return { edited, added, removed };
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

const TONE: Record<SectionDiff['status'], string> = {
  added: 't-green',
  removed: 't-red',
  changed: 't-yellow',
  same: 't-gray',
};

function versionDate(v: DocumentVersion, lang: string): string {
  if (v.change?.date) return v.change.date;
  return new Date(v.at).toLocaleDateString(lang === 'en' ? 'en-GB' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function SectionCard({ s }: { readonly s: SectionDiff }) {
  const { t } = useTranslation();
  const c = lineCounts(s);
  const parts = [
    c.edited ? t('diff.edited', { count: c.edited }) : '',
    c.added ? t('diff.added', { count: c.added }) : '',
    c.removed ? t('diff.removed', { count: c.removed }) : '',
  ].filter(Boolean);
  const label =
    s.status === 'added'
      ? t('diff.sectionAdded')
      : s.status === 'removed'
        ? t('diff.sectionRemoved')
        : capitalize(parts.join(', ')) || t('diff.whitespace');
  const shown = (s.lines ?? []).filter((l) => l.kind !== ' ');
  return (
    <section className="card" data-section={s.id} data-status={s.status} aria-label={s.title}>
      <div className="card-h">
        <h2>{s.title}</h2>
        <span className={`badge ${TONE[s.status]}`}>{label}</span>
      </div>
      <div className="card-b diff-lines">
        {shown.map((l, i) => (
          <p key={i}>
            <span className={l.kind === '+' ? 'diff-add' : 'diff-del'}>
              <span className="vh">
                {l.kind === '+' ? t('diff.lineAdded') : t('diff.lineRemoved')}
              </span>
              {l.text === '' ? ' ' : l.text}
            </span>
          </p>
        ))}
      </div>
    </section>
  );
}

interface BodyProps {
  readonly projectId: string;
  readonly docId: string;
  readonly versions: readonly DocumentVersion[];
}

function DiffBody({ projectId, docId, versions }: BodyProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const docs = useDocuments(projectId);
  const known = new Set(versions.map((v) => v.version));
  const to =
    params.get('to') && (params.get('to') === DRAFT_VERSION || known.has(params.get('to') ?? ''))
      ? (params.get('to') as string)
      : DRAFT_VERSION;
  // Phiên bản cũ mặc định: phiên bản liền trước phiên bản mới (với bản đang soạn là phiên bản cuối).
  const before =
    to === DRAFT_VERSION
      ? versions
      : versions.slice(
          0,
          versions.findIndex((v) => v.version === to),
        );
  const fromParam = params.get('from') ?? '';
  const from = known.has(fromParam) && fromParam !== to ? fromParam : before.at(-1)?.version;
  const diff = useCompareVersions(projectId, docId, from, to);
  const changed = useMemo(() => (diff.data ?? []).filter((s) => s.status !== 'same'), [diff.data]);
  const codes = useMemo(() => codeChanges(changed), [changed]);
  const docIds = [...new Set((docs.data ?? []).map((d) => d.docId))];
  if (!docIds.includes(docId)) docIds.unshift(docId);
  const label = (v: DocumentVersion) => `${v.version} · ${versionDate(v, i18n.language)}`;
  const select = (key: 'from' | 'to', value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    if (key === 'to') next.delete('from');
    setParams(next, { replace: true });
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <NativeSelect
          className="field"
          label={t('diff.document')}
          value={docId}
          data={docIds}
          onChange={(e) =>
            void navigate(
              `/p/${encodeURIComponent(projectId)}/doc/${encodeURIComponent(e.currentTarget.value)}/diff`,
            )
          }
        />
        <NativeSelect
          className="field"
          label={t('diff.from')}
          value={from ?? ''}
          data={versions
            .filter((v) => v.version !== to)
            .map((v) => ({ value: v.version, label: label(v) }))}
          onChange={(e) => select('from', e.currentTarget.value)}
        />
        <NativeSelect
          className="field"
          label={t('diff.to')}
          value={to}
          data={[
            { value: DRAFT_VERSION, label: t('diff.draft') },
            ...[...versions].reverse().map((v) => ({ value: v.version, label: label(v) })),
          ]}
          onChange={(e) => select('to', e.currentTarget.value)}
        />
      </div>
      {diff.isError ? (
        <ErrorAlert error={diff.error} onRetry={() => void diff.refetch()} />
      ) : diff.data === undefined ? (
        <p className="vh" role="status">
          {t('state.loading')}
        </p>
      ) : (
        <>
          <div className="grid g4">
            <div className="stat" data-testid="stat-sections">
              <span className="l">{t('diff.statSections')}</span>
              <span className="v">{changed.length}</span>
              <span className="h">{t('diff.ofSections', { n: diff.data.length })}</span>
            </div>
            <div className="stat" data-testid="stat-added">
              <span className="l">{t('diff.statCodesAdded')}</span>
              <span className="v">{codes.added.length}</span>
              {codes.added.length ? <span className="h">{codes.added.join(', ')}</span> : null}
            </div>
            <div className="stat" data-testid="stat-removed">
              <span className="l">{t('diff.statCodesRemoved')}</span>
              <span className="v">{codes.removed.length}</span>
              {codes.removed.length ? <span className="h">{codes.removed.join(', ')}</span> : null}
            </div>
          </div>
          {changed.length === 0 ? (
            <div className="alert" role="status">
              {t('diff.identical')}
            </div>
          ) : (
            changed.map((s) => <SectionCard key={s.id} s={s} />)
          )}
        </>
      )}
    </div>
  );
}

const isEmpty = (v: readonly DocumentVersion[]) => v.length < 2;

export function VersionDiff() {
  const { t } = useTranslation();
  const { projectId = '', docId = '' } = useParams();
  const session = useSession();
  const versions = useVersions(projectId, docId);
  const back = `/p/${encodeURIComponent(projectId)}/doc/${encodeURIComponent(docId)}`;
  const backLink = (primary = false) => (
    <Button component={Link} to={back} variant={primary ? 'filled' : 'default'}>
      {t('diff.back')}
    </Button>
  );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-08" state={dataStateOf(versions, isEmpty)}>
        <PageHeader title={t('diff.title')} sub={t('diff.sub')} actions={backLink()} />
        <DataState
          query={versions}
          isEmpty={isEmpty}
          empty={
            <EmptyState title={t('diff.emptyTitle')} action={backLink(true)}>
              {t('diff.emptyBody')}
            </EmptyState>
          }
        >
          {(list) => <DiffBody projectId={projectId} docId={docId} versions={list} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
