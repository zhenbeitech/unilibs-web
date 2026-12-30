/** Host-supplied error reporting, also available outside React components. */

export interface FeedbackInstances {
  message: { error(content: string, duration?: number): unknown };
  modal: { error(options: { title: string; content: string }): unknown };
  notification?: { error(options: { title: string; description?: string }): unknown };
}

let instances: FeedbackInstances | null = null;

/** 供 <FeedbackBridge /> 在渲染时注册/注销；反馈实例引用在应用生命周期内稳定 */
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
    console.error(`[feedback] ${String(apiName)} 尚不可用：尚未注册反馈端口，本次调用被忽略`);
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
