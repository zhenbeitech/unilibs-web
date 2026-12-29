import { FullscreenExitOutlined, FullscreenOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { createCategoryLogger } from '@zhenbei/unilibs-utils';

import { IconButton } from './icon-button';

const log = createCategoryLogger('[FullscreenToggle]');

/**
 * 全屏切换按钮
 *
 * @description
 * 提供全屏切换功能，支持 F11 快捷键
 * 从 vben 借鉴的交互设计
 *
 * 上移自三仓 console 壳件（各宿主逐字同，2026-10-07）：零宿主差异，
 * 逐字搬迁零行为变化。
 */
export function FullscreenToggle() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        log.debug('进入全屏模式');
      } else {
        document.exitFullscreen();
        setIsFullscreen(false);
        log.debug('退出全屏模式');
      }
    } catch (error) {
      log.error('全屏切换失败', error);
    }
  };

  // 监听全屏变化事件（处理用户按 ESC 退出的情况）
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  return <IconButton icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} title={isFullscreen ? '退出全屏' : '全屏'} onClick={toggleFullscreen} />;
}
