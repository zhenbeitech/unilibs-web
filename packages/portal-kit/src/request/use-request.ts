import { useEffect, useRef, useState } from 'react';

export interface RequestState<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
}

/**
 * 轻量数据获取 hook（刻意不引 react-query：weapp 主包体积红线 + 兼容未验证）。
 * deps 变化或 refresh() 时重新执行；卸载后不再 setState。
 */
export function useRequest<T>(fn: () => Promise<T>, deps: ReadonlyArray<unknown>): RequestState<T> & { refresh: () => void } {
  const [state, setState] = useState<RequestState<T>>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    fnRef
      .current()
      .then((data) => {
        if (!cancelled) {
          setState({ data, error: null, loading: false });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            data: null,
            error: error instanceof Error ? error : new Error(String(error)),
            loading: false,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [...deps, tick]);

  const refresh = useRef(() => setTick((value) => value + 1)).current;
  return { ...state, refresh };
}
