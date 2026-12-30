import { useCallback, useMemo, useState } from 'react';

export interface UseBooleanReturn {
  value: boolean;
  setTrue: () => void;
  setFalse: () => void;
  toggle: () => void;
  setValue: (value: boolean) => void;
}

export function useBoolean(initialValue = false): UseBooleanReturn {
  const [value, setValue] = useState(initialValue);

  const setTrue = useCallback(() => setValue(true), []);
  const setFalse = useCallback(() => setValue(false), []);
  const toggle = useCallback(() => setValue((current) => !current), []);

  return useMemo(
    () => ({
      value,
      setTrue,
      setFalse,
      toggle,
      setValue,
    }),
    [value, setTrue, setFalse, toggle]
  );
}
