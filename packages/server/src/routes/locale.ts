/**
 * Nhóm điểm cuối "Xuất bản và song ngữ", phần ngôn ngữ và gói miền (mục 6 của DDD-00; TSK-066):
 * `setUiLanguage`, `listDomainPacks`, `getGlossary`, `getTranslationStatus`, `translateDocument`.
 */
import { startRun } from '@sdlc-studio/core/agent';
import { listDomainPacks, TRANSLATE_AGENT, translateTarget } from '@sdlc-studio/core/i18n';
import { updateInstallConfig } from '@sdlc-studio/core/install';
import { err, ok } from '@sdlc-studio/core/kernel';
import { getProjectTranslationStatus } from '@sdlc-studio/core/project';

import { localUser, projectAndActor } from '../actor.js';
import type { RouteTable } from '../app.js';
import { agentDeps } from './runs.js';

const languageOf = (v: unknown) => (v === 'vi' || v === 'en' ? v : undefined);

export const localeRoutes: RouteTable = {
  setUiLanguage: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    const lang = languageOf(call.body['uiLanguage']);
    if (lang === undefined) return err('SYS-02', { fields: 'body.uiLanguage' });
    const saved = await updateInstallConfig(
      call.deps.paths,
      (c) =>
        c.localUser === undefined
          ? err('ERR-PRJ-05', { action: 'setup.required' })
          : ok({ ...c, localUser: { ...c.localUser, uiLanguage: lang } }),
      call.ctx.configOptions,
    );
    return saved.ok ? ok({ status: 204 }) : saved;
  },

  listDomainPacks: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    return ok({ body: listDomainPacks().packs.map((p) => p.info) });
  },

  getGlossary: async (call) => {
    const user = localUser(call);
    if (!user.ok) return user;
    const name = call.params['pack'] ?? '';
    const pack = listDomainPacks().packs.find((p) => p.info.name === name);
    return pack ? ok({ body: pack.glossary }) : err('SYS-03', { domainPack: name });
  },

  getTranslationStatus: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const lang = languageOf(call.query['language']);
    if (lang === undefined) return err('SYS-02', { fields: 'query.language' });
    const r = await getProjectTranslationStatus(
      call.ctx,
      p.value.opened,
      p.value.actor,
      call.params['docId'] ?? '',
      lang,
    );
    return r.ok ? ok({ body: { sections: r.value.sections } }) : r;
  },

  translateDocument: async (call) => {
    const p = await projectAndActor(call);
    if (!p.ok) return p;
    const lang = languageOf(call.body['language']);
    if (lang === undefined) return err('SYS-02', { fields: 'body.language' });
    const docId = call.params['docId'] ?? '';
    const status = await getProjectTranslationStatus(
      call.ctx,
      p.value.opened,
      p.value.actor,
      docId,
      lang,
    );
    if (!status.ok) return status;
    const { stage } = status.value;
    const deps = await agentDeps(call);
    const code = p.value.opened.project.value.code;
    const active = deps.manager.activeAgent(code, stage, TRANSLATE_AGENT);
    if (active !== undefined) return err('ERR-AIC-06', { stage, runId: active });
    const sections = Array.isArray(call.body['sections'])
      ? (call.body['sections'] as unknown[]).filter((s): s is string => typeof s === 'string')
      : [];
    const started = await startRun(
      deps,
      { code, repo: p.value.opened.repo, project: p.value.opened.project.value },
      p.value.actor,
      {
        stage,
        agentType: TRANSLATE_AGENT,
        target: translateTarget({
          docId,
          language: lang,
          ...(sections.length ? { sections } : {}),
        }),
      },
    );
    return started.ok ? ok({ status: 201, body: started.value.run }) : started;
  },
};
