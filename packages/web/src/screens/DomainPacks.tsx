/**
 * SCR-21 Gói miền (FR-PUB-08; TSK-067): gói miền dự án đang dùng (tên, phiên bản, ngôn ngữ, nguồn),
 * bốn thẻ có số đếm: template, bảng thuật ngữ, từ mơ hồ, CHK bổ sung. Thẻ đang chọn nằm ở chuỗi
 * truy vấn `tab`. Mọi quyền được xem; gói được chọn khi tạo dự án nên màn hình chỉ để đọc.
 */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import {
  useDomainPacks,
  useGlossary,
  useProject,
  useSession,
  type DomainPackInfo,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, LoadingBlock } from '../components/DataState.js';

const TABS = ['templates', 'glossary', 'vague', 'checks'] as const;
type Tab = (typeof TABS)[number];

function Table({
  label,
  head,
  rows,
}: {
  readonly label: string;
  readonly head: readonly string[];
  readonly rows: readonly (readonly ReactNode[])[];
}) {
  return (
    <div className="tbl-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className="tbl">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PackBody({ pack }: { readonly pack: DomainPackInfo }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.get('tab') ?? '')
    ? (params.get('tab') as Tab)
    : 'templates';
  const glossary = useGlossary(pack.name);
  const templates = pack.templates ?? [];
  const vague = pack.vagueWords ?? [];
  const counts: Record<Tab, number> = {
    templates: templates.length,
    glossary: pack.glossaryCount,
    vague: pack.vagueWordCount,
    checks: pack.extraChecks.length,
  };
  const title = (i18n.language === 'en' ? pack.title?.en : undefined) ?? pack.title?.vi;
  const formats = pack.formats.map((f) => f.toUpperCase()).join(', ');
  return (
    <div className="stack">
      <section className="card">
        <div className="card-h">
          <h2>{t('packs.current')}</h2>
        </div>
        <div className="card-b">
          <dl className="kv">
            <dt>{t('packs.name')}</dt>
            <dd>{title ? `${title} (${pack.name})` : pack.name}</dd>
            <dt>{t('packs.version')}</dt>
            <dd>{pack.version}</dd>
            <dt>{t('packs.languages')}</dt>
            <dd>{(pack.languages ?? []).map((l) => l.toUpperCase()).join(', ')}</dd>
            <dt>{t('packs.source')}</dt>
            <dd>
              <span className="code">{pack.source ?? `packs/${pack.name}`}</span>
            </dd>
          </dl>
        </div>
      </section>
      <nav className="tabs" aria-label={t('packs.tabs')}>
        {TABS.map((k) => (
          <a
            key={k}
            href={`?tab=${k}`}
            aria-current={tab === k ? 'true' : undefined}
            onClick={(e) => {
              e.preventDefault();
              setParams({ tab: k }, { replace: true });
            }}
          >
            <span>{t(`packs.tab.${k}`)}</span>
            <span className="cnt">{counts[k]}</span>
          </a>
        ))}
      </nav>
      <section className="card">
        <div className="card-h">
          <h2>{t(`packs.tab.${tab}`)}</h2>
        </div>
        <div className="card-b flush">
          {tab === 'templates' ? (
            <Table
              label={t('packs.tab.templates')}
              head={[t('packs.template'), t('packs.docType'), t('packs.formats')]}
              rows={templates.map((x) => [
                <span key="id" className="code">
                  {x.id}
                </span>,
                `${x.type} (${x.language.toUpperCase()})`,
                formats,
              ])}
            />
          ) : tab === 'glossary' ? (
            <DataState query={glossary} loading={<LoadingBlock rows={3} />}>
              {(terms) => (
                <Table
                  label={t('packs.tab.glossary')}
                  head={[t('packs.term'), t('packs.termEn'), t('packs.avoid')]}
                  rows={terms.map((x) => [x.vi, x.en, (x.avoid ?? []).join(', ')])}
                />
              )}
            </DataState>
          ) : tab === 'vague' ? (
            <Table
              label={t('packs.tab.vague')}
              head={[t('packs.word'), t('packs.languageCol'), t('packs.hint')]}
              rows={vague.map((x) => [x.word, x.language.toUpperCase(), x.hint ?? ''])}
            />
          ) : pack.extraChecks.length === 0 ? (
            <p className="card-b dim">{t('packs.noChecks')}</p>
          ) : (
            <Table
              label={t('packs.tab.checks')}
              head={[t('packs.check')]}
              rows={pack.extraChecks.map((c) => [
                <span key="c" className="code">
                  {c}
                </span>,
              ])}
            />
          )}
        </div>
      </section>
    </div>
  );
}

export function DomainPacks() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const project = useProject(projectId);
  const packs = useDomainPacks();
  const isEmpty = (list: readonly DomainPackInfo[]) => list.length === 0;
  const name = project.data?.domainPack;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-21" state={dataStateOf(packs, isEmpty)}>
        <PageHeader title={t('packs.title')} sub={t('packs.sub')} />
        <DataState
          query={packs}
          isEmpty={isEmpty}
          empty={<EmptyState title={t('packs.emptyTitle')}>{t('packs.emptyBody')}</EmptyState>}
        >
          {(list) => {
            const pack = list.find((p) => p.name === name) ?? (name ? undefined : list[0]);
            if (project.isPending) return <LoadingBlock rows={3} />;
            return pack ? (
              <PackBody pack={pack} />
            ) : (
              <EmptyState
                title={t('packs.missingTitle', { name: name ?? '' })}
                action={
                  <Link to={`/p/${encodeURIComponent(projectId)}/settings`}>
                    {t('nav.settings')}
                  </Link>
                }
              >
                {t('packs.missingBody')}
              </EmptyState>
            );
          }}
        </DataState>
      </Screen>
    </AppShell>
  );
}
