export type AiScope = 'FIELD' | 'SELECTION' | 'PAGE' | 'TABLE_ROW' | 'IMAGE';
export interface AiAction { id: string; label: string; scope: AiScope; revise?: boolean; tones?: Array<string>; }
export interface AiInvokeRequest {
  action: string; scope: AiScope;
  pageKey?: string | null; text?: string | null; imageRef?: string | null;
  business?: Record<string, unknown> | null; input?: string | null;
}
export type AiInvokeAdapter = (req: AiInvokeRequest, opts?: { signal?: AbortSignal }) => Promise<Response>;
export interface AiConfigAction { id: string; label: string; }
export interface AiAssistantFieldConfig { route: string; field: string; actions: Array<AiConfigAction>; }
export interface AiAssistantConfig { fields?: Array<AiAssistantFieldConfig>; }
