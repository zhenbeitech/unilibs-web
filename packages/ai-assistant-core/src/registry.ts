import type { AiAction, AiAssistantConfig, AiScope } from './types';

export const BUILTIN_FIELD_ACTIONS: Array<AiAction> = [
  { id: 'polish', label: '润色', scope: 'FIELD', revise: true },
  { id: 'expand', label: '扩写', scope: 'FIELD' },
  { id: 'condense', label: '缩写', scope: 'FIELD' },
  { id: 'translate', label: '翻译', scope: 'FIELD' },
  { id: 'continue', label: '继续写', scope: 'FIELD' },
  { id: 'tone', label: '改语气', scope: 'FIELD', revise: true, tones: ['正式', '轻松', '友好', '直接', '自信'] },
];

export const BUILTIN_SELECTION_ACTIONS: Array<AiAction> = [
  { id: 'explain', label: '解释', scope: 'SELECTION' },
  { id: 'translate', label: '翻译', scope: 'SELECTION' },
  { id: 'summarize', label: '总结', scope: 'SELECTION' },
  { id: 'rewrite', label: '改写', scope: 'SELECTION', revise: true },
  { id: 'ask', label: '针对此段提问', scope: 'SELECTION' },
];

function routeMatches(pattern: string, route: string): boolean {
  return pattern.endsWith('*') ? route.startsWith(pattern.slice(0, -1)) : pattern === route;
}

export interface ActionRegistry {
  list: (scope: AiScope, ctx: { route: string; field?: string }) => Array<AiAction>;
  register: (action: AiAction) => void;
  mergeConfig: (config: AiAssistantConfig) => void;
}

export function createActionRegistry(): ActionRegistry {
  const actions = new Map<string, AiAction>();
  for (const a of [...BUILTIN_FIELD_ACTIONS, ...BUILTIN_SELECTION_ACTIONS]) actions.set(`${a.scope}:${a.id}`, a);
  let config: AiAssistantConfig = {};
  return {
    register(action) { actions.set(`${action.scope}:${action.id}`, action); },
    mergeConfig(next) { config = next; },
    list(scope, ctx) {
      const base = [...actions.values()].filter((a) => a.scope === scope);
      const extras = (config.fields ?? [])
        .filter((f) => f.field === ctx.field && routeMatches(f.route, ctx.route))
        .flatMap((f) => f.actions.map((a) => ({ ...a, scope } as AiAction)));
      return [...base, ...extras];
    },
  };
}

export interface ResultCache { get: (key: string) => string | undefined; set: (key: string, v: string) => void; }
export function createResultCache(): ResultCache {
  const map = new Map<string, string>();
  return { get: (k) => map.get(k), set: (k, v) => map.set(k, v) };
}
