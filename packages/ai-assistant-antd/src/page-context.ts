import { extractPageContext } from '@zhenbei/unilibs-ai-assistant-core';

/**
 * 页面上下文采集器注册表（spec §4.3）：路由组件 mount 时注册、unmount 反注册；
 * `currentPageContext` 取最近注册者。模块级 Map——同一页面同一时刻只有一个有效采集器。
 */
const collectors = new Map<string, () => Record<string, unknown>>();

export function registerPageContext(pageKey: string, collector: () => Record<string, unknown>): () => void {
  collectors.set(pageKey, collector);
  // 幂等反注册：仅当仍是本 collector 时移除（后注册者不被先卸载者误删）
  return () => { if (collectors.get(pageKey) === collector) collectors.delete(pageKey); };
}

/** 当前页面上下文：有注册采集器 → 结构化 business；未注册路由降级为降噪页面提取。 */
export function currentPageContext(): { pageKey: string | null; business: Record<string, unknown> } {
  const key = [...collectors.keys()].at(-1) ?? null;
  if (key) return { pageKey: key, business: collectors.get(key)!() };
  if (typeof window === 'undefined') return { pageKey: null, business: {} };
  const ctx = extractPageContext(window.document);
  return { pageKey: null, business: { title: ctx.title, summary: ctx.text } };
}
