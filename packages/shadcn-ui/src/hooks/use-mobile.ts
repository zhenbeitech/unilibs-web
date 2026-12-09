import * as React from 'react';

const MOBILE_BREAKPOINT = 768;

/** 视口是否为移动端宽度（shadcn sidebar 依赖，用于切 Sheet 抽屉） */
export function useIsMobile() {
  // 媒体查询作为外部 store：始终在线快照，无首帧 undefined 闪烁
  const isMobile = React.useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches,
    () => false,
  );

  return isMobile;
}
