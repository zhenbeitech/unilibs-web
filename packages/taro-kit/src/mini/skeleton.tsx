import { View } from 'virtual:taro/components';
import type { ReactNode } from 'react';

/**
 * 自研骨架屏：rows 条灰色占位条，末行收窄模拟段落；呼吸动画走 portal.css 的
 * .pk-pulse 关键帧（普通 wxss，双端稳态，不走 Tailwind animate-* 以免
 * weapp 管线变量差异）。
 */

export type SkeletonProps = {
  rows?: number;
  animated?: boolean;
  visible?: boolean;
  className?: string;
  children?: ReactNode;
};

export function Skeleton(props: SkeletonProps) {
  const { rows = 1, animated = true, visible = true, className, children } = props;
  if (!visible) return null;
  return (
    <View className={`flex flex-col gap-2.5 ${className ?? ''}`}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className={`h-4 rounded bg-gray-200 ${animated ? 'pk-pulse' : ''} ${i === rows - 1 ? 'w-3/5' : 'w-full'}`} />
      ))}
      {children}
    </View>
  );
}
