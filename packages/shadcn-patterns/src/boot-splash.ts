const BOOT_SPLASH_ID = 'boot-splash';
const BOOT_SPLASH_LEAVE_CLASS = 'is-leaving';
const BOOT_SPLASH_FADE_MS = 240;

let dismissed = false;

export function dismissBootSplash(): void {
  if (dismissed) return;
  dismissed = true;
  if (typeof document === 'undefined') return;
  const element = document.getElementById(BOOT_SPLASH_ID);
  if (!element) return;
  element.classList.add(BOOT_SPLASH_LEAVE_CLASS);
  window.setTimeout(() => element.remove(), BOOT_SPLASH_FADE_MS + 60);
}

export function __resetBootSplashDismissed(): void {
  dismissed = false;
}
