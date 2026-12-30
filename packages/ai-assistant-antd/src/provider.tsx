import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createActionRegistry, createResultCache, readSseStream,
} from '@zhenbei/unilibs-ai-assistant-core';
import type { ReactNode } from 'react';
import type {
  ActionRegistry, AiAssistantConfig, AiInvokeAdapter, AiInvokeRequest, ResultCache,
} from '@zhenbei/unilibs-ai-assistant-core';

export interface AiAssistantProviderProps {
  invoke: AiInvokeAdapter;
  getConfig?: () => Promise<AiAssistantConfig | null>;
  fallbackConfig?: AiAssistantConfig;
  enabled: boolean;
  children: ReactNode;
}

export interface AiAssistantContextValue {
  enabled: boolean;
  registry: ActionRegistry;
  runInvoke: (req: AiInvokeRequest, callbacks: { onDelta: (c: string) => void; signal: AbortSignal }) => Promise<void>;
  cache: ResultCache;
}

const AiAssistantCtx = createContext<AiAssistantContextValue | null>(null);

export function AiAssistantProvider(props: AiAssistantProviderProps) {
  const registry = useMemo(() => createActionRegistry(), []);
  const cache = useMemo(() => createResultCache(), []);

  useEffect(() => {
    let cancelled = false;
    if (props.getConfig) {
      props.getConfig().then((cfg) => { if (!cancelled && cfg) registry.mergeConfig(cfg); }).catch(() => {});
    }
    if (props.fallbackConfig) registry.mergeConfig(props.fallbackConfig);
    return () => { cancelled = true; };
  }, [props.getConfig, props.fallbackConfig, registry]);

  const invokeRef = useRef(props.invoke);
  invokeRef.current = props.invoke;

  const runInvoke = useCallback(async (req: AiInvokeRequest, cb: { onDelta: (c: string) => void; signal: AbortSignal }) => {
    const res = await invokeRef.current(req, { signal: cb.signal });
    await readSseStream(res, cb.onDelta);
  }, []);

  const value = useMemo<AiAssistantContextValue>(
    () => ({ enabled: props.enabled, registry, runInvoke, cache }),
    [props.enabled, registry, runInvoke, cache],
  );
  return <AiAssistantCtx.Provider value={value}>{props.children}</AiAssistantCtx.Provider>;
}

export function useAiAssistant(): AiAssistantContextValue {
  const ctx = useContext(AiAssistantCtx);
  if (!ctx) throw new Error('useAiAssistant 必须在 AiAssistantProvider 内使用');
  return ctx;
}

export type AiStreamStatus = 'idle' | 'loading' | 'streaming' | 'done' | 'error';

export function useAiStream() {
  const { runInvoke } = useAiAssistant();
  const [status, setStatus] = useState<AiStreamStatus>('idle');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (req: AiInvokeRequest) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('loading'); setText(''); setError(null);
    try {
      await runInvoke(req, {
        signal: controller.signal,
        onDelta: (c) => { setStatus((s) => (s === 'loading' ? 'streaming' : s)); setText((t) => t + c); },
      });
      setStatus('done');
    } catch (e) {
      if (controller.signal.aborted) return; // 主动中断不算错误
      setStatus('error');
      setError(e instanceof Error ? e.message : 'AI 请求失败');
    }
  }, [runInvoke]);

  const abort = useCallback(() => { abortRef.current?.abort(); abortRef.current = null; setStatus('idle'); }, []);
  const reset = useCallback(() => { abortRef.current?.abort(); abortRef.current = null; setStatus('idle'); setText(''); setError(null); }, []);
  useEffect(() => () => abortRef.current?.abort(), []);
  return { status, text, error, start, abort, reset };
}
