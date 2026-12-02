/**
 * Sổ định nghĩa tác tử của bản cài đặt (CMP-06; TSK-057, TSK-065, TSK-078, TSK-084, TSK-093,
 * TSK-101, TSK-107, TSK-123, TSK-160, TSK-170..174): tác tử của gói giai đoạn (đặt trước để định nghĩa riêng của giai đoạn được
 * chọn trước), tác tử review của cổng và tác tử dịch dùng chung.
 */
import { REVIEW_DEFINITION, type AgentRegistry } from '@sdlc-studio/core/agent';
import type { InstallPaths } from '@sdlc-studio/core/install';
import { translateDefinition } from '@sdlc-studio/core/i18n';
import { S1_AGENTS } from '@sdlc-studio/stage-s1';
import { S2_AGENTS } from '@sdlc-studio/stage-s2';
import { S3_AGENTS } from '@sdlc-studio/stage-s3';
import { S4_AGENTS, s4Agents } from '@sdlc-studio/stage-s4';
import { S5_AGENTS } from '@sdlc-studio/stage-s5';
import { S6_AGENTS } from '@sdlc-studio/stage-s6';
import { S7_AGENTS } from '@sdlc-studio/stage-s7';
import { S8_AGENTS } from '@sdlc-studio/stage-s8';

import { domainPackDir } from './gate-engine.js';

export const AGENT_REGISTRY: AgentRegistry = [
  ...S1_AGENTS,
  ...S2_AGENTS,
  ...S3_AGENTS,
  ...S4_AGENTS,
  ...S5_AGENTS,
  ...S6_AGENTS,
  ...S7_AGENTS,
  ...S8_AGENTS,
  REVIEW_DEFINITION,
  translateDefinition(domainPackDir),
];

/**
 * Sổ tác tử của máy chủ với thư mục dữ liệu `paths`: như `AGENT_REGISTRY`, nhưng tác tử review cổng 4
 * nhận thêm ảnh các trạng thái khác, chụp lại vào thư mục đệm của bản cài đặt trước khi chạy (CHK-S4-09).
 */
export function agentRegistry(paths: Pick<InstallPaths, 'root'>): AgentRegistry {
  const s4 = s4Agents({ dataDir: paths.root });
  return AGENT_REGISTRY.map((d) => (S4_AGENTS.includes(d) ? (s4[S4_AGENTS.indexOf(d)] ?? d) : d));
}
