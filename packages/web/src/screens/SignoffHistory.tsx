/**
 * SCR-12 Lịch sử hồ sơ ký (FR-GAT-14; TSK-051 bước 1) ở `/p/:projectId/gate/:n/signoffs`: mọi hồ
 * sơ ký của cổng kèm hiệu lực tính trên đầu nhánh (mục 4.4 của DDD-00), lọc theo hiệu lực; cờ
 * "người soạn là người ký" (FR-GAT-12).
 */
import { NativeSelect, Table, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';

import { useSession, useSignoffs, type SignoffView } from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState } from '../components/DataState.js';
import { formatTime, GateCrumbs, GateTabs, useGateParams } from '../components/GateTabs.js';
import { Badge, type Tone } from '../components/StatusBadge.js';

export type ValidityFilter = 'all' | SignoffView['validity'];

const VALIDITY_TONE: Readonly<Record<SignoffView['validity'], Tone>> = {
  valid: 'green',
  invalid: 'red',
  superseded: 'gray',
};

const isEmpty = (list: readonly SignoffView[]) => list.length === 0;

/**
 * Mới nhất trước, lọc theo hiệu lực và phiên bản tài liệu (FR-GAT-14: truy xuất theo mã dự án, mã cổng,
 * phiên bản tài liệu; mã dự án và cổng là đường dẫn của màn hình).
 */
export function visibleSignoffs(
  list: readonly SignoffView[],
  f: ValidityFilter,
  version = '',
): SignoffView[] {
  const v = version.trim();
  return list
    .filter((s) => f === 'all' || s.validity === f)
    .filter((s) => v === '' || s.documents.some((d) => d.version === v))
    .sort((a, b) => b.signedAt.localeCompare(a.signedAt));
}

export function SignoffHistory() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const p = useGateParams();
  const session = useSession();
  const signoffs = useSignoffs(p.projectId, p.gate);
  const [validity, setValidity] = useState<ValidityFilter>('all');
  const [version, setVersion] = useState('');
  return (
    <AppShell user={session.data?.user} project={{ code: p.projectId }}>
      <Screen scr="SCR-12" state={dataStateOf(signoffs, isEmpty)}>
        <PageHeader
          crumbs={<GateCrumbs p={p} />}
          title={t('signoffs.title')}
          sub={t('signoffs.sub')}
          actions={
            <>
              <NativeSelect
                aria-label={t('signoffs.gate')}
                value={String(p.gate)}
                onChange={(e) => void navigate(`${p.base}/gate/${e.currentTarget.value}/signoffs`)}
                data={Array.from({ length: 8 }, (_, i) => ({
                  value: String(i + 1),
                  label: t('gate.label', { n: i + 1 }),
                }))}
              />
              <NativeSelect
                aria-label={t('signoffs.validity')}
                value={validity}
                onChange={(e) => setValidity(e.currentTarget.value as ValidityFilter)}
                data={[
                  { value: 'all', label: t('signoffs.all') },
                  { value: 'valid', label: t('validity.valid') },
                  { value: 'invalid', label: t('validity.invalid') },
                  { value: 'superseded', label: t('validity.superseded') },
                ]}
              />
              <TextInput
                aria-label={t('signoffs.version')}
                placeholder={t('signoffs.versionHint')}
                value={version}
                onChange={(e) => setVersion(e.currentTarget.value)}
                w={140}
              />
            </>
          }
        />
        <GateTabs p={p} seq={0} />
        <DataState
          query={signoffs}
          isEmpty={isEmpty}
          empty={
            <EmptyState title={t('signoffs.emptyTitle')}>{t('signoffs.emptyBody')}</EmptyState>
          }
        >
          {(list) => (
            <section className="card">
              <div className="card-b flush">
                <div
                  className="tbl-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label={t('signoffs.title')}
                >
                  <Table className="tbl">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th scope="col">{t('signoffs.colSeq')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colDocs')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colRole')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colSigner')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colAt')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colCommit')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colValidity')}</Table.Th>
                        <Table.Th scope="col">{t('signoffs.colFlag')}</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {visibleSignoffs(list, validity, version).map((s) => (
                        <Table.Tr
                          key={`${s.submissionSeq}-${s.signRole}-${s.signedAt}`}
                          data-validity={s.validity}
                        >
                          <Table.Td>
                            <Link to={`${p.gateBase}/checks/${s.submissionSeq}`}>
                              #{s.submissionSeq}
                            </Link>
                          </Table.Td>
                          <Table.Td>
                            {s.documents.map((d) => `${d.docId} ${d.version}`).join(', ')}
                          </Table.Td>
                          <Table.Td>{s.signRole}</Table.Td>
                          <Table.Td>{s.signer}</Table.Td>
                          <Table.Td>{formatTime(s.signedAt, i18n.language)}</Table.Td>
                          <Table.Td className="mono">{s.commit.slice(0, 7)}</Table.Td>
                          <Table.Td>
                            <Badge tone={VALIDITY_TONE[s.validity]}>
                              {t(`validity.${s.validity}`)}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            {s.authorIsSigner ? (
                              <Badge tone="yellow">{t('signoffs.authorIsSigner')}</Badge>
                            ) : null}
                          </Table.Td>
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
