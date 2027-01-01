import { useEffect, useRef, useState } from 'react';
import { CloseIcon, OpenExternalIcon } from '@zhenbei/unilibs-icons';
import { Button, Spinner } from '@zhenbei/unilibs-shadcn-ui';
import { getConnectorIcon } from './connector-icon';

export interface SocialLoginQRProps {
  type: string;
  displayName: string;
  mode: 'embedded' | 'redirect';
  sdkUrl?: string;
  params?: Record<string, string>;
  redirectUri: string;
  state: string;
  authUrl: string;
  onClose: () => void;
  scene?: 'login' | 'bind';
}

interface ThirdPartyLoginWindow {
  ww?: {
    createWWLoginPanel?: (config: Record<string, string>) => void;
  };
  WxLogin?: new (config: Record<string, string>) => unknown;
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load SDK: ${src}`));
    document.head.appendChild(script);
  });
}

export function SocialLoginQR({
  type,
  displayName,
  mode,
  sdkUrl,
  params = {},
  redirectUri,
  state,
  authUrl,
  onClose,
  scene = 'login',
}: SocialLoginQRProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const actionText = scene === 'bind' ? '绑定' : '登录';

  useEffect(() => {
    if (mode === 'redirect') {
      setLoading(false);
      return;
    }
    if (!sdkUrl || !containerRef.current) return;

    const container = containerRef.current;
    const containerId = `qr-${type}-${Date.now()}`;
    container.id = containerId;

    let cancelled = false;
    loadScript(sdkUrl)
      .then(() => {
        if (cancelled) return;
        setLoading(false);
        const w = window as unknown as ThirdPartyLoginWindow;
        if (type === 'wecom' && w.ww?.createWWLoginPanel) {
          w.ww.createWWLoginPanel({
            id: containerId,
            appid: params.appid ?? '',
            agentid: params.agentid ?? '',
            redirect_uri: redirectUri,
            state,
            lang: 'zh',
          });
        } else if (type === 'weopen' && w.WxLogin) {
          new w.WxLogin({
            id: containerId,
            appid: params.appid ?? '',
            scope: params.scope ?? 'snsapi_login',
            redirect_uri: redirectUri,
            state,
            style: 'black',
            href: '',
          });
        } else {
          setError('SDK 加载失败，请刷新重试');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(`加载二维码失败: ${err instanceof Error ? err.message : '未知错误'}`);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [type, mode, sdkUrl, params, redirectUri, state, authUrl]);

  return (
    <div data-slot='social-login-qr' className='flex flex-col items-center'>
      <div className='mb-4 flex w-full items-center justify-between'>
        <span className='text-sm font-medium text-foreground'>
          使用{displayName}
          {actionText}
        </span>
        <Button type='button' variant='ghost' size='icon-xs' aria-label='关闭' onClick={onClose}>
          <CloseIcon className='size-4' />
        </Button>
      </div>

      {mode === 'redirect' && !loading && !error ? (
        <div className='flex h-60 w-full flex-col items-center justify-center gap-4 text-center'>
          <div>{getConnectorIcon(type, 40)}</div>
          <p className='text-sm text-muted-foreground'>
            即将跳转到{displayName}进行授权{actionText}
          </p>
          <Button
            type='button'
            onClick={() => {
              window.location.href = authUrl;
            }}
          >
            <OpenExternalIcon className='size-4' />
            前往{displayName}授权
          </Button>
        </div>
      ) : null}

      {mode === 'embedded' ? (
        <>
          {loading ? (
            <div className='flex h-80 w-80 flex-col items-center justify-center gap-3'>
              <Spinner size='lg' />
              <span className='text-xs text-muted-foreground'>正在加载二维码...</span>
            </div>
          ) : null}

          {error ? (
            <div className='flex h-80 w-80 flex-col items-center justify-center gap-3 text-center'>
              <p className='text-sm text-destructive'>{error}</p>
              <Button type='button' variant='outline' size='sm' onClick={onClose}>
                返回
              </Button>
            </div>
          ) : null}

          <div ref={containerRef} style={{ display: loading || error ? 'none' : 'block' }} />

          {!loading && !error ? (
            <p className='mt-3 text-xs text-muted-foreground'>
              请使用{displayName}扫描二维码{actionText}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
