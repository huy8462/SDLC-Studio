/** Nhãn trạng thái theo prototype giai đoạn 4 (lớp `badge t-<màu>`). */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { GateStatus } from '../api/endpoints.js';

export type Tone = 'blue' | 'green' | 'red' | 'yellow' | 'violet' | 'gray';

export function Badge({
  tone,
  plain = false,
  children,
}: {
  readonly tone: Tone;
  /** Không có chấm tròn phía trước (chú giải màu). */
  readonly plain?: boolean;
  readonly children: ReactNode;
}) {
  return <span className={`badge${plain ? ' plain' : ''} t-${tone}`}>{children}</span>;
}

/** Màu của trạng thái cổng (mục 4.3 của DDD-00), như ô giai đoạn của prototype SCR-02, SCR-04. */
export const GATE_TONE: Readonly<Record<GateStatus, Tone>> = {
  not_open: 'gray',
  drafting: 'blue',
  check_failed: 'red',
  awaiting_sign: 'yellow',
  signed: 'green',
  reopened: 'yellow',
};

export function GateBadge({ status }: { readonly status: string }) {
  const { t } = useTranslation();
  const tone = GATE_TONE[status as GateStatus] ?? 'gray';
  return <Badge tone={tone}>{t(`gate.${status}`, { defaultValue: status })}</Badge>;
}
