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
  type DomainData,
  type GateEngine,
} from '@sdlc-studio/core/gate';
import { err, findUp, ok, type Result } from '@sdlc-studio/core/kernel';

import { CODE_LOADERS } from './routes/projects.js';

/** Sổ CHK của bản cài đặt; CHK của gói giai đoạn thêm ở TSK-077, TSK-083. */
export const REGISTRY = createRegistry(COR_CHECKS);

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
  return ok({ registry: REGISTRY, domain, trace: { loaders: CODE_LOADERS } });
}
