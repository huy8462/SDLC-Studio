/**
 * Danh sách tài liệu của một giai đoạn (TSK-023 bước 1), mở từ ô giai đoạn của SCR-04.
 *
 * Đây là phần "tài liệu của giai đoạn" của SCR-06 Không gian giai đoạn; phần còn lại của SCR-06
 * (tác tử, nộp cổng) thuộc Pha 1. Gốc màn hình mang `data-scr="SCR-06"` như thiết kế giai đoạn 4.
 */
import { Table } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { useDocuments, useSession, type DocumentMeta } from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';

const isEmpty = (docs: readonly DocumentMeta[]) => docs.length === 0;

export function DocumentList() {
  const { t } = useTranslation();
  const { projectId = '', n = '1' } = useParams();
  const stage = Number(n);
  const session = useSession();
  const docs = useDocuments(projectId, stage);
  const base = `/p/${encodeURIComponent(projectId)}`;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-06" state={dataStateOf(docs, isEmpty)}>
        <PageHeader
          crumbs={
            <>
              <Link to={base}>{t('nav.overview')}</Link> /
            </>
          }
          title={t('stage.numbered', { n: stage, name: t(`stage.${stage}`) })}
          sub={t('docs.sub')}
        />
        <DataState
          query={docs}
          isEmpty={isEmpty}
          empty={<EmptyState title={t('docs.emptyTitle')}>{t('docs.emptyBody')}</EmptyState>}
        >
          {(list) => (
            <section className="card">
              <div className="card-b flush">
                <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('docs.title')}>
                  <Table className="tbl">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th scope="col">{t('docs.colId')}</Table.Th>
                        <Table.Th scope="col">{t('docs.colTitle')}</Table.Th>
                        <Table.Th scope="col">{t('docs.colLang')}</Table.Th>
                        <Table.Th scope="col">{t('docs.colVersion')}</Table.Th>
                        <Table.Th scope="col">{t('docs.colCommit')}</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {list.map((d) => (
                        <Table.Tr key={`${d.docId}-${d.language}`}>
                          <Table.Td>
                            <Link
                              className="code"
                              to={`${base}/doc/${encodeURIComponent(d.docId)}?lang=${d.language}`}
                            >
                              {d.docId}
                            </Link>
                          </Table.Td>
                          <Table.Td>{d.title}</Table.Td>
                          <Table.Td>{t(`lang.${d.language}`)}</Table.Td>
                          <Table.Td>{d.version}</Table.Td>
                          <Table.Td className="mono">{d.contentCommit.slice(0, 7)}</Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </div>
              </div>
            </section>
          )}
        </DataState>
      </Screen>
    </AppShell>
  );
}
