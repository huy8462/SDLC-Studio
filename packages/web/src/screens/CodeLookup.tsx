/**
 * SCR-14 Tra cứu theo mã (FR-TRC-07; TSK-040): ô tìm theo mã hoặc cụm từ; mã đang tra với loại,
 * nơi khai báo, trạng thái, pha; bảng tầng trên và tầng dưới, mỗi mã dẫn về tài liệu khai báo.
 * Đường dẫn `/p/:projectId/trace/codes/:code?`, `?q=` giữ cụm từ đang tìm. Mã đang tra còn hiệu
 * lực thì có nút "Tạo CR từ mã này" (SCR-16 điền sẵn mã) và bảng CR liên quan (TSK-072).
 */
import { Button, Table, TextInput } from '@mantine/core';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { isApiError } from '../api/client.js';
import {
  useCodeNeighbors,
  useCrs,
  useSearchCodes,
  useSession,
  type CodeEntry,
  type CodeNeighbors,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import {
  dataStateOf,
  EmptyState,
  ErrorAlert,
  LoadingBlock,
  type DataStateName,
} from '../components/DataState.js';
import { anchorOf } from '../lib/doc-source.js';
import { CrBadge } from './CrList.js';

function useLinks(projectId: string) {
  const base = `/p/${encodeURIComponent(projectId)}`;
  return {
    code: (code: string) => `${base}/trace/codes/${encodeURIComponent(code)}`,
    doc: (e: CodeEntry) => `${base}/doc/${encodeURIComponent(e.docId)}#${anchorOf(e.sectionId)}`,
  };
}

/** Mã khai báo bằng tệp YAML trong `.sdlc` (TSK, DEF, REL) không có tài liệu để mở. */
const isRecord = (e: CodeEntry) => e.docId.startsWith('.sdlc/') || e.sectionId === '';

function Where({ projectId, entry }: { readonly projectId: string; readonly entry: CodeEntry }) {
  const { t } = useTranslation();
  const link = useLinks(projectId);
  if (isRecord(entry)) return <span className="dim">{entry.docId}</span>;
  return (
    <Link to={link.doc(entry)}>
      {t('lookup.where', { docId: entry.docId, section: entry.sectionId })}
    </Link>
  );
}

function CodeTable({
  projectId,
  title,
  entries,
}: {
  readonly projectId: string;
  readonly title: string;
  readonly entries: readonly CodeEntry[];
}) {
  const { t } = useTranslation();
  const link = useLinks(projectId);
  return (
    <section className="card">
      <div className="card-h">
        <h2>{title}</h2>
        <span className="badge plain t-gray">{entries.length}</span>
      </div>
      <div className="card-b flush">
        {entries.length === 0 ? (
          <p className="pad dim">{t('lookup.none')}</p>
        ) : (
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label={title}>
            <Table className="tbl">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th scope="col">{t('lookup.colCode')}</Table.Th>
                  <Table.Th scope="col">{t('lookup.colType')}</Table.Th>
                  <Table.Th scope="col">{t('lookup.colWhere')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {entries.map((e) => (
                  <Table.Tr key={e.code}>
                    <Table.Td>
                      <Link className="code" to={link.code(e.code)}>
                        {e.code}
                      </Link>
                    </Table.Td>
                    <Table.Td>{e.type}</Table.Td>
                    <Table.Td>
                      <Where projectId={projectId} entry={e} />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </div>
        )}
      </div>
    </section>
  );
}

/** CR có mã đang tra trong danh sách mã bị thay đổi hoặc trong danh sách tác động. */
function RelatedCrs({ projectId, code }: { readonly projectId: string; readonly code: string }) {
  const { t } = useTranslation();
  const crs = useCrs(projectId);
  const list = (crs.data ?? []).filter(
    (c) => c.changedCodes.includes(code) || c.impact.some((l) => l.code === code),
  );
  if (list.length === 0) return null;
  return (
    <section className="card" data-testid="related-crs">
      <div className="card-h">
        <h2>{t('lookup.relatedCrs')}</h2>
        <span className="badge plain t-gray">{list.length}</span>
      </div>
      <div className="card-b flush">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('lookup.relatedCrs')}>
          <Table className="tbl">
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">{t('cr.colCode')}</Table.Th>
                <Table.Th scope="col">{t('cr.colTitle')}</Table.Th>
                <Table.Th scope="col">{t('cr.colStatus')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {list.map((c) => (
                <Table.Tr key={c.code}>
                  <Table.Td>
                    <Link
                      className="code"
                      to={`/p/${encodeURIComponent(projectId)}/cr/${encodeURIComponent(c.code)}`}
                    >
                      {c.code}
                    </Link>
                  </Table.Td>
                  <Table.Td>{c.title}</Table.Td>
                  <Table.Td>
                    <CrBadge status={c.status} />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </div>
      </div>
    </section>
  );
}

function CodeCard({
  projectId,
  data,
}: {
  readonly projectId: string;
  readonly data: CodeNeighbors;
}) {
  const { t } = useTranslation();
  const e = data.entry;
  return (
    <>
      <section className="card" data-code={e.code}>
        <div className="card-h">
          <h2 className="code">{e.code}</h2>
          {e.status === 'active' && e.type !== 'CR' ? (
            <Button
              component={Link}
              size="xs"
              variant="default"
              to={`/p/${encodeURIComponent(projectId)}/cr/new?code=${encodeURIComponent(e.code)}`}
            >
              {t('lookup.createCr')}
            </Button>
          ) : null}
        </div>
        <div className="card-b">
          <dl className="kv">
            <dt>{t('lookup.type')}</dt>
            <dd>{t(`codeKind.${e.type}`, { defaultValue: e.type })}</dd>
            <dt>{t('lookup.declaredAt')}</dt>
            <dd>
              <Where projectId={projectId} entry={e} />{' '}
              <span className="dim">{t('lookup.line', { line: e.line })}</span>
            </dd>
            <dt>{t('lookup.status')}</dt>
            <dd>
              <span className={`badge ${e.status === 'active' ? 't-green' : 't-gray'}`}>
                {t(`lookup.status_${e.status}`)}
              </span>
              {e.reason ? <span className="dim"> {e.reason}</span> : null}
            </dd>
            {e.phase === undefined ? null : (
              <>
                <dt>{t('lookup.phase')}</dt>
                <dd>{e.phase}</dd>
              </>
            )}
          </dl>
        </div>
      </section>
      <div className="grid g2">
        <CodeTable projectId={projectId} title={t('lookup.upper')} entries={data.upper ?? []} />
        <CodeTable projectId={projectId} title={t('lookup.lower')} entries={data.lower ?? []} />
      </div>
      <RelatedCrs projectId={projectId} code={e.code} />
    </>
  );
}

function Results({
  projectId,
  entries,
}: {
  readonly projectId: string;
  readonly entries: readonly CodeEntry[];
}) {
  const { t } = useTranslation();
  return <CodeTable projectId={projectId} title={t('lookup.results')} entries={entries} />;
}

export function CodeLookup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projectId = '', code = '' } = useParams();
  const [params] = useSearchParams();
  const q = code === '' ? (params.get('q') ?? '') : '';
  const [input, setInput] = useState(code || q);
  const [shown, setShown] = useState(code || q);
  if (shown !== (code || q)) {
    // Mở mã khác từ một liên kết thì ô tìm hiện mã đó.
    setShown(code || q);
    setInput(code || q);
  }
  const session = useSession();
  const neighbors = useCodeNeighbors(projectId, code);
  const search = useSearchCodes(projectId, q);
  const link = useLinks(projectId);
  const notFound = (e: unknown) => isApiError(e) && e.status === 404;

  let state: DataStateName = 'default';
  if (code !== '') {
    state = notFound(neighbors.error) ? 'empty' : dataStateOf(neighbors);
  } else if (q !== '') {
    state = dataStateOf(search, (r) => r.length === 0);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = input.trim();
    if (value === '') return;
    // Gõ đúng một mã thì mở thẳng mã đó; còn lại là tìm theo tiền tố hoặc cụm từ.
    if (/^[A-Za-z]{2,4}(-[A-Za-z0-9]+)?-\d+(\.\d+)?$/.test(value)) {
      void navigate(link.code(value.toUpperCase()));
    } else {
      void navigate({
        pathname: `/p/${encodeURIComponent(projectId)}/trace/codes`,
        search: `?q=${encodeURIComponent(value)}`,
      });
    }
  };

  const empty = <EmptyState title={t('lookup.emptyTitle')}>{t('lookup.emptyBody')}</EmptyState>;

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-14" state={state}>
        <PageHeader title={t('lookup.title')} sub={t('lookup.sub')} />
        <div className="stack">
          <form className="toolbar" onSubmit={submit} role="search">
            <TextInput
              className="field grow"
              type="search"
              label={t('lookup.input')}
              placeholder="FR-PRJ-01"
              value={input}
              onChange={(e) => setInput(e.currentTarget.value)}
            />
            <Button type="submit">{t('lookup.submit')}</Button>
          </form>
          {state === 'loading' ? <LoadingBlock /> : null}
          {state === 'empty' ? empty : null}
          {state === 'error' ? (
            <ErrorAlert
              error={code !== '' ? neighbors.error : search.error}
              onRetry={() => void (code !== '' ? neighbors.refetch() : search.refetch())}
            />
          ) : null}
          {state === 'default' && code !== '' && neighbors.data ? (
            <CodeCard projectId={projectId} data={neighbors.data} />
          ) : null}
          {state === 'default' && code === '' && q !== '' && search.data ? (
            <Results projectId={projectId} entries={search.data} />
          ) : null}
        </div>
      </Screen>
    </AppShell>
  );
}
