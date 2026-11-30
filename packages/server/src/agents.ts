/**
 * Sổ định nghĩa tác tử của bản cài đặt (CMP-06; TSK-057): tác tử review của cổng dùng chung; tác tử
 * soạn của gói giai đoạn thêm ở mốc M1.6.
 */
import { REVIEW_DEFINITION, type AgentRegistry } from '@sdlc-studio/core/agent';

export const AGENT_REGISTRY: AgentRegistry = [REVIEW_DEFINITION];
