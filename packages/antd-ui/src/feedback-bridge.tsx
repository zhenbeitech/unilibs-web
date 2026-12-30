import { useEffect } from 'react';
import { App } from 'antd';
import { setFeedbackInstances } from '@zhenbei/unilibs-react-runtime';

/**
 * 反馈实例桥：渲染在 antd <App> 内部（console 的 __root.tsx），把上下文连接的
 * message/modal/notification 注册到模块级注册表，供非组件代码使用。
 * 背景与用法见 ./feedback.ts 头注释。
 */
export function FeedbackBridge() {
  const instances = App.useApp();

  // 渲染期同步注册：保证首帧内触发的调用（如启动期错误提示）也能命中实例
  setFeedbackInstances(instances);

  // 卸载时注销（正常运行不会卸载；为测试隔离兜底）
  useEffect(() => () => setFeedbackInstances(null), []);

  return null;
}
