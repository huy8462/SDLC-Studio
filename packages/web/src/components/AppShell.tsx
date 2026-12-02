/**
 * Khung trang theo prototype giai đoạn 4: thanh trên (logo về danh sách dự án, dự án đang mở,
 * người dùng, đổi ngôn ngữ) và thanh điều hướng của dự án ở các màn hình trong một dự án.
 *
 * Thanh điều hướng chỉ liệt kê màn hình đã có ở bản đang chạy; màn hình của các mốc sau được thêm
 * vào đây khi làm.
 */
import { Button } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router';

import { useSetUiLanguage } from '../api/endpoints.js';
import type { DataStateName } from './DataState.js';
import { changeLanguage, type Language } from '../i18n.js';

export interface ShellUser {
  readonly displayName: string;
}

export interface ShellProject {
  readonly code: string;
  readonly name?: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts.at(-1)] : [parts[0]];
  return letters
    .map((p) => (p ?? '').charAt(0))
    .join('')
    .toUpperCase();
}

export function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect className="dg-box" x="2" y="2" width="20" height="20" rx="5" strokeWidth="0" />
      <path className="dg-line" d="M7 8h10M7 12h6M7 16h8" strokeWidth="2" strokeLinecap="round" />
      <circle className="dg-head" cx="17.5" cy="15.5" r="2.5" />
    </svg>
  );
}

/**
 * Đổi ngôn ngữ giao diện ngay trên trình duyệt; khi đã có người dùng cục bộ (`persist`) thì lưu cả
 * vào cấu hình (`setUiLanguage`, FR-PUB-09). Lưu lỗi không chặn việc đổi ngôn ngữ.
 */
export function LanguageToggle({ persist = false }: { readonly persist?: boolean }) {
  const { t, i18n } = useTranslation();
  const save = useSetUiLanguage();
  const next: Language = i18n.language === 'en' ? 'vi' : 'en';
  return (
    <Button
      size="compact-sm"
      variant="default"
      title={t('app.langToggleTitle')}
      aria-label={t('app.langToggleTitle')}
      onClick={() => {
        void changeLanguage(i18n, next);
        if (persist) save.mutate(next, { onError: () => undefined });
      }}
    >
      {t('app.langToggle')}
    </Button>
  );
}

/** Màn hình của gói giai đoạn 1 (SCR-25 đến SCR-29) và đoạn đường dẫn sau `/stage/1/`. */
export const S1_SCREENS = ['idea', 'clarify', 'market', 'objectives', 'openItems'] as const;
export const S1_PATHS: Readonly<Record<(typeof S1_SCREENS)[number], string>> = {
  idea: 'idea',
  clarify: 'clarify',
  market: 'market',
  objectives: 'objectives',
  openItems: 'open-items',
};

/** Màn hình của gói giai đoạn 2 (SCR-31 đến SCR-37) và đoạn đường dẫn sau `/stage/2/`. */
export const S2_SCREENS = [
  'brdReview',
  'functions',
  'spec',
  'screens',
  'api',
  'diagrams',
  'quality',
] as const;
export const S2_PATHS: Readonly<Record<(typeof S2_SCREENS)[number], string>> = {
  brdReview: 'brd-review',
  functions: 'functions',
  spec: 'spec',
  screens: 'screens',
  api: 'api',
  diagrams: 'diagrams',
  quality: 'quality',
};

/**
 * Màn hình của gói giai đoạn 3 và đoạn đường dẫn sau `/stage/3/`: SCR-39 đến SCR-41 (TSK-095), rồi
 * SCR-42 đến SCR-46 (TSK-096).
 */
export const S3_SCREENS = [
  'constraints',
  'archOptions',
  'adrs',
  'architecture',
  'assignment',
  'dataModel',
  'apiSpec',
  'threats',
] as const;
export const S3_PATHS: Readonly<Record<(typeof S3_SCREENS)[number], string>> = {
  constraints: 'constraints',
  archOptions: 'options',
  adrs: 'adrs',
  architecture: 'architecture',
  assignment: 'assignment',
  dataModel: 'data-model',
  apiSpec: 'api-spec',
  threats: 'threats',
};

/**
 * Màn hình của gói giai đoạn 4 trên thanh điều hướng: SCR-47 đến SCR-49 (TSK-103), SCR-50 đến SCR-52
 * (TSK-104) thêm vào đây. `S4_PATHS` là đoạn đường dẫn sau `/stage/4/` của cả sáu màn hình;
 * Prototype mở một SCR bằng `prototype/<mã SCR>`.
 */
export const S4_SCREENS = [
  'designTokens',
  'screenFlows',
  'screenList',
  'prototype',
  'screenshots',
  'a11y',
] as const;
export const S4_PATHS = {
  designTokens: 'tokens',
  screenFlows: 'flows',
  screenList: 'screens',
  prototype: 'prototype',
  screenshots: 'screenshots',
  a11y: 'a11y',
} as const;

/**
 * Màn hình của gói giai đoạn 5 và đoạn đường dẫn sau `/stage/5/`: SCR-53 kế hoạch công việc, SCR-55
 * truy vết FR tới mã nguồn (DEF-P4-046), SCR-56 (TSK-120). SCR-54 mở từ một TSK nên không có mục riêng.
 */
export const S5_SCREENS = ['workPlan', 'codeTrace', 'toolConfig'] as const;
export const S5_PATHS: Readonly<Record<(typeof S5_SCREENS)[number], string>> = {
  workPlan: 'plans',
  codeTrace: 'trace',
  toolConfig: 'tools',
};

/**
 * Màn hình của gói giai đoạn 6 trên thanh điều hướng và đoạn đường dẫn sau `/stage/6/`: thiết kế test
 * (SCR-57 đến SCR-59, TSK-109), SIT, UAT (SCR-60, SCR-62 đến SCR-64, TSK-139). SCR-61 mở từ một đợt
 * chạy nên không có mục riêng.
 */
export const S6_SCREENS = [
  'testPlan',
  'testCases',
  'coverage',
  'testRuns',
  'defects',
  'uat',
  'acceptance',
] as const;
export const S6_PATHS: Readonly<Record<(typeof S6_SCREENS)[number], string>> = {
  testPlan: 'test-plan',
  testCases: 'test-cases',
  coverage: 'coverage',
  testRuns: 'runs',
  defects: 'defects',
  uat: 'uat',
  acceptance: 'acceptance',
};

/**
 * Màn hình của gói giai đoạn 7 và đoạn đường dẫn sau `/stage/7/`: SCR-65 (TSK-145, TSK-162), SCR-66,
 * SCR-67 (TSK-162), SCR-68 đến SCR-73 (TSK-168).
 */
export const S7_SCREENS = [
  'environments',
  'pipeline',
  'performance',
  'permits',
  'findings',
  'checklist',
  'rollback',
  'evidence',
  'releases',
] as const;
export const S7_PATHS: Readonly<Record<(typeof S7_SCREENS)[number], string>> = {
  environments: 'environments',
  pipeline: 'pipeline',
  performance: 'performance',
  permits: 'permits',
  findings: 'findings',
  checklist: 'checklist',
  rollback: 'rollback',
  evidence: 'evidence',
  releases: 'releases',
};

/** Màn hình của gói giai đoạn 8 và đoạn đường dẫn sau `/stage/8/`: SCR-74 đến SCR-80 (TSK-175). */
export const S8_SCREENS = [
  'opsDocs',
  'alerts',
  'trials',
  'userGuide',
  'guideGallery',
  'releaseNotes',
  'updates',
] as const;
export const S8_PATHS: Readonly<Record<(typeof S8_SCREENS)[number], string>> = {
  opsDocs: 'ops',
  alerts: 'alerts',
  trials: 'trials',
  userGuide: 'user-guide',
  guideGallery: 'gallery',
  releaseNotes: 'release-notes',
  updates: 'updates',
};

function ProjectNav({ project }: { readonly project: ShellProject }) {
  const { t } = useTranslation();
  const location = useLocation();
  const base = `/p/${encodeURIComponent(project.code)}`;
  const stageOne = location.pathname.startsWith(`${base}/stage/1/`);
  const stageTwo = location.pathname.startsWith(`${base}/stage/2/`);
  const stageThree = location.pathname.startsWith(`${base}/stage/3/`);
  const stageFour = location.pathname.startsWith(`${base}/stage/4/`);
  const stageFive = location.pathname.startsWith(`${base}/stage/5/`);
  const stageSix = location.pathname.startsWith(`${base}/stage/6/`);
  const stageSeven = location.pathname.startsWith(`${base}/stage/7/`);
  const stageEight = location.pathname.startsWith(`${base}/stage/8/`);
  return (
    <nav className="nav" aria-label={t('nav.label')}>
      <h2>{t('nav.project')}</h2>
      <ul>
        <li>
          <NavLink to={base} end>
            <span>{t('nav.overview')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/cr`}>
            <span>{t('nav.crs')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/export`}>
            <span>{t('nav.export')}</span>
          </NavLink>
        </li>
      </ul>
      <h2>{t('nav.stages')}</h2>
      <details open={stageOne}>
        <summary>
          <span className="n">1</span>
          <span className="lbl">{t('stage.1')}</span>
        </summary>
        <ul>
          {S1_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/1/${S1_PATHS[s]}`} end>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageTwo}>
        <summary>
          <span className="n">2</span>
          <span className="lbl">{t('stage.2')}</span>
        </summary>
        <ul>
          {S2_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/2/${S2_PATHS[s]}`} end>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageThree}>
        <summary>
          <span className="n">3</span>
          <span className="lbl">{t('stage.3')}</span>
        </summary>
        <ul>
          {S3_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/3/${S3_PATHS[s]}`} end>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageFour}>
        <summary>
          <span className="n">4</span>
          <span className="lbl">{t('stage.4')}</span>
        </summary>
        <ul>
          {S4_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/4/${S4_PATHS[s]}`}>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageFive}>
        <summary>
          <span className="n">5</span>
          <span className="lbl">{t('stage.5')}</span>
        </summary>
        <ul>
          {S5_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/5/${S5_PATHS[s]}`}>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageSix}>
        <summary>
          <span className="n">6</span>
          <span className="lbl">{t('stage.6')}</span>
        </summary>
        <ul>
          {S6_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/6/${S6_PATHS[s]}`}>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageSeven}>
        <summary>
          <span className="n">7</span>
          <span className="lbl">{t('stage.7')}</span>
        </summary>
        <ul>
          {S7_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/7/${S7_PATHS[s]}`}>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <details open={stageEight}>
        <summary>
          <span className="n">8</span>
          <span className="lbl">{t('stage.8')}</span>
        </summary>
        <ul>
          {S8_SCREENS.map((s) => (
            <li key={s}>
              <NavLink to={`${base}/stage/8/${S8_PATHS[s]}`}>
                <span>{t(`nav.${s}`)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </details>
      <h2>{t('nav.trace')}</h2>
      <ul>
        <li>
          <NavLink to={`${base}/trace/matrix`} end>
            <span>{t('nav.matrix')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/trace/codes`}>
            <span>{t('nav.lookup')}</span>
          </NavLink>
        </li>
      </ul>
      <h2>{t('nav.reports')}</h2>
      <ul>
        <li>
          <NavLink to={`${base}/runs`}>
            <span>{t('nav.runs')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/reports/usage`} end>
            <span>{t('nav.usageReport')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/reports/gates`} end>
            <span>{t('nav.gateReport')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/evals" end>
            <span>{t('nav.evals')}</span>
          </NavLink>
        </li>
      </ul>
      <h2>{t('nav.config')}</h2>
      <ul>
        <li>
          <NavLink to={`${base}/settings`} end>
            <span>{t('nav.settings')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/settings/users`} end>
            <span>{t('nav.users')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/settings/claude`} end>
            <span>{t('nav.claude')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to={`${base}/settings/pack`} end>
            <span>{t('nav.packs')}</span>
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}

export interface AppShellProps {
  readonly user?: ShellUser | undefined;
  readonly project?: ShellProject | undefined;
  readonly children: ReactNode;
}

export function AppShell({ user, project, children }: AppShellProps) {
  const { t } = useTranslation();
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const [navPath, setNavPath] = useState(location.pathname);
  if (navPath !== location.pathname) {
    // Đổi màn hình thì đóng thanh điều hướng trên điện thoại.
    setNavPath(location.pathname);
    setNavOpen(false);
  }
  return (
    <>
      <header className="hdr">
        {project ? (
          <Button
            className="burger"
            size="compact-sm"
            variant="default"
            aria-expanded={navOpen}
            aria-controls="project-nav"
            onClick={() => setNavOpen((o) => !o)}
          >
            {t('app.menu')}
          </Button>
        ) : null}
        <Link className="brand" to="/projects" aria-label={t('app.brandLabel')}>
          <BrandMark />
          <span>{t('app.name')}</span>
        </Link>
        {project ? (
          <Link className="proj" to={`/p/${encodeURIComponent(project.code)}`}>
            <span className="code">{project.code}</span>
            {project.name ? <span>{project.name}</span> : null}
          </Link>
        ) : null}
        <span className="grow" />
        {user ? (
          <span className="user">
            <span className="avatar" aria-hidden="true">
              {initials(user.displayName)}
            </span>
            <span className="uname">
              {user.displayName} · <span className="dim">{t('app.allRoles')}</span>
            </span>
          </span>
        ) : null}
        <LanguageToggle persist={user !== undefined} />
      </header>
      <div className={project ? 'app' : 'app bare'} data-nav-open={navOpen ? 'true' : 'false'}>
        {project ? (
          <div id="project-nav" className="nav-wrap">
            <ProjectNav project={project} />
          </div>
        ) : null}
        {children}
      </div>
    </>
  );
}

export interface ScreenProps {
  readonly scr: string;
  readonly state: DataStateName;
  readonly narrow?: boolean;
  readonly children: ReactNode;
}

/** Phần tử gốc của một màn hình: `data-scr` cho kiểm thử giao diện và chụp ảnh (DDD-00 5.16). */
export function Screen({ scr, state, narrow = false, children }: ScreenProps) {
  return (
    <main data-scr={scr} data-state={state} className={narrow ? 'narrow' : undefined}>
      <div className="inner">{children}</div>
    </main>
  );
}

export interface PageHeaderProps {
  readonly title: string;
  readonly sub?: ReactNode;
  readonly crumbs?: ReactNode;
  readonly actions?: ReactNode;
}

export function PageHeader({ title, sub, crumbs, actions }: PageHeaderProps) {
  return (
    <div className="ph">
      <div>
        {crumbs ? <div className="crumbs">{crumbs}</div> : null}
        <h1>{title}</h1>
        {sub ? <p className="sub">{sub}</p> : null}
      </div>
      {actions ? <div className="row">{actions}</div> : null}
    </div>
  );
}
