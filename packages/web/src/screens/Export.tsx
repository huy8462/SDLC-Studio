/**
 * SCR-09 Xuất bản (FR-PUB-01 đến 05; TSK-063): chọn tài liệu (nhiều, tìm theo tên), ngôn ngữ
 * (nhiều), định dạng (một); mỗi cặp tài liệu, ngôn ngữ là một bản xuất. XLSX xuất bảng đặc tả của
 * tài liệu (FR-PUB-02). Ô "Commit" chọn commit cần xuất, bỏ trống là đầu nhánh (FR-PUB-03,
 * DEF-P4-030). Bảng "Tệp đã xuất" liệt kê bản xuất, mới nhất trước, kèm nút tải.
 *
 * Mở từ SCR-07 với `?doc=<mã>` thì tài liệu đó được chọn sẵn; từ SCR-06 với `?stage=<n>` thì các
 * tài liệu của giai đoạn đó được chọn sẵn.
 */
import { Button, Checkbox, Group, MultiSelect, Radio, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';

import {
  exportFileUrl,
  useCreateExport,
  useDocuments,
  useExports,
  useProject,
  useSession,
  type DocLanguage,
  type DocumentMeta,
  type ExportBody,
  type ExportFile,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';

type Format = 'docx' | 'xlsx' | 'html';
/** Mã commit nhập tay: 7 đến 40 ký tự thập lục phân (khớp `ExportRequest.commit`). */
const COMMIT = /^[0-9a-f]{7,40}$/;
const FORMATS: readonly Format[] = ['docx', 'xlsx', 'html'];
const LANGUAGES: readonly DocLanguage[] = ['vi', 'en'];

/** Thời điểm xuất đọc từ mã bản xuất (`20261130T090000Z-…`). */
export function exportedAt(id: string): Date | undefined {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(id);
  return m ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : undefined;
}

/** Tài liệu khác nhau theo mã; nhãn lấy từ bản ngôn ngữ gốc nếu có. */
export function documentChoices(docs: readonly DocumentMeta[]): DocumentMeta[] {
  const byId = new Map<string, DocumentMeta>();
  for (const d of docs) {
    const seen = byId.get(d.docId);
    if (seen === undefined || (seen.translationOf !== undefined && d.translationOf === undefined)) {
      byId.set(d.docId, d);
    }
  }
  return [...byId.values()].sort((a, b) => a.docId.localeCompare(b.docId));
}

/** Các bản xuất cần tạo; cặp chưa có bản ngôn ngữ đó thì bỏ và trả về để báo. */
export function exportPlan(
  docs: readonly DocumentMeta[],
  selected: readonly string[],
  languages: readonly DocLanguage[],
  format: Format,
): { requests: ExportBody[]; skipped: string[] } {
  const have = new Set(docs.map((d) => `${d.docId}/${d.language}`));
  const requests: ExportBody[] = [];
  const skipped: string[] = [];
  for (const docId of selected)
    for (const language of languages) {
      if (!have.has(`${docId}/${language}`)) {
        skipped.push(`${docId} (${language.toUpperCase()})`);
        continue;
      }
      requests.push({
        kind: format === 'xlsx' ? 'spec_table' : 'document',
        docId,
        format,
        language,
      });
    }
  return { requests, skipped };
}

function ExportForm({
  projectId,
  docs,
}: {
  readonly projectId: string;
  readonly docs: readonly DocumentMeta[];
}) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const project = useProject(projectId);
  const create = useCreateExport(projectId);
  const choices = documentChoices(docs);
  const stage = Number(params.get('stage') ?? '');
  const initial = params.get('doc')
    ? [params.get('doc') ?? '']
    : Number.isInteger(stage) && stage > 0
      ? choices.filter((d) => d.stage === stage).map((d) => d.docId)
      : [];
  const [selected, setSelected] = useState<string[]>(
    initial.filter((id) => choices.some((d) => d.docId === id)),
  );
  const [languages, setLanguages] = useState<DocLanguage[] | undefined>(undefined);
  const chosenLanguages = languages ?? [project.data?.sourceLanguage ?? 'vi'];
  const [format, setFormat] = useState<Format>('docx');
  const [done, setDone] = useState<{ made: number; skipped: string[] } | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const [busy, setBusy] = useState(false);
  // Bấm Xuất bản khi thiếu lựa chọn: báo tại trường, không gọi máy chủ (DEF-P4-023).
  const [tried, setTried] = useState(false);
  // Commit cần xuất (FR-PUB-03, DEF-P4-030): bỏ trống là đầu nhánh.
  const [commit, setCommit] = useState('');
  const commitText = commit.trim().toLowerCase();
  const badCommit = commitText !== '' && !COMMIT.test(commitText);
  const missing = selected.length === 0 || chosenLanguages.length === 0 || badCommit;

  const submit = async () => {
    const plan = exportPlan(docs, selected, chosenLanguages, format);
    setBusy(true);
    setError(undefined);
    setDone(undefined);
    let made = 0;
    try {
      for (const body of plan.requests) {
        await create.mutateAsync(commitText === '' ? body : { ...body, commit: commitText });
        made += 1;
      }
      setDone({ made, skipped: plan.skipped });
    } catch (e) {
      setError(e);
      if (made > 0) setDone({ made, skipped: plan.skipped });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('export.choose')}</h2>
      </div>
      <div className="card-b">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!missing) void submit();
          }}
        >
          {error ? <ErrorAlert error={error} /> : null}
          <MultiSelect
            className="field"
            data-field="Tài liệu"
            label={t('export.documents')}
            placeholder={selected.length ? undefined : t('export.searchDocuments')}
            required
            searchable
            data={choices.map((d) => ({
              value: d.docId,
              label: `${d.docId} ${d.version} · ${d.title}`,
            }))}
            value={selected}
            onChange={setSelected}
            error={
              selected.length === 0 && (tried || done !== undefined)
                ? t('export.needDocument')
                : undefined
            }
          />
          <div className="fgrid">
            <Checkbox.Group
              className="field"
              data-field="Ngôn ngữ"
              label={t('export.languages')}
              required
              error={tried && chosenLanguages.length === 0 ? t('export.needLanguage') : undefined}
              value={chosenLanguages}
              onChange={(v) => setLanguages(v as DocLanguage[])}
            >
              <Group gap="md" mt={4}>
                {LANGUAGES.map((l) => (
                  <Checkbox key={l} value={l} label={t(`export.language.${l}`)} />
                ))}
              </Group>
            </Checkbox.Group>
            <Radio.Group
              className="field"
              data-field="Định dạng"
              label={t('export.format')}
              description={t('export.formatHint')}
              required
              value={format}
              onChange={(v) => setFormat(v as Format)}
            >
              <Group gap="md" mt={4}>
                {FORMATS.map((f) => (
                  <Radio key={f} value={f} label={f.toUpperCase()} />
                ))}
              </Group>
            </Radio.Group>
          </div>
          <TextInput
            className="field mono"
            data-field="Commit"
            label={t('export.commit')}
            description={t('export.commitHint')}
            value={commit}
            onChange={(e) => setCommit(e.currentTarget.value)}
            error={badCommit ? t('export.badCommit') : undefined}
          />
          {done ? (
            <div className="alert" role="status">
              {t('export.done', { count: done.made })}
              {done.skipped.length
                ? ` ${t('export.skipped', { list: done.skipped.join(', ') })}`
                : ''}
            </div>
          ) : null}
          <div className="form-actions">
            <Button type="submit" loading={busy}>
              {t('export.submit')}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

function ExportList({ projectId }: { readonly projectId: string }) {
  const { t, i18n } = useTranslation();
  const list = useExports(projectId);
  const when = (id: string) =>
    exportedAt(id)?.toLocaleString(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) ?? '';
  const what = (e: ExportFile) =>
    e.docId === undefined ? t('export.matrix') : `${e.docId} ${e.version ?? ''}`.trim();
  return (
    <section className="card">
      <div className="card-h">
        <h2>{t('export.files')}</h2>
      </div>
      <div className="card-b flush">
        <DataState
          query={list}
          isEmpty={(l) => l.length === 0}
          empty={<EmptyState title={t('export.noFiles')} />}
        >
          {(rows) => (
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('export.files')}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">{t('export.file')}</th>
                    <th scope="col">{t('export.document')}</th>
                    <th scope="col">{t('export.language.label')}</th>
                    <th scope="col">{t('export.time')}</th>
                    <th scope="col">{t('export.commit')}</th>
                    <th scope="col">
                      <span className="vh">{t('export.download')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.id}>
                      <td>
                        {e.fileName}
                        {e.draft ? (
                          <>
                            {' '}
                            <span className="badge t-yellow">{t('export.draft')}</span>
                          </>
                        ) : null}
                      </td>
                      <td>{what(e)}</td>
                      <td>{e.language.toUpperCase()}</td>
                      <td>{when(e.id)}</td>
                      <td>
                        <span className="code">{e.commit.slice(0, 7)}</span>
                      </td>
                      <td>
                        <Button
                          component="a"
                          href={exportFileUrl(projectId, e.id)}
                          download={e.fileName}
                          size="xs"
                          variant="default"
                          aria-label={t('export.downloadFile', { file: e.fileName })}
                        >
                          {t('export.download')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DataState>
      </div>
    </section>
  );
}

export function Export() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const session = useSession();
  const docs = useDocuments(projectId);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const isEmpty = (d: readonly DocumentMeta[]) => d.length === 0;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-09" state={dataStateOf(docs, isEmpty)}>
        <PageHeader title={t('export.title')} sub={t('export.sub')} />
        <DataState
          query={docs}
          isEmpty={isEmpty}
          empty={
            <EmptyState
              title={t('export.emptyTitle')}
              action={
                <Button component={Link} to={`${base}/stage/1`}>
                  {t('export.toStage')}
                </Button>
              }
            >
              {t('export.emptyBody')}
            </EmptyState>
          }
        >
          {(list) => (
            <div className="stack">
              <ExportForm projectId={projectId} docs={list} />
              <ExportList projectId={projectId} />
            </div>
          )}
        </DataState>
      </Screen>
    </AppShell>
  );
}
