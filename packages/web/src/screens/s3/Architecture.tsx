/**
 * SCR-42 Sơ đồ kiến trúc và CMP (FR-S3-04, FR-S3-05, FR-S3-12; TSK-096). Mọi quyền, chỉ đọc.
 *
 * Giai đoạn 3 không có điểm cuối riêng cho sơ đồ và bảng thành phần: màn hình đọc các TSD bản gốc
 * (`listDocuments` rồi `getDocument`, như SCR-33 đến SCR-36 đọc SRS) và lấy:
 * - sơ đồ 3 mức: khối `mermaid` ngay sau `<!-- sdlc:diagram type=context|container|component -->`;
 * - bảng thành phần: bảng `sdlc:table declares=CMP`;
 * - bảng công nghệ: bảng `declares=TECH`, hoặc bảng có cột tên và cột giấy phép (lõi chưa nhận loại
 *   `TECH` nên TSD có thể ghi bảng công nghệ không kèm chỉ thị).
 *
 * Tệp này cũng chứa phần dùng chung của SCR-42 đến SCR-46: đọc tài liệu theo loại, bảng Markdown,
 * đường dẫn mở biểu mẫu CR đã điền mã (FR-S3-13) và đường dẫn các màn hình giai đoạn 3.
 */
import { Tabs } from '@mantine/core';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import {
  keys,
  useApi,
  useDocuments,
  useSession,
  type DocumentMeta,
  type DocumentView,
} from '../../api/endpoints.js';
import { AppShell, PageHeader, S3_PATHS, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Mermaid } from '../../components/Mermaid.js';
import { CodeLink } from '../s2/SrsData.js';

// ---------------------------------------------------------------------------------------------
// Phần dùng chung của SCR-42 đến SCR-46

export const projectBase = (projectId: string) => `/p/${encodeURIComponent(projectId)}`;

/** Đường dẫn của một màn hình giai đoạn 3 (`S3_PATHS` của thanh điều hướng). */
export const s3Path = (base: string, screen: keyof typeof S3_PATHS) =>
  `${base}/stage/3/${S3_PATHS[screen]}`;

/**
 * Biểu mẫu CR trên SRS (SCR-16) đã điền mã FR, NFR hoặc API (FR-S3-13): dùng tham số `code` mà
 * biểu mẫu tạo CR đã nhận; biểu mẫu tự lập danh sách tác động (`previewImpact`, sơ đồ UC-13.5).
 */
export const crLink = (base: string, code: string) =>
  `${base}/cr/new?code=${encodeURIComponent(code)}`;

/** Tài liệu bản gốc còn hiệu lực của một loại. */
export const sourcesOf = (docs: readonly DocumentMeta[], type: DocumentMeta['type']) =>
  docs.filter((d) => d.type === type && d.translationOf === undefined && d.status !== 'retired');

export interface StageViews {
  readonly views: readonly DocumentView[] | undefined;
  readonly error: unknown;
  readonly refetch: () => void;
}

/** Nội dung các tài liệu bản gốc loại `type` của giai đoạn 3; `views` là `undefined` khi đang tải. */
export function useStageViews(projectId: string, type: 'TSD' | 'DDD'): StageViews {
  const api = useApi();
  const docs = useDocuments(projectId, 3);
  const sources = sourcesOf(docs.data ?? [], type);
  const views = useQueries({
    queries: sources.map((d) => ({
      queryKey: keys.document(projectId, d.docId, d.language),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        api.call(
          'getDocument',
          `/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(d.docId)}`,
          { signal, query: { language: d.language } },
        ),
    })),
  });
  const error = docs.error ?? views.find((v) => v.isError)?.error;
  const loaded = docs.data !== undefined && views.every((v) => v.data !== undefined);
  return {
    views: loaded ? views.map((v) => v.data as DocumentView) : undefined,
    error,
    refetch: () => {
      void docs.refetch();
      views.forEach((v) => void v.refetch());
    },
  };
}

/** Trạng thái màn hình theo dữ liệu tài liệu và một điều kiện rỗng. */
export function viewsState(data: StageViews, empty: boolean) {
  if (data.error) return 'error' as const;
  if (!data.views) return 'loading' as const;
  return empty ? ('empty' as const) : ('default' as const);
}

export interface MdRow {
  readonly cells: readonly string[];
  /** Dòng trong tệp, đếm từ 1. */
  readonly line: number;
}

export interface MdTable {
  readonly docId: string;
  /** Loại của chỉ thị `sdlc:table declares=X` đứng ngay trước bảng, nếu có. */
  readonly declares?: string;
  readonly header: readonly string[];
  readonly rows: readonly MdRow[];
}

const FENCE = /^\s*(`{3,}|~{3,})/;
const SEPARATOR = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

function splitCells(line: string): string[] {
  const t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return t.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

/** Mọi bảng Markdown ngoài khối mã của một tài liệu. Hàm thuần. */
export function markdownTables(docId: string, source: string): MdTable[] {
  const lines = source.split('\n');
  const out: MdTable[] = [];
  let fence: string | undefined;
  let declares: string | undefined;
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i] ?? '';
    const f = FENCE.exec(text);
    if (f) {
      const mark = f[1] ?? '';
      if (fence === undefined) fence = mark;
      else if (mark.startsWith(fence)) fence = undefined;
      continue;
    }
    if (fence !== undefined) continue;
    const d = /<!--\s*sdlc:table\s+declares=([A-Z]+)\b[^>]*-->/.exec(text);
    if (d) {
      declares = d[1];
      continue;
    }
    if (text.trim().startsWith('|') && SEPARATOR.test((lines[i + 1] ?? '').trim())) {
      const rows: MdRow[] = [];
      let j = i + 2;
      for (; j < lines.length && (lines[j] ?? '').trim().startsWith('|'); j++)
        rows.push({ cells: splitCells(lines[j] ?? ''), line: j + 1 });
      out.push({ docId, header: splitCells(text), rows, ...(declares ? { declares } : {}) });
      declares = undefined;
      i = j - 1;
      continue;
    }
    if (text.trim() !== '' && !text.trim().startsWith('<!--')) declares = undefined;
  }
  return out;
}

/** Chỉ số cột có tên khớp mẫu (bỏ dấu `*`), -1 khi không có. */
export function columnIndex(header: readonly string[], pattern: RegExp): number {
  return header.findIndex((h) => pattern.test(h.replace(/\*/g, '').trim()));
}

/** Ô thứ `i` đã bỏ dấu `` ` `` và `**`; rỗng khi cột không có. */
export const cellAt = (r: MdRow, i: number) =>
  i < 0 ? '' : (r.cells[i] ?? '').replace(/`/g, '').replace(/\*\*/g, '').trim();

/** Mã (FR, NFR, CMP, SCR, ERR, ...) xuất hiện trong một ô, theo thứ tự, không lặp. */
export function codesIn(text: string): string[] {
  return [...new Set(text.match(/\b[A-Z]{2,4}(?:-[A-Z0-9]+)?-[0-9]+(?:\.[0-9]+)?\b/g) ?? [])];
}

/** Danh sách mã, mỗi mã một liên kết tra cứu. */
export function CodeList({
  codes,
  base,
}: {
  readonly codes: readonly string[];
  readonly base: string;
}) {
  return (
    <>
      {codes.map((c, i) => (
        <span key={c}>
          {i > 0 ? ' ' : null}
          <CodeLink code={c} base={base} />
        </span>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Đọc TSD cho SCR-42

export const DIAGRAM_LEVELS = ['context', 'container', 'component'] as const;
export type DiagramLevel = (typeof DIAGRAM_LEVELS)[number];

export interface LevelDiagram {
  readonly docId: string;
  readonly level: DiagramLevel;
  /** `ref` của chỉ thị (tên hệ thống). */
  readonly ref: string;
  /** Dòng mở khối. */
  readonly line: number;
  readonly source: string;
}

const DIAGRAM_DIRECTIVE = /<!--\s*sdlc:diagram\s+type=([a-z-]+)(?:\s+ref=(.*?))?\s*-->/;

/** Sơ đồ kiến trúc 3 mức: khối `mermaid` ngay sau chỉ thị `sdlc:diagram` có loại của mức. */
export function levelDiagrams(docId: string, source: string): LevelDiagram[] {
  const lines = source.split('\n');
  const out: LevelDiagram[] = [];
  for (let i = 0; i < lines.length; i++) {
    const d = DIAGRAM_DIRECTIVE.exec(lines[i] ?? '');
    if (!d) continue;
    const level = DIAGRAM_LEVELS.find((l) => l === d[1]);
    let j = i + 1;
    while (j < lines.length && (lines[j] ?? '').trim() === '') j++;
    const open = /^\s*(`{3,}|~{3,})mermaid\s*$/.exec(lines[j] ?? '');
    if (!level || !open) continue;
    const fence = open[1] ?? '```';
    const body: string[] = [];
    let k = j + 1;
    for (; k < lines.length && !(lines[k] ?? '').trim().startsWith(fence); k++)
      body.push(lines[k] ?? '');
    out.push({ docId, level, ref: (d[2] ?? '').trim(), line: j + 1, source: body.join('\n') });
    i = k;
  }
  return out;
}

export interface CmpItem {
  readonly code: string;
  readonly name: string;
  readonly responsibility: string;
  readonly location: string;
  readonly phase: string;
  readonly docId: string;
  readonly line: number;
}

const CMP_COLS = {
  code: /^(mã|code|id)$/i,
  name: /^(tên|name|thành phần|component)$/i,
  responsibility: /^(trách nhiệm|responsibilit(y|ies))$/i,
  location: /^(gói mã nguồn|vị trí mã nguồn|thư mục|source( location| package)?|package|folder)$/i,
  phase: /^(pha|pha đầu tiên|phase|first phase)$/i,
};

/** Thành phần của bảng `declares=CMP` trong các TSD, theo thứ tự mã, không lặp mã. */
export function cmpItems(views: readonly DocumentView[]): CmpItem[] {
  const seen = new Map<string, CmpItem>();
  for (const v of views)
    for (const t of markdownTables(v.document.docId, v.source)) {
      if (t.declares !== 'CMP') continue;
      const col = (p: RegExp) => columnIndex(t.header, p);
      const c = {
        code: Math.max(col(CMP_COLS.code), 0),
        name: col(CMP_COLS.name),
        responsibility: col(CMP_COLS.responsibility),
        location: col(CMP_COLS.location),
        phase: col(CMP_COLS.phase),
      };
      for (const r of t.rows) {
        const code = cellAt(r, c.code);
        if (!/^CMP-\d+$/.test(code) || seen.has(code)) continue;
        seen.set(code, {
          code,
          name: cellAt(r, c.name),
          responsibility: cellAt(r, c.responsibility),
          location: cellAt(r, c.location),
          phase: cellAt(r, c.phase),
          docId: t.docId,
          line: r.line,
        });
      }
    }
  return [...seen.values()].sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }));
}

export interface TechItem {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  readonly reason: string;
  readonly adrs: readonly string[];
  readonly docId: string;
  readonly line: number;
}

const TECH_COLS = {
  name: /^(tên|name|công nghệ|technology)$/i,
  version: /^(phiên bản|version)$/i,
  license: /^(giấy phép|license|licence)$/i,
  reason: /^(lý do chọn|lý do|dùng cho|reason|rationale|used for)$/i,
  adr: /^adr$/i,
};

/** Công nghệ (FR-S3-05): bảng `declares=TECH`, hoặc bảng có cột tên và cột giấy phép. */
export function techItems(views: readonly DocumentView[]): TechItem[] {
  const out: TechItem[] = [];
  for (const v of views)
    for (const t of markdownTables(v.document.docId, v.source)) {
      const col = (p: RegExp) => columnIndex(t.header, p);
      const name = col(TECH_COLS.name);
      const license = col(TECH_COLS.license);
      if (t.declares !== 'TECH' && (t.declares !== undefined || name < 0 || license < 0)) continue;
      const version = col(TECH_COLS.version);
      const reason = col(TECH_COLS.reason);
      const adr = col(TECH_COLS.adr);
      for (const r of t.rows) {
        const n = cellAt(r, Math.max(name, 0));
        if (n === '') continue;
        out.push({
          name: n,
          version: cellAt(r, version),
          license: cellAt(r, license),
          reason: cellAt(r, reason),
          adrs: codesIn(cellAt(r, adr)),
          docId: t.docId,
          line: r.line,
        });
      }
    }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Màn hình

export function Architecture() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const data = useStageViews(projectId, 'TSD');
  const base = projectBase(projectId);
  const views = data.views ?? [];
  const diagrams = views.flatMap((v) => levelDiagrams(v.document.docId, v.source));
  const cmps = cmpItems(views);
  const techs = techItems(views);
  const state = viewsState(data, diagrams.length === 0 && cmps.length === 0);
  const firstLevel = DIAGRAM_LEVELS.find((l) => diagrams.some((d) => d.level === l));
  const [level, setLevel] = useState<string | null>(null);
  const current = level ?? firstLevel ?? DIAGRAM_LEVELS[0];

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-42" state={state}>
        <PageHeader
          title={t('s3b.arch.title')}
          sub={t('s3b.arch.sub')}
          actions={
            <Link className="btn" to={s3Path(base, 'assignment')}>
              {t('s3b.arch.toAssignment')}
            </Link>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={data.error} onRetry={data.refetch} />
        ) : state === 'loading' ? (
          <LoadingBlock rows={7} />
        ) : state === 'empty' ? (
          <EmptyState
            title={t('s3b.arch.emptyTitle')}
            action={
              <Link className="btn primary" to={s3Path(base, 'archOptions')}>
                {t('s3b.arch.toOptions')}
              </Link>
            }
          >
            {t('s3b.arch.emptyBody')}
          </EmptyState>
        ) : (
          <div className="stack">
            <Tabs value={current} onChange={setLevel} keepMounted={false}>
              <Tabs.List aria-label={t('s3b.arch.levels')}>
                {DIAGRAM_LEVELS.map((l) => (
                  <Tabs.Tab key={l} value={l}>
                    {t(`s3b.arch.level.${l}`)}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
              {DIAGRAM_LEVELS.map((l) => {
                const ds = diagrams.filter((d) => d.level === l);
                return (
                  <Tabs.Panel key={l} value={l} pt="sm">
                    {ds.length === 0 ? (
                      <p className="dim">{t('s3b.arch.noDiagram')}</p>
                    ) : (
                      <div className="stack">
                        {ds.map((d) => (
                          <section
                            key={`${d.docId}:${d.line}`}
                            className="card"
                            tabIndex={0}
                            role="region"
                            aria-label={t(`s3b.arch.diagramOf.${l}`)}
                            data-diagram={`${d.docId}:${d.line}`}
                          >
                            <div className="card-b">
                              <Mermaid key={d.source} code={d.source} />
                              <p className="dim">
                                <Link to={`${base}/doc/${encodeURIComponent(d.docId)}`}>
                                  {t('s3b.common.at', { doc: d.docId, line: d.line })}
                                </Link>
                              </p>
                            </div>
                          </section>
                        ))}
                      </div>
                    )}
                  </Tabs.Panel>
                );
              })}
            </Tabs>
            <section className="card">
              <div className="card-h">
                <h2>{t('s3b.arch.cmps')}</h2>
              </div>
              <div className="card-b flush">
                {cmps.length === 0 ? (
                  <p className="dim card-b">{t('s3b.arch.noCmps')}</p>
                ) : (
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.arch.cmps')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.arch.colCode')}</th>
                          <th scope="col">{t('s3b.arch.colName')}</th>
                          <th scope="col">{t('s3b.arch.colResponsibility')}</th>
                          <th scope="col">{t('s3b.arch.colLocation')}</th>
                          <th scope="col" className="num">
                            {t('s3b.arch.colPhase')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {cmps.map((c) => (
                          <tr key={c.code} data-code={c.code}>
                            <td>
                              <CodeLink code={c.code} base={base} />
                            </td>
                            <td>{c.name}</td>
                            <td>{c.responsibility}</td>
                            <td>
                              {c.location ? <span className="code">{c.location}</span> : null}
                            </td>
                            <td className="num">{c.phase}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
            <section className="card">
              <div className="card-h">
                <h2>{t('s3b.arch.techs')}</h2>
              </div>
              <div className="card-b flush">
                {techs.length === 0 ? (
                  <p className="dim card-b">{t('s3b.arch.noTechs')}</p>
                ) : (
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.arch.techs')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.arch.colTech')}</th>
                          <th scope="col">{t('s3b.arch.colVersion')}</th>
                          <th scope="col">{t('s3b.arch.colLicense')}</th>
                          <th scope="col">{t('s3b.arch.colReason')}</th>
                          <th scope="col">{t('s3b.arch.colAdr')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {techs.map((x) => (
                          <tr key={`${x.docId}:${x.line}`}>
                            <td>{x.name}</td>
                            <td>{x.version}</td>
                            <td>{x.license}</td>
                            <td>{x.reason}</td>
                            <td>
                              <CodeList codes={x.adrs} base={base} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
