/**
 * SCR-48 Luồng màn hình (FR-S4-02; mục 7.1 của SRS-04; TSK-103). Mọi quyền.
 *
 * Đọc `listScreenFlows` (`docs/UIUX/flows.yaml`, một luồng cho mỗi UC). Bảng liệt kê các luồng, lọc
 * theo mã UC, tên hoặc mã SCR; luồng đang chọn (tham số `uc` của địa chỉ, mặc định luồng đầu tiên)
 * được vẽ thành sơ đồ Mermaid: mỗi nút là một SCR, mỗi cạnh là một thao tác chuyển màn hình. Sơ đồ
 * vẽ ở chế độ `strict` nên không gắn được sự kiện bấm lên nút; dưới sơ đồ có một nút "Mở thiết kế của
 * SCR-nn" cho mỗi nút của luồng, mở SCR-50 ở đúng màn hình đó. Tên SCR trên nút lấy từ
 * `listScreenDesigns` khi đọc được (không chặn sơ đồ).
 */
import { Button, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import { useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { dataStateOf, EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Mermaid } from '../../components/Mermaid.js';
import {
  s4Link,
  useScreenDesigns,
  useScreenFlows,
  type ScreenDesignView,
  type ScreenFlow,
} from './DesignTokens.js';

/** Nhãn an toàn trong chuỗi có ngoặc kép của Mermaid. Hàm thuần. */
export function mermaidLabel(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '#amp;')
    .replace(/"/g, '#quot;')
    .replace(/</g, '#lt;')
    .replace(/>/g, '#gt;')
    .replace(/\|/g, '#124;');
}

/**
 * Mã Mermaid của một luồng: `flowchart LR`, mỗi SCR một nút (mã, xuống dòng, tên nếu biết), mỗi cạnh
 * một mũi tên mang tên thao tác. Nút của cạnh không có trong `nodes` vẫn được vẽ. Hàm thuần.
 */
export function flowMermaid(
  flow: ScreenFlow,
  names: ReadonlyMap<string, string> = new Map(),
): string {
  const ids = new Map<string, string>();
  const idOf = (scr: string) => {
    let id = ids.get(scr);
    if (id === undefined) {
      id = `n${ids.size}`;
      ids.set(scr, id);
    }
    return id;
  };
  for (const n of flow.nodes) idOf(n);
  for (const e of flow.edges) {
    idOf(e.from);
    idOf(e.to);
  }
  const lines = ['flowchart LR'];
  for (const [scr, id] of ids) {
    const name = names.get(scr);
    const label = name ? `${mermaidLabel(scr)}<br/>${mermaidLabel(name)}` : mermaidLabel(scr);
    lines.push(`  ${id}["${label}"]`);
  }
  for (const e of flow.edges) {
    const action = mermaidLabel(e.action);
    const arrow = action === '' ? '-->' : `-->|"${action}"|`;
    lines.push(`  ${idOf(e.from)} ${arrow} ${idOf(e.to)}`);
  }
  return lines.join('\n');
}

/** Luồng khớp chuỗi lọc (mã UC, tên, mã SCR của nút; không phân biệt hoa thường). Hàm thuần. */
export function filterFlows(flows: readonly ScreenFlow[], q: string): ScreenFlow[] {
  const needle = q.trim().toLocaleLowerCase('vi');
  if (needle === '') return [...flows];
  return flows.filter((f) =>
    [f.uc, f.name ?? '', ...f.nodes].some((s) => s.toLocaleLowerCase('vi').includes(needle)),
  );
}

/** Tên SCR theo mã, từ các dòng của `listScreenDesigns`. Hàm thuần. */
export function screenNames(rows: readonly ScreenDesignView[] | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of rows ?? []) if (r.name !== undefined && !out.has(r.scr)) out.set(r.scr, r.name);
  return out;
}

function FlowCard({
  flow,
  names,
  projectId,
}: {
  readonly flow: ScreenFlow;
  readonly names: ReadonlyMap<string, string>;
  readonly projectId: string;
}) {
  const { t } = useTranslation();
  const code = flowMermaid(flow, names);
  const label = t('s4a.flows.diagramLabel', { uc: flow.uc });
  return (
    <section className="card" data-testid="flow-card" data-uc={flow.uc}>
      <div className="card-h">
        <h2>{flow.name ? `${flow.uc}: ${flow.name}` : flow.uc}</h2>
      </div>
      <div className="card-b">
        <div className="diagram" tabIndex={0} role="region" aria-label={label}>
          <Mermaid key={code} code={code} />
        </div>
        <div className="row">
          {flow.nodes.map((scr) => (
            <Link key={scr} className="btn sm" to={s4Link(projectId, 'prototype', scr)}>
              {t('s4a.flows.openDesign', { scr })}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ScreenFlows() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useScreenFlows(projectId);
  const designs = useScreenDesigns(projectId);
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const state = dataStateOf(query, (l) => l.length === 0);
  const all = query.data ?? [];
  const shown = filterFlows(all, q);
  const selected = shown.find((f) => f.uc === params.get('uc')) ?? shown[0];
  const names = screenNames(designs.data);
  const setParam = (key: string, value: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (value === '') next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-48" state={state}>
        <PageHeader
          title={t('s4a.flows.title')}
          sub={t('s4a.flows.sub')}
          actions={
            <Link className="btn" to={s4Link(projectId, 'screenList')}>
              {t('s4a.flows.toList')}
            </Link>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={6} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s4a.flows.emptyTitle')}
            action={
              <Link className="btn primary" to={s4Link(projectId, 'designTokens')}>
                {t('s4a.flows.toTokens')}
              </Link>
            }
          >
            {t('s4a.flows.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' ? (
          <div className="stack">
            <div className="toolbar">
              <TextInput
                className="field"
                type="search"
                label={t('s4a.flows.filter')}
                placeholder="UC-14.4, SCR-50"
                value={q}
                onChange={(e) => setParam('q', e.currentTarget.value)}
              />
            </div>
            <div
              className="tbl-wrap"
              tabIndex={0}
              role="region"
              aria-label={t('s4a.flows.tableLabel')}
            >
              <table className="tbl">
                <caption>
                  {t('s4a.flows.caption', { shown: shown.length, total: all.length })}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{t('s4a.flows.uc')}</th>
                    <th scope="col">{t('s4a.flows.name')}</th>
                    <th scope="col" className="num">
                      {t('s4a.flows.nodes')}
                    </th>
                    <th scope="col" className="num">
                      {t('s4a.flows.edges')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((f) => (
                    <tr key={f.uc} className={f === selected ? 'flag' : undefined} data-uc={f.uc}>
                      <td>
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          className="mono"
                          aria-pressed={f === selected}
                          onClick={() => setParam('uc', f.uc)}
                        >
                          {f.uc}
                        </Button>
                      </td>
                      <td>{f.name}</td>
                      <td className="num">{f.nodes.length}</td>
                      <td className="num">{f.edges.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {selected ? (
              <FlowCard flow={selected} names={names} projectId={projectId} />
            ) : (
              <p className="dim">{t('s4a.flows.noMatch')}</p>
            )}
          </div>
        ) : null}
      </Screen>
    </AppShell>
  );
}
