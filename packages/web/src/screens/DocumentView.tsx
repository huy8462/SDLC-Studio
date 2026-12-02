/**
 * SCR-07 Xem và sửa tài liệu (FR-DOC-02, FR-DOC-03, FR-DOC-05, FR-DOC-06, FR-TRC-05; TSK-023,
 * TSK-024): mục lục bên trái, nội dung theo mục bên phải, mỗi mục có mỏ neo trong địa chỉ trang;
 * chuyển ngôn ngữ khi tài liệu có bản dịch; số vi phạm truy vết theo loại ở đầu màn hình; sửa một
 * mục bằng ô văn bản Markdown kèm xem trước; cấp mã; bỏ mục có mã.
 *
 * Bản dịch (FR-PUB-10; TSK-067): thẻ ngôn ngữ của bản dịch có dấu "chưa cập nhật" khi có mục cấp 2
 * lệch bản gốc; khi xem bản dịch, mục lệch có dấu riêng và đầu trang có nút dịch lại bằng tác tử.
 * Tài liệu chưa có bản dịch có nút dịch sang ngôn ngữ còn lại.
 */
import { Button, Group } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import {
  useDocument,
  useDocuments,
  useSession,
  useTraceReport,
  useTranslateDocument,
  useTranslationStatus,
  type DocLanguage,
  type DocumentView as View,
  type SaveSectionResult,
} from '../api/endpoints.js';
import { AppShell, PageHeader, Screen } from '../components/AppShell.js';
import { DataState, dataStateOf, EmptyState, ErrorAlert } from '../components/DataState.js';
import { Markdown } from '../components/Markdown.js';
import { RetireDialog } from '../components/RetireDialog.js';
import { Toc } from '../components/Toc.js';
import { TraceBadge } from '../components/TraceBadge.js';
import { ViolationList } from '../components/ViolationList.js';
import { anchorOf, ownText, preamble, sectionText, sourceLines } from '../lib/doc-source.js';
import { SectionEditor } from './SectionEditor.js';
import { DocStatusBadge } from './StageWorkspace.js';

const isEmpty = (v: View) => v.sections.length === 0 && v.source.trim() === '';

function scrollToSection(id: string): void {
  document.getElementById(anchorOf(id))?.scrollIntoView({ block: 'start' });
}

interface BodyProps {
  readonly projectId: string;
  readonly view: View;
  readonly lang: DocLanguage;
}

function DocumentBody({ projectId, view, lang }: BodyProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const lines = useMemo(() => sourceLines(view.source), [view.source]);
  const docId = view.document.docId;
  const [editing, setEditing] = useState<string | undefined>();
  const [retiring, setRetiring] = useState<string | undefined>();
  const [saved, setSaved] = useState<SaveSectionResult | undefined>();
  const [showViolations, setShowViolations] = useState(false);
  const trace = useTraceReport(projectId, showViolations || view.sections.length > 0);
  const mine = useMemo(
    () => (trace.data?.violations ?? []).filter((v) => v.docId === docId),
    [trace.data, docId],
  );
  const perSection = useMemo(() => {
    const out: Record<string, number> = {};
    for (const v of mine) if (v.sectionId) out[v.sectionId] = (out[v.sectionId] ?? 0) + 1;
    return out;
  }, [mine]);
  const current = view.sections.find((s) => `#${anchorOf(s.id)}` === location.hash)?.id;
  const isTranslation = view.document.translationOf !== undefined;
  const behind = isTranslation && view.sections.some((s) => s.translationStale === true);

  useEffect(() => {
    if (current) scrollToSection(current);
    // Chỉ cuộn khi mở trang hoặc đổi mỏ neo.
  }, [current]);

  const select = (id: string) => {
    void navigate({ search: location.search, hash: anchorOf(id) });
    scrollToSection(id);
  };
  const editable = (level: number) => level >= 2 && view.document.language === lang;
  const retiringSection = view.sections.find((s) => s.id === retiring);

  return (
    <div className="stack">
      <div className="row wrap">
        <TraceBadge
          counts={view.violationCounts}
          expanded={showViolations}
          onToggle={() => setShowViolations((v) => !v)}
        />
        {behind ? (
          <span className="badge t-yellow" data-testid="translation-behind">
            {t('doc.needsUpdate')}
          </span>
        ) : null}
        {saved ? (
          <span className="badge t-green" role="status" data-testid="saved">
            {t('doc.savedAt', { commit: saved.commit.slice(0, 7) })}
          </span>
        ) : null}
      </div>
      {showViolations ? (
        <ViolationList query={trace} violations={mine} onSelect={(id) => select(id)} />
      ) : null}
      <div className="doc">
        <Toc items={view.sections} current={current} counts={perSection} onSelect={select} />
        <div className="stack prose-doc">
          {preamble(lines, view.sections) ? (
            <Markdown markdown={preamble(lines, view.sections)} />
          ) : null}
          {view.sections.map((s, i) => (
            <section
              key={s.id}
              id={anchorOf(s.id)}
              className="doc-sec"
              data-section={s.id}
              aria-label={s.title}
            >
              {editing === s.id ? (
                <SectionEditor
                  projectId={projectId}
                  docId={docId}
                  language={lang}
                  section={s}
                  initial={sectionText(lines, s)}
                  onCancel={() => setEditing(undefined)}
                  onSaved={(r) => {
                    setSaved(r);
                    setEditing(undefined);
                  }}
                />
              ) : (
                <>
                  {editable(s.level) ? (
                    <Group gap="xs" justify="flex-end" className="sec-actions">
                      <Button
                        size="compact-sm"
                        variant="default"
                        aria-label={t('doc.editSectionNamed', { title: s.title })}
                        onClick={() => {
                          setSaved(undefined);
                          setEditing(s.id);
                        }}
                      >
                        {t('doc.editSection')}
                      </Button>
                      <Button
                        size="compact-sm"
                        variant="default"
                        color="red"
                        aria-label={t('doc.retireNamed', { title: s.title })}
                        onClick={() => setRetiring(s.id)}
                      >
                        {t('doc.retire')}
                      </Button>
                    </Group>
                  ) : null}
                  {isTranslation && s.translationStale && s.level === 2 ? (
                    <p>
                      <span className="badge t-yellow">{t('doc.sectionBehind')}</span>
                    </p>
                  ) : null}
                  <Markdown markdown={ownText(lines, view.sections, i)} />
                </>
              )}
            </section>
          ))}
        </div>
      </div>
      {retiringSection ? (
        <RetireDialog
          projectId={projectId}
          docId={docId}
          text={sectionText(lines, retiringSection)}
          onClose={() => setRetiring(undefined)}
        />
      ) : null}
    </div>
  );
}

export function DocumentView() {
  const { t } = useTranslation();
  const { projectId = '', docId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const lang = (
    params.get('lang') === 'en' ? 'en' : params.get('lang') === 'vi' ? 'vi' : undefined
  ) as DocLanguage | undefined;
  const session = useSession();
  const view = useDocument(projectId, docId, lang);
  const all = useDocuments(projectId);
  const versions = (all.data ?? []).filter((d) => d.docId === docId);
  const languages = versions.map((d) => d.language);
  const doc = view.data?.document;
  const shown: DocLanguage = lang ?? doc?.language ?? 'vi';
  const base = `/p/${encodeURIComponent(projectId)}`;
  const navigate = useNavigate();
  const original = versions.find((d) => d.translationOf === undefined);
  const translated = versions.find((d) => d.translationOf !== undefined);
  const status = useTranslationStatus(projectId, docId, translated?.language);
  const behind = (status.data ?? []).some((s) => s.status !== 'in_sync');
  const target: DocLanguage | undefined =
    translated?.language ?? (original ? (original.language === 'vi' ? 'en' : 'vi') : undefined);
  const translate = useTranslateDocument(projectId, docId);
  const startTranslate = (language: DocLanguage) =>
    translate.mutate(
      { language },
      {
        onSuccess: (r) => void navigate(`${base}/runs/${encodeURIComponent(r.runId)}`),
      },
    );
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-07" state={dataStateOf(view, isEmpty)}>
        <PageHeader
          crumbs={
            <>
              <Link to={doc ? `${base}/stage/${doc.stage}` : base}>
                {doc
                  ? t('stage.numbered', { n: doc.stage, name: t(`stage.${doc.stage}`) })
                  : t('nav.overview')}
              </Link>{' '}
              / {t('doc.crumb')}
            </>
          }
          title={doc?.title ?? docId}
          sub={
            doc ? (
              <>
                {t('doc.sub', {
                  docId: doc.docId,
                  version: doc.version,
                  commit: doc.contentCommit.slice(0, 7),
                })}{' '}
                {/* DEF-P4-024: nhãn trạng thái tài liệu cạnh phiên bản. */}
                <span data-testid="doc-status">
                  <DocStatusBadge status={doc.status} />
                </span>
              </>
            ) : (
              docId
            )
          }
          actions={
            <>
              {target && (translated === undefined || behind) ? (
                <Button
                  variant="default"
                  loading={translate.isPending}
                  onClick={() => startTranslate(target)}
                >
                  {translated
                    ? t('doc.retranslate')
                    : t('doc.translateTo', { lang: t(`lang.${target}`) })}
                </Button>
              ) : null}
              <Button
                component={Link}
                to={`${base}/doc/${encodeURIComponent(docId)}/diff`}
                variant="default"
              >
                {t('doc.compare')}
              </Button>
              <Button
                component={Link}
                to={`${base}/export?doc=${encodeURIComponent(docId)}`}
                variant="default"
              >
                {t('nav.export')}
              </Button>
            </>
          }
        />
        {languages.length > 1 ? (
          <nav className="tabs" aria-label={t('doc.languages')}>
            {languages.map((l) => (
              <a
                key={l}
                href={`?lang=${l}`}
                aria-current={shown === l ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setParams({ lang: l });
                }}
              >
                <span>{t(`lang.${l}`)}</span>
                {l === translated?.language && behind ? (
                  <span className="cnt">{t('doc.translationBehind')}</span>
                ) : null}
              </a>
            ))}
          </nav>
        ) : null}
        {translate.isError ? <ErrorAlert error={translate.error} /> : null}
        <DataState
          query={view}
          isEmpty={isEmpty}
          empty={<EmptyState title={t('doc.emptyTitle')}>{t('doc.emptyBody')}</EmptyState>}
        >
          {(data) => <DocumentBody projectId={projectId} view={data} lang={shown} />}
        </DataState>
      </Screen>
    </AppShell>
  );
}
