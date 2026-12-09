/**
 * antd 反馈实例桥（message / modal / notification）
 *
 * antd 静态方法（Modal.confirm、message.error 等）渲染在独立 React root 上，
 * 无法消费 ConfigProvider 的主题（暗黑模式失效）与 locale。组件内应使用
 * App.useApp()；本模块把 App 上下文实例注册到模块级注册表，供非组件代码
 * （如 query 错误处理层）以 `feedback.modal.confirm(...)` 的方式调用。
 *
 * 注册时机：<FeedbackBridge /> 渲染在应用根部 antd <App> 内部（console 见 __root.tsx）。
 * 禁止再从 antd 导入静态 message/notification 或调用 Modal.confirm 等静态方法
 * （eslint 已封死，规则见仓库根 eslint.config.ts）。
 */

import type { App } from 'antd';

export type FeedbackInstances = ReturnType<typeof App.useApp>;

let instances: FeedbackInstances | null = null;

/** 供 <FeedbackBridge /> 在渲染时注册/注销；App.useApp() 返回的实例引用在应用生命周期内稳定 */
export function setFeedbackInstances(next: FeedbackInstances | null): void {
  instances = next;
}

export function getFeedbackInstances(): FeedbackInstances | null {
  return instances;
}

const warned = new Set<string>();

/**
 * 未注册时的安全 no-op 代理：不崩溃（错误处理层绝不能因 UI 桥未就绪而中断），
 * 但首次访问会大声告警，避免静默丢失提示。
 */
function notReadyProxy(apiName: keyof FeedbackInstances): never {
  if (!warned.has(apiName)) {
    warned.add(apiName);
    console.error(`[feedback] ${String(apiName)} 尚不可用：<FeedbackBridge /> 未渲染在 antd <App> 内，本次调用被忽略`);
  }

  return new Proxy({}, { get: () => () => undefined }) as never;
}

export const feedback = {
  get message(): FeedbackInstances['message'] {
    return instances?.message ?? notReadyProxy('message');
  },
  get modal(): FeedbackInstances['modal'] {
    return instances?.modal ?? notReadyProxy('modal');
  },
  get notification(): FeedbackInstances['notification'] {
    return instances?.notification ?? notReadyProxy('notification');
  },
};
