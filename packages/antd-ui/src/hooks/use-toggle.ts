import { useCallback, useState } from 'react';

export function useToggle<T>(defaultValue: T, reverseValue: T): [T, () => void, (value: T) => void];
export function useToggle<T>(...values: Array<T>): [T, () => void, (value: T) => void];

export function useToggle<T>(...values: Array<T>): [T, () => void, (value: T) => void] {
  if (values.length < 2) {
    throw new Error('useToggle requires at least two values');
  }

  const [currentIndex, setCurrentIndex] = useState(0);

  const toggle = useCallback(() => {
    setCurrentIndex((previous) => (previous + 1) % values.length);
  }, [values.length]);

  const setValue = useCallback(
    (value: T) => {
      const index = values.indexOf(value);

      if (index !== -1) {
        setCurrentIndex(index);
        return;
      }

      console.warn(`useToggle: value "${value}" not found in values`, values);
    },
    [values]
  );

  return [values[currentIndex] as T, toggle, setValue];
}
