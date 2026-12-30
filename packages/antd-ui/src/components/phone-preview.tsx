/**
 * 手机预览框（公共组件）——海报、文章等所有「真机内预览」场景统一使用，
 * 页面里不要再自绘手机边框。
 *
 * 基于 react-mockframe（MIT，devices.css 血统）的 iPhone 17 外观：
 * 钛金属渐变边框、灵动岛、侧键。屏幕内容支持单图（src）或任意 ReactNode
 * （children，文章预览等富内容场景）；超高内容（长海报）在屏内竖向滚动，
 * 还原真机看长图的体验，不再出现老式上下黑边。
 */
// 声明文件随源码一起被下游包编译，确保 CSS 副作用导入在各包的 tsc 程序里都可解析；
// 该 d.ts 是纯 ambient 通配声明（非模块），只能经 reference 进入程序，不能用 import 形式
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="../mockframe-styles.d.ts" />
import { MockFrame } from 'react-mockframe';
import type { DeviceColor } from 'react-mockframe';
import type { CSSProperties, ReactNode } from 'react';
import 'react-mockframe/styles/mockframe-iphones.css';

export type PhonePreviewColor = DeviceColor<'iPhone 17'>;

export function PhonePreview(props: {
  /** 屏幕展示的图片 URL（海报等单图场景），存在时忽略 children */
  src?: string;
  /** 屏幕图片的 alt 文案 */
  alt?: string;
  /** 屏幕自定义内容；需要撑满屏幕时自设 height: '100%' */
  children?: ReactNode;
  /** 机身配色，默认 'black' */
  color?: PhonePreviewColor;
  /** 外层容器类名/样式（布局、留白用） */
  className?: string;
  style?: CSSProperties;
}) {
  const { src, alt = '', children, color = 'black', className, style } = props;
  return (
    <div className={className} style={{ display: 'flex', justifyContent: 'center', ...style }}>
      <MockFrame device='iPhone 17' color={color}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflowY: 'auto',
            // 隐藏滚动条（现代 Chrome/Firefox/Safari 支持 scrollbar-width）
            scrollbarWidth: 'none',
            background: '#fff',
          }}
        >
          {src ? <img src={src} alt={alt} draggable={false} style={{ display: 'block', width: '100%', height: 'auto', userSelect: 'none' }} /> : children}
        </div>
      </MockFrame>
    </div>
  );
}
