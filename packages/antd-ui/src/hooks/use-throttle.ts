import { useCallback, useEffect, useRef } from 'react';

export function useThrottle<T extends (...args: Array<any>) => any>(
  callback: T,
  delay = 200,
  immediate = false
): T {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastRunRef = useRef(0);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      const timeSinceLastRun = now - lastRunRef.current;
      const shouldRun = immediate && !timeoutRef.current ? true : timeSinceLastRun >= delay;

      if (shouldRun) {
        lastRunRef.current = now;
        callbackRef.current(...args);
        return;
      }

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        lastRunRef.current = Date.now();
        callbackRef.current(...args);
        timeoutRef.current = undefined;
      }, delay - timeSinceLastRun);
    },
    [delay, immediate]
  ) as T;
}
