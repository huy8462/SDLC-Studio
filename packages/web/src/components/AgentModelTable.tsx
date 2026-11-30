/**
 * Chọn mô hình theo giai đoạn và loại tác tử (FR-AIC-04; trường 5 của SCR-20, phần tác tử của
 * SCR-05; TSK-056). Ô để trống dùng mô hình đầu tiên của danh sách kết nối, như lõi (`modelFor`).
 * Lưu bằng `saveAgentModels`: một commit vào `.sdlc/project.yaml`.
 */
import { Button, Select, Table } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  useConnection,
  useProject,
  useSaveAgentModels,
  type AgentModelConfig,
  type Project,
} from '../api/endpoints.js';
import { ErrorAlert } from './DataState.js';

/** Loại tác tử có ô chọn mô hình ở mỗi giai đoạn (cột của bảng trên prototype SCR-20). */
export const MODEL_AGENT_TYPES = ['compose', 'review'] as const;
const STAGES = [1, 2, 3, 4, 5, 6, 7, 8] as const;

type Choice = Record<string, string>;
const keyOf = (stage: number, agentType: string) => `${stage}:${agentType}`;

export function choicesOf(p: Pick<Project, 'agentModels'>): Choice {
  return Object.fromEntries(
    (p.agentModels ?? []).map((m) => [keyOf(m.stage, m.agentType), m.model]),
  );
}

/** Danh sách gửi máy chủ: chỉ các ô đã chọn, theo thứ tự giai đoạn rồi loại tác tử. */
export function agentModelsOf(choice: Choice): AgentModelConfig[] {
  return STAGES.flatMap((stage) =>
    MODEL_AGENT_TYPES.flatMap((agentType) => {
      const model = choice[keyOf(stage, agentType)];
      return model ? [{ stage, agentType, model }] : [];
    }),
  );
}

function Table8({
  project,
  projectId,
  models,
}: {
  readonly project: Project;
  readonly projectId: string;
  readonly models: readonly string[];
}) {
  const { t } = useTranslation();
  const save = useSaveAgentModels(projectId);
  const [choice, setChoice] = useState<Choice>(() => choicesOf(project));
  const [saved, setSaved] = useState(false);
  const fallback = models[0] ?? '';
  // Mô hình đã lưu nhưng nay không còn trong danh sách kết nối vẫn hiện để người dùng thấy và đổi.
  const options = (value: string | undefined) =>
    value !== undefined && value !== '' && !models.includes(value) ? [...models, value] : models;
  return (
    <div className="stack">
      {save.isError ? <ErrorAlert error={save.error} /> : null}
      {saved ? (
        <div className="info" role="status">
          <span>{t('agentModels.saved')}</span>
        </div>
      ) : null}
      <div className="tbl-wrap" tabIndex={0} role="region" aria-label={t('agentModels.title')}>
        <Table className="tbl">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">{t('agentModels.colStage')}</Table.Th>
              {MODEL_AGENT_TYPES.map((a) => (
                <Table.Th scope="col" key={a}>
                  {t(`agentType.${a}`)}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {STAGES.map((stage) => (
              <Table.Tr key={stage}>
                <Table.Td className="nowrap">{t('stage.label', { n: stage })}</Table.Td>
                {MODEL_AGENT_TYPES.map((agentType) => {
                  const k = keyOf(stage, agentType);
                  const value = choice[k];
                  return (
                    <Table.Td key={agentType}>
                      <Select
                        label={t('agentModels.cell', {
                          agent: t(`agentType.${agentType}`),
                          n: stage,
                        })}
                        placeholder={t('agentModels.default', { model: fallback })}
                        data={options(value)}
                        value={value === undefined || value === '' ? null : value}
                        clearable
                        onChange={(v) => {
                          setSaved(false);
                          // Ô xóa giữ chuỗi rỗng; `agentModelsOf` bỏ ô rỗng khi gửi.
                          setChoice((c) => ({ ...c, [k]: v ?? '' }));
                        }}
                      />
                    </Table.Td>
                  );
                })}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
      <div>
        <Button
          variant="default"
          loading={save.isPending}
          onClick={() =>
            save.mutate(agentModelsOf(choice), {
              onSuccess: () => setSaved(true),
            })
          }
        >
          {t('agentModels.save')}
        </Button>
      </div>
    </div>
  );
}

/** Thẻ chọn mô hình theo tác tử của một dự án. */
export function AgentModelTable({ projectId }: { readonly projectId: string }) {
  const { t } = useTranslation();
  const project = useProject(projectId);
  const connection = useConnection();
  const models = connection.data?.models ?? [];
  return (
    <section className="card" data-testid="agent-models">
      <div className="card-h">
        <h2>{t('agentModels.title')}</h2>
        <span className="dim">{t('agentModels.sub')}</span>
      </div>
      <div className="card-b">
        {project.isError ? (
          <ErrorAlert error={project.error} onRetry={() => void project.refetch()} />
        ) : connection.data === null ? (
          <p className="dim">{t('agentModels.noConnection')}</p>
        ) : project.data && connection.data ? (
          <Table8 key={projectId} project={project.data} projectId={projectId} models={models} />
        ) : (
          <p className="dim">{t('state.loading')}</p>
        )}
      </div>
    </section>
  );
}
