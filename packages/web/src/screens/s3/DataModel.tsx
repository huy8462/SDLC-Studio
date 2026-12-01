/**
 * SCR-44 Mô hình dữ liệu (FR-S3-07; TSK-096). Mọi quyền, chỉ đọc.
 *
 * Thực thể đọc từ `getDataModel` (`entities.yaml` kèm `usedBy` và `unused`, mục 5.6 của DDD-03).
 * Sơ đồ quan hệ thực thể của từng tài liệu DDD được dựng lại ở trình duyệt theo đúng quy tắc của bộ sinh
 * DDD (mỗi thuộc tính có kiểu là tên một thực thể khác, hoặc `ref:`/`list:`, là một quan hệ) và vẽ
 * bằng thành phần mermaid dùng chung. Chọn một thực thể thì hiện bảng thuộc tính và nơi sử dụng;
 * thực thể không được dùng (CHK-S3-09) có nhãn cảnh báo.
 */
import { Select } from '@mantine/core';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import type { ApiError } from '../../api/client.js';
import { useApi, useSession } from '../../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../../components/AppShell.js';
import { dataStateOf, EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Mermaid } from '../../components/Mermaid.js';
import { Badge } from '../../components/StatusBadge.js';
import { CodeLink } from '../s2/SrsData.js';
import { projectBase, s3Path } from './Architecture.js';

export interface EntityField {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly constraint?: string;
  readonly description: string;
}

/** Thực thể của `getDataModel` (lược đồ `entities` là đối tượng tự do). */
export interface DataEntity {
  readonly name: string;
  readonly title: string;
  /** Mã tài liệu DDD: `DDD-nn` hoặc `DDD-TQ`. */
  readonly doc: string;
  readonly store: string;
  readonly cmp: string;
  readonly note?: string;
  readonly fields: readonly EntityField[];
  /** Thao tác tham chiếu thực thể ở đầu vào hoặc đầu ra. */
  readonly usedBy: readonly string[];
}

export interface DataModelView {
  readonly entities: readonly DataEntity[];
  readonly unused: readonly string[];
}

export function useDataModel(projectId: string): UseQueryResult<DataModelView, ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: ['project', projectId, 's3', 'data-model'],
    queryFn: async ({ signal }) => {
      const r = await api.call(
        'getDataModel',
        `/projects/${encodeURIComponent(projectId)}/s3/data-model`,
        { signal },
      );
      return { entities: r.entities as unknown as DataEntity[], unused: r.unused };
    },
  });
}

/** Tên dùng được trong mermaid (chữ, số, gạch dưới); ký tự khác đổi thành `_`. */
const ident = (s: string) => s.replace(/[^A-Za-z0-9_]/g, '_');

/**
 * Sơ đồ quan hệ của các thực thể `ents` như bộ sinh DDD (`erMarkdown`): thuộc tính kiểu `list:X` là
 * quan hệ nhiều, kiểu `X` hoặc `ref:X` (X là một thực thể trong `allNames`) là quan hệ một; thực thể
 * không có quan hệ nào được liệt kê riêng. Hàm thuần.
 */
export function erDiagram(ents: readonly DataEntity[], allNames: ReadonlySet<string>): string {
  const lines = ['erDiagram'];
  const linked = new Set<string>();
  const keys = new Set<string>();
  for (const e of ents)
    for (const f of e.fields) {
      let ty = f.type;
      const many = ty.startsWith('list:');
      if (many) ty = ty.slice(5);
      const target = ty.startsWith('ref:') ? ty.slice(4) : allNames.has(ty) ? ty : '';
      const key = JSON.stringify([e.name, target, f.name]);
      if (!target || target === e.name || keys.has(key)) continue;
      keys.add(key);
      linked.add(e.name).add(target);
      lines.push(
        `    ${ident(e.name)} ${many ? '}o--o{' : '}o--||'} ${ident(target)} : ${ident(f.name)}`,
      );
    }
  for (const e of ents) if (!linked.has(e.name)) lines.push(`    ${ident(e.name)}`);
  return lines.join('\n');
}

/** Tài liệu DDD có thực thể, theo thứ tự xuất hiện. */
export const entityDocs = (ents: readonly DataEntity[]) => [...new Set(ents.map((e) => e.doc))];

export function DataModel() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const query = useDataModel(projectId);
  const [doc, setDoc] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const base = projectBase(projectId);
  const state = dataStateOf(query, (d) => d.entities.length === 0);
  const ents = query.data?.entities ?? [];
  const docs = entityDocs(ents);
  const currentDoc = doc !== null && docs.includes(doc) ? doc : (docs[0] ?? '');
  const docEnts = ents.filter((e) => e.doc === currentDoc);
  const entity = docEnts.find((e) => e.name === selected) ?? docEnts[0];
  const unused = new Set(query.data?.unused ?? []);
  const names = new Set(ents.map((e) => e.name));

  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-44" state={state}>
        <PageHeader
          title={t('s3b.model.title')}
          sub={t('s3b.model.sub')}
          actions={
            <>
              {unused.size > 0 ? (
                <Badge tone="yellow">{t('s3b.model.unusedBadge', { n: unused.size })}</Badge>
              ) : null}
              <Link className="btn" to={s3Path(base, 'apiSpec')}>
                {t('s3b.model.toApiSpec')}
              </Link>
            </>
          }
        />
        {state === 'error' ? (
          <ErrorAlert error={query.error} onRetry={() => void query.refetch()} />
        ) : state === 'loading' ? (
          <LoadingBlock rows={7} />
        ) : state === 'empty' || !entity ? (
          <EmptyState
            title={t('s3b.model.emptyTitle')}
            action={
              <Link className="btn primary" to={s3Path(base, 'assignment')}>
                {t('s3b.model.toAssignment')}
              </Link>
            }
          >
            {t('s3b.model.emptyBody')}
          </EmptyState>
        ) : (
          <div className="stack">
            <div className="row">
              <Select
                label={t('s3b.model.doc')}
                value={currentDoc}
                allowDeselect={false}
                onChange={(v) => {
                  setDoc(v);
                  setSelected(null);
                }}
                data={docs}
              />
              <Select
                label={t('s3b.model.entity')}
                value={entity.name}
                allowDeselect={false}
                searchable
                onChange={setSelected}
                data={docEnts.map((e) => ({ value: e.name, label: `${e.title} (${e.name})` }))}
              />
            </div>
            <section
              className="card"
              tabIndex={0}
              role="region"
              aria-label={t('s3b.model.erOf', { doc: currentDoc })}
            >
              <div className="card-b">
                <Mermaid key={currentDoc} code={erDiagram(docEnts, names)} />
              </div>
            </section>
            <div className="grid g2">
              <section className="card" data-testid="entity-fields">
                <div className="card-h">
                  <h2>{t('s3b.model.fieldsOf', { name: entity.name })}</h2>
                  {unused.has(entity.name) ? (
                    <Badge tone="yellow">{t('s3b.model.unused')}</Badge>
                  ) : null}
                </div>
                <div className="card-b">
                  <p className="dim">
                    {t('s3b.model.store', { title: entity.title, store: entity.store })}
                    {entity.note ? ` ${entity.note}` : ''}
                  </p>
                </div>
                <div className="card-b flush">
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.model.fieldsOf', { name: entity.name })}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.model.colField')}</th>
                          <th scope="col">{t('s3b.model.colType')}</th>
                          <th scope="col">{t('s3b.model.colRequired')}</th>
                          <th scope="col">{t('s3b.model.colConstraint')}</th>
                          <th scope="col">{t('s3b.model.colDescription')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entity.fields.map((f) => (
                          <tr key={f.name}>
                            <td>
                              <span className="code">{f.name}</span>
                            </td>
                            <td>{f.type}</td>
                            <td>{f.required ? 'M' : 'O'}</td>
                            <td>{f.constraint ?? ''}</td>
                            <td>{f.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
              <section className="card" data-testid="entity-usage">
                <div className="card-h">
                  <h2>{t('s3b.model.usage')}</h2>
                </div>
                <div className="card-b flush">
                  <div
                    className="tbl-wrap"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s3b.model.usage')}
                  >
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th scope="col">{t('s3b.model.colWhere')}</th>
                          <th scope="col">{t('s3b.model.colKind')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entity.usedBy.map((op) => (
                          <tr key={op}>
                            <td>
                              <span className="code">{op}</span>
                            </td>
                            <td>{t('s3b.model.kindEndpoint')}</td>
                          </tr>
                        ))}
                        {entity.cmp ? (
                          <tr>
                            <td>
                              <CodeLink code={entity.cmp} base={base} />
                            </td>
                            <td>{t('s3b.model.kindCmp')}</td>
                          </tr>
                        ) : null}
                        <tr>
                          <td>
                            <Link to={`${base}/doc/${encodeURIComponent(entity.doc)}`}>
                              {entity.doc}
                            </Link>
                          </td>
                          <td>{t('s3b.model.kindDoc')}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </Screen>
    </AppShell>
  );
}
