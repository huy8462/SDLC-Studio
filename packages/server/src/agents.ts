/**
 * Sổ định nghĩa tác tử của bản cài đặt (CMP-06; TSK-057, TSK-065, TSK-078, TSK-084, TSK-093): tác tử
 * của gói giai đoạn (đặt trước để định nghĩa riêng của giai đoạn được chọn trước), tác tử review của
 * cổng và tác tử dịch dùng chung.
 */
import { REVIEW_DEFINITION, type AgentRegistry } from '@sdlc-studio/core/agent';
import { translateDefinition } from '@sdlc-studio/core/i18n';
import { S1_AGENTS } from '@sdlc-studio/stage-s1';
import { S2_AGENTS } from '@sdlc-studio/stage-s2';
import { S3_AGENTS } from '@sdlc-studio/stage-s3';

import { domainPackDir } from './gate-engine.js';

export const AGENT_REGISTRY: AgentRegistry = [
  ...S1_AGENTS,
  ...S2_AGENTS,
  ...S3_AGENTS,
  REVIEW_DEFINITION,
  translateDefinition(domainPackDir),
];
