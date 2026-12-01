/**
 * Phần chung của ba màn hình cổng SCR-10, SCR-11, SCR-12 (`/p/:projectId/gate/:n/*`, mục 5.16 của
 * DDD-00): tham số đường dẫn, đường dẫn về giai đoạn và thanh chuyển giữa ba màn hình.
 */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useParams } from 'react-router';

import type { Submission } from '../api/endpoints.js';

export interface GateParams {
  readonly projectId: string;
  readonly gate: number;
  /** Số lần nộp trên đường dẫn; 0 khi vắng (màn hình lấy lần nộp mới nhất). */
  readonly seq: number;
  readonly base: string;
  readonly gateBase: string;
}

export function useGateParams(): GateParams {
  const { projectId = '', n = '1', seq } = useParams();
  const gate = Number(n);
  const base = `/p/${encodeURIComponent(projectId)}`;
  const s = Number(seq ?? 0);
  return {
    projectId,
    gate,
    seq: Number.isInteger(s) && s > 0 ? s : 0,
    base,
    gateBase: `${base}/gate/${gate}`,
  };
}

/** Lần nộp được xem: số trên đường dẫn, không có thì lần nộp mới nhất (danh sách mới nhất trước). */
export function pickSeq(seq: number, submissions: readonly Submission[] | undefined): number {
  return seq > 0 ? seq : (submissions?.[0]?.seq ?? 0);
}

export function GateCrumbs({ p }: { readonly p: GateParams }): ReactNode {
  const { t } = useTranslation();
  return (
    <>
      <Link to={p.base}>{t('nav.overview')}</Link> /{' '}
      <Link to={`${p.base}/stage/${p.gate}`}>{t('stage.label', { n: p.gate })}</Link> /
    </>
  );
}

/** Thanh chuyển giữa SCR-10, SCR-11, SCR-12 của cùng cổng và lần nộp. */
export function GateTabs({ p, seq }: { readonly p: GateParams; readonly seq: number }) {
  const { t } = useTranslation();
  const tail = seq > 0 ? `/${seq}` : '';
  return (
    <nav className="row gate-tabs" aria-label={t('gateTabs.label', { n: p.gate })}>
      <NavLink className="btn sm" to={`${p.gateBase}/checks${tail}`}>
        {t('gateTabs.checks')}
      </NavLink>
      <NavLink className="btn sm" to={`${p.gateBase}/sign${tail}`}>
        {t('gateTabs.sign')}
      </NavLink>
      <NavLink className="btn sm" to={`${p.gateBase}/signoffs`}>
        {t('gateTabs.signoffs')}
      </NavLink>
    </nav>
  );
}

/** Thời điểm theo ngôn ngữ giao diện: dd/mm/yyyy hh:mm. */
export function formatTime(iso: string, lang: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
