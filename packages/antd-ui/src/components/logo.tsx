import { useEffect, useState } from 'react';

/**
 * 品牌 Logo 组件（端口化：品牌名经 props 注入，各宿主传自己的品牌字样）
 * Supports Light/Dark modes and Collapsed/Expanded states
 */

// Brand Colors
const BRAND_COLOR = '#1677ff'; // Ant Design Blue
const ACCENT_COLOR = '#faad14'; // Gold/Orange Accent

export function Logo({ type = 'full', theme: propsTheme, brandName }: { type?: 'full' | 'simple'; theme?: 'light' | 'dark'; brandName: string }) {
  const [stateTheme, setStateTheme] = useState<'light' | 'dark'>('light');

  // Prioritize passed prop, fallback to internal state
  const theme = propsTheme || stateTheme;

  useEffect(() => {
    if (propsTheme) return;

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.target === document.documentElement) {
          const newTheme = document.documentElement.getAttribute('data-theme');
          if (newTheme && newTheme !== stateTheme) {
            setStateTheme(newTheme as 'light' | 'dark');
          }
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [stateTheme, propsTheme]);

  // 文本颜色：Dark 模式下用白色，Light 模式下跟随 AntD 文本色
  const textColor = theme === 'dark' ? '#ffffff' : 'var(--ant-color-text)';

  /**
   * The Icon Symbol (Used in both versions)
   * A modern, geometric abstract shape suggesting 'U' / Structure
   */
  const LogoSymbol = () => (
    <g>
      {/* Main U Shape - Stylized as a secure container */}
      <path d='M6 6 V16 C6 21.5 10.5 26 16 26 C21.5 26 26 21.5 26 16 V6' fill='none' stroke={BRAND_COLOR} strokeWidth='5' strokeLinecap='round' strokeLinejoin='round' />
      {/* Accent Dot - Signifying activity/status/focus */}
      <circle cx='26' cy='6' r='3' fill={ACCENT_COLOR} />
    </g>
  );

  if (type === 'simple') {
    return (
      <svg width='32' height='32' viewBox='0 0 32 32' fill='none' xmlns='http://www.w3.org/2000/svg' style={{ display: 'block' }}>
        <LogoSymbol />
      </svg>
    );
  }

  return (
    <svg width='140' height='32' viewBox='0 0 140 32' fill='none' xmlns='http://www.w3.org/2000/svg' style={{ display: 'block' }}>
      {/* Symbol on the left */}
      <g transform='translate(0, 0)'>
        <LogoSymbol />
      </g>

      {/* 品牌字样（宿主注入） */}
      <text x='42' y='23' fontSize='20' fontWeight='700' fontFamily='system-ui, -apple-system, sans-serif' fill={textColor} style={{ transition: 'fill 0.3s ease' }}>
        {brandName}
      </text>
    </svg>
  );
}

export default Logo;
