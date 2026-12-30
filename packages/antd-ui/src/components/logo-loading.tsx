/**
 * Animated Loading Component based on Brand Logo
 */
const BRAND_COLOR = '#1677ff'; // Ant Design Blue
const ACCENT_COLOR = '#faad14'; // Gold/Orange Accent

export function LogoLoading({ size = 64 }: { size?: number; theme?: 'light' | 'dark' }) {
  return (
    <div className='flex flex-col items-center justify-center gap-4'>
      <svg width={size} height={size} viewBox='0 0 32 32' fill='none' xmlns='http://www.w3.org/2000/svg' className='block'>
        <g>
          {/* Main U Shape - Stylized as a secure container */}
          <path
            className='animate-logo-draw'
            d='M6 6 V16 C6 21.5 10.5 26 16 26 C21.5 26 26 21.5 26 16 V6'
            fill='none'
            stroke={BRAND_COLOR}
            strokeWidth='3'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
          {/* Accent Dot - Signifying activity/status/focus */}
          <circle className='animate-logo-pulse' cx='26' cy='6' r='3' fill={ACCENT_COLOR} />
        </g>
      </svg>
      {/* Optional text or simpler indicator could be added here */}
    </div>
  );
}

export default LogoLoading;
