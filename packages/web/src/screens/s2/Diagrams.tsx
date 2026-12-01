/**
 * SCR-36 Sơ đồ (FR-S2-11; TSK-087). Mọi quyền.
 *
 * Liệt kê khối mermaid của các SRS bản gốc, đếm theo loại (lưu đồ, tuần tự, trạng thái, quan hệ thực
 * thể). Chọn một sơ đồ thì hiện hình (vẽ phía trình duyệt) và mô tả nguồn; người dùng sửa thử mô tả
 * rồi "Vẽ lại" qua máy chủ (`renderDiagram`, CMP-19). Lỗi cú pháp là ERR-S2-04 kèm dòng; tình trạng
 * của mỗi sơ đồ đã vẽ ghi ở cột "Tình trạng". Sửa thử không ghi vào tài liệu.
 */
import { Button, Textarea } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { isApiError } from '../../api/client.js';
import { useSession, type DocumentView } from '../../api/endpoints.js';
import { useRenderDiagram } from '../../api/s2.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Mermaid } from '../../components/Mermaid.js';
import { Badge } from '../../components/StatusBadge.js';
import { diagramBlocks, diagramKind, type DiagramBlock, type DiagramKind } from './s2-text.js';
import { docLink, srsState, useSrsViews } from './SrsData.js';

export const DIAGRAM_KINDS: readonly DiagramKind[] = [
  'flowchart',
  'sequence',
  'state',
  'er',
  'other',
];
/** Loại sơ đồ máy chủ vẽ được (`renderDiagram`.type). */
const SERVER_TYPE: Partial<Record<DiagramKind, 'flowchart' | 'sequence' | 'state'>> = {
  flowchart: 'flowchart',
  sequence: 'sequence',
  state: 'state',
};
export const SOURCE_MAX = 20_000;

type Status = { ok: true } | { ok: false; line?: number; reason?: string };

const keyOf = (b: DiagramBlock) => `${b.docId}:${b.line}`;

export function allDiagrams(views: readonly DocumentView[]): DiagramBlock[] {
  return views.flatMap((v) => diagramBlocks(v.document.docId, v.source));
}

export function Diagrams() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const data = useSrsViews(projectId);
  const render = useRenderDiagram(projectId);
  const [selected, setSelected] = useState<string | undefined>();
  const [draft, setDraft] = useState<{ key: string; source: string } | undefined>();
  const [status, setStatus] = useState<Record<string, Status>>({});
  const base = `/p/${encodeURIComponent(projectId)}`;
  const views = data.views ?? [];
  const blocks = data.views ? allDiagrams(views) : undefined;
  const state = srsState(data, blocks !== undefined && blocks.length === 0);
  const current = blocks?.find((b) => keyOf(b) === selected) ?? blocks?.[0];
  const source = current && draft?.key === keyOf(current) ? draft.source : (current?.source ?? '');
  const type = SERVER_TYPE[diagramKind(source)];
  const currentStatus = current ? status[keyOf(current)] : undefined;

  const redraw = () => {
    if (!current || !type) return;
    const key = keyOf(current);
    render.mutate(
      { source, type },
      {
        onSuccess: () => setStatus((s) => ({ ...s, [key]: { ok: true } })),
        onError: (e) => {
          if (!isApiError(e) || e.code !== 'ERR-S2-04') return;
          const line = Number(e.details['line']);
          setStatus((s) => ({
            ...s,
            [key]: {
              ok: false,
              ...(Number.isFinite(line) && line > 0 ? { line } : {}),
              reason: String(e.details['reason'] ?? ''),
            },
          }));
        },
      },
    );
  };

  const statusBadge = (s: Status | undefined) =>
    s === undefined ? (
      <Badge tone="gray">{t('s2.diagrams.notChecked')}</Badge>
    ) : s.ok ? (
      <Badge tone="green">{t('s2.diagrams.ok')}</Badge>
    ) : (
      <Badge tone="red">{t('s2.diagrams.syntax')}</Badge>
    );

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-36" state={state}>
        <PageHeader
          title={t('s2.diagrams.title')}
          sub={t('s2.diagrams.sub')}
          actions={
            <Link className="btn" to={`${base}/stage/2/quality`}>
              {t('s2.diagrams.toQuality')}
            </Link>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={data.error} onRetry={data.refetch} />
        ) : state === 'loading' || !blocks ? (
          <LoadingBlock />
        ) : state === 'empty' || !current ? (
          <EmptyState title={t('s2.diagrams.emptyTitle')}>{t('s2.diagrams.emptyBody')}</EmptyState>
        ) : (
          <div className="stack">
            <div className="row" data-testid="diagram-counts">
              {DIAGRAM_KINDS.map((k) => {
                const n = blocks.filter((b) => b.kind === k).length;
                return n > 0 || k !== 'other' ? (
                  <Badge key={k} tone="blue">{`${t(`s2.diagrams.kind.${k}`)} ${n}`}</Badge>
                ) : null;
              })}
            </div>
            <section className="card">
              <div className="card-h">
                <h2>{t('s2.diagrams.list')}</h2>
              </div>
              <div className="card-b flush">
                <div
                  className="tbl-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t('s2.diagrams.list')}
                >
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th scope="col">{t('s2.diagrams.colName')}</th>
                        <th scope="col">{t('s2.diagrams.colKind')}</th>
                        <th scope="col">{t('s2.diagrams.colDoc')}</th>
                        <th scope="col">{t('s2.diagrams.colStatus')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {blocks.map((b) => (
                        <tr key={keyOf(b)} data-diagram={keyOf(b)} aria-selected={b === current}>
                          <td>
                            <Button
                              variant="subtle"
                              size="compact-sm"
                              onClick={() => {
                                setSelected(keyOf(b));
                                render.reset();
                              }}
                            >
                              {b.heading || t('s2.diagrams.untitled')}
                            </Button>
                          </td>
                          <td>{t(`s2.diagrams.kind.${b.kind}`)}</td>
                          <td>
                            <Link
                              to={docLink(
                                base,
                                views.find((v) => v.document.docId === b.docId),
                                b.docId,
                                b.line,
                              )}
                            >
                              {t('s2.diagrams.at', { doc: b.docId, line: b.line })}
                            </Link>
                          </td>
                          <td>{statusBadge(status[keyOf(b)])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
            <section className="card" aria-label={t('s2.diagrams.view')}>
              <div className="card-h">
                <h2>{current.heading || t('s2.diagrams.untitled')}</h2>
                {statusBadge(currentStatus)}
              </div>
              <div className="card-b stack">
                {currentStatus && !currentStatus.ok ? (
                  <div className="alert t-red" role="alert" data-err="ERR-S2-04">
                    <span>
                      {t('s2.diagrams.syntaxAt', {
                        line: currentStatus.line ?? '?',
                        reason: currentStatus.reason ?? '',
                      })}
                    </span>
                  </div>
                ) : null}
                {render.isError &&
                !(isApiError(render.error) && render.error.code === 'ERR-S2-04') ? (
                  <ErrorAlert error={render.error} />
                ) : null}
                <Mermaid key={source} code={source} />
                <Textarea
                  label={t('s2.diagrams.source')}
                  description={t('s2.diagrams.sourceHint')}
                  inputWrapperOrder={['label', 'input', 'description', 'error']}
                  autosize
                  minRows={4}
                  maxLength={SOURCE_MAX}
                  value={source}
                  onChange={(e) => setDraft({ key: keyOf(current), source: e.currentTarget.value })}
                  styles={{ input: { fontFamily: 'var(--mantine-font-family-monospace)' } }}
                />
                <div className="row">
                  <Button loading={render.isPending} disabled={!type} onClick={redraw}>
                    {t('s2.diagrams.redraw')}
                  </Button>
                  {!type ? <span className="dim">{t('s2.diagrams.clientOnly')}</span> : null}
                </div>
              </div>
            </section>
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
