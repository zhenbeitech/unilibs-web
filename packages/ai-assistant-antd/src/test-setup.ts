import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// React 19 act() 要求测试环境显式声明 IS_REACT_ACT_ENVIRONMENT，
// 否则直接调用 react 的 act 会告警（@testing-library/react 只在自身 API 内设置该标记）
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// vitest 未开 globals，@testing-library/react 的自动 cleanup 不会注册，需手动挂载，
// 否则同一测试文件内多次 render 的 DOM 会累积、跨用例互相污染查询
afterEach(cleanup);

// jsdom 未实现 ResizeObserver：antd Popover 弹层经 @rc-component/resize-observer 观察尺寸，
// 缺失会直接 ReferenceError；测试只关心 DOM 结构，空实现即可
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = ResizeObserverStub;

// jsdom 未实现 Range 几何接口（getClientRects/getBoundingClientRect 均为 undefined，调用即
// TypeError）：core startSelectionWatcher 的防抖回调里会调 range.getBoundingClientRect。
// 按浏览器契约补零值实现——client rects 恒为空、包围盒全 0；像素级定位在 jsdom 不可断言，
// 选中工具条相关测试只断言可见性与请求负载
Range.prototype.getClientRects = function (): DOMRectList {
  return [] as unknown as DOMRectList;
};
Range.prototype.getBoundingClientRect = function (): DOMRect {
  return new DOMRect(0, 0, 0, 0);
};
