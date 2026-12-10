/**
 * Cấu hình bộ máy cổng của máy chủ và dòng lệnh (TSK-048, TSK-049): sổ CHK gồm 11 CHK-COR của lõi
 * và CHK của các gói giai đoạn, dữ liệu gói miền đọc từ thư mục `packs/<tên>` đi kèm bản cài đặt,
 * bộ nạp mã của gói giai đoạn. Lõi không tự nạp gói giai đoạn (ADR-011).
 */
import { dirname } from 'node:path';

import {
  COR_CHECKS,
  createRegistry,
  readDomainData,
  type Collector,
  type DomainData,
  type GateEngine,
} from '@sdlc-studio/core/gate';
import { err, findUp, ok, systemClock, type Result } from '@sdlc-studio/core/kernel';
import { s1Pack, type StagePack } from '@sdlc-studio/stage-s1';
import { s2Pack } from '@sdlc-studio/stage-s2';
import { s3Pack } from '@sdlc-studio/stage-s3';
import { s4Pack } from '@sdlc-studio/stage-s4';
import { s5Pack } from '@sdlc-studio/stage-s5';
import { s6Pack } from '@sdlc-studio/stage-s6';
import { s7Pack } from '@sdlc-studio/stage-s7';
import { s8Pack } from '@sdlc-studio/stage-s8';

import { CODE_LOADERS } from './routes/projects.js';

/** Gói giai đoạn đã có CHK. */
export const STAGE_PACKS: readonly StagePack[] = [
  s1Pack({ clock: systemClock }),
  s2Pack(),
  s3Pack(),
  s4Pack({ clock: systemClock }),
  s5Pack(),
  s6Pack(),
  s7Pack(),
  s8Pack(),
];

/** Sổ CHK của bản cài đặt: 11 CHK-COR và CHK của các gói giai đoạn. */
export const REGISTRY = createRegistry(COR_CHECKS, ...STAGE_PACKS.map((p) => p.checks));

/** Hàm thu thập dữ liệu ngoài của các gói giai đoạn, theo loại. */
export const COLLECTORS = Object.assign({}, ...STAGE_PACKS.map((p) => p.collectors)) as Readonly<
  Record<string, Collector>
>;

/** Phần bối cảnh CHK riêng của cổng `gate`: tầng mà giai đoạn chịu trách nhiệm cho CHK-COR-04. */
export function stageContext(gate: number): { layers?: readonly string[] } {
  const pack = STAGE_PACKS.find((p) => p.stage === gate);
  return pack ? { layers: pack.layers } : {};
}

const DOMAINS = new Map<string, DomainData>();

/** Thư mục của gói miền `name` đi kèm bản cài đặt; không có thì `undefined`. */
export function domainPackDir(name: string): string | undefined {
  const pack = findUp(import.meta.url, `packs/${name}/pack.yaml`);
  return pack === undefined ? undefined : dirname(pack);
}

/** Bộ máy cổng cho dự án dùng gói miền `domainPack`. Gói không có trong bản cài đặt thì SYS-03. */
export async function gateEngine(domainPack: string): Promise<Result<GateEngine>> {
  let domain = DOMAINS.get(domainPack);
  if (domain === undefined) {
    const dir = domainPackDir(domainPack);
    if (dir === undefined) return err('SYS-03', { domainPack });
    const read = await readDomainData(dir);
    if (!read.ok) return read;
    domain = read.value;
    DOMAINS.set(domainPack, domain);
  }
  return ok({
    registry: REGISTRY,
    collectors: COLLECTORS,
    domain,
    trace: { loaders: CODE_LOADERS },
    context: stageContext,
  });
}
