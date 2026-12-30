import { Button } from 'antd';
import type {ReactNode} from 'react';

interface IconButtonProps {
  icon: ReactNode;
  title?: string;
  onClick?: () => void;
  badge?: boolean | number;
  className?: string;
  style?: React.CSSProperties;
  children?: ReactNode;
}

/**
 * 统一的图标按钮组件
 *
 * @description
 * 从 vben 借鉴的图标按钮设计，提供：
 * - 统一的尺寸和样式
 * - 统一的悬停效果
 * - 支持徽章/红点提示
 * - 支持 Dropdown 集成
 *
 * @example
 * ```tsx
 * <IconButton icon={<NotificationIcon />} title="通知" />
 * <IconButton icon={<NotificationIcon />} badge={hasNotification} />
 * ```
 */
export function IconButton({
  icon,
  title,
  onClick,
  badge,
  className = '',
  style,
  children,
}: IconButtonProps) {
  const hasBadge = badge === true || (typeof badge === 'number' && badge > 0);

  return (
    <Button
      type="text"
      icon={icon}
      onClick={onClick}
      title={title}
      className={`
        relative
        inline-flex
        h-9
        w-9
        shrink-0
        items-center
        justify-center
        rounded-lg
        transition-all
        duration-200
        hover:bg-accent/50
        active:scale-95
        [&_.anticon]:size-4
        [&_svg[data-icon-name]]:size-4
        ${className}
      `}
      style={{
        paddingInline: 0,
        paddingBlock: 0,
        minWidth: 'auto',
        ...style,
      }}
    >
      {/* 徽章/红点 */}
      {hasBadge && (
        <span className="absolute right-1 top-1 size-2 rounded-full bg-primary" />
      )}

      {children}
    </Button>
  );
}
