/**
 * Sổ định nghĩa tác tử của bản cài đặt (CMP-06; TSK-057, TSK-065): tác tử review của cổng và tác tử
 * dịch dùng chung; tác tử soạn của gói giai đoạn thêm ở mốc M1.6.
 */
import { REVIEW_DEFINITION, type AgentRegistry } from '@sdlc-studio/core/agent';
import { translateDefinition } from '@sdlc-studio/core/i18n';

import { domainPackDir } from './gate-engine.js';

export const AGENT_REGISTRY: AgentRegistry = [
  REVIEW_DEFINITION,
  translateDefinition(domainPackDir),
];
