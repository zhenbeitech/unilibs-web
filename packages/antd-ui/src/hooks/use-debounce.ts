import { useCallback, useEffect, useRef } from 'react';

export function useDebounce<T extends (...args: Array<any>) => any>(
  callback: T,
  delay = 500,
  immediate = false
): T {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
      const callNow = immediate && !timeoutRef.current;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        if (!immediate) {
          callbackRef.current(...args);
        }
        timeoutRef.current = undefined;
      }, delay);

      if (callNow) {
        callbackRef.current(...args);
      }
    },
    [delay, immediate]
  ) as T;
}
