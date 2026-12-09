/**
 * index.html 内联启动画面（#boot-splash）的卸载控制。
 *
 * 内联画面覆盖「JS bundle 下载期」的白屏；宿主首屏守卫（如 SystemInitGuard）
 * 首次提交后调用 dismissBootSplash() 交叉淡出，两段画面视觉一致，衔接无感。
 * 幂等：StrictMode 双执行、ErrorBoundary 兜底路径重复调用均安全。
 */

const BOOT_SPLASH_ID = 'boot-splash';
const BOOT_SPLASH_LEAVE_CLASS = 'is-leaving';
const BOOT_SPLASH_FADE_MS = 240;

let dismissed = false;

export function dismissBootSplash(): void {
  if (dismissed) return;
  dismissed = true;

  const element = document.getElementById(BOOT_SPLASH_ID);
  if (!element) return;

  element.classList.add(BOOT_SPLASH_LEAVE_CLASS);
  window.setTimeout(() => element.remove(), BOOT_SPLASH_FADE_MS + 60);
}

/** 测试用：重置幂等标记 */
export function __resetBootSplashDismissed(): void {
  dismissed = false;
}
