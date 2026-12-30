import { useEffect, useRef, useState } from 'react';

/**
 * 弹层进出场状态机：visible→挂载→下一拍置 shown（驱动 CSS 过渡进场）；
 * 收起时先撤 shown 播退场，动画结束后再卸载。用 setTimeout 而非 rAF：
 * weapp 渲染层无统一 rAF，定时器是双端稳态。Popup/Dialog 共用。
 */
const ENTER_DELAY_MS = 30;

export const OVERLAY_ANIM_MS = 250;

export function useOverlayTransition(visible: boolean) {
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    const clearTimers = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    if (visible) {
      setMounted(true);
      timers.current.push(setTimeout(() => setShown(true), ENTER_DELAY_MS));
    } else {
      setShown(false);
      timers.current.push(setTimeout(() => setMounted(false), OVERLAY_ANIM_MS));
    }
    return clearTimers;
  }, [visible]);

  return { mounted, shown };
}
