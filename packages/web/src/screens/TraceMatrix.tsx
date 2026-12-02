/**
 * SCR-13 Ma trận truy vết (FR-TRC-06; TSK-040): chọn tầng bắt đầu và tầng kết thúc trong chuỗi của
 * FR-TRC-06, lọc pha, lọc tình trạng liên kết, tìm mã; mỗi dòng đi từ một mã của tầng bắt đầu, ô
 * trống tô đỏ "Thiếu"; tỷ lệ phủ từng cặp tầng theo BR-COR-21. Bộ lọc nằm ở chuỗi truy vấn.
 * Nút "Xuất XLSX", "Xuất HTML" (FR-TRC-08; TSK-063) xuất đúng tầng, pha, tình trạng, cụm tìm đang
 * hiển thị (DEF-P4-029). Nút "Chạy kiểm tra truy vết" gọi `checkTrace` (DEF-P4-012).
 */
import { Button, NativeSelect, Table, TextInput } from '@mantine/core';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { codeTraceLink } from './s5/task-text.js';

import {
  exportFileUrl,
  useCheckTrace,
  useCreateExport,
  useSession,
  useTraceMatrix,
  type MatrixRow,
  type TraceMatrix as Matrix,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import { formatPercent, totalCoverage, truncPercent } from './ProjectOverview.js';

/** Chuỗi tầng của FR-TRC-06; `FR+NFR` là một tầng. */
export const LAYERS = [
  'BO',
  'BRQ',
  'FR+NFR',
  'BR',
  'SCR',
  'API',
  'TC',
  'DEF',
  'REL',
  'UG',
] as const;
const PHASES = ['0', '1', '2', '3'] as const;
type Status = 'all' | 'gaps' | 'full';

const layerLabel = (l: string) => l.replace('+', ', ');
const hasGap = (r: MatrixRow) => r.cells.some((c) => c.length === 0);
const isEmpty = (m: Matrix) => m.rows.length === 0;

/** Đọc bộ lọc từ chuỗi truy vấn, giá trị sai thì về mặc định (BO tới FR, NFR). */
export function readFilter(params: URLSearchParams) {
  const idx = (v: string | null, fallback: number) => {
    const i = LAYERS.indexOf((v ?? '') as (typeof LAYERS)[number]);
    return i === -1 ? fallback : i;
  };
  const start = Math.min(idx(params.get('start'), 0), LAYERS.length - 2);
  let end = idx(params.get('end'), Math.min(start + 2, LAYERS.length - 1));
  if (end <= start) end = start + 1;
  const phase = PHASES.includes(params.get('phase') as never)
    ? (params.get('phase') as string)
    : '';
  const s = params.get('status');
  const status: Status = s === 'gaps' || s === 'full' ? s : 'all';
  return { start, end, phase, status, q: params.get('q') ?? '' };
}

function CodeLink({ projectId, code }: { readonly projectId: string; readonly code: string }) {
  return (
    <Link
      className="code"
      to={`/p/${encodeURIComponent(projectId)}/trace/codes/${encodeURIComponent(code)}`}
    >
      {code}
    </Link>
  );
}

interface BodyProps {
  readonly projectId: string;
  readonly matrix: Matrix;
  readonly columns: readonly string[];
  readonly status: Status;
  readonly q: string;
}

function MatrixBody({ projectId, matrix, columns, status, q }: BodyProps) {
  const { t, i18n } = useTranslation();
  const query = q.trim().toUpperCase();
  const rows = matrix.rows.filter(
    (r) =>
      (status === 'all' || (status === 'gaps') === hasGap(r)) &&
      (query === '' ||
        r.code.includes(query) ||
        r.cells.some((c) => c.some((x) => x.includes(query)))),
  );
  const sum = totalCoverage(matrix.coverage);
  const gaps = matrix.rows.filter(hasGap).length;
  const [first, ...rest] = columns;
  return (
    <>
      <div className="grid g4">
        <div className="stat" data-testid="stat-coverage">
          <span className="l">{t('matrix.statCoverage')}</span>
          <span className="v">
            {formatPercent(truncPercent(sum.covered, sum.total), i18n.language)}
          </span>
          <span className="h">
            {t('matrix.statCoverageHint', { covered: sum.covered, total: sum.total })}
          </span>
        </div>
        <div className="stat" data-testid="stat-gaps">
          <span className="l">{t('matrix.statGaps')}</span>
          <span className="v">{gaps}</span>
          <span className="h">
            {t('matrix.statGapsHint', { n: matrix.rows.length, layer: layerLabel(first ?? '') })}
          </span>
        </div>
        <div className="stat" data-testid="stat-pairs">
          <span className="l">{t('matrix.statPairs')}</span>
          {matrix.coverage.map((c) => (
            <span className="h" key={`${c.upper}-${c.lower}`}>
              {c.upper} → {c.lower}:{' '}
              {c.percent === undefined
                ? t('matrix.notApplicable')
                : formatPercent(Number(c.percent), i18n.language)}
            </span>
          ))}
        </div>
      </div>
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('matrix.table')}>
        <Table className="tbl">
          <caption>
            {t('matrix.caption', {
              shown: rows.length,
              total: matrix.rows.length,
              layer: layerLabel(first ?? ''),
            })}
          </caption>
          <Table.Thead>
            <Table.Tr>
              {columns.map((c) => (
                <Table.Th scope="col" key={c}>
                  {layerLabel(c)}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((r) => (
              <Table.Tr
                key={r.code}
                {...(hasGap(r) ? { className: 'flag' } : {})}
                data-row={r.code}
              >
                <Table.Td>
                  <CodeLink projectId={projectId} code={r.code} />
                  {/^FR-/.test(r.code) ? (
                    <>
                      {' '}
                      <Link
                        className="dim"
                        to={codeTraceLink(projectId, r.code)}
                        aria-label={t('matrix.toCodeOf', { code: r.code })}
                      >
                        {t('matrix.toCode')}
                      </Link>
                    </>
                  ) : null}
                </Table.Td>
                {rest.map((c, i) => {
                  const cell = r.cells[i] ?? [];
                  return (
                    <Table.Td key={c}>
                      {cell.length === 0 ? (
                        <span className="badge t-red">{t('matrix.missing')}</span>
                      ) : (
                        <span className="codes">
                          {cell.map((x) => (
                            <CodeLink key={x} projectId={projectId} code={x} />
                          ))}
                        </span>
                      )}
                    </Table.Td>
                  );
                })}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
    </>
  );
}

type ExportMutation = ReturnType<typeof useCreateExport>;

/** Bộ lọc đang hiển thị gửi kèm yêu cầu xuất (FR-TRC-08, DEF-P4-029). */
interface MatrixView {
  readonly layers: string;
  readonly phase: string;
  readonly status: Status;
  readonly q: string;
}

/** Hai nút xuất ma trận (FR-TRC-08): xuất đúng các dòng, cột đang hiển thị. */
function MatrixExportButtons({
  create,
  view,
}: {
  readonly create: ExportMutation;
  readonly view: MatrixView;
}) {
  const { t, i18n } = useTranslation();
  return (
    <>
      {(['xlsx', 'html'] as const).map((format) => (
        <Button
          key={format}
          variant="default"
          loading={create.isPending && create.variables.format === format}
          disabled={create.isPending}
          onClick={() =>
            create.mutate({
              kind: 'trace_matrix',
              format,
              language: i18n.language === 'en' ? 'en' : 'vi',
              layers: view.layers,
              ...(view.phase === '' ? {} : { phase: Number(view.phase) }),
              ...(view.status === 'all' ? {} : { status: view.status }),
              ...(view.q.trim() === '' ? {} : { query: view.q.trim() }),
            })
          }
        >
          {t(format === 'xlsx' ? 'matrix.exportXlsx' : 'matrix.exportHtml')}
        </Button>
      ))}
    </>
  );
}

/** Kết quả lần xuất gần nhất: lỗi, hoặc dòng báo kèm liên kết tải tệp. */
function MatrixExportResult({
  create,
  projectId,
}: {
  readonly create: ExportMutation;
  readonly projectId: string;
}) {
  const { t } = useTranslation();
  if (create.isError) return <ErrorAlert error={create.error} />;
  if (!create.data) return null;
  return (
    <div className="alert" role="status">
      {t('matrix.exported')}{' '}
      <a href={exportFileUrl(projectId, create.data.id)} download={create.data.fileName}>
        {create.data.fileName}
      </a>
    </div>
  );
}

export function TraceMatrix() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const session = useSession();
  const exporting = useCreateExport(projectId);
  const check = useCheckTrace(projectId);
  const f = readFilter(params);
  const columns = LAYERS.slice(f.start, f.end + 1);
  const layers = columns.join(',');
  // Lọc tình trạng ở trình duyệt để số mã thiếu liên kết và tổng số dòng luôn đúng.
  const matrix = useTraceMatrix(projectId, layers, f.phase, false);
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === '') next.delete(key);
    else next.set(key, value);
    if (key === 'start') next.delete('end');
    setParams(next, { replace: true });
  };
  const endOptions = useMemo(() => LAYERS.slice(f.start + 1), [f.start]);
  const base = `/p/${encodeURIComponent(projectId)}`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-13" state={dataStateOf(matrix, isEmpty)}>
        <PageHeader
          title={t('matrix.title')}
          sub={t('matrix.sub')}
          actions={
            <>
              <Button
                variant="default"
                loading={check.isPending || matrix.isFetching}
                onClick={() => check.mutate()}
              >
                {t('matrix.run')}
              </Button>
              <MatrixExportButtons
                create={exporting}
                view={{ layers, phase: f.phase, status: f.status, q: f.q }}
              />
            </>
          }
        />
        <div className="stack">
          {/* Người không có quyền chạy kiểm tra (Người ký, Người xem) thấy ERR-PRJ-05 (DEF-P4-012). */}
          {check.isError ? <ErrorAlert error={check.error} /> : null}
          <MatrixExportResult create={exporting} projectId={projectId} />
          <div className="toolbar">
            <NativeSelect
              className="field"
              label={t('matrix.start')}
              value={LAYERS[f.start]}
              data={LAYERS.slice(0, -1).map((l) => ({ value: l, label: layerLabel(l) }))}
              onChange={(e) => set('start', e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('matrix.end')}
              value={LAYERS[f.end]}
              data={endOptions.map((l) => ({ value: l, label: layerLabel(l) }))}
              onChange={(e) => set('end', e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('matrix.phase')}
              value={f.phase}
              data={[
                { value: '', label: t('matrix.allPhases') },
                ...PHASES.map((p) => ({ value: p, label: t('matrix.phaseN', { n: p }) })),
              ]}
              onChange={(e) => set('phase', e.currentTarget.value)}
            />
            <NativeSelect
              className="field"
              label={t('matrix.status')}
              value={f.status}
              data={(['all', 'gaps', 'full'] as const).map((s) => ({
                value: s,
                label: t(`matrix.status_${s}`),
              }))}
              onChange={(e) =>
                set('status', e.currentTarget.value === 'all' ? '' : e.currentTarget.value)
              }
            />
            <TextInput
              className="field"
              type="search"
              label={t('matrix.search')}
              placeholder="BRQ-COR-21"
              value={f.q}
              onChange={(e) => set('q', e.currentTarget.value)}
            />
          </div>
          <DataState
            query={matrix}
            isEmpty={isEmpty}
            empty={
              <EmptyState
                title={t('matrix.emptyTitle')}
                action={
                  <Button component={Link} to={base}>
                    {t('matrix.backToOverview')}
                  </Button>
                }
              >
                {t('matrix.emptyBody')}
              </EmptyState>
            }
          >
            {(data) => (
              <MatrixBody
                projectId={projectId}
                matrix={data}
                columns={columns}
                status={f.status}
                q={f.q}
              />
            )}
          </DataState>
        </div>
      </Screen>
    </AppShell>
  );
}
