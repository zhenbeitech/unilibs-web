/**
 * 社交登录内嵌二维码/跳转组件（Console 端）
 *
 * 支持两种模式：
 * - embedded: 加载 JS SDK 渲染二维码（企业微信、微信开放平台）
 * - redirect: 显示跳转按钮，用户点击后跳转到第三方授权页（微信公众号、QQ 等）
 */
import { useEffect, useRef, useState } from 'react';
import { Button, Flex, Spin, Typography } from 'antd';
import { CloseIcon, OpenExternalIcon, LoadingIcon } from '@zhenbei/unilibs-icons';
import { getConnectorIcon } from './connector-icons';

interface SocialLoginQRProps {
  /** connector type */
  type: string;
  /** 显示名称 */
  displayName: string;
  /** API 返回的登录模式 */
  mode: 'embedded' | 'redirect';
  /** JS SDK URL（仅 embedded 模式） */
  sdkUrl?: string;
  /** JS SDK 所需参数（仅 embedded 模式） */
  params?: Record<string, string>;
  /** 授权回调 URL */
  redirectUri: string;
  /** state 参数 */
  state: string;
  /** 原始 authUrl（redirect 模式使用） */
  authUrl: string;
  /** 关闭回调 */
  onClose: () => void;
  /** 场景 */
  scene?: 'login' | 'bind';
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

        if (type === 'wecom' && (window as any).ww?.createWWLoginPanel) {
          (window as any).ww.createWWLoginPanel({
            id: containerId,
            appid: params.appid || '',
            agentid: params.agentid || '',
            redirect_uri: redirectUri,
            state,
            lang: 'zh',
          });
        } else if (type === 'weopen' && (window as any).WxLogin) {
          new (window as any).WxLogin({
            id: containerId,
            appid: params.appid || '',
            scope: params.scope || 'snsapi_login',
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
    <Flex vertical align="center">
      {/* 标题栏 */}
      <Flex align="center" justify="space-between" className="w-full mb-4">
        <Typography.Text strong>
          使用{displayName}{actionText}
        </Typography.Text>
        <Button type="text" size="small" aria-label="关闭" icon={<CloseIcon />} onClick={onClose} />
      </Flex>

      {/* redirect 模式：跳转按钮 */}
      {mode === 'redirect' && !loading && !error && (
        <Flex vertical align="center" justify="center" style={{ height: 240, width: '100%' }}>
          <div className="mb-4">
            {getConnectorIcon(type, 40)}
          </div>
          <Typography.Text type="secondary" className="mb-4 text-center">
            即将跳转到{displayName}进行授权{actionText}
          </Typography.Text>
          <Button
            type="primary"
            icon={<OpenExternalIcon />}
            onClick={() => { window.location.href = authUrl; }}
          >
            前往{displayName}授权
          </Button>
        </Flex>
      )}

      {/* embedded 模式：二维码容器 */}
      {mode === 'embedded' && (
        <>
          {loading && (
            <Flex vertical align="center" justify="center" style={{ height: 320, width: 320 }}>
              <Spin indicator={<LoadingIcon className='animate-spin' style={{ fontSize: 32 }} />} />
              <Typography.Text type="secondary" className="mt-2">正在加载二维码...</Typography.Text>
            </Flex>
          )}

          {error && (
            <Flex vertical align="center" justify="center" style={{ height: 320, width: 320 }}>
              <Typography.Text type="danger">{error}</Typography.Text>
              <Button size="small" className="mt-3" onClick={onClose}>返回</Button>
            </Flex>
          )}

          <div
            ref={containerRef}
            style={{ display: loading || error ? 'none' : 'block' }}
          />

          {!loading && !error && (
            <Typography.Text type="secondary" className="mt-3" style={{ fontSize: 12 }}>
              请使用{displayName}扫描二维码{actionText}
            </Typography.Text>
          )}
        </>
      )}
    </Flex>
  );
}
