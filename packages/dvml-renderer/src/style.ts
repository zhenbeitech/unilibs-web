/**
 * 样式解析（V1：theme token 解析 + 数值 px 化，跨端安全）。
 * 与 dvml-core 的 STYLE_PROPS 白名单对齐；$theme.* 引用取值规则与
 * 服务端校验器一致（不存在的 token 静默回落，发布前已被拦）。
 */
import type { CSSProperties } from 'react';

import type { PageNode, ThemeTokens } from '@zhenbei/unilibs-dvml-schema';

export function resolveValue(value: unknown, theme?: ThemeTokens): string | number | undefined {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return undefined;
  if (!value.startsWith('$theme.')) return value;
  const [, group, key] = value.split('.');
  const bucket = group ? (theme as unknown as Record<string, Record<string, string | number> | undefined>)?.[group] : undefined;
  const resolved = bucket?.[key ?? ''];
  return typeof resolved === 'string' || typeof resolved === 'number' ? resolved : undefined;
}

export const STYLE_KEY_TO_CSS: Record<string, string> = {
  width: 'width',
  height: 'height',
  margin: 'margin',
  padding: 'padding',
  background: 'background',
  border: 'border',
  radius: 'borderRadius',
  color: 'color',
  fontSize: 'fontSize',
  fontWeight: 'fontWeight',
  textAlign: 'textAlign',
  justifyContent: 'justifyContent',
  alignItems: 'alignItems',
  display: 'display',
  flexDirection: 'flexDirection',
  gap: 'gap',
  position: 'position',
};

export function styleToCss(node: PageNode, theme?: ThemeTokens): CSSProperties {
  const css: Record<string, string | number> = {};
  for (const [key, raw] of Object.entries(node.style ?? {})) {
    const cssKey = STYLE_KEY_TO_CSS[key];
    const value = resolveValue(raw, theme);
    if (!cssKey || value === undefined) continue;
    css[cssKey] = typeof value === 'number' ? `${value}px` : value;
  }
  return css as CSSProperties;
}

export const px = (value: unknown, fallback: number): string => `${typeof value === 'number' ? value : fallback}px`;
