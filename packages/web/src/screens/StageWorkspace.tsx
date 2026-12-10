/**
 * SCR-06 Không gian làm việc của giai đoạn (FR-GAT-02, FR-DOC-04; TSK-050): trạng thái cổng, tài
 * liệu Đã ký làm đầu vào, tài liệu của giai đoạn kèm trạng thái tính (mục 4.2 của DDD-00), nút nộp
 * vào cổng và lần chạy tác tử đang chạy (`getStageWorkspace`).
 *
 * Giai đoạn Chưa mở hiện lý do: các cổng đứng trước phải Đã ký (BR-COR-25, `STAGE_PREREQUISITES`
 * của CMP-04); nút nộp bị khóa.
 */
import { Button, Table } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import {
  useGates,
  useSession,
  useStageWorkspace,
  useStartRun,
  useSubmissions,
  useSubmitToGate,
  type DocumentMeta,
  type GateState,
  type StageWorkspace as Workspace,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, ErrorAlert } from '../components/DataState.js';
import { Badge, GateBadge, type Tone } from '../components/StatusBadge.js';

/** Cổng phải Đã ký trước khi giai đoạn mở (bản sao `STAGE_PREREQUISITES` của lõi, phần đầu cổng 6). */
export const PREREQUISITES: Readonly<Record<number, readonly number[]>> = {
  1: [],
  2: [1],
  3: [2],
  4: [2],
  5: [3, 4],
  6: [2],
  7: [6],
  8: [6],
};

/** Màu của trạng thái tài liệu (mục 4.2 của DDD-00). */
export const DOC_TONE: Readonly<Record<DocumentMeta['status'], Tone>> = {
  draft: 'blue',
  awaiting_sign: 'yellow',
  signed: 'green',
  needs_update: 'yellow',
  retired: 'gray',
};

export function DocStatusBadge({ status }: { readonly status: DocumentMeta['status'] }) {
  const { t } = useTranslation();
  return <Badge tone={DOC_TONE[status]}>{t(`docStatus.${status}`)}</Badge>;
}

/** Một dòng mỗi tài liệu: hai bản ngôn ngữ gộp lại, trạng thái lấy theo bản gốc. */
export interface DocRow {
  readonly doc: DocumentMeta;
  readonly languages: readonly DocumentMeta['language'][];
}

export function groupDocs(docs: readonly DocumentMeta[]): DocRow[] {
  const rows = new Map<string, { doc: DocumentMeta; languages: DocumentMeta['language'][] }>();
  for (const d of docs) {
    const row = rows.get(d.docId);
    if (row === undefined) {
      rows.set(d.docId, { doc: d, languages: [d.language] });
      continue;
    }
    row.languages.push(d.language);
    if (d.translationOf === undefined && row.doc.translationOf !== undefined) row.doc = d;
  }
  return [...rows.values()];
}

/**
 * Giai đoạn không có loại tài liệu nào: cổng nộp không kèm tài liệu (cổng 5, nội dung là mã nguồn;
 * TSK-141).
 */
export const NO_DOC_STAGES: readonly number[] = [5];

/** Tài liệu được nộp: mọi tài liệu của giai đoạn trừ tài liệu đã ngừng dùng. */
export function submittable(ws: Workspace): string[] {
  return groupDocs(ws.documents)
    .filter((r) => r.doc.status !== 'retired')
    .map((r) => r.doc.docId);
}

function DocTable({
  rows,
  base,
  label,
}: {
  readonly rows: readonly DocRow[];
  readonly base: string;
  readonly label: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={label}>
      <Table className="tbl">
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">{t('docs.colId')}</Table.Th>
            <Table.Th scope="col">{t('docs.colTitle')}</Table.Th>
            <Table.Th scope="col">{t('docs.colVersion')}</Table.Th>
            <Table.Th scope="col">{t('workspace.colStatus')}</Table.Th>
            <Table.Th scope="col">{t('docs.colLang')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map(({ doc, languages }) => (
            <Table.Tr key={doc.docId} data-doc={doc.docId}>
              <Table.Td>
                <Link
                  className="code"
                  to={`${base}/doc/${encodeURIComponent(doc.docId)}?lang=${doc.language}`}
                >
                  {doc.docId}
                </Link>
              </Table.Td>
              <Table.Td>{doc.title}</Table.Td>
              <Table.Td>{doc.version}</Table.Td>
              <Table.Td>
                <DocStatusBadge status={doc.status} />
              </Table.Td>
              <Table.Td>{languages.map((l) => l.toUpperCase()).join(', ')}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

function GateCard({ gate, base }: { readonly gate: GateState; readonly base: string }) {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const g = `${base}/gate/${gate.gate}`;
  const seq = gate.lastSubmission;
  // Lần nộp gần nhất bị trả lại: người soạn thấy ai trả lại và lý do (FR-GAT-08).
  const subs = useSubmissions(projectId, gate.gate);
  const returned = subs.data?.find((s) => s.seq === seq)?.returned;
  return (
    <section className="card" data-testid="gate-card">
      <div className="card-h">
        <h2>{t('gate.label', { n: gate.gate })}</h2>
      </div>
      <div className="card-b stack">
        <dl className="kv">
          <dt>{t('workspace.gateStatus')}</dt>
          <dd>
            <GateBadge status={gate.status} />
          </dd>
          <dt>{t('workspace.lastSubmission')}</dt>
          <dd>{seq === undefined ? t('workspace.none') : `#${seq}`}</dd>
          {gate.missingSignRoles && gate.missingSignRoles.length > 0 ? (
            <>
              <dt>{t('workspace.missingRoles')}</dt>
              <dd>{gate.missingSignRoles.join(', ')}</dd>
            </>
          ) : null}
        </dl>
        {returned ? (
          <div className="alert t-yellow" role="status" data-testid="returned">
            <span className="a-t">
              {t('workspace.returnedTitle', {
                seq: returned.submissionSeq,
                role: returned.signRole,
              })}
            </span>
            <span>{t('workspace.returnedBody', { by: returned.by, reason: returned.reason })}</span>
          </div>
        ) : null}
        <div className="row">
          {seq === undefined ? null : (
            <>
              <Link className="btn sm" to={`${g}/checks/${seq}`}>
                {t('workspace.viewChecks')}
              </Link>
              <Link className="btn sm" to={`${g}/sign/${seq}`}>
                {t('workspace.sign')}
              </Link>
            </>
          )}
          <Link className="btn sm" to={`${g}/signoffs`}>
            {t('workspace.history')}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Tác tử của giai đoạn kèm nút Chạy (`startRun`); chạy xong một lần bấm thì sang SCR-22. */
function AgentsCard({ ws, base }: { readonly ws: Workspace; readonly base: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projectId = '' } = useParams();
  const start = useStartRun(projectId);
  const busy = ws.activeRun !== undefined || ws.gate.status === 'not_open';
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('workspace.agents')}</h2>
      </div>
      <div className="card-b">
        <div className="stack">
          {start.isError ? <ErrorAlert error={start.error} /> : null}
          <ul className="stack tight">
            {ws.agentTypes.map((a) => (
              <li key={a} className="row between">
                <span>{t(`agentType.${a}`, { defaultValue: a })}</span>
                {a === 'review' ? null : (
                  <Button
                    size="xs"
                    variant="default"
                    disabled={busy}
                    loading={start.isPending && start.variables.agentType === a}
                    aria-label={t('workspace.runAgent', {
                      agent: t(`agentType.${a}`, { defaultValue: a }),
                    })}
                    onClick={() =>
                      start.mutate(
                        { stage: ws.stage, agentType: a },
                        {
                          onSuccess: (r) =>
                            void navigate(`${base}/runs/${encodeURIComponent(r.runId)}`),
                        },
                      )
                    }
                  >
                    {t('workspace.run')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function WorkspaceBody({ ws, base }: { readonly ws: Workspace; readonly base: string }) {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const notOpen = ws.gate.status === 'not_open';
  const before = PREREQUISITES[ws.stage] ?? [];
  // Cổng còn thiếu (ERR-GAT-01): cổng đứng trước chưa Đã ký.
  const gates = useGates(projectId);
  const missing = before.filter((n) => {
    const st = gates.data?.find((g) => g.gate === n)?.status;
    return st !== undefined && st !== 'signed' && st !== 'reopened';
  });
  return (
    <div className="split">
      <div className="stack">
        {notOpen ? (
          <div className="alert t-yellow" role="status" data-testid="not-open">
            <span className="a-t">{t('workspace.notOpenTitle')}</span>
            <span>
              {t('workspace.notOpenBody', {
                gates: before.map((n) => t('gate.label', { n })).join(', '),
              })}
            </span>
            {missing.length > 0 ? (
              <span data-testid="missing-gates">
                {t('workspace.notOpenMissing', {
                  gates: missing.map((n) => t('gate.label', { n })).join(', '),
                })}
              </span>
            ) : null}
          </div>
        ) : null}
        {ws.gate.status === 'reopened' && ws.gate.reopenedBy?.length ? (
          <div className="alert t-yellow" role="status">
            <span className="a-t">{t('workspace.reopenedTitle', { n: ws.gate.gate })}</span>
            <span>{t('workspace.reopenedBody', { crs: ws.gate.reopenedBy.join(', ') })}</span>
          </div>
        ) : null}
        {ws.activeRun ? (
          <div className="alert t-blue" role="status" data-testid="active-run">
            <span className="a-t">{t('workspace.runningTitle')}</span>
            <span>
              {t('workspace.runningBody', {
                agent: ws.activeRun.agentType,
                run: ws.activeRun.runId,
              })}
            </span>
            <Link to={`${base}/runs/${encodeURIComponent(ws.activeRun.runId)}`}>
              {t('workspace.viewRun')}
            </Link>
          </div>
        ) : null}
        {before.length > 0 ? (
          <section className="card">
            <div className="card-h">
              <h2>{t('workspace.inputs')}</h2>
            </div>
            <div className="card-b flush">
              {ws.inputs.length === 0 ? (
                <p className="card-b dim">{t('workspace.noInputs')}</p>
              ) : (
                <DocTable rows={groupDocs(ws.inputs)} base={base} label={t('workspace.inputs')} />
              )}
            </div>
          </section>
        ) : null}
        <section className="card">
          <div className="card-h">
            <h2>{t('docs.title')}</h2>
            {ws.documents.length > 0 ? (
              <Button
                component={Link}
                to={`${base}/export?stage=${ws.stage}`}
                size="xs"
                variant="default"
              >
                {t('nav.export')}
              </Button>
            ) : null}
          </div>
          <div className="card-b flush">
            {ws.documents.length === 0 ? (
              <div className="card-b">
                <p className="dim">{t('docs.emptyBody')}</p>
              </div>
            ) : (
              <DocTable rows={groupDocs(ws.documents)} base={base} label={t('docs.title')} />
            )}
          </div>
        </section>
      </div>
      <div className="stack">
        <GateCard gate={ws.gate} base={base} />
        {ws.agentTypes.length > 0 ? <AgentsCard ws={ws} base={base} /> : null}
      </div>
    </div>
  );
}

export function StageWorkspace() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { projectId = '', n = '1' } = useParams();
  const stage = Number(n);
  const session = useSession();
  const ws = useStageWorkspace(projectId, stage);
  const [progress, setProgress] = useState<string | undefined>();
  const submit = useSubmitToGate(projectId, stage, setProgress);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const data = ws.data;
  const docIds = data ? submittable(data) : [];
  const canSubmit =
    data !== undefined &&
    data.gate.status !== 'not_open' &&
    (docIds.length > 0 || NO_DOC_STAGES.includes(stage));
  const onSubmit = () =>
    submit.mutate(
      { documents: docIds },
      {
        onSuccess: (s) => void navigate(`${base}/gate/${stage}/checks/${s.seq}`),
      },
    );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-06" state={dataStateOf(ws)}>
        <PageHeader
          crumbs={
            <>
              <Link to={base}>{t('nav.overview')}</Link> /
            </>
          }
          title={t('stage.numbered', { n: stage, name: t(`stage.${stage}`) })}
          sub={t('workspace.sub')}
          actions={
            <Button onClick={onSubmit} disabled={!canSubmit} loading={submit.isPending}>
              {t('workspace.submit')}
            </Button>
          }
        />
        {submit.isPending && (progress === 'checks' || progress === 'review') ? (
          <p className="dim" role="status" data-testid="job-progress">
            {t(`workspace.progress.${progress}`)}
          </p>
        ) : null}
        {submit.isError ? <ErrorAlert error={submit.error} /> : null}
        <DataState query={ws}>{(w) => <WorkspaceBody ws={w} base={base} />}</DataState>
      </Screen>
    </AppShell>
  );
}
